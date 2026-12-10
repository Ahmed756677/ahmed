// Opt-in smoke check for public central London. All IP-location requests are intercepted.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { city } from '../tests/browser/providers.js';

const browser = await chromium.launch({ channel: process.env.SITE_CHROME_CHANNEL || undefined });
try {
  const context = await browser.newContext({ locale: 'ar-SA', serviceWorkers: 'block' });
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.hostname === '127.0.0.1') return route.continue();
    if (url.hostname === 'get.geojs.io') return route.fulfill({ json: city });
    if (url.origin === 'https://api.open-meteo.com' && url.pathname === '/v1/forecast'
        && url.searchParams.get('latitude') === '51.51' && url.searchParams.get('longitude') === '-0.13') return route.continue();
    return route.abort();
  });
  const page = await context.newPage();
  const reading = page.waitForResponse(response => new URL(response.url()).hostname === 'api.open-meteo.com');
  await page.goto(process.env.SITE_PREVIEW_URL || 'http://127.0.0.1:4173/');
  const response = await reading;
  assert.equal(response.status(), 200);
  const { current, current_units: units, timezone, latitude, longitude } = await response.json();
  await page.waitForFunction(() => !document.querySelector('#local-weather').hidden, undefined, { timeout: 10000 });
  const text = await page.locator('#local-weather').innerText();
  assert.equal(units.temperature_2m, '°C');
  assert.equal(timezone, 'Europe/London');
  assert.ok(text.startsWith(new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(current.temperature_2m) + '°C'));
  const result = { testLocation: 'Public central London, 51.51 / -0.13', observedAt: new Date().toISOString(), modelTime: new Date(current.time * 1000).toISOString(),
    timezone, modelGrid: [latitude, longitude], status: response.status(), modelCelsius: current.temperature_2m,
    wmo: current.weather_code, displayed: text, locationSource: 'fixed fixture', physicalNetworks: 0 };
  await mkdir('artifacts', { recursive: true });
  await writeFile('artifacts/public-weather.json', JSON.stringify(result, null, 2));
  console.log(result);
} finally {
  await browser.close();
}
