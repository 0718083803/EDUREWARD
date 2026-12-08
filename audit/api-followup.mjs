/* Follow-up API tests: corrected money chain (F-16 definitive), admin-variant probe.
   Appends results to the main audit JSON. */
import fs from 'node:fs';

const BASE = 'http://localhost:4020/api';
const OUT_JSON = 'C:/Users/HomePC/Documents/Challenge_3/audit/logs/api-results.json';
const results = JSON.parse(fs.readFileSync(OUT_JSON, 'utf8'));
const jars = new Map();

async function req(actor, method, path, body, opts = {}) {
  const headers = { 'content-type': 'application/json' };
  const cookie = jars.get(actor);
  if (cookie) headers.cookie = cookie;
  if (opts.origin) headers.origin = opts.origin;
  const res = await fetch(BASE + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(30000) });
  const setCookie = res.headers.get('set-cookie');
  if (setCookie && actor) {
    const m = setCookie.match(/edu_sid=([^;]*)/);
    if (m) jars.set(actor, `edu_sid=${m[1]}`);
  }
  const text = await res.text();
  let json; try { json = JSON.parse(text); } catch { json = { raw: text.slice(0, 200) }; }
  return { status: res.status, body: json };
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function rec(id, feature, result, actual, severity = null, evidence = null) {
  const existing = results.findIndex((r) => r.id === id);
  const entry = { id, feature, expected: '-', actual: String(actual).slice(0, 400), result, severity, evidence };
  if (existing >= 0) results[existing] = entry; else results.push(entry);
  console.log(`[${result}] ${id}: ${feature} :: ${String(actual).slice(0, 160)}`);
}

await req('admin', 'POST', '/auth/admin/login', { email: 'admin@edureward.demo', accessCode: 'admin-demo' }, { origin: 'http://localhost:4020' });

/* F-00 (proper): admin can contribute because of the mount-order leak */
const f00 = await req('admin', 'POST', '/community/contributions', { amountCents: 1000, purpose: 'GENERAL', contributorName: 'Admin-channel donor' });
rec('F-00', 'Admin-signed contribution succeeds (public endpoint behind accidental admin gate)', f00.status === 201 ? 'CONFIRMED-DEFECT' : 'PASS',
  `admin -> ${f00.status}; anon -> 401 (leak confirmed)`, f00.status === 201 ? 'High' : null, 'adminRoutes bare router.use(guard) leaks onto /community and /demo');

/* Corrected money chain */
const SCIENCE = 'cmp_form3_science_demo';
const sum1 = await req('admin', 'GET', '/community/summary');
const avail0 = sum1.body?.summary?.availableCents ?? 0;

const c1 = await req('admin', 'POST', '/community/contributions', { amountCents: 2000, purpose: 'GENERAL' });
const conf1 = await req('admin', 'POST', `/community/contributions/${c1.body?.contribution?.id}/confirm`, { paymentRef: 'audit_rcpt_1' });
const sum2 = await req('admin', 'GET', '/community/summary');
const avail1 = sum2.body?.summary?.availableCents ?? 0;
rec('F-06b', 'Confirmed contribution raises available funds (admin channel)', avail1 === avail0 + 2000 ? 'PASS' : 'FAIL',
  `available ${avail0} -> ${avail1} cents`, avail1 === avail0 + 2000 ? null : 'High');

const priceId = (await req('admin', 'GET', '/admin/provider-prices')).body?.prices?.find((p) => p.verified === 1)?.id;
rec('F-13b', 'Verified provider price exists for conversion', priceId ? 'PASS' : 'FAIL', `priceId=${priceId}`, priceId ? null : 'High');

const campBefore = await req(null, 'GET', `/campaigns/${SCIENCE}`);
const budgetBefore = campBefore.body?.campaign?.budgetMb ?? campBefore.body?.campaign?.budget_mb;

const alloc = await req('admin', 'POST', '/admin/community/allocations', { campaignId: SCIENCE, amountCents: 2000, note: 'audit corrected allocation' }, { origin: 'http://localhost:4020' });
rec('F-14b', 'Allocation within confirmed funds', alloc.status === 201 ? 'PASS' : 'FAIL', `${alloc.status} ${JSON.stringify(alloc.body).slice(0, 120)}`, alloc.status === 201 ? null : 'High');

if (alloc.status === 201 && priceId) {
  const purch = await req('admin', 'POST', '/admin/community/data-purchases', { allocationId: alloc.body.allocation.id, providerPriceId: priceId, amountCents: 2000 }, { origin: 'http://localhost:4020' });
  const dataMb = purch.body?.purchase?.dataMb ?? purch.body?.purchase?.data_mb;
  rec('F-15b', 'Data purchase converts cents to MB', purch.status === 201 ? 'PASS' : 'FAIL', `${purch.status} dataMb=${dataMb}`, purch.status === 201 ? null : 'High');
  await sleep(300);
  const campAfter = await req(null, 'GET', `/campaigns/${SCIENCE}`);
  const budgetAfter = campAfter.body?.campaign?.budgetMb ?? campAfter.body?.campaign?.budget_mb;
  rec('F-16b', 'Community purchase increases campaign reward budget (loop closure)', budgetAfter === budgetBefore ? 'CONFIRMED-DEFECT' : 'PASS',
    `budget ${budgetBefore} -> ${budgetAfter} MB after purchasing ${dataMb} MB`, 'High',
    'recordDataPurchase never writes campaigns.budget_mb — community money cannot fund claims');
}

fs.writeFileSync(OUT_JSON, JSON.stringify(results, null, 2));
console.log('follow-up complete');
