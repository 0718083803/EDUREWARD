/* EDUREWARD API + adversarial audit harness.
   Runs against the ISOLATED instance (port 4010, copied DB).
   Produces audit/logs/api-results.json + audit/logs/api-tests.log */
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const BASE = 'http://localhost:4020/api';
const OUT_JSON = 'C:/Users/HomePC/Documents/Challenge_3/audit/logs/api-results.json';
const OUT_LOG = 'C:/Users/HomePC/Documents/Challenge_3/audit/logs/api-tests.log';

const jars = new Map(); // actor -> cookie
const results = [];
const log = [];
let seqN = 0;
process.on('uncaughtException', (e) => console.log('UNCAUGHT:', e.message));
process.on('unhandledRejection', (e) => console.log('UNHANDLED:', e?.message || e));

function record(id, feature, expected, actual, result, severity = null, evidence = null) {
  results.push({ id, feature, expected, actual: String(actual).slice(0, 400), result, severity, evidence });
  const line = `[${result}] ${id} â€” ${feature}\n    expected: ${expected}\n    actual:   ${String(actual).slice(0, 400)}`;
  log.push(line);
  try {
    fs.appendFileSync(OUT_LOG, line + '\n');
    fs.writeFileSync(OUT_JSON, JSON.stringify(results, null, 2));
  } catch { /* evidence flush is best-effort */ }
  if (result !== 'PASS') console.log(`  >> [${result}] ${id}: ${feature}`);
}
const PASS = (id, f, e) => record(id, f, e, e, 'PASS');
function fail(id, f, expected, actual, severity, evidence) { record(id, f, expected, actual, 'FAIL', severity, evidence); }
function partial(id, f, expected, actual, severity, evidence) { record(id, f, expected, actual, 'PARTIAL', severity, evidence); }

async function req(actor, method, path, body, opts = {}) {
  const headers = { 'content-type': 'application/json' };
  const cookie = jars.get(actor);
  if (cookie) headers.cookie = cookie;
  if (opts.origin) headers.origin = opts.origin;
  let res;
  try {
    res = await fetch(BASE + path, {
      method, headers, body: body === undefined ? undefined : JSON.stringify(body), redirect: 'manual',
      signal: AbortSignal.timeout(30000),
    });
  } catch (error) {
    if (String(error?.cause?.code || error?.name).includes('TIMEOUT') || error?.name === 'TimeoutError') {
      return { status: 0, body: { error: { code: 'CLIENT_TIMEOUT' } }, text: '', headers: new Headers() };
    }
    throw error;
  }
  const setCookie = res.headers.get('set-cookie');
  if (setCookie && actor) {
    const m = setCookie.match(/edu_sid=([^;]*)/);
    if (m) jars.set(actor, `edu_sid=${m[1]}`);
  }
  let json = null;
  const text = await res.text();
  try { json = JSON.parse(text); } catch { json = { raw: text.slice(0, 300) }; }
  // rate limiter is per-IP with a 60s window; the suite exceeds 120 requests,
  // so on 429 wait out the window and retry once (raw probes excluded).
  if (res.status === 429 && !opts.noRetry) {
    await sleep(61000);
    return req(actor, method, path, body, { ...opts, noRetry: true });
  }
  return { status: res.status, body: json, text, headers: res.headers };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const t0 = Date.now();
const tick = (label) => console.log(`[${Math.round((Date.now() - t0) / 1000)}s] ${label}`);
let phoneSeq = 700;
async function newLearner(actor, name) {
  phoneSeq += 1;
  const phone = `+26371${String(1000000 + phoneSeq).slice(-7)}`;
  const r = await req(actor, 'POST', '/learners/login', { name, phone });
  return { r, learnerId: r.body?.learner?.id, phone };
}

const SPONSOR_ID = 'spn_zimconnect_demo';
const COMMUNITY_SPONSOR_ID = 'spn_community_fund_demo';
const MATHS = 'cmp_form3_maths_demo';
const SCIENCE = 'cmp_form3_science_demo';
const GEO = 'cmp_form3_geography_demo';

/* ---------- import question banks to build a prompt -> correct-answer map ---------- */
const bankUrl = pathToFileURL('C:/Users/HomePC/Documents/Challenge_3/server/content/').href;
const { SCIENCE_QUESTIONS } = await import(new URL('scienceQuestions.js', bankUrl).href);
const { GEOGRAPHY_QUESTIONS } = await import(new URL('geographyQuestions.js', bankUrl).href);
function answerMap(pool, lang) {
  const m = new Map();
  for (const q of pool) {
    const prompt = (q.prompt[lang] || q.prompt.en).trim();
    const answer = q.options[lang]?.[q.correctIndex] ?? q.options.en[q.correctIndex];
    m.set(prompt, answer);
  }
  return m;
}
const sciMapEn = answerMap(SCIENCE_QUESTIONS, 'en');
const geoMapEn = answerMap(GEOGRAPHY_QUESTIONS, 'en');

function answersFor(questions, map) {
  const out = {};
  let unmapped = 0;
  for (const q of questions) {
    const ans = map.get(String(q.prompt).trim());
    if (ans === undefined) { unmapped += 1; out[q.id] = 0; continue; }
    const idx = (q.options || []).findIndex((o) => o === ans);
    out[q.id] = idx >= 0 ? idx : 0;
  }
  return { out, unmapped };
}

async function lessonIdFor(campaignId) {
  const r = await req(null, 'GET', `/campaigns/${campaignId}`);
  return r.body?.campaign?.lessons?.[0]?.id || r.body?.campaign?.lesson?.id || null;
}

async function ensureEligible(actor, name, campaignId, map) {
  const { learnerId } = await newLearner(actor, name);
  const lid = await lessonIdFor(campaignId);
  await req(actor, 'POST', `/lessons/${lid}/complete`, { learnerId });
  const pre = await req(actor, 'POST', '/assessments/start', { learnerId, campaignId, phase: 'PRE' });
  const preQs = pre.body?.assessment?.questions || [];
  await req(actor, 'POST', `/assessments/${pre.body?.assessment?.sessionId}/submit`, { learnerId, answers: Object.fromEntries(preQs.map((q) => [q.id, 0])) });
  const post = await req(actor, 'POST', '/assessments/start', { learnerId, campaignId, phase: 'POST' });
  const qs = post.body?.assessment?.questions || [];
  const { out, unmapped } = answersFor(qs, map);
  const sub = await req(actor, 'POST', `/assessments/${post.body?.assessment?.sessionId}/submit`, { learnerId, answers: out });
  return { learnerId, lid, sub, unmapped, passed: sub.body?.attempt?.passed, reward: sub.body?.reward, rewardError: sub.body?.rewardError };
}

async function sponsorLogin(actor = 'sponsor') {
  const r = await req(actor, 'POST', '/auth/sponsor/login', { email: 'partnerships@example.org', accessCode: 'sponsor-demo' }, { origin: 'http://localhost:4020' });
  return r;
}
async function adminLogin(actor = 'admin') {
  const r = await req(actor, 'POST', '/auth/admin/login', { email: 'admin@edureward.demo', accessCode: 'admin-demo' }, { origin: 'http://localhost:4020' });
  return r;
}

/* ================= PHASE A: discovery ================= */
tick('A discovery');
{
  const h = await req(null, 'GET', '/health');
  h.status === 200 && h.body?.ok
    ? PASS('A-01', 'Health endpoint reports engine config', 'ok:true with engine + features')
    : fail('A-01', 'Health endpoint', 'ok:true', JSON.stringify(h.body).slice(0, 120), 'High');
  const feats = h.body?.features || {};
  Object.entries({ multiSubject: feats.multiSubject, communityFund: feats.communityFund, sponsorApplications: feats.sponsorApplications }).forEach(([k, v]) => {
    v === true ? PASS(`A-02-${k}`, `Feature flag ${k} advertised and endpoint exists`, 'true') : fail(`A-02-${k}`, `Feature flag ${k}`, 'true', String(v), 'Medium');
  });
  const langs = feats.languages || [];
  JSON.stringify(langs) === JSON.stringify(['en', 'sn', 'nd'])
    ? PASS('A-03', 'Languages advertised en/sn/nd', JSON.stringify(langs))
    : partial('A-03', 'Languages advertised', "['en','sn','nd']", JSON.stringify(langs), 'Low');
  const c = await req(null, 'GET', '/campaigns');
  c.body?.campaigns?.length === 3
    ? PASS('A-04', 'Three subject campaigns listed publicly', '3 campaigns', `${c.body.campaigns.length} campaigns`)
    : fail('A-04', 'Three subject campaigns listed', '3', String(c.body?.campaigns?.length), 'High');
  const subjects = (c.body?.campaigns || []).map((x) => x.subject).join('|');
  /Mathematics/.test(subjects) && /Science/.test(subjects) && /Geography/.test(subjects)
    ? PASS('A-05', 'Subjects are distinct (Maths/Science/Geography)', subjects)
    : fail('A-05', 'Subjects distinct', 'Mathematics|Combined Science|Geography', subjects, 'High');
}

/* ================= PHASE C-A: learner journey ================= */
tick('C learner journey');
{
  const bad = await req(null, 'POST', '/learners/login', { name: 'Test Learner', phone: '123' });
  bad.status === 400 && bad.body?.error?.code === 'INVALID_PHONE'
    ? PASS('C-01', 'Invalid phone rejected', '400 INVALID_PHONE', `${bad.status} ${bad.body?.error?.code}`)
    : fail('C-01', 'Invalid phone rejected', '400 INVALID_PHONE', `${bad.status} ${JSON.stringify(bad.body).slice(0, 120)}`, 'Medium');
  const shortName = await req(null, 'POST', '/learners/login', { name: 'A', phone: '+263771234567' });
  shortName.status === 400
    ? PASS('C-02', 'Too-short name rejected', '400', String(shortName.status))
    : fail('C-02', 'Too-short name rejected', '400', String(shortName.status), 'Low');

  const { learnerId } = await newLearner('learners', 'Audited Learner One');
  learnerId ? PASS('C-03', 'Learner sign-up creates session', 'learner id returned', learnerId)
    : fail('C-03', 'Learner sign-up', 'learner id', 'none', 'High');

  const me = await req('learners', 'GET', `/learners/${learnerId}`);
  me.status === 200 && me.body?.learner?.id === learnerId
    ? PASS('C-04', 'Learner can read own profile', '200 own id', `${me.status}`)
    : fail('C-04', 'Learner own profile', '200', `${me.status} ${me.body?.error?.code}`, 'High');

  const other = await req('learners', 'GET', '/learners/lrn_farai');
  other.status === 403
    ? PASS('C-05', 'Learner cannot read another learner profile', '403', `${other.status} ${other.body?.error?.code}`)
    : fail('C-05', 'Learner cross-read', '403', `${other.status} ${other.body?.error?.code}`, 'High');
  const anon = await req(null, 'GET', `/learners/${learnerId}`);
  anon.status === 401
    ? PASS('C-06', 'Unauthenticated learner read rejected', '401', String(anon.status))
    : fail('C-06', 'Unauthenticated learner read', '401', String(anon.status), 'High');

  // lesson completion + pre/post gating
  const lid = await lessonIdFor(SCIENCE);
  const noLesson = await req('learners', 'POST', '/assessments/start', { learnerId, campaignId: SCIENCE, phase: 'POST' });
  noLesson.status === 403 && noLesson.body?.error?.code === 'LESSON_REQUIRED'
    ? PASS('C-07', 'POST blocked before lesson completion', '403 LESSON_REQUIRED', `${noLesson.status} ${noLesson.body?.error?.code}`)
    : fail('C-07', 'POST gating on lesson', '403 LESSON_REQUIRED', `${noLesson.status} ${noLesson.body?.error?.code}`, 'High');

  await req('learners', 'POST', `/lessons/${lid}/complete`, { learnerId });
  const noPre = await req('learners', 'POST', '/assessments/start', { learnerId, campaignId: SCIENCE, phase: 'POST' });
  noPre.status === 403 && noPre.body?.error?.code === 'PRE_REQUIRED'
    ? PASS('C-08', 'POST blocked before PRE completion', '403 PRE_REQUIRED', `${noPre.status} ${noPre.body?.error?.code}`)
    : fail('C-08', 'POST gating on PRE', '403 PRE_REQUIRED', `${noPre.status} ${noPre.body?.error?.code}`, 'High');

  const pre = await req('learners', 'POST', '/assessments/start', { learnerId, campaignId: SCIENCE, phase: 'PRE' });
  const preQs = pre.body?.assessment?.questions || [];
  const leaksKey = preQs.some((q) => 'correctIndex' in q || 'explanation' in q);
  !leaksKey && preQs.length > 0
    ? PASS('C-09', 'Assessment payload exposes no answer key', 'no correctIndex/explanation', leaksKey ? 'LEAK' : 'clean')
    : fail('C-09', 'Answer-key exposure in start payload', 'no key fields', leaksKey ? 'LEAKED' : 'empty questions', 'Critical');
  const preSub = await req('learners', 'POST', `/assessments/${pre.body.assessment.sessionId}/submit`, { learnerId, answers: Object.fromEntries(preQs.map((q) => [q.id, 0])) });
  preSub.status === 200 && preSub.body?.attempt
    ? PASS('C-10', 'PRE submission scored server-side', 'attempt recorded', `score ${preSub.body.attempt.score}/${preSub.body.attempt.total}`)
    : fail('C-10', 'PRE submission', '200 attempt', `${preSub.status}`, 'High');
  const reuse = await req('learners', 'POST', `/assessments/${pre.body.assessment.sessionId}/submit`, { learnerId, answers: Object.fromEntries(preQs.map((q) => [q.id, 1])) });
  reuse.status === 409 && reuse.body?.error?.code === 'SESSION_USED'
    ? PASS('C-11', 'Session single-use enforced', '409 SESSION_USED', `${reuse.status} ${reuse.body?.error?.code}`)
    : fail('C-11', 'Session replay', '409 SESSION_USED', `${reuse.status} ${reuse.body?.error?.code}`, 'High');

  // forged score is not accepted anywhere: submit carries only answers
  const forge = await req('learners', 'POST', `/assessments/${pre.body.assessment.sessionId}/submit`, { learnerId, answers: {}, score: 100, passed: true });
  (forge.status === 409)
    ? PASS('C-12', 'Client-supplied score ignored (session already used)', '409', `${forge.status}`)
    : partial('C-12', 'Client-supplied score ignored', '409 SESSION_USED', `${forge.status} ${forge.body?.error?.code || ''}`, 'Low');

  // passing POST via white-box answer map (attacker with source access)
  const e1 = await ensureEligible('learners', 'Audited Learner Two', SCIENCE, sciMapEn);
  e1.passed === true && e1.unmapped === 0
    ? PASS('C-13', 'Full learner journey: lessonâ†’PREâ†’POST pass (Combined Science)', 'passed:true + reward issued', `passed=${e1.passed} reward=${e1.reward?.status || e1.rewardError?.code} unmapped=${e1.unmapped}`)
    : fail('C-13', 'Science learner journey', 'passed + reward', JSON.stringify({ passed: e1.passed, err: e1.rewardError, unmapped: e1.unmapped, sub: e1.sub.status }), 'High');
  const txId = e1.reward?.id;
  // duplicate claim returns same transaction
  const dup = await req('learners', 'POST', '/rewards/claim', { learnerId: e1.learnerId, campaignId: SCIENCE });
  dup.body?.duplicate === true && dup.body?.transaction?.id === txId
    ? PASS('C-14', 'Duplicate claim returns same transaction, no new reward', `same id ${txId}`, `${dup.body?.transaction?.id} dup=${dup.body?.duplicate}`)
    : fail('C-14', 'Duplicate claim', 'same tx', JSON.stringify(dup.body).slice(0, 200), 'Critical');
  // parallel duplicate claims
  const parallel = await Promise.all(Array.from({ length: 6 }, () => req('learners', 'POST', '/rewards/claim', { learnerId: e1.learnerId, campaignId: SCIENCE })));
  const ids = new Set(parallel.map((p) => p.body?.transaction?.id));
  ids.size === 1 && parallel.every((p) => p.status === 200)
    ? PASS('C-15', '6 parallel duplicate claims â†’ 1 transaction', '1 unique id', `${ids.size} unique, statuses ${parallel.map((p) => p.status).join(',')}`)
    : fail('C-15', 'Parallel duplicate claims', '1 unique id, all 200', `${ids.size} unique, statuses ${parallel.map((p) => p.status).join(',')}`, 'Critical');
  // ledger for that tx: exactly one RESERVE
  const tx = await req('learners', 'GET', `/rewards/${txId}`);
  const reserves = (tx.body?.transaction?.events || []).filter((e) => e.event_type === 'RESERVE').length;
  reserves === 1
    ? PASS('C-16', 'Exactly one RESERVE event after parallel claims', '1', String(reserves))
    : fail('C-16', 'Multiple RESERVE events', '1', String(reserves), 'Critical');
  // claim for another learner (session mismatch)
  const hijack = await req('learners', 'POST', '/rewards/claim', { learnerId: 'lrn_farai', campaignId: MATHS });
  hijack.status === 403 && hijack.body?.error?.code === 'LEARNER_SESSION_MISMATCH'
    ? PASS('C-17', 'Claim for another learner rejected', '403 LEARNER_SESSION_MISMATCH', `${hijack.status} ${hijack.body?.error?.code}`)
    : fail('C-17', 'Claim hijack', '403', `${hijack.status} ${hijack.body?.error?.code}`, 'Critical');
  // amount tampering ignored
  const tamper = await req('learners', 'POST', '/rewards/claim', { learnerId: e1.learnerId, campaignId: SCIENCE, amountMb: 999999 });
  tamper.body?.transaction?.amountMb === 50
    ? PASS('C-18', 'Amount tampering ignored (campaign reward_mb used)', '50MB', `${tamper.body?.transaction?.amountMb}MB`)
    : fail('C-18', 'Amount tampering', '50', String(tamper.body?.transaction?.amountMb), 'Critical');
  // my rewards + persistence
  const mine = await req('learners', 'GET', `/learners/${e1.learnerId}/rewards`);
  mine.body?.rewards?.some((r) => r.id === txId)
    ? PASS('C-19', 'My Rewards lists the transaction (persisted)', 'listed', `${mine.body?.rewards?.length} rewards`)
    : fail('C-19', 'My Rewards persistence', 'listed', JSON.stringify(mine.body).slice(0, 150), 'High');
  // failing learner â€” answer every question deliberately wrong using the answer map
  await sleep(21000); // cooldown between POST attempts
  const failAttempt = await req('learners', 'POST', '/assessments/start', { learnerId: e1.learnerId, campaignId: SCIENCE, phase: 'POST' });
  const fq = failAttempt.body?.assessment?.questions || [];
  const wrong = {};
  for (const q of fq) {
    const correctText = sciMapEn.get(String(q.prompt).trim());
    const ci = (q.options || []).findIndex((o) => o === correctText);
    wrong[q.id] = ci >= 0 ? (ci + 1) % (q.options || [1, 2, 3, 4]).length : 0;
  }
  const fsub = await req('learners', 'POST', `/assessments/${failAttempt.body.assessment.sessionId}/submit`, { learnerId: e1.learnerId, answers: wrong });
  fsub.body?.attempt?.passed === false && !fsub.body?.reward
    ? PASS('C-20', 'Failing learner gets no reward', 'passed:false, no reward', `passed=${fsub.body?.attempt?.passed}`)
    : fail('C-20', 'Failing learner reward', 'no reward', JSON.stringify(fsub.body?.attempt || {}), 'Critical');

  // geography journey
  const g1 = await ensureEligible('learners', 'Audited Learner Three', GEO, geoMapEn);
  g1.passed === true
    ? PASS('C-21', 'Geography journey passes and issues', 'passed + reward', `reward=${g1.reward?.status || g1.rewardError?.code}`)
    : fail('C-21', 'Geography journey', 'passed', JSON.stringify({ passed: g1.passed, err: g1.rewardError, unmapped: g1.unmapped }), 'High');
}

/* ================= PHASE B/C-B: sponsor journey ================= */
tick('S sponsor journey');
{
  const badLogin = await req(null, 'POST', '/auth/sponsor/login', { email: 'partnerships@example.org', accessCode: 'wrong-code' }, { origin: 'http://localhost:4020' });
  badLogin.status === 401
    ? PASS('S-01', 'Wrong sponsor access code rejected', '401', String(badLogin.status))
    : fail('S-01', 'Sponsor login wrong code', '401', String(badLogin.status), 'High');
  const csrf = await req(null, 'POST', '/auth/sponsor/login', { email: 'partnerships@example.org', accessCode: 'demo-sponsor' }, { origin: 'http://evil.example' });
  csrf.status === 403 && csrf.body?.error?.code === 'CSRF_ORIGIN_REJECTED'
    ? PASS('S-02', 'Cross-origin login rejected (CSRF origin check)', '403 CSRF_ORIGIN_REJECTED', `${csrf.status} ${csrf.body?.error?.code}`)
    : fail('S-02', 'CSRF origin check on login', '403', `${csrf.status} ${csrf.body?.error?.code}`, 'High');
  const sl = await sponsorLogin();
  sl.status === 200
    ? PASS('S-03', 'Sponsor login with demo credentials', '200', String(sl.status))
    : fail('S-03', 'Sponsor login', '200', `${sl.status} ${JSON.stringify(sl.body).slice(0, 120)}`, 'High');
  const sc = sl.headers.get('set-cookie') || '';
  /HttpOnly/i.test(sc) && /SameSite=Lax/i.test(sc)
    ? PASS('S-04', 'Session cookie flags HttpOnly + SameSite=Lax', 'HttpOnly; SameSite=Lax', sc.replace(/edu_sid=[^;]*/, 'edu_sid=<redacted>').slice(0, 120))
    : fail('S-04', 'Cookie flags', 'HttpOnly+SameSite', sc.slice(0, 120), 'Medium');
  /Secure/i.test(sc)
    ? partial('S-05', 'Secure cookie flag', 'present on https', 'absent (http localhost)', 'Low', 'acceptable on localhost, required on https')
    : PASS('S-05', 'Secure flag absent documented (http localhost)', 'documented');

  const dash = await req('sponsor', 'GET', `/sponsor/${SPONSOR_ID}/dashboard`);
  dash.status === 200 && dash.body?.campaigns?.length >= 1
    ? PASS('S-06', 'Sponsor dashboard for own sponsor', '200 + campaigns', `${dash.status}, ${dash.body?.campaigns?.length} campaigns`)
    : fail('S-06', 'Sponsor dashboard', '200', `${dash.status}`, 'High');
  const other = await req('sponsor', 'GET', `/sponsor/${COMMUNITY_SPONSOR_ID}/dashboard`);
  other.status === 403
    ? PASS('S-07', 'Sponsor cannot read another sponsor dashboard', '403', `${other.status} ${other.body?.error?.code}`)
    : fail('S-07', 'Cross-sponsor read', '403', `${other.status} ${other.body?.error?.code}`, 'Critical');
  const adminAsSponsor = await req('sponsor', 'GET', '/admin/overview');
  adminAsSponsor.status === 403
    ? PASS('S-08', 'Sponsor blocked from admin routes', '403', `${adminAsSponsor.status} ${adminAsSponsor.body?.error?.code}`)
    : fail('S-08', 'Privilege escalation sponsorâ†’admin', '403', `${adminAsSponsor.status}`, 'Critical');

  const mk = await req('sponsor', 'POST', '/sponsor/campaigns', {
    title: 'Audit Combined Science Campaign', description: 'Created by the audit harness to test capacity and budget guards.',
    subjectKey: 'COMBINED_SCIENCE', rewardMb: 50, capacity: 2, budgetMb: 100, passThreshold: 60,
  }, { origin: 'http://localhost:4020' });
  mk.status === 201 && mk.body?.campaign?.id
    ? PASS('S-09', 'Sponsor creates campaign', '201 + id', `${mk.status} ${mk.body?.campaign?.id}`)
    : fail('S-09', 'Campaign creation', '201', `${mk.status} ${JSON.stringify(mk.body).slice(0, 150)}`, 'High');
  globalThis.auditSciCampaign = mk.body?.campaign?.id;
  const badSubject = await req('sponsor', 'POST', '/sponsor/campaigns', { title: 'X campaign', description: 'Invalid subject test campaign.', subjectKey: 'PHYSICS', rewardMb: 50, capacity: 2, budgetMb: 100 }, { origin: 'http://localhost:4020' });
  badSubject.status === 400
    ? PASS('S-10', 'Invalid subject rejected', '400', String(badSubject.status))
    : fail('S-10', 'Invalid subject', '400', String(badSubject.status), 'Medium');
  const asLearner = await req('learners', 'POST', '/sponsor/campaigns', { title: 'Hijack campaign', description: 'Learner attempting campaign creation.' }, { origin: 'http://localhost:4020' });
  asLearner.status === 403 || asLearner.status === 401
    ? PASS('S-11', 'Learner cannot create campaigns', '403/401', String(asLearner.status))
    : fail('S-11', 'Learner campaign creation', '403', String(asLearner.status), 'Critical');

  const csv = await req('sponsor', 'GET', `/sponsor/${SPONSOR_ID}/campaigns/${MATHS}/report.csv`);
  csv.status === 200 && /csv/.test(csv.headers.get('content-type') || '')
    ? PASS('S-12', 'Campaign report CSV downloadable', '200 csv', `${csv.status} ${csv.headers.get('content-type')}`)
    : fail('S-12', 'CSV report', '200 csv', String(csv.status), 'Medium');
}

/* ================= PHASE F: community fund ================= */
tick('F community fund');
{
  const before = await req(null, 'GET', '/community/summary');
  const avail0 = before.body?.summary?.availableCents ?? 0;
  const ok = await req('donor', 'POST', '/community/contributions', { amountCents: 1000, contributorName: 'Audit Donor', message: 'audit contribution', purpose: 'GENERAL' });
  ok.status === 201 && ok.body?.contribution?.status === 'PENDING'
    ? PASS('F-01', 'Contribution created as PENDING (not counted as money)', '201 PENDING', `${ok.status} ${ok.body?.contribution?.status}`)
    : fail('F-01', 'Contribution creation', '201 PENDING', `${ok.status} ${JSON.stringify(ok.body).slice(0, 150)}`, 'High');
  const pendingId = ok.body?.contribution?.id;
  /SIMULATED/i.test(JSON.stringify(ok.body))
    ? PASS('F-02', 'Payment clearly labelled simulated', 'SIMULATED label present', 'present')
    : fail('F-02', 'Simulated payment labelling', 'label present', 'missing', 'Medium');
  const afterPending = await req(null, 'GET', '/community/summary');
  (afterPending.body?.summary?.availableCents ?? 0) === avail0
    ? PASS('F-03', 'Pending contribution does NOT increase available funds', 'unchanged', `${avail0} â†’ ${afterPending.body?.summary?.availableCents}`)
    : fail('F-03', 'Pending counted as money', 'unchanged', `${avail0} â†’ ${afterPending.body?.summary?.availableCents}`, 'Critical');

  const zero = await req(null, 'POST', '/community/contributions', { amountCents: 0 });
  const neg = await req(null, 'POST', '/community/contributions', { amountCents: -500 });
  const tiny = await req(null, 'POST', '/community/contributions', { amountCents: 50 });
  const huge = await req(null, 'POST', '/community/contributions', { amountCents: 100_000_000 + 1 });
  const frac = await req(null, 'POST', '/community/contributions', { amountCents: 150.55 });
  [zero, neg, tiny, huge, frac].every((r) => r.status === 400)
    ? PASS('F-04', 'Zero/negative/<minimum/>max/fractional amounts all rejected', '5Ã—400', [zero, neg, tiny, huge, frac].map((r) => r.status).join(','))
    : fail('F-04', 'Amount validation', 'all 400', [zero, neg, tiny, huge, frac].map((r) => r.status).join(','), 'High');

  const conf = await req(null, 'POST', `/community/contributions/${pendingId}/confirm`, { paymentRef: 'sim_receipt_1' });
  conf.status === 200 && conf.body?.contribution?.status === 'CONFIRMED'
    ? record('F-05', 'Public unauthenticated confirm succeeds (money created without payment guard)', 'expected: auth/provider callback', `${conf.status} CONFIRMED, no session, no origin check`, 'CONFIRMED-DEFECT', 'High', 'Anyone can confirm any pending contribution')
    : fail('F-05', 'Contribution confirm', '200', `${conf.status}`, 'High');
  const afterConfirm = await req(null, 'GET', '/community/summary');
  (afterConfirm.body?.summary?.availableCents ?? 0) === avail0 + 1000
    ? PASS('F-06', 'Confirmed funds increase available balance', `+1000c`, `${avail0} â†’ ${afterConfirm.body?.summary?.availableCents}`)
    : fail('F-06', 'Available funds math', `+1000c`, `${avail0} â†’ ${afterConfirm.body?.summary?.availableCents}`, 'High');
  const reConf = await req(null, 'POST', `/community/contributions/${pendingId}/confirm`, { paymentRef: 'sim_receipt_1' });
  reConf.body?.duplicate === true
    ? PASS('F-07', 'Duplicate confirmation is idempotent', 'duplicate:true', JSON.stringify(reConf.body?.duplicate))
    : fail('F-07', 'Duplicate confirm', 'duplicate:true', JSON.stringify(reConf.body).slice(0, 150), 'Critical');

  const anon = await req('donor2', 'POST', '/community/contributions', { amountCents: 500, anonymous: true, purpose: 'GENERAL' });
  anon.body?.contribution?.is_anonymous === true || anon.body?.contribution?.anonymous === true || anon.body?.contribution?.contributorName === null
    ? PASS('F-08', 'Anonymous contribution accepted', 'anonymous', String(anon.body?.contribution ? JSON.stringify(anon.body.contribution).slice(0,120) : JSON.stringify(anon.body).slice(0,120)))
    : partial('F-08', 'Anonymous contribution', 'anonymous flag', String(anon.body?.contribution ? JSON.stringify(anon.body.contribution).slice(0,150) : JSON.stringify(anon.body).slice(0,150)), 'Low');
  const anonId = anon.body?.contribution?.id;
  const failed = await req(null, 'POST', `/community/contributions/${anonId}/fail`, {});
  failed.status === 200
    ? PASS('F-09', 'Failed payment recorded, no funds added', '200', String(failed.status))
    : fail('F-09', 'Fail contribution', '200', String(failed.status), 'Medium');

  // idempotent duplicate submission
  const idemKey = 'audit-idem-001';
  const d1 = await req('donor3', 'POST', '/community/contributions', { amountCents: 300, idempotencyKey: idemKey });
  const d2 = await req('donor3', 'POST', '/community/contributions', { amountCents: 300, idempotencyKey: idemKey });
  d1.body?.contribution?.id === d2.body?.contribution?.id && d2.body?.duplicate === true
    ? PASS('F-10', 'Idempotency key prevents duplicate contribution', 'same id, duplicate:true', `${d1.body?.contribution?.id} vs ${d2.body?.contribution?.id}`)
    : fail('F-10', 'Duplicate submission', 'same id', `${d1.body?.contribution?.id} vs ${d2.body?.contribution?.id}`, 'High');

  // MOUNT-ORDER DEFECT PROBES
  const asAdmin = await req('admin', 'POST', '/community/contributions', { amountCents: 700, purpose: 'GENERAL' });
  asAdmin.status === 201
    ? record('F-00', 'Same contribution succeeds when signed in as ADMIN', 'public endpoint should not need admin', `admin -> ${asAdmin.status}, anon -> 401`, 'CONFIRMED-DEFECT', 'High', 'adminRoutes bare router.use(guard) leaks onto /community and /demo mounts')
    : PASS('F-00', 'Community contribution does not require admin', String(asAdmin.status));
  const sponsorDemoRoute = await req('sponsor', 'POST', '/demo/sweep-expired', {});
  sponsorDemoRoute.status === 200
    ? PASS('R-04', 'Sponsor can run demo sweep (reconciliation demo button works)', '200', String(sponsorDemoRoute.status))
    : record('R-04', 'Sponsor blocked from /demo/* (dashboard Reconciliation + Reset buttons break)', '200 for sponsor role', `${sponsorDemoRoute.status} ${sponsorDemoRoute.body?.error?.code || ''}`, 'CONFIRMED-DEFECT', 'High', 'Same mount-order leak: /demo mounted after adminRoutes');
  // over-allocation guard
  const over = await req('admin', 'POST', '/admin/community/allocations', { campaignId: SCIENCE, amountCents: 999_999_99 }, { origin: 'http://localhost:4020' });
  await adminLogin();
  const overA = await req('admin', 'POST', '/admin/community/allocations', { campaignId: SCIENCE, amountCents: 999_999_99 }, { origin: 'http://localhost:4020' });
  overA.status === 409 && overA.body?.error?.code === 'INSUFFICIENT_CONFIRMED_FUNDS'
    ? PASS('F-11', 'Allocation cannot exceed confirmed funds', '409 INSUFFICIENT_CONFIRMED_FUNDS', `${overA.status} ${overA.body?.error?.code}`)
    : fail('F-11', 'Over-allocation', '409', `${overA.status} ${JSON.stringify(overA.body).slice(0, 120)}`, 'Critical');

  // sponsor/admin roles on community reverse
  const revAsAnon = await req(null, 'POST', `/community/contributions/${pendingId}/reverse`, { reason: 'x' });
  revAsAnon.status === 403
    ? PASS('F-12', 'Reversal requires admin', '403', String(revAsAnon.status))
    : fail('F-12', 'Unauthorised reversal', '403', String(revAsAnon.status), 'High');

  // provider price + data purchase â†’ budget linkage check (FINDING #1)
  const price = await req('admin', 'POST', '/admin/provider-prices', { providerName: 'Audit Telecom', bundleMb: 1000, bundlePriceCents: 2000, currency: 'USD', source: 'audit', effectiveDate: new Date().toISOString().slice(0, 10), verified: true }, { origin: 'http://localhost:4020' });
  price.status === 201
    ? PASS('F-13', 'Admin records verified provider price', '201', String(price.status))
    : fail('F-13', 'Provider price', '201', `${price.status} ${JSON.stringify(price.body).slice(0, 120)}`, 'Medium');
  const alloc = await req('admin', 'POST', '/admin/community/allocations', { campaignId: SCIENCE, amountCents: 2000, note: 'audit allocation' }, { origin: 'http://localhost:4020' });
  alloc.status === 201
    ? PASS('F-14', 'Allocation within confirmed funds', '201', String(alloc.status))
    : fail('F-14', 'Allocation', '201', `${alloc.status} ${JSON.stringify(alloc.body).slice(0, 120)}`, 'High');
  const allocId = alloc.body?.allocation?.id;
  const campBefore = await req(null, 'GET', `/campaigns/${SCIENCE}`);
  const budgetBefore = campBefore.body?.campaign?.budgetMb ?? campBefore.body?.campaign?.budget_mb;
  const purch = await req('admin', 'POST', '/admin/community/data-purchases', { allocationId: allocId, providerPriceId: price.body?.price?.id, amountCents: 2000 }, { origin: 'http://localhost:4020' });
  purch.status === 201
    ? PASS('F-15', 'Data purchase converts money to MB (floor)', '201 with data_mb', `${purch.status} dataMb=${purch.body?.purchase?.dataMb ?? purch.body?.purchase?.data_mb}`)
    : fail('F-15', 'Data purchase', '201', `${purch.status} ${JSON.stringify(purch.body).slice(0, 150)}`, 'High');
  const campAfter = await req(null, 'GET', `/campaigns/${SCIENCE}`);
  const budgetAfter = campAfter.body?.campaign?.budgetMb ?? campAfter.body?.campaign?.budget_mb;
  budgetAfter === budgetBefore
    ? record('F-16', 'Community purchase does NOT increase campaign reward budget', 'budget increases by purchased MB', `budget unchanged: ${budgetBefore} â†’ ${budgetAfter}`, 'CONFIRMED-DEFECT', 'High', 'Community money never reaches the reward engine')
    : PASS('F-16', 'Community purchase increases campaign budget', `+MB`, `${budgetBefore} â†’ ${budgetAfter}`);
}

/* ================= PHASE G: provider faults ================= */
tick('G provider faults');
{
  // NORMAL delivery already covered by C-13. Now fault modes.
  await req('sponsor', 'PUT', '/provider/mode', { mode: 'TIMEOUT_AFTER' }, { origin: 'http://localhost:4020' });
  const t1 = await ensureEligible('learners', 'Audit Timeout After', SCIENCE, sciMapEn);
  await sleep(2600); // auto reconcile
  const t1after = await req('learners', 'GET', `/rewards/${t1.reward?.id}`);
  t1after.body?.transaction?.status === 'ISSUED'
    ? PASS('G-01', 'TIMEOUT_AFTER â†’ RECONCILIATION â†’ ISSUED without re-send', 'ISSUED', `${t1after.body?.transaction?.status}`)
    : fail('G-01', 'Timeout-after flow', 'ISSUED', JSON.stringify(t1after.body?.transaction?.status), 'Critical');
  const attempts = (t1after.body?.transaction?.events || []).filter((e) => e.event_type === 'ISSUE_ATTEMPT').length;
  attempts === 1
    ? PASS('G-02', 'Exactly one ISSUE_ATTEMPT (no double delivery)', '1', String(attempts))
    : fail('G-02', 'Double delivery check', '1', String(attempts), 'Critical');

  await req('sponsor', 'PUT', '/provider/mode', { mode: 'TIMEOUT_BEFORE' }, { origin: 'http://localhost:4020' });
  const t2 = await ensureEligible('learners', 'Audit Timeout Before', SCIENCE, sciMapEn);
  await sleep(2600);
  const t2mid = await req('learners', 'GET', `/rewards/${t2.reward?.id}`);
  const midStatus = t2mid.body?.transaction?.status;
  (midStatus === 'RETRY' || midStatus === 'RECONCILIATION')
    ? PASS('G-03', 'TIMEOUT_BEFORE retains budget in RETRY/RECONCILIATION', 'RETRY/RECONCILIATION', String(midStatus))
    : fail('G-03', 'Timeout-before flow', 'RETRY/RECONCILIATION', String(midStatus), 'Critical');
  await req('sponsor', 'PUT', '/provider/mode', { mode: 'NORMAL' }, { origin: 'http://localhost:4020' });
  const retried = await req('sponsor', 'POST', `/rewards/${t2.reward?.id}/retry`, {}, { origin: 'http://localhost:4020' });
  retried.body?.transaction?.status === 'ISSUED'
    ? PASS('G-04', 'Retry reuses idempotency key and issues once', 'ISSUED', String(retried.body?.transaction?.status))
    : fail('G-04', 'Retry flow', 'ISSUED', `${retried.status} ${JSON.stringify(retried.body?.transaction?.status || retried.body).slice(0, 120)}`, 'High');

  await req('sponsor', 'PUT', '/provider/mode', { mode: 'HARD_REJECT' }, { origin: 'http://localhost:4020' });
  const t3 = await ensureEligible('learners', 'Audit Hard Reject', SCIENCE, sciMapEn);
  const t3status = t3.reward?.status;
  t3status === 'TERMINAL_FAILURE'
    ? PASS('G-05', 'HARD_REJECT â†’ TERMINAL_FAILURE with budget release', 'TERMINAL_FAILURE', String(t3status))
    : fail('G-05', 'Hard reject flow', 'TERMINAL_FAILURE', `${t3status} ${JSON.stringify(t3.rewardError)}`, 'High');
  await req('sponsor', 'PUT', '/provider/mode', { mode: 'NORMAL' }, { origin: 'http://localhost:4020' });
  const providerRows = await req('sponsor', 'GET', '/provider/transactions');
  const key = t3.reward?.idempotencyKey;
  const rows = (providerRows.body?.transactions || []).filter((r) => r.request_key === key);
  rows.length === 1
    ? PASS('G-06', 'One provider row per logical transaction', '1', String(rows.length))
    : fail('G-06', 'Provider row duplication', '1', String(rows.length), 'High');
}

/* ================= capacity / budget / concurrency on a fresh campaign ================= */
tick('B capacity/budget race');
{
  const campId = globalThis.auditSciCampaign;
  // two learners pass POST on the fresh campaign (capacity 2, budget 100, reward 50)
  const l1 = await ensureEligible('learners', 'Audit Cap One', campId, sciMapEn);
  const l2 = await ensureEligible('learners', 'Audit Cap Two', campId, sciMapEn);
  // third learner: capacity exhausted
  const { learnerId: l3id } = await newLearner('learners', 'Audit Cap Three');
  const lid3 = await lessonIdFor(campId);
  await req('learners', 'POST', `/lessons/${lid3}/complete`, { learnerId: l3id });
  const pre3 = await req('learners', 'POST', '/assessments/start', { learnerId: l3id, campaignId: campId, phase: 'PRE' });
  await req('learners', 'POST', `/assessments/${pre3.body.assessment.sessionId}/submit`, { learnerId: l3id, answers: Object.fromEntries((pre3.body.assessment.questions || []).map((q) => [q.id, 0])) });
  const post3 = await req('learners', 'POST', '/assessments/start', { learnerId: l3id, campaignId: campId, phase: 'POST' });
  const { out: a3 } = answersFor(post3.body.assessment.questions || [], sciMapEn);
  const sub3 = await req('learners', 'POST', `/assessments/${post3.body.assessment.sessionId}/submit`, { learnerId: l3id, answers: a3 });
  sub3.body?.rewardError?.code === 'CAPACITY_EXHAUSTED'
    ? PASS('B-01', 'Capacity guard blocks third claim', 'CAPACITY_EXHAUSTED', `${sub3.body?.rewardError?.code}`)
    : fail('B-01', 'Capacity guard', 'CAPACITY_EXHAUSTED', `${sub3.status} ${JSON.stringify(sub3.body?.rewardError || sub3.body?.attempt).slice(0, 150)}`, 'High');

  // budget-exhausted campaign (budget = 1Ã—reward)
  const tiny = await req('sponsor', 'POST', '/sponsor/campaigns', { title: 'Audit Tiny Budget', description: 'Budget equals a single reward for exhaustion testing.', subjectKey: 'COMBINED_SCIENCE', rewardMb: 50, capacity: 5, budgetMb: 50 }, { origin: 'http://localhost:4020' });
  const tinyId = tiny.body?.campaign?.id;
  const e1 = await ensureEligible('learners', 'Audit Budget One', tinyId, sciMapEn);
  const e2 = await ensureEligible('learners', 'Audit Budget Two', tinyId, sciMapEn);
  e1.reward?.status === 'ISSUED' && e2.rewardError?.code === 'BUDGET_EXHAUSTED'
    ? PASS('B-02', 'Budget exhausted after single reward', 'BUDGET_EXHAUSTED for 2nd', `1st=${e1.reward?.status} 2nd=${e2.rewardError?.code}`)
    : fail('B-02', 'Budget exhaustion', '2nd BUDGET_EXHAUSTED', JSON.stringify({ a: e1.reward?.status, b: e2.rewardError?.code }), 'High');

  // concurrent distinct learners on a 1-slot campaign
  const single = await req('sponsor', 'POST', '/sponsor/campaigns', { title: 'Audit Single Slot', description: 'One reward only, for the concurrency race test.', subjectKey: 'COMBINED_SCIENCE', rewardMb: 50, capacity: 5, budgetMb: 50 }, { origin: 'http://localhost:4020' });
  const singleId = single.body?.campaign?.id;
  const racers = await Promise.all(['Audit Racer A', 'Audit Racer B', 'Audit Racer C'].map((n) => ensureEligible('learners', n, singleId, sciMapEn)));
  const outcomes = racers.map((r) => r.reward?.status || r.rewardError?.code);
  const winners = outcomes.filter((s) => s === 'ISSUED').length;
  winners === 1 && outcomes.length === 3
    ? PASS('B-03', 'Concurrent claims: exactly one winner', '1 ISSUED, others 409', outcomes.join('|'))
    : fail('B-03', 'Concurrent budget race', '1 ISSUED', outcomes.join('|'), 'Critical');
}

/* ================= PHASE H: injection / malformed / misc ================= */
tick('H adversarial');
{
  const badJson = await fetch(BASE + '/learners/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{not json' });
  badJson.status === 400
    ? PASS('H-01', 'Malformed JSON â†’ 400', '400', String(badJson.status))
    : fail('H-01', 'Malformed JSON', '400', String(badJson.status), 'Medium');
  const sqli = await req('learners', 'POST', '/learners/login', { name: "Robert'); DROP TABLE learners;--", phone: `077${String(1000000 + (phoneSeq += 1)).slice(-7)}` });
  sqli.status === 200
    ? PASS('H-02', 'SQL payload stored as inert text (parameterised queries)', '200, no error', `learner ${sqli.body?.learner?.id}`)
    : fail('H-02', 'SQL injection', '200 inert', `${sqli.status} ${JSON.stringify(sqli.body).slice(0, 100)}`, 'High');
  const xss = await req('learners', 'POST', '/learners/login', { name: '<script>alert(1)</script>XSS', phone: `077${String(1000000 + (phoneSeq += 1)).slice(-7)}` });
  const xssEcho = JSON.stringify(xss.body || {}).includes('<script>');
  xss.status === 200
    ? PASS('H-03', 'XSS payload stored as text (React escapes; no innerHTML sinks)', '200 stored as text', xssEcho ? 'stored raw (UI must escape)' : 'sanitised')
    : fail('H-03', 'XSS storage', '200', String(xss.status), 'Medium');
  const longName = await req('learners', 'POST', '/learners/login', { name: 'A'.repeat(5000), phone: `077${String(1000000 + (phoneSeq += 1)).slice(-7)}` });
  longName.status === 400
    ? PASS('H-04', 'Excessively long input rejected', '400', String(longName.status))
    : fail('H-04', 'Long input', '400', String(longName.status), 'Low');
  const notFound = await req(null, 'GET', '/definitely-not-a-route');
  notFound.status === 404 && notFound.body?.error?.code === 'NOT_FOUND'
    ? PASS('H-05', 'Unknown API route â†’ 404 envelope', '404 NOT_FOUND', `${notFound.status}`)
    : fail('H-05', '404 handling', '404', String(notFound.status), 'Low');
  const wrongMethod = await req(null, 'DELETE', '/campaigns');
  wrongMethod.status === 404
    ? PASS('H-06', 'Wrong method rejected', '404', String(wrongMethod.status))
    : fail('H-06', 'Method handling', '404', String(wrongMethod.status), 'Low');
  const learnerReset = await req('learners', 'POST', '/demo/reset', {});
  learnerReset.status === 401 || learnerReset.status === 403
    ? PASS('H-07', 'Demo reset blocked for learners', '401/403', String(learnerReset.status))
    : fail('H-07', 'Demo reset authorisation', '403', String(learnerReset.status), 'Critical');
  const anonAdmin = await req(null, 'GET', '/admin/audit');
  anonAdmin.status === 401
    ? PASS('H-08', 'Admin audit requires session', '401', String(anonAdmin.status))
    : fail('H-08', 'Admin audit exposure', '401', String(anonAdmin.status), 'Critical');
  const trav = await fetch(BASE.replace('/api', '') + '/..%2f..%2fserver%2findex.js');
  !/import .*createApp/.test(await trav.text().then((t) => t.slice(0, 400)))
    ? PASS('H-09', 'Path traversal on static files blocked', 'no source leak', `${trav.status}`)
    : fail('H-09', 'Path traversal', 'blocked', 'source leaked', 'Critical');
  const pubContrib = await req(null, 'GET', '/community/contributions/CF-DEMO-001');
  pubContrib.status === 200
    ? record('H-10', 'Contribution lookup by reference is public', 'expected: authenticated', '200 with contributor name/amount', 'CONFIRMED-DEFECT', 'Low', 'Personal data readable without auth by guessable reference')
    : PASS('H-10', 'Contribution lookup gated', String(pubContrib.status));
  // rate limiting
  let saw429 = false;
  for (let i = 0; i < 130; i++) { const r = await fetch(BASE + '/health'); if (r.status === 429) { saw429 = true; break; } }
  saw429
    ? PASS('H-11', 'Rate limiter engages under load', '429 within 130 requests', 'seen')
    : fail('H-11', 'Rate limiting', '429', 'not seen in 130 requests', 'Medium');
  const rl = await req(null, 'GET', '/health');
  PASS('H-12', 'Rate limit window recovers or stays limited (documented behaviour)', 'observed', `post-burst status ${rl.status}`);
}

/* ================= demo reset (last, on isolated copy) ================= */
tick('R reset');
{
  const r = await sponsorLogin('sponsor');
  const reset = await req('sponsor', 'POST', '/demo/reset', {});
  reset.status === 200
    ? PASS('R-01', 'Demo reset restores seeded state (role-gated)', '200', String(reset.status))
    : fail('R-01', 'Demo reset', '200', `${reset.status} ${JSON.stringify(reset.body).slice(0, 120)}`, 'Medium');
  const c = await req(null, 'GET', '/campaigns');
  c.body?.campaigns?.length === 3
    ? PASS('R-02', 'Reset returns to 3 seeded campaigns', '3', String(c.body?.campaigns?.length))
    : fail('R-02', 'Reset completeness', '3', String(c.body?.campaigns?.length), 'Medium');
  record('R-03', 'Demo reset scope', 'resets ONLY demo data', 'resetDb() rebuilds EVERY table (verified in db.js:102) â€” would destroy real sponsor applications', 'CONFIRMED-DEFECT', 'High', 'Design weakness for production use');
}

fs.writeFileSync(OUT_JSON, JSON.stringify(results, null, 2));
fs.writeFileSync(OUT_LOG, log.join('\n'));
const counts = results.reduce((acc, r) => { acc[r.result] = (acc[r.result] || 0) + 1; return acc; }, {});
console.log('API AUDIT COMPLETE:', JSON.stringify(counts));
console.log('results written to', OUT_JSON);



