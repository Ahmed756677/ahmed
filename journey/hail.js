import * as T from './vendor/three.js';
import { Scenery, color, solidGeometry } from './scenery.js';
import { mix, places, smooth, spacing, stops } from './places.js';

const { sin, cos, PI } = Math;
const granite = [0x705556, 0x815c57, 0x59494d, 0x8b6665, 0x694c50, 0x986f60];
const ochre = 0xdba366, sun = 0xf1c584, shade = 0xc38a52, timber = 0x644030;

// Granite domes weather into upright, rounded slabs with dark seams. Each
// tilted rib runs through all the sections, from the scree to the summit.
function dome(b, x, z, rx, rz, height, distant = false) {
  const y = b.ground(x, z);
  const count = distant ? 9 : 14;
  const polish = granite[Math.floor(b.rand() * granite.length)];
  const tilt = (b.rand() - .5) * .43;
  const angle = b.rand() * PI;
  const ribs = Array.from({ length: count }, (_, i) => {
    const t = i * PI * 2 / count + angle;
    const square = a => Math.sign(a) * Math.abs(a) ** .77;
    const factor = b.rand() * .19 + .88;
    return [square(cos(t)) * factor, square(sin(t)) * factor, .64 + .53 * b.rand()];
  });
  let ring;
  for (const [h, w] of [[-.37,1.07], [.21,1], [.59,.88], [.84,.71], [.96,.42]]) {
    const next = ribs.map(([a, c]) => [x + rx * (w * a + h * tilt),
      y + height * (h + .061 * a + .03 * c), z + rz * (w * c + .08 * h)]);
    if (ring) {
      for (let i = 0; i < count; i++) {
        const k = (i + 1) % count;
        b.quad(ring[i], next[i], next[k], ring[k], color(polish, ribs[i][2] * (.83 + h * .44)));
      }
    }
    ring = next;
  }
  const top = [x + rx * tilt, y + height, z + rz * .08];
  for (let i = 0; i < count; i++) b.tri(ring[i], top, ring[(i + 1) % count], color(polish, 1.36));
  if (Math.abs(x) - rx < 41) b.block(x, z, rx * 1.72, rz * 1.73);
  if (!distant) b.shadow(x, y + .01, z, rx * 1.32, rz * 1.28, .4);
}

function aja(b) {
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 15; i++) {
      const x = sign * (47 + b.rand() * 20), z = i * 10 - 73;
      const h = (sign > 0 && Math.abs(z) < 30 ? 9 : 17) + b.rand() ** 2 * 22;
      dome(b, x, z, 11 + b.rand() * 11, 9 + b.rand() * 8, h, true);
      dome(b, x * .8, z + 5, 6 + b.rand() * 5, 7.5, h * .52, true);
    }
  }
  for (const rock of [
    [-26, 31, 11, 10, 11], [-18, 26, 6, 5, 5], [23, 28, 9, 9, 8],
    [-32, 6, 13, 12, 16], [-24, 2, 8, 8, 10], [-21, -7, 7, 7, 14],
    [-17, -9, 4.8, 5, 12], [-13, -12, 3.6, 5, 7], [-11, -9, 3, 4, 3.85],
    [-28, -20, 12, 13, 15], [-25, -33, 8, 7, 8], [29, -30, 11, 10, 10],
    [-19, -54, 7, 6, 12], [-14, -57, 5, 6, 7], [20, -58, 9, 8, 10],
    [18, 56, 8, 7, 9], [-21, 57, 10, 8, 11], [-26, 63, 6, 7, 16],
  ]) dome(b, ...rock);
}

function parapet(b, span, y, z) {
  b.box(0, y - .16, z, span, .32, .44, ochre);
  b.box(0, y - .32, z, span + .06, .09, .5, sun);
  const n = Math.max(3, Math.round(span / .85));
  for (let i = 0; i < n; i++) {
    const x = span * ((i + .5) / n - .5);
    for (const f of [-1, 1]) {
      const edge = z + f * .18;
      b.quad([x - .31, y, edge], [x + .31, y, edge], [x + .16, y + .46, edge],
        [x - .16, y + .46, edge], ochre);
      const u = x + f * .31, v = x + f * .16;
      b.quad([u, y, z - .18], [u, y, z + .18], [v, y + .46, z + .18], [v, y + .46, z - .18], shade);
    }
    b.box(x, y + .46, z, .36, .055, .4, sun);
  }
}

// The projecting lookout contains a row of narrow openings and a lip
// supported by timber corbels. These silhouettes read across the valley.
function lookout(b, x, y, z) {
  for (let i = -1; i <= 1; i++) b.box(x + i * .47, y - .36, z + .19, .14, .14, .83, timber);
  b.box(x, y, z + .2, 1.44, .68, .62, ochre);
  b.box(x, y + .36, z + .22, 1.57, .12, .71, sun);
  for (const sign of [-1, 1]) b.box(x + sign * .3, y, z + .52, .1, .27, .033, 0x492d2b);
  for (const sign of [-1, 1]) b.windowPane(x + sign * .3, y, z + .55, .094, .25, 0xffc575, 0, .74);
}

function watchtower(b) {
  const h = 6.25;
  for (let i = 0; i < 4; i++) {
    b.group(0, 0, 0, i * PI / 2, () => {
      const point = (x, y, d = 0) => [x, y, 2.61 - .056 * y + d];
      for (let j = 0; j < 13; j++) {
        const a = h * j / 13, c = h * (j + 1) / 13;
        const u = point(0, a)[2], v = point(0, c)[2];
        b.quad(point(-u, a), point(u, a), point(v, c), point(-v, c), color(ochre, .84 + b.rand() * .16));
      }
      for (const y of [1.4, 3.75]) {
        for (let j = -2; j <= 2; j++) {
          const x = j * .76;
          b.quad(point(x - .072, y, .03), point(x + .072, y, .03),
            point(x + .05, y + .45, .03), point(x - .05, y + .45, .03), 0x593331);
          if ((j+i)%3===0) b.windowPane(x,y+.225,point(0,y+.225,.043)[2],.10,.42,0xffbb65,.056,.76);
        }
      }
      b.box(0, 2.78, 2.46, 5.09, .13, .16, sun);
      lookout(b, 0, 5.16, 2.31);
      parapet(b, 4.84, h, 2.27);
    });
  }
  b.box(0, 5.95, 0, 4.52, .15, 4.52, shade);
}

function fort(b) {
  // An imagined, compressed view of A'arif. The main tower is on the high
  // end of the ridge. Two rooms interrupt a pair of open courtyards.
  b.group(18.2, 0, -13, .18, () => {
    b.block(0, 0, 26, 12);
    b.shadow(0, .03, 0, 18, 9.5, .48);
    b.box(0, 2.51, 0, 23.7, 6.48, 7.28, 0x695051);
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 20; i++) {
        const x = (i - 9.5) * 1.27, z = sign * (3.4 + b.rand() * .64);
        for (let j = 0; j < 3; j++) {
          if (sign > 0 && Math.abs(x + 3.6) < 1.75) continue;
          const y = .72 + j * 1.83;
          const r = 2.3 - .53 * j;
          b.rock(x, y, z + sign * (.85 - .4 * j), r, 1.6, r * 1.18,
            granite[Math.floor(b.rand() * granite.length)], 1, b.rand(), -.18, .1);
        }
      }
      for (let j = -2; j <= 2; j++) {
        b.rock(sign * 11.25, 1.26, j * 1.95, 2.27, 2.32, 2.66, granite[j + 2], 1, j);
        b.rock(sign * 11.07, 3.54, j * 1.38, 1.54, 2.06, 1.8, granite[j + 3], 1, j);
      }
    }
    b.box(0, 5.51, 0, 23.84, .5, 7.44, 0x867063);
    b.box(0, 5.84, 0, 23.57, .2, 7.23, shade);
    b.group(-9, 5.93, .35, 0, () => watchtower(b));
    for (const [x, width, h] of [[1.83, 4.74, 4.03], [9.48, 4.25, 3.52]]) {
      b.box(x, 5.9 + h / 2, -.32, width, h, 6.03, shade);
      b.box(x, 5.94 + h, -.32, width + .14, .11, 6.25, sun);
      for (let j = -2; j <= 2; j++) {
        b.box(x + .71 * j, 5.29 + h, 2.72, .14, .34, .08, timber);
        b.box(x + .71 * j, 5.74 + h, 2.85, .094, .095, .48, timber);
      }
    }
    for (const f of [0, PI]) {
      b.group(0, 5.91, 0, f, () => {
        b.box(0, 1.36, 3.18, 23.16, 2.74, .43, ochre);
        parapet(b, 23.25, 2.91, 3.2);
        for (let j = -10; j <= 10; j++) {
          if (!f && (j < -6 || Math.abs(j + 3.6) < 1.4)) continue;
          b.box(j, 1.64, 3.411, .12, .36, .044, timber);
        }
        for (const x of [1.71, 10.56]) lookout(b, x, 2.08, 3.42);
      });
    }
    b.group(11.52, 5.91, 0, PI / 2, () => {
      b.box(0, 1.36, 0, 6.4, 2.74, .43, ochre);
      parapet(b, 6.48, 2.91, 0);
    });
    // Wood-planked portal, brass nails and a long stone stair cut into the slope.
    b.group(-3.6, 5.9, 3.42, 0, () => {
      b.box(0, 1.1, 0, 2.03, 2.2, .2, timber);
      b.box(0, 2.3, .04, 2.37, .24, .46, sun);
      b.beam([0,2.32,.16],[0,2.32,.71],.04,timber,6);
      b.cyl(0,2.11,.65,.13,.13,.31,0xffc268,8);
      b.cyl(0,2.28,.65,.07,.17,.11,timber,8);
      b.nightLamp(0,2.11,.8,1.83,true);
      for (let i = 0; i < 10; i++) {
        const x = (i - 4.5) * .173;
        b.box(x, 1.02, .13, .163, 2.01, .074, i % 3 ? 0x985330 : 0x834429);
        for (const y of [.36, 1.65]) b.box(x, y, .19, .041, .04, .067, 0xe4b25d);
      }
      for (let i = 0; i < 25; i++) {
        const y = -.239 * i, z = .34 + .391 * i;
        b.box(0, y * .5 - 3.1, z, 2.29, 6.2 + y, .395, i % 2 ? 0x9e7961 : 0xa6856a);
        for (const sign of [-1, 1]) b.box(sign * 1.23, y * .5 - 2.91, z, .33, 6.58 + y, .405, 0x866251);
      }
      b.block(0, 5, 2.86, 10.1);
    });
  });
}

function acacia(b, x, z, h) {
  const y = b.ground(x, z);
  const turn = sin(x * z) * PI;
  b.block(x, z, h * .071, h * .071);
  b.shadow(x, y + .016, z, .61 * h, .47 * h, .26);
  const bark = 0x5a4030;
  const green = [0x49592f, 0x626c38, 0x788542, 0x96a34b, 0xb1af61];
  const trunk = [[x, y - .15, z]];
  for (let i = 1; i <= 4; i++) {
    const t = i * 1.68 + turn;
    const p = [x + h * (.043 * i + .061 * sin(t)), y + h * .17 * i, z + h * .083 * cos(t)];
    b.beam(trunk[i - 1], p, h * (.048 - i * .008), bark, 6, h * (.04 - i * .008));
    trunk.push(p);
  }

  // Each thorny limb fans out into an airy, nearly level screen. Curled
  // tips stand above its dark underside, separated by gaps in the leaves.
  function spray(p, dir, width, index) {
    const u = cos(dir), v = sin(dir);
    const point = (a,c,d) => [p[0] + width * (a*u-c*v), p[1] + width*d, p[2] + width * (a*v+c*u)];
    const lean=sin(index*1.75+dir);
    b.leafSpray(point(.5,0,.14),dir,width*.84,width*.42,.28+.34*lean,
      .135+.08*lean,2,green[3]);
    b.leafSpray(point(.46,.05*lean,.16),dir+1.53,width*.69,width*.43,.4-.45*lean,.06,2,green[2]);
    b.leafSpray(point(.36,.04,.13),dir,width*.75,width*.62,1.44,.13,2,green[2]);
    width*=.69;
    const lead = point(.78, 0, .14);
    for (let j = 0; j < 6; j++) {
      const phase = sin(index + j * 4.37);
      const side = j % 2 ? 1 : -1;
      const a = .044 + j * .118;
      const root = point(a, 0, .14 * a);
      const reach = side * (.56 + .084 * phase - .34 * a);
      const sideTip = point(a + .32, reach, .26 + .11 * phase);
      const bend = point(a + .13, reach * .82, .054 + .049 * phase);
      const tip = point(a + .37, reach * .2, .221);
      b.tri(root, bend, lead, green[j % 2]);
      b.tri(root, bend, tip, green[1 + j % 2]);
      b.tri(tip, bend, sideTip, green[2 + (j + index) % 3]);
      if (j % 2) b.tri(bend, sideTip, point(a + .157, reach * 1.17, .14), green[2 + j % 3]);
    }
  }

  for (let i = 0; i < 9; i++) {
    const n = b.rand(), u = i / 8, t = turn + i * 2.4 + .62 * n;
    const base = trunk[4 - Math.floor(3.92 * u)];
    const reach = h * (.1 + .46 * u) * (.83 + .31 * n);
    const height = y + h * (.97 - .207 * u + .055 * n + .059 * sin(t));
    const fork = [mix(base[0], x + cos(t + .21) * reach, .69), height - h * .20,
      mix(base[2], z + sin(t + .21) * reach, .69)];
    b.beam(base, fork, h * (.011 + .014 * u), bark, 5, h * .011);
    for (const side of [-1, 1]) {
      const angle = t + side * (.19 + .33 * n);
      const p = [x + reach * cos(angle), height + h * .031 * side, z + reach * sin(angle)];
      b.beam(fork, p, h * .011, timber, 4, h * .003);
      const length = h * (.17 + .089 * n);
      spray(p, angle + .32, length, i);
      spray(p, angle - 1.21, length * .84, i + 2);
      if (side > 0 && Math.abs(z) < 29) spray(p, angle + 2.12, length * .78, i + 4);
    }
    const thorn = [fork[0] + .12 * h * cos(t + .95), fork[1] + h * .042, fork[2] + .12 * h * sin(t + .95)];
    b.tri(fork, [fork[0], fork[1] + .037 * h, fork[2]], thorn, bark);
  }
}

function valley(b) {
  for (const [x, z, h] of [[-7.83, 14, 4.85], [9.8, 16, 3.93], [19, 6, 5.05],
    [-8, -19, 4.96], [-16, 6, 5.23], [8.3, -27, 4.2], [15, -38, 5.64],
    [-9.21, 37, 4.76], [-12.4, 41, 3.55], [10.44, 48, 5.8], [-11.4, -44, 4.32]]) acacia(b, x, z, h);
  for (const [x,z,h] of [[-12,4,5.8], [-14,2,4.7], [-10,2,5.1], [9,-43,5.8], [12,-46,4.9]]) {
    b.palm(x, b.ground(x, z), z, h);
  }
  for (let i = 0; i < 116; i++) {
    const x = (i % 2 ? 1 : -1) * (3.67 + b.rand() * 21);
    const z = 57 - b.rand() * 114;
    const r = .16 + b.rand() ** 2 * .87;
    const y = b.ground(x, z);
    for (let j = 0; j < 4; j++) {
      const d = r / (1 + .66 * j);
      const tx = x + r * sin(j * 2.4), tz = z + r * cos(j * 2.4);
      b.rock(tx, y + d * .11, tz, d, d * .52, d * .78, granite[(i + j) % granite.length], 0, z, .31);
    }
    b.grass(x + r, y, z, .25 + .59 * b.rand(), i % 2 ? 0xae9b56 : 0x8a924e);
    if (r > .55) b.shadow(x, y + .02, z, 1.57 * r, 1.89 * r, .28);
  }
  for (const side of [-1, 1]) {
    for (let z = -36; z < 35; z += .44) {
      if (sin(.57 * z + side) > .56 || Math.abs(z - 5) < 1.41) continue;
      const x = side * (2.38 + sin(.39 * z) * .23 + b.rand() * .18);
      b.rock(x, .035, z, .11 + .088 * b.rand(), .103 + .06 * b.rand(), .215,
        granite[Math.floor(b.rand() * 6)], 0, b.rand() * .55);
    }
  }
}

function perch(b) {
  const [x, y, z] = places[stops.hail].point;
  // Only the upright is solid. The splayed foot sits below walking height.
  b.block(x, z, .34, .34);
  b.group(x, y - 1.52, z, .14, () => {
    b.shadow(0, .012, 0, .54, .55, .36);
    b.cyl(0, .08, 0, .28, .36, .19, 0x986146, 10);
    b.cyl(0, .2, 0, .127, .23, .12, 0xc48649, 10);
    b.cyl(0, .664, 0, .078, .105, .817, timber, 10);
    for (const h of [.27, .34, .92, 1.02]) b.cyl(0, h, 0, .112, .112, .04, 0xf5bf60, 10);
    b.cyl(0, 1.12, 0, .241, .091, .17, 0x905133, 14);
    b.cyl(0, 1.208, 0, .266, .257, .047, 0xeda948, 14);
    b.cyl(0, 1.265, 0, .242, .266, .075, 0x2c6857, 14);
    for (let i = 0; i < 14; i++) {
      const edge = (k, r, h) => [cos(k * PI / 7) * r, h, sin(k * PI / 7) * r];
      b.tri(edge(i, .246, 1.2), edge(i + 1, .246, 1.2), edge(i + .5, .176, 1.116), i % 2 ? 0xf3cc78 : 0x282f3a);
    }
  });
}

export function buildHail(b) {
  aja(b);
  fort(b);
  valley(b);
  perch(b);
}

// Each articulated part fits in a single mesh. Keep the moving bird out of
// the cached shadow atlas so a perched silhouette cannot remain after takeoff.
function part(materials, draw) {
  const b = new Scenery(stops.hail, materials);
  draw(b);
  const positions = [], colors = [];
  for (const batch of b.solids.values()) {
    positions.push(...batch.positions);
    colors.push(...batch.colors);
  }
  return new T.Mesh(solidGeometry(positions, colors), materials.solid);
}

const feather = 0x5b4134, tips = 0x342932, breast = 0xf0ce94, gold = 0xf4af37;

function body(b) {
  b.rock(0, .017, -.027, .147, .155, .238, feather, 1, 0, -.13);
  b.rock(0, -.047, .051, .132, .137, .186, breast, 1, 0, -.19);
  for (let i = -2; i <= 2; i++) {
    for (let j = 0; j < 4; j++) {
      const x = i * .039, z = .03 + .041 * j;
      const y = -.049 - .137 * Math.sqrt(1 - (x / .132) ** 2 - ((z - .051) / .186) ** 2);
      b.tri([x - .011, y, z], [x + .011, y, z], [x, y + .006, z + .032], 0x7f4b30);
    }
  }
  for (let j = -4; j <= 4; j++) {
    const x = j * .036, z = -.458 + .015 * Math.abs(j);
    b.quad([x * .29 - .018, .018, -.15], [x * .29 + .018, .018, -.15],
      [x + .022, .014, z], [x - .022, .014, z], j % 2 ? feather : tips);
    b.quad([x - .022, .015, z], [x + .022, .015, z], [x + .02, .013, z - .026],
      [x - .02, .013, z - .026], 0xd4a167);
  }
}

function head(b) {
  b.rock(0, 0, 0, .118, .116, .123, breast, 1);
  b.rock(0, .044, -.025, .122, .093, .113, 0x644537, 1, 0, -.1);
  for (const sign of [-1, 1]) {
    b.rock(sign * .078, -.023, .058, .038, .072, .032, feather, 0, .05, .25, sign * .21);
    b.rock(sign * .083, .027, .081, .037, .031, .026, gold, 1);
    b.rock(sign * .086, .027, .088, .033, .028, .027, 0x17131e, 1);
    b.rock(sign * .092, .036, .109, .008, .008, .008, 0xfff4cd);
    b.rock(sign * .071, .059, .077, .054, .013, .028, 0x47312d, 0, sign * .29, 0, sign * .2);
  }
  b.rock(0, .002, .117, .049, .037, .048, gold, 1);
  b.beam([0, .008, .139], [0, -.008, .177], .034, tips, 7, .022);
  b.beam([0, -.008, .177], [0, -.055, .164], .024, tips, 7, .003);
}

function wing(b, sign) {
  const p = (x,y,z) => [sign * x, y, z];
  const root = p(0, 0, .102), elbow = p(.361, .064, .122), wrist = p(.552, .039, .07);
  const top = p(.29, .09, -.034), back = p(.075, -.02, -.207);
  b.tri(root, elbow, top, 0x926045);
  b.tri(top, elbow, wrist, 0xac734f);
  b.tri(top, wrist, back, feather);
  b.tri(root, top, back, 0x744531);
  // Overlapping, barred flight feathers taper to the falcon's pointed wrist.
  for (let i = 0; i < 10; i++) {
    const u = i / 10;
    const x = .05 + .46 * u;
    const end = .11 + u * .82;
    const tip = -.229 - .038 * sin(5 * u) + .137 * u ** 3;
    const a = p(x - .037, .027, .004), c = p(x + .041, .026, .038);
    const d = p(end + .074, -.055, tip + .02), e = p(end - .044, -.054, tip);
    b.quad(a, c, d, e, i % 2 ? 0x664636 : 0x774f3d);
    b.tri(e, d, p(end + .05, -.075, tip - .059), tips);
    const band = (v,w) => v.map((n,j) => mix(n,w[j],.58) + (j === 1 ? .005 : 0));
    b.tri(band(a,e), band(c,d), p(end, -.04, tip + .04), 0xaa7b55);
  }
  b.tri(wrist, p(.916,-.056,-.066), p(.48,.022,-.081), 0x794b33);
}

function talons(b) {
  for (const f of [-1, 1]) {
    const x = .062 * f;
    b.beam([x, -.04, .003], [x, -.198, -.018], .024, gold, 6, .017);
    for (const dx of [-.044, 0, .044]) {
      b.beam([x, -.199, -.018], [x + dx, -.203, .08], .013, gold, 5, .009);
      b.beam([x + dx, -.203, .08], [x + dx, -.219, .099], .01, tips, 5, .002);
    }
  }
}

export function createHailEffects(scene, materials) {
  const index = stops.hail;
  const place = places[index];
  const bird = new T.Group();
  bird.visible = false;
  scene.add(bird);
  const chest = part(materials, body), face = part(materials, head), feet = part(materials, talons);
  bird.add(chest, feet);
  chest.add(face);
  face.position.set(0, .074, .166);
  const wings = [-1, 1].map(f => {
    const side = part(materials, b => wing(b, f));
    side.position.set(f * .094, .053, .027);
    chest.add(side);
    return side;
  });
  const v = (x,y,z) => new T.Vector3(x,y,z);
  const start = v(...place.point), lift = v(2.61, 5.07, -4.5);
  const launch = new T.CubicBezierCurve3(start, v(-.6,3.11,4.7), v(3.12,4.21,-1.68), lift);
  const climb = new T.CubicBezierCurve3(lift, v(1.61,6.75,-10.05), v(-7,10.2,-23), v(-7,12,-33));
  const route = (t, out) => {
    if (t <= 1.63) return launch.getPoint(t / 1.63, out);
    if (t <= 4.83) return climb.getPoint((t - 1.63) / 3.2, out);
    const phase = (t - 4.83) * .607;
    return out.set(4 - 11 * cos(phase), 12 + 2.82 * sin(phase), -33 - 15.44 * sin(phase));
  };
  const tangent = new T.Vector3();
  let wasFree = null, released = 0;
  return function update(state) {
    const free = state.earned.has(index);
    const time = state.time;
    // A restored journey starts in the soaring loop. Releasing the falcon
    // during play starts the continuous climb directly from the leather perch.
    if (free !== wasFree) {
      released = wasFree === false ? time : time - 5;
      wasFree = free;
    }
    bird.visible = state.index === index;
    if (!bird.visible) return;
    if (free && state.reduced) released = time - 5.4;
    const t = free ? (state.reduced ? 5.4 : Math.max(0, time - released)) : 0;
    const fly = smooth(0,.38,t);
    const drift = state.reduced ? 0 : time;
    route(t, bird.position);
    route(t + .015, tangent).sub(bird.position).normalize();
    bird.position.y += place.height;
    bird.position.z -= spacing * index;
    bird.rotation.y = mix(1.19, Math.atan2(tangent.x, tangent.z), fly);
    chest.rotation.x = mix(-.75, -Math.asin(tangent.y), fly);
    chest.rotation.z = fly * (.34 * sin(t * 1.28) - .12);
    face.rotation.x = -.8 * chest.rotation.x;
    face.rotation.y = (1 - fly) * (-.61 + .33 * sin(drift * 1.32));
    feet.scale.y = 1 - .57 * fly;
    feet.rotation.x = 1.15 * fly;
    const beat = state.reduced ? 0 : sin(t * 17) * (.69 * (1 - smooth(.58,3.77,t)) + .14 * Math.max(0, sin(t * 1.28)));
    for (let i = 0; i < 2; i++) {
      const side = wings[i], f = i ? 1 : -1;
      side.scale.set(.43 + .57 * fly, 1, .42 + .58 * fly);
      side.rotation.set(.81 * (1 - fly), f * 1.31 * (1 - fly), f * mix(-.17, beat + .14, fly), 'YXZ');
    }
  };
}
