import path from 'node:path';
import { once } from 'node:events';
import { chromium } from 'playwright-core';
import { createDb } from '../server/database/db.js';
import { createApp } from '../server/app.js';

const OUT = process.env.E2E_ARTIFACTS || path.join(process.env.TEMP || '.', 'caimex');
const CHROME = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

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
if (!loginResponse.ok) throw new Error(`Sponsor login failed: ${loginResponse.status}`);
const setCookie = loginResponse.headers.get('set-cookie') || '';
const token = setCookie.match(/edu_sid=([^;]+)/)?.[1];
if (!token) throw new Error('No sponsor session cookie returned.');

const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox'] });
try {
  const desktop = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
  await desktop.addCookies([{ name: 'edu_sid', value: token, url: BASE }]);
  const page = await desktop.newPage();
  await page.goto(`${BASE}/sponsor`, { waitUntil: 'networkidle' });
  await page.getByText('Failure injection & reconciliation').waitFor({ timeout: 20000 });
  await page.screenshot({ path: path.join(OUT, 'deck-sponsor-top.png'), fullPage: false });

  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const phone = await mobile.newPage();
  await phone.goto(BASE, { waitUntil: 'networkidle' });
  await phone.getByText('Sponsored learning programmes').waitFor({ timeout: 15000 });
  await phone.screenshot({ path: path.join(OUT, 'deck-home-mobile.png'), fullPage: true });
  await phone.getByRole('button', { name: /Use seeded demo learner/i }).click();
  await phone.getByRole('link', { name: /Open campaign/i }).first().click();
  await phone.waitForURL(/\/campaigns\//);
  await phone.waitForTimeout(700);
  await phone.screenshot({ path: path.join(OUT, 'deck-campaign-mobile.png'), fullPage: false });
  await phone.getByRole('link', { name: /lesson/i }).first().click();
  await phone.waitForURL(/\/lesson$/);
  await phone.waitForTimeout(500);
  await phone.screenshot({ path: path.join(OUT, 'deck-lesson-mobile.png'), fullPage: false });
  console.log('Captured deck shots.');
} finally {
  await browser.close();
  server.close();
  db.close();
}
