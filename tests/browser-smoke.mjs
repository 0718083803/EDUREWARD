import assert from 'node:assert/strict';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { chromium } from 'playwright-core';

const BASE = process.env.E2E_BASE_URL || 'http://localhost:4200';
const DB_PATH = process.env.E2E_DB_PATH;
const CHROME = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const ARTIFACTS = process.env.E2E_ARTIFACTS || path.join(process.env.TEMP || '.', 'caimex');

if (!DB_PATH) {
  console.error('Set E2E_DB_PATH to the SQLite database used by the test server.');
  process.exit(2);
}

const log = (message) => console.log(`[browser] ${message}`);
const pageErrors = [];
const consoleErrors = [];
const failedRequests = [];

const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
const page = await context.newPage();
const db = new DatabaseSync(DB_PATH);

page.on('pageerror', (error) => pageErrors.push(error.message));
page.on('console', (message) => {
  if (message.type() === 'error') consoleErrors.push(message.text());
});
page.on('requestfailed', (request) => {
  if (!request.url().includes('favicon')) failedRequests.push(`${request.method()} ${request.url()}`);
});
page.on('response', (response) => {
  const url = response.url();
  if (url.includes('favicon')) return;
  if (
    response.status() === 403 &&
    (url.includes('/api/sponsor/') || url.includes('/api/provider/transactions') || url.includes('/api/learners/'))
  ) {
    return;
  }
  if (response.status() >= 400) {
    failedRequests.push(`${response.status()} ${url}`);
  }
});

try {
  log(`opening ${BASE}`);
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.getByText('Sponsored learning programmes').waitFor({ timeout: 15000 });
  await page.getByText('Form 3 Combined Science Learning Programme').waitFor({ timeout: 15000 });
  await page.getByText('Form 3 Geography Learning Programme').waitFor({ timeout: 15000 });
  log('multi-subject campaigns are visible');

  await page.locator('select').first().selectOption('sn');
  await page.getByText('Chirongwa cheKudzidza Masvomhu cheFomu 3').waitFor({ timeout: 15000 });
  await page.locator('select').first().selectOption('en');
  await page.getByText('Sponsored learning programmes').waitFor({ timeout: 15000 });
  log('language switch to Shona and back to English verified');
  await page.screenshot({ path: path.join(ARTIFACTS, 'edureward-home-mobile.png'), fullPage: true });
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 2),
    true,
    'home page should not overflow horizontally on mobile',
  );

  log('opening campaign and signing in as a fresh learner');
  await page.getByRole('link', { name: /Open campaign/i }).first().click();
  await page.waitForURL(/\/campaigns\//);
  await page.locator('#learner-name').fill('Browser Test Learner');
  await page.locator('#learner-phone').fill(`+26377${String(Date.now()).slice(-7)}`);
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('link', { name: /Start the lesson/i }).waitFor({ timeout: 10000 });

  const learner = JSON.parse(await page.evaluate(() => localStorage.getItem('edureward.learner')));
  assert.ok(learner?.id, 'learner should be persisted locally');
  const campaignId = page.url().match(/campaigns\/([^/]+)/)?.[1];
  assert.ok(campaignId, 'campaign id should be in the URL');

  log('completing the lesson');
  await page.getByRole('link', { name: /Start the lesson/i }).click();
  await page.waitForURL(/\/lesson$/);
  await page.getByText('Solving Linear Equations').first().waitFor();
  await page.screenshot({ path: path.join(ARTIFACTS, 'edureward-lesson-mobile.png'), fullPage: true });
  await page.getByRole('button', { name: /Mark complete & continue/i }).click();
  await page.waitForURL(/\/pre$/);

  log('completing the pre-assessment');
  for (let i = 0; i < 6; i += 1) {
    await page.getByText(`Question ${i + 1}`, { exact: true }).waitFor();
    const options = page.locator('div.mt-4.space-y-2').first().locator('button');
    assert.equal(await options.count(), 4, 'each question should render four options');
    await options.first().click();
    if (i < 5) {
      await page.getByRole('button', { name: /^Next/ }).click();
    } else {
      await page.getByRole('button', { name: /^Submit/ }).click();
    }
  }
  await page.waitForURL(/\/result$/);
  await page.getByText('Pre-assessment complete').waitFor();
  log('pre-assessment result stored; opening post-assessment');

  await page.getByRole('link', { name: /^Post-assessment/ }).click();
  await page.waitForURL(/\/post$/);
  await page.getByText('Question 1', { exact: true }).waitFor();

  let session = null;
  for (let attempt = 0; attempt < 60 && !session; attempt += 1) {
    session = db
      .prepare(
        "SELECT questions FROM assessment_sessions WHERE learner_id = ? AND campaign_id = ? AND phase = 'POST' ORDER BY created_at DESC LIMIT 1",
      )
      .get(learner.id, campaignId);
    if (!session) await page.waitForTimeout(100);
  }
  assert.ok(session, 'post-assessment session should be created server-side');
  const questions = JSON.parse(session.questions);
  assert.equal(questions.length, 10);

  log('answering the server-generated post-assessment correctly');
  for (let i = 0; i < questions.length; i += 1) {
    await page.getByText(`Question ${i + 1}`, { exact: true }).waitFor();
    const options = page.locator('div.mt-4.space-y-2').first().locator('button');
    await options.nth(questions[i].correctIndex).click();
    if (i < questions.length - 1) {
      await page.getByRole('button', { name: /^Next/ }).click();
    } else {
      await page.getByRole('button', { name: /^Submit/ }).click();
    }
  }

  log('verifying pass, reward issuance and duplicate protection');
  await page.waitForURL(/\/result$/, { timeout: 15000 });
  await page.getByText('You passed — reward unlocked').waitFor({ timeout: 15000 });
  await page.getByText('Issued', { exact: true }).first().waitFor({ timeout: 15000 });
  await page.getByText('Ledger events').waitFor();
  await page.screenshot({ path: path.join(ARTIFACTS, 'edureward-reward-issued-mobile.png'), fullPage: true });

  await page.getByRole('button', { name: /Try claiming again \(duplicate test\)/ }).click();
  await page.getByText(/A reward transaction already exists/i).waitFor({ timeout: 10000 });
  log('duplicate claim correctly returned the existing transaction');

  log('opening sponsor dashboard at desktop width');
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(`${BASE}/sponsor`, { waitUntil: 'networkidle' });
  const sponsorLoginVisible = await page.getByText('Sponsor sign-in').isVisible().catch(() => false);
  if (sponsorLoginVisible) {
    await page.locator('#sponsor-login-email').fill('partnerships@example.org');
    await page.locator('#sponsor-login-code').fill('sponsor-demo');
    await page.getByRole('button', { name: /^Sign in$/i }).last().click();
  }
  await page.getByText('Failure injection & reconciliation').waitFor({ timeout: 15000 });
  await page.getByText('Seeded demonstration data').waitFor();
  await page.getByText('Append-only ledger', { exact: true }).waitFor();
  await page.screenshot({ path: path.join(ARTIFACTS, 'edureward-sponsor-desktop.png'), fullPage: true });

  log('running the one-click timeout-after-delivery demonstration');
  await page.getByRole('button', { name: /Run reconciliation demonstration/i }).click();
  await page.getByText('Delivery confirmed from the provider record').waitFor({ timeout: 20000 });
  await page.getByText(/provider: PROCESSED/i).waitFor();
  await page.getByText('Issue attempt', { exact: true }).first().waitFor();
  await page.screenshot({ path: path.join(ARTIFACTS, 'edureward-reconciliation-desktop.png'), fullPage: true });

  log('verifying fast seeded-demo-learner claim path');
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.evaluate(() => localStorage.removeItem('edureward.learner'));
  await page.reload({ waitUntil: 'networkidle' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: /Use seeded demo learner/i }).click();
  await page.getByRole('link', { name: /Open campaign/i }).first().click();
  await page.waitForURL(/\/campaigns\//);
  await page.getByRole('button', { name: /Claim 50 MB data/i }).click();
  await page.getByText('Reward transaction').waitFor({ timeout: 15000 });
  await page.getByText('Issued', { exact: true }).first().waitFor({ timeout: 15000 });
  await page.getByRole('button', { name: /Try claiming again/i }).click();
  await page.getByText(/Duplicate claim rejected/i).waitFor({ timeout: 10000 });
  await page.screenshot({ path: path.join(ARTIFACTS, 'edureward-demo-learner-mobile.png'), fullPage: true });

  assert.equal(pageErrors.length, 0, `uncaught page errors: ${pageErrors.join(' | ')}`);
  assert.equal(failedRequests.length, 0, `failed requests: ${failedRequests.join(' | ')}`);

  log('PASS: complete learner journey, reward issuance, duplicate protection and reconciliation verified');
  if (consoleErrors.length) {
    log(`console errors observed (non-fatal): ${consoleErrors.join(' | ')}`);
  }
} catch (error) {
  await page.screenshot({ path: path.join(ARTIFACTS, 'edureward-e2e-failure.png'), fullPage: true }).catch(() => {});
  console.error('[browser] FAIL:', error);
  if (pageErrors.length) console.error('[browser] page errors:', pageErrors);
  if (failedRequests.length) console.error('[browser] failed requests:', failedRequests);
  process.exitCode = 1;
} finally {
  db.close();
  await browser.close();
}
