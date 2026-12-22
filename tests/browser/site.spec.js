import { test, expect } from '@playwright/test';
import { city, controlProviders, weather } from './providers.js';

const address = 'Finance@AhmedAbdullah.sa';
const signature = 'You do not believe what you see you see what you believe.';
const previousIdentity = /ahmed\s*abdullah|\borion\b/i;

async function expectIdentityScope(page, profile = false) {
  const owner = page.locator('#owner-name');
  if (profile) {
    await expect(owner).toHaveText('Ahmed Abdullah');
    await expect(owner).toBeVisible();
    expect((await page.locator('body').innerText()).replace('Ahmed Abdullah', '')).not.toMatch(previousIdentity);
  } else {
    await expect(owner).toHaveCount(0);
    await expect(page.locator('body')).not.toContainText(previousIdentity, { useInnerText: true });
  }
  await expect(page).not.toHaveTitle(previousIdentity);
  // The canonical URL, share-image URL and mailto destination still use the domain.
  const labels = await page.locator('[aria-label], [alt], [title]').evaluateAll(nodes =>
    nodes.flatMap(el => ['aria-label', 'alt', 'title'].map(key => el.getAttribute(key) || '')).join(' ')
  );
  expect(labels).not.toMatch(previousIdentity);
  const descriptions = await page.locator(
    'meta[name="description"], meta[property="og:title"], meta[property="og:description"], ' +
    'meta[property="og:site_name"], meta[property="og:image:alt"], meta[name="twitter:title"], ' +
    'meta[name="twitter:description"], meta[name="twitter:image:alt"]'
  ).evaluateAll(tags => tags.map(tag => tag.content).join(' '));
  expect(descriptions).not.toMatch(previousIdentity);
}

async function instrument(page, clipboardFails = false) {
  await page.addInitScript(denied => {
    window.locationCalls = 0;
    for (const name of ['watchPosition', 'getCurrentPosition']) {
      Object.defineProperty(navigator.geolocation, name, { value: () => { window.locationCalls++; } });
    }
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async value => {
      if (denied) throw new Error('Clipboard unavailable');
      window.lastCopy = value;
    } } });
  }, clipboardFails);
}

test('English profile, independent contact and copy, automatic city, matching time and weather', async ({ page, context }) => {
  const trace = await controlProviders(context);
  await instrument(page);
  await page.goto('/');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(signature);
  await expectIdentityScope(page, true);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', 'en_US');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', 'https://ahmedabdullah.sa/assets/constellation-card.png?v=2');
  await expect(page.locator('#sky-game[data-ready]')).toHaveCount(1);
  await expect(page.getByRole('application', { name: 'Star game' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toHaveCount(0);
  await expect(page.locator('#sky-game[data-active]')).toHaveCount(0);
  const contact = page.getByRole('link', { name: 'Contact', exact: true });
  await expect(contact).toHaveAttribute('href', 'mailto:' + address);
  await contact.evaluate(link => link.addEventListener('click', e => e.preventDefault(), { once: true }));
  await contact.click();
  await page.getByRole('button', { name: 'Copy email' }).click();
  await expect(page.locator('#copyStatus')).toHaveText('Email copied.');
  expect(await page.evaluate(() => window.lastCopy)).toBe(address);
  await expect(page.locator('#local-place')).toHaveText('Near London, United Kingdom');
  await expect(page.locator('#local-weather')).toHaveText('0°C · Partly cloudy');
  await expect(page.locator('#weather-credit > #weather-icon')).toBeVisible();
  await expect(page.locator('#weather-icon path')).toHaveAttribute('d', /\S/);
  await expect(page.locator('#weather-icon')).toHaveAttribute('aria-hidden', 'true');
  await expect(page.locator('#weather-credit')).toHaveAccessibleName('0°C · Partly cloudy');
  await expect(page.locator('#local-conditions')).not.toContainText(/open.meteo/i, { useInnerText: true });
  await expect(page.locator('#weather-credit')).toHaveAttribute('href', /open-meteo\.com/);
  // Use the clock's own observation instant to avoid a minute-boundary race.
  const clock = await page.locator('#local-time').evaluate(el => ({
    shown: el.textContent, expected: new Intl.DateTimeFormat('en-US-u-nu-latn', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Europe/London' }).format(new Date(el.dateTime))
  }));
  expect(clock.shown).toBe(clock.expected);
  expect(trace.geo).toBe(1);
  expect(trace.weather).toHaveLength(1);
  const params = trace.weather[0].searchParams;
  expect([params.get('latitude'), params.get('longitude'), params.get('timeformat')]).toEqual(['51.51', '-0.13', 'unixtime']);
  expect(trace.external).toEqual([]);
  expect(await page.evaluate(() => window.locationCalls)).toBe(0);
  await expect(page.getByRole('combobox')).toHaveCount(0);
  await expect(page.locator('#sky-game[data-active]')).toHaveCount(0);
  await expect(page.locator('a[href*="quotes"]')).toHaveCount(0);
  await expect(page.locator('body')).not.toContainText(/\b(?:quotes?|quotations?)\b/i);
  const metadata = await page.locator('meta[content]').evaluateAll(tags => tags.map(tag => tag.content).join(' '));
  expect(metadata).not.toMatch(/\b(?:quotes?|quotations?)\b/i);
});

test('offline location and clipboard failure leave the contact address and clock usable', async ({ page, context }) => {
  await controlProviders(context, { geoFailure: true });
  await instrument(page, true);
  await page.goto('/');
  await expect(page.locator('#local-place')).toHaveText('Local time');
  await expect(page.locator('#local-time')).toHaveText(/\d+:\d{2}/);
  await expect(page.locator('#local-weather')).toBeHidden();
  await expect(page.locator('#weather-icon')).toBeHidden();
  await page.getByRole('button', { name: 'Copy email' }).click();
  await expect(page.locator('#copyStatus')).toContainText(address);
  await expect(page.getByRole('application', { name: 'Star game' })).toBeVisible();
  await expect(page.locator('#sky-game[data-active]')).toHaveCount(0);
});

test('the card stays selectable and contact actions work during a round', async ({ page, context }) => {
  await controlProviders(context);
  await instrument(page);
  await page.goto('/');
  const help = page.getByRole('application', { name: 'Star game' });
  await expect(help).toBeVisible();
  await page.locator('#signature span').first().dblclick();
  expect(await page.evaluate(() => getSelection().toString().trim().length)).toBeGreaterThan(0);
  await expect(page.locator('#sky-game[data-active]')).toHaveCount(0);

  await help.focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#sky-game[data-active]')).toHaveCount(1);
  const contact = page.getByRole('link', { name: 'Contact', exact: true });
  await contact.evaluate(link => link.addEventListener('click', e => e.preventDefault(), { once: true }));
  await contact.click();
  await page.getByRole('button', { name: 'Copy email' }).click();
  await expect(page.locator('#copyStatus')).toHaveText('Email copied.');
  expect(await page.evaluate(() => window.lastCopy)).toBe(address);
  await expect(page.locator('#sky-game[data-active]')).toHaveCount(1);
});

test('broad area suppresses city and weather, old persistent cache is ignored', async ({ page, context }) => {
  const trace = await controlProviders(context, { location: { ...city, accuracy: 250 } });
  await page.addInitScript(() => localStorage.setItem('geoWxCache_v2', JSON.stringify({ t: Date.now(), place: 'Wrong city', temp: 40 })));
  await page.goto('/');
  await expect(page.locator('#local-place')).toContainText('United Kingdom');
  await expect(page.locator('#local-place')).not.toContainText('London');
  await expect(page.locator('#local-weather')).toBeHidden();
  expect(trace.weather).toHaveLength(0);
});

test('weather rate limit preserves the estimated city and its clock', async ({ page, context }) => {
  const trace = await controlProviders(context, { weatherFailure: true });
  await page.goto('/');
  await expect.poll(() => trace.weather.length).toBe(1);
  await expect(page.locator('#local-place')).toContainText('London');
  await expect(page.locator('#local-weather')).toBeHidden();
  await expect(page.locator('#weather-credit')).toBeHidden();
  await expect(page.locator('#local-time')).toHaveText(/\d+:\d{2}/);
});

test('a distant forecast grid in the same time zone cannot supply the displayed weather', async ({ page, context }) => {
  const trace = await controlProviders(context, { weather: { ...weather(), latitude: 55.95, longitude: -3.19 } });
  await page.goto('/');
  await expect.poll(() => trace.weather.length).toBe(1);
  await page.waitForLoadState('networkidle');
  await expect(page.locator('#local-place')).toHaveText('Near London, United Kingdom');
  await expect(page.locator('#local-weather')).toBeHidden();
  await expect(page.locator('#weather-credit')).toBeHidden();
});

test('an old shared link recovers to the profile at root and under a subpath', async ({ page, context }) => {
  await controlProviders(context);
  for (const base of ['http://127.0.0.1:4191/', 'http://127.0.0.1:4192/review/']) {
    const response = await page.goto(base + 'quotes/?q=emerson-trust-thyself');
    expect(response.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
    await expectIdentityScope(page);
    await page.getByRole('main').getByRole('link').click();
    await expect(page).toHaveURL(base);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(signature);
    await expect(page.locator('#local-weather')).toBeVisible();
    await expect(page.locator('#card #sky-help')).toBeVisible();
  }
});

test('the personal profile and contact link render with JavaScript disabled', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, locale: 'ar-SA' });
  try {
    await controlProviders(context);
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4191/');
    const badge = page.locator('#card > .status-badge');
    await expect(badge).toHaveText('Status Updating');
    await expect(badge).toBeVisible();
    await expect(page.locator('.status-badge + #signature')).toHaveCount(1);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(badge.locator('.status-dot')).toHaveCSS('animation-name', 'none');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(signature);
    await expect(page.getByRole('link', { name: 'Contact', exact: true })).toHaveAttribute('href', 'mailto:' + address);
    await expect(page.locator('#game-panel')).toBeHidden();
    await expect(page.locator('noscript .game-fallback')).toBeVisible();
    await expect(page.locator('body')).toContainText('Enable JavaScript to play the star game.', { useInnerText: true });
    await expectIdentityScope(page, true);
  } finally { await context.close(); }
});
