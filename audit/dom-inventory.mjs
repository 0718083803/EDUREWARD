/* Dump interactive elements of key pages to design precise selectors. */
import fs from 'node:fs';
const BASE = 'http://localhost:4020';
const dbg = 9346;
const pages = ['/', '/campaigns/cmp_form3_maths_demo', '/downloads', '/my-rewards', '/community-fund', '/become-a-sponsor'];
let page = (await (await fetch(`http://127.0.0.1:${dbg}/json/list`)).json()).find((t) => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let seq = 0; const pending = new Map();
ws.onmessage = (m) => { const msg = JSON.parse(m.data); if (pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); } };
const send = (method, params = {}) => new Promise((res) => { const id = ++seq; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const out = {};
for (const p of pages) {
  await send('Page.navigate', { url: BASE + p });
  await sleep(1700);
  const inv = await send('Runtime.evaluate', {
    expression: `(function(){
      const els = [...document.querySelectorAll('button, a, input, select, [role=button]')].filter(e => e.offsetParent !== null);
      return els.map(e => ({
        tag: e.tagName.toLowerCase(),
        type: e.type || '',
        text: (e.textContent || e.value || e.placeholder || '').trim().slice(0, 50),
        cls: (e.className || '').toString().slice(0, 40),
        id: e.id || ''
      }));
    })()`,
    returnByValue: true,
  });
  out[p] = inv.result?.result?.value;
}
fs.writeFileSync('C:/Users/HomePC/Documents/Challenge_3/audit/logs/dom-inventory.json', JSON.stringify(out, null, 2));
for (const [p, els] of Object.entries(out)) {
  console.log('\n=== ' + p + ' ===');
  (els || []).slice(0, 16).forEach((e) => console.log(`  <${e.tag}${e.type ? ' type=' + e.type : ''}> "${e.text}" ${e.id ? '#' + e.id : ''}`));
}
process.exit(0);
