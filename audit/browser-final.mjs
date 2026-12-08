/* Final targeted UI pass with exact selectors from dom-inventory. */
import fs from 'node:fs';
const BASE = 'http://localhost:4020';
const EV = 'C:/Users/HomePC/Documents/Challenge_3/audit/evidence';
const OUT = 'C:/Users/HomePC/Documents/Challenge_3/audit/logs/browser-final.json';
const results = [];
const rec = (id, feature, result, actual, severity = null) => {
  results.push({ id, feature, result, actual: String(actual).slice(0, 400), severity });
  try { fs.writeFileSync(OUT, JSON.stringify({ results }, null, 2)); } catch {}
  console.log(`[${result}] ${id}: ${feature} :: ${String(actual).slice(0, 130)}`);
};
const dbg = 9346;
let page = (await (await fetch(`http://127.0.0.1:${dbg}/json/list`)).json()).find((t) => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let seq = 0; const pending = new Map();
ws.onmessage = (m) => { const msg = JSON.parse(m.data); if (pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); } };
const send = (method, params = {}) => new Promise((res) => { const id = ++seq; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function ev(expr) {
  const r = await send('Runtime.evaluate', { expression: `(function(){ ${expr} })()`, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) return { __error: r.result.exceptionDetails.exception?.description };
  return r.result?.result?.value;
}
async function shot(n) { const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(`${EV}/screenshots/${n}.png`, Buffer.from(s.result.data, 'base64')); }
async function go(path, wait = 1600) { await send('Page.navigate', { url: BASE + path }); await sleep(wait); }
async function clickId(id) {
  const r = await ev(`const el = document.getElementById(${JSON.stringify(id)}); if (!el) return {found:false}; el.click(); return {found:true};`);
  await sleep(1400);
  return r.found;
}
async function inventory() {
  return ev(`return [...document.querySelectorAll('button, a, input, select')].filter(e => e.offsetParent !== null).map(e => (e.tagName + ':' + (e.textContent || e.placeholder || e.type || '').trim().slice(0, 42)))`);
}

/* 1. learner sign-in via seeded button on the campaign page */
await go('/campaigns/cmp_form3_maths_demo');
const seeded = await ev(`const b=[...document.querySelectorAll('button')].find(x=>/seeded demo learner/i.test(x.textContent)); if(b){b.click();return{found:true}} return {found:false};`);
await sleep(1600);
await shot('fin-1-signed-in');
rec('F-UI-1', 'Sign in as seeded demo learner from campaign page', seeded.found ? 'DONE' : 'FAIL', JSON.stringify(seeded), seeded.found ? null : 'High');
const inv1 = await inventory();
rec('F-UI-2', 'Actions available to a signed-in learner on the campaign page', 'EVIDENCE', (inv1 || []).join(' | '));

/* 2. claim via whatever claim control exists */
const claim = await ev(`
  const b = [...document.querySelectorAll('button,a')].find(x => /claim/i.test(x.textContent || ''));
  if (!b) return { found: false, inv: [...document.querySelectorAll('button,a')].filter(e=>e.offsetParent!==null).map(e=>(e.textContent||'').trim().slice(0,40)) };
  b.click(); return { found: true, label: (b.textContent || '').trim().slice(0, 60) };
`);
await sleep(1800);
await shot('fin-2-claimed');
if (claim.found) {
  const t = await ev(`return (document.body.innerText||'').slice(0, 500);`);
  const m = t.match(/(ISSUED|PENDING|RECONCILIATION|50\s*MB[^\n]*)/i);
  rec('F-UI-3', 'Claim action executes from the UI', 'DONE', `clicked "${claim.label}"; page now shows: ${(m ? m[1] : t).replace(/\n/g, ' ').slice(0, 140)}`);
} else {
  rec('F-UI-3', 'Claim control on campaign page', 'NOT FOUND', (claim.inv || []).join(' | '), 'Medium');
}

/* 3. lesson + download */
await go('/campaigns/cmp_form3_maths_demo');
await ev(`const b=[...document.querySelectorAll('button,a')].find(x=>/lesson|study/i.test(x.textContent||'')); if(b) b.click(); return 1;`);
await sleep(1600);
await shot('fin-3-lesson');
const dl = await ev(`
  const b = [...document.querySelectorAll('button,a')].find(x => /download/i.test(x.textContent || ''));
  if (!b) return { found: false, page: (document.body.innerText||'').slice(0, 150) };
  b.click(); return { found: true, label: (b.textContent || '').trim().slice(0, 50) };
`);
await sleep(2200);
await shot('fin-4-downloaded');
rec('F-UI-4', 'Lesson download action', dl.found ? 'DONE' : 'NOT FOUND', dl.found ? dl.label : (dl.page || '').replace(/\n/g, ' '), dl.found ? null : 'Medium');

/* 4. offline: open downloads, then the saved lesson */
await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
await go('/downloads', 2000);
const dlList = await ev(`return (document.body.innerText||'').slice(0, 400);`);
await shot('fin-5-downloads-offline');
const hasSaved = /linear|mathematics/i.test(dlList);
rec('F-UI-5', 'Saved lesson listed on /downloads while offline', hasSaved ? 'PASS' : 'FAIL', dlList.replace(/\n/g, ' ').slice(0, 180), hasSaved ? null : 'High');
if (hasSaved) {
  await ev(`const b=[...document.querySelectorAll('button,a')].find(x=>/linear|open|read/i.test(x.textContent||'')); if(b) b.click(); return 1;`);
  await sleep(1800);
  await shot('fin-6-reading-offline');
  const body = await ev(`return (document.body.innerText||'').slice(0, 600);`);
  const ok = /equation|solve|both sides/i.test(body) && !/ERR_INTERNET|can't reach/i.test(body);
  rec('F-UI-6', 'Downloaded lesson body readable offline', ok ? 'PASS' : 'FAIL', body.replace(/\n/g, ' ').slice(0, 220), ok ? null : 'High');
}
await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
await sleep(600);

/* 5. community contribution via UI */
await go('/community-fund', 1800);
await ev(`
  const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
  const amt = document.getElementById('community-amount');
  if (amt) { s.call(amt, '5'); amt.dispatchEvent(new Event('input', { bubbles: true })); }
  const name = document.getElementById('community-name');
  if (name) { s.call(name, 'UI Audit Donor'); name.dispatchEvent(new Event('input', { bubbles: true })); }
  return 1;
`);
await ev(`const b=[...document.querySelectorAll('button')].find(x=>/contribute/i.test(x.textContent||'')); if(b) b.click(); return 1;`);
await sleep(1800);
await shot('fin-7-community-contributed');
const comm = await ev(`return (document.body.innerText||'').slice(0, 500);`);
/(reference|CF-|pending|receipt|thank)/i.test(comm)
  ? rec('F-UI-7', 'Contribution submitted via UI produces a receipt/reference', 'PASS', comm.replace(/\n/g, ' ').slice(0, 200))
  : rec('F-UI-7', 'Community contribution via UI', 'PARTIAL', comm.replace(/\n/g, ' ').slice(0, 220), 'Medium');

/* 6. sponsor application empty-submit validation */
await go('/become-a-sponsor', 1600);
await ev(`const b=[...document.querySelectorAll('button')].find(x=>/submit/i.test(x.textContent||'')); if(b) b.click(); return 1;`);
await sleep(1100);
await shot('fin-8-sponsor-form-errors');
const errs = await ev(`return (document.body.innerText||'').slice(0, 500);`);
/(required|enter|choose|invalid|must|please)/i.test(errs)
  ? rec('F-UI-8', 'Empty sponsor application surfaces validation messages', 'PASS', errs.replace(/\n/g, ' ').slice(0, 200))
  : rec('F-UI-8', 'Sponsor form validation messages', 'PARTIAL', errs.replace(/\n/g, ' ').slice(0, 220), 'Low');

fs.writeFileSync(OUT, JSON.stringify({ results }, null, 2));
console.log('FINAL UI PASS COMPLETE');
process.exit(0);
