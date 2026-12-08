import path from 'node:path';
import { chromium } from 'playwright-core';

const BASE = process.env.E2E_BASE_URL || 'http://localhost:4700';
const OUT = process.env.E2E_ARTIFACTS || path.join(process.env.TEMP || '.', 'caimex');
const CHROME = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox'] });
try {
  const desktop = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await desktop.newPage();
  await page.goto(`${BASE}/sponsor`, { waitUntil: 'networkidle' });
  await page.getByText('Failure injection & reconciliation').waitFor({ timeout: 15000 });
  await page.screenshot({ path: path.join(OUT, 'edureward-sponsor-desktop.png'), fullPage: true });
  await page.getByRole('button', { name: /Run reconciliation demonstration/i }).click();
  await page.getByText('Delivery confirmed from the provider record').waitFor({ timeout: 20000 });
  await page.screenshot({ path: path.join(OUT, 'edureward-reconciliation-desktop.png'), fullPage: true });

  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const home = await mobile.newPage();
  await home.goto(BASE, { waitUntil: 'networkidle' });
  await home.getByText('Sponsored learning programmes').waitFor({ timeout: 15000 });
  await home.screenshot({ path: path.join(OUT, 'edureward-home-mobile.png'), fullPage: true });
  console.log('Captured clean sponsor, reconciliation and home screenshots.');
} finally {
  await browser.close();
}
