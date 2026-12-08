/* Zimbabwe pack visual verification: welcome strip (EN + Shona), mobile, ZW questions in live assessments. */
import fs from 'node:fs';
const BASE = 'http://localhost:4020';
const EV = 'C:/Users/HomePC/Documents/Challenge_3/audit/evidence/screenshots';
const out = {};
const dbg = 9347;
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
async function go(path, wait = 1700) { await send('Page.navigate', { url: BASE + path }); await sleep(wait); }

/* 1. home EN: strip present */
await go('/');
const enStrip = await ev(`return (document.body.innerText||'').includes('Built for Zimbabwean learners');`);
await shot('zw-1-home-en');
out.stripEn = enStrip;

/* 2. Shona: strip translated */
await ev(`const sel=document.querySelector('select'); const o=[...sel.options].find(o=>o.value==='sn'); sel.value='sn'; sel.dispatchEvent(new Event('change',{bubbles:true})); return 1;`);
await sleep(1200);
const snStrip = await ev(`return (document.body.innerText||'').includes('Yakavakirwa nevadzidzi veZimbabwe');`);
await shot('zw-2-home-sn');
out.stripSn = snStrip;
const overflowSn = await ev(`return document.documentElement.scrollWidth > window.innerWidth + 2;`);
out.overflowShona = overflowSn;

/* 3. mobile home */
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await sleep(800);
const overflowMobile = await ev(`return document.documentElement.scrollWidth > window.innerWidth + 2;`);
await shot('zw-3-home-mobile');
out.overflowMobile = overflowMobile;
await send('Emulation.clearDeviceMetricsOverride');
await sleep(500);

/* 4. back to English; sign in via seeded learner; science PRE -> live questions */
await ev(`const sel=document.querySelector('select'); sel.value='en'; sel.dispatchEvent(new Event('change',{bubbles:true})); return 1;`);
await go('/campaigns/cmp_form3_science_demo', 1800);
await ev(`const b=[...document.querySelectorAll('button')].find(x=>/seeded demo learner/i.test(x.textContent)); if(b) b.click(); return 1;`);
await sleep(1600);
await go('/campaigns/cmp_form3_science_demo/pre', 1900);
const preText = await ev(`return (document.body.innerText||'').slice(0, 1200);`);
out.scienceZwQuestionShown = /maize|bread|borehole|malaria/i.test(preText);
await shot('zw-4-science-pre');
out.sciencePreHead = preText.replace(/\n/g, ' ').slice(0, 260);

/* 5. geography PRE */
await go('/campaigns/cmp_form3_geography_demo/pre', 1900);
const geoText = await ev(`return (document.body.innerText||'').slice(0, 1200);`);
out.geoZwQuestionShown = /Masvingo|Zambezi|southern hemisphere|one year to the next/i.test(geoText);
await shot('zw-5-geography-pre');
out.geoPreHead = geoText.replace(/\n/g, ' ').slice(0, 260);

fs.writeFileSync('C:/Users/HomePC/Documents/Challenge_3/audit/logs/zw-visual.json', JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
process.exit(0);
