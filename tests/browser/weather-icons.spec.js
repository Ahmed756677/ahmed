import { test, expect } from '@playwright/test';
import { controlProviders, weather } from './providers.js';

test('the linked weather icon follows daylight and disappears with an expired reading', async ({ page, context }) => {
  const start = Date.UTC(2026, 11, 10, 7);
  const sample = weather(start);
  sample.current.weather_code = 0;
  const responses = { weather: sample };
  const trace = await controlProviders(context, responses);
  await page.clock.install({ time: start });
  await page.goto('/');
  // This test intentionally remains on the profile for more than an hour.
  await page.getByRole('button', { name: 'Pause countdown' }).click();
  const credit = page.locator('#weather-credit');
  const icon = credit.locator('#weather-icon');
  const line = icon.locator('path');
  await expect(icon).toBeVisible();
  await expect(icon).toHaveAttribute('aria-hidden', 'true');
  await expect(credit).toHaveAccessibleName('0°C · Clear sky');
  const dayPath = await line.getAttribute('d');
  expect(dayPath).toMatch(/^M/);
  const original = await line.elementHandle();
  await page.clock.fastForward(15_000);
  expect(await line.evaluate((path, before) => path === before, original)).toBe(true);
  await original.dispose();

  sample.current.is_day = 0;
  sample.current.time = start / 1000 + 15 * 60;
  await page.clock.fastForward(15 * 60_000);
  await expect.poll(() => line.getAttribute('d')).not.toBe(dayPath);
  const nightPath = await line.getAttribute('d');
  expect(nightPath).toMatch(/^M/);
  await expect(credit).toHaveAccessibleName('0°C · Clear sky');

  responses.weatherFailure = true;
  await page.clock.fastForward(16 * 60_000);
  await expect(credit).toHaveAccessibleName(/Clear sky · As of/);
  await expect(line).toHaveAttribute('d', nightPath);
  await page.clock.fastForward(61 * 60_000);
  await expect(credit).toBeHidden();
  await expect(icon).toHaveAttribute('hidden', '');
  await expect(line).toHaveCount(0);
  expect(trace.external).toEqual([]);
});
