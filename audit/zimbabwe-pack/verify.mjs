/**
 * Zimbabwe education pack browser verification.
 * Runs against an isolated server + temp DB. Synthetic learner only.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const BASE = process.env.PACK_BASE || 'http://127.0.0.1:4511';
const CHROME = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const OUT_DIR = path.dirname(fileURLToPath(import.meta.url));
const SHOTS = path.join(OUT_DIR, 'screenshots');
fs.mkdirSync(SHOTS, { recursive: true });

const results = [];
const consoleErrors = [];
const pageErrors = [];
const badResponses = [];

function record(id, feature, actual, pass, evidence = '') {
  results.push({ id, feature, actual, status: pass ? 'PASS' : 'FAIL', evidence });
  console.log(`[${pass ? 'PASS' : 'FAIL'}] ${id} ${feature} — ${actual}`);
}

const overflow = (page) =>
  page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    overflow: document.documentElement.scrollWidth > window.innerWidth + 2,
  }));

async function imagesReady(page) {
  return page.evaluate(() => {
    const images = [...document.images].filter((image) => image.currentSrc.includes('/lesson-assets/'));
    return {
      count: images.length,
      loaded: images.filter((image) => image.complete && image.naturalWidth > 0).length,
      failed: images.filter((image) => image.complete && image.naturalWidth === 0).map((image) => image.currentSrc),
    };
  });
}

const subjects = [
  {
    id: 'cmp_form3_maths_demo',
    slug: 'maths',
    marker: 'Zimbabwe examples',
    snMarker: 'Mienzaniso yeZimbabwe',
    ndMarker: 'Izibelelo zaseZimbabwe',
    image: '/lesson-assets/linear-equations-balance.svg',
  },
  {
    id: 'cmp_form3_science_demo',
    slug: 'science',
    marker: 'Zimbabwe connections',
    snMarker: 'Kubatanidza neZimbabwe',
    ndMarker: 'Ukuxhumana neZimbabwe',
    image: '/lesson-assets/plant-animal-cell.svg',
  },
  {
    id: 'cmp_form3_geography_demo',
    slug: 'geography',
    marker: 'Zimbabwe: rainfall',
    snMarker: 'Kunaya kwemvura, nzizi nekurima muZimbabwe',
    ndMarker: 'Imvula, imifula nokulima eZimbabwe',
    image: '/lesson-assets/zimbabwe-rainfall-altitude.svg',
  },
];

async function main() {
  const browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  let phase = 'learner';
  page.on('pageerror', (error) => pageErrors.push({ phase, message: error.message }));
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push({ phase, text: message.text() });
  });
  page.on('response', (response) => {
    if (response.status() >= 400 && !response.url().includes('favicon')) {
      badResponses.push({ status: response.status(), url: response.url() });
    }
  });

  try {
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.getByRole('heading', { name: 'Sponsored learning programmes' }).waitFor({ timeout: 20000 });
    const welcome = await page.getByText('Made for Zimbabwe', { exact: true }).count();
    const cards = await page.getByRole('link', { name: /Open campaign/i }).count();
    const homeOverflow = await overflow(page);
    await page.screenshot({ path: path.join(SHOTS, '01-home-welcome-desktop.png'), fullPage: true });
    record('ZW-01', 'Zimbabwe welcome section and three campaigns', `welcome=${welcome}, cards=${cards}, overflow=${homeOverflow.overflow}`, welcome === 1 && cards === 3 && !homeOverflow.overflow, '01-home-welcome-desktop.png');

    await page.getByLabel('Full name').fill('Pack QA Learner');
    await page.getByLabel('Mobile number').fill('+263771234567');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.waitForFunction(
      () => {
        try {
          return JSON.parse(localStorage.getItem('edureward.learner') || 'null')?.name === 'Pack QA Learner';
        } catch {
          return false;
        }
      },
      { timeout: 15000 },
    );
    record('ZW-02', 'Synthetic learner signs in', 'learner session stored after sign-in', true);

    for (const subject of subjects) {
      await page.goto(`${BASE}/campaigns/${subject.id}/lesson`, { waitUntil: 'networkidle' });
      await page.getByText('Learning objectives', { exact: true }).waitFor({ timeout: 20000 });
      const marker = await page.getByText(subject.marker, { exact: false }).count();
      const images = await imagesReady(page);
      const desktopOverflow = await overflow(page);
      await page.screenshot({ path: path.join(SHOTS, `02-${subject.slug}-lesson-desktop.png`), fullPage: true });
      record(
        `ZW-${subject.slug.toUpperCase()}-01`,
        `${subject.slug} lesson shows Zimbabwe context, image and desktop layout`,
        `marker=${marker}, images=${images.loaded}/${images.count}, failed=${images.failed.join('|')}, overflow=${desktopOverflow.overflow}`,
        marker > 0 && images.count >= 1 && images.loaded === images.count && !desktopOverflow.overflow,
        `02-${subject.slug}-lesson-desktop.png`,
      );

      await page.setViewportSize({ width: 390, height: 844 });
      await page.reload({ waitUntil: 'networkidle' });
      await page.getByText('Learning objectives', { exact: true }).waitFor({ timeout: 20000 });
      const mobileOverflow = await overflow(page);
      await page.screenshot({ path: path.join(SHOTS, `03-${subject.slug}-lesson-mobile390.png`), fullPage: true });
      record(
        `ZW-${subject.slug.toUpperCase()}-02`,
        `${subject.slug} lesson at 390px has no horizontal overflow`,
        `overflow=${mobileOverflow.overflow} (${mobileOverflow.scrollWidth}/${mobileOverflow.innerWidth})`,
        !mobileOverflow.overflow,
        `03-${subject.slug}-lesson-mobile390.png`,
      );
      await page.setViewportSize({ width: 1440, height: 900 });
    }

    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.getByLabel('Language').selectOption('sn');
    const storedSn = await page.evaluate(() => localStorage.getItem('edureward.language'));
    await page.reload({ waitUntil: 'networkidle' });
    const shonaHeading = await page.getByRole('heading', { name: 'Machirongwa ekudzidza anotsigirwa' }).count();
    record('ZW-LANG-01', 'Shona selection persists after reload', `stored=${storedSn}, translatedHeading=${shonaHeading}`, storedSn === 'sn' && shonaHeading === 1);

    await page.goto(`${BASE}/campaigns/${subjects[0].id}/lesson`, { waitUntil: 'networkidle' });
    await page.getByText('Dudziro isati yaongororwa', { exact: true }).waitFor({ timeout: 15000 });
    const snMarker = await page.getByText(subjects[0].snMarker, { exact: false }).count();
    const snImages = await imagesReady(page);
    await page.screenshot({ path: path.join(SHOTS, '04-maths-lesson-shona.png'), fullPage: true });
    record('ZW-LANG-02', 'Shona lesson shows draft-translation notice and localized content', `marker=${snMarker}, images=${snImages.loaded}/${snImages.count}`, snMarker > 0 && snImages.loaded === snImages.count, '04-maths-lesson-shona.png');

    await page.locator('select').first().selectOption('nd');
    await page.goto(`${BASE}/campaigns/${subjects[2].id}/lesson`, { waitUntil: 'networkidle' });
    await page.getByText('Ukuhumusha okuseyidrafti', { exact: true }).waitFor({ timeout: 15000 });
    const ndMarker = await page.getByText(subjects[2].ndMarker, { exact: false }).count();
    const storedNd = await page.evaluate(() => localStorage.getItem('edureward.language'));
    await page.screenshot({ path: path.join(SHOTS, '05-geography-lesson-ndebele.png'), fullPage: true });
    record('ZW-LANG-03', 'Ndebele geography lesson shows notice, local context and saved preference', `marker=${ndMarker}, stored=${storedNd}`, ndMarker > 0 && storedNd === 'nd', '05-geography-lesson-ndebele.png');

    await page.locator('select').first().selectOption('en');
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto(`${BASE}/campaigns/${subjects[0].id}/lesson`, { waitUntil: 'networkidle' });
    await page.getByText('Learning objectives', { exact: true }).waitFor({ timeout: 20000 });
    const narrow = await overflow(page);
    await page.screenshot({ path: path.join(SHOTS, '06-maths-lesson-320.png'), fullPage: true });
    record('ZW-320', 'Mathematics lesson at 320px has no horizontal overflow', `overflow=${narrow.overflow} (${narrow.scrollWidth}/${narrow.innerWidth})`, !narrow.overflow, '06-maths-lesson-320.png');

    const learnerConsoleErrors = consoleErrors.filter((entry) => entry.phase === 'learner');
    const learnerPageErrors = pageErrors.filter((entry) => entry.phase === 'learner');
    record('ZW-CONSOLE', 'No browser page or console errors during learner journey', `pageErrors=${learnerPageErrors.length}, consoleErrors=${learnerConsoleErrors.length}`, learnerPageErrors.length === 0 && learnerConsoleErrors.length === 0);

    phase = 'sponsor';
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE}/sponsor`, { waitUntil: 'networkidle' });
    const sponsorForm = await page.getByLabel(/email/i).count();
    record('ZW-SPONSOR', 'Sponsor sign-in surface still renders and guards dashboard data', `emailInputs=${sponsorForm}, authDenials=${badResponses.filter((response) => response.status === 403).length}`, sponsorForm >= 1 && badResponses.every((response) => response.status === 403));
  } finally {
    await browser.close();
  }

  fs.writeFileSync(path.join(OUT_DIR, 'results.json'), JSON.stringify({ results, consoleErrors, pageErrors, badResponses }, null, 2));
  const failed = results.filter((result) => result.status === 'FAIL');
  console.log(`\n${results.length - failed.length}/${results.length} checks passed.`);
  if (failed.length) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
