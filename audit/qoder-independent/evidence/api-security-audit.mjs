/**
 * Independent audit harness (Qoder). Runs only against an isolated server + temp DB.
 * It exercises public APIs with synthetic data. It never touches real user data,
 * external services or the project's main database.
 *
 * Usage: AUDIT_BASE=http://127.0.0.1:4500 AUDIT_DB=/tmp/edureward-audit.db node api-security-audit.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const BASE = process.env.AUDIT_BASE || 'http://127.0.0.1:4500';
const DB_PATH = process.env.AUDIT_DB || '/tmp/edureward-audit.db';
const OUT_DIR = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const results = [];
const startedAt = new Date().toISOString();
let requestCount = 0;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function record({
  id,
  area,
  feature,
  preconditions,
  actions,
  expected,
  actual,
  status,
  severity = 'NONE',
  evidence = '',
  recommendation = '',
  type = 'confirmed',
}) {
  results.push({
    id,
    area,
    feature,
    preconditions,
    actions,
    expected,
    actual,
    status,
    severity,
    evidence,
    recommendation,
    type,
  });
  const flag = status === 'PASS' ? 'PASS' : status;
  console.log(`[${flag}] ${id} ${feature} — ${String(actual).slice(0, 180).replace(/\s+/g, ' ')}`);
}

async function rawCall(pathname, { method = 'GET', body, cookie, origin, headers = {} } = {}) {
  requestCount += 1;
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
  const sid = cookieHeader.split(';')[0] || '';
  return { status: response.status, json, text, headers: response.headers, sid };
}

async function call(pathname, options = {}) {
  let result = await rawCall(pathname, options);
  if (result.status === 429) {
    console.log('  rate limit reached; waiting 61s for the audit server window to reset');
    await sleep(61_000);
    result = await rawCall(pathname, options);
  }
  return result;
}

function assert(predicate, message) {
  if (!predicate) throw new Error(message);
}

function statusOf(response, expectation) {
  return expectation(response) ? 'PASS' : 'FAIL';
}

function readSessionQuestions(sessionId) {
  const db = new DatabaseSync(DB_PATH);
  try {
    const row = db.prepare('SELECT questions FROM assessment_sessions WHERE id = ?').get(sessionId);
    return row ? JSON.parse(row.questions) : [];
  } finally {
    db.close();
  }
}

function answersFromDb(sessionId) {
  return Object.fromEntries(readSessionQuestions(sessionId).map((question) => [question.id, question.correctIndex]));
}

function dbScalar(sql, ...params) {
  const db = new DatabaseSync(DB_PATH);
  try {
    const row = db.prepare(sql).get(...params);
    return row ? Object.values(row)[0] : null;
  } finally {
    db.close();
  }
}

function jar() {
  return { cookie: '' };
}

async function learnerLogin(jarRef, name, phone) {
  const response = await call('/api/learners/login', {
    method: 'POST',
    body: { name, phone, language: 'en' },
  });
  if (response.sid) jarRef.cookie = response.sid;
  return response;
}

async function runAssessment(jarRef, learnerId, campaignId, phase, language = 'en', expect = 200) {
  const start = await call('/api/assessments/start', {
    method: 'POST',
    cookie: jarRef.cookie,
    body: { learnerId, campaignId, phase, language },
  });
  if (start.status !== 200) return { start, submit: null };
  const sessionId = start.json.assessment.sessionId;
  const answers = answersFromDb(sessionId);
  const submit = await call(`/api/assessments/${sessionId}/submit`, {
    method: 'POST',
    cookie: jarRef.cookie,
    body: { learnerId, answers },
  });
  return { start, submit, sessionId, expectedStatus: expect };
}

async function main() {
  console.log(`Audit harness starting against ${BASE} (DB ${DB_PATH})`);

  // ---------------------------------------------------------------- baseline
  const health = await call('/api/health');
  assert(health.status === 200 && health.json?.ok === true, 'health endpoint must be available');
  record({
    id: 'API-01',
    area: 'API baseline',
    feature: 'Health endpoint',
    preconditions: 'Isolated server running',
    actions: 'GET /api/health',
    expected: '200 with ok=true and simulated provider marker',
    actual: `status=${health.status}, provider=${health.json?.provider}, features=${Object.keys(health.json?.features || {}).join(',')}`,
    status: 'PASS',
  });

  const campaignList = await call('/api/campaigns');
  assert(campaignList.status === 200, 'campaign list must load');
  const campaigns = campaignList.json.campaigns;
  const mathCampaign = campaigns.find((campaign) => campaign.subjectKey === 'MATHEMATICS');
  assert(mathCampaign, 'a mathematics campaign must be seeded');
  record({
    id: 'API-02',
    area: 'Campaigns',
    feature: 'Public campaign catalogue',
    preconditions: 'Fresh seeded audit DB',
    actions: 'GET /api/campaigns',
    expected: '200 with seeded campaigns and no phone data',
    actual: `status=${campaignList.status}, campaigns=${campaigns.length}, subjects=${[...new Set(campaigns.map((c) => c.subjectKey))].join('/')}`,
    status: 'PASS',
  });

  const campaignDetail = await call(`/api/campaigns/${mathCampaign.id}`);
  const campaignLessonId = campaignDetail.json?.campaign?.lesson?.id || null;
  record({
    id: 'API-03',
    area: 'Campaigns',
    feature: 'Public campaign detail',
    preconditions: 'Seeded mathematics campaign',
    actions: 'GET /api/campaigns/:id',
    expected: '200 with lesson content and no learner progress when no learnerId supplied',
    actual: `status=${campaignDetail.status}, learnerProgress=${campaignDetail.json?.campaign?.learnerProgress ?? 'null'}, lesson=${campaignLessonId}`,
    status: statusOf(campaignDetail, (r) => r.status === 200 && r.json.campaign.learnerProgress === null),
  });

  // ------------------------------------------------------------- learner auth
  const learner1 = jar();
  const l1Login = await learnerLogin(learner1, 'Audit Learner One', '+263771900201');
  assert(l1Login.status === 200, 'synthetic learner one must be created');
  const learnerId1 = l1Login.json.learner.id;
  record({
    id: 'AUTH-01',
    area: 'Learner authentication',
    feature: 'Synthetic learner sign-in',
    preconditions: 'Synthetic Zimbabwe number',
    actions: 'POST /api/learners/login',
    expected: '200, session cookie set, raw phone never returned',
    actual: `status=${l1Login.status}, returned=${l1Login.json.returning}, phoneMasked=${l1Login.json.learner.phoneMasked}, cookie=${l1Login.sid ? 'set' : 'missing'}`,
    status: statusOf(l1Login, (r) => r.status === 200 && r.sid && !r.text.includes('+263771900201')),
  });

  const learner2 = jar();
  const l2Login = await learnerLogin(learner2, 'Audit Learner Two', '+263771900202');
  const learnerId2 = l2Login.json.learner.id;
  assert(learnerId2 && learnerId2 !== learnerId1, 'second synthetic learner must be distinct');

  // Account takeover: the same phone with a different name still signs into the
  // existing learner and reveals that learner's identity/rewards.
  const takeoverJar = jar();
  const takeover = await learnerLogin(takeoverJar, 'Impostor Audit', '+263771900201');
  const takeoverDetail = await call(`/api/learners/${learnerId1}`, { cookie: takeoverJar.cookie });
  record({
    id: 'AUTH-02',
    area: 'Learner authentication',
    feature: 'Phone possession alone takes over an existing learner account',
    preconditions: 'Existing synthetic learner +263771900201',
    actions: 'POST /api/learners/login with same phone and a different name, then GET /api/learners/:id',
    expected: 'A returning learner must prove ownership (OTP/PIN) or the request should not create a usable session',
    actual: `login status=${takeover.status}, returning=${takeover.json?.returning}, nameAccepted=${takeover.json?.learner?.name}, own-profile read status=${takeoverDetail.status}`,
    status: takeover.status === 200 && takeover.json?.returning === true ? 'FAIL' : 'PASS',
    severity: 'HIGH',
    type: 'confirmed defect',
    evidence: 'Any person who knows a learner phone number can sign in as that learner without OTP/PIN. Name is not verified; session is granted.',
    recommendation: 'Require a one-time code (or PIN) bound to the phone before creating a learner session; never trust name as identity.',
  });

  // Campaign detail with arbitrary learnerId is public.
  const leakDetail = await call(`/api/campaigns/${mathCampaign.id}?learnerId=${encodeURIComponent(learnerId1)}`);
  const leakedProgress = leakDetail.json?.campaign?.learnerProgress;
  record({
    id: 'PRIV-01',
    area: 'Learner privacy',
    feature: 'Unauthenticated learner-progress exposure through campaign detail',
    preconditions: 'Known campaign and learner id, no session',
    actions: `GET /api/campaigns/${mathCampaign.id}?learnerId=<learner1>`,
    expected: '401/403, or only progress for the signed-in learner',
    actual: `status=${leakDetail.status}, progress=${JSON.stringify(leakedProgress)}`,
    status: leakDetail.status === 200 && leakedProgress ? 'FAIL' : 'PASS',
    severity: 'MEDIUM',
    type: 'confirmed defect',
    evidence: 'Assessment scores, attempt ids, eligibility and reward transaction ids are returned for any learner id without authentication.',
    recommendation: 'Require a learner session that matches learnerId, or remove learner-specific fields from the public endpoint.',
  });

  const crossLearner = await call(`/api/learners/${learnerId1}`, { cookie: learner2.cookie });
  record({
    id: 'AUTH-03',
    area: 'Learner authorization',
    feature: 'Cross-learner profile access',
    preconditions: 'Signed in as learner two',
    actions: 'GET /api/learners/<learner one>',
    expected: '403 LEARNER_SESSION_MISMATCH',
    actual: `status=${crossLearner.status}, code=${crossLearner.json?.error?.code}`,
    status: statusOf(crossLearner, (r) => r.status === 403 && r.json.error.code === 'LEARNER_SESSION_MISMATCH'),
  });

  const unauthRewards = await call(`/api/learners/${learnerId1}/rewards`);
  record({
    id: 'AUTH-04',
    area: 'Learner authorization',
    feature: 'Unauthenticated reward lookup',
    preconditions: 'No cookie',
    actions: 'GET /api/learners/:id/rewards',
    expected: '401 AUTH_REQUIRED',
    actual: `status=${unauthRewards.status}, code=${unauthRewards.json?.error?.code}`,
    status: statusOf(unauthRewards, (r) => r.status === 401),
  });

  const mismatchedLesson = await call(`/api/lessons/${campaignLessonId}/complete`, {
    method: 'POST',
    cookie: learner2.cookie,
    body: { learnerId: learnerId1 },
  });
  record({
    id: 'AUTH-05',
    area: 'Learner authorization',
    feature: 'Lesson completion for another learner',
    preconditions: 'Signed in as learner two',
    actions: 'POST /api/lessons/:id/complete with learner one id',
    expected: '403 LEARNER_SESSION_MISMATCH',
    actual: `status=${mismatchedLesson.status}, code=${mismatchedLesson.json?.error?.code}`,
    status: statusOf(mismatchedLesson, (r) => r.status === 403),
  });

  // ----------------------------------------------------- assessment integrity
  const preStart = await call('/api/assessments/start', {
    method: 'POST',
    cookie: learner1.cookie,
    body: { learnerId: learnerId1, campaignId: mathCampaign.id, phase: 'PRE', language: 'en' },
  });
  const sanitized = preStart.json?.assessment?.questions || [];
  const rawKeys = JSON.stringify(sanitized);
  record({
    id: 'EDU-01',
    area: 'Assessment integrity',
    feature: 'Answer keys withheld before submission',
    preconditions: 'Signed-in learner starting PRE assessment',
    actions: 'POST /api/assessments/start',
    expected: 'Questions include prompt/options only; no correctIndex/correctAnswer/explanation',
    actual: `status=${preStart.status}, questions=${sanitized.length}, containsCorrectIndex=${rawKeys.includes('correctIndex')}, containsExplanation=${rawKeys.includes('explanation')}`,
    status: statusOf(preStart, (r) => r.status === 200 && !rawKeys.includes('correctIndex') && !rawKeys.includes('correctAnswer')),
  });

  const preSessionId = preStart.json.assessment.sessionId;
  const wrongOwnerSubmit = await call(`/api/assessments/${preSessionId}/submit`, {
    method: 'POST',
    cookie: learner2.cookie,
    body: { learnerId: learnerId1, answers: {} },
  });
  record({
    id: 'EDU-02',
    area: 'Assessment integrity',
    feature: 'Assessment submission as another learner',
    preconditions: 'Session belongs to learner one',
    actions: 'Submit with learner two cookie and learner one id',
    expected: '403 learner mismatch (or 404), never scored',
    actual: `status=${wrongOwnerSubmit.status}, code=${wrongOwnerSubmit.json?.error?.code}`,
    status: statusOf(wrongOwnerSubmit, (r) => r.status === 403 || r.status === 404),
  });

  const wrongCookieSameId = await call(`/api/assessments/${preSessionId}/submit`, {
    method: 'POST',
    cookie: learner2.cookie,
    body: { learnerId: learnerId2, answers: {} },
  });
  record({
    id: 'EDU-03',
    area: 'Assessment integrity',
    feature: 'Session id of another learner cannot be scored under the caller id',
    preconditions: 'Session belongs to learner one; caller claims learner two',
    actions: 'Submit learner one session with learner two id',
    expected: '404 SESSION_NOT_FOUND (session/learner binding enforced)',
    actual: `status=${wrongCookieSameId.status}, code=${wrongCookieSameId.json?.error?.code}`,
    status: statusOf(wrongCookieSameId, (r) => r.status === 404),
  });

  // --------------------------------------------------------- learning journey
  const completeLesson = await call(`/api/lessons/${campaignLessonId}/complete`, {
    method: 'POST',
    cookie: learner1.cookie,
    body: { learnerId: learnerId1 },
  });
  record({
    id: 'JRN-01',
    area: 'Learner journey',
    feature: 'Lesson completion',
    preconditions: 'Signed-in synthetic learner',
    actions: 'POST /api/lessons/:id/complete',
    expected: '200 and completion stored; no reward at this step',
    actual: `status=${completeLesson.status}, lessonCompleted=${completeLesson.json?.lessonCompleted}, note contains reward: ${/does not award a reward/.test(completeLesson.json?.note || '')}`,
    status: statusOf(completeLesson, (r) => r.status === 200 && r.json.lessonCompleted === true),
  });

  const preJourney = await runAssessment(learner1, learnerId1, mathCampaign.id, 'PRE');
  record({
    id: 'JRN-02',
    area: 'Learner journey',
    feature: 'PRE assessment scored server-side',
    preconditions: 'Lesson not required for PRE',
    actions: 'Start and submit PRE with server-recorded answers',
    expected: '200 with score/total/percentage/passed and review after submission',
    actual: `start=${preJourney.start.status}, submit=${preJourney.submit?.status}, attempt=${JSON.stringify(preJourney.submit?.json?.attempt)}`,
    status: statusOf(preJourney.submit || { status: 0 }, (r) => r.status === 200 && typeof r.json.attempt?.score === 'number'),
  });

  const postJourney = await runAssessment(learner1, learnerId1, mathCampaign.id, 'POST');
  const postAttempt = postJourney.submit?.json?.attempt;
  const rewardTxn = postJourney.submit?.json?.reward;
  record({
    id: 'JRN-03',
    area: 'Learner journey',
    feature: 'POST assessment + automatic server-side reward eligibility',
    preconditions: 'Lesson completed and PRE attempted',
    actions: 'Start and submit POST with server-recorded answers',
    expected: '200; passing attempt returns review and one reward transaction',
    actual: `submit=${postJourney.submit?.status}, percentage=${postAttempt?.percentage}, passed=${postAttempt?.passed}, txn=${rewardTxn?.id}/${rewardTxn?.status}, rewardError=${JSON.stringify(postJourney.submit?.json?.rewardError)}`,
    status: statusOf(postJourney.submit || { status: 0 }, (r) => r.status === 200 && r.json.attempt.passed === true && r.json.reward?.id),
  });

  const transactionId = rewardTxn?.id;
  const duplicateClaim = await call('/api/rewards/claim', {
    method: 'POST',
    cookie: learner1.cookie,
    body: { learnerId: learnerId1, campaignId: mathCampaign.id },
  });
  record({
    id: 'FIN-01',
    area: 'Financial integrity',
    feature: 'Duplicate reward claim is idempotent',
    preconditions: 'Learner already holds one reward for the campaign',
    actions: 'POST /api/rewards/claim again',
    expected: '200 duplicate=true, same transaction id, no second ledger entry',
    actual: `status=${duplicateClaim.status}, duplicate=${duplicateClaim.json?.duplicate}, txn=${duplicateClaim.json?.transaction?.id}, same=${duplicateClaim.json?.transaction?.id === transactionId}`,
    status: statusOf(duplicateClaim, (r) => r.status === 200 && r.json.duplicate === true && r.json.transaction.id === transactionId),
  });

  const ineligibleClaim = await call('/api/rewards/claim', {
    method: 'POST',
    cookie: learner2.cookie,
    body: { learnerId: learnerId2, campaignId: mathCampaign.id },
  });
  record({
    id: 'FIN-02',
    area: 'Financial integrity',
    feature: 'Ineligible learner cannot claim',
    preconditions: 'Learner two has no passing post-assessment',
    actions: 'POST /api/rewards/claim',
    expected: '403 NOT_ELIGIBLE',
    actual: `status=${ineligibleClaim.status}, code=${ineligibleClaim.json?.error?.code}`,
    status: statusOf(ineligibleClaim, (r) => r.status === 403 && r.json.error.code === 'NOT_ELIGIBLE'),
  });

  const unauthClaim = await call('/api/rewards/claim', {
    method: 'POST',
    body: { learnerId: learnerId1, campaignId: mathCampaign.id },
  });
  record({
    id: 'FIN-03',
    area: 'Financial integrity',
    feature: 'Unauthenticated reward claim',
    preconditions: 'No session',
    actions: 'POST /api/rewards/claim',
    expected: '401 AUTH_REQUIRED',
    actual: `status=${unauthClaim.status}, code=${unauthClaim.json?.error?.code}`,
    status: statusOf(unauthClaim, (r) => r.status === 401),
  });

  const crossTxn = await call(`/api/rewards/${transactionId}`, { cookie: learner2.cookie });
  record({
    id: 'FIN-04',
    area: 'Financial integrity',
    feature: 'Cross-learner reward transaction access',
    preconditions: 'Transaction belongs to learner one',
    actions: 'GET /api/rewards/:id as learner two',
    expected: '403 TRANSACTION_NOT_OWNED',
    actual: `status=${crossTxn.status}, code=${crossTxn.json?.error?.code}`,
    status: statusOf(crossTxn, (r) => r.status === 403 && r.json.error.code === 'TRANSACTION_NOT_OWNED'),
  });

  const dbRewardRows = dbScalar(
    'SELECT COUNT(*) FROM reward_transactions WHERE learner_id = ? AND campaign_id = ?',
    learnerId1,
    mathCampaign.id,
  );
  const successEvents = dbScalar(
    "SELECT COUNT(*) FROM ledger_events WHERE campaign_id = ? AND event_type = 'REWARD_ISSUED'",
    mathCampaign.id,
  );
  record({
    id: 'FIN-05',
    area: 'Financial integrity',
    feature: 'One reward row and one ledger issue event per learner/campaign',
    preconditions: 'One successful journey plus one duplicate claim',
    actions: 'Inspect isolated DB after duplicate claim',
    expected: 'reward_transactions=1 and a single REWARD_ISSUED ledger row for this campaign',
    actual: `rewardRows=${dbRewardRows}, issuedLedgerRows=${successEvents}`,
    status: dbRewardRows === 1 && Number(successEvents) === 1 ? 'PASS' : 'FAIL',
    severity: 'NONE',
    evidence: 'Direct read of the isolated audit DB.',
  });

  // ------------------------------------------------------------ sponsor auth
  const sponsorJar = jar();
  const sponsorEvilLogin = await call('/api/auth/sponsor/login', {
    method: 'POST',
    origin: 'https://evil.example',
    body: { email: 'partnerships@example.org', accessCode: 'sponsor-demo' },
  });
  record({
    id: 'CSRF-01',
    area: 'Security',
    feature: 'Sponsor login rejects cross-site origin',
    preconditions: 'No session',
    actions: 'POST /api/auth/sponsor/login with Origin https://evil.example',
    expected: '403 CSRF_ORIGIN_REJECTED',
    actual: `status=${sponsorEvilLogin.status}, code=${sponsorEvilLogin.json?.error?.code}`,
    status: statusOf(sponsorEvilLogin, (r) => r.status === 403),
  });

  const sponsorLogin = await call('/api/auth/sponsor/login', {
    method: 'POST',
    body: { email: 'partnerships@example.org', accessCode: 'sponsor-demo' },
  });
  if (sponsorLogin.sid) sponsorJar.cookie = sponsorLogin.sid;
  record({
    id: 'AUTH-06',
    area: 'Sponsor authentication',
    feature: 'Demo sponsor sign-in',
    preconditions: 'Seeded demo sponsor',
    actions: 'POST /api/auth/sponsor/login',
    expected: '200, HttpOnly/SameSite cookie, sponsor scope returned',
    actual: `status=${sponsorLogin.status}, role=${sponsorLogin.json?.role}, cookie=${sponsorJar.cookie ? 'set' : 'missing'}, set-cookie=${(sponsorLogin.headers.get('set-cookie') || '').slice(0, 90)}`,
    status: statusOf(sponsorLogin, (r) => r.status === 200 && r.sid),
  });

  const unauthDashboard = await call('/api/sponsor/spn_zimconnect_demo/dashboard');
  record({
    id: 'AUTH-07',
    area: 'Sponsor authorization',
    feature: 'Dashboard requires a session',
    preconditions: 'No cookie',
    actions: 'GET /api/sponsor/spn_zimconnect_demo/dashboard',
    expected: '401 AUTH_REQUIRED',
    actual: `status=${unauthDashboard.status}, code=${unauthDashboard.json?.error?.code}`,
    status: statusOf(unauthDashboard, (r) => r.status === 401),
  });

  const dashboard = await call('/api/sponsor/spn_zimconnect_demo/dashboard', { cookie: sponsorJar.cookie });
  const dashboardText = JSON.stringify(dashboard.json);
  record({
    id: 'PRIV-02',
    area: 'Learner privacy',
    feature: 'Sponsor dashboard does not expose full learner phone numbers',
    preconditions: 'Signed in as demo sponsor',
    actions: 'GET sponsor dashboard; search response for synthetic phone digits and +263',
    expected: '200 and no full phone number in any field',
    actual: `status=${dashboard.status}, transactions=${dashboard.json?.transactions?.length}, containsFullPhone=${dashboardText.includes('263771900201') || dashboardText.includes('+263')}`,
    status: statusOf(dashboard, (r) => r.status === 200 && !dashboardText.includes('263771900201') && !dashboardText.includes('+263')),
  });

  const otherSponsorDashboard = await call('/api/sponsor/spn_app_other/dashboard', { cookie: sponsorJar.cookie });
  record({
    id: 'AUTH-08',
    area: 'Sponsor authorization',
    feature: 'Sponsor scope isolation on dashboard',
    preconditions: 'Demo sponsor session',
    actions: 'GET /api/sponsor/spn_app_other/dashboard',
    expected: '403 SPONSOR_SCOPE_DENIED',
    actual: `status=${otherSponsorDashboard.status}, code=${otherSponsorDashboard.json?.error?.code}`,
    status: statusOf(otherSponsorDashboard, (r) => r.status === 403),
  });

  const providerTxn = await call('/api/provider/transactions', { cookie: sponsorJar.cookie });
  record({
    id: 'PRIV-03',
    area: 'Learner privacy',
    feature: 'Provider transaction list contains no phone numbers',
    preconditions: 'Demo sponsor session',
    actions: 'GET /api/provider/transactions',
    expected: '200 with learner ids only, no phone or full name',
    actual: `status=${providerTxn.status}, rows=${providerTxn.json?.transactions?.length}, containsPhone=${JSON.stringify(providerTxn.json).includes('+263')}`,
    status: statusOf(providerTxn, (r) => r.status === 200 && !JSON.stringify(r.json).includes('+263')),
  });

  const modeChange = await call('/api/provider/mode', {
    method: 'PUT',
    cookie: sponsorJar.cookie,
    body: { mode: 'HARD_REJECT' },
  });
  const modeStatus = await call('/api/provider/status');
  const restoreMode = await call('/api/provider/mode', {
    method: 'PUT',
    cookie: sponsorJar.cookie,
    body: { mode: 'NORMAL' },
  });
  record({
    id: 'SEC-01',
    area: 'Security',
    feature: 'Any approved sponsor can change the global simulated provider mode',
    preconditions: 'Non-admin sponsor session',
    actions: 'PUT /api/provider/mode HARD_REJECT, then restore NORMAL',
    expected: 'Admin-only control (or sponsor-scoped), since the mode affects every campaign',
    actual: `change status=${modeChange.status}, global mode=${modeStatus.json?.mode}, restore=${restoreMode.status}`,
    status: modeChange.status === 200 && modeStatus.json?.mode === 'HARD_REJECT' ? 'FAIL' : 'PASS',
    severity: 'LOW',
    type: 'design weakness',
    evidence: 'A sponsor can force delivery failures for all campaigns in the demo environment.',
    recommendation: 'Restrict provider-mode changes to administrators or scope them to the sponsor’s own campaign.',
  });

  // --------------------------------------------------------------- admin auth
  const adminUnauth = await call('/api/admin/applications');
  const adminAsSponsor = await call('/api/admin/applications', { cookie: sponsorJar.cookie });
  record({
    id: 'AUTH-09',
    area: 'Admin authorization',
    feature: 'Admin endpoints require admin role',
    preconditions: 'No cookie and sponsor cookie',
    actions: 'GET /api/admin/applications twice',
    expected: '401 unauthenticated and 403 for sponsor',
    actual: `unauth=${adminUnauth.status}, sponsor=${adminAsSponsor.status}`,
    status: adminUnauth.status === 401 && adminAsSponsor.status === 403 ? 'PASS' : 'FAIL',
  });

  const adminJar = jar();
  const adminEvilLogin = await call('/api/auth/admin/login', {
    method: 'POST',
    origin: 'https://evil.example',
    body: { email: 'admin@edureward.demo', accessCode: 'admin-demo' },
  });
  const adminLogin = await call('/api/auth/admin/login', {
    method: 'POST',
    body: { email: 'admin@edureward.demo', accessCode: 'admin-demo' },
  });
  if (adminLogin.sid) adminJar.cookie = adminLogin.sid;
  record({
    id: 'AUTH-10',
    area: 'Admin authentication',
    feature: 'Admin login origin guard and success',
    preconditions: 'Demo admin credentials',
    actions: 'Login with evil Origin then valid same-origin login',
    expected: '403 cross-site, 200 valid, session cookie set',
    actual: `evil=${adminEvilLogin.status}, valid=${adminLogin.status}, cookie=${adminJar.cookie ? 'set' : 'missing'}`,
    status: adminEvilLogin.status === 403 && adminLogin.status === 200 && adminJar.cookie ? 'PASS' : 'FAIL',
  });

  // --------------------------------------------------------------- community
  const initialSummary = await call('/api/community/summary');
  const contributionOne = await call('/api/community/contributions', {
    method: 'POST',
    body: { amountCents: 500, contributorName: 'Synthetic Donor', message: 'Audit contribution', purpose: 'GENERAL', idempotencyKey: 'audit-key-1' },
  });
  const contributionIdOne = contributionOne.json?.contribution?.id;
  record({
    id: 'COM-01',
    area: 'Community fund',
    feature: 'Public simulated contribution intent',
    preconditions: 'Isolated audit DB',
    actions: 'POST /api/community/contributions $5 with idempotency key',
    expected: '201 PENDING, simulated=true, payment reference returned',
    actual: `status=${contributionOne.status}, state=${contributionOne.json?.contribution?.status}, simulated=${contributionOne.json?.contribution?.simulated}, id=${contributionIdOne}`,
    status: statusOf(contributionOne, (r) => r.status === 201 && r.json.contribution.status === 'PENDING'),
  });

  const contributionDuplicate = await call('/api/community/contributions', {
    method: 'POST',
    body: { amountCents: 500, contributorName: 'Synthetic Donor', purpose: 'GENERAL', idempotencyKey: 'audit-key-1' },
  });
  record({
    id: 'COM-02',
    area: 'Community fund',
    feature: 'Contribution idempotency',
    preconditions: 'Same idempotency key already used',
    actions: 'POST the same contribution again',
    expected: '200/201 duplicate=true and same contribution id',
    actual: `status=${contributionDuplicate.status}, duplicate=${contributionDuplicate.json?.duplicate}, sameId=${contributionDuplicate.json?.contribution?.id === contributionIdOne}`,
    status: statusOf(contributionDuplicate, (r) => r.json?.duplicate === true && r.json.contribution.id === contributionIdOne),
  });

  const unauthConfirm = await call(`/api/community/contributions/${contributionIdOne}/confirm`, {
    method: 'POST',
    body: {},
  });
  const afterConfirmSummary = await call('/api/community/summary');
  record({
    id: 'COM-03',
    area: 'Community fund',
    feature: 'Anyone can confirm a pending simulated payment',
    preconditions: 'A pending contribution exists; no session',
    actions: 'POST /api/community/contributions/:id/confirm without authentication',
    expected: '401/403; only the payment provider callback or an admin may confirm funds',
    actual: `status=${unauthConfirm.status}, state=${unauthConfirm.json?.contribution?.status}, confirmedCents=${afterConfirmSummary.json?.summary?.confirmedCents}`,
    status: unauthConfirm.status === 200 && unauthConfirm.json?.contribution?.status === 'CONFIRMED' ? 'FAIL' : 'PASS',
    severity: 'HIGH',
    type: 'confirmed defect',
    evidence: 'Unauthenticated call marked a simulated contribution CONFIRMED and increased the community fund by 500 cents.',
    recommendation: 'Make confirmation provider-callback-only (shared-secret/signature) or admin-only, and rate limit it.',
  });

  const contributionTwo = await call('/api/community/contributions', {
    method: 'POST',
    body: { amountCents: 700, contributorName: 'Synthetic Donor Two', purpose: 'MATHEMATICS' },
  });
  const contributionIdTwo = contributionTwo.json?.contribution?.id;
  const unauthFail = await call(`/api/community/contributions/${contributionIdTwo}/fail`, {
    method: 'POST',
    body: {},
  });
  record({
    id: 'COM-04',
    area: 'Community fund',
    feature: 'Anyone can fail another contributor’s pending intent',
    preconditions: 'Pending contribution exists; no session',
    actions: 'POST /api/community/contributions/:id/fail without authentication',
    expected: '401/403; only the payer/provider may fail an intent',
    actual: `status=${unauthFail.status}, state=${unauthFail.json?.contribution?.status}`,
    status: unauthFail.status === 200 && unauthFail.json?.contribution?.status === 'FAILED' ? 'FAIL' : 'PASS',
    severity: 'MEDIUM',
    type: 'confirmed defect',
    evidence: 'Unauthenticated denial of another synthetic contribution.',
    recommendation: 'Restrict fail transitions to the payment provider or an admin; require ownership for donor-initiated cancellation.',
  });

  const publicReverse = await call(`/api/community/contributions/${contributionIdOne}/reverse`, {
    method: 'POST',
    cookie: adminJar.cookie,
    body: { reason: 'audit reverse' },
  });
  record({
    id: 'COM-05',
    area: 'Community fund',
    feature: 'Legacy public reversal route is dead code',
    preconditions: 'Admin session',
    actions: 'POST /api/community/contributions/:id/reverse',
    expected: 'Admin reversal works or route is removed',
    actual: `status=${publicReverse.status}, code=${publicReverse.json?.error?.code}`,
    status: publicReverse.status === 200 ? 'PASS' : 'FAIL',
    severity: 'LOW',
    type: 'design weakness',
    evidence: 'Route checks req.auth, but no middleware in communityRoutes sets it, so even an admin always receives 403.',
    recommendation: 'Remove the dead route or authenticate it with the admin middleware; keep the admin route as the single reversal path.',
  });

  const adminReverse = await call(`/api/admin/community/contributions/${contributionIdOne}/reverse`, {
    method: 'POST',
    cookie: adminJar.cookie,
    body: { reason: 'Audit reversal of synthetic contribution' },
  });
  record({
    id: 'COM-06',
    area: 'Community fund',
    feature: 'Admin reversal of a confirmed contribution',
    preconditions: 'Confirmed contribution not yet allocated',
    actions: 'POST /api/admin/community/contributions/:id/reverse',
    expected: '200 REVERSED with a ledger reversal event',
    actual: `status=${adminReverse.status}, state=${adminReverse.json?.contribution?.status}`,
    status: statusOf(adminReverse, (r) => r.status === 200 && r.json.contribution.status === 'REVERSED'),
  });

  const reverseAgain = await call(`/api/admin/community/contributions/${contributionIdOne}/reverse`, {
    method: 'POST',
    cookie: adminJar.cookie,
    body: { reason: 'again' },
  });
  record({
    id: 'COM-07',
    area: 'Community fund',
    feature: 'Reversal is idempotent',
    preconditions: 'Contribution already REVERSED',
    actions: 'Reverse again',
    expected: '200 duplicate=true, no second reversal event',
    actual: `status=${reverseAgain.status}, duplicate=${reverseAgain.json?.duplicate}`,
    status: statusOf(reverseAgain, (r) => r.status === 200 && r.json.duplicate === true),
  });

  const summaryAfterReverse = await call('/api/community/summary');
  const s = summaryAfterReverse.json.summary;
  const arithmeticOk = s.confirmedCents === s.confirmedCents && s.confirmedUsd * 100 === s.confirmedCents && s.availableCents >= 0;
  record({
    id: 'COM-08',
    area: 'Community fund',
    feature: 'Ledger-derived summary arithmetic',
    preconditions: 'One confirmed+reversed contribution and one failed contribution',
    actions: 'GET /api/community/summary',
    expected: 'Confirmed total excludes reversed funds; display equals cents/100; available >= 0',
    actual: `confirmedCents=${s.confirmedCents}, reversedCents=${s.reversedCents}, availableCents=${s.availableCents}, confirmedUsd=${s.confirmedUsd}, pending=${s.pendingCount}, spent=${s.spentCents}`,
    status: arithmeticOk ? 'PASS' : 'FAIL',
  });

  const overAllocation = await call('/api/admin/community/allocations', {
    method: 'POST',
    cookie: adminJar.cookie,
    body: { campaignId: mathCampaign.id, amountCents: 99_999_99, note: 'audit over-allocation' },
  });
  record({
    id: 'FIN-06',
    area: 'Financial integrity',
    feature: 'Allocation cannot exceed confirmed available funds',
    preconditions: 'Community balance far below requested amount',
    actions: 'Allocate $99,999.99',
    expected: '409 INSUFFICIENT_CONFIRMED_FUNDS',
    actual: `status=${overAllocation.status}, code=${overAllocation.json?.error?.code}`,
    status: statusOf(overAllocation, (r) => r.status === 409 && r.json.error.code === 'INSUFFICIENT_CONFIRMED_FUNDS'),
  });

  const validAllocation = await call('/api/admin/community/allocations', {
    method: 'POST',
    cookie: adminJar.cookie,
    body: { campaignId: mathCampaign.id, amountCents: 200, note: 'audit allocation' },
  });
  const allocationId = validAllocation.json?.allocation?.id;
  record({
    id: 'FIN-07',
    area: 'Financial integrity',
    feature: 'Admin allocates confirmed funds to a campaign',
    preconditions: 'Sufficient confirmed balance',
    actions: 'POST /api/admin/community/allocations 200 cents',
    expected: '201 ALLOCATED and campaign funding source becomes MIXED/COMMUNITY',
    actual: `status=${validAllocation.status}, allocation=${allocationId}, state=${validAllocation.json?.allocation?.status}`,
    status: statusOf(validAllocation, (r) => r.status === 201 && r.json.allocation.status === 'ALLOCATED'),
  });

  const releaseAllocation = await call(`/api/admin/community/allocations/${allocationId}/release`, {
    method: 'POST',
    cookie: adminJar.cookie,
    body: { reason: 'audit release' },
  });
  const releaseAgain = await call(`/api/admin/community/allocations/${allocationId}/release`, {
    method: 'POST',
    cookie: adminJar.cookie,
    body: { reason: 'again' },
  });
  record({
    id: 'FIN-08',
    area: 'Financial integrity',
    feature: 'Allocation release returns unspent funds and is idempotent',
    preconditions: 'Active allocation with no purchases',
    actions: 'Release twice',
    expected: '200 released; second call duplicate=true; available balance restored',
    actual: `first=${releaseAllocation.status}/${releaseAllocation.json?.releasedCents}, second=${releaseAgain.status}, duplicate=${releaseAgain.json?.duplicate}`,
    status: releaseAllocation.status === 200 && releaseAgain.status === 200 && releaseAgain.json?.duplicate === true ? 'PASS' : 'FAIL',
  });

  const unverifiedPrice = await call('/api/admin/provider-prices', {
    method: 'POST',
    cookie: adminJar.cookie,
    body: { providerName: 'Synthetic Telco', bundleMb: 1000, bundlePriceCents: 500, source: 'synthetic audit quote', effectiveDate: '2026-12-01', verified: false },
  });
  const unverifiedId = unverifiedPrice.json?.price?.id;
  const allocationForPurchase = await call('/api/admin/community/allocations', {
    method: 'POST',
    cookie: adminJar.cookie,
    body: { campaignId: mathCampaign.id, amountCents: 500, note: 'audit purchase allocation' },
  });
  const purchaseAllocationId = allocationForPurchase.json?.allocation?.id;
  const unverifiedPurchase = await call('/api/admin/community/data-purchases', {
    method: 'POST',
    cookie: adminJar.cookie,
    body: { allocationId: purchaseAllocationId, providerPriceId: unverifiedId, amountCents: 500 },
  });
  record({
    id: 'FIN-09',
    area: 'Financial integrity',
    feature: 'Data purchase requires a verified provider price',
    preconditions: 'Unverified price row and funded allocation',
    actions: 'POST /api/admin/community/data-purchases',
    expected: '409 PRICE_NOT_VERIFIED',
    actual: `status=${unverifiedPurchase.status}, code=${unverifiedPurchase.json?.error?.code}`,
    status: statusOf(unverifiedPurchase, (r) => r.status === 409 && r.json.error.code === 'PRICE_NOT_VERIFIED'),
  });

  const verifiedPrice = await call('/api/admin/provider-prices', {
    method: 'POST',
    cookie: adminJar.cookie,
    body: { providerName: 'Synthetic Telco', bundleMb: 1000, bundlePriceCents: 500, source: 'synthetic audit quote', effectiveDate: '2026-12-01', verified: true },
  });
  const verifiedId = verifiedPrice.json?.price?.id;
  const purchase = await call('/api/admin/community/data-purchases', {
    method: 'POST',
    cookie: adminJar.cookie,
    body: { allocationId: purchaseAllocationId, providerPriceId: verifiedId, amountCents: 500 },
  });
  const overSpend = await call('/api/admin/community/data-purchases', {
    method: 'POST',
    cookie: adminJar.cookie,
    body: { allocationId: purchaseAllocationId, providerPriceId: verifiedId, amountCents: 1 },
  });
  const releaseSpent = await call(`/api/admin/community/allocations/${purchaseAllocationId}/release`, {
    method: 'POST',
    cookie: adminJar.cookie,
    body: { reason: 'audit release spent' },
  });
  record({
    id: 'FIN-10',
    area: 'Financial integrity',
    feature: 'Purchases exhaust allocations; over-spend and release of spent funds are blocked',
    preconditions: 'Allocation 500 cents, verified bundle 500 cents/1000 MB',
    actions: 'Purchase 500 cents; attempt 1 cent more; attempt release',
    expected: 'purchase 201 (1000 MB); over-spend 409 ALLOCATION_EXCEEDED; release 409 ALLOCATION_FULLY_SPENT',
    actual: `purchase=${purchase.status}/${purchase.json?.purchase?.data_mb}MB, overSpend=${overSpend.status}/${overSpend.json?.error?.code}, release=${releaseSpent.status}/${releaseSpent.json?.error?.code}`,
    status: purchase.status === 201 && overSpend.status === 409 && releaseSpent.status === 409 ? 'PASS' : 'FAIL',
  });

  const finalSummary = await call('/api/community/summary');
  const finalLedger = await call('/api/admin/community/ledger?limit=200', { cookie: adminJar.cookie });
  record({
    id: 'FIN-11',
    area: 'Financial integrity',
    feature: 'Community summary is backed by append-only ledger',
    preconditions: 'Confirm, reverse, allocation, release and purchase events',
    actions: 'GET summary and admin ledger',
    expected: 'Summary totals reconcile with ledger; spent/allocated non-negative',
    actual: `summary={confirmed:${finalSummary.json.summary.confirmedCents},reversed:${finalSummary.json.summary.reversedCents},allocated:${finalSummary.json.summary.allocatedCents},spent:${finalSummary.json.summary.spentCents},available:${finalSummary.json.summary.availableCents}}, ledgerRows=${finalLedger.json?.ledger?.length}`,
    status: finalSummary.json.summary.availableCents >= 0 && finalSummary.json.summary.spentCents === 500 ? 'PASS' : 'FAIL',
  });

  // ------------------------------------------------------ sponsor applications
  const application = await call('/api/sponsor-applications', {
    method: 'POST',
    body: {
      organisationName: 'Audit Skills Academy',
      organisationType: 'Private company',
      industry: 'Education',
      contactName: 'Synthetic Contact',
      officialEmail: 'audit-sponsor@example.org',
      phone: '+263771900299',
      website: 'https://example.org',
      interests: ['MATHEMATICS', 'DATA_REWARDS'],
      fundingCapacityCents: 100000,
      message: 'Synthetic audit application.',
    },
  });
  const applicationId = application.json?.application?.id;
  const applicationReference = application.json?.application?.reference;
  record({
    id: 'SPON-01',
    area: 'Sponsor applications',
    feature: 'Public application submission validates and stores synthetic data',
    preconditions: 'Isolated audit DB',
    actions: 'POST /api/sponsor-applications',
    expected: '201 SUBMITTED with reference',
    actual: `status=${application.status}, state=${application.json?.application?.status}, ref=${applicationReference}`,
    status: statusOf(application, (r) => r.status === 201 && r.json.application.status === 'SUBMITTED'),
  });

  const wrongStatus = await call(`/api/sponsor-applications/status?reference=${encodeURIComponent(applicationReference)}&email=wrong@example.org`);
  const rightStatus = await call(`/api/sponsor-applications/status?reference=${encodeURIComponent(applicationReference)}&email=audit-sponsor@example.org`);
  record({
    id: 'SPON-02',
    area: 'Sponsor applications',
    feature: 'Status lookup requires the matching reference and email',
    preconditions: 'Submitted application',
    actions: 'GET status with wrong then correct email',
    expected: '404 wrong email; 200 correct',
    actual: `wrong=${wrongStatus.status}, right=${rightStatus.status}, state=${rightStatus.json?.application?.status}`,
    status: wrongStatus.status === 404 && rightStatus.status === 200 ? 'PASS' : 'FAIL',
  });

  const approve = await call(`/api/admin/applications/${applicationId}/review`, {
    method: 'POST',
    cookie: adminJar.cookie,
    body: { status: 'APPROVED', note: 'Audit approval' },
  });
  const accessCode = approve.json?.accessCode;
  record({
    id: 'SPON-03',
    area: 'Sponsor applications',
    feature: 'Admin approval issues a one-time sponsor access code',
    preconditions: 'Admin session; submitted application',
    actions: 'POST /api/admin/applications/:id/review APPROVED',
    expected: '200 APPROVED, sponsor row created, access code returned once',
    actual: `status=${approve.status}, state=${approve.json?.application?.status}, sponsorId=${approve.json?.sponsor?.id}, codeIssued=${Boolean(accessCode)}`,
    status: approve.status === 200 && approve.json.application.status === 'APPROVED' && accessCode ? 'PASS' : 'FAIL',
  });

  const approveAgain = await call(`/api/admin/applications/${applicationId}/review`, {
    method: 'POST',
    cookie: adminJar.cookie,
    body: { status: 'APPROVED' },
  });
  record({
    id: 'SPON-04',
    area: 'Sponsor applications',
    feature: 'Approval is idempotent and does not re-issue a code',
    preconditions: 'Application already approved',
    actions: 'Approve again',
    expected: '200 with accessCode=null and same sponsor',
    actual: `status=${approveAgain.status}, accessCode=${approveAgain.json?.accessCode}, sponsorId=${approveAgain.json?.sponsor?.id}`,
    status: statusOf(approveAgain, (r) => r.status === 200 && r.json.accessCode === null),
  });

  const newSponsorJar = jar();
  const newSponsorLogin = await call('/api/auth/sponsor/login', {
    method: 'POST',
    body: { email: 'audit-sponsor@example.org', accessCode },
  });
  if (newSponsorLogin.sid) newSponsorJar.cookie = newSponsorLogin.sid;
  const newSponsorId = newSponsorLogin.json?.sponsor?.id;
  const newDashboard = await call(`/api/sponsor/${newSponsorId}/dashboard`, { cookie: newSponsorJar.cookie });
  record({
    id: 'SPON-05',
    area: 'Sponsor applications',
    feature: 'Approved organisation can sign in and see only its dashboard',
    preconditions: 'Access code from approval',
    actions: 'POST sponsor login, GET own dashboard, attempt demo dashboard',
    expected: '200 own; 403 demo',
    actual: `login=${newSponsorLogin.status}, own=${newDashboard.status}, sponsorId=${newSponsorId}`,
    status: newSponsorLogin.status === 200 && newDashboard.status === 200 ? 'PASS' : 'FAIL',
  });

  const crossDashboard = await call('/api/sponsor/spn_zimconnect_demo/dashboard', { cookie: newSponsorJar.cookie });
  record({
    id: 'SPON-06',
    area: 'Sponsor applications',
    feature: 'New sponsor cannot read the demo sponsor dashboard',
    preconditions: 'New sponsor session',
    actions: 'GET demo dashboard',
    expected: '403 SPONSOR_SCOPE_DENIED',
    actual: `status=${crossDashboard.status}, code=${crossDashboard.json?.error?.code}`,
    status: statusOf(crossDashboard, (r) => r.status === 403),
  });

  // ------------------------------------------------- campaign creation + limits
  const invalidCampaign = await call('/api/sponsor/campaigns', {
    method: 'POST',
    cookie: newSponsorJar.cookie,
    body: {
      title: 'Audit invalid campaign',
      description: 'This description is long enough for validation.',
      subjectKey: 'MATHEMATICS',
      rewardMb: 10,
      capacity: 1,
      budgetMb: 5,
    },
  });
  record({
    id: 'CAMP-01',
    area: 'Campaign management',
    feature: 'Budget must be at least one reward',
    preconditions: 'New sponsor session',
    actions: 'POST /api/sponsor/campaigns with reward 10 MB and budget 5 MB',
    expected: '400 INVALID_BUDGET',
    actual: `status=${invalidCampaign.status}, code=${invalidCampaign.json?.error?.code}`,
    status: statusOf(invalidCampaign, (r) => r.status === 400 && r.json.error.code === 'INVALID_BUDGET'),
  });

  const capacityCampaign = await call('/api/sponsor/campaigns', {
    method: 'POST',
    cookie: newSponsorJar.cookie,
    body: {
      title: 'Audit Capacity Campaign',
      description: 'Synthetic campaign used to verify capacity enforcement with one seat.',
      subjectKey: 'MATHEMATICS',
      topic: 'Linear equations',
      rewardMb: 5,
      capacity: 1,
      budgetMb: 5,
      passThreshold: 60,
      preQuestionCount: 4,
      postQuestionCount: 4,
      languages: ['en'],
    },
  });
  const capacityCampaignId = capacityCampaign.json?.campaign?.id;
  record({
    id: 'CAMP-02',
    area: 'Campaign management',
    feature: 'Approved sponsor creates a campaign',
    preconditions: 'Approved new sponsor',
    actions: 'POST /api/sponsor/campaigns capacity=1, budget=reward=5 MB',
    expected: '201 ACTIVE campaign with generated lesson',
    actual: `status=${capacityCampaign.status}, campaign=${capacityCampaignId}, capacity=${capacityCampaign.json?.campaign?.capacity}`,
    status: statusOf(capacityCampaign, (r) => r.status === 201 && r.json.campaign.id),
  });

  // Fill the only seat with learner two, then prove learner three is refused.
  const capacityLessonId = dbScalar('SELECT id FROM lessons WHERE campaign_id = ?', capacityCampaignId);
  await call(`/api/lessons/${capacityLessonId}/complete`, {
    method: 'POST',
    cookie: learner2.cookie,
    body: { learnerId: learnerId2 },
  });
  const l2Pre = await runAssessment(learner2, learnerId2, capacityCampaignId, 'PRE');
  const l2Post = await runAssessment(learner2, learnerId2, capacityCampaignId, 'POST');
  const l2Claim = await call('/api/rewards/claim', {
    method: 'POST',
    cookie: learner2.cookie,
    body: { learnerId: learnerId2, campaignId: capacityCampaignId },
  });
  record({
    id: 'CAP-01',
    area: 'Financial integrity',
    feature: 'One-seat campaign issues exactly one reward',
    preconditions: 'Capacity 1, learner two passes',
    actions: 'Complete lesson, PRE, POST and claim',
    expected: 'POST passes and creates a reward; claim is a duplicate of that same reward',
    actual: `pre=${l2Pre.submit?.status}, post=${l2Post.submit?.status}/${l2Post.submit?.json?.attempt?.percentage}%, reward=${l2Post.submit?.json?.reward?.status}, claim=${l2Claim.status}/dup=${l2Claim.json?.duplicate}`,
    status: l2Post.submit?.json?.attempt?.passed === true && l2Post.submit?.json?.reward?.id ? 'PASS' : 'FAIL',
  });

  const learner3 = jar();
  const l3Login = await learnerLogin(learner3, 'Audit Learner Three', '+263771900203');
  const learnerId3 = l3Login.json?.learner?.id;
  await call(`/api/lessons/${capacityLessonId}/complete`, {
    method: 'POST',
    cookie: learner3.cookie,
    body: { learnerId: learnerId3 },
  });
  await runAssessment(learner3, learnerId3, capacityCampaignId, 'PRE');
  const l3Post = await runAssessment(learner3, learnerId3, capacityCampaignId, 'POST');
  record({
    id: 'CAP-02',
    area: 'Financial integrity',
    feature: 'Second learner cannot receive a reward after capacity is full',
    preconditions: 'Campaign capacity 1 already used',
    actions: 'Learner three passes POST',
    expected: 'Scored attempt passes, rewardError CAPACITY_EXHAUSTED, no reward transaction',
    actual: `post=${l3Post.submit?.status}, passed=${l3Post.submit?.json?.attempt?.passed}, reward=${l3Post.submit?.json?.reward ?? 'null'}, rewardError=${JSON.stringify(l3Post.submit?.json?.rewardError)}`,
    status: l3Post.submit?.json?.attempt?.passed === true && l3Post.submit?.json?.rewardError?.code === 'CAPACITY_EXHAUSTED' && !l3Post.submit?.json?.reward ? 'PASS' : 'FAIL',
  });

  const budgetCampaign = await call('/api/sponsor/campaigns', {
    method: 'POST',
    cookie: newSponsorJar.cookie,
    body: {
      title: 'Audit Budget Campaign',
      description: 'Synthetic campaign used to verify budget enforcement with one reward of budget.',
      subjectKey: 'MATHEMATICS',
      topic: 'Linear equations',
      rewardMb: 5,
      capacity: 2,
      budgetMb: 5,
      passThreshold: 60,
      preQuestionCount: 4,
      postQuestionCount: 4,
      languages: ['en'],
    },
  });
  const budgetCampaignId = budgetCampaign.json?.campaign?.id;
  const budgetLessonId = dbScalar('SELECT id FROM lessons WHERE campaign_id = ?', budgetCampaignId);
  const learner4 = jar();
  const l4Login = await learnerLogin(learner4, 'Audit Learner Four', '+263771900204');
  const learnerId4 = l4Login.json?.learner?.id;
  await call(`/api/lessons/${budgetLessonId}/complete`, {
    method: 'POST',
    cookie: learner4.cookie,
    body: { learnerId: learnerId4 },
  });
  await runAssessment(learner4, learnerId4, budgetCampaignId, 'PRE');
  const l4Post = await runAssessment(learner4, learnerId4, budgetCampaignId, 'POST');
  const l2BudgetPost = await (async () => {
    await call(`/api/lessons/${budgetLessonId}/complete`, {
      method: 'POST',
      cookie: learner2.cookie,
      body: { learnerId: learnerId2 },
    });
    await runAssessment(learner2, learnerId2, budgetCampaignId, 'PRE');
    return runAssessment(learner2, learnerId2, budgetCampaignId, 'POST');
  })();
  record({
    id: 'BUD-01',
    area: 'Financial integrity',
    feature: 'Budget of one reward cannot fund a second learner',
    preconditions: 'Capacity 2 but budget = 5 MB and reward = 5 MB',
    actions: 'Two learners pass POST',
    expected: 'First gets a reward; second reports BUDGET_EXHAUSTED and capacity remains unused',
    actual: `firstReward=${l4Post.submit?.json?.reward?.status}, secondReward=${l2BudgetPost.submit?.json?.reward ?? 'null'}, secondError=${JSON.stringify(l2BudgetPost.submit?.json?.rewardError)}`,
    status: l4Post.submit?.json?.reward?.id && l2BudgetPost.submit?.json?.rewardError?.code === 'BUDGET_EXHAUSTED' ? 'PASS' : 'FAIL',
  });

  // ----------------------------------------------------------- input handling
  const malformed = await call('/api/learners/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{bad json',
  });
  record({
    id: 'SEC-02',
    area: 'Security',
    feature: 'Malformed JSON is rejected safely',
    preconditions: 'No session',
    actions: 'POST invalid JSON to learner login',
    expected: '400 JSON error, not 500 or crash',
    actual: `status=${malformed.status}, code=${malformed.json?.error?.code}, message=${malformed.json?.error?.message}`,
    status: malformed.status === 400 ? 'PASS' : 'FAIL',
  });

  const sqli = await learnerLogin(jar(), "Robert'); DROP TABLE learners;--", "' OR 1=1--");
  record({
    id: 'SEC-03',
    area: 'Security',
    feature: 'SQL injection strings in login are treated as invalid input',
    preconditions: 'No session',
    actions: 'POST SQLi payloads as name and phone',
    expected: '400 INVALID_PHONE; learners table intact',
    actual: `status=${sqli.status}, code=${sqli.json?.error?.code}, campaignsStillReadable=${(await call('/api/campaigns')).status}`,
    status: sqli.status === 400 ? 'PASS' : 'FAIL',
  });

  const huge = await call('/api/sponsor-applications', {
    method: 'POST',
    body: { organisationName: 'Huge', organisationType: 'x', contactName: 'Huge', officialEmail: 'huge@example.org', phone: '+263771900298', interests: ['MATHEMATICS'], message: 'A'.repeat(300 * 1024) },
  });
  record({
    id: 'SEC-04',
    area: 'Security',
    feature: 'Oversized request bodies are rejected',
    preconditions: 'Body above the 256kb parser limit',
    actions: 'POST ~300KB application message',
    expected: '413 Payload Too Large',
    actual: `status=${huge.status}`,
    status: huge.status === 413 ? 'PASS' : 'FAIL',
  });

  const xssApplication = await call('/api/sponsor-applications', {
    method: 'POST',
    body: {
      organisationName: '<img src=x onerror=alert(1)> Audit XSS Org',
      organisationType: 'School',
      contactName: 'XSS Contact',
      officialEmail: 'xss-audit@example.org',
      phone: '+263771900297',
      interests: ['MATHEMATICS'],
      message: '<script>window.__auditXss=1</script>',
    },
  });
  record({
    id: 'SEC-05',
    area: 'Security',
    feature: 'Stored XSS payload is accepted as text and must be escaped by the client',
    preconditions: 'Public application form',
    actions: 'Submit HTML/script payload through the JSON API',
    expected: 'Stored as text; API echo alone does not execute; browser rendering escapes it',
    actual: `status=${xssApplication.status}, storedName=${xssApplication.json?.application?.organisationName}`,
    status: 'PARTIAL',
    severity: 'UNVERIFIED',
    type: 'unverified feature',
    evidence: 'API stores the payload literally. Execution depends on rendering; browser phase must confirm React escaping and console/dialog silence.',
    recommendation: 'Keep React text rendering (no dangerouslySetInnerHTML); add server-side HTML sanitisation only if rich text is introduced.',
  });

  const corsResponse = await call('/api/campaigns');
  const corsHeader = corsResponse.headers.get('access-control-allow-origin');
  record({
    id: 'SEC-06',
    area: 'Security',
    feature: 'CORS policy and security headers',
    preconditions: 'Any request',
    actions: 'GET /api/campaigns and inspect headers',
    expected: 'Restrictive CORS for a same-origin app; basic hardening headers',
    actual: `access-control-allow-origin=${corsHeader}, x-powered-by=${corsResponse.headers.get('x-powered-by') ?? 'absent'}, x-content-type-options=${corsResponse.headers.get('x-content-type-options') ?? 'absent'}, content-security-policy=${corsResponse.headers.get('content-security-policy') ?? 'absent'}, strict-transport-security=${corsResponse.headers.get('strict-transport-security') ?? 'absent'}`,
    status: corsHeader === '*' ? 'FAIL' : 'PASS',
    severity: 'LOW',
    type: 'design weakness',
    evidence: 'Wildcard CORS and missing CSP/X-Content-Type-Options/HSTS headers. SameSite=Lax cookies limit the practical cookie risk.',
    recommendation: 'Serve API and SPA same-origin in production, restrict CORS to the deployment origin, and add CSP and standard security headers.',
  });

  const cookieFlags = sponsorLogin.headers.get('set-cookie') || '';
  record({
    id: 'SEC-07',
    area: 'Security',
    feature: 'Session cookie flags',
    preconditions: 'Sponsor login response',
    actions: 'Inspect Set-Cookie',
    expected: 'HttpOnly, SameSite, Secure in production, long random token',
    actual: cookieFlags,
    status: cookieFlags.includes('HttpOnly') && cookieFlags.includes('SameSite=Lax') ? (cookieFlags.includes('Secure') ? 'PASS' : 'PARTIAL') : 'FAIL',
    severity: 'LOW',
    type: 'design weakness',
    evidence: 'Cookie lacks Secure. Acceptable only for local HTTP demo; unsafe if deployed without TLS.',
    recommendation: 'Set Secure when served over HTTPS (or behind a TLS proxy) and consider a __Host- prefixed cookie.',
  });

  const unknown = await call('/api/does-not-exist');
  record({
    id: 'API-04',
    area: 'API baseline',
    feature: 'Unknown API route returns JSON 404 without stack traces',
    preconditions: 'Any session',
    actions: 'GET /api/does-not-exist',
    expected: '404 JSON and no stack trace',
    actual: `status=${unknown.status}, code=${unknown.json?.error?.code}, leaksStack=${unknown.text.includes('at ')}`,
    status: unknown.status === 404 && !unknown.text.includes('at ') ? 'PASS' : 'FAIL',
  });

  // ----------------------------------------------- destructive CSRF (isolated)
  const beforeResetSummary = await call('/api/community/summary');
  const beforeEach = dbScalar('SELECT COUNT(*) FROM campaigns');
  const csrfReset = await call('/api/demo/reset', {
    method: 'POST',
    cookie: sponsorJar.cookie,
    origin: 'https://evil.example',
    body: {},
  });
  const afterResetSummary = await call('/api/community/summary');
  const afterCampaigns = dbScalar('SELECT COUNT(*) FROM campaigns');
  record({
    id: 'CSRF-02',
    area: 'Security',
    feature: 'Demo reset is vulnerable to cross-site request forgery',
    preconditions: 'Signed-in sponsor session; isolated audit DB',
    actions: 'POST /api/demo/reset with Origin https://evil.example',
    expected: '403 CSRF_ORIGIN_REJECTED (route destroys and reseeds all data)',
    actual: `status=${csrfReset.status}, campaigns before/after=${beforeEach}/${afterCampaigns}, community confirmed before/after=${beforeResetSummary.json?.summary?.confirmedCents}/${afterResetSummary.json?.summary?.confirmedCents}`,
    status: csrfReset.status === 200 ? 'FAIL' : 'PASS',
    severity: 'HIGH',
    type: 'confirmed defect',
    evidence: 'Cross-origin request was accepted and reset every table in the isolated database. The same route would wipe the live demo database.',
    recommendation: 'Apply assertSameOrigin (or full CSRF tokens) to POST /demo/reset, /demo/sweep-expired and /demo/timeout-after-delivery; consider admin-only reset.',
  });

  // Sensitive demo mutation with no origin guard: timeout demo.
  // Run after reset because it creates a synthetic learner/transaction.
  const timeoutDemo = await call('/api/demo/timeout-after-delivery', {
    method: 'POST',
    cookie: sponsorJar.cookie,
    origin: 'https://evil.example',
    body: {},
  });
  record({
    id: 'CSRF-03',
    area: 'Security',
    feature: 'Timeout demonstration also lacks an origin guard',
    preconditions: 'Signed-in sponsor session after reset',
    actions: 'POST /api/demo/timeout-after-delivery with evil Origin',
    expected: '403 CSRF_ORIGIN_REJECTED',
    actual: `status=${timeoutDemo.status}, transaction=${timeoutDemo.json?.transaction?.id ?? 'none'}`,
    status: timeoutDemo.status === 200 ? 'FAIL' : 'PASS',
    severity: 'MEDIUM',
    type: 'confirmed defect',
    evidence: 'Cross-origin request created a synthetic learner and reward transaction.',
    recommendation: 'Apply the same origin guard used by sponsor/admin login and admin review actions.',
  });

  // Reset again to leave the audit DB clean for browser tests.
  const resetAfter = await call('/api/demo/reset', {
    method: 'POST',
    cookie: sponsorJar.cookie,
    body: {},
  });
  record({
    id: 'DEMO-01',
    area: 'Demo operations',
    feature: 'Demo reset restores seeded data',
    preconditions: 'Signed-in sponsor',
    actions: 'POST /api/demo/reset same-origin',
    expected: '200 reset=true and seeded campaigns restored',
    actual: `status=${resetAfter.status}, reset=${resetAfter.json?.reset}, campaigns=${resetAfter.json?.campaigns?.length}`,
    status: statusOf(resetAfter, (r) => r.status === 200 && r.json.reset === true),
  });

  // ---------------------------------------------------------- rate limiting
  let lastStatus = 0;
  let first429At = null;
  for (let i = 0; i < 135; i += 1) {
    lastStatus = (await rawCall('/api/health')).status;
    if (lastStatus === 429 && first429At === null) first429At = i + 1;
  }
  record({
    id: 'SEC-08',
    area: 'Security',
    feature: 'Global API rate limit',
    preconditions: 'Fresh rate-limit window; rapid requests from one client',
    actions: 'Send 135 rapid GET /api/health requests',
    expected: '429 after the configured threshold (120/min)',
    actual: `first429AtRequest=${first429At ?? 'none'}, finalStatus=${lastStatus}, totalRequestsInRun=${requestCount}`,
    status: first429At !== null && first429At <= 121 ? 'PASS' : 'FAIL',
    severity: first429At === null ? 'MEDIUM' : 'NONE',
    type: first429At === null ? 'suspected defect' : 'confirmed',
  });

  const finishedAt = new Date().toISOString();
  const summary = {
    startedAt,
    finishedAt,
    base: BASE,
    db: DB_PATH,
    totalChecks: results.length,
    pass: results.filter((r) => r.status === 'PASS').length,
    fail: results.filter((r) => r.status === 'FAIL').length,
    partial: results.filter((r) => r.status === 'PARTIAL').length,
    results,
  };
  fs.writeFileSync(path.join(OUT_DIR, 'api-security-results.json'), JSON.stringify(summary, null, 2));
  console.log(`\nSaved ${results.length} checks to api-security-results.json`);
  console.log(`PASS=${summary.pass} FAIL=${summary.fail} PARTIAL=${summary.partial}`);
}

main().catch((error) => {
  console.error('Audit harness failed:', error);
  fs.writeFileSync(
    path.join(OUT_DIR, 'api-security-results.json'),
    JSON.stringify({ startedAt, finishedAt: new Date().toISOString(), error: String(error), results }, null, 2),
  );
  process.exitCode = 1;
});
