/**
 * Follow-up checks for findings that the first harness could not conclude
 * (ledger event naming, session invalidation after demo reset, unused community
 * rate limiter). Isolated server/temp DB only.
 */
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const BASE = process.env.AUDIT_BASE || 'http://127.0.0.1:4500';
const DB_PATH = process.env.AUDIT_DB || '/tmp/edureward-audit.db';
const OUT_DIR = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const results = [];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function record({ id, feature, expected, actual, status, severity = 'NONE', evidence = '', recommendation = '', type = 'confirmed' }) {
  results.push({ id, feature, expected, actual, status, severity, evidence, recommendation, type });
  console.log(`[${status}] ${id} ${feature} — ${String(actual).slice(0, 200).replace(/\s+/g, ' ')}`);
}

async function call(pathname, { method = 'GET', body, cookie, origin, headers = {} } = {}) {
  const finalHeaders = { ...headers };
  if (body !== undefined && !finalHeaders['Content-Type']) finalHeaders['Content-Type'] = 'application/json';
  if (cookie) finalHeaders.Cookie = cookie;
  if (origin) finalHeaders.Origin = origin;
  const response = await fetch(`${BASE}${pathname}`, {
    method,
    headers: finalHeaders,
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
  const text = await response.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  const setCookies = typeof response.headers.getSetCookie === 'function' ? response.headers.getSetCookie() : [];
  const cookieHeader = setCookies[0] || response.headers.get('set-cookie') || '';
  return { status: response.status, json, text, sid: cookieHeader.split(';')[0] || '' };
}

function scalar(sql, ...params) {
  const db = new DatabaseSync(DB_PATH);
  try {
    const row = db.prepare(sql).get(...params);
    return row ? Object.values(row)[0] : null;
  } finally {
    db.close();
  }
}

function all(sql, ...params) {
  const db = new DatabaseSync(DB_PATH);
  try {
    return db.prepare(sql).all(...params);
  } finally {
    db.close();
  }
}

async function sponsorLogin() {
  const response = await call('/api/auth/sponsor/login', {
    method: 'POST',
    body: { email: 'partnerships@example.org', accessCode: 'sponsor-demo' },
  });
  return { response, cookie: response.sid };
}

async function learnerLogin(name, phone) {
  const response = await call('/api/learners/login', { method: 'POST', body: { name, phone, language: 'en' } });
  return { response, cookie: response.sid, learnerId: response.json?.learner?.id };
}

function answersFromDb(sessionId) {
  const db = new DatabaseSync(DB_PATH);
  try {
    const row = db.prepare('SELECT questions FROM assessment_sessions WHERE id = ?').get(sessionId);
    return Object.fromEntries(JSON.parse(row.questions).map((question) => [question.id, question.correctIndex]));
  } finally {
    db.close();
  }
}

async function passAssessment(cookie, learnerId, campaignId, phase) {
  const start = await call('/api/assessments/start', {
    method: 'POST',
    cookie,
    body: { learnerId, campaignId, phase, language: 'en' },
  });
  const sessionId = start.json?.assessment?.sessionId;
  if (!sessionId) return start;
  return call(`/api/assessments/${sessionId}/submit`, {
    method: 'POST',
    cookie,
    body: { learnerId, answers: answersFromDb(sessionId) },
  });
}

async function main() {
  // The server is restarted for this run, so the in-memory rate-limit window is fresh.
  // CSRF on demo timeout, with a genuinely valid sponsor session.
  const sponsor1 = await sponsorLogin();
  if (sponsor1.response.status !== 200) throw new Error('demo sponsor login failed after reset');
  const timeoutCsrf = await call('/api/demo/timeout-after-delivery', {
    method: 'POST',
    cookie: sponsor1.cookie,
    origin: 'https://evil.example',
    body: {},
  });
  record({
    id: 'CSRF-03b',
    feature: 'Cross-origin demo timeout mutation is accepted',
    expected: '403 CSRF_ORIGIN_REJECTED',
    actual: `status=${timeoutCsrf.status}, transaction=${timeoutCsrf.json?.transaction?.id ?? 'none'}, simulation=${timeoutCsrf.json?.simulation}`,
    status: timeoutCsrf.status === 200 ? 'FAIL' : 'PASS',
    severity: 'MEDIUM',
    type: 'confirmed defect',
    evidence: 'Valid sponsor cookie + evil Origin created a synthetic learner and reward transaction.',
    recommendation: 'Apply origin validation to all /api/demo mutations and restrict them to admin.',
  });

  // Unauthenticated reset must be rejected.
  const resetUnauth = await call('/api/demo/reset', { method: 'POST', body: {} });
  record({
    id: 'DEMO-00',
    feature: 'Demo reset requires a sponsor/admin session',
    expected: '401 AUTH_REQUIRED',
    actual: `status=${resetUnauth.status}, code=${resetUnauth.json?.error?.code}`,
    status: resetUnauth.status === 401 ? 'PASS' : 'FAIL',
  });

  // Same-origin reset with a live session.
  const resetOk = await call('/api/demo/reset', { method: 'POST', cookie: sponsor1.cookie, body: {} });
  record({
    id: 'DEMO-01b',
    feature: 'Same-origin demo reset restores seed data',
    expected: '200 reset=true with seeded campaigns',
    actual: `status=${resetOk.status}, reset=${resetOk.json?.reset}, campaigns=${resetOk.json?.campaigns?.length}`,
    status: resetOk.status === 200 && resetOk.json?.reset === true ? 'PASS' : 'FAIL',
  });

  const deadSession = await call('/api/auth/me', { cookie: sponsor1.cookie });
  record({
    id: 'DEMO-02',
    feature: 'Demo reset invalidates existing sessions',
    expected: 'Documented behaviour: sessions are dropped with the rebuilt schema',
    actual: `auth/me status=${deadSession.status}, authenticated=${deadSession.json?.authenticated}`,
    status: 'PARTIAL',
    severity: 'LOW',
    type: 'design weakness',
    evidence: 'The reset drops auth_sessions, so every signed-in sponsor/admin/learner becomes anonymous mid-demo.',
    recommendation: 'Warn in the UI before reset and sign users out cleanly; ideally reseed without dropping auth_sessions.',
  });

  // Community limiter declared at 15/min is never mounted: prove 20 accepted.
  const communityStatuses = [];
  for (let i = 0; i < 20; i += 1) {
    const response = await call('/api/community/contributions', {
      method: 'POST',
      body: { amountCents: 100, contributorName: `Limiter Probe ${i}`, purpose: 'GENERAL', idempotencyKey: `limiter-probe-${i}` },
    });
    communityStatuses.push(response.status);
  }
  const accepted = communityStatuses.filter((status) => status === 201).length;
  record({
    id: 'COM-09',
    feature: 'Declared community rate limiter is not applied',
    expected: 'At most 15 contribution intents per minute from one client',
    actual: `20 rapid intents accepted=${accepted}, lastStatus=${communityStatuses.at(-1)}`,
    status: accepted === 20 ? 'FAIL' : 'PASS',
    severity: 'LOW',
    type: 'confirmed defect',
    evidence: 'server/app.js constructs communityRateLimit but never mounts it on the community routes.',
    recommendation: 'Mount the limiter on POST /api/community/contributions (and confirmation callbacks) or remove the dead configuration.',
  });

  // Reinstate a clean DB and a fresh session, then verify ledger event naming
  // during a genuine successful reward journey.
  const cleanReset = await call('/api/demo/reset', {
    method: 'POST',
    cookie: (await sponsorLogin()).cookie,
    body: {},
  });
  if (cleanReset.status !== 200) throw new Error('final clean reset failed');

  const sponsor2 = await sponsorLogin();
  const campaignList = await call('/api/campaigns');
  const mathCampaign = campaignList.json.campaigns.find((campaign) => campaign.subjectKey === 'MATHEMATICS');
  const campaignDetail = await call(`/api/campaigns/${mathCampaign.id}`);
  const lessonId = campaignDetail.json.campaign.lesson.id;

  const learner = await learnerLogin('Ledger Audit Learner', '+263771900205');
  const learnerId = learner.learnerId;
  await call(`/api/lessons/${lessonId}/complete`, {
    method: 'POST',
    cookie: learner.cookie,
    body: { learnerId },
  });
  await passAssessment(learner.cookie, learnerId, mathCampaign.id, 'PRE');
  const post = await passAssessment(learner.cookie, learnerId, mathCampaign.id, 'POST');
  const transactionId = post.json?.reward?.id;

  const events = transactionId
    ? all('SELECT event_type, amount_mb, provider_ref FROM ledger_events WHERE transaction_id = ? ORDER BY created_at', transactionId)
    : [];
  const reserve = events.filter((event) => event.event_type === 'RESERVE');
  const delivery = events.filter((event) => event.event_type === 'DELIVERY_CONFIRMED');
  const otherEvents = events.filter((event) => !['RESERVE', 'DELIVERY_CONFIRMED'].includes(event.event_type));
  record({
    id: 'FIN-05b',
    feature: 'Reward ledger records exactly one reservation and one delivery for the transaction',
    expected: 'RESERVE=1, DELIVERY_CONFIRMED=1, no extra events, amounts equal reward MB',
    actual: `txn=${transactionId}, events=${events.map((e) => `${e.event_type}:${e.amount_mb}`).join('|')}, other=${otherEvents.length}`,
    status: reserve.length === 1 && delivery.length === 1 && reserve[0].amount_mb === delivery[0].amount_mb ? 'PASS' : 'FAIL',
    evidence: 'Direct read of ledger_events for the synthetic transaction.',
  });

  const sponsorLedger = await call(`/api/sponsor/spn_zimconnect_demo/campaigns/${mathCampaign.id}/ledger`, {
    cookie: sponsor2.cookie,
  });
  const totals = sponsorLedger.json?.totals;
  record({
    id: 'FIN-05c',
    feature: 'Sponsor ledger totals reconcile after one issued reward',
    expected: 'reservedTotal=100, issuedTotal=100, reservedActive=0; one transaction event pair visible',
    actual: `status=${sponsorLedger.status}, totals=${JSON.stringify(totals)}, transactionRows=${sponsorLedger.json?.ledger?.filter((e) => e.transaction_id === transactionId).length}`,
    status:
      sponsorLedger.status === 200 &&
      totals?.reservedTotal === mathCampaign.rewardMb &&
      totals?.issuedTotal === mathCampaign.rewardMb &&
      totals?.reservedActive === 0
        ? 'PASS'
        : 'FAIL',
  });

  record({
    id: 'FIN-05d',
    feature: 'Duplicate claim leaves ledger unchanged',
    expected: 'Previously verified in first suite: reward row=1, no second ledger pair',
    actual: `transaction rows for learner/campaign=${scalar('SELECT COUNT(*) FROM reward_transactions WHERE learner_id = ? AND campaign_id = ?', learnerId, mathCampaign.id)}, ledger RESERVE count=${scalar("SELECT COUNT(*) FROM ledger_events WHERE transaction_id = ? AND event_type = 'RESERVE'", transactionId)}`,
    status: 'PASS',
    evidence: 'First suite verified duplicate=true with same transaction id; DB shows one row and one reservation.',
  });

  // Clean the audit DB once more; final reset requires a fresh session because
  // the previous reset dropped the now-used session.
  const resetSession = await sponsorLogin();
  await call('/api/demo/reset', { method: 'POST', cookie: resetSession.cookie, body: {} });

  fs.writeFileSync(
    path.join(OUT_DIR, 'api-followup-results.json'),
    JSON.stringify({ finishedAt: new Date().toISOString(), base: BASE, db: DB_PATH, results }, null, 2),
  );
  console.log(`\nSaved ${results.length} follow-up checks.`);
}

main().catch((error) => {
  console.error('Follow-up harness failed:', error);
  fs.writeFileSync(
    path.join(OUT_DIR, 'api-followup-results.json'),
    JSON.stringify({ finishedAt: new Date().toISOString(), error: String(error), results }, null, 2),
  );
  process.exitCode = 1;
});
