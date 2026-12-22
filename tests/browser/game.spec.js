import { test, expect } from '@playwright/test';
import { controlProviders } from './providers.js';

test.beforeEach(async ({ context }) => {
  await controlProviders(context);
});

async function openSky(page) {
  await page.goto('/');
  await expect(page.locator('#sky-game[data-ready]')).toHaveCount(1);
  // Long rounds opt out explicitly. Merely playing leaves the 15s clock running.
  await page.getByRole('button', { name: 'Pause countdown' }).click();
}

async function useSky(page, touch, x, y, click = false) {
  if (touch) await page.touchscreen.tap(x, y);
  else if (click) await page.mouse.click(x, y);
  else await page.mouse.move(x, y);
}

// Capture actual rendered collectibles in CSS pixel coordinates. The card can
// cover the middle of the canvas, so a pointer must be able to hit the target.
async function trackStars(page) {
  await page.addInitScript(() => {
    Math.random = () => .17;
    window.drawnStars = [];
    const clear = CanvasRenderingContext2D.prototype.clearRect;
    const arc = CanvasRenderingContext2D.prototype.arc;
    CanvasRenderingContext2D.prototype.clearRect = function (...args) {
      window.drawnStars = [];
      return clear.apply(this, args);
    };
    CanvasRenderingContext2D.prototype.arc = function (x, y, ...rest) {
      if (this.fillStyle === '#bfdbfe') window.drawnStars.push({ x, y });
      return arc.call(this, x, y, ...rest);
    };
  });
}

async function collectStar(page, touch) {
  await page.clock.runFor(50);
  const target = await page.evaluate(() => {
    const canvas = document.querySelector('#sky-game canvas');
    return window.drawnStars.find(({ x, y }) => document.elementFromPoint(x, y) === canvas);
  });
  expect(target, 'a visible collectible is reachable in the exposed sky').toBeTruthy();
  await useSky(page, touch, target.x, target.y, true);
  await page.clock.runFor(2200);
  await expect(page.locator('#game-score')).not.toHaveText('0');
}

test('idle reading, selecting the opening, copy, contact and scrolling leave the sky ready', async ({ page, context }, info) => {
  await page.clock.install();
  await openSky(page);
  const active = page.locator('#sky-game[data-active]');
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toHaveCount(0);
  await page.clock.fastForward(75_000);
  await expect(page.getByRole('button', { name: 'Resume countdown' })).toBeVisible();
  await expect(active).toHaveCount(0);
  const help = page.getByRole('application', { name: 'Star game' });
  await help.focus();
  await expect(active).toHaveCount(0);
  const contact = page.getByRole('link', { name: 'Contact', exact: true });
  await contact.evaluate(link => link.addEventListener('click', event => {
    event.preventDefault();
    window.contacted = true;
  }, { once: true }));
  await contact.click();
  expect(await page.evaluate(() => window.contacted)).toBe(true);
  await page.getByRole('button', { name: 'Copy email' }).click();
  await expect(page.locator('#copyStatus')).toContainText(/Email copied|Copy this address/i);
  await page.keyboard.press('ArrowLeft');
  await expect(active).toHaveCount(0);

  if (info.project.name === 'phone') {
    // Exercise default scrolling when a visitor needs more than one viewport.
    await page.addStyleTag({ content: 'body { min-height: 180vh; }' });
    const cdp = await context.newCDPSession(page);
    try {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 12, y: 200 }] });
      for (const y of [170, 135, 100, 65]) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 12, y }] });
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
    } finally { await cdp.detach(); }
  } else {
    const start = await page.locator('#signature span').first().evaluate(span => {
      const range = document.createRange();
      range.selectNodeContents(span);
      const text = range.getBoundingClientRect();
      return { x: text.left + text.width / 2, y: text.top + text.height / 2 };
    });
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(12, 24, { steps: 8 });
    await page.mouse.up();
    expect(await page.evaluate(() => String(getSelection()).trim().length)).toBeGreaterThan(0);
  }
  await expect(active).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('starBest60'))).toBeNull();
});

test('canvas draws the ambient sky and moving bodies on consecutive simulated 120 Hz frames', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => {
    let id = 0;
    const pending = new Map();
    window.requestAnimationFrame = callback => { pending.set(++id, callback); return id; };
    window.cancelAnimationFrame = key => pending.delete(key);
    window.drawTestFrame = timestamp => {
      const callbacks = Array.from(pending.values());
      pending.clear();
      callbacks.forEach(callback => callback(timestamp));
    };
    Math.random = () => .15;
  });
  await page.goto('/');
  await page.waitForFunction(() => document.querySelector('#sky-game[data-ready]'), null, { polling: 10 });
  const draws = await page.evaluate(() => {
    const ctx = document.querySelector('#sky-game canvas').getContext('2d');
    const clear = ctx.clearRect.bind(ctx), arc = ctx.arc.bind(ctx);
    let clears = 0, playerX, starX, now = performance.now();
    ctx.clearRect = (...args) => { clears++; clear(...args); };
    ctx.arc = (x, ...args) => {
      if (ctx.fillStyle === '#3b82f6') playerX = x;
      if (ctx.fillStyle === '#bfdbfe') starX = x;
      arc(x, ...args);
    };
    function frame() { now += 1000 / 120; window.drawTestFrame(now); }
    for (let i = 0; i < 8; i++) frame();
    const ambientFrames = clears;
    const help = document.querySelector('#sky-help');
    help.focus();
    help.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    frame();
    const player = [], collectible = [];
    for (let i = 0; i < 12; i++) {
      frame();
      player.push(playerX);
      collectible.push(starX);
    }
    return { ambientFrames, player, collectible };
  });
  expect(draws.ambientFrames).toBe(8);
  for (let i = 1; i < draws.player.length; i++) {
    expect(draws.player[i]).toBeGreaterThan(draws.player[i - 1]);
    expect(draws.collectible[i]).toBeLessThan(draws.collectible[i - 1]);
  }
});

test('a sky movement or tap starts inline play, scores, pauses over the card and saves the best', async ({ page }, info) => {
  await trackStars(page);
  await page.clock.install();
  await openSky(page);
  const touch = info.project.name === 'phone';
  const active = page.locator('#sky-game[data-active]');
  const clock = page.locator('#game-time');
  await useSky(page, touch, 20, 35);
  await expect(active).toHaveCount(1);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('#signature')).toBeVisible();
  await collectStar(page, touch);

  const copy = page.getByRole('button', { name: 'Copy email' });
  if (touch) await copy.tap(); else await copy.click();
  await expect(page.locator('#copyStatus')).toContainText(/Email copied|Copy this address/i);
  const left = await clock.textContent();
  await page.clock.fastForward(8000);
  await expect(clock).toHaveText(left);
  const beforeResize = Number(await page.locator('#game-score').textContent());
  await page.setViewportSize(touch ? { width: 844, height: 390 } : { width: 1100, height: 720 });
  expect(Number(await page.locator('#game-score').textContent())).toBeGreaterThanOrEqual(beforeResize);
  await useSky(page, touch, 8, 18);
  const seconds = parseInt(await clock.textContent(), 10);
  await page.clock.fastForward((seconds - 1) * 1000);
  await expect(clock).toHaveText('1s');
  await page.clock.fastForward(1050);
  await expect(clock).toHaveText('0s');
  await expect(page.getByRole('status').filter({ hasText: 'Time is up.' })).toBeVisible();
  const best = await page.locator('#game-best').textContent();
  expect(Number(best)).toBeGreaterThan(0);
  expect(await page.evaluate(() => localStorage.getItem('starBest60'))).toBe(best);

  await useSky(page, touch, 15, 24, true);
  await expect(active).toHaveCount(1);
  await expect(clock).toHaveText('60s');
  await page.locator('#game-exit').click();
  await expect(active).toHaveCount(0);
  await page.mouse.move(5, 14);
  await expect(active).toHaveCount(0);
  await useSky(page, touch, 22, 26, true);
  await expect(active).toHaveCount(1);
  await page.reload();
  await expect(page.locator('#sky-game[data-ready]')).toHaveCount(1);
  await useSky(page, touch, 12, 30);
  await expect(page.locator('#game-best')).toHaveText(best);
});

test('keyboard entry, native tab order, reduced motion and hidden-tab suspension', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => localStorage.setItem('starBest60', '19'));
  await page.clock.install();
  await openSky(page);
  const active = page.locator('#sky-game[data-active]');
  const help = page.getByRole('application', { name: 'Star game' });
  await page.getByRole('link', { name: 'Contact', exact: true }).focus();
  await page.keyboard.press('g');
  await expect(active).toHaveCount(0);
  const canvas = page.locator('#sky-game canvas');
  const idleSky = await canvas.evaluate(node => node.toDataURL());
  await page.clock.runFor(130);
  expect(await canvas.evaluate(node => node.toDataURL())).toBe(idleSky);

  await help.focus();
  await expect(active).toHaveCount(0);
  await page.keyboard.down('ArrowRight');
  await page.keyboard.press('Space');
  await page.clock.runFor(200);
  await page.keyboard.up('ArrowRight');
  await expect(active).toHaveCount(1);
  await expect(page.locator('#game-best')).toHaveText('19');
  await page.clock.fastForward(10_000);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  const left = await page.locator('#game-time').textContent();
  await page.clock.fastForward(75_000);
  await expect(page.locator('#game-time')).toHaveText(left);
  await page.evaluate(() => {
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.keyboard.press('ArrowLeft');
  await page.clock.fastForward(3000);
  await expect(page.locator('#game-time')).not.toHaveText(left);

  // Reverse tab from the game back to ordinary card controls with no trap.
  await help.focus();
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press('Shift+Tab');
    if (await page.locator('#copyBtn').evaluate(node => node === document.activeElement)) break;
  }
  await expect(page.locator('#copyBtn')).toBeFocused();
  await help.focus();
  await page.keyboard.press('Escape');
  await expect(active).toHaveCount(0);
  await help.focus();
  await page.keyboard.press('Space');
  await expect(active).toHaveCount(1);
});

test('blocked storage leaves a finished score and session best usable', async ({ page }, info) => {
  await trackStars(page);
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', {
    get() { throw new DOMException('Restricted', 'SecurityError'); },
  }));
  await page.clock.install();
  await openSky(page);
  const touch = info.project.name === 'phone';
  await useSky(page, touch, 20, 35);
  await collectStar(page, touch);
  await page.clock.fastForward(60_000);
  const best = await page.locator('#game-best').textContent();
  expect(Number(best)).toBeGreaterThan(0);
  await page.locator('#game-restart').click();
  await expect(page.locator('#game-time')).toHaveText('60s');
  await expect(page.locator('#game-best')).toHaveText(best);
});
