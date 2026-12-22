const navy = '#071426';
const tau = Math.PI * 2;
const limit = value => Math.max(0, Math.min(1, value));

function ease(start, end, value) {
  const t = limit((value - start) / (end - start));
  return t * t * (3 - 2 * t);
}

function travel(progress) {
  const t = limit((progress - .28) / .62);
  return .94 * t * t * t * (10 + t * (-15 + 6 * t));
}

// Keep the same stars on every draw, even if the browser skips a frame
// or the caller repaints the final image after a resize.
function makeStars() {
  let seed = 19731;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const colors = ['#94afd1', '#a6c9ec', '#ccdae8', '#e4c6a1', '#87a7cd'];
  return Array.from({ length: 158 }, () => {
    const depth = .23 + random() ** .83 * 2.12;
    return {
      x: (random() - .5) * 1.20, y: (random() - .5) * 1.20, depth,
      radius: .45 + random() ** 2 * .82, light: .32 + random() * .60,
      color: colors[Math.floor(random() * colors.length)], shutter: .018 + random() * .021,
    };
  });
}

// A few of the brighter stars leave their places in the opening sky.
// The offsets, curvature and arrival times differ for each flight.
const guides = [
  [-.363, -.226, .092, -.18, '#c8ddf2'], [.222, -.337, .058, .23, '#b3d1f0'],
  [.407, -.072, .121, -.22, '#ead0a2'], [-.281, .213, .046, .20, '#92bdeb'],
  [-.095, -.396, .153, .16, '#ebcda0'], [.303, .249, .014, -.17, '#bad4ea'],
  [-.428, .034, .167, -.13, '#b6ceea'], [.094, .318, .109, .23, '#f2ca91'],
];

function gather(ctx, width, height, cx, cy, p) {
  if (p >= .55) return;
  const scale = Math.min(width, height);
  for (const [nx, ny, delay, curve, ink] of guides) {
    const u = ease(delay, .355 + delay * .58, p);
    const alpha = ease(0, .072, p) * (1 - ease(.86, 1, u));
    if (alpha <= .001) continue;
    const dx = nx * width, dy = ny * height, length = Math.hypot(dx, dy);
    const bow = scale * curve;
    function position(t) {
      const remaining = 1 - t;
      const arc = remaining * t * (1.58 - .55 * t) * bow;
      return [cx + dx * remaining - dy / length * arc, cy + dy * remaining + dx / length * arc];
    }
    const [x,y] = position(u);
    const past = ease(delay, .355 + delay * .58, Math.max(0, p - .025));
    if (u > past + .002) {
      const [ax,ay] = position(past), [mx,my] = position((past + u) * .5);
      ctx.strokeStyle = ink;
      ctx.lineCap = 'round';
      ctx.lineWidth = .80;
      ctx.globalAlpha = alpha * .36;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.quadraticCurveTo(mx, my, x, y);
      ctx.stroke();
    }
    ctx.fillStyle = ink;
    ctx.globalAlpha = alpha * .13;
    ctx.beginPath();
    ctx.arc(x, y, 3.6 - u, 0, tau);
    ctx.fill();
    ctx.globalAlpha = alpha * .91;
    ctx.beginPath();
    ctx.arc(x, y, 1.13 + u * .29, 0, tau);
    ctx.fill();
  }
}

function drawStars(ctx, stars, width, height, cx, cy, p) {
  const visibility = ease(.046, .34, p) * (1 - ease(.77, .968, p));
  if (visibility <= .001) return;
  const distance = travel(p);
  const count = width < 600 ? 108 : stars.length;
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const star = stars[i];
    const z = star.depth - distance;
    if (z < .085) continue;
    const perspective = star.depth / z;
    const sx = star.x * width, sy = star.y * height;
    const x = cx + sx * perspective, y = cy + sy * perspective;
    const exposed = star.depth / (star.depth - travel(p - star.shutter));
    const tailX = cx + sx * exposed, tailY = cy + sy * exposed;
    if ((tailX < -4 && x < -4) || (tailX > width + 4 && x > width + 4) ||
        (tailY < -4 && y < -4) || (tailY > height + 4 && y > height + 4)) continue;
    const light = visibility * star.light * ease(.085, .24, z);
    const size = Math.min(2, star.radius * Math.sqrt(perspective));
    ctx.fillStyle = ctx.strokeStyle = star.color;
    const dx = x - tailX, dy = y - tailY;
    if (dx * dx + dy * dy > 2.2) {
      // Project each star at two camera positions. Nearby stars trace
      // longer arcs across the screen and distant stars stay pin-sharp.
      const mx = tailX + dx * .65, my = tailY + dy * .65;
      ctx.lineWidth = Math.max(.54, size * .83);
      ctx.globalAlpha = light * .25;
      ctx.beginPath(); ctx.moveTo(tailX, tailY); ctx.lineTo(mx, my); ctx.stroke();
      ctx.lineWidth = Math.max(.62, size);
      ctx.globalAlpha = light * .65;
      ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(x, y); ctx.stroke();
    }
    ctx.globalAlpha = light;
    if (size < .90) ctx.fillRect(x - size * .5, y - size * .5, size, size);
    else {
      ctx.beginPath(); ctx.arc(x, y, size * .72, 0, tau); ctx.fill();
    }
  }
}

function silhouettePalm(ctx, x, y, h, lean) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(h, h);
  ctx.fillStyle = ctx.strokeStyle = '#091923';
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-.040, .025);
  ctx.quadraticCurveTo(lean * .25 - .026, -.51, lean - .023, -1);
  ctx.lineTo(lean + .023, -1);
  ctx.quadraticCurveTo(lean * .29 + .026, -.49, .040, .025);
  ctx.fill();
  for (const side of [-1, 1]) {
    for (let row = 0; row < 3; row++) {
      const w = .47 - .096 * row + side * .019;
      const tipY = .145 - row * .168 + side * .021;
      const at = t => [lean + side * w * t, -1 + tipY * t - (.58 - row * .06) * t * (1 - t)];
      const first = at(0), last = at(1);
      ctx.lineWidth = .018;
      ctx.beginPath(); ctx.moveTo(...first);
      ctx.quadraticCurveTo(lean + side * w * .5, -1 + tipY * .5 - (.58 - row * .06) * .5, ...last);
      ctx.stroke();
      for (let j = 1; j < 7; j++) {
        const t = j / 7, a = at(t), b = at(t + .053);
        ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b);
        ctx.lineTo(a[0] + side * (.058 + row * .008), a[1] + .069 * Math.sin(Math.PI * t) + .015);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

// Paint the distant landscape once per viewport size. It only appears
// near the end of the flight and is gone before the loading-screen match.
function makeHorizon(doc, width, height) {
  const layer = doc.createElement('canvas');
  const ratio = Math.min(1, 1120 / width, 760 / height);
  const w = layer.width = Math.max(1, Math.round(width * ratio));
  const h = layer.height = Math.max(1, Math.round(height * ratio));
  const ctx = layer.getContext('2d');
  if (!ctx) return null;
  const dusk = ctx.createLinearGradient(0, h * .30, 0, h * .82);
  dusk.addColorStop(0, 'rgba(16,37,62,0)');
  dusk.addColorStop(.43, 'rgba(44,66,85,.48)');
  dusk.addColorStop(.57, 'rgba(96,91,96,.57)');
  dusk.addColorStop(.69, 'rgba(137,106,91,.57)');
  dusk.addColorStop(1, 'rgba(15,34,46,.91)');
  ctx.fillStyle = dusk;
  ctx.fillRect(0, h * .30, w, h * .70);
  ctx.save();
  ctx.translate(w * .50, h * .615);
  ctx.scale(w * .49, h * .106);
  const blush = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  blush.addColorStop(0, 'rgba(205,147,98,.45)');
  blush.addColorStop(.46, 'rgba(167,120,105,.25)');
  blush.addColorStop(1, 'rgba(125,88,102,0)');
  ctx.fillStyle = blush; ctx.fillRect(-1, -1, 2, 2); ctx.restore();
  // Low, long dune crests leave the guiding star clear above the horizon.
  ctx.save();
  ctx.scale(w, h);
  ctx.fillStyle = '#263546';
  ctx.beginPath(); ctx.moveTo(0, .621);
  ctx.bezierCurveTo(.12, .604, .19, .619, .31, .614);
  ctx.bezierCurveTo(.44, .608, .50, .630, .65, .618);
  ctx.bezierCurveTo(.79, .616, .89, .604, 1, .611);
  ctx.lineTo(1, 1); ctx.lineTo(0, 1); ctx.fill();
  ctx.fillStyle = '#142735';
  ctx.beginPath(); ctx.moveTo(0, .639);
  ctx.bezierCurveTo(.10, .630, .16, .627, .23, .638);
  ctx.bezierCurveTo(.38, .663, .44, .641, .59, .645);
  ctx.bezierCurveTo(.72, .650, .85, .620, 1, .629);
  ctx.lineTo(1, 1); ctx.lineTo(0, 1); ctx.fill();
  ctx.fillStyle = '#091923';
  ctx.beginPath(); ctx.moveTo(0, .672);
  ctx.bezierCurveTo(.10, .658, .17, .660, .30, .680);
  ctx.bezierCurveTo(.47, .701, .62, .697, .76, .678);
  ctx.bezierCurveTo(.85, .668, .94, .650, 1, .654);
  ctx.lineTo(1, 1); ctx.lineTo(0, 1); ctx.fill(); ctx.restore();
  const palmHeight = Math.min(h * .055, w * .078);
  silhouettePalm(ctx, w * .147, h * .664, palmHeight, -.095);
  silhouettePalm(ctx, w * .161, h * .665, palmHeight * .73, .113);
  return layer;
}

function compass(ctx, x, y, p) {
  const presence = ease(.166, .395, p);
  if (!presence) return;
  const flare = ease(.24, .445, p) * (1 - ease(.45, .87, p));
  const size = .38 + .62 * presence + .83 * flare;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.globalAlpha = presence;
  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, 32);
  halo.addColorStop(0, 'rgba(250,204,138,.34)');
  halo.addColorStop(.24, 'rgba(232,166,91,.13)');
  halo.addColorStop(1, 'rgba(208,141,83,0)');
  ctx.fillStyle = halo; ctx.fillRect(-32, -32, 64, 64);
  if (flare > .004) {
    const extent = 14 + 41 * flare;
    const streak = ctx.createLinearGradient(-extent, 0, extent, 0);
    streak.addColorStop(0, 'rgba(235,175,99,0)'); streak.addColorStop(.5, 'rgba(255,210,144,.47)');
    streak.addColorStop(1, 'rgba(235,175,99,0)');
    ctx.fillStyle = streak; ctx.fillRect(-extent, -.42 * flare, extent * 2, .84 * flare);
  }
  ctx.fillStyle = '#f7d69b';
  ctx.beginPath(); ctx.moveTo(0, -13);
  for (const [sx,sy] of [[1.22,-3.04],[4.45,-4.54],[2.34,-1.12],[9,0],
    [2.34,1.12],[4.45,4.54],[1.22,3.04],[0,13],[-1.22,3.04],[-4.45,4.54],
    [-2.34,1.12],[-9,0],[-2.34,-1.12],[-4.45,-4.54],[-1.22,-3.04]]) ctx.lineTo(sx,sy);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff0c9';
  ctx.beginPath(); ctx.moveTo(0,-3.10); ctx.lineTo(1.8,0);
  ctx.lineTo(0,3.10); ctx.lineTo(-1.8,0); ctx.closePath(); ctx.fill(); ctx.restore();
}

export function paintPassage(canvas) {
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return null;
  const view = canvas.ownerDocument.defaultView;
  const stars = makeStars();
  let width = 0, height = 0, pixelRatio = 0, horizon;
  function sizeCanvas() {
    const w = Math.max(1, view.innerWidth), h = Math.max(1, view.innerHeight);
    const density = Math.min(view.devicePixelRatio || 1, 1.65, Math.sqrt(2200000 / (w * h)));
    if (w === width && h === height && density === pixelRatio) return;
    width = w; height = h; pixelRatio = density;
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    canvas.width = Math.max(1, Math.round(w * density));
    canvas.height = Math.max(1, Math.round(h * density));
    ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
    horizon = null;
  }
  return function draw(progress) {
    sizeCanvas();
    const p = limit(Number.isFinite(progress) ? progress : 0);
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, width, height);
    if (!p) return;
    ctx.fillStyle = navy;
    ctx.globalAlpha = ease(.055, .56, p);
    ctx.fillRect(0, 0, width, height);
    const drift = Math.sin(Math.PI * ease(.09, .87, p));
    const cx = width * (.50 - .017 * drift), cy = height * (.50 + .009 * drift);
    drawStars(ctx, stars, width, height, cx, cy, p);
    const dawn = ease(.46, .77, p) * (1 - ease(.825, .977, p));
    if (dawn > .001) {
      if (!horizon) horizon = makeHorizon(canvas.ownerDocument, width, height);
      if (horizon) {
        ctx.globalAlpha = dawn * .84;
        ctx.drawImage(horizon, 0, 0, width, height);
      }
    }
    gather(ctx, width, height, cx, cy, p);
    compass(ctx, cx, cy, p);
    ctx.globalAlpha = 1;
  };
}
