import { chromium } from 'playwright';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { controlProviders } from '../tests/browser/providers.js';

// Chromium's tabs API sets native page zoom, including reflow and pixel ratio.
const directory = await mkdtemp(path.join(tmpdir(), 'ahmed-site-zoom-'));
const extension = path.join(directory, 'extension');
let context;
try {
  await mkdir(extension);
  await writeFile(path.join(extension, 'manifest.json'), JSON.stringify({
    manifest_version: 3, name: 'Local preview zoom check', version: '1.0',
    host_permissions: ['http://127.0.0.1/*'], background: { service_worker: 'worker.js' },
  }));
  await writeFile(path.join(extension, 'worker.js'), 'chrome.runtime.onInstalled.addListener(() => {});');
  context = await chromium.launchPersistentContext(path.join(directory, 'profile'), {
    channel: 'chromium', viewport: null, locale: 'ar-SA',
    args: ['--window-size=1440,900', '--disable-extensions-except=' + extension, '--load-extension=' + extension],
  });
  const worker = context.serviceWorkers()[0] || await context.waitForEvent('serviceworker');
  await controlProviders(context);
  const page = await context.newPage();
  const base = process.env.SITE_PREVIEW_URL || 'http://127.0.0.1:4173/';
  await page.goto(base);
  const before = await page.evaluate(() => ({ width: innerWidth, dpr: devicePixelRatio }));
  const factor = await worker.evaluate(async url => {
    const [tab] = await chrome.tabs.query({ url });
    await chrome.tabs.setZoom(tab.id, 2);
    return await chrome.tabs.getZoom(tab.id);
  }, base);
  assert.equal(factor, 2);
  await page.waitForFunction(dpr => devicePixelRatio >= dpr * 1.98, before.dpr);
  const results = [];
  for (const route of ['', '404.html']) {
    await page.goto(base + route);
    const layout = await page.evaluate(() => ({ width: innerWidth, dpr: devicePixelRatio, fits: document.documentElement.scrollWidth <= innerWidth }));
    assert.ok(layout.fits, 'Horizontal overflow at ' + route);
    results.push({ route: '/' + route, ...layout });
  }
  const result = { nativeZoom: factor, before, results };
  await mkdir('artifacts', { recursive: true });
  await writeFile('artifacts/zoom.json', JSON.stringify(result, null, 2));
  console.log(result);
} finally {
  await context?.close();
  if (path.dirname(directory) === path.resolve(tmpdir()) && path.basename(directory).startsWith('ahmed-site-zoom-')) {
    await rm(directory, { force: true, recursive: true, maxRetries: 3 });
  }
}
