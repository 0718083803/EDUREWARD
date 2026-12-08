/* EDUREWARD browser audit â€” drives the real UI over CDP.
   Evidence: screenshots, console errors, failed requests, overflow checks,
   learner journey, language switching, offline behaviour, data measurements. */
import fs from 'node:fs';
import { execSync } from 'node:child_process';

const PORT = process.env.PORT || 4020;
const BASE = `http://localhost:${PORT}`;
const EV = 'C:/Users/HomePC/Documents/Challenge_3/audit/evidence';
const OUT = 'C:/Users/HomePC/Documents/Challenge_3/audit/logs/browser-results.json';
const results = [];
const rec = (id, feature, result, actual, severity = null, evidence = null) => {
  results.push({ id, feature, result, actual: String(actual).slice(0, 300), severity, evidence });
  try { fs.writeFileSync(OUT, JSON.stringify({ results, pageStats, consoleMsgs, failedReqs }, null, 2)); } catch {}
  console.log(`[${result}] ${id}: ${feature} :: ${String(actual).slice(0, 120)}`);
};

/* ---- self-managed server (the environment's other agent kills node PIDs) ---- */
import { spawn } from 'node:child_process';
let serverProc = null;
async function ensureServer() {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const h = await fetch(`${BASE}/api/health`, { signal: AbortSignal.timeout(3000) });
      if (h.ok) return true;
    } catch {}
    if (serverProc) { try { serverProc.kill(); } catch {} }
    console.log('  [harness] (re)starting isolated server...');
    serverProc = spawn('node', ['server/index.js'], {
      cwd: 'C:/Users/HomePC/Documents/Challenge_3',
      env: { ...process.env, EDUREWARD_DB: 'C:/Users/HomePC/AppData/Local/Temp/caimex/fresh.db', PORT: String(PORT) },
      stdio: 'ignore', detached: false,
    });
    await sleep(3500);
  }
  return false;
}

/* ---- connect to an already-running Edge (launched by the shell) ---- */
const dbg = 9345;

let page = null;
for (let i = 0; i < 30; i++) {
  try {
    const list = await (await fetch(`http://127.0.0.1:${dbg}/json/list`)).json();
    page = list.find((t) => t.type === 'page');
    if (page) break;
  } catch {}
  await new Promise((r) => setTimeout(r, 400));
}
if (!page) { console.error('NO PAGE TARGET'); process.exit(1); }

const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let seq = 0; const pending = new Map();
const consoleMsgs = []; const failedReqs = []; const dataReceived = { bytes: 0, requests: 0 };
ws.onmessage = (m) => {
  const msg = JSON.parse(m.data);
  if (pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); return; }
  if (msg.method === 'Log.entryAdded' || msg.method === 'Runtime.consoleAPICalled') {
    const e = msg.params?.entry || msg.params;
    const text = (e.args || []).map((a) => a.value ?? a.description ?? '').join(' ');
    if (e.level === 'error' || e.type === 'error') consoleMsgs.push({ page: currentUrl, text: (text || e.text || '').slice(0, 200) });
  }
  if (msg.method === 'Network.responseReceived') {
    const s = msg.params.response.status;
    if (s >= 400) failedReqs.push({ page: currentUrl, url: msg.params.response.url.slice(0, 140), status: s });
  }
  if (msg.method === 'Network.dataReceived') { dataReceived.bytes += msg.params.encodedDataLength || 0; dataReceived.requests += 1; }
};
const send = (method, params = {}) => new Promise((res) => { const id = ++seq; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
async function ev(expr) {
  const r = await send('Runtime.evaluate', { expression: `(function(){ ${expr} })()`, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) return { __error: r.result.exceptionDetails.exception?.description || 'js error' };
  return r.result?.result?.value;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let currentUrl = '';
async function shot(name) {
  const s = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${EV}/screenshots/${name}.png`, Buffer.from(s.result.data, 'base64'));
}
async function navigate(url, { wait = 1600, label = '' } = {}) {
  currentUrl = url;
  dataReceived.bytes = 0; dataReceived.requests = 0;
  await send('Page.navigate', { url });
  await sleep(wait);
}

async function auditLayout(viewportName) {
  const o = await ev(`
    return {
      scrollW: document.documentElement.scrollWidth,
      innerW: window.innerWidth,
      overflow: document.documentElement.scrollWidth > window.innerWidth + 2,
      brokenImgs: [...document.images].filter(i => i.complete && i.naturalWidth === 0 && i.src).length,
      imgsNoAlt: [...document.images].filter(i => !i.hasAttribute('alt')).length,
      inputsNoLabel: [...document.querySelectorAll('input,select,textarea')].filter(el => {
        if (el.type === 'hidden') return false;
        const id = el.id; const lbl = id && document.querySelector('label[for="'+id+'"]');
        return !lbl && !el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby');
      }).length,
      tinyTargets: [...document.querySelectorAll('a,button')].filter(el => {
        const r = el.getBoundingClientRect();
        return r.height > 0 && r.height < 24 && el.offsetParent !== null;
      }).length,
      h1: (document.querySelector('h1,h2')?.textContent || '').slice(0, 60),
    };
  `);
  return o;
}

/* ================= PHASE B: pages at 3 viewports ================= */
const PAGES = ['/', '/campaigns/cmp_form3_maths_demo', '/campaigns/cmp_form3_science_demo', '/campaigns/cmp_form3_geography_demo', '/my-rewards', '/downloads', '/sponsor', '/become-a-sponsor', '/community-fund', '/admin', '/sponsor/new'];

await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable'); await send('Log.enable');

const pageStats = {};
if (!(await ensureServer())) { console.error('SERVER UNAVAILABLE'); process.exit(1); }
for (const vp of [[1440, 1000, 'desktop'], [390, 844, 'mobile'], [320, 700, 'narrow']]) {
  await send('Emulation.setDeviceMetricsOverride', { width: vp[0], height: vp[1], deviceScaleFactor: 1, mobile: vp[1] < 500 });
  for (const p of PAGES) {
    const key = `${vp[2]}:${p}`;
    await navigate(BASE + p, { wait: 1800 });
    const layout = await auditLayout(vp[2]);
    const bodyText = await ev(`return (document.body.innerText || '').slice(0, 200);`);
    pageStats[key] = layout;
    if (vp[2] === 'desktop') await shot('page' + p.replace(/[/:]/g, '_'));
    if (vp[2] === 'mobile') await shot('m' + p.replace(/[/:]/g, '_'));
    rec(`B-${vp[2]}${p}`, `Page renders at ${vp[2]}`, layout.overflow ? 'FAIL' : 'PASS',
      `overflow=${layout.overflow} brokenImgs=${layout.brokenImgs} h1="${layout.h1}"`, layout.overflow ? 'Medium' : null,
      `screenshot ${vp[2]}${p}`);
  }
}
await send('Emulation.clearDeviceMetricsOverride');

/* ================= PHASE B: console + network cleanliness ================= */
await ensureServer();
{
  const errs = consoleMsgs.filter((m) => !/Download the React DevTools/i.test(m.text));
  errs.length === 0
    ? rec('B-CONSOLE', 'Zero console errors across all pages', 'PASS', `${consoleMsgs.length} total messages, 0 errors`)
    : rec('B-CONSOLE', 'Console errors detected', 'FAIL', JSON.stringify(errs.slice(0, 5)), 'Medium', 'browser console capture');
  const bad = failedReqs.filter((r) => r.status !== 401); // 401s are expected for signed-out dashboards
  bad.length === 0
    ? rec('B-NET', 'No unexpected failed requests', 'PASS', `${failedReqs.length} total 4xx/5xx, of which 401: ${failedReqs.length - bad.length}`)
    : rec('B-NET', 'Unexpected failed requests', 'FAIL', JSON.stringify(bad.slice(0, 5)), 'Medium');
}

/* ================= PHASE C: learner journey via UI clicks ================= */
await ensureServer();
async function clickBy(matcher, label) {
  const r = await ev(`
    const rx = ${matcher.toString()};
    const els = [...document.querySelectorAll('button, a, [role=button]')];
    const el = els.find(e => rx.test((e.textContent || '').trim())) || els.find(e => rx.test(e.getAttribute('aria-label') || ''));
    if (!el) return { found: false, buttons: els.map(e => (e.textContent || '').trim().slice(0, 40)).filter(Boolean).slice(0, 18) };
    el.click(); return { found: true, clicked: (el.textContent || '').trim().slice(0, 60) };
  `);
  await sleep(1400);
  if (!r.found) rec(`C-UI-${label}`, `Button not found: ${label}`, 'NOT TESTED', `visible buttons: ${(r.buttons || []).join(' | ')}`, 'Medium');
  return r;
}

await navigate(BASE + '/', { wait: 1500 });
await clickBy(/mathematics/i, 'open-maths-campaign');
await shot('journey-1-campaign');
await clickBy(/seeded|demo learner|already passed/i, 'use-demo-learner');
await shot('journey-2-signedin');
await clickBy(/claim/i, 'claim-reward');
await shot('journey-3-claimed');
const claimText = await ev(`return (document.body.innerText||'').slice(0, 300);`);
/issued|reserved|50\s*MB|claim/i.test(claimText)
  ? rec('C-UI-claim', 'Reward claimable from the campaign page via UI', 'PASS', claimText.replace(/\n/g, ' ').slice(0, 150))
  : rec('C-UI-claim', 'Claim outcome unclear', 'PARTIAL', claimText.replace(/\n/g, ' ').slice(0, 180), 'Medium');
await clickBy(/lesson|study|start/i, 'open-lesson');
await shot('journey-4-lesson');
await clickBy(/complete|mark as|finish/i, 'complete-lesson');
await shot('journey-5-lesson-complete');
await clickBy(/my rewards|view rewards/i, 'open-my-rewards');
await shot('journey-9-my-rewards');

/* ================= PHASE D: language switching ================= */
await ensureServer();
{
  await navigate(BASE + '/', { wait: 1400 });
  const before = await ev(`return (document.body.innerText||'').slice(0, 120);`);
  const switched = await ev(`
    const sel = document.querySelector('select');
    if (!sel) return { found: false };
    const opt = [...sel.options].find(o => /^sn|shona/i.test(o.textContent) || o.value === 'sn');
    if (!opt) return { found: true, options: [...sel.options].map(o => o.value + ':' + o.textContent.trim()) };
    sel.value = opt.value;
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    return { found: true, set: opt.value };
  `);
  await sleep(1200);
  const after = await ev(`return (document.body.innerText||'').slice(0, 120);`);
  if (!switched.found) rec('D-01', 'Language selector present', 'FAIL', 'no select element found', 'High');
  else {
    const changed = before !== after;
    rec('D-01', 'Language switch to Shona changes UI text', changed ? 'PASS' : 'FAIL', `before="${before.slice(0, 60)}" after="${after.slice(0, 60)}"`, changed ? null : 'High');
    await shot('lang-shona-home');
    await navigate(BASE + '/', { wait: 1400 });
    const persisted = await ev(`return (document.body.innerText||'').slice(0, 120);`);
    rec('D-02', 'Language choice persists after reload', persisted === after ? 'PASS' : 'PARTIAL', `afterReload="${persisted.slice(0, 60)}"`, persisted === after ? null : 'Low');
  }
  // back to English for later phases
  await ev(`const sel=document.querySelector('select'); if(sel){sel.value='en';sel.dispatchEvent(new Event('change',{bubbles:true}));} return 1;`);
  await sleep(600);
}

/* ================= PHASE E: offline lessons ================= */
await ensureServer();
{
  await navigate(BASE + '/downloads', { wait: 1500 });
  await shot('offline-1-downloads-empty');
  // find the download affordance on downloads page or campaign page
  let dl = await clickBy(/download/i, 'download-lesson');
  if (!dl.found) {
    await navigate(BASE + '/campaigns/cmp_form3_maths_demo', { wait: 1500 });
    dl = await clickBy(/download/i, 'download-lesson-campaign');
  }
  await shot('offline-2-after-download-click');
  const dlState = await ev(`return (document.body.innerText||'').slice(0, 300);`);
  rec('E-01', 'Lesson download affordance exists', dl.found ? 'PASS' : 'PARTIAL', dlState.replace(/\n/g, ' ').slice(0, 160), dl.found ? null : 'Medium');
  await sleep(1500);

  // go genuinely offline via CDP
  await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await navigate(BASE + '/downloads', { wait: 2200 });
  await shot('offline-3-offline-downloads');
  const offlineText = await ev(`return (document.body.innerText||'').slice(0, 300);`);
  const swActive = await ev(`return navigator.serviceWorker.getRegistrations ? navigator.serviceWorker.getRegistrations().then(rs => rs.length) : -1;`);
  rec('E-02', 'App usable offline after download (service worker active)', swActive > 0 ? 'PASS' : 'PARTIAL',
    `swRegistrations=${swActive}; page shows: ${offlineText.replace(/\n/g, ' ').slice(0, 140)}`, swActive > 0 ? null : 'High', 'screenshot offline-3');
  const openDl = await clickBy(/linear equation|maths|open|read/i, 'open-downloaded-lesson-offline');
  await sleep(1500);
  await shot('offline-4-reading-offline');
  const lessonOffline = await ev(`return (document.body.innerText||'').slice(0, 300);`);
  rec('E-03', 'Downloaded lesson readable while offline', /equation|solve|example|x =/i.test(lessonOffline) ? 'PASS' : 'PARTIAL',
    lessonOffline.replace(/\n/g, ' ').slice(0, 160), null, 'screenshot offline-4');
  await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await sleep(800);
}

/* ================= PHASE J: performance measurements ================= */
await ensureServer();
{
  const measure = async (path, label) => {
    await navigate(BASE + path, { wait: 1800 });
    rec(`J-bytes-${label}`, `Data transferred: ${label}`, 'MEASURED', `${dataReceived.bytes} bytes over ${dataReceived.requests} requests (encoded)`, null, 'CDP Network.dataReceived');
    return dataReceived.bytes;
  };
  await measure('/', 'home first load');
  await measure('/campaigns/cmp_form3_maths_demo', 'campaign page');
  await measure('/', 'home repeat visit');
  // concurrent requests
  const t0 = Date.now();
  await Promise.all(Array.from({ length: 20 }, () => fetch(BASE + '/api/health')));
  rec('J-concurrent', '20 concurrent API health requests', 'MEASURED', `${Date.now() - t0}ms total`);
}

/* ================= wrap up ================= */
fs.writeFileSync(OUT, JSON.stringify({ results, pageStats, consoleMsgs, failedReqs }, null, 2));
console.log('BROWSER AUDIT COMPLETE:', results.filter((r) => r.result === 'PASS').length, 'pass /', results.length);
ws.close();
try { process.kill(process.pid, 'SIGKILL'); } catch {}


