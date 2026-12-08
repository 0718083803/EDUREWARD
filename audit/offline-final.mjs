/* Definitive offline-download probe using exact selectors. */
import fs from 'node:fs';
const BASE = 'http://localhost:4020';
const EV = 'C:/Users/HomePC/Documents/Challenge_3/audit/evidence';
const out = {};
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

await send('Page.navigate', { url: BASE + '/campaigns/cmp_form3_maths_demo' });
await sleep(1700);
await ev(`const b=[...document.querySelectorAll('button')].find(x=>/seeded demo learner/i.test(x.textContent)); if(b) b.click(); return 1;`);
await sleep(1500);
await send('Page.navigate', { url: BASE + '/campaigns/cmp_form3_maths_demo/lesson' });
await sleep(1900);
const panel = await ev(`
  const p = document.querySelector('[data-testid=offline-download-panel]');
  if (!p) return { panel: false };
  const b = [...p.querySelectorAll('button')].find(x => /download/i.test(x.textContent || ''));
  if (!b || b.disabled) return { panel: true, button: b ? b.textContent.trim() : 'none', disabled: b ? b.disabled : null };
  b.click(); return { panel: true, clicked: b.textContent.trim() };
`);
await sleep(3500);
await shot('fin-9-download-clicked');
out.download = panel;
const state = await ev(`const p=document.querySelector('[data-testid=offline-download-panel]'); return p ? p.dataset.state + '/' + (p.textContent.match(/Downloaded|Not downloaded|Saving \\d+%/)?.[0] || '?') : 'no panel';`);
out.panelStateAfter = state;

/* offline read */
await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
await send('Page.navigate', { url: BASE + '/downloads' });
await sleep(2000);
const list = await ev(`return (document.body.innerText||'').slice(0, 350);`);
out.offlineList = list.replace(/\n/g, ' ').slice(0, 200);
await ev(`const b=[...document.querySelectorAll('button,a')].find(x=>/linear|open|read/i.test(x.textContent||'')); if(b) b.click(); return 1;`);
await sleep(1900);
await shot('fin-10-reading-offline');
const body = await ev(`return (document.body.innerText||'').slice(0, 600);`);
out.offlineLessonReadable = /equation|solve|both sides|example/i.test(body) && !/ERR_INTERNET|refused to connect/i.test(body);
out.offlineLessonHead = body.replace(/\n/g, ' ').slice(0, 240);
await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
fs.writeFileSync('C:/Users/HomePC/Documents/Challenge_3/audit/logs/offline-final.json', JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
process.exit(0);
