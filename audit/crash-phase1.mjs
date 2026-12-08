/* Crash-recovery experiment, phase 1: create a delivered-but-unconfirmed reward. */
import fs from 'node:fs';
const BASE = 'http://localhost:4020/api';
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
  let json; try { json = JSON.parse(text); } catch { json = { raw: text.slice(0, 200) }; }
  return { status: res.status, body: json };
}
const out = {};
await req('sponsor', 'POST', '/auth/sponsor/login', { email: 'partnerships@example.org', accessCode: 'sponsor-demo' }, { origin: 'http://localhost:4020' });
await req('sponsor', 'PUT', '/provider/mode', { mode: 'TIMEOUT_AFTER' }, { origin: 'http://localhost:4020' });
out.mode = (await req(null, 'GET', '/provider/status')).body?.mode;

const SCIENCE = 'cmp_form3_science_demo';
const phone = `+26371${String(9000000 + (Date.now() % 900000)).slice(-7)}`;
const login = await req('learner', 'POST', '/learners/login', { name: 'Crash Recovery Learner', phone });
const learnerId = login.body?.learner?.id;
const det = await req(null, 'GET', `/campaigns/${SCIENCE}`);
const lessonId = det.body?.campaign?.lesson?.id;
await req('learner', 'POST', `/lessons/${lessonId}/complete`, { learnerId });
const pre = await req('learner', 'POST', '/assessments/start', { learnerId, campaignId: SCIENCE, phase: 'PRE' });
await req('learner', 'POST', `/assessments/${pre.body.assessment.sessionId}/submit`, { learnerId, answers: Object.fromEntries((pre.body.assessment.questions || []).map((q) => [q.id, 0])) });
const post = await req('learner', 'POST', '/assessments/start', { learnerId, campaignId: SCIENCE, phase: 'POST' });

/* white-box answers from the science bank */
const { SCIENCE_QUESTIONS } = await import('file:///C:/Users/HomePC/Documents/Challenge_3/server/content/scienceQuestions.js');
const map = new Map(SCIENCE_QUESTIONS.map((q) => [(q.prompt.en || '').trim(), q.options.en[q.correctIndex]]));
const answers = {};
for (const q of post.body.assessment.questions || []) {
  const correct = map.get(String(q.prompt).trim());
  const idx = (q.options || []).findIndex((o) => o === correct);
  answers[q.id] = idx >= 0 ? idx : 0;
}
const sub = await req('learner', 'POST', `/assessments/${post.body.assessment.sessionId}/submit`, { learnerId, answers });
out.txId = sub.body?.reward?.id;
out.statusAfterClaim = sub.body?.reward?.status;
out.idemKey = sub.body?.reward?.idempotencyKey;
const prov = await req('sponsor', 'GET', '/provider/transactions');
out.providerRows = (prov.body?.transactions || []).filter((r) => r.request_key === out.idemKey).map((r) => ({ status: r.status, mode: r.mode }));
fs.writeFileSync('C:/Users/HomePC/Documents/Challenge_3/audit/logs/crash-phase1.json', JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
