import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const BASE = process.env.AUDIT_BASE || 'http://127.0.0.1:4500';
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const OUT_DIR = path.dirname(fileURLToPath(import.meta.url));
const SHOTS = path.join(OUT_DIR, 'screenshots');

const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox'] });
const context = await browser.newContext({ viewport: { width: 320, height: 568 } });
const page = await context.newPage();
const out = {};

try {
  await page.goto(`${BASE}/admin`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByRole('heading', { name: 'Sponsor applications' }).waitFor({ timeout: 20000 });
  await page.waitForTimeout(800);
  out.overflow = await page.evaluate(() => {
    const width = window.innerWidth;
    return [...document.querySelectorAll('body *')]
      .map((element) => {
        const rect = element.getBoundingClientRect();
        return {
          tag: element.tagName.toLowerCase(),
          text: (element.textContent || '').trim().slice(0, 50),
          left: Math.round(rect.left),
          right: Math.round(rect.right),
          width: Math.round(rect.width),
          overflowX: getComputedStyle(element).overflowX,
          wordBreak: getComputedStyle(element).wordBreak,
          overflowWrap: getComputedStyle(element).overflowWrap,
        };
      })
      .filter((item) => item.right > width + 1)
      .slice(0, 8);
  });
  await page.screenshot({ path: path.join(SHOTS, '20-admin-320-overflow.png'), fullPage: true });

  await page.goto(`${BASE}/sponsor`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByText('Outcomes funded, not downloads.').waitFor({ timeout: 20000 });
  await page.waitForTimeout(9000);
  out.providerLogRows = await page.locator('table tbody tr').count();
  out.providerLogText = await page.locator('body').innerText().then((text) => {
    const index = text.indexOf('Simulated provider log');
    return text.slice(index, index + 700);
  });
  out.campaignSelect = await page.evaluate(() => {
    const select = [...document.querySelectorAll('select')].find((element) => /Learning Programme/.test(element.textContent));
    if (!select) return null;
    const label = select.id ? document.querySelector(`label[for="${select.id}"]`) : null;
    return {
      id: select.id,
      ariaLabel: select.getAttribute('aria-label'),
      ariaLabelledBy: select.getAttribute('aria-labelledby'),
      labelText: label?.textContent || null,
      options: [...select.options].map((option) => option.text),
      html: select.outerHTML.slice(0, 300),
    };
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.screenshot({ path: path.join(SHOTS, '21-sponsor-provider-log.png'), fullPage: false });

  const summary = await page.evaluate(async () => {
    const response = await fetch('/api/community/summary');
    return response.json();
  });
  out.communitySummary = {
    confirmedUsd: summary.summary?.confirmedUsd,
    pendingUsd: summary.summary?.pendingUsd,
    availableUsd: summary.summary?.availableUsd,
    allocatedUsd: summary.summary?.allocatedUsd,
  };
  await page.goto(`${BASE}/community-fund`, { waitUntil: 'networkidle' });
  const cards = await page.evaluate(() =>
    [...document.querySelectorAll('main p, main div')].map((element) => (element.textContent || '').trim()).filter((text) => text.length < 30 && /^\d+$/.test(text)),
  );
  out.communityBareNumbers = [...new Set(cards)].slice(0, 10);
} finally {
  await browser.close();
  fs.writeFileSync(path.join(OUT_DIR, 'browser-followup-results.json'), JSON.stringify(out, null, 2));
  console.log(JSON.stringify(out, null, 2));
}
