import { test, expect } from '@playwright/test';
import { controlProviders } from './providers.js';

test('profile stays open without loading Suhail, including during a star round', async ({ page, context }, info) => {
  const phone = info.project.name === 'phone';
  const trace = await controlProviders(context);
  const errors = [], journeyRequests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    const { pathname } = new URL(request.url());
    if (/\/(?:journey(?:\/|$)|assets\/(?:entry\.js|orbit\.js|sky-passage\.js|passage\.css)$)/.test(pathname)) {
      journeyRequests.push(pathname);
    }
  });
  await page.emulateMedia({ reducedMotion: phone ? 'reduce' : 'no-preference' });
  await page.clock.install();
  await page.goto(phone ? 'http://127.0.0.1:4192/review/' : '/');
  const profile = page.url();
  await expect(page.locator('#owner-name')).toHaveText('Ahmed Abdullah');
  await expect(page.locator('#sky-game[data-ready]')).toHaveCount(1);
  await expect(page.locator('.journey-entry, #countdown-value, #countdown-toggle, a[href*="journey"]')).toHaveCount(0);
  await page.clock.fastForward(20000);
  await expect(page).toHaveURL(profile);
  if (phone) await page.touchscreen.tap(11, 25);
  else await page.keyboard.press('g');
  await page.clock.fastForward(20000);
  await expect(page).toHaveURL(profile);
  await expect(page.locator('#sky-game[data-active]')).toHaveCount(1);
  await expect(page.locator('#sky-passage')).toHaveCount(0);
  await expect(page.locator('#contactBtn')).toBeVisible();
  expect(journeyRequests).toEqual([]);
  expect(trace.external).toEqual([]);
  expect(errors).toEqual([]);
});
