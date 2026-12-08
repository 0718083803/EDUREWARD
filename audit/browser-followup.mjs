/* Browser audit follow-up: real UI journey, offline lesson truth, sponsor/admin UI, payload sizes. */
import fs from 'node:fs';
const BASE = 'http://localhost:4020';
const EV = 'C:/Users/HomePC/Documents/Challenge_3/audit/evidence';
const OUT = 'C:/Users/HomePC/Documents/Challenge_3/audit/logs/browser-followup.json';
const results = JSON.parse(fs.readFileSync('C:/Users/HomePC/Documents/Challenge_3/audit/logs/browser-results.json', 'utf8'));
const results2 = [];
const rec = (id, feature, result, actual, severity = null, evidence = null) => {
  results2.push({ id, feature, result, actual: String(actual).slice(0, 300), severity, evidence });
  try { fs.writeFileSync(OUT, JSON.stringify({ results: results2 }, null, 2)); } catch {}
  console.log(`[${result}] ${id}: ${feature} :: ${String(actual).slice(0, 130)}`);
};

const dbg = 9345;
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
async function shot(name) {
  const s = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${EV}/screenshots/${name}.png`, Buffer.from(s.result.data, 'base64'));
}
async function go(path, wait = 1600) { await send('Page.navigate', { url: BASE + path }); await sleep(wait); }
async function clickText(rx, label) {
  const r = await ev(`
    const rx = ${rx.toString()};
    const els = [...document.querySelectorAll('button, a, [role=button], article, div[class*=card], section')];
    const el = els.find(e => rx.test((e.textContent || '').trim()) && e.offsetParent !== null && (e.tagName === 'BUTTON' || e.tagName === 'A' || e.getAttribute('role') === 'button' || e.querySelector('button,a')));
    const target = el && el.querySelector('button,a') ? el.querySelector('button,a') : el;
    if (!target) return { found: false };
    target.click(); return { found: true, clicked: (target.textContent || '').trim().slice(0, 70) };
  `);
  await sleep(1500);
  rec(`UI-${label}`, `Click: ${label}`, r.found ? 'DONE' : 'NOT FOUND', r.clicked || `no element matching ${rx}`, r.found ? null : 'Medium');
  return r.found;
}

/* ---- 1. learner journey via real UI ---- */
await go('/campaigns/cmp_form3_maths_demo');
await shot('fup-j1-campaign');
await clickText(/seeded|already passed|demo learner/i, 'sign-in-seeded-learner');
await shot('fup-j2-signed-in');
await clickText(/claim/i, 'claim-reward');
await shot('fup-j3-claimed');
const afterClaim = await ev(`return (document.body.innerText||'').slice(0, 400);`);
/ISSUED|50\s*MB|reward/i.test(afterClaim)
  ? rec('UI-J1', 'Learner claims 50MB via UI (seeded eligible learner)', 'PASS', afterClaim.replace(/\n/g, ' ').slice(0, 180))
  : rec('UI-J1', 'Learner claim via UI', 'PARTIAL', afterClaim.replace(/\n/g, ' ').slice(0, 200), 'Medium');
await go('/my-rewards');
await shot('fup-j4-my-rewards');
const rewardsTxt = await ev(`return (document.body.innerText||'').slice(0, 300);`);
/50\s*MB|ISSUED/i.test(rewardsTxt)
  ? rec('UI-J2', 'My Rewards shows the claimed reward', 'PASS', rewardsTxt.replace(/\n/g, ' ').slice(0, 160))
  : rec('UI-J2', 'My Rewards contents', 'PARTIAL', rewardsTxt.replace(/\n/g, ' ').slice(0, 200), 'Low');

/* ---- 2. download a lesson properly ---- */
await go('/campaigns/cmp_form3_maths_demo');
const dlClicked = await clickText(/download/i, 'download-lesson-button');
await sleep(2000);
await go('/downloads');
await shot('fup-d1-downloads-list');
const listTxt = await ev(`return (document.body.innerText||'').slice(0, 400);`);
/linear|mathematics/i.test(listTxt)
  ? rec('UI-D1', 'Downloaded lesson appears in My downloaded lessons', 'PASS', listTxt.replace(/\n/g, ' ').slice(0, 180))
  : rec('UI-D1', 'Downloads list after download', 'FAIL', listTxt.replace(/\n/g, ' ').slice(0, 200), 'High');

/* ---- 3. genuinely offline: open the downloaded lesson ---- */
await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
await go('/downloads', 2000);
await clickText(/linear|open|read/i, 'open-downloaded-lesson');
await sleep(1800);
await shot('fup-d2-reading-offline');
const offlineLesson = await ev(`return (document.body.innerText||'').slice(0, 500);`);
const lessonOk = /solve|equation|both sides|x\s*=/i.test(offlineLesson) && !/ERR_INTERNET/i.test(offlineLesson);
rec('UI-D2', 'Downloaded lesson CONTENT readable while offline', lessonOk ? 'PASS' : 'FAIL',
  offlineLesson.replace(/\n/g, ' ').slice(0, 220), lessonOk ? null : 'High', 'screenshot fup-d2-reading-offline');
await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
await sleep(600);

/* ---- 4. sponsor dashboard via UI ---- */
await go('/sponsor');
await ev(`
  const email = document.querySelector('input[type=email], input[name=email]');
  const code = [...document.querySelectorAll('input')].find(i => i !== email);
  if (email) { const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set; s.call(email,'partnerships@example.org'); email.dispatchEvent(new Event('input',{bubbles:true})); }
  if (code) { const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set; s.call(code,'sponsor-demo'); code.dispatchEvent(new Event('input',{bubbles:true})); }
  return { email: !!email, code: !!code };
`);
await clickText(/sign in/i, 'sponsor-sign-in');
await sleep(2200);
await shot('fup-s1-sponsor-dashboard');
const dash = await ev(`return (document.body.innerText||'').slice(0, 400);`);
/budget|campaign|issued|reserved/i.test(dash)
  ? rec('UI-S1', 'Sponsor dashboard renders after sign-in', 'PASS', dash.replace(/\n/g, ' ').slice(0, 180))
  : rec('UI-S1', 'Sponsor dashboard', 'FAIL', dash.replace(/\n/g, ' ').slice(0, 200), 'High');
const charts = await ev(`return { svg: document.querySelectorAll('svg').length, recharts: document.querySelectorAll('.recharts-wrapper, [class*=recharts]').length };`);
rec('UI-S2', 'Dashboard charts render (SVG present)', charts.svg > 0 || charts.recharts > 0 ? 'PASS' : 'FAIL', JSON.stringify(charts), charts.svg > 0 ? null : 'Medium');
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await sleep(900);
await shot('fup-s2-dashboard-mobile');
const mobOverflow = await ev(`return document.documentElement.scrollWidth > window.innerWidth + 2;`);
rec('UI-S3', 'Sponsor dashboard mobile: no horizontal overflow', mobOverflow ? 'FAIL' : 'PASS', `overflow=${mobOverflow}`, mobOverflow ? 'Medium' : null);
await send('Emulation.clearDeviceMetricsOverride');

/* ---- 5. become-a-sponsor form validation ---- */
await go('/become-a-sponsor');
await clickText(/submit|apply|send/i, 'submit-empty-sponsor-form');
await sleep(900);
await shot('fup-a1-form-errors');
const errTxt = await ev(`return (document.body.innerText||'').slice(0, 400);`);
/required|invalid|enter|choose|must/i.test(errTxt)
  ? rec('UI-A1', 'Empty sponsor application shows field errors', 'PASS', errTxt.replace(/\n/g, ' ').slice(0, 180))
  : rec('UI-A1', 'Sponsor form validation', 'PARTIAL', errTxt.replace(/\n/g, ' ').slice(0, 200), 'Medium');

/* ---- 6. community fund via UI ---- */
await go('/community-fund');
await shot('fup-c1-community');
const commTxt = await ev(`return (document.body.innerText||'').slice(0, 400);`);
rec('UI-C1', 'Community Fund page renders with contribution flow', /contribut|donate|\$|simulated/i.test(commTxt) ? 'PASS' : 'PARTIAL', commTxt.replace(/\n/g, ' ').slice(0, 180), null);
/_simulated|simulated/i.test(commTxt)
  ? rec('UI-C2', 'Simulated payment clearly labelled to contributors', 'PASS', 'SIMULATED wording present')
  : rec('UI-C2', 'Simulated payment labelling on UI', 'PARTIAL', 'no SIMULATED wording found in first 400 chars', 'Medium');

/* ---- 7. initial payload size (cache-busted, no SW) ---- */
const assetProbe = await fetch(BASE + '/').then((r) => r.text());
const assets = [...assetProbe.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]);
let total = assetProbe.length;
for (const a of assets) { const b = await fetch(BASE + a).then((r) => r.arrayBuffer()); total += b.byteLength; }
rec('J-payload', 'Initial page weight (HTML + JS + CSS, uncached)', 'MEASURED', `${(total / 1024).toFixed(0)} KB across ${assets.length} asset(s)`);

fs.writeFileSync(OUT, JSON.stringify({ results: results2 }, null, 2));
console.log('FOLLOW-UP COMPLETE:', results2.filter((r) => r.result === 'PASS').length, '/', results2.length);
process.exit(0);
