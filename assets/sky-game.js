const ROUND_MS = 60_000;
const STEP_MS = 1000 / 60;
const BEST_KEY = 'starBest60';

function spawnStar(width, height, random) {
  const x = random() * width, y = random() * height;
  return {
    x, y, previousX: x, previousY: y,
    vx: (random() - .5) * .25, vy: (random() - .5) * .25,
    r: 2.2 + random() * 1.2,
  };
}

function wrap(value, limit, margin) {
  if (value < -margin) return limit + margin;
  if (value > limit + margin) return -margin;
  return value;
}

// Keep the two most recent simulation poses. A wrap starts a new segment at
// the opposite edge, just as a respawn starts one at the new star.
function moveBody(body, width, height, margin) {
  const nextX = body.x + body.vx, nextY = body.y + body.vy;
  const x = wrap(nextX, width, margin), y = wrap(nextY, height, margin);
  body.previousX = x === nextX ? body.x : x;
  body.previousY = y === nextY ? body.y : y;
  body.x = x;
  body.y = y;
}

// Four disjoint strips cover the visible sky around the card. Weight them by
// area so even a tall phone layout can place a star without retrying at random.
export class OpenSky {
  constructor(width, height, card) {
    const margin = Math.min(6, width / 4, height / 4);
    const left = margin, right = width - margin, top = margin, bottom = height - margin;
    const x1 = Math.max(left, Math.min(right, card.left - margin));
    const x2 = Math.max(left, Math.min(right, card.right + margin));
    const y1 = Math.max(top, Math.min(bottom, card.top - margin));
    const y2 = Math.max(top, Math.min(bottom, card.bottom + margin));
    const regions = [
      [left, top, right, y1], [left, y2, right, bottom],
      [left, y1, x1, y2], [x2, y1, right, y2],
    ];
    this.regions = regions.filter(([x, y, r, b]) => r > x && b > y);
    this.size = this.regions.reduce((sum, [x,y,r,b]) => sum + (r-x)*(b-y), 0);
  }

  place(point, random) {
    if (!this.size || this.regions.some(([x,y,r,b]) => point.x >= x && point.x <= r && point.y >= y && point.y <= b)) return;
    let offset = random() * this.size;
    for (const [x,y,r,b] of this.regions) {
      const size = (r - x) * (b - y);
      if (offset < size) {
        point.x = point.previousX = x + random() * (r-x);
        point.y = point.previousY = y + random() * (b-y);
        return;
      }
      offset -= size;
    }
  }
}

// The real active clock and fixed physics steps have independent budgets.
// A delayed frame spends real playing time without teleporting the player.
export class StarRound {
  constructor(width, height, random = Math.random, pins) {
    this.width = width;
    this.height = height;
    this.random = random;
    this.score = 0;
    this.remaining = ROUND_MS;
    this.previous = null;
    this.carry = 0;
    this.player = { x: width / 2, y: height / 2, previousX: width / 2, previousY: height / 2, vx: 0, vy: 0 };
    this.target = null;
    this.heading = { x: 0, y: -1 };
    this.keys = new Set();
    this.trail = [];
    const count = Math.max(10, Math.min(18, Math.floor(width * height / 120000)));
    this.stars = pins?.map(pin => ({ ...pin, previousX: pin.x, previousY: pin.y }))
      ?? Array.from({ length: count }, () => spawnStar(width, height, random));
    this.sky = null;
  }

  get radius() { return Math.min(28, 3.6 + Math.sqrt(this.score) * 1.15); }

  setSky(sky) {
    this.sky = sky;
    for (const body of [this.player, ...this.stars]) sky.place(body, this.random);
  }

  renderPosition(body, out = {}) {
    const alpha = this.remaining ? Math.max(0, this.carry) / STEP_MS : 1;
    out.x = body.previousX + (body.x - body.previousX) * alpha;
    out.y = body.previousY + (body.y - body.previousY) * alpha;
    return out;
  }

  resize(width, height) {
    const scaleX = width / this.width;
    const scaleY = height / this.height;
    for (const body of [this.player, ...this.stars]) {
      body.x *= scaleX; body.previousX *= scaleX;
      body.y *= scaleY; body.previousY *= scaleY;
    }
    for (const point of [...this.trail, this.target]) {
      if (point) { point.x *= scaleX; point.y *= scaleY; }
    }
    this.width = width;
    this.height = height;
  }

  direction() {
    if (this.target) return { x: this.target.x - this.player.x, y: this.target.y - this.player.y };
    return {
      x: Number(this.keys.has('ArrowRight')) - Number(this.keys.has('ArrowLeft')),
      y: Number(this.keys.has('ArrowDown')) - Number(this.keys.has('ArrowUp')),
    };
  }

  dash() {
    if (!this.remaining) return;
    const direction = this.direction();
    const vector = direction.x || direction.y ? direction : this.heading;
    const length = Math.hypot(vector.x, vector.y) || 1;
    this.player.vx += vector.x / length * 6.2;
    this.player.vy += vector.y / length * 6.2;
  }

  step() {
    const p = this.player;
    const direction = this.direction();
    const length = Math.hypot(direction.x, direction.y);
    if (length) this.heading = { x: direction.x / length, y: direction.y / length };
    const force = this.target ? .0022 : .85 / (length || 1);
    p.vx = (p.vx + direction.x * force) * .93;
    p.vy = (p.vy + direction.y * force) * .93;
    const speed = Math.hypot(p.vx, p.vy);
    const limit = Math.max(6, 12 - this.radius * .18);
    if (speed > limit) { p.vx *= limit / speed; p.vy *= limit / speed; }
    moveBody(p, this.width, this.height, 20);
    this.trail.push({ x: p.x, y: p.y });
    if (this.trail.length > 18) this.trail.shift();
    const radius = this.radius;
    for (const star of this.stars) {
      moveBody(star, this.width, this.height, 10);
      this.sky?.place(star, this.random);
      if (Math.hypot(star.x - p.x, star.y - p.y) < radius + star.r + 8) {
        this.score++;
        Object.assign(star, spawnStar(this.width, this.height, this.random));
        this.sky?.place(star, this.random);
      }
    }
  }

  advance(now) {
    if (this.previous === null || !this.remaining) return;
    const elapsed = Math.max(0, now - this.previous);
    this.previous = now;
    this.carry += Math.min(elapsed, this.remaining, STEP_MS * 4);
    while (this.carry + 1e-8 >= STEP_MS) {
      this.step();
      this.carry -= STEP_MS;
    }
    this.remaining = Math.max(0, this.remaining - elapsed);
  }

  pause(now) {
    this.advance(now);
    this.previous = null;
    this.keys.clear();
    this.target = null;
  }

  resume(now) { this.previous = now; }
}

function readBest() {
  try {
    const value = Number(localStorage.getItem(BEST_KEY));
    return Number.isSafeInteger(value) && value >= 0 ? value : 0;
  } catch { return 0; }
}

function distance(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
const movement = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']);

export function initSkyGame() {
  const mount = document.querySelector('#sky-game');
  const card = document.querySelector('#card');
  const panel = document.querySelector('#game-panel');
  const help = document.querySelector('#sky-help');
  if (!mount || !card || !panel || !help) return;
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  mount.append(canvas);
  help.insertAdjacentHTML('beforebegin', `<div class="sky-toolbar" hidden>
    <div class="sky-counters"><span><span class="sky-clock-label">Time</span> <strong id="game-time">60s</strong></span>
      <span>Score <strong id="game-score">0</strong></span><span>Best <strong id="game-best">0</strong></span></div>
    <div class="sky-controls"><button type="button" id="game-restart" hidden>Restart</button><button type="button" id="game-exit" hidden>End</button></div></div>
    <p class="sky-result" role="status"></p>`);
  const result = panel.querySelector('.sky-result');
  const toolbar = panel.querySelector('.sky-toolbar');
  const clockLabel = panel.querySelector('.sky-clock-label');
  const time = panel.querySelector('#game-time');
  const score = panel.querySelector('#game-score');
  const bestDisplay = panel.querySelector('#game-best');
  const exit = panel.querySelector('#game-exit');
  const restart = panel.querySelector('#game-restart');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let round = null, ended = false, sky = null;
  let best = readBest();
  let width = 1, height = 1, frame = 0, lastDraw = null;
  let onScreen = true, stars = [];
  let pins = [], cursor = null;
  let idlePlayer = { x: 0, y: 0 };
  const drawnPlayer = {}, drawnStar = {};

  function measureSky() {
    sky = new OpenSky(width, height, card.getBoundingClientRect());
    if (round) round.setSky(sky);
    else {
      for (const pin of pins) sky.place(pin, Math.random);
      sky.place(idlePlayer, Math.random);
    }
  }

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, rect.width), h = Math.max(1, rect.height);
    const dpr = Math.min(window.devicePixelRatio || 1, w < 700 ? 1.5 : 2);
    const pixelsWide = Math.round(w * dpr), pixelsHigh = Math.round(h * dpr);
    if (w === width && h === height && canvas.width === pixelsWide && canvas.height === pixelsHigh) return false;
    width = w;
    height = h;
    canvas.width = pixelsWide;
    canvas.height = pixelsHigh;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    round?.resize(width, height);
    const count = Math.min(90, Math.max(12, Math.floor(width * height / 18000)));
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * width, y: Math.random() * height,
      vx: (Math.random() - .5) * .4, vy: (Math.random() - .5) * .4,
    }));
    if (!round) {
      const pinCount = Math.max(10, Math.min(18, Math.floor(width * height / 120000)));
      pins = Array.from({ length: pinCount }, () => spawnStar(width, height, Math.random));
      idlePlayer = { x: width / 2, y: height / 2 };
    }
    return true;
  }

  function circle(x, y, radius) {
    ctx.moveTo(x + radius, y);
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
  }
  function dot(x, y, radius, color) {
    ctx.beginPath();
    ctx.fillStyle = color;
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.fill();
  }

  function redraw(delta) {
    ctx.clearRect(0, 0, width, height);
    const mult = motion.matches ? 0 : Math.min(4, delta / STEP_MS);
    ctx.fillStyle = 'rgba(59,130,246,.9)';
    ctx.beginPath();
    for (const star of stars) {
      if (cursor && mult) {
        const dx = star.x - cursor.x;
        const dy = star.y - cursor.y;
        if (dx * dx + dy * dy < 80 * 80) {
          star.vx = Math.max(-.6, Math.min(.6, star.vx + dx * .0005 * mult));
          star.vy = Math.max(-.6, Math.min(.6, star.vy + dy * .0005 * mult));
        }
      }
      star.x += star.vx * mult;
      star.y += star.vy * mult;
      if (star.x <= 0 || star.x >= width) star.vx *= -1;
      if (star.y <= 0 || star.y >= height) star.vy *= -1;
      circle(star.x, star.y, 1.2);
    }
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#94a3b8';
    for (let i = 0; i < stars.length; i++) {
      for (let j = i + 1; j < stars.length; j++) {
        const a = stars[i], b = stars[j];
        const d2 = (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
        if (d2 >= 10000) continue;
        ctx.globalAlpha = (1 - d2 / 10000) * .24;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    if (!round) {
      ctx.beginPath();
      ctx.fillStyle = 'rgba(191,219,254,.67)';
      for (const pin of pins) {
        pin.x = wrap(pin.x + pin.vx * mult, width, 10);
        pin.y = wrap(pin.y + pin.vy * mult, height, 10);
        sky?.place(pin, Math.random);
        circle(pin.x, pin.y, pin.r);
      }
      ctx.fill();
      dot(idlePlayer.x, idlePlayer.y, 3.6, 'rgba(59,130,246,.95)');
      dot(idlePlayer.x - 1.15, idlePlayer.y - 1.15, 1.2, 'rgba(255,255,255,.7)');
      return;
    }
    const p = round.renderPosition(round.player, drawnPlayer);
    if (!motion.matches && round.trail.length > 1) {
      ctx.strokeStyle = 'rgba(96,165,250,.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      round.trail.forEach((point, i) => {
        if (i === round.trail.length - 1) point = p;
        if (!i || distance(point, round.trail[i - 1]) > 30) ctx.moveTo(point.x, point.y);
        else ctx.lineTo(point.x, point.y);
      });
      ctx.stroke();
    }
    for (const star of round.stars) {
      const position = round.renderPosition(star, drawnStar);
      dot(position.x, position.y, star.r + 3, 'rgba(147,197,253,.12)');
      dot(position.x, position.y, star.r, '#bfdbfe');
    }
    dot(p.x, p.y, round.radius + 3, 'rgba(59,130,246,.20)');
    dot(p.x, p.y, round.radius, '#3b82f6');
    dot(p.x - round.radius * .25, p.y - round.radius * .25, Math.max(1, round.radius * .25), '#eff6ff');
  }

  function hud() {
    if (!round) return;
    const remaining = `${Math.ceil(round.remaining / 1000)}s`;
    if (time.textContent !== remaining) time.textContent = remaining;
    if (score.textContent !== String(round.score)) score.textContent = String(round.score);
    if (!round.remaining) finish(true);
  }

  function schedule() {
    if (!frame && !document.hidden && onScreen && (round ? round.previous !== null : !motion.matches)) {
      frame = requestAnimationFrame(render);
    }
  }
  function render(now) {
    frame = 0;
    if (document.hidden || !onScreen) return;
    const delta = lastDraw === null ? 0 : now - lastDraw;
    round?.advance(now);
    hud();
    redraw(delta);
    lastDraw = now;
    schedule();
  }
  function suspend() {
    cancelAnimationFrame(frame);
    frame = 0;
    lastDraw = null;
    pause();
  }
  function syncVisibility() {
    if (document.hidden || !onScreen) suspend();
    else schedule();
  }

  function pause() {
    if (!round || round.previous === null) return;
    round.pause(performance.now());
    mount.dataset.paused = '';
    clockLabel.textContent = 'Paused';
    hud();
  }

  function resume() {
    if (!round || document.hidden || !onScreen) return;
    if (round.previous === null) {
      round.resume(performance.now());
      delete mount.dataset.paused;
      clockLabel.textContent = 'Time';
    }
    schedule();
  }

  function start(point) {
    ended = false;
    const visiblePins = round?.stars || pins;
    resizeCanvas();
    round = new StarRound(width, height, Math.random, visiblePins);
    const origin = point || idlePlayer;
    round.player.x = round.player.previousX = origin.x;
    round.player.y = round.player.previousY = origin.y;
    mount.dataset.active = '';
    toolbar.hidden = false;
    exit.hidden = restart.hidden = false;
    result.textContent = '';
    best = Math.max(best, readBest());
    bestDisplay.textContent = String(best);
    measureSky();
    hud();
    redraw(0);
    resume();
  }

  function finish(completed) {
    if (!round) return;
    const finalScore = round.score;
    if (completed) {
      best = Math.max(best, readBest());
      if (finalScore > best) {
        best = finalScore;
        try { localStorage.setItem(BEST_KEY, String(best)); } catch { /* Keep this visit's best. */ }
      }
      bestDisplay.textContent = String(best);
    }
    pins = round.stars;
    idlePlayer = { x: round.player.x, y: round.player.y };
    round = null;
    ended = true;
    cursor = null;
    clockLabel.textContent = 'Time';
    delete mount.dataset.active;
    delete mount.dataset.paused;
    exit.hidden = true;
    result.textContent = completed ? `Time is up. Final score: ${finalScore}. Best: ${best}.` : `Round ended. Score: ${finalScore}.`;
    measureSky();
    redraw(0);
    schedule();
  }

  function aim(event, deliberateClick) {
    if (event.ctrlKey || event.metaKey || event.altKey || !window.getSelection()?.isCollapsed) return;
    if (!round && ended && !deliberateClick) return;
    const point = { x: event.offsetX, y: event.offsetY };
    if (!round) start(point);
    else resume();
    cursor = point;
    round.target = point;
    round.keys.clear();
    if (deliberateClick) round.dash();
  }
  canvas.addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse' && event.isPrimary && !event.buttons) aim(event, false);
  }, { passive: true });
  // A native click confirms a tap. Panning, pinching and text-selection drags
  // remain the browser's gestures and cannot begin a round on pointerdown.
  canvas.addEventListener('click', event => { if (!event.button) aim(event, true); });
  canvas.addEventListener('pointerleave', event => {
    cursor = null;
    if (event.pointerType === 'mouse') pause();
  });
  card.addEventListener('pointerdown', pause, { passive: true });
  card.addEventListener('pointermove', event => { if (event.pointerType === 'mouse') pause(); }, { passive: true });
  card.addEventListener('focusin', pause);
  help.addEventListener('blur', pause);
  help.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
    if (!movement.has(event.key) && event.code !== 'Space') return;
    if (!round) start();
    else resume();
    round.target = null;
    if (movement.has(event.key)) {
      round.keys.add(event.key);
    } else if (!event.repeat) round.dash();
    event.preventDefault();
  });
  help.addEventListener('keyup', event => round?.keys.delete(event.key));
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.repeat || event.isComposing || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.key === 'Escape' && round) {
      event.preventDefault();
      finish(false);
      return;
    }
    if (event.key.toLowerCase() !== 'g' || event.shiftKey || !window.getSelection()?.isCollapsed) return;
    if (event.target !== help && event.target !== document.body && event.target !== document.documentElement) return;
    event.preventDefault();
    if (round) finish(false);
    else { help.focus({ preventScroll: true }); start(); }
  });
  restart.addEventListener('click', () => { help.focus({ preventScroll: true }); start(); });
  exit.addEventListener('click', () => { finish(false); help.focus({ preventScroll: true }); });
  document.addEventListener('visibilitychange', syncVisibility);
  window.addEventListener('blur', pause);
  motion.addEventListener('change', () => { redraw(0); schedule(); });
  function syncLayout() {
    resizeCanvas();
    measureSky();
    redraw(0);
  }
  const observer = new ResizeObserver(syncLayout);
  observer.observe(canvas);
  observer.observe(card);
  window.addEventListener('scroll', syncLayout, { passive: true });
  new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; syncVisibility(); }).observe(canvas);
  bestDisplay.textContent = String(best);
  panel.hidden = false;
  mount.dataset.ready = '';
  syncLayout();
  schedule();
}
