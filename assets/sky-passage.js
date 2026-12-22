import { createOrbit } from './orbit.js';

const tau = Math.PI * 2;

function ease(start, end, value) {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

function makeStars() {
  let seed = 19731;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const colors = ['#afc7e2', '#90accc', '#d1d9e2', '#d6c3ab'];
  return Array.from({ length: 126 }, () => ({
    x: random() * 1.12 - .56,
    y: random() * 1.22 - .55,
    depth: random(),
    radius: .40 + .76 * random() ** 2,
    light: .30 + .62 * random(),
    color: colors[Math.floor(random() * colors.length)],
  }));
}

function drawStars(ctx, stars, width, height, p) {
  const light = ease(.016, .26, p) * (1 - ease(.36, .83, p));
  if (light <= .001) return;
  const descent = ease(.015, .78, p);
  const count = width < 600 ? 80 : stars.length;
  for (let i = 0; i < count; i++) {
    const star = stars[i];
    // The camera pitches down. Closer stars drift up a little sooner,
    // while the distant field stays almost fixed against the planet.
    const depth = star.depth * star.depth;
    const scale = 1 + descent * (.020 + .072 * depth);
    const x = width * (.5 + star.x * scale - descent * (.003 + .024 * depth));
    const y = height * (.5 + star.y * scale - descent * (.040 + .096 * depth));
    if (x < -3 || x > width + 3 || y < -3 || y > height + 3) continue;
    const radius = star.radius * (1 + descent * .15 * depth);
    ctx.fillStyle = star.color;
    if (radius > 1) {
      ctx.globalAlpha = .11 * light * star.light;
      ctx.beginPath();
      ctx.arc(x, y, radius * 2.6, 0, tau);
      ctx.fill();
    }
    ctx.globalAlpha = light * star.light;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, tau);
    ctx.fill();
  }
}

function drawNearStar(ctx, width, height, p) {
  const light = ease(.008, .105, p) * (1 - ease(.21, .53, p));
  if (light <= .001) return;
  const drift = ease(.03, .60, p);
  const blur = ease(.12, .50, p);
  const x = width * (.519 - .041 * drift);
  const y = height * (.465 - .13 * drift);
  // One point of light from the profile slips out of focus as Earth
  // comes into view. Its light spreads and dims without a flash.
  const radius = 3.5 + 6.5 * blur;
  const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
  glow.addColorStop(0, 'rgba(223,226,224,.87)');
  glow.addColorStop(.21, 'rgba(196,213,231,.46)');
  glow.addColorStop(.53, 'rgba(157,187,220,.12)');
  glow.addColorStop(1, 'rgba(138,172,210,0)');
  ctx.globalAlpha = light * (.78 - .38 * blur);
  ctx.fillStyle = glow;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  ctx.globalAlpha = light * (1 - blur) * .83;
  ctx.fillStyle = '#f0e6ce';
  ctx.beginPath();
  ctx.arc(x, y, .87, 0, tau);
  ctx.fill();
}

export function paintPassage(canvas) {
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return null;
  const view = canvas.ownerDocument.defaultView;
  const stars = makeStars();
  let width = 0, height = 0, pixelRatio = 0, night;

  function sizeCanvas() {
    const w = Math.max(1, view.innerWidth), h = Math.max(1, view.innerHeight);
    const density = Math.min(view.devicePixelRatio || 1, 1.65, Math.sqrt(2200000 / (w * h)));
    if (w === width && h === height && density === pixelRatio) return;
    width = w; height = h; pixelRatio = density;
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    canvas.width = Math.max(1, Math.round(w * density));
    canvas.height = Math.max(1, Math.round(h * density));
    ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
    night = ctx.createLinearGradient(w * .20, 0, w * .47, h);
    night.addColorStop(0, '#060d1a');
    night.addColorStop(.52, '#0a1526');
    night.addColorStop(1, '#102139');
  }

  sizeCanvas();
  const paintEarth = createOrbit(canvas.ownerDocument);
  return function draw(progress) {
    sizeCanvas();
    const p = Number.isFinite(progress) ? Math.max(0, Math.min(1, progress)) : 0;
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, width, height);
    if (p > 0) {
      ctx.save();
      ctx.globalAlpha = ease(0, .29, p);
      ctx.fillStyle = night;
      ctx.fillRect(0, 0, width, height);
      drawStars(ctx, stars, width, height, p);
      drawNearStar(ctx, width, height, p);
      ctx.restore();
    }
    ctx.beginPath();
    paintEarth(ctx, width, height, p);
    ctx.restore();
  };
}
