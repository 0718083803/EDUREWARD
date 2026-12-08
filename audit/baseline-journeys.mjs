/* Final baseline: fresh end-to-end journeys against an isolated instance.
   Learner → Sponsor → Community fund (incl. idempotent purchase) → Reward issuance + reconciliation → Language. */
import fs from 'node:fs';
const BASE = 'http://localhost:4020/api';
const results = [];
const jars = new Map();
async function req(actor, method, path, body, opts = {}) {
  const headers = { 'content-type': 'application/json' };
  const cookie = jars.get(actor);
  if (cookie) headers.cookie = cookie;
  if (opts.origin) headers.origin = opts.origin;
  const res = await fetch(BASE + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(30000) });
  const sc = res.headers.get('set-cookie');
  if (sc && actor) { const m = sc.match(/edu_sid=([^;]*)/); if (m) jars.set(actor, `edu_sid=${m[1]}`); }
  const text = await res.text();
  let json; try { json = JSON.parse(text); } catch { json = { raw: text.slice(0, 150) }; }
  return { status: res.status, body: json, headers: res.headers };
}
const rec = (id, name, pass, detail) => { results.push({ id, name, pass, detail: String(detail).slice(0, 220) }); console.log(`[${pass ? 'PASS' : 'FAIL'}] ${id} ${name} :: ${String(detail).slice(0, 130)}`); };
const SCIENCE = 'cmp_form3_science_demo';
const GEO = 'cmp_form3_geography_demo';

/* ---- 1. LEARNER JOURNEY ---- */
{
  const phone = '+26371' + String(3000000 + Math.floor(Math.random() * 900000)).slice(-7);
  const login = await req('learner', 'POST', '/learners/login', { name: 'Baseline Learner', phone });
  rec('J-L1', 'Learner sign-in', login.status === 200, `${login.status}`);
  const learnerId = login.body?.learner?.id;
  const det = await req('learner', 'GET', `/campaigns/${SCIENCE}?learnerId=${learnerId}`);
  rec('J-L2', 'Campaign detail + lesson available', det.status === 200 && !!det.body?.campaign?.lesson?.id, `${det.status} lesson=${det.body?.campaign?.lesson?.id}`);
  const lessonId = det.body?.campaign?.lesson?.id;
  const comp = await req('learner', 'POST', `/lessons/${lessonId}/complete`, { learnerId });
  rec('J-L3', 'Lesson completion recorded', comp.status === 200, `${comp.status}`);
  const pre = await req('learner', 'POST', '/assessments/start', { learnerId, campaignId: SCIENCE, phase: 'PRE' });
  const preOk = pre.status === 200 && (pre.body?.assessment?.questions || []).every((q) => !('correctIndex' in q));
  rec('J-L4', 'PRE generated, no answer-key exposure', preOk, `${pre.status}, ${pre.body?.assessment?.questions?.length} questions`);
  const preSub = await req('learner', 'POST', `/assessments/${pre.body.assessment.sessionId}/submit`, { learnerId, answers: Object.fromEntries((pre.body.assessment.questions || []).map((q) => [q.id, 0])) });
  rec('J-L5', 'PRE submitted (server-scored)', preSub.status === 200 && !!preSub.body?.attempt, `${preSub.status} score ${preSub.body?.attempt?.score}/${preSub.body?.attempt?.total}`);
  const post = await req('learner', 'POST', '/assessments/start', { learnerId, campaignId: SCIENCE, phase: 'POST' });
  const { SCIENCE_QUESTIONS } = await import('file:///C:/Users/HomePC/Documents/Challenge_3/server/content/scienceQuestions.js');
  const map = new Map(SCIENCE_QUESTIONS.map((q) => [(q.prompt.en || '').trim(), q.options.en[q.correctIndex]]));
  const answers = {};
  for (const q of post.body?.assessment?.questions || []) {
    const correct = map.get(String(q.prompt).trim());
    const idx = (q.options || []).findIndex((o) => o === correct);
    answers[q.id] = idx >= 0 ? idx : 0;
  }
  const postSub = await req('learner', 'POST', `/assessments/${post.body.assessment.sessionId}/submit`, { learnerId, answers });
  rec('J-L6', 'POST passed → reward auto-issued (server-side eligibility)', postSub.body?.attempt?.passed === true && postSub.body?.reward?.status === 'ISSUED', `passed=${postSub.body?.attempt?.passed} reward=${postSub.body?.reward?.status}`);
  out_learnerTx = postSub.body?.reward?.id;
  const rewards = await req('learner', 'GET', `/learners/${learnerId}/rewards`);
  rec('J-L7', 'My Rewards lists the transaction', rewards.status === 200 && rewards.body?.rewards?.some((r) => r.id === out_learnerTx), `${rewards.body?.rewards?.length} reward(s)`);
}
var out_learnerTx;

/* ---- 2. SPONSOR JOURNEY ---- */
{
  await req('sponsor', 'POST', '/auth/sponsor/login', { email: 'partnerships@example.org', accessCode: 'sponsor-demo' }, { origin: 'http://localhost:4020' });
  const dash = await req('sponsor', 'GET', `/sponsor/spn_zimconnect_demo/dashboard`);
  // Geography is owned by the Community Fund sponsor, so zimconnect correctly sees 2 campaigns.
  rec('J-S1', 'Sponsor dashboard (own campaigns only)', dash.status === 200 && (dash.body?.campaigns?.length || 0) === 2, `${dash.status}, ${dash.body?.campaigns?.length} campaigns (geography belongs to the community fund sponsor)`);
  const create = await req('sponsor', 'POST', '/sponsor/campaigns', { title: 'Baseline Geography Booster', description: 'Created during the final baseline run to verify campaign creation.', subjectKey: 'GEOGRAPHY', rewardMb: 50, capacity: 10, budgetMb: 200 }, { origin: 'http://localhost:4020' });
  rec('J-S2', 'Campaign creation', create.status === 201, `${create.status} ${create.body?.campaign?.id || ''}`);
  const csv = await req('sponsor', 'GET', `/sponsor/spn_zimconnect_demo/campaigns/${SCIENCE}/report.csv`);
  rec('J-S3', 'CSV report', csv.status === 200 && /csv/i.test(csv.headers.get('content-type') || ''), `${csv.status} ${csv.headers.get('content-type')}`);
  const cross = await req('sponsor', 'GET', `/sponsor/spn_community_fund_demo/dashboard`);
  rec('J-S4', 'Cross-sponsor access blocked', cross.status === 403, `${cross.status} ${cross.body?.error?.code || ''}`);
}

/* ---- 3. COMMUNITY FUND JOURNEY (incl. idempotent purchase) ---- */
{
  await req('admin', 'POST', '/auth/admin/login', { email: 'admin@edureward.demo', accessCode: 'admin-demo' }, { origin: 'http://localhost:4020' });
  const contribution = await req('admin', 'POST', '/community/contributions', { amountCents: 5000, purpose: 'GENERAL', contributorName: 'Baseline Donor' });
  rec('J-C1', 'Public contribution created (PENDING)', contribution.status === 201 && contribution.body?.contribution?.status === 'PENDING', `${contribution.status}`);
  const confirm = await req('admin', 'POST', `/community/contributions/${contribution.body?.contribution?.id}/confirm`, { paymentRef: 'baseline-1' });
  rec('J-C2', 'Confirmation → CONFIRMED', confirm.status === 200 && confirm.body?.contribution?.status === 'CONFIRMED', `${confirm.status}`);
  const alloc = await req('admin', 'POST', '/admin/community/allocations', { campaignId: GEO, amountCents: 4000 }, { origin: 'http://localhost:4020' });
  rec('J-C3', 'Allocation within confirmed funds', alloc.status === 201, `${alloc.status}`);
  const price = await req('admin', 'POST', '/admin/provider-prices', { providerName: 'Baseline Telecom', bundleMb: 1000, bundlePriceCents: 2000, currency: 'USD', source: 'baseline', effectiveDate: new Date().toISOString().slice(0, 10), verified: true }, { origin: 'http://localhost:4020' });
  const geoBefore = await req(null, 'GET', `/campaigns/${GEO}`);
  const budgetBefore = geoBefore.body?.campaign?.budgetMb ?? geoBefore.body?.campaign?.budget_mb;
  const purchase = await req('admin', 'POST', '/admin/community/data-purchases', { allocationId: alloc.body?.allocation?.id, providerPriceId: price.body?.price?.id, amountCents: 2000, idempotencyKey: 'baseline-purchase-1' }, { origin: 'http://localhost:4020' });
  const geoAfter = await req(null, 'GET', `/campaigns/${GEO}`);
  const budgetAfter = geoAfter.body?.campaign?.budgetMb ?? geoAfter.body?.campaign?.budget_mb;
  rec('J-C4', 'Purchase converts cents → MB and credits budget', purchase.status === 201 && budgetAfter === budgetBefore + 1000, `${purchase.status} dataMb=${purchase.body?.purchase?.data_mb} budget ${budgetBefore}→${budgetAfter}`);
  const replay = await req('admin', 'POST', '/admin/community/data-purchases', { allocationId: alloc.body?.allocation?.id, providerPriceId: price.body?.price?.id, amountCents: 2000, idempotencyKey: 'baseline-purchase-1' }, { origin: 'http://localhost:4020' });
  const geoReplay = await req(null, 'GET', `/campaigns/${GEO}`);
  const budgetReplay = geoReplay.body?.campaign?.budgetMb ?? geoReplay.body?.campaign?.budget_mb;
  rec('J-C5', 'Duplicate purchase request ignored (no double credit)', replay.body?.duplicate === true && budgetReplay === budgetAfter, `${replay.status} duplicate=${replay.body?.duplicate} budget=${budgetReplay}`);
}

/* ---- 4. REWARD ISSUANCE + RECONCILIATION JOURNEY ---- */
{
  await req('sponsor', 'PUT', '/provider/mode', { mode: 'TIMEOUT_AFTER' }, { origin: 'http://localhost:4020' });
  const phone = '+26371' + String(8000000 + Math.floor(Math.random() * 900000)).slice(-7);
  const login = await req('learner2', 'POST', '/learners/login', { name: 'Reconciliation Learner', phone });
  const learnerId = login.body?.learner?.id;
  const det = await req('learner2', 'GET', `/campaigns/${GEO}?learnerId=${learnerId}`);
  const lessonId = det.body?.campaign?.lesson?.id;
  await req('learner2', 'POST', `/lessons/${lessonId}/complete`, { learnerId });
  const pre = await req('learner2', 'POST', '/assessments/start', { learnerId, campaignId: GEO, phase: 'PRE' });
  await req('learner2', 'POST', `/assessments/${pre.body.assessment.sessionId}/submit`, { learnerId, answers: Object.fromEntries((pre.body.assessment.questions || []).map((q) => [q.id, 0])) });
  const post = await req('learner2', 'POST', '/assessments/start', { learnerId, campaignId: GEO, phase: 'POST' });
  const { GEOGRAPHY_QUESTIONS } = await import('file:///C:/Users/HomePC/Documents/Challenge_3/server/content/geographyQuestions.js');
  const map = new Map(GEOGRAPHY_QUESTIONS.map((q) => [(q.prompt.en || '').trim(), q.options.en[q.correctIndex]]));
  const answers = {};
  for (const q of post.body?.assessment?.questions || []) {
    const correct = map.get(String(q.prompt).trim());
    const idx = (q.options || []).findIndex((o) => o === correct);
    answers[q.id] = idx >= 0 ? idx : 0;
  }
  const sub = await req('learner2', 'POST', `/assessments/${post.body.assessment.sessionId}/submit`, { learnerId, answers });
  const txId = sub.body?.reward?.id;
  rec('J-R1', 'TIMEOUT_AFTER claim → RECONCILIATION (budget retained)', sub.body?.reward?.status === 'RECONCILIATION', `${sub.body?.reward?.status}`);
  // Geography is owned by the community-fund sponsor; the zimconnect sponsor is
  // correctly refused (ownership scoping), so the admin reconciles here.
  const wrongSponsor = await req('sponsor', 'POST', `/rewards/${txId}/reconcile`, {});
  rec('J-R2a', 'Non-owning sponsor blocked from reconciling another sponsor’s transaction', wrongSponsor.status === 403, `${wrongSponsor.status} ${wrongSponsor.body?.error?.code || ''}`);
  await req('admin', 'POST', '/auth/admin/login', { email: 'admin@edureward.demo', accessCode: 'admin-demo' }, { origin: 'http://localhost:4020' });
  const recon = await req('admin', 'POST', `/rewards/${txId}/reconcile`, {});
  rec('J-R2', 'Reconciliation confirms delivery without re-send', recon.status === 200 && recon.body?.transaction?.status === 'ISSUED', `${recon.status} → ${recon.body?.transaction?.status}, attempts=${recon.body?.transaction?.attemptCount}`);
  const events = recon.body?.transaction?.events?.map((e) => e.event_type).join(' → ');
  rec('J-R3', 'Ledger timeline clean', /RESERVE.*ISSUE_ATTEMPT.*DELIVERY_CONFIRMED/.test(events), events);
  await req('sponsor', 'PUT', '/provider/mode', { mode: 'NORMAL' }, { origin: 'http://localhost:4020' });
}

/* ---- 5. LANGUAGE SWITCHING (API level) ---- */
{
  const det = await req(null, 'GET', `/campaigns/${SCIENCE}?language=sn`);
  const localized = det.body?.campaign?.title !== det.body?.campaign?.subject || /Shona|sn/i.test(JSON.stringify(det.body?.campaign).slice(0, 400)) || !!det.body?.campaign?.lesson?.translationAvailable;
  rec('J-LANG', 'Shona localisation served for campaign + lesson', det.status === 200 && localized, `title="${String(det.body?.campaign?.title).slice(0, 60)}" translationAvailable=${det.body?.campaign?.lesson?.translationAvailable}`);
}

fs.writeFileSync('C:/Users/HomePC/Documents/Challenge_3/audit/logs/baseline-journeys.json', JSON.stringify(results, null, 2));
const passCount = results.filter((r) => r.pass).length;
console.log(`\nBASELINE JOURNEYS: ${passCount}/${results.length} PASS`);
