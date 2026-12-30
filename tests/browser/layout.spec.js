import { test, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { controlProviders } from './providers.js';
import { publicFiles } from '../../scripts/public-files.js';

async function expectCenteredCard(page) {
  const card = page.locator('#card');
  await expect(card).toHaveCount(1);
  const elements = ['#owner-name', '.status-badge', 'h1', '#local-conditions', '#contactBtn', '#copyBtn', '#sky-help'];
  for (const selector of elements) await expect(card.locator(selector)).toBeVisible();

  const geometry = await card.evaluate((node, selectors) => {
    const rect = node.getBoundingClientRect();
    const rows = selectors.map(selector => node.querySelector(selector).getBoundingClientRect())
      .sort((a, b) => a.top - b.top);
    let previousBottom = rows[0].bottom;
    let largestGap = 0;
    for (const row of rows.slice(1)) {
      largestGap = Math.max(largestGap, row.top - previousBottom);
      previousBottom = Math.max(previousBottom, row.bottom);
    }
    return {
      coversCenter: rect.left <= innerWidth / 2 && rect.right >= innerWidth / 2 &&
        rect.top <= innerHeight / 2 && rect.bottom >= innerHeight / 2,
      offsetX: Math.abs((rect.left + rect.right - innerWidth) / 2),
      offsetY: Math.abs((rect.top + rect.bottom - innerHeight) / 2),
      fitsVertically: rect.height <= innerHeight,
      largestGap,
    };
  }, elements);
  expect(geometry.coversCenter).toBe(true);
  expect(geometry.offsetX).toBeLessThanOrEqual(10);
  if (geometry.fitsVertically) expect(geometry.offsetY).toBeLessThanOrEqual(10);
  // Allow controls to wrap on small screens while rejecting an empty section between rows.
  expect(geometry.largestGap).toBeLessThanOrEqual(64);
}

test('static package, missing page and deep 404 recovery at root and subpath', async ({ request }) => {
  for (const prefix of ['http://127.0.0.1:4191', 'http://127.0.0.1:4192/review']) {
    for (const file of publicFiles) expect((await request.get(prefix + '/' + file)).status(), file).toBe(200);
    expect((await (await request.get(prefix + '/CNAME')).text()).trim()).toBe('ahmedabdullah.sa');
    const missing = ['SITE_PLAN.md', 'AGENTS.md', '.codex/config.toml', 'package.json', 'missing/deep/page',
      'journey', 'journey/', 'journey/index.html', 'journey/game.js', 'journey/materials/erosion.webp',
      'assets/entry.js', 'assets/sky-passage.js', 'assets/passage.css', 'assets/orbit.js',
      'quotes', 'quotes/', 'quotes/index.html', 'quotes/?q=emerson-trust-thyself', 'data/quotes.json', 'assets/quotes.js'];
    for (const file of missing) {
      const response = await request.get(prefix + '/' + file, { maxRedirects: 0 });
      expect(response.status()).toBe(404);
      const html = await response.text();
      expect(html).toContain('<h1>Page not found</h1>');
      const links = [...html.matchAll(/href="([^"]+)"/g)].map(match => new URL(match[1], response.url()).href);
      expect(links).toEqual([prefix + '/']);
      expect(html).not.toMatch(/\b(?:quotes?|quotations?)\b/i);
    }
  }
});

test('portrait, landscape, tablet and narrow phone reflow; keyboard entry and screenshots', async ({ page, context }, info) => {
  await controlProviders(context);
  await mkdir('artifacts/preview', { recursive: true });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByRole('application', { name: 'Star game' })).toBeVisible();
  await expect(page.locator('#local-weather')).toContainText('Partly cloudy');
  await expectCenteredCard(page);
  // Capture before focus/scroll so these are first-screen views.
  await page.screenshot({ path: `artifacts/preview/home-${info.project.name}.png`, fullPage: true });
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  for (const selector of ['#weather-credit', '#contactBtn', '#copyBtn', '#sky-help']) {
    await page.keyboard.press('Tab');
    await expect(page.locator(selector)).toBeFocused();
  }
  await expect(page.locator('#sky-help')).toHaveCSS('outline-style', 'solid');
  await expect(page.locator('#sky-keys')).toBeVisible();
  await expect(page.locator('#sky-game[data-active]')).toHaveCount(0);
  for (const [width, height] of [[320, 700], [844, 390], [768, 1024]]) {
    await page.setViewportSize({ width, height });
    for (const route of ['/', '/404.html']) {
      await page.goto(route);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      if (route === '/') await expectCenteredCard(page);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${route} at ${width}`).toBe(true);
    }
  }
});
