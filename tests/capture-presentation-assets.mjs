// Captures authentic presentation screenshots from an isolated in-memory instance.
import fs from 'node:fs';
import path from 'node:path';
import { once } from 'node:events';
import { chromium } from 'playwright-core';
import { createDb } from '../server/database/db.js';
import { createApp } from '../server/app.js';

const OUT = path.resolve('presentation/EduReward_Presentation_Assets');
fs.mkdirSync(OUT, { recursive: true });
const CHROME = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const db = createDb(':memory:');
const { app } = createApp({ db });
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
const BASE = `http://127.0.0.1:${server.address().port}`;

const sponsorLogin = await fetch(`${BASE}/api/auth/sponsor/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Origin: BASE },
  body: JSON.stringify({ email: 'partnerships@example.org', accessCode: 'sponsor-demo' }),
});
if (!sponsorLogin.ok) throw new Error(`Sponsor login failed: ${sponsorLogin.status} ${await sponsorLogin.text()}`);
const sponsorToken = (sponsorLogin.headers.get('set-cookie') || '').match(/edu_sid=([^;]+)/)?.[1];
if (!sponsorToken) throw new Error('No sponsor session cookie.');

const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox'] });
const errors = [];

async function shot(page, name, clip) {
  await page.waitForTimeout(350);
  await page.screenshot({ path: path.join(OUT, name), ...(clip ? { clip } : {}) });
  console.log('saved', name);
}

try {
  // ---------- Sponsor desktop ----------
  const desktop = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1.5 });
  await desktop.addCookies([{ name: 'edu_sid', value: sponsorToken, url: BASE }]);
  const page = await desktop.newPage();
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });

  await page.goto(`${BASE}/sponsor`, { waitUntil: 'networkidle' });
  await page.getByText('Failure injection & reconciliation').waitFor({ timeout: 20000 });
  await page.waitForTimeout(1800); // let recharts animate
  await shot(page, 'sponsor-top.png');

  const injection = page.getByText('Failure injection & reconciliation').first();
  await injection.scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
  await shot(page, 'sponsor-demo-before.png');

  await page.getByRole('button', { name: /Run reconciliation demonstration/i }).click();
  await page.getByText('Delivery confirmed from the provider record').waitFor({ timeout: 20000 });
  await page.getByText(/provider: PROCESSED/i).waitFor({ timeout: 20000 });
  await page.waitForTimeout(800);
  await shot(page, 'sponsor-recon.png');

  const ledger = page.getByText('Append-only ledger', { exact: true }).first();
  await ledger.scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
  await shot(page, 'sponsor-ledger.png');

  const transactions = page.getByText('Reward transactions', { exact: true }).first();
  await transactions.scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
  await shot(page, 'sponsor-transactions.png');

  await page.goto(`${BASE}/community-fund`, { waitUntil: 'networkidle' });
  await page.getByText('Community learning fund', { exact: false }).first().waitFor({ timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(800);
  await shot(page, 'community-fund.png');

  // ---------- Learner mobile ----------
  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const phone = await mobile.newPage();
  phone.on('pageerror', (e) => errors.push(`mobile pageerror: ${e.message}`));

  await phone.goto(BASE, { waitUntil: 'networkidle' });
  await phone.getByText('Sponsored learning programmes').waitFor({ timeout: 15000 });
  await phone.waitForTimeout(600);
  await shot(phone, 'learner-home.png');

  await phone.getByRole('link', { name: /Open campaign/i }).first().click();
  await phone.waitForURL(/\/campaigns\//);
  await phone.locator('#learner-name').fill('Tariro Moyo');
  await phone.locator('#learner-phone').fill(`+26377${String(Date.now()).slice(-7)}`);
  await phone.getByRole('button', { name: 'Continue', exact: true }).click();
  await phone.getByRole('link', { name: /Start the lesson/i }).waitFor({ timeout: 10000 });
  await phone.waitForTimeout(500);
  await shot(phone, 'learner-campaign.png');

  const learner = JSON.parse(await phone.evaluate(() => localStorage.getItem('edureward.learner')));
  const campaignId = phone.url().match(/campaigns\/([^/]+)/)?.[1];

  await phone.getByRole('link', { name: /Start the lesson/i }).click();
  await phone.waitForURL(/\/lesson$/);
  await phone.getByText('Solving Linear Equations').first().waitFor();
  await phone.waitForTimeout(400);
  await shot(phone, 'learner-lesson.png');
  await phone.getByRole('button', { name: /Mark complete & continue/i }).click();
  await phone.waitForURL(/\/pre$/);

  for (let i = 0; i < 6; i += 1) {
    await phone.getByText(`Question ${i + 1}`, { exact: true }).waitFor();
    const options = phone.locator('div.mt-4.space-y-2').first().locator('button');
    await options.first().click();
    if (i < 5) await phone.getByRole('button', { name: /^Next/ }).click();
    else await phone.getByRole('button', { name: /^Submit/ }).click();
  }
  await phone.waitForURL(/\/result$/);
  await phone.getByText('Pre-assessment complete').waitFor();
  await phone.getByRole('link', { name: /^Post-assessment/ }).click();
  await phone.waitForURL(/\/post$/);
  await phone.getByText('Question 1', { exact: true }).waitFor();
  await phone.waitForTimeout(400);
  await shot(phone, 'learner-assessment.png');

  let session = null;
  for (let attempt = 0; attempt < 80 && !session; attempt += 1) {
    session = db.prepare(
      "SELECT questions FROM assessment_sessions WHERE learner_id = ? AND campaign_id = ? AND phase = 'POST' ORDER BY created_at DESC LIMIT 1",
    ).get(learner.id, campaignId);
    if (!session) await phone.waitForTimeout(100);
  }
  if (!session) throw new Error('Post-assessment session not found in DB.');
  const questions = JSON.parse(session.questions);

  for (let i = 0; i < questions.length; i += 1) {
    await phone.getByText(`Question ${i + 1}`, { exact: true }).waitFor();
    const options = phone.locator('div.mt-4.space-y-2').first().locator('button');
    await options.nth(questions[i].correctIndex).click();
    if (i < questions.length - 1) await phone.getByRole('button', { name: /^Next/ }).click();
    else await phone.getByRole('button', { name: /^Submit/ }).click();
  }
  await phone.waitForURL(/\/result$/, { timeout: 15000 });
  await phone.getByText('You passed — reward unlocked').waitFor({ timeout: 15000 });
  await phone.getByText('Issued', { exact: true }).first().waitFor({ timeout: 15000 });
  await phone.waitForTimeout(600);
  await shot(phone, 'learner-result.png');

  await phone.goto(`${BASE}/my-rewards`, { waitUntil: 'networkidle' });
  await phone.waitForTimeout(1000);
  await shot(phone, 'learner-rewards.png');

  console.log('errors:', errors.length ? errors : 'none');
} finally {
  await browser.close();
  server.close();
  db.close();
}
