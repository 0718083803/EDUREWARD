import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { chromium } from 'playwright-core';

const BASE = process.env.E2E_BASE_URL || 'http://localhost:4400';
const DB_PATH = process.env.E2E_DB_PATH;
const CHROME = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const ARTIFACTS = process.env.E2E_ARTIFACTS || path.join(process.env.TEMP || '.', 'edureward-offline-e2e');
const USER_DATA = process.env.E2E_USER_DATA_DIR || path.join(ARTIFACTS, 'profile');

if (!DB_PATH) {
  console.error('Set E2E_DB_PATH to the SQLite database used by the test server.');
  process.exit(2);
}

fs.mkdirSync(ARTIFACTS, { recursive: true });
fs.rmSync(USER_DATA, { recursive: true, force: true });

const log = (message) => console.log(`[offline] ${message}`);

const IMAGE_CAMPAIGN = 'cmp_offline_test';
const IMAGE_LESSON = 'lsn_offline_test';
const TEXT_LESSON = 'lsn_linear_equations';
const originalContent = [
  { type: 'heading', text: 'A diagonal diagram' },
  {
    type: 'image',
    src: '/lesson-assets/linear-equations-balance.svg',
    alt: 'A balanced scale showing 4x plus 7 equals 31',
    caption: 'Both sides stay equal.',
  },
  { type: 'paragraph', text: 'Original offline explanation.' },
];
const updatedContent = [
  ...originalContent,
  { type: 'paragraph', text: 'Updated offline explanation: the new version is saved.' },
];

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA busy_timeout=5000');

function ensureImageLesson() {
  const campaign = db.prepare('SELECT id FROM campaigns WHERE id = ?').get(IMAGE_CAMPAIGN);
  if (!campaign) {
    db.prepare(
      `INSERT INTO campaigns
        (id, sponsor_id, title, subject, level, curriculum, topic, description, reward_label, reward_mb,
         capacity, budget_mb, pass_threshold, pre_question_count, post_question_count,
         assessment_cooldown_seconds, status, is_demo, created_at)
       VALUES (?, 'spn_zimconnect_demo', 'Offline Diagram Test', 'Mathematics', 'Form 3', 'ZIMSEC',
         'Linear equations', 'Test campaign for offline diagrams', '50 MB', 50, 10, 500, 60, 6, 10, 20,
         'ACTIVE', 0, ?)`,
    ).run(IMAGE_CAMPAIGN, new Date().toISOString());
  }
  const lesson = db.prepare('SELECT id FROM lessons WHERE id = ?').get(IMAGE_LESSON);
  if (!lesson) {
    db.prepare(
      `INSERT INTO lessons (id, campaign_id, title, objectives, content, estimated_minutes, created_at)
       VALUES (?, ?, 'Offline Diagram Lesson', ?, ?, 4, ?)`,
    ).run(
      IMAGE_LESSON,
      IMAGE_CAMPAIGN,
      JSON.stringify(['Read a diagram offline.', 'Resume where you stopped.']),
      JSON.stringify(originalContent),
      new Date().toISOString(),
    );
  } else {
    db.prepare('UPDATE lessons SET content = ? WHERE id = ?').run(JSON.stringify(originalContent), IMAGE_LESSON);
  }
}

function setImageLessonContent(content) {
  db.prepare('UPDATE lessons SET content = ? WHERE id = ?').run(JSON.stringify(content), IMAGE_LESSON);
}

ensureImageLesson();
const initialRewardCount = db.prepare('SELECT COUNT(*) AS count FROM reward_transactions').get().count;

const browserContexts = [];

async function launch(offline = false) {
  const context = await chromium.launchPersistentContext(USER_DATA, {
    executablePath: CHROME,
    headless: true,
    viewport: { width: 390, height: 844 },
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--no-first-run', '--no-default-browser-check'],
  });
  browserContexts.push(context);
  if (offline) await context.setOffline(true);
  const page = context.pages()[0] || (await context.newPage());
  return { context, page };
}

async function open(page, route) {
  await page.goto(`${BASE}${route}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
}

async function waitForPanelState(page, expected, timeout = 45000) {
  await page.waitForFunction(
    (state) => {
      const element = document.querySelector('[data-offline-state]');
      return element?.textContent?.trim() === state;
    },
    expected,
    { timeout },
  );
}

async function readLessonRecord(page, lessonId) {
  return page.evaluate(
    (id) =>
      new Promise((resolve, reject) => {
        const request = indexedDB.open('edureward-offline');
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const database = request.result;
          const transaction = database.transaction('lessons', 'readonly');
          const get = transaction.objectStore('lessons').get(id);
          get.onsuccess = () => resolve(get.result || null);
          get.onerror = () => reject(get.error);
        };
      }),
    lessonId,
  );
}

async function readProgress(page, lessonId) {
  return page.evaluate(
    (id) =>
      new Promise((resolve, reject) => {
        const request = indexedDB.open('edureward-offline');
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const database = request.result;
          const transaction = database.transaction('progress', 'readonly');
          const get = transaction.objectStore('progress').get(id);
          get.onsuccess = () => resolve(get.result || null);
          get.onerror = () => reject(get.error);
        };
      }),
    lessonId,
  );
}

async function countLessonRecords(page) {
  return page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const request = indexedDB.open('edureward-offline');
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const database = request.result;
          const transaction = database.transaction('lessons', 'readonly');
          const count = transaction.objectStore('lessons').count();
          count.onsuccess = () => resolve(count.result);
          count.onerror = () => reject(count.error);
        };
      }),
  );
}

async function cacheEntries(page) {
  return page.evaluate(async () => {
    const cache = await caches.open('edureward-lesson-assets-v1');
    return (await cache.keys()).map((request) => request.url);
  });
}

async function waitForImage(page, selector, timeout = 20000) {
  await page.waitForFunction(
    (imageSelector) => {
      const image = document.querySelector(imageSelector);
      return !!image && image.complete && image.naturalWidth > 0;
    },
    selector,
    { timeout },
  );
}

async function signIn(page) {
  await open(page, '/');
  await page.getByRole('link', { name: /Open campaign/i }).first().click();
  await page.waitForURL(/\/campaigns\//);
  const name = page.locator('#learner-name');
  await name.waitFor({ state: 'visible', timeout: 15000 });
  await name.fill('Offline Test Learner');
  await page.locator('#learner-phone').fill('+263771230001');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('link', { name: /Start the lesson/i }).waitFor({ timeout: 15000 });
}

let context;
let page;

try {
  ({ context, page } = await launch(false));
  await signIn(page);

  log('waiting for the service worker to control the app shell');
  await page.waitForFunction(
    async () => {
      const registration = await navigator.serviceWorker.getRegistration();
      return !!registration?.active && !!navigator.serviceWorker.controller;
    },
    null,
    { timeout: 30000 },
  );

  log('downloading the main text lesson');
  await open(page, `/campaigns/cmp_form3_maths_demo/lesson`);
  await waitForPanelState(page, 'Not downloaded');
  const textPanel = page.getByTestId('offline-download-panel');
  await textPanel.getByText(/Approx\./).waitFor();
  await textPanel.getByRole('button', { name: /Download for offline reading/i }).click();
  await waitForPanelState(page, 'Downloaded');
  const textRecord = await readLessonRecord(page, TEXT_LESSON);
  assert.ok(textRecord, 'text lesson should be stored in IndexedDB');
  assert.equal(textRecord.title, 'Solving Linear Equations');
  assert.match(textRecord.version, /^[a-f0-9]{12}$/);
  assert.ok(textRecord.content.length > 5);
  await page.screenshot({ path: path.join(ARTIFACTS, '01-downloaded-text-mobile.png'), fullPage: true });

  log('downloading the diagram lesson online');
  await open(page, `/campaigns/${IMAGE_CAMPAIGN}/lesson`);
  await waitForPanelState(page, 'Not downloaded');
  await page.getByTestId('offline-download-panel').getByRole('button', { name: /Download for offline reading/i }).click();
  await waitForPanelState(page, 'Downloaded');
  const image = page.locator('img[src*="linear-equations-balance.svg"]');
  await image.waitFor();
  await waitForImage(page, 'img[src*="linear-equations-balance.svg"]');
  let imageRecord = await readLessonRecord(page, IMAGE_LESSON);
  assert.equal(imageRecord.resources.length, 1);
  const oldVersion = imageRecord.version;
  const cached = await cacheEntries(page);
  assert.ok(
    cached.some((url) => url.includes('edureward_version=') && url.includes('linear-equations-balance.svg')),
    'diagram should be cached under a versioned URL',
  );

  log('testing update detection and interrupted update preservation');
  setImageLessonContent(updatedContent);
  await page.reload({ waitUntil: 'networkidle' });
  await waitForPanelState(page, 'Update available');

  const armResult = await fetch(`${BASE}/__test/abort-next-versioned-asset`, { method: 'POST' });
  assert.equal(armResult.ok, true, 'the test server should arm a transport interruption');
  await page.getByTestId('offline-download-panel').getByRole('button', { name: /Update download/i }).click();
  await page.waitForSelector('[data-testid="offline-download-panel"][data-state="downloading"]', { timeout: 10000 });
  await waitForPanelState(page, 'Failed');
  await page.getByText(/Download interrupted/i).waitFor();

  imageRecord = await readLessonRecord(page, IMAGE_LESSON);
  assert.equal(imageRecord.version, oldVersion, 'old downloaded version must remain after a failed update');
  assert.equal(JSON.stringify(imageRecord.content).includes('Updated offline explanation'), false);

  await context.setOffline(true);
  await open(page, `/offline/${IMAGE_LESSON}`);
  await page.getByText('Original offline explanation.').waitFor();
  const oldImage = page.locator('img[src*="linear-equations-balance.svg"]');
  await oldImage.waitFor();
  await waitForImage(page, 'img[src*="linear-equations-balance.svg"]');
  assert.equal(await page.evaluate(() => navigator.onLine), false);

  log('reconnecting and completing the version update');
  await fetch(`${BASE}/__test/allow-versioned-assets`, { method: 'POST' });
  await context.setOffline(false);
  await open(page, `/campaigns/${IMAGE_CAMPAIGN}/lesson`);
  await waitForPanelState(page, 'Update available');
  await page.getByTestId('offline-download-panel').getByRole('button', { name: /Update download/i }).click();
  await waitForPanelState(page, 'Downloaded', 60000);
  imageRecord = await readLessonRecord(page, IMAGE_LESSON);
  assert.notEqual(imageRecord.version, oldVersion);
  assert.equal(JSON.stringify(imageRecord.content).includes('Updated offline explanation'), true);

  log('testing delete and an interrupted fresh download');
  await open(page, '/downloads');
  await page.getByTestId(`download-item-${IMAGE_LESSON}`).waitFor();
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Delete download: Offline Diagram Lesson' }).click();
  await page.waitForFunction(
    async (lessonId) =>
      new Promise((resolve) => {
        const request = indexedDB.open('edureward-offline');
        request.onsuccess = () => {
          const get = request.result.transaction('lessons', 'readonly').objectStore('lessons').get(lessonId);
          get.onsuccess = () => resolve(!get.result);
        };
      }),
    IMAGE_LESSON,
    { timeout: 10000 },
  );
  assert.equal(await page.getByTestId(`download-item-${IMAGE_LESSON}`).count(), 0);
  assert.equal(await page.getByTestId(`download-item-${TEXT_LESSON}`).count(), 1);

  await open(page, `/campaigns/${IMAGE_CAMPAIGN}/lesson`);
  await waitForPanelState(page, 'Not downloaded');
  const freshArmResult = await fetch(`${BASE}/__test/abort-next-versioned-asset`, { method: 'POST' });
  assert.equal(freshArmResult.ok, true, 'the test server should arm a transport interruption');
  await page.getByTestId('offline-download-panel').getByRole('button', { name: /Download for offline reading/i }).click();
  await page.waitForSelector('[data-testid="offline-download-panel"][data-state="downloading"]', { timeout: 10000 });
  await waitForPanelState(page, 'Failed');
  await page.getByText(/Download interrupted/i).waitFor();
  assert.equal(await countLessonRecords(page), 1, 'an interrupted download must not be marked complete');

  log('retrying the failed download online');
  await fetch(`${BASE}/__test/allow-versioned-assets`, { method: 'POST' });
  await page.getByTestId('offline-download-panel').getByRole('button', { name: /Retry download/i }).click();
  await waitForPanelState(page, 'Downloaded');
  assert.equal(await countLessonRecords(page), 2);

  log('going genuinely offline and reading saved lessons');
  await context.setOffline(true);
  assert.equal(
    await page.evaluate(async () => {
      try {
        const response = await fetch('/api/health', { cache: 'no-store' });
        return response.ok;
      } catch {
        return false;
      }
    }),
    false,
    'the API must be unreachable while the browser network is disabled',
  );
  await open(page, '/downloads');
  await page.getByText('You are offline. Your downloaded lessons are still available.').waitFor();
  await page.getByRole('heading', { name: 'My downloaded lessons' }).waitFor();
  await page.getByTestId(`download-item-${TEXT_LESSON}`).waitFor();
  await page.getByTestId(`download-item-${IMAGE_LESSON}`).waitFor();
  await page.getByRole('button', { name: /Keep downloads on this device/i }).waitFor();
  await page.screenshot({ path: path.join(ARTIFACTS, '02-downloads-offline-mobile.png'), fullPage: true });

  await page.getByTestId(`download-item-${TEXT_LESSON}`).getByRole('link', { name: /Read offline/i }).click();
  await page.waitForURL(new RegExp(`/offline/${TEXT_LESSON}`));
  await page.getByRole('heading', { name: 'The golden rule' }).waitFor();
  await page.getByText('Saved offline').waitFor();
  assert.ok((await page.locator('img').count()) === 0, 'text lesson has no external images');
  await page.waitForTimeout(1000);
  await page.evaluate(() => {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo(0, Math.round(scrollable * 0.58));
  });
  await page.waitForTimeout(1500);
  const savedProgress = await readProgress(page, TEXT_LESSON);
  assert.ok(savedProgress && savedProgress.scrollRatio > 0.3, 'reading position should be stored in IndexedDB');
  await page.screenshot({ path: path.join(ARTIFACTS, '03-reader-offline-mobile.png'), fullPage: false });

  log('verifying an un-downloaded lesson fails gracefully offline');
  await open(page, '/offline/lsn_not_downloaded');
  await page.getByText('This lesson is not downloaded on this device').waitFor();

  log('verifying assessments refuse to start offline');
  await open(page, '/campaigns/cmp_form3_maths_demo/post');
  await page.getByText('An internet connection is required for assessments').waitFor();
  assert.equal(await page.getByText(/Question 1/).count(), 0);

  log('verifying the reader does not require a learner login');
  await page.evaluate(() => localStorage.removeItem('edureward.learner'));
  await open(page, '/downloads');
  await page.getByTestId(`download-item-${TEXT_LESSON}`).getByRole('link', { name: /Read offline/i }).click();
  await page.getByRole('heading', { name: 'The golden rule' }).waitFor();
  await page.getByText('Saved offline').waitFor();

  log('closing and reopening the browser while offline');
  await page.waitForTimeout(1000);
  await page.evaluate(() => {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo(0, Math.round(scrollable * 0.58));
  });
  await page.waitForTimeout(1500);
  await context.close();
  ({ context, page } = await launch(true));

  await open(page, '/downloads');
  await page.getByRole('heading', { name: 'My downloaded lessons' }).waitFor();
  await page.getByTestId(`download-item-${TEXT_LESSON}`).waitFor();
  await page.getByTestId(`download-item-${IMAGE_LESSON}`).waitFor();
  await page.getByTestId(`download-item-${TEXT_LESSON}`).getByRole('link', { name: /Read offline/i }).click();
  await page.getByRole('heading', { name: 'The golden rule' }).waitFor();
  await page.getByText(/Resumed at/).waitFor();
  const restoredScroll = await page.evaluate(() => window.scrollY);
  assert.ok(restoredScroll > 100, `reading position should be restored after browser restart (got ${restoredScroll})`);
  assert.equal(await page.evaluate(() => !!localStorage.getItem('edureward.learner')), false);

  log('verifying diagram remains available offline after browser restart');
  await open(page, `/offline/${IMAGE_LESSON}`);
  await page.getByText('Updated offline explanation').waitFor();
  const offlineImage = page.locator('img[src*="linear-equations-balance.svg"]');
  await offlineImage.waitFor();
  assert.equal(await offlineImage.evaluate((element) => element.complete && element.naturalWidth > 0), true);
  await page.screenshot({ path: path.join(ARTIFACTS, '04-image-offline-mobile.png'), fullPage: true });

  log('deleting a download offline and releasing cached assets');
  await open(page, '/downloads');
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Delete download: Offline Diagram Lesson' }).click();
  await page.waitForFunction(
    async (lessonId) =>
      new Promise((resolve) => {
        const request = indexedDB.open('edureward-offline');
        request.onsuccess = () => {
          const get = request.result.transaction('lessons', 'readonly').objectStore('lessons').get(lessonId);
          get.onsuccess = () => resolve(!get.result);
        };
      }),
    IMAGE_LESSON,
    { timeout: 10000 },
  );
  assert.equal(await page.getByTestId(`download-item-${IMAGE_LESSON}`).count(), 0);
  assert.equal(await countLessonRecords(page), 1);
  const remainingCache = await cacheEntries(page);
  assert.equal(
    remainingCache.some((url) => url.includes('linear-equations-balance.svg')),
    false,
    'deleted lesson assets should be removed from Cache Storage',
  );

  log('reconnecting and confirming the app recovers');
  await context.setOffline(false);
  await page.waitForFunction(
    () => !document.body.textContent?.includes('You are offline. Your downloaded lessons are still available.'),
    null,
    { timeout: 20000 },
  );
  await open(page, '/');
  await page.getByText('Sponsored learning programmes').waitFor();

  assert.equal(
    db.prepare('SELECT COUNT(*) AS count FROM reward_transactions').get().count,
    initialRewardCount,
    'offline reading must not create reward transactions',
  );

  log('all offline scenarios passed');
} catch (error) {
  if (page) {
    await page
      .screenshot({ path: path.join(ARTIFACTS, 'offline-failure.png'), fullPage: true })
      .catch(() => {});
    console.error('[offline] page URL:', page.url());
    console.error('[offline] body text:', (await page.locator('body').innerText().catch(() => '')).slice(0, 2000));
  }
  throw error;
} finally {
  for (const openContext of browserContexts) {
    await openContext.close().catch(() => {});
  }
  db.close();
}
