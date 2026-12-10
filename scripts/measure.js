import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { controlProviders } from '../tests/browser/providers.js';

const browser = await chromium.launch({ channel: process.env.SITE_CHROME_CHANNEL || undefined });
const runs = [];
try {
  for (let run = 0; run < 3; run++) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await controlProviders(context);
    const page = await context.newPage();
    const devtools = await context.newCDPSession(page);
    await devtools.send('Network.enable');
    await devtools.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1600000 / 8, uploadThroughput: 750000 / 8 });
    await devtools.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.addInitScript(() => {
      window.lab = { lcpMs: null, cls: 0 };
      let windowStart = 0, previous = 0, value = 0;
      new PerformanceObserver(list => {
        for (const entry of list.getEntries()) window.lab.lcpMs = Math.round(entry.startTime);
      }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver(list => {
        for (const shift of list.getEntries()) {
          if (shift.hadRecentInput) continue;
          if (shift.startTime - previous >= 1000 || shift.startTime - windowStart >= 5000) {
            windowStart = shift.startTime;
            value = 0;
          }
          previous = shift.startTime;
          value += shift.value;
          window.lab.cls = Math.max(value, window.lab.cls);
        }
      }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto(process.env.SITE_PREVIEW_URL || 'http://127.0.0.1:4173/');
    await page.waitForFunction(() => window.lab.lcpMs !== null);
    await page.waitForTimeout(3500);
    runs.push(await page.evaluate(() => window.lab));
    await context.close();
  }
} finally { await browser.close(); }
const median = key => runs.map(run => run[key]).sort((a,b) => a-b)[1];
const result = { route: '/', viewport: '390 × 844, DPR 2', network: '1.6 Mbps down, 750 Kbps up, 150 ms latency', cpu: '4x slowdown', providers: 'controlled', runs, median: { lcpMs: median('lcpMs'), cls: median('cls') } };
await mkdir('artifacts', { recursive: true });
await writeFile('artifacts/mobile-performance.json', JSON.stringify(result, null, 2));
console.log(result);
