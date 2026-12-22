import { test, expect } from '@playwright/test';
import { controlProviders } from './providers.js';

test('the 15-second entry continues during a star round and stays off on return', async ({page,context},info) => {
  const phone = info.project.name === 'phone';
  const trace = await controlProviders(context);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.emulateMedia({ reducedMotion:phone ? 'reduce' : 'no-preference' });
  await page.addInitScript(() => {
    // The renderer is covered by the separate journey cases.
    Object.defineProperty(navigator, 'gpu', { value: undefined });
    Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined });
  });
  await page.clock.install();
  await page.goto(phone ? 'http://127.0.0.1:4192/review/' : '/');
  const profile = page.url();
  const count = page.locator('#countdown-value');
  await expect(count).toHaveText('15');
  await expect(count).toBeVisible();
  const name = page.locator('#owner-name');
  await expect(name).toHaveText('Ahmed Abdullah');
  expect((await count.boundingBox()).y).toBeLessThan((await name.boundingBox()).y);
  expect((await name.boundingBox()).y).toBeLessThan((await page.locator('#signature').boundingBox()).y);
  await expect(page.locator('#sky-game[data-ready]')).toHaveCount(1);
  if (phone) await page.touchscreen.tap(11,25);
  else await page.keyboard.press('g');
  await expect(page.locator('#sky-game[data-active]')).toHaveCount(1);
  await page.clock.fastForward(12800);
  await expect(page.locator('.journey-entry')).toHaveAttribute('data-counting','true');
  await expect(count).toHaveText(/^[1-3]$/);
  await expect(page.locator('#sky-game[data-active]')).toHaveCount(1);
  if (!phone) {
    await expect(page.locator('#sky-passage')).toBeVisible({timeout:4500});
    await page.clock.fastForward(2500);
    await expect(page.locator('#sky-passage')).toBeVisible();
  }
  await expect(page).toHaveURL(profile+'journey/#flight',{timeout:9500});
  await expect(page.locator('#hud.in-flight')).toBeVisible();
  await expect(page.locator('#journey-sky')).toHaveValue('night');
  await expect(page.locator('#journey-run')).toBeHidden();
  await expect(page.locator('#journey-approach')).toBeHidden();
  if (phone) {
    const assist=page.locator('#journey-assist');
    await assist.tap();
    await expect(assist).toHaveAttribute('aria-pressed','true');
  } else {
    await page.keyboard.down('Shift');
    await expect(page.locator('#journey-boost')).toHaveAttribute('aria-pressed','true');
    await page.keyboard.up('Shift');
  }
  if (phone) await page.locator('.hud-icon[href="../#profile"]').tap();
  else await page.goBack();
  await expect(page).toHaveURL(profile);
  await expect(page.locator('.journey-link')).toBeVisible();
  await expect(count).toBeHidden();
  await page.clock.fastForward(20000);
  await expect(page).toHaveURL(profile);
  expect(trace.external).toEqual([]);
  expect(errors).toEqual([]);
});
