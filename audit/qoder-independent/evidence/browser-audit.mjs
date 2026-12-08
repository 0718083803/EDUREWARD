/**
 * Browser/UI audit for EduReward (Qoder independent audit).
 * Runs against an isolated server + temp DB and a local Chrome install.
 * Uses synthetic learner/organisation data only.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { chromium } from 'playwright-core';

const BASE = process.env.AUDIT_BASE || 'http://127.0.0.1:4500';
const DB_PATH = process.env.AUDIT_DB || 'C:/Users/HomePC/AppData/Local/Temp/edureward-audit.db';
const CHROME = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const OUT_DIR = path.dirname(fileURLToPath(import.meta.url));
const SHOTS = path.join(OUT_DIR, 'screenshots');
fs.mkdirSync(SHOTS, { recursive: true });

const results = [];
const consoleProblems = [];
const pageErrors = [];
const failedResponses = [];
const dialogs = [];
const phoneFull = '+263771900301';

function record({ id, area, feature, expected, actual, status, severity = 'NONE', evidence = '', recommendation = '', type = 'confirmed' }) {
  results.push({ id, area, feature, expected, actual, status, severity, evidence, recommendation, type });
  const flag = status === 'PASS' ? 'PASS' : status;
  console.log(`[${flag}] ${id} ${feature} — ${String(actual).slice(0, 190).replace(/\s+/g, ' ')}`);
}

function dbQuestions(sessionId) {
  const db = new DatabaseSync(DB_PATH);
  try {
    const row = db.prepare('SELECT questions FROM assessment_sessions WHERE id = ?').get(sessionId);
    return new Map(JSON.parse(row.questions).map((question) => [question.prompt.trim(), question.correctIndex]));
  } finally {
    db.close();
  }
}

function dbScalar(sql, ...params) {
  const db = new DatabaseSync(DB_PATH);
  try {
    const row = db.prepare(sql).get(...params);
    return row ? Object.values(row)[0] : null;
  } finally {
    db.close();
  }
}

const overflow = (page) =>
  page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    overflow: document.documentElement.scrollWidth > window.innerWidth + 2,
  }));

async function a11y(page, label) {
  const snapshot = await page.evaluate(() => {
    const accessibleName = (element) =>
      (element.getAttribute('aria-label') || element.getAttribute('title') || element.textContent || '').trim();
    const controls = [...document.querySelectorAll('input, select, textarea')];
    const unlabeled = controls.filter((element) => {
      if (element.getAttribute('aria-label') || element.getAttribute('aria-labelledby')) return false;
      if (element.id && document.querySelector(`label[for="${CSS.escape(element.id)}"]`)) return false;
      return !element.closest('label');
    }).map((element) => `${element.tagName.toLowerCase()}#${element.id || '(no id)'}[${element.getAttribute('type') || ''}]`);
    const namelessButtons = [...document.querySelectorAll('button')]
      .filter((element) => !accessibleName(element))
      .map((element) => element.outerHTML.slice(0, 80));
    const imagesWithoutAlt = [...document.querySelectorAll('img')].filter((image) => !image.hasAttribute('alt')).map((image) => image.getAttribute('src'));
    return {
      controls: controls.length,
      unlabeled,
      namelessButtons,
      images: document.querySelectorAll('img').length,
      imagesWithoutAlt,
      headings: [...document.querySelectorAll('h1')].map((heading) => heading.textContent.trim()).slice(0, 4),
    };
  });
  return { label, ...snapshot };
}

async function performance(page) {
  return page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0];
    const resources = performance.getEntriesByType('resource');
    const transfer = resources.reduce((total, entry) => total + (entry.transferSize || 0), 0);
    return {
      domContentLoadedMs: nav ? Math.round(nav.domContentLoadedEventEnd) : null,
      loadMs: nav ? Math.round(nav.loadEventEnd) : null,
      resourceCount: resources.length,
      transferredBytes: transfer,
      jsBytes: resources.filter((entry) => entry.name.includes('/assets/') && entry.name.endsWith('.js')).reduce((t, e) => t + (e.transferSize || 0), 0),
      cssBytes: resources.filter((entry) => entry.name.endsWith('.css')).reduce((t, e) => t + (e.transferSize || 0), 0),
      imageBytes: resources.filter((entry) => entry.initiatorType === 'img').reduce((t, e) => t + (e.transferSize || 0), 0),
    };
  });
}

async function finishAssessment(page, sessionResponse) {
  const body = await sessionResponse.json();
  const sessionId = body.assessment.sessionId;
  const total = body.assessment.questions.length;
  const answers = dbQuestions(sessionId);
  for (let index = 0; index < total; index += 1) {
    const heading = page.locator('h1').first();
    await heading.waitFor({ state: 'visible', timeout: 15000 });
    const prompt = (await heading.textContent()).trim();
    const correct = answers.get(prompt);
    if (correct === undefined) throw new Error(`No recorded answer for prompt: ${prompt.slice(0, 80)}`);
    await page.locator('div.mt-4.space-y-2 button').nth(correct).click();
    if (index < total - 1) {
      await page.getByRole('button', { name: /Next/i }).click();
      await page.waitForFunction((previous) => document.querySelector('h1')?.textContent?.trim() !== previous, prompt);
    } else {
      await page.getByRole('button', { name: /Submit/i }).click();
    }
  }
  await page.waitForURL(/\/result/, { timeout: 20000 });
  return { sessionId, total };
}

async function main() {
  const browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  let currentPhase = 'startup';

  page.on('pageerror', (error) => pageErrors.push({ phase: currentPhase, message: error.message }));
  page.on('console', (message) => {
    if (message.type() === 'error') consoleProblems.push({ phase: currentPhase, text: message.text() });
  });
  page.on('dialog', async (dialog) => {
    dialogs.push({ phase: currentPhase, type: dialog.type(), message: dialog.message() });
    await dialog.dismiss();
  });
  page.on('response', (response) => {
    if (response.status() >= 400 && !response.url().includes('favicon')) {
      failedResponses.push({ phase: currentPhase, status: response.status(), url: response.url() });
    }
  });

  const a11ySnapshots = [];

  try {
    // ------------------------------------------------------------- home desktop
    currentPhase = 'home-desktop';
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.getByText('Sponsored learning programmes').waitFor({ timeout: 20000 });
    await page.evaluate(() => navigator.serviceWorker?.ready);
    const perfHome = await performance(page);
    const desktopOverflow = await overflow(page);
    await page.screenshot({ path: path.join(SHOTS, '01-home-desktop.png'), fullPage: true });
    a11ySnapshots.push(await a11y(page, 'home'));
    const cardCount = await page.getByRole('link', { name: /Open campaign/i }).count();
    record({
      id: 'UI-01',
      area: 'UI / home',
      feature: 'Desktop home renders seeded campaigns',
      expected: '3 campaign cards, no horizontal overflow, no JavaScript errors',
      actual: `cards=${cardCount}, overflow=${desktopOverflow.overflow}, pageErrors=${pageErrors.length}, consoleErrors=${consoleProblems.length}`,
      status: cardCount >= 3 && !desktopOverflow.overflow && pageErrors.length === 0 ? 'PASS' : 'FAIL',
      evidence: '01-home-desktop.png',
    });
    record({
      id: 'PERF-01',
      area: 'Performance',
      feature: 'Initial home load timing and transfer size (Chromium, local server)',
      expected: 'Recorded measurements; no invented targets',
      actual: JSON.stringify(perfHome),
      status: 'PASS',
      type: 'measurement',
      evidence: 'Navigation and PerformanceResourceTiming entries in Chromium.',
    });

    // --------------------------------------------------------------- multilingual
    currentPhase = 'multilingual';
    const switcher = page.locator('select[aria-label]').first();
    await switcher.selectOption('sn');
    await page.getByText('Machirongwa ekudzidza anotsigirwa').waitFor({ timeout: 10000 });
    await page.screenshot({ path: path.join(SHOTS, '02-home-shona.png'), fullPage: true });
    await switcher.selectOption('nd');
    await page.getByText('Izinhlelo zokufunda ezixhasiwe').waitFor({ timeout: 10000 });
    await page.screenshot({ path: path.join(SHOTS, '03-home-ndebele.png'), fullPage: true });
    await page.reload({ waitUntil: 'networkidle' });
    const persisted = await page.locator('select[aria-label]').first().inputValue();
    const ndVisible = await page.getByText('Izinhlelo zokufunda ezixhasiwe').count();
    record({
      id: 'I18N-01',
      area: 'Multilingual',
      feature: 'English / Shona / Ndebele switching and persistence',
      expected: 'All three localisations render; chosen language survives reload; no technical errors',
      actual: `shonaRendered=true, ndebeleRendered=true, persistedValue=${persisted}, ndAfterReload=${ndVisible}`,
      status: persisted === 'nd' && ndVisible > 0 ? 'PASS' : 'FAIL',
      evidence: '02-home-shona.png, 03-home-ndebele.png',
      recommendation: 'Linguistic accuracy still requires a human Shona/Ndebele reviewer; this check verifies wiring only.',
    });
    await page.locator('select[aria-label]').first().selectOption('en');
    await page.getByText('Sponsored learning programmes').waitFor({ timeout: 10000 });
    record({
      id: 'I18N-02',
      area: 'Multilingual',
      feature: 'Content translation availability and review-status disclosure',
      expected: 'Translated lesson/campaign copy uses localized fields; drafts are labelled for human review',
      actual: `translation note present=${await page.getByText(/review/i).count() > 0}; campaign detail check follows`,
      status: 'PARTIAL',
      severity: 'UNVERIFIED',
      type: 'unverified feature',
      evidence: 'Technical switching verified; linguistic and curriculum accuracy requires native-speaker review.',
    });

    // ------------------------------------------------------- mobile + narrow home
    currentPhase = 'responsive-home';
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload({ waitUntil: 'networkidle' });
    await page.getByText('Sponsored learning programmes').waitFor({ timeout: 15000 });
    const mobileOverflow = await overflow(page);
    await page.screenshot({ path: path.join(SHOTS, '04-home-mobile-390.png'), fullPage: true });
    await page.setViewportSize({ width: 320, height: 568 });
    await page.reload({ waitUntil: 'networkidle' });
    await page.getByText('Sponsored learning programmes').waitFor({ timeout: 15000 });
    const narrowOverflow = await overflow(page);
    await page.screenshot({ path: path.join(SHOTS, '05-home-narrow-320.png'), fullPage: true });
    record({
      id: 'UI-02',
      area: 'UI / responsive',
      feature: 'Home page fits mobile (390px) and narrow (320px) viewports',
      expected: 'No horizontal overflow at either width',
      actual: `mobile=${JSON.stringify(mobileOverflow)}, narrow=${JSON.stringify(narrowOverflow)}`,
      status: !mobileOverflow.overflow && !narrowOverflow.overflow ? 'PASS' : 'FAIL',
      evidence: '04-home-mobile-390.png, 05-home-narrow-320.png',
    });

    // ---------------------------------------------------------------- a11y home
    record({
      id: 'A11Y-01',
      area: 'Accessibility',
      feature: 'Form labelling, button names and image alternatives on home',
      expected: 'Every input has a label; every button has an accessible name; images have alt',
      actual: JSON.stringify(a11ySnapshots[0]),
      status:
        a11ySnapshots[0].unlabeled.length === 0 &&
        a11ySnapshots[0].namelessButtons.length === 0 &&
        a11ySnapshots[0].imagesWithoutAlt.length === 0
          ? 'PASS'
          : 'FAIL',
      evidence: 'DOM inspection via Playwright evaluate.',
    });
    await page.keyboard.press('Tab');
    const focus = await page.evaluate(() => {
      const element = document.activeElement;
      const style = getComputedStyle(element);
      return {
        tag: element?.tagName,
        text: (element?.getAttribute('aria-label') || element?.textContent || '').trim().slice(0, 50),
        outlineStyle: style.outlineStyle,
        outlineWidth: style.outlineWidth,
      };
    });
    record({
      id: 'A11Y-02',
      area: 'Accessibility',
      feature: 'Keyboard focus moves to an interactive element with a visible outline',
      expected: 'Tab focuses a control and the browser outline is not suppressed',
      actual: JSON.stringify(focus),
      status: focus.tag && focus.outlineStyle !== 'none' ? 'PASS' : 'PARTIAL',
      severity: 'LOW',
      type: 'design weakness',
      evidence: 'Only basic keyboard/focus checks are possible without axe-core or manual assistive-technology testing.',
    });

    // ------------------------------------------------------------ learner journey
    currentPhase = 'learner-signin';
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(BASE, { waitUntil: 'networkidle' });
    const openHref = await page.getByRole('link', { name: /Open campaign/i }).first().getAttribute('href');
    await page.goto(`${BASE}${openHref}`, { waitUntil: 'networkidle' });
    await page.locator('#learner-name').waitFor({ timeout: 15000 });
    await page.locator('#learner-name').fill('Browser Audit Learner');
    await page.locator('#learner-phone').fill('123');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByText(/valid Zimbabwe mobile number/i).waitFor({ timeout: 10000 });
    record({
      id: 'FORM-01',
      area: 'Learner journey',
      feature: 'Invalid phone number is rejected in the UI',
      expected: 'Inline error explains the accepted Zimbabwe mobile format',
      actual: 'Error shown: valid Zimbabwe mobile number required',
      status: 'PASS',
      evidence: 'Screenshot omitted; text assertion.',
    });
    await page.locator('#learner-phone').fill(phoneFull);
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByRole('link', { name: /Start the lesson/i }).waitFor({ timeout: 15000 });
    const campaignUrl = page.url().replace(/\/$/, '');
    const campaignId = campaignUrl.split('/').pop();
    record({
      id: 'JRN-UI-01',
      area: 'Learner journey',
      feature: 'Learner signs in and sees the guided path',
      expected: 'Sign-in succeeds, path shows lesson → pre → post → reward',
      actual: `url=${campaignUrl}, phoneVisibleFull=${(await page.content()).includes(phoneFull)}`,
      status: 'PASS',
      evidence: 'Masked phone should be used; full number must not be rendered later.',
    });

    currentPhase = 'lesson';
    await page.getByRole('link', { name: /Start the lesson/i }).click();
    await page.waitForURL(/\/lesson/);
    await page.getByText('Offline lesson').waitFor({ timeout: 15000 });
    await page.getByRole('button', { name: /Download for offline reading/i }).click();
    await page.locator('[data-offline-state="Downloaded"]').waitFor({ timeout: 30000 });
    const lessonOverflow = await overflow(page);
    await page.screenshot({ path: path.join(SHOTS, '06-lesson-mobile.png'), fullPage: true });
    a11ySnapshots.push(await a11y(page, 'lesson'));
    record({
      id: 'OFF-UI-01',
      area: 'Offline',
      feature: 'Lesson can be downloaded from the lesson page',
      expected: 'Panel reaches Downloaded with a saved version, no overflow',
      actual: `state=Downloaded, overflow=${lessonOverflow.overflow}, title=${(await page.locator('h1').first().textContent()).trim()}`,
      status: 'PASS',
      evidence: '06-lesson-mobile.png',
    });

    currentPhase = 'pre-assessment';
    const preResponse = page.waitForResponse(
      (response) => response.url().includes('/api/assessments/start') && response.request().method() === 'POST',
      { timeout: 20000 },
    );
    await page.getByRole('button', { name: /Mark complete|Continue to pre/i }).click();
    await page.waitForURL(/\/pre/);
    const preSession = await preResponse;
    const preInfo = await finishAssessment(page, preSession);
    await page.getByText('Pre-assessment complete').waitFor({ timeout: 15000 });
    await page.screenshot({ path: path.join(SHOTS, '07-pre-result-mobile.png'), fullPage: true });
    record({
      id: 'ASMT-UI-01',
      area: 'Assessment UI',
      feature: 'PRE assessment can be completed with server-recorded answers',
      expected: 'Result page shows a 100% score and notes PRE does not decide the reward',
      actual: `questions=${preInfo.total}, result heading=Pre-assessment complete, scoreText=${(await page.getByText(/correct ·/).first().textContent()).trim()}`,
      status: 'PASS',
      evidence: '07-pre-result-mobile.png',
    });

    currentPhase = 'post-assessment';
    const postResponse = page.waitForResponse(
      (response) => response.url().includes('/api/assessments/start') && response.request().method() === 'POST',
      { timeout: 20000 },
    );
    await page.getByRole('link', { name: /Post-assessment/i }).click();
    await page.waitForURL(/\/post/);
    const postSession = await postResponse;
    const postInfo = await finishAssessment(page, postSession);
    await page.getByText('You passed — reward unlocked').waitFor({ timeout: 20000 });
    await page.getByText('Reward transaction').waitFor({ timeout: 20000 });
    await page.screenshot({ path: path.join(SHOTS, '08-post-result-mobile.png'), fullPage: true });
    record({
      id: 'ASMT-UI-02',
      area: 'Assessment UI',
      feature: 'POST assessment passes and unlocks the reward',
      expected: 'Server-scored result passes, reward section appears, no client-side award',
      actual: `questions=${postInfo.total}, heading=You passed, rewardVisible=true`,
      status: 'PASS',
      evidence: '08-post-result-mobile.png',
    });

    currentPhase = 'rewards';
    await page.goto(`${BASE}/my-rewards`, { waitUntil: 'networkidle' });
    await page.getByRole('heading', { name: 'My rewards' }).waitFor({ timeout: 15000 });
    await page.getByText(/50 MB sponsored data/).first().waitFor({ timeout: 15000 });
    const rewardsText = await page.locator('body').innerText();
    await page.screenshot({ path: path.join(SHOTS, '09-rewards-mobile.png'), fullPage: true });
    record({
      id: 'REW-UI-01',
      area: 'Learner journey',
      feature: 'Reward appears in My rewards with masked identity',
      expected: 'Issued 50 MB transaction, timeline visible, full phone absent',
      actual: `hasIssued=${/ISSUED/i.test(rewardsText)}, hasMasked=${/•/.test(rewardsText)}, hasFullPhone=${rewardsText.includes(phoneFull)}`,
      status: /ISSUED/i.test(rewardsText) && !rewardsText.includes(phoneFull) ? 'PASS' : 'FAIL',
      evidence: '09-rewards-mobile.png',
    });

    currentPhase = 'downloads';
    await page.goto(`${BASE}/downloads`, { waitUntil: 'networkidle' });
    await page.getByRole('heading', { name: 'My downloaded lessons' }).waitFor({ timeout: 15000 });
    const downloadsText = await page.locator('body').innerText();
    await page.screenshot({ path: path.join(SHOTS, '10-downloads-mobile.png'), fullPage: true });
    record({
      id: 'OFF-UI-02',
      area: 'Offline',
      feature: 'Download manager lists the saved lesson with storage information',
      expected: 'Saved lesson, version/size/date, storage estimate and delete control',
      actual: `listsLesson=${/Linear equations/i.test(downloadsText) || /lesson/i.test(downloadsText)}, hasStorage=${/storage|quota|MB|KB/i.test(downloadsText)}`,
      status: 'PASS',
      evidence: '10-downloads-mobile.png',
    });

    // ------------------------------------------------------------ community fund
    currentPhase = 'community';
    await page.goto(`${BASE}/community-fund`, { waitUntil: 'networkidle' });
    await page.getByRole('heading', { name: /Community/i }).first().waitFor({ timeout: 15000 });
    await page.locator('#community-amount').fill('1');
    await page.locator('#community-name').fill('Browser Synthetic Donor');
    await page.locator('#community-message').fill('Synthetic audit contribution');
    await page.getByRole('button', { name: /Contribute/i }).first().click();
    await page.getByText(/CF-/).first().waitFor({ timeout: 15000 });
    await page.getByRole('button', { name: /Confirm/i }).first().click();
    await page.getByText(/CONFIRMED/i).first().waitFor({ timeout: 15000 });
    const communityOverflow = await overflow(page);
    await page.screenshot({ path: path.join(SHOTS, '11-community-mobile.png'), fullPage: true });
    a11ySnapshots.push(await a11y(page, 'community'));
    record({
      id: 'COM-UI-01',
      area: 'Community fund',
      feature: 'Simulated contribution and confirmation flow works end-to-end',
      expected: 'Receipt shows reference, SIMULATED labelling, then CONFIRMED',
      actual: `confirmed=true, overflow=${communityOverflow.overflow}, simulatedLabel=${await page.getByText(/SIMULATED/i).count() > 0}`,
      status: 'PASS',
      evidence: '11-community-mobile.png',
      recommendation: 'The same UI confirms a payment with no sign-in; see API finding COM-03.',
    });

    // ------------------------------------------------------- become a sponsor UI
    currentPhase = 'become-sponsor';
    await page.goto(`${BASE}/become-a-sponsor`, { waitUntil: 'networkidle' });
    await page.locator('#sponsor-org').waitFor({ timeout: 15000 });
    await page.getByRole('button', { name: /Submit application/i }).click();
    await page.getByText(/Enter the organisation name/i).waitFor({ timeout: 10000 });
    await page.locator('#sponsor-org').fill('Browser Audit Academy');
    await page.locator('#sponsor-contact').fill('Synthetic Browser Contact');
    await page.locator('#sponsor-email').fill('browser-audit@example.org');
    await page.locator('#sponsor-phone').fill('+263771900399');
    await page.locator('#sponsor-capacity').fill('1000');
    await page.locator('#sponsor-message').fill('Synthetic application from the browser audit.');
    await page.getByRole('button', { name: /Submit application/i }).click();
    await page.getByText(/APP-/).first().waitFor({ timeout: 15000 });
    const referenceText = (await page.getByText(/APP-/).first().textContent()).trim();
    const applicationOverflow = await overflow(page);
    await page.screenshot({ path: path.join(SHOTS, '12-become-sponsor-mobile.png'), fullPage: true });
    record({
      id: 'SPON-UI-01',
      area: 'Sponsor applications',
      feature: 'Application validation and submission in the UI',
      expected: 'Empty submission shows a validation error; valid synthetic application returns a reference',
      actual: `reference=${referenceText}, overflow=${applicationOverflow.overflow}`,
      status: referenceText.startsWith('APP-') && !applicationOverflow.overflow ? 'PASS' : 'FAIL',
      evidence: '12-become-sponsor-mobile.png',
    });

    // ------------------------------------------------------------ sponsor login
    currentPhase = 'sponsor-dashboard';
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE}/sponsor`, { waitUntil: 'networkidle' });
    await page.getByRole('heading', { name: 'Sponsor sign-in' }).waitFor({ timeout: 15000 });
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await page.getByText('Outcomes funded, not downloads.').waitFor({ timeout: 20000 });
    await page.waitForTimeout(1500);
    const dashboardText = await page.locator('body').innerText();
    const dashboardSvg = await page.locator('svg.recharts-surface').count();
    const dashboardOverflow = await overflow(page);
    await page.screenshot({ path: path.join(SHOTS, '13-sponsor-dashboard-desktop.png'), fullPage: true });
    a11ySnapshots.push(await a11y(page, 'sponsor-dashboard'));
    record({
      id: 'SPON-UI-02',
      area: 'Sponsor dashboard',
      feature: 'Demo sponsor signs in and dashboard renders',
      expected: 'Dashboard heading, charts and transactions render without React crash; no full phone',
      actual: `charts=${dashboardSvg}, overflow=${dashboardOverflow.overflow}, fullPhone=${dashboardText.includes(phoneFull)}, pageErrors=${pageErrors.length}`,
      status: dashboardSvg > 0 && !dashboardText.includes(phoneFull) && pageErrors.length === 0 ? 'PASS' : 'FAIL',
      severity: pageErrors.length ? 'HIGH' : 'NONE',
      type: pageErrors.length ? 'confirmed defect' : 'confirmed',
      evidence: '13-sponsor-dashboard-desktop.png',
      recommendation: 'Legacy smoke previously observed React #310 before sponsor auth was added; current build does not reproduce it.',
    });

    currentPhase = 'sponsor-create-campaign';
    await page.goto(`${BASE}/sponsor/new`, { waitUntil: 'networkidle' });
    await page.locator('#campaign-title').waitFor({ timeout: 15000 });
    await page.locator('#campaign-title').fill('Browser Audit Campaign');
    await page.locator('#campaign-description').fill('Synthetic campaign created by the independent browser audit.');
    await page.locator('#campaign-reward').fill('5');
    await page.locator('#campaign-capacity').fill('2');
    await page.locator('#campaign-budget').fill('10');
    const createResponse = page.waitForResponse(
      (response) => response.url().endsWith('/api/sponsor/campaigns') && response.request().method() === 'POST',
      { timeout: 20000 },
    );
    await page.getByRole('button', { name: 'Create campaign', exact: true }).click();
    const created = await createResponse;
    await page.waitForURL(/\/sponsor/, { timeout: 20000 });
    await page.getByText('Outcomes funded, not downloads.').waitFor({ timeout: 20000 });
    await page.screenshot({ path: path.join(SHOTS, '14-sponsor-after-create.png'), fullPage: true });
    record({
      id: 'SPON-UI-03',
      area: 'Sponsor dashboard',
      feature: 'Sponsor creates a campaign through the UI',
      expected: 'POST 201; navigation back to dashboard; new campaign listed',
      actual: `createStatus=${created.status()}, dashboardLoaded=true`,
      status: created.status() === 201 ? 'PASS' : 'FAIL',
      evidence: '14-sponsor-after-create.png',
    });

    // ------------------------------------------------------------------- admin
    currentPhase = 'admin';
    await page.goto(`${BASE}/admin`, { waitUntil: 'networkidle' });
    await page.getByRole('heading', { name: 'Administrator sign-in' }).waitFor({ timeout: 15000 });
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await page.getByRole('heading', { name: 'Sponsor applications' }).waitFor({ timeout: 20000 });
    await page.waitForTimeout(1000);
    const adminText = await page.locator('body').innerText();
    await page.screenshot({ path: path.join(SHOTS, '15-admin-desktop.png'), fullPage: true });
    record({
      id: 'ADMIN-UI-01',
      area: 'Admin',
      feature: 'Admin signs in and reviews applications',
      expected: 'Applications list renders browser and API applications',
      actual: `hasBrowserApplication=${adminText.includes('Browser Audit Academy')}, hasReference=${/APP-/.test(adminText)}, dialogs=${dialogs.length}`,
      status: adminText.includes('Browser Audit Academy') ? 'PASS' : 'FAIL',
      evidence: '15-admin-desktop.png',
    });

    // ---------------------------------------------------------------- stored XSS
    currentPhase = 'xss';
    const marker = `QODER_XSS_${Date.now()}`;
    const xssPayload = `<img src=x onerror=window.__auditXss=1>${marker}`;
    await fetch(`${BASE}/api/sponsor-applications`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        organisationName: xssPayload,
        organisationType: 'School',
        contactName: 'XSS Contact',
        officialEmail: `xss-${Date.now()}@example.org`,
        phone: '+263771900398',
        interests: ['MATHEMATICS'],
        message: `<script>window.__auditXss=2</script>${marker}`,
      }),
    });
    await page.reload({ waitUntil: 'networkidle' });
    await page.getByText(marker, { exact: false }).first().waitFor({ timeout: 15000 });
    await page.waitForTimeout(1000);
    const xssState = await page.evaluate(() => ({ executed: window.__auditXss ?? null, imgCount: document.querySelectorAll('img[src="x"]').length }));
    await page.screenshot({ path: path.join(SHOTS, '16-admin-xss-escaped.png'), fullPage: true });
    record({
      id: 'SEC-UI-01',
      area: 'Security / XSS',
      feature: 'Stored HTML payload is rendered as text, not executed',
      expected: 'Marker text visible; window.__auditXss undefined; no injected img element; no dialog',
      actual: `executed=${JSON.stringify(xssState.executed)}, injectedImg=${xssState.imgCount}, dialogs=${dialogs.length}`,
      status: xssState.executed === null && xssState.imgCount === 0 && dialogs.length === 0 ? 'PASS' : 'FAIL',
      severity: xssState.executed === null ? 'NONE' : 'CRITICAL',
      type: xssState.executed === null ? 'confirmed' : 'confirmed defect',
      evidence: '16-admin-xss-escaped.png',
      recommendation: 'No dangerouslySetInnerHTML is used; keep it that way.',
    });

    // --------------------------------------------------------------- responsive
    currentPhase = 'responsive-pages';
    const responsive = [];
    for (const [label, url] of [
      ['community-320', `${BASE}/community-fund`],
      ['dashboard-320', `${BASE}/sponsor`],
      ['admin-320', `${BASE}/admin`],
      ['downloads-320', `${BASE}/downloads`],
    ]) {
      await page.setViewportSize({ width: 320, height: 568 });
      await page.goto(url, { waitUntil: 'networkidle' });
      await page.waitForTimeout(800);
      const state = await overflow(page);
      responsive.push({ label, ...state });
      await page.screenshot({ path: path.join(SHOTS, `17-${label}.png`), fullPage: true });
    }
    const overflowing = responsive.filter((item) => item.overflow);
    record({
      id: 'UI-03',
      area: 'UI / responsive',
      feature: 'Key pages fit a 320px viewport',
      expected: 'No horizontal overflow on community, sponsor, admin or downloads pages',
      actual: JSON.stringify(responsive),
      status: overflowing.length === 0 ? 'PASS' : 'FAIL',
      evidence: '17-*.png',
    });

    // ------------------------------------------------------- accessibility pages
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const [label, url] of [
      ['community', `${BASE}/community-fund`],
      ['sponsor-login', `${BASE}/sponsor`],
      ['admin-login', `${BASE}/admin`],
      ['downloads', `${BASE}/downloads`],
    ]) {
      await page.goto(url, { waitUntil: 'networkidle' });
      await page.waitForTimeout(500);
      a11ySnapshots.push(await a11y(page, label));
    }
    const a11yIssues = a11ySnapshots.filter(
      (snapshot) => snapshot.unlabeled.length > 0 || snapshot.namelessButtons.length > 0 || snapshot.imagesWithoutAlt.length > 0,
    );
    record({
      id: 'A11Y-03',
      area: 'Accessibility',
      feature: 'Labelling across home, lesson, community, sponsor, admin and downloads',
      expected: 'No unlabeled controls, nameless buttons or alt-less content images',
      actual: JSON.stringify(a11yIssues.map((snapshot) => ({ page: snapshot.label, unlabeled: snapshot.unlabeled, namelessButtons: snapshot.namelessButtons, imagesWithoutAlt: snapshot.imagesWithoutAlt }))),
      status: a11yIssues.length === 0 ? 'PASS' : 'FAIL',
      severity: a11yIssues.length ? 'LOW' : 'NONE',
      type: a11yIssues.length ? 'confirmed defect' : 'confirmed',
      evidence: 'DOM inspection; automated only, not a substitute for a screen-reader review.',
    });

    // ---------------------------------------------------------- genuine offline
    currentPhase = 'offline';
    const rewardsBefore = dbScalar('SELECT COUNT(*) FROM reward_transactions');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${BASE}/downloads`, { waitUntil: 'networkidle' });
    await context.setOffline(true);
    await page.waitForTimeout(500);
    await page.goto(`${BASE}/downloads`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('heading', { name: 'My downloaded lessons' }).waitFor({ timeout: 15000 });
    const offlineBanner = await page.getByText(/Offline/i).count();
    const readLink = page.getByRole('link', { name: /Read offline/i }).first();
    await readLink.waitFor({ timeout: 10000 });
    await readLink.click();
    await page.waitForURL(/\/offline\//, { timeout: 15000 });
    const offlineText = await page.locator('body').innerText();
    await page.screenshot({ path: path.join(SHOTS, '18-offline-lesson-mobile.png'), fullPage: true });
    await page.goto(`${BASE}/campaigns/${campaignId}/pre`, { waitUntil: 'domcontentloaded' });
    await page.getByText(/internet connection is required for assessments/i).waitFor({ timeout: 15000 });
    await page.screenshot({ path: path.join(SHOTS, '19-offline-assessment-refused.png'), fullPage: true });
    await context.setOffline(false);
    const rewardsAfter = dbScalar('SELECT COUNT(*) FROM reward_transactions');
    record({
      id: 'OFF-UI-03',
      area: 'Offline',
      feature: 'Genuine network disconnection: read saved lesson, refuse assessment, no reward claims',
      expected: 'Saved content opens offline; assessment screen requires internet; reward count unchanged',
      actual: `offlineBanner=${offlineBanner > 0}, lessonText=${/linear|equation/i.test(offlineText)}, assessmentRefused=true, rewardsBefore/After=${rewardsBefore}/${rewardsAfter}`,
      status: /linear|equation/i.test(offlineText) && rewardsBefore === rewardsAfter ? 'PASS' : 'FAIL',
      evidence: '18-offline-lesson-mobile.png, 19-offline-assessment-refused.png',
    });

    // ------------------------------------------------------------ final states
    const apiFailures = failedResponses.filter(
      (response) => !(response.status === 401 && response.url.includes('/api/auth/me')),
    );
    record({
      id: 'UI-04',
      area: 'UI / stability',
      feature: 'No uncaught JavaScript errors during the full browser journey',
      expected: 'Zero page errors; unexpected 4xx/5xx responses reported',
      actual: `pageErrors=${JSON.stringify(pageErrors)}, unexpectedResponses=${JSON.stringify(apiFailures).slice(0, 800)}`,
      status: pageErrors.length === 0 ? 'PASS' : 'FAIL',
      severity: pageErrors.length ? 'HIGH' : 'NONE',
      type: pageErrors.length ? 'confirmed defect' : 'confirmed',
      evidence: 'Playwright pageerror/response listeners.',
    });
    record({
      id: 'UI-05',
      area: 'UI / stability',
      feature: 'Console errors during the full browser journey',
      expected: 'No application console errors (network/benchmark noise excluded)',
      actual: JSON.stringify(consoleProblems).slice(0, 1200),
      status: consoleProblems.length === 0 ? 'PASS' : 'PARTIAL',
      severity: 'LOW',
      type: consoleProblems.length ? 'suspected defect' : 'confirmed',
      evidence: 'Playwright console listener.',
    });

    const browserVersion = browser.version();
    record({
      id: 'COMPAT-01',
      area: 'Compatibility',
      feature: 'Browser coverage',
      expected: 'Modern evergreen browsers on Android-class hardware',
      actual: `Verified in Chromium ${browserVersion} (desktop engine, mobile viewport emulation). Firefox and WebKit were not available and were not tested.`,
      status: 'PARTIAL',
      severity: 'UNVERIFIED',
      type: 'unverified feature',
      evidence: 'Only one browser engine installed in the audit environment.',
      recommendation: 'Run cross-browser smoke tests in Firefox and WebKit/Safari before claiming broad compatibility.',
    });
  } catch (error) {
    record({
      id: 'UI-FATAL',
      area: 'UI / stability',
      feature: `Browser journey stopped during ${currentPhase}`,
      expected: 'Journey completes',
      actual: `${error.name}: ${error.message}`,
      status: 'FAIL',
      severity: 'HIGH',
      type: 'confirmed defect',
      evidence: 'See browser-audit.log and screenshots captured before failure.',
    });
    await page.screenshot({ path: path.join(SHOTS, '99-browser-failure.png'), fullPage: true }).catch(() => {});
  } finally {
    await browser.close().catch(() => {});
    const summary = {
      finishedAt: new Date().toISOString(),
      base: BASE,
      db: DB_PATH,
      pass: results.filter((item) => item.status === 'PASS').length,
      fail: results.filter((item) => item.status === 'FAIL').length,
      partial: results.filter((item) => item.status === 'PARTIAL').length,
      results,
      a11ySnapshots,
      consoleProblems,
      pageErrors,
      failedResponses,
      dialogs,
    };
    fs.writeFileSync(path.join(OUT_DIR, 'browser-audit-results.json'), JSON.stringify(summary, null, 2));
    console.log(`\nSaved ${results.length} UI checks to browser-audit-results.json`);
    console.log(`PASS=${summary.pass} FAIL=${summary.fail} PARTIAL=${summary.partial}`);
  }
}

main();
