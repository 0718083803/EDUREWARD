/* Verification of the four audit P0 fixes (isolated instance on :4020). */
import fs from 'node:fs';
const BASE = 'http://localhost:4020/api';
const out = {};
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
const SCIENCE = 'cmp_form3_science_demo';

// P0-1 (fixed upstream): public contribution now 201 without any session
const anon = await req(null, 'POST', '/community/contributions', { amountCents: 1000, purpose: 'GENERAL', contributorName: 'P0 Verify' });
out.p1_publicContribution = { status: anon.status, state: anon.body?.contribution?.status, pass: anon.status === 201 };

// P0-4: sponsor CSV report
await req('sponsor', 'POST', '/auth/sponsor/login', { email: 'partnerships@example.org', accessCode: 'sponsor-demo' }, { origin: 'http://localhost:4020' });
const csv = await req('sponsor', 'GET', `/sponsor/spn_zimconnect_demo/campaigns/cmp_form3_maths_demo/report.csv`);
out.p4_csv = { status: csv.status, contentType: csv.headers.get('content-type'), pass: csv.status === 200 && /csv/i.test(csv.headers.get('content-type') || '') };

// P0-2: money loop closes — confirm 2000c, allocate, purchase, budget rises
await req('admin', 'POST', '/auth/admin/login', { email: 'admin@edureward.demo', accessCode: 'admin-demo' }, { origin: 'http://localhost:4020' });
const c1 = await req('admin', 'POST', '/community/contributions', { amountCents: 2000, purpose: 'GENERAL' });
await req('admin', 'POST', `/community/contributions/${c1.body?.contribution?.id}/confirm`, { paymentRef: 'p0verify' });
const before = await req(null, 'GET', `/campaigns/${SCIENCE}`);
const budgetBefore = before.body?.campaign?.budgetMb ?? before.body?.campaign?.budget_mb;
const alloc = await req('admin', 'POST', '/admin/community/allocations', { campaignId: SCIENCE, amountCents: 2000 }, { origin: 'http://localhost:4020' });
const priceId = (await req('admin', 'GET', '/admin/provider-prices')).body?.prices?.find((p) => p.verified === 1)?.id;
const purch = await req('admin', 'POST', '/admin/community/data-purchases', { allocationId: alloc.body?.allocation?.id, providerPriceId: priceId, amountCents: 2000 }, { origin: 'http://localhost:4020' });
const after = await req(null, 'GET', `/campaigns/${SCIENCE}`);
const budgetAfter = after.body?.campaign?.budgetMb ?? after.body?.campaign?.budget_mb;
out.p2_budgetLoop = { purchase: purch.status, dataMb: purch.body?.purchase?.dataMb ?? purch.body?.purchase?.data_mb, budgetBefore, budgetAfter, pass: purch.status === 201 && budgetAfter === budgetBefore + 1000 };

fs.writeFileSync('C:/Users/HomePC/Documents/Challenge_3/audit/logs/p0-verification.json', JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
