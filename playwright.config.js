import { defineConfig } from '@playwright/test';

// Only an explicit local run serves the archived game from source.
const journey = process.env.SUHAIL_PREVIEW === '1';
const preview = journey ? 'node scripts/serve.js --source --with-journey' : 'node scripts/serve.js';
const journeySpecs = /journey(?:-ui)?\.spec\.js$/;

export default defineConfig({
  testDir: './tests/browser',
  ...(journey ? { testMatch: journeySpecs } : { testIgnore: journeySpecs }),
  workers: 2,
  timeout: 35000,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:4191',
    locale: 'ar-SA',
    timezoneId: 'America/Los_Angeles',
    serviceWorkers: 'block',
    channel: process.env.SITE_CHROME_CHANNEL || undefined,
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'phone', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } },
  ],
  webServer: [
    { command: preview + ' --port=4191', url: 'http://127.0.0.1:4191', reuseExistingServer: false },
    { command: preview + ' --port=4192 --mount=/review', url: 'http://127.0.0.1:4192/review/', reuseExistingServer: false },
  ],
});
