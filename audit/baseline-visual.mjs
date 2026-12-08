/* Baseline visual checks: language switching UI, persistence, mobile 390/360. */
import fs from 'node:fs';
const BASE = 'http://localhost:4020';
const EV = 'C:/Users/HomePC/Documents/Challenge_3/audit/evidence/screenshots';
const out = {};
const dbg = 9348;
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
async function shot(n) { const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(`${EV}/${n}.png`, Buffer.from(s.result.data, 'base64')); }
async function go(path, wait = 1600) { await send('Page.navigate', { url: BASE + path }); await sleep(wait); }

/* language switch + persistence (desktop) */
await go('/');
const enHead = await ev(`return (document.body.innerText||'').slice(0, 80);`);
await ev(`const sel=document.querySelector('select'); sel.value='nd'; sel.dispatchEvent(new Event('change',{bubbles:true})); return 1;`);
await sleep(1100);
const ndHead = await ev(`return (document.body.innerText||'').slice(0, 80);`);
await go('/', 1500);
const ndPersist = await ev(`return (document.body.innerText||'').slice(0, 80);`);
out.languageSwitch = enHead !== ndHead;
out.languagePersisted = ndPersist === ndHead;
await shot('baseline-desktop-1440-shona');
await ev(`const sel=document.querySelector('select'); sel.value='en'; sel.dispatchEvent(new Event('change',{bubbles:true})); return 1;`);
await sleep(800);

/* mobile 390 + 360 */
for (const w of [390, 360]) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: 844, deviceScaleFactor: 1, mobile: true });
  await go('/', 1500);
  const overflow = await ev(`return document.documentElement.scrollWidth > window.innerWidth + 2;`);
  out[`mobile${w}Overflow`] = overflow;
  await shot(`baseline-mobile-${w}`);
}
await send('Emulation.clearDeviceMetricsOverride');
fs.writeFileSync('C:/Users/HomePC/Documents/Challenge_3/audit/logs/baseline-visual.json', JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
process.exit(0);
