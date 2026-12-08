/* Crash-recovery experiment, phase 2: sweep after restart. */
import fs from 'node:fs';
const BASE = 'http://localhost:4020/api';
const phase1 = JSON.parse(fs.readFileSync('C:/Users/HomePC/Documents/Challenge_3/audit/logs/crash-phase1.json', 'utf8'));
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

await req('admin', 'POST', '/auth/admin/login', { email: 'admin@edureward.demo', accessCode: 'admin-demo' }, { origin: 'http://localhost:4020' });
const tx = await req('admin', 'GET', `/rewards/${phase1.txId}`);
const statusBeforeSweep = tx.body?.transaction?.status;

const sweep = await req('admin', 'POST', '/demo/sweep-expired', {});
const tx2 = await req('admin', 'GET', `/rewards/${phase1.txId}`);
const events = (tx2.body?.transaction?.events || []).map((e) => `${e.event_type}(${e.amount_mb}MB)`);
const prov = await req('admin', 'GET', '/provider/transactions');
const provRow = (prov.body?.transactions || []).find((r) => r.request_key === phase1.idemKey);

const out = {
  statusBeforeSweep,
  sweep: { status: sweep.status, expired: sweep.body?.expired, message: sweep.body?.message },
  statusAfterSweep: tx2.body?.transaction?.status,
  events,
  providerSays: provRow ? `${provRow.status} (${provRow.mode})` : 'NOT_FOUND',
  doubleSpendWindow: tx2.body?.transaction?.status === 'EXPIRED' && provRow?.status === 'PROCESSED',
};
fs.writeFileSync('C:/Users/HomePC/Documents/Challenge_3/audit/logs/crash-phase2.json', JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));

/* restore provider mode for the browser phase */
await req('admin', 'PUT', '/provider/mode', { mode: 'NORMAL' }, { origin: 'http://localhost:4020' });
console.log('provider mode restored to', (await req(null, 'GET', '/provider/status')).body?.mode);
