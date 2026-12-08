import { once } from 'node:events';
import { chromium } from 'playwright-core';
import { createDb } from '../server/database/db.js';
import { createApp } from '../server/app.js';

const db = createDb(':memory:');
const { app } = createApp({ db });
const server = app.listen(0);
await once(server, 'listening');
const BASE = `http://127.0.0.1:${server.address().port}`;

const loginResponse = await fetch(`${BASE}/api/auth/sponsor/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: 'partnerships@example.org', accessCode: 'sponsor-demo' }),
});
console.log('login', loginResponse.status, await loginResponse.clone().text());
const setCookie = loginResponse.headers.get('set-cookie') || '';
console.log('set-cookie', setCookie);
const token = setCookie.match(/edu_sid=([^;]+)/)?.[1];
console.log('token', token);

const browser = await chromium.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: true });
const context = await browser.newContext();
await context.addCookies([{ name: 'edu_sid', value: token, url: BASE }]);
console.log('cookies', await context.cookies(BASE));
const page = await context.newPage();
page.on('pageerror', (error) => console.log('PAGEERROR', error.message));
page.on('console', (message) => console.log('CONSOLE', message.type(), message.text()));
const me = await page.goto(`${BASE}/api/auth/me`);
console.log('me', me.status(), await page.locator('body').innerText());
await page.goto(`${BASE}/sponsor`, { waitUntil: 'networkidle' });
console.log('sponsor', (await page.locator('body').innerText()).slice(0, 1200));
await browser.close();
server.close();
db.close();
