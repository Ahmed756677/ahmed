import { stories } from './stories.js';
import { randomSeed } from './places.js';

// Local coordinates put the approaching rider on +Z. The two districts use
// the same ground sampler as the camel and their own cross sections and homes.
const TAU = Math.PI * 2;
const { cos, sin } = Math;

function tint(color, factor) {
  const channel = shift => Math.max(0, Math.min(255, Math.round(((color >> shift) & 255) * factor)));
  return (channel(16) << 16) | (channel(8) << 8) | channel(0);
}

const blend = (a, b, t) => a + (b - a) * t;
function ease(a, b, n) {
  const t = Math.max(0, Math.min(1, (n - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

// Distances to the rock foot and the height of each shelf along the wadi.
// The east wall steps back for the town. The west side is incised by a
// small hanging valley behind the grove. Keep the trail's southern bend clear.
const westBank = [
  [-84, 20, 0], [-81, 8, 4], [-77, -1.35, 8.9], [-73, -.72, 9.1],
  [-69, .88, 8.7], [-64, 4.2, 6.4], [-59, 9, 12], [-52, 10, 18], [-43, 12, 19],
  [-37, 18, 13], [-31, 22, 9], [-19, 24, 12], [-12, 19, 16], [-8, 18, 22],
  [3, 20, 24], [9, 15, 19], [16, 11, 16], [23, 13.5, 13], [32, 16, 19],
  [43, 13, 13], [54, 17, 12], [66, 23, 15], [75, 24, 8], [84, 33, 0],
];
const eastBank = [
  [-84, 33, 0], [-75, 24, 8], [-65, 18, 17], [-51, 14, 16], [-43, 14, 13],
  [-33, 15, 11], [-27, 24, 6], [-14, 25, 9], [-8, 24, 20], [3, 22, 25],
  [10, 19, 21], [14, 17.5, 16], [18, 15, 13], [22, 16, 15], [31, 15, 18],
  [38, 13, 10], [51, 20, 11], [62, 21, 17], [72, 19, 14], [84, 30, 0],
];

function section(bank, z) {
  let j = 1;
  while (j < bank.length - 1 && bank[j][0] < z) j++;
  const a = bank[j - 1], c = bank[j], t = ease(a[0], c[0], z);
  return [blend(a[1], c[1], t), blend(a[2], c[2], t)];
}

// The horizontal bedding is continuous through the towers, even where a
// deep vertical joint breaks away a fin or a softer bed has been undercut.
const beds = [
  // relative height, run in metres, diffuse light at the lip or hollow
  [0, -1.6, .62], [.006, -.59, .63], [.031, .33, .58], [.065, .72, .78],
  [.095, .84, .57], [.133, .72, .46], [.153, .29, .75], [.158, .16, 1.03],
  [.195, .35, .83], [.248, .56, .72], [.267, .42, .98], [.301, .62, .89],
  [.36, .59, .71], [.385, .43, .87], [.407, .67, .82], [.465, 1.12, .69],
  [.51, .96, .59], [.531, .46, .89], [.539, .36, 1.16], [.552, .45, .97],
  [.621, .82, .91], [.68, 1.1, .73], [.699, .85, .92], [.733, .87, 1.08],
  [.795, 1.22, 1.01], [.853, 1.48, .83], [.867, 1.23, 1.08], [.91, 1.7, 1.02],
  [.963, 2.12, 1.12], [.992, 2.87, 1.17], [1, 3.81, 1.02], [.96, 6.15, .89],
  [.81, 10.8, .78], [.57, 17.8, .67], [.31, 24, .59], [0, 33, .5],
];

function canyon(b, side) {
  const bank = side < 0 ? westBank : eastBank;
  // Share the same cross sections at every chunk seam, including the cap.
  const spacing = .5;
  const count = 336;
  const profiles = [];
  for (let i = 0; i <= count; i++) {
    const z = -84 + spacing * i;
    const [foot, height] = section(bank, z);
    const bias = z * .43 + side * 3.92;
    const joints = bias + .32 * sin(3.83 * bias) + .28 * cos(z * .17);
    const spine = 1.74 * sin(joints) + .78 * cos(z * .81 + side) + .37 * sin(z * 1.39);
    const fissure = Math.max(0, cos(joints * 1.82 + .8 * sin(z * .6))) ** 5;
    const ledge = .95 + .085 * sin(.184 * z) + .05 * cos(1.3 * joints) - .16 * fissure;
    const base = b.ground(foot * side, z);
    const slope = ease(0, 6, height);
    const cap = height * ledge * slope;
    profiles.push({ z, foot, bias, spine, fissure, cap, slope, base });
  }
  for (let start = 0; start < count; start += 56) {
    b.relief(side * 23, profiles[start + 28].z, 56, beds.length - 1,
      side < 0 ? 0xba6842 : 0xc4764e, (u, v) => {
        const at = start + Math.round(56 * (side > 0 ? u : 1 - u));
        const { z, foot, bias, spine, fissure, cap, slope, base } = profiles[at];
        const row = Math.round((beds.length - 1) * v);
        const [t, run, value] = beds[row];
        const height = t * cap;
        const axis = z + .33 * sin(height * .31 + bias) + t * .73 * sin(bias * .88);
        const split = Math.max(0, cos(axis * 1.36 + .46 * sin(2.96 * axis) + side)) ** 6;
        const scoop = sin(axis * 1.8 + 1.47 * sin(height * .97)) * sin(height * 1.71 + z);
        const pit = Math.max(0, scoop) ** 3;
        const relief = .17 * sin(2.42 * axis + .43 * height) + .09 * sin(z * 4.14 - height);
        const upper = ease(.036, .41, t);
        const cleft = (1.07 * split + 1.80 * fissure) * (.26 + .74 * upper);
        const dx = (.35 + upper * .65) * spine + relief + .32 * pit + cleft;
        const x = side * (foot + run + slope * dx);
        const bow = .34 * sin(bias * .82) + .38 * sin(bias * .29 + t) + .32 * upper * relief;
        const bottom = row === 0 || row === beds.length - 1;
        const ground = row < 31 ? base : b.ground(x, z);
        const y = ground + height + bow * slope - (bottom ? 2.4 : 0) - (1 - slope) * 2;
        const tone = value * (1 - .22 * fissure - .28 * split - .32 * pit + .13 * relief
          + .085 * sin(bias * 1.71) + .11 * cos(height * 1.47 + bow * 1.6));
        return [x, y, z, Math.max(.16, tone)];
      });
  }

  // Follow the undercut at animal height. Fill the rear of the rock so
  // there is no accessible void behind the continuous face.
  for (let k = 8; k < count - 8; k += 8) {
    const ring = profiles.slice(k - 4, k + 5);
    const edge = Math.min(...ring.map(p => p.foot + .35 * p.spine + .27 * p.fissure));
    b.block(side * (edge + 41) / 2, profiles[k].z, 41 - edge, 4.04);
  }
}

// Wind can widen a single band of softer stone at the foot of a tower.
// These split slabs stand proud of the valley wall. The two tight rows at
// each lip make a sharp edge that casts its own shadow onto the hollow.
const finProfile = [
  // Fraction of height, width, light reaching the face.
  [-.16, .87, .54], [.018, .9, .66], [.086, .74, .56], [.164, .68, .48],
  [.177, .79, .72], [.183, .84, 1.06], [.241, .88, .74], [.277, .79, .52],
  [.334, .76, .47], [.363, .97, .89], [.377, .99, 1.12], [.445, .94, .77],
  [.534, .96, .86], [.565, .95, .7], [.597, .88, .59], [.605, .97, .81],
  [.617, .99, 1.09], [.703, .91, .88], [.806, .85, 1], [.85, .79, .71],
  [.876, .83, 1.12], [.933, .77, .94], [.977, .68, .99], [.996, .52, 1.14],
  [1, .21, 1.04], [.99, 0, .97],
];

function sandstoneFin(b, x, z, w, d, h, tint, seed) {
  const sides = h > 18 ? 36 : 26;
  const angle = .28 * sin(seed * 17);
  const grade = .16 * sin(seed * 2.91);
  const round = v => Math.sign(v) * Math.abs(v) ** .58;
  const heel = b.ground(x, z);
  b.relief(x, z, sides, finProfile.length - 1, tint, (u, v) => {
    const [t, reach, light] = finProfile[Math.round(v * (finProfile.length - 1))];
    const a = TAU * u;
    const dir = a + .086 * sin(3 * a + seed) + .079 * t;
    const rib = dir * 6 + seed + .51 * sin(5 * a + t * 3 + seed);
    const chasm = Math.max(0, cos(rib + .64 * t)) ** 4;
    const chisel = .096 * sin(4 * a - seed + .67 * t) + .046 * cos(11 * a + seed * 7 - t);
    const groove = .074 * cos(13 * a + 5.3 * t + .9 * cos(3 * a));
    const pocket = Math.max(0, sin(29 * t + 2 * a) * cos(7 * a - 5 * t)) ** 3;
    const diameter = reach * (1 + chisel + groove - .26 * chasm - .134 * pocket);
    const dx = w * (diameter * round(sin(dir)) + .108 * t * cos(seed));
    const dz = d * (diameter * round(cos(dir)) + .13 * t * sin(seed));
    const shift = (1 - Math.abs(2 * t - 1)) * (.034 * sin(seed) + .018 * cos(4 * a - t));
    const cap = ease(.64, 1, t) * reach * (.063 * sin(3 * a + .41) - .13 * chasm);
    const y = heel + h * (t + shift + cap) + grade * dx;
    // Where the base meets open ground, keep the base inside mapped rock.
    // The upper half alone can cast an overhang out into the canyon.
    const pz = z + dz * cos(angle) - dx * sin(angle);
    const side = Math.sign(x);
    const [bank] = section(side < 0 ? westBank : eastBank, pz);
    const px = side * (x + dx * cos(angle) + dz * sin(angle));
    const X = side * blend(Math.max(px, bank + 1.18), px, ease(3, 6, y));
    const pigment = light * (1 + .18 * sin(2 * a - .9 * seed)
      - .57 * chasm + .87 * groove - .29 * pocket + .075 * cos(1.7 * y));
    return [X, y, pz, Math.max(.12, pigment)];
  });
}

function sandstoneSpurs(b) {
  // Three receding sets of fins leave the sight line through the rock
  // window open. The taller two sets continue below the bend in the trail.
  const spurs = [
    [-14.6, -46.57, 3.47, 4.19, 18.35, 0xb45e3f],
    [-15.7, -42.18, 4.16, 3.47, 21.9, 0xc5774d],
    [-19.1, -37.72, 4.22, 4.4, 17.65, 0xa85735],
    [-21.76, -14.96, 5.23, 5.64, 16.13, 0xb76842],
    [-20.39, -10.4, 3.76, 4.8, 20.13, 0x95462e],
    [-20.44, 2.11, 4.23, 4.63, 20.87, 0xbe6942],
    [24.09, -24.14, 5.73, 6.22, 19.65, 0xab6341],
    [22.41, -15.97, 4.28, 3.65, 17.22, 0xba643e],
    [22.45, 7.86, 4.07, 5.36, 17.56, 0x9f573b],
    [18.38, 14.42, 3.95, 4.74, 13.69, 0xbc7047],
    [14.57, -50.06, 4.32, 4.45, 18.94, 0xc67142],
    [17.36, -55.24, 4.28, 6.25, 24.84, 0xa6573c],
  ];
  spurs.forEach((site, i) => sandstoneFin(b, ...site, .86 + 2.38 * i));
}

// A wind-scooped window with one slender toe and a long, weighty shoulder.
// The overhang is built from uneven sections so it is also visible beneath
// the ledge on the ride through it. Values are metres relative to the trail.
function rockWindow(b) {
  const z = -20.55;
  const body = [
    [-1.4, 3.3, 20.4, 6.5], [.02, 3.7, 19.9, 5.95], [.53, 4.15, 19.3, 5.57],
    [1.08, 4.58, 19.1, 5.09], [1.72, 4.79, 18.99, 4.79], [2.3, 4.94, 18.5, 4.89],
    [2.61, 4.87, 18.73, 5.12], [2.74, 4.66, 18.89, 5.22], [2.89, 4.69, 18.7, 5.19],
    [3.63, 4.91, 18.62, 5.08], [4.29, 4.79, 18.34, 4.94], [4.7, 4.54, 18.36, 5.24],
    [5.55, 4.4, 18.4, 5.44], [6.08, 4.08, 18.1, 5.21], [6.2, 4.18, 18, 5.28],
    [6.92, 3.71, 17.86, 5.51], [7.47, 3.16, 17.53, 5.03], [7.87, 2.54, 17.49, 5.11],
    [8.23, 2.16, 17.01, 5.05], [8.58, 1.4, 16.22, 5.12], [8.82, .71, 16.13, 5.05],
    [9.07, -.85, 15.9, 4.95], [9.38, -3.24, 15.75, 4.96], [9.71, -4.8, 15.02, 5.18],
    [10.29, -5.66, 14.78, 5.26], [10.88, -5.88, 14.45, 4.89], [11.57, -6, 13.24, 4.82],
    [12.03, -5.71, 11.88, 4.64], [12.25, -5.44, 11.56, 4.51], [12.87, -4.93, 10.48, 4.08],
    [13.43, -4.39, 8.36, 3.75], [13.69, -3.45, 7.22, 3.41], [13.98, -2.92, 6.39, 3.08],
    [14.46, -1.23, 4.87, 2.71], [14.68, .57, 3.48, 2.13], [14.79, 1.48, 2.23, .82],
  ];
  const toe = [
    [-1, -7.24, -3.6, 3.59], [.03, -7.05, -3.86, 3.03], [.62, -6.77, -4.08, 2.68],
    [1.15, -6.53, -4.26, 2.43], [1.67, -6.61, -4.35, 2.53], [2.49, -6.79, -4.5, 2.54],
    [2.68, -7.09, -4.31, 2.75], [2.93, -7.13, -4.25, 2.79], [3.65, -7.04, -4.23, 2.81],
    [4.24, -7.3, -4.16, 2.77], [4.66, -7.56, -4.17, 2.98], [5.33, -7.69, -3.84, 3.5],
    [5.85, -7.78, -3.78, 3.52], [6.59, -8.04, -3.48, 3.47], [7.14, -8.11, -3.04, 3.72],
    [7.47, -8.4, -2.73, 3.75], [7.82, -8.53, -2.26, 3.91], [8.28, -8.67, -1.92, 4.06],
    [8.69, -8.59, -.95, 4.34], [9.06, -8.95, .15, 4.44], [9.38, -9.06, 1.79, 4.55],
    [9.93, -9.38, 2.14, 4.62], [10.18, -9.35, 2.43, 4.58], [10.67, -9.24, 2.88, 4.37],
    [11.01, -9.09, 2.96, 4.18], [11.73, -8.69, 2.51, 4.14], [12.38, -7.97, 2.21, 3.87],
    [12.51, -7.54, 2.35, 3.69], [13.11, -6.32, 2.76, 3.28], [13.41, -5.54, 2.66, 3.01],
    [13.75, -4.38, 2.17, 2.76], [14.17, -3.48, 1.98, 2.25], [14.4, -2.47, 1.82, 1.23],
    [14.46, -1.69, 1.22, .6],
  ];
  // Recesses are in rock coordinates. The same cavities catch occlusion
  // from the front, from the opposite side and while passing underneath.
  const cavities = [
    [1.86, 1.29, .136, .43], [2.17, 1.06, .088, .29], [1.14, 3.76, .167, .48],
    [1.43, 4.07, .073, .26], [1.72, 4.38, .116, .36], [1.98, 4.22, .061, .26],
    [2.42, 6.79, .157, .45], [2.78, 7.07, .068, .32], [1.29, 9.84, .173, .57],
    [1.58, 9.73, .092, .43], [1.87, 10.04, .084, .34], [2.65, 11.81, .187, .49],
    [4.33, 5.12, .187, .62], [4.77, 5.04, .149, .51], [5.22, 11.03, .192, .47],
  ];
  for (const rows of [toe, body]) {
    const thin = rows === toe;
    const rounded = n => Math.sign(n) * Math.abs(n) ** (thin ? .82 : .7);
    const levels = 2 * rows.length;
    b.relief(thin ? -5 : 9, z, thin ? 78 : 129, levels, 0xb2613d, (s, t) => {
      const i = Math.round(levels * t);
      const a = rows[Math.min(Math.floor(i * .5), rows.length - 1)];
      const c = rows[Math.min(Math.ceil(i * .5), rows.length - 1)];
      const h = .5 * (a[0] + c[0]), d = .5 * (a[3] + c[3]);
      const left = .5 * (a[1] + c[1]), right = .5 * (a[2] + c[2]);
      const angle = TAU * (1 - s);
      const folded = angle * (thin ? 7 : 12) + .62 * cos(angle * 3 + h * .33) + h * .147;
      const gully = Math.max(0, cos(folded)) ** 5;
      const groove = Math.max(0, sin(angle * 19 - h * .17 + .74 * sin(folded))) ** 8;
      const pock = Math.max(0, sin(folded * 2 + .93 * cos(h * 3.3)) * cos(h * 2.8 + angle * 4)) ** 3;
      const lip = h * 2.73 + .69 * cos(angle * 3) + .33 * sin(folded);
      const band = Math.max(0, cos(lip)) ** 4;
      let hole = 0;
      for (const [az, level, width, depth] of cavities) {
        const dy = (h - level + (thin ? .26 : 0)) / depth;
        if (Math.abs(dy) > 1.6) continue;
        const dx = (angle - az + (thin ? .19 : 0) + .03 * sin(3 * h)) / width;
        hole = Math.max(hole, ease(1.56, .18, dx * dx + dy * dy));
      }
      const joint = .097 * gully + .056 * groove + .074 * pock + .031 * band + .207 * hole;
      const run = .048 * sin(3 * angle + (thin ? 2 : 0)) + .018 * sin(2.3 * h + angle * 4);
      const r = Math.min(1, (levels - i) * .5) * (1 + run - joint);
      const u = rounded(cos(angle)) * r, v = rounded(sin(angle)) * r;
      const x = (left + right) * .5 + (right - left) * .5 * u;
      const crown = ease(7.3, 14, h) * (.63 * cos(x * .67 + .14 * h)
        + .27 * cos(1.31 * x - .21 * h) + (thin ? .72 : .21) + 1.21 * ease(1, 7, x)
        + .41 * sin(x * 1.73 + angle) * r - .34 * gully * r);
      // Deepen the saddle above the narrow upright and let the long
      // backslope fall away on the other side of the lintel.
      const neck = ease(8.63, 14.75, h);
      const notch = 1.76 * Math.exp(-(((x+1.57)/2.13)**2));
      const shoulder = (1.1*ease(1.23, 5.01, x) - notch) * neck;
      const y = h + crown + shoulder + (.112 * cos(4 * angle + h * .3) + .064 * cos(11 * angle - h * .91)) * r;
      const stain = Math.max(0, sin(x * 2.5 - .1 * h + .49 * cos(23 * angle))) ** 6;
      const wash = .99 + .11 * sin(x * 2.12 + h * .093) + .12 * cos(h * 3.7 + 2 * angle)
        - .28 * stain * ease(4, 11, h);
      const underside = 1 - (thin ? ease(.2, 1, u) : ease(-.3, -.99, u)) * ease(6, 9.1, h) * ease(10.6, 9.2, h) * .49;
      const shadow = Math.max(.092, 1 - 4.3 * joint + .126 * sin(angle * 9));
      const brightness = wash * (.63 + .39 * ease(.14, 9, h)) * underside * shadow;
      return [x, y, z + (thin ? .6 : 0) + d * v - .12 * u, brightness];
    });
  }

  b.block(11.87, z, 16.58, 10.66);
  b.block(-5.54, z + .6, 3.19, 5.79, -.07);
  b.shadow(12.18, .018, z, 12, 8.35, .48);
  b.shadow(-5.51, .018, z + .6, 3.9, 4.46, .47);
  b.shadow(0, .014, z, 8, 5.78, .21);
}

function starSight(b) {
  b.group(-2.38, 0, 4, -.09, () => {
    b.shadow(0, .02, 0, .62, .51);
    b.cyl(0, .1, 0, .36, .43, .22, 0xa35e46, 8);
    b.cyl(0, .46, 0, .205, .30, .71, 0xc28252, 8);
    b.cyl(0, .79, 0, .24, .255, .075, 0x704331, 8);
    b.cyl(0, .85, 0, .265, .265, .06, 0xe9bd69, 8);
    b.cyl(0, .92, 0, .125, .16, .09, 0x8c6940, 8);
    const point = (i, radius, z) => [cos(i * TAU / 24) * radius, 1.29 + sin(i * TAU / 24) * radius, z];
    for (let i = 0; i < 24; i++) {
      const edge = i % 3 === 0 ? .395 : .352;
      b.quad(point(i, .28, .045), point(i, .35, .045), point(i + 1, .35, .045), point(i + 1, .28, .045), 0xf3c66b);
      b.quad(point(i, .28, -.045), point(i + 1, .28, -.045), point(i + 1, .35, -.045), point(i, .35, -.045), 0xac753c);
      b.quad(point(i, .35, -.045), point(i + 1, .35, -.045), point(i + 1, .35, .045), point(i, .35, .045), 0xdb9f49);
      b.quad(point(i, .28, .045), point(i + 1, .28, .045), point(i + 1, .28, -.045), point(i, .28, -.045), 0x815436);
      if (i % 3 === 0) b.tri(point(i - .35, .34, .05), point(i + .35, .34, .05), point(i, edge, .055), 0xffda88);
    }
    b.block(0, 0, .6, .58);
  });
}

function desertFloor(b) {
  const stones = [0xc8784c, 0xd58c5a, 0xb96848, 0xe4a97a, 0xc58667];
  const landmarks = stories[b.index].flatMap(task => task.sites);
  for (let i = 0; i < 119; i++) {
    const side = b.rand() > .5 ? 1 : -1;
    const z0 = 66 - b.rand() * 132;
    const [edge] = section(side < 0 ? westBank : eastBank, z0);
    if (edge < 8) continue;
    const x0 = side * (3.72 + (edge - 4.21) * Math.sqrt(b.rand()));
    if (x0 > 5 && z0 < 11.4 && z0 > -13.5 || x0 < -4 && z0 < 16 && z0 > -7) continue;
    const size = .063 + (Math.abs(x0) / edge) ** 2 * 1.34 * b.rand() ** 2;
    for (let k = 0; k < 4; k++) {
      const x = x0 + side * b.rand() * size * 2.3;
      const z = z0 + (b.rand() - .5) * 3.8 * size;
      if (landmarks.some(p => (p.x - x) ** 2 + (p.along + z) ** 2 < (1.4 + size) ** 2)) continue;
      const y = b.ground(x, z);
      const r = size / (1 + k * .9);
      const color = stones[Math.floor(b.rand() * stones.length)];
      const height = r * (.31 + b.rand() * .52), turn = b.rand() * 3;
      if (r > .17) b.stone(x, y + r * .11, z, r, height, r * .7, color, 0, turn, .1, .15);
      else b.rock(x, y + r * .11, z, r, height, r * .7, color, 0, turn, .1, .15);
      if (r > .5) {
        b.shadow(x, y + .015, z, r * 1.23, r * .9, .26);
        b.block(x, z, r * 1.33, r);
      }
    }
    if (i % 2 === 0) b.grass(x0, b.ground(x0, z0), z0, .18 + .45 * b.rand(), 0xb7a25f);
  }
  for (let i = 0; i < 74; i++) {
    const x = (i % 2 ? 1 : -1) * (2.6 + b.rand() * 7);
    const z = 40 - b.rand() * 75;
    if (x > 6 && z < 11.4 && z > -13.5) continue;
    const y = b.ground(x, z);
    for (let j = 0; j < 8; j++) {
      const theta = j * TAU / 8;
      const r = .1 + b.rand() * .18;
      const apex = [x + r * cos(theta), y + .07 + b.rand() * .28, z + r * sin(theta)];
      const base = [x - .045 * sin(theta), y, z + .045 * cos(theta)];
      const fold = [x + r * .42 * cos(theta), y + .13, z + r * .42 * sin(theta)];
      b.tri([x, y, z], fold, apex, 0x8c9956);
      b.tri(base, apex, fold, j % 2 ? 0xb6b758 : 0xa7ab60);
    }
  }
}

const sandalwood = [0x6e4731, 0x633724, 0x573728, 0x73442e];
const shutters = [0x356465, 0x674638, 0x255553, 0x754736, 0x3c575d];
const stoneBase = [0x85715e, 0x7c6a57, 0x6b625c, 0x695a4c, 0x776958];

// Stone bases, apertures and the roof are separate surfaces. The thickness
// of the reveals casts a real shadow across the timber as the sun moves.
function facade(b, house, side, entry, dressed) {
  const { highland, w, d, pitch, floors, taper, shade, stone, id, close, random } = house;
  const length = side % 2 ? d : w;
  const edge = (side % 2 ? w : d) * .5;
  const top = pitch * floors;
  const half = y => length * .5 - taper * y;
  const wall = (x, y, out = 0) => [x, y, edge - taper * y + out];
  const fill = (x0, x1, y0, y1, out, color) => b.quad(
    wall(x0, y0, out), wall(x1, y0, out), wall(x1, y1, out), wall(x0, y1, out), color);
  const course = (y0, y1, color) => b.quad(
    wall(-half(y0), y0), wall(half(y0), y0), wall(half(y1), y1), wall(-half(y1), y1), color);
  const timber = sandalwood[(id + side) % sandalwood.length];
  const detail = close && dressed;
  const quartz = highland ? 0xe2d8bd : 0xc9946b;
  const footing = highland ? pitch : .82;
  const joints = detail ? highland ? 10 : 4 : highland ? 6 : 3;
  for (let k = 0; k < joints; k++) {
    const lo = k / joints * footing, hi = (k + 1) / joints * footing;
    const n = Math.ceil(length / (detail ? .72 : 1.26));
    let prev = -.5;
    for (let j = 1; j <= n; j++) {
      const end = j === n ? .5 : (j + .48 * random() - .24) / n - .5;
      const x0 = prev * half(lo) * 2, x1 = end * half(lo) * 2;
      const x2 = end * half(hi) * 2, x3 = prev * half(hi) * 2;
      const value = tint(stone, .77 + .37 * random());
      const offset = detail ? .011 + .024 * random() : .004;
      if (entry && lo < 2.04) {
        if (x0 < -.52) b.quad(wall(x0, lo, offset), wall(Math.min(-.52, x1), lo, offset),
          wall(Math.min(-.52, x2), hi, offset), wall(x3, hi, offset), value);
        if (x1 > .52) b.quad(wall(Math.max(.52, x0), lo, offset), wall(x1, lo, offset),
          wall(x2, hi, offset), wall(Math.max(.52, x3), hi, offset), value);
      } else {
        b.quad(wall(x0, lo, offset), wall(x1, lo, offset), wall(x2, hi, offset), wall(x3, hi, offset), value);
      }
      prev = end;
    }
  }
  const opening = (x, lo, hi, width, door, light) => {
    const l = x - width * .5, r = l + width;
    const depth = door ? -.165 : -.185;
    const reveal = door ? 0x563b2c : tint(shade, .63);
    for (const j of [l, r]) {
      b.quad(wall(j, lo, .018), wall(j, lo, depth), wall(j, hi, depth), wall(j, hi, .018), reveal);
    }
    b.quad(wall(l, lo, .021), wall(r, lo, .021), wall(r, lo, depth), wall(l, lo, depth), tint(shade, .79));
    b.quad(wall(l, hi, .021), wall(l, hi, depth), wall(r, hi, depth), wall(r, hi, .021), tint(shade, .41));
    fill(l, r, lo, hi, depth, 0x251e1b);
    const stain = highland && !door ? shutters[id % shutters.length] : timber;
    if (door) {
      for (let k = 0; k < 8; k++) {
        const a = l + k * width / 8 + .009;
        fill(a, a + width / 8 - .013, lo + .043, hi - .043, -.152, tint(timber, .87 + random() * .31));
      }
      for (const y of [.24, .83, 1.61]) fill(l, r, y, y + .084, -.13, tint(stain, .81));
      fill(-.045, .045, .027, hi, -.12, 0x4f3227);
      b.box(.21, .985, wall(0, .985, -.102)[2], .111, .15, .06, 0xaa8050);
      b.box(0, .052, edge + .085, width + .22, .105, .46, tint(stone, 1.14));
      b.box(0, hi + .082, wall(x, hi)[2] - .012, width + .45, .155, .33, timber);
      if (detail) {
        const px = .85, py = 1.82, pz = wall(px, py, .24)[2];
        b.box(px, py + .27, pz - .097, .056, .059, .38, 0x5e3c28);
        b.cyl(px, py, pz, .089, .075, .23, 0xd5934f, 6);
        b.cyl(px, py + .161, pz, .019, .134, .1, 0x47382d, 6);
        b.cyl(px, py - .125, pz, .107, .065, .046, 0x47382d, 6);
        b.nightLamp(px, py, pz + .053, 1.37);
      }
      return;
    }
    const glaze = highland ? -.105 : -.124;
    if (light) b.windowPane(x, (hi + lo) * .5, wall(x, (hi + lo) * .5, -.153)[2],
      width * .94, hi - lo - .039, (side + id) % 2 ? 0xffb95f : 0xffd899, taper, detail ? .72 : 0);
    else fill(l + .021, r - .021, lo + .021, hi - .02, -.168, tint(stain, .68));
    fill(x - .024, x + .024, lo + .005, hi - .005, glaze, stain);
    fill(l, r, lo + (hi - lo) * .69, lo + (hi - lo) * .69 + .034, glaze + .014, stain);
    const trim = highland ? .074 : .046;
    const surround = highland ? quartz : tint(shade, 1.06);
    fill(l - trim, l, lo, hi, .006, surround);
    fill(r, r + trim, lo, hi, .006, surround);
    fill(l - trim, r + trim, hi, hi + trim, .006, surround);
    if (detail && highland) {
      // Thin plaster surrounds tall openings. Leave a bright edge to
      // contrast the depth of a dark shutter and the slate course above.
      for (const sign of [-1, 1]) {
        const x0 = x + sign * width * .5 + sign * .037;
        b.quad(wall(x0 - .024, lo, .007), wall(x0 + .024, lo + .01, .009),
          wall(x0 + .026, hi - .02, .011), wall(x0 - .027, hi, .013), 0xf6e7c2);
      }
      for (let j = -2; j <= 2; j++) {
        const a = x + j * width * .185;
        fill(a - .009, a + .009, lo + .016, hi - .017, -.083, 0x865838);
      }
      if ((id + side) % 3 === 0) {
        for (let j = -1; j <= 1; j++) {
          const a = x + j * .176;
          const hue = paint[(j + 4 + id) % paint.length];
          b.tri(wall(a - .081, lo - .126, .016), wall(a + .081, lo - .126, .016),
            wall(a, lo - .236, .016), hue);
        }
      }
    } else if (detail && !highland) {
      // Fibre lashings tie the narrow boards into a single dark shutter.
      for (let j = -1; j <= 1; j++) {
        const a = x + j * width * .267;
        fill(a - .012, a + .012, lo, hi, -.097, 0x976845);
      }
      fill(l, r, lo + .137, lo + .191, -.071, timber);
    }
    if (detail) {
      const offset = wall(x, lo)[2];
      b.box(x, lo - .044, offset, width + .28, .09, .25, highland ? quartz : stone);
      b.box(x, hi + .06, wall(x, hi)[2] - .016, width + .24, .104, .22, highland ? quartz : stain);
      if ((side + id) % 2) {
        for (const sign of [-1, 1]) {
          const dx = sign * (width * .74 + trim);
          b.box(x + dx, (hi + lo) * .5, wall(x, (hi + lo) * .5, .083)[2],
            width * .45, hi - lo, .045, tint(stain, .89 + .13 * sign), sign * .26, -taper);
        }
      }
    } else fill(l - trim, r + trim, lo - trim, lo, .006, surround);
  };

  // A continuous dark backing is buried beneath the small stones. Only a
  // single leaf door interrupts the solid lower storey.
  const lowerColor = highland ? tint(stone, .66) : shade;
  if (entry) {
    for (const sign of [-1, 1]) {
      b.quad(wall(.52 * sign, 0), wall(sign * half(0), 0), wall(sign * half(2.04), 2.04),
        wall(.52 * sign, 2.04), lowerColor);
    }
    course(2.04, pitch, lowerColor);
    opening(0, .013, 2.04, 1.04, true);
  } else course(0, pitch, lowerColor);

  // Exposed mud courses lie in the wedge of a failed plaster patch.
  // Work around the windows, without flattening the recessed apertures.
  if (!highland && detail) {
    for (const sign of [-1, 1]) {
      const y0 = sign < 0 ? .81 : top - (id % 2 ? .84 : .63);
      for (let j = 0; j < 5; j++) {
        const n = 4 - Math.floor(j * .7);
        const y = y0 + j * .132;
        const end = half(y) - .068 - .032 * cos(j * 2.61 + id);
        for (let k = 0; k < n; k++) {
          const a = end - .317 * k;
          const c = a - .29 + .032 * cos(j + k);
          if (c < .694 || y >= top) continue;
          const value = tint(stone, .86 + .21 * sin(id + j * 3.23 + k * 1.86 + side));
          b.quad(wall(sign * a, y, .008), wall(sign * c, y + .01, .008),
            wall(sign * c, y + .12, .011), wall(sign * a, y + .11, .017), value);
        }
      }
    }
  }

  // Ragaf slate projects from the upper mud work. Vary the broken leading
  // edge of each slab without generating a separate box per stone.
  function slate(y, heavy) {
    const reach = half(y);
    const projection = heavy ? .425 : .311;
    // Use the original stone count when changing the batter. Spans may
    // shorten without consuming a different seed for the neighbouring trees.
    const courseWidth = length * .5 - y * (.055 + .014 * sin(id));
    const pieces = detail ? Math.ceil(courseWidth * 2.45) : dressed ? 4 : 1;
    let x0 = -reach - .098;
    for (let k = 1; k <= pieces; k++) {
      const x1 = k === pieces ? reach + .098 : blend(-reach, reach, (k + random() * .32 - .16) / pieces);
      const shade = tint(0x655f58, .81 + random() * .43);
      const lip = projection * (.86 + random() * .26);
      const wobble = .037 * sin(id + k * 2.81 + side);
      const a = wall(x0, y + .09, -.023), c = wall(x1, y + .09, -.023);
      const p = wall(x0 + .012, y + .029 + wobble, lip), q = wall(x1, y + .036, lip - wobble);
      const l = wall(x0 + .023, y - .061 + wobble, lip - .023), r = wall(x1, y - .056, lip - .033 - wobble);
      b.quad(a, p, q, c, tint(shade, 1.38));
      b.quad(l, r, q, p, shade);
      b.quad(wall(x0, y - .018), wall(x1, y - .018), r, l, tint(shade, .52));
      if (detail) {
        b.quad(a, p, l, wall(x0, y - .018), tint(shade, .71));
        b.quad(c, q, r, wall(x1, y - .018), tint(shade, .73));
      }
      x0 = x1;
    }
  }
  const windows = length > 6.35 ? 3 : 2;
  for (let floor = 1; floor < floors; floor++) {
    const y0 = floor * pitch, y1 = y0 + pitch;
    const lo = y0 + .94, hi = y0 + (highland ? 1.71 : 1.81);
    const color = tint(shade, 1 + .027 * sin(id + 2 * floor));
    if (highland) {
      slate(y0 + .07, true);
      slate(y0 + .69, false);
      slate(y0 + 1.99, false);
    }
    course(y0, lo, color);
    course(hi, y1, color);
    let a = -half(lo), c = -half(hi);
    for (let k = 0; k < windows; k++) {
      const x = ((k + .5) / windows - .5) * half(hi) * 1.81;
      const width = highland ? .55 : .52 + .11 * sin(k + floor + id);
      const l = x - .5 * width;
      b.quad(wall(a, lo), wall(l, lo), wall(l, hi), wall(c, hi), color);
      opening(x, lo, hi, width, false, (floor + k * 2 + id + side) % 4 === 1);
      a = c = l + width;
    }
    b.quad(wall(a, lo), wall(half(lo), lo), wall(half(hi), hi), wall(c, hi), color);
    if (!highland && detail) {
      const beams = Math.round(length / .61);
      for (let k = 0; k < beams; k++) {
        const x = ((k + .5) / beams - .5) * half(y0) * 2;
        b.beam(wall(x, y0, -.04), wall(x + .019, y0 - .031, .108 + .23 * random()), .075, timber, 5, .057);
      }
    }
  }
  const line = half(top);
  if (highland) slate(top - .06, true);
  const height = (highland ? .49 : .58) + .113 * sin(id);
  const coping = highland ? quartz : tint(shade, 1.09);
  b.box(0, top + height * .5 - .015, edge - top * taper - .115, line * 2, height, .245, highland ? quartz : shade);
  b.box(0, top + height, edge - top * taper - .125, line * 2 + .072, .072, .31, coping);
  if (highland) {
    for (const sign of [-1, 1]) {
      const x = sign * (line - .27);
      const oz = edge - top * taper - .166;
      b.box(x, top + height + .17, oz, .54, .34, .33, coping);
      b.box(x, top + height + .393, oz, .29, .13, .32, 0xefe5d1);
    }
    if (dressed && close) {
      const count = Math.ceil(line * 2 / .553);
      for (let k = 0; k < count; k++) {
        const x0 = ((k + .5) / count - .5) * (2 * line - .49);
        const off = .126 + .009 * cos(k * 2.3 + id);
        const stone = k % 3 ? 0xe2d4b7 : 0xf2e4c8;
        b.quad(wall(x0 - .117, top + .188, off), wall(x0, top + .057, off),
          wall(x0 + .117, top + .188, off), wall(x0, top + .323, off), stone);
      }
      const x = (id % 2 ? -.66 : .66) * line;
      const z = edge - top * taper;
      b.box(x, top + .074, z + .395, .187, .134, .978, 0x75604c, .038, .118);
      b.box(x, top + .13, z + .414, .095, .056, .971, 0x49392b, .038, .118);
    }
  } else if (dressed) {
    const x = (id % 2 ? -1 : 1) * line * .74;
    b.box(x, top + .026, edge - top * taper + .22, .16, .112, .75, timber, 0, .086);
    b.box(x, top + .107, edge - top * taper + .27, .075, .044, .68, 0x38261d, 0, .086);
  }
}

// Each row has an authored footprint. Build the footing down through the
// lowest corner on slopes so the outer walls never hang above a terrace.
function house(b, site, id, highland, plateau) {
  const random = plateau?.random ?? b.rand;
  const [x, z, w, d, floors, yaw, door, lift = 0] = site;
  const close = Math.abs(x) < 15.6 && Math.abs(z) < 30;
  const ground = plateau?.level ?? b.ground(x, z);
  const floor = ground + lift;
  const corners = [];
  for (const a of [-w * .5, w * .5]) for (const c of [-d * .5, d * .5]) {
    corners.push(b.ground(x + cos(yaw) * a + sin(yaw) * c, z + cos(yaw) * c - sin(yaw) * a));
  }
  const depth = plateau ? .35 : Math.max(.23 + lift, floor - Math.min(...corners) + .67);
  const bright = .92 + random() * .15;
  const ochre = [0xb47d55, 0xb07349, 0xbf8258, 0xaf7754];
  const loam = [0xa58166, 0x937462, 0xa47758, 0xa07153, 0xb39475];
  const shade = tint(highland ? loam[id % loam.length] : ochre[id % ochre.length], bright);
  const stone = highland ? stoneBase[id % stoneBase.length] : tint(0x946246, bright);
  const taper = highland ? .071 + .019 * sin(id) : .014;
  const pitch = highland ? 2.54 : 2.75;
  const profile = { w, d, floors, pitch, taper, id, stone, shade, highland, close, random };
  b.group(x, floor, z, yaw, () => {
    if (!plateau) b.block(0, 0, w + .075, d + .075);
    b.box(0, -depth * .5, 0, w + .11, depth, d + .11, tint(stone, .81));
    if (Math.abs(x) < 14) b.shadow(0, .013 - lift, 0, w * .87, d * .86, .44);
    for (let side = 0; side < 4; side++) {
      b.group(0, 0, 0, side * Math.PI / 2, () => {
        const entrance = side === door;
        const dressed = entrance || side === 0 || (side === 3 && x > 0) || (side === 1 && x < 0);
        facade(b, profile, side, entrance, dressed);
        if (!entrance || !highland || lift < .11) return;
        const n = Math.ceil(lift / .19), edge = (side % 2 ? w : d) / 2;
        for (let k = 0; k < n; k++) {
          const drop = .186 * k;
          b.box(0, -(depth + drop) * .5, edge + .32 + .295 * k, 1.54, depth - drop, .33, tint(stone, k % 2 ? .97 : 1.16));
        }
        b.block(0, edge + .14 + .147 * n, 1.56, .32 + .295 * n);
      });
    }
    const top = pitch * floors;
    b.box(0, top - .075, 0, w - 2 * top * taper, .15, d - 2 * top * taper, tint(shade, .87));
  });
}

function mudQuarter(b) {
  // Two contiguous rows rise between the oasis and the east wall. A
  // covered lane crosses the block from the shard to the sandstone toe.
  [
    [9.33, 5.52, 4.88, 5.1, 2, -.09, 0],
    [9.86, .35, 5.41, 5.51, 2, -.1, 3],
    [10.35, -5.24, 5, 5.85, 1, -.048, 3],
    [10.88, -10.41, 4.81, 4.93, 2, -.18, 3],
    [18.69, 5.07, 5.81, 6.63, 2, -.11, 3],
    [18.78, -1.18, 5.46, 6.36, 3, .05, 3],
    [18.74, -7.02, 5.48, 5.53, 2, -.07, 3],
    [19.44, -11.85, 5.88, 4.51, 1, -.21, 3],
    [20.83, -6.01, 4.73, 4.68, 3, -.19, 0],
  ].forEach((site, id) => house(b, site, id, false));
  for (let i = 0; i < 8; i++) {
    const z = .32 + i * .52;
    const h = 4.86 + .026 * sin(i);
    b.beam([11.51, h, z], [16.2, h - .081, z], .116, 0x67432d, 7, .084);
  }
  for (let i = 0; i < 39; i++) {
    const x = 12.08 + i * .099;
    const h = 4.997 - .002 * i;
    b.beam([x, h, .18 + .071 * sin(i)], [x + .09, h, 4.12 + .16 * cos(i * 2)], .045,
      i % 3 ? 0x946441 : 0xb78657, 4);
  }
  // A stall shaded with strips of palm midrib and lit from a single hook.
  b.group(9.27, .01, 8.16, -.09, () => {
    for (const x of [-1.98, 1.98]) {
      b.beam([x, 0, 2.02], [x * 1.035, 2.59, 2.01], .075, 0x61412c, 7, .052);
      b.beam([x, 2.61, -.4], [x, 2.44, 2.29], .077, 0x68442e, 6);
      b.block(x, 2.02, .18, .18);
    }
    b.beam([-2.31, 2.43, 2.02], [2.36, 2.44, 2.01], .087, 0x68422d, 7);
    for (let i = -18; i <= 18; i++) {
      const x = i * .118;
      b.beam([x, 2.69, -.29], [x + .05, 2.592, 2.28 + .08 * b.rand()], .063, i % 2 ? 0x997145 : 0xb88b58, 5);
    }
    for (const sign of [-1, 1]) {
      const x = sign * 1.29;
      b.box(x, .29, 1.08, 1.11, .49, .57, 0x754b2b);
      b.box(x, .56, 1.08, 1.2, .076, .62, 0x9a6a40);
      b.block(x, 1.08, 1.14, .59);
      b.cyl(x, .69, 1.08, .33, .22, .19, 0xb37a42, 10);
      for (let k = 0; k < 19; k++) {
        const a = k * 2.4, r = .053 * Math.sqrt(k);
        b.rock(x + r * cos(a), .82 - r * .17, 1.08 + r * sin(a), .049, .058, .052,
          sign > 0 ? 0xd77c22 : 0x774327, 0, a);
      }
    }
  });
}

// The natural rock above the rear lane carries the lookout. A stair cut
// around its face descends onto the roofs, beyond the playable alley.
function lookout(b) {
  const x = 21.63, z = -10.11, top = 10.86;
  const rock = [
    [-.7, 3.28], [2.71, 3.15], [3.84, 3.22], [5.08, 3.48],
    [5.62, 3.19], [6.14, 3.58], [6.31, 3.73], [7.69, 3.51], [7.84, 3.06],
    [8.05, 3.41], [8.17, 3.59], [9.53, 3.36], [10.28, 3.07],
    [10.61, 3.05], [10.89, 2.81], [10.97, 0],
  ];
  b.relief(x, z, 37, rock.length - 1, 0xa96545, (u, v) => {
    const [h, r] = rock[Math.round(v * (rock.length - 1))];
    const a = TAU * u;
    const joint = Math.max(0, cos(6 * a + .12 * h + .39 * cos(5 * a))) ** 6;
    const run = r * (1 + .034 * sin(9 * a) + .059 * sin(3 * a - 3 * v) - .097 * joint);
    const ledge = .11 * sin(5 * a + .84) * run * .47;
    return [x + run * sin(a), h + ledge, z + run * cos(a), .84 - .52 * joint + .13 * sin(a * 11 + h)];
  });
  const stair = (i, d, h) => {
    const a = -.14 - .053 * i, r = 3.08 + d - .012 * i;
    return [x + r * sin(a), 5.84 + i * .181 + h, z + r * cos(a)];
  };
  for (let i = 0; i < 28; i++) {
    const stone = i % 3 ? 0xbb885d : 0xc9946c;
    b.quad(stair(i, -.71, 0), stair(i, .88, 0), stair(i + 1, .88, -.181), stair(i + 1, -.71, -.181), stone);
    b.quad(stair(i, -.71, -.19), stair(i, .88, -.19), stair(i, .88, 0), stair(i, -.71, 0), tint(stone, .74));
    b.quad(stair(i, .88, 0), stair(i, .88, -2.21), stair(i + 1, .88, -2.21), stair(i + 1, .88, -.181), tint(stone, .86));
    b.quad(stair(i, .88, .56), stair(i, .88, 0), stair(i + 1, .88, -.181), stair(i + 1, .88, .56), tint(stone, .91));
    b.quad(stair(i, .88, .56), stair(i, .59, .56), stair(i + 1, .59, .56), stair(i + 1, .88, .56), stone);
  }
  const r = randomSeed(56641);
  b.group(x, top, z, -.27, () => {
    b.box(0, -.07, 0, 5.48, .86, 4.34, 0x966347);
    b.box(-.46, .928, -.15, 3.99, 1.87, 3.99, 0xa96945);
    for (let k = 0; k < 4; k++) b.group(-.46, .08, -.15, k * Math.PI / 2, () => {
      const point = (t, y, out) => [t * (2.4 - y * .104), y, 2.4 - y * .104 + out];
      b.quad(point(-1, 0, 0), point(1, 0, 0), point(1, 3.41, 0), point(-1, 3.41, 0), 0x6a442d);
      const rungs = 14;
      for (let j = 0; j < rungs; j++) {
        const lo = j * .238, hi = lo + .24, n = 7 - (j % 3 === 0 ? 1 : 0);
        let a = -1;
        for (let i = 1; i <= n; i++) {
          const c = i === n ? 1 : (i + r() * .67 - .34) * 2 / n - 1;
          const lip = .014 + r() * .059;
          const tone = tint(0xb08359, .82 + .29 * r());
          b.quad(point(a, lo, lip), point(c, lo, lip), point(c, hi, lip), point(a, hi, lip), tone);
          a = c;
        }
      }
      b.box(0, 3.41, 2.021, 4.28, .17, .39, 0xe0bb88);
      for (let i = -2; i <= 2; i++) {
        const t = i * .36;
        const delta = .049;
        b.quad(point(t - delta, 1.91, .12), point(t + delta, 1.91, .12), point(t + delta * .89, 2.58, .12),
          point(t - delta * .89, 2.58, .12), 0x38291e);
        b.box(t * 2.13, 2.65, 2.203, .33, .135, .31, 0x996648);
      }
      b.box(-1.7, 3.667, 2.012, .64, .37, .36, 0xbb9167);
      b.box(-1.71, 3.905, 2.015, .65, .116, .42, 0xe0bb88);
    });
    b.box(-.46, 2.66, -.15, 4.1, .16, 4.1, 0x72513d);
  });
}

// Enclosed room spanning the narrow passage. It uses the existing palm
// beams as a floor and leaves the ground and clearance below unchanged.
function coveredLane(b) {
  b.group(13.96, 5.04, 2.04, -.03, () => {
    b.box(0, 1.42, 0, 4.37, 2.89, 3.61, 0xb47c52);
    b.box(0, 2.87, 0, 4.48, .12, 3.74, 0xd5996a);
    for (const sign of [1, -1]) b.group(0, 0, 0, sign > 0 ? 0 : Math.PI, () => {
      for (let i = -1; i <= 1; i++) {
        const dx = i * 1.18;
        b.box(dx, 1.52, 1.821, .58, .896, .078, 0x37271c);
        b.box(dx, 1.986, 1.883, .83, .119, .19, 0x6e402b);
        b.box(dx, 1.037, 1.841, .71, .081, .16, 0xcf9a68);
        for (let j = -2; j <= 2; j++) {
          b.box(dx + j * .107, 1.51, 1.874, .022, .884, .037, 0x926749);
        }
      }
      for (let j = -4; j <= 4; j++) {
        const x = j * .47;
        b.beam([x, 2.41, 1.78], [x + .008, 2.39, 2.01 + .061 * cos(j * 4.6)], .073, 0x533423, 5);
      }
      b.box(-1.15, 3.08, 1.712, 2.23, .37, .24, 0xc08859);
      b.box(.95, 3.17, 1.716, 1.93, .54, .24, 0xbf875b);
    });
  });
  b.group(9.27, .01, 8.16, -.09, () => {
    // The open reed screen and rope loops cast thin shadows on the stall.
    for (let i = -28; i <= 28; i++) {
      const x = i * .077, drop = .192 + .118 * sin(x * 7.24) ** 2 + .067 * cos(i);
      b.quad([x, 2.509, 2.187], [x + .074, 2.503, 2.184],
        [x + .068, 2.501 - drop, 2.203], [x - .015, 2.495 - drop, 2.204],
        i % 2 ? 0xbd8d51 : 0x89633c);
    }
    for (let k = 0; k < 5; k++) {
      const x = -1.68 + .18 * k;
      const top = 2.039 + .137 * sin(k * .99);
      b.beam([x, top, 1.78], [x, 2.59, 1.78], .009, 0x704833, 4);
      for (let i = 0; i < 11; i++) {
        b.rock(x + .054 * cos(i * 2.42), top - .037 * i, 1.78 + .051 * sin(i * 2.42),
          .052, .069, .049, i % 3 ? 0xad6336 : 0xd69743);
      }
    }
  });
}

function citrus(b, x, z, h) {
  const y = b.ground(x, z);
  b.beam([x, y - .071, z], [x + .06, y + h * .67, z], .076, 0x574332, 6, .044);
  b.block(x, z, .25, .25);
  b.shadow(x, y + .016, z, h * .57, h * .51, .41);
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4 + x;
    const tip = [x + h * .34 * cos(a), y + h * (.59 + .33 * b.rand()), z + h * .31 * sin(a)];
    b.beam([x, y + h * .39, z], tip, .029, 0x674730, 4, .009);
    for (let j = 0; j < 5; j++) {
      const dir = a + 2.41 * j;
      const p = [tip[0] + .18 * h * cos(dir), tip[1] + h * .126 * sin(3.74 * dir), tip[2] + .13 * h * sin(dir)];
      const r = h * (.21 + .049 * sin(1.31 * dir));
      b.leafSpray(p, dir, r, .73 * r, .39 + sin(dir), .137 * cos(a), 3, j % 2 ? 0x69883d : 0x547633);
      b.leafSpray(p, dir + 1.64, r * .77, r * .83, -.24, .063, 3, j % 2 ? 0x627d37 : 0x4e6231);
    }
    for (let j = 0; j < 3; j++) {
      const r = .041 + .036 * b.rand();
      b.rock(tip[0] + .24 * cos(j * 2 + a), tip[1] - .39 * b.rand(), tip[2] + .22 * sin(j * 2 + a),
        r, 1.1 * r, r, j === 2 ? 0xe2ab2a : 0xd77826);
    }
  }
}

function oasisRibbon(b) {
  // Lower citrus crowns and small herb beds sit beneath the date canopy.
  const palms = [
    [-9.87, 28.6, 6.62], [-11.27, 24.1, 5.61], [-9.04, 18.24, 6.77],
    [-5.83, 15.1, 5.52], [-9.47, 12.7, 4.71], [-12.7, 9.6, 6.14],
    [-7.14, 8.63, 6.48], [-4.68, 4.74, 5.96], [-11.34, 3.43, 5.83],
    [-15.47, 2.91, 7.87], [-8.47, 1.03, 7.21], [-5.89, -.41, 5.07],
    [-13.99, -2.44, 6.91], [-16.27, -6.75, 6.34], [-13.17, -8.02, 4.89],
    [-11.48, -13.57, 5.91], [-7.39, -30.75, 6.67], [-9.24, -34.37, 4.82],
    [13.8, 19.63, 6.4], [10.24, 15.64, 5.67], [5.46, 9.31, 5.08],
    [6.12, -1.84, 5.66], [6.44, -39.04, 5.91], [9.88, -41.37, 5.37],
  ];
  for (const [x, z, h] of palms) {
    const y = b.ground(x, z);
    b.palm(x, y, z, h);
    for (let i = 0; i < 8; i++) {
      const a = i * 2.41, r = .14 + .96 * b.rand();
      const tx = x + r * cos(a), tz = z + r * sin(a);
      b.grass(tx, b.ground(tx, tz), tz, .15 + .29 * b.rand(), i % 3 ? 0x698438 : 0x8c9145);
    }
  }
  for (const [x, z, h] of [[-8.42, 15.24, 2.12], [-10.89, 8.4, 2.15], [-6.47, 5.51, 1.86],
    [-12.83, .147, 2.81], [-14.55, -6.18, 2.31], [-8.88, -2.67, 1.96], [12.67, 17.47, 2.18]]) {
    citrus(b, x, z, h);
  }
  for (const [x, z, n, yaw] of [[-4.71, 10.41, 10, -.148], [-4.09, 1.17, 7, .05],
    [-9.71, 18.86, 6, -.078], [-6.18, -1.84, 7, -.023]]) {
    b.group(x, 0, z, yaw, () => {
      b.block(0, 0, .32, n * .46);
      for (let k = 0; k < n; k++) {
        const p = (k + .5 - n * .5) * .46;
        b.box(0, .106, p, .31, .26, .464, 0x936045);
        b.box(.018, .304, p, .29, .139 + .035 * b.rand(), .45, k % 2 ? 0xad744d : 0xc28955, .05 * sin(k));
        b.grass(-.47, .005, p, .32 + .11 * sin(k), 0x6d7a38);
        b.grass(-.91, .005, p, .37, 0x677138);
      }
    });
  }
}

// Broken sandstone fans settle along the wadi margin. Thin flakes have
// the colour of the bed beneath the dark weathered skin of the cliffs.
function wadiApron(b) {
  const r = randomSeed(271667);
  const sites = stories[b.index].flatMap(task => task.sites);
  const palette = [0x8b4b30, 0xae6c44, 0xc57a4d, 0xe7aa7a, 0x874730, 0x996043];
  const clear = (x, z) => sites.every(p => (p.x - x) ** 2 + (p.along + z) ** 2 > 1.64);
  for (const [cx, cz, w, d] of [
    [7.2, 30.2, 3.4, 2.2], [10.8, 26.8, 4, 3.5], [11.71, 21.14, 3.3, 3.9],
    [5.92, 17.4, 2.46, 3.03], [4.27, 12.63, 1.53, 2.38], [-6.32, 28.42, 3.24, 3.41],
    [-5.37, 24.95, 2.5, 2.39], [-3.57, 19.14, 1.43, 2.13], [-3.3, 8.47, 1.26, 2.07],
    [-6.68, -17.26, 3.16, 3.07], [5.72, -13.36, 3.25, 2.09], [-9.36, -26, 3.4, 6.53],
  ]) {
    for (let k = 0; k < 42; k++) {
      const angle = k * 2.399, radius = Math.sqrt(r());
      const x = cx + w * radius * cos(angle), z = cz + d * radius * sin(angle);
      if (!clear(x, z)) continue;
      const y = b.ground(x, z);
      const scale = k < 4 ? .18 + .22 * r() : .029 + .124 * r() ** 2;
      const hue = palette[Math.floor(r() * palette.length)];
      const turn = r() * TAU, slope = .19 * sin(turn);
      const corner = (u, v, rise) => [x + scale * (u * cos(turn) + v * sin(turn)),
        y + scale * (rise + u * slope), z + scale * (u * sin(turn) - v * cos(turn))];
      const a = corner(-.79, -.59, -.16), c = corner(.92, -.45, -.22);
      const e = corner(.68, .79, -.12), f = corner(-1.12, .48, -.22);
      const p = corner(-.84, -.27, .38), q = corner(.56, -.37, .31), t = corner(.21, .66, .36);
      b.tri(p, q, t, tint(hue, 1.24));
      b.quad(a, c, q, p, tint(hue, .81));
      b.quad(c, e, t, q, tint(hue, .92));
      b.quad(e, f, p, t, hue);
      b.tri(f, a, p, tint(hue, .74));
      if (scale > .18) b.shadow(x, y + .006, z, 1.42 * scale, scale, .28, turn);
    }
  }
}

// Shallow rows of herbs follow the base of the palm strip and turn away
// from the cairn. Their soil stays below the rider's step height.
function kitchenGardens(b) {
  const r = randomSeed(31661);
  for (const [cx, cz, length, yaw] of [[-6.27, 10.07, 4.66, -.15], [-5.61, 15.41, 5.56, -.19],
    [-8.85, 21.73, 6.48, -.08], [-10.94, 1.48, 5.23, .18], [-12.21, -8.04, 4.75, .028]]) {
    b.group(cx, b.ground(cx, cz), cz, yaw, () => {
      const steps = Math.ceil(length / .34);
      b.shadow(0, .01, 0, 1.65, length * .75, .52);
      for (let i = 0; i < steps; i++) {
        const z = length * ((i + .5) / steps - .5);
        b.box(.72 + .039 * sin(i), .061, z, .18, .139 + .059 * r(), .336,
          i % 3 ? 0xac794e : 0x986548, .11 * sin(i), .024, .14 * r());
        for (let row = -1; row <= 1; row++) {
          const x = row * .39 + .052 * sin(z * 7.2);
          const size = .164 + .146 * r();
          const hue = row ? 0x618543 : 0x73863b;
          const p = [x, size * .38, z];
          b.leafSpray(p, r() * TAU, size * 1.21, size, -.45, .19, 3, tint(hue, .73 + .43 * r()));
          b.leafSpray(p, r() * TAU, size, size * .89, .38, .22, 3, tint(hue, 1.14));
        }
      }
    });
  }
}

export function buildAlUla(b) {
  canyon(b, -1);
  canyon(b, 1);
  rockWindow(b);
  sandstoneSpurs(b);
  mudQuarter(b);
  coveredLane(b);
  lookout(b);
  oasisRibbon(b);
  desertFloor(b);
  wadiApron(b);
  kitchenGardens(b);
  starSight(b);
}

const crops = [0x859047, 0x8b7958, 0xb9a063, 0x778448, 0x6e7844, 0x95a25f];

// A stepped section of the hillside runs low on the west, high on the east.
// Use the same vertices for the wall head, planting bed and adjacent course.
// Narrow relief lines are split into weathered slabs only near the trail.
function retainingWall(b, a, c, lowA, lowC, cap, detail) {
  const point = (t, h, out) => [
    blend(a.x, c.x, t) - out,
    blend(blend(lowA, a.y, h), blend(lowC, c.y, h), t),
    blend(a.z, c.z, t),
  ];
  const rise = Math.max(.02, (a.y + c.y - lowA - lowC) * .5);
  const courses = Math.min(detail ? 6 : 3, Math.ceil(rise / .269));
  const pieces = detail ? 4 : 2;
  const foot = point(0, 0, -.013), back = point(1, 0, -.013);
  b.quad(foot, back, point(1, 1, -.013), point(0, 1, -.013), 0x4b4738);
  for (let row = 0; row < courses; row++) {
    const bottom = row / courses, top = (row + 1) / courses;
    let prev = 0;
    for (let i = 1; i <= pieces; i++) {
      const next = i === pieces ? 1 : (i + b.rand() * .49 - .245) / pieces;
      const depth = .025 + .063 * b.rand();
      const stone = tint(stoneBase[(i + row) % stoneBase.length], .88 + .23 * b.rand());
      b.quad(point(prev, bottom, depth), point(next, bottom, depth), point(next, top, depth),
        point(prev, top, depth), stone);
      if (detail && row < courses - 1) b.quad(point(prev, top, depth), point(next, top, depth),
        point(next, top, -.019), point(prev, top, -.019), tint(stone, 1.18));
      prev = next;
    }
  }
  if (!cap) return;
  const brim = (t, out, h) => {
    const p = point(t, 1, out);
    p[1] += h;
    return p;
  };
  for (let i = 0; i < pieces; i++) {
    const k = i / pieces, q = (i + 1) / pieces;
    const lip = .115 + b.rand() * .071, y = .057 + b.rand() * .051;
    const p = brim(k, lip, y), r = brim(q, lip, y - .017);
    const hue = tint(0x9c8c73, .84 + .25 * b.rand());
    b.quad(brim(k, lip, -.037), brim(q, lip, -.037), r, p, tint(hue, .72));
    b.quad(p, r, brim(q, -.24, y), brim(k, -.24, y), hue);
  }
}

function juniperStand(b, x, y, z, h, seed) {
  // A bent leader with overlapping fans keeps the softer outline of a
  // juniper on the far bank without repeating the foreground twig meshes.
  const lean = h * .093 * sin(seed);
  b.beam([x, y - .16, z], [x + lean, y + .77 * h, z], h * .035, 0x574336, 5, .039);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.41 + seed;
    const f = i / 8;
    const r = h * (.19 - .16 * f);
    const tip = [x + lean * f + cos(a) * r, y + h * (.32 + .58 * f), z + sin(a) * r];
    const width = (.32 - .17 * f) * h;
    const pine = i % 2 ? 0x3c5636 : 0x4e673f;
    b.leafSpray(tip, a, width, h * (.25 - .11 * f), .34 + .44 * sin(i + seed), .39, 0, pine);
    b.leafSpray(tip, a + 1.28, width * .7, h * (.21 - .068 * f), -.37, .27, 0, tint(pine, 1.15));
  }
}

function terraces(b, side, start, end) {
  const east = side > 0;
  const count = 6;
  const steps = Math.ceil((end - start) / 2.57);
  const edge = (k, z) => {
    const i = east ? k : count - k;
    const bend = .73 * sin(.128 * z + i * .34) + .41 * cos(.21 * z - .84 * i);
    return side * (15.19 + i * 4.46 + bend);
  };
  function profile(z) {
    const levels = [];
    for (let i = 0; i < count; i++) {
      const x = edge(i, z), far = edge(i + 1, z);
      const low = b.ground(x, z);
      const near = levels[i - 1]?.y ?? low - .52;
      const y = Math.max(near + .43, low + .22, b.ground(far, z) + .25,
        b.ground((x + far) * .5, z) + .22);
      levels.push({ x, far, y, z, low: near });
    }
    return levels;
  }
  const cuts = Array.from({ length: steps + 1 }, (_, i) => profile(blend(start, end, i / steps)));
  for (let i = 0; i < count; i++) {
    const near = east ? i < 2 : i >= 4;
    const orchard = (i + side) % 3 === 0;
    const hue = crops[(i + (east ? 2 : 0)) % crops.length];
    for (let j = 0; j < steps; j++) {
      const a = cuts[j][i], c = cuts[j + 1][i];
      const hueShift = .86 + .079 * cos(j * .94 - i * .81) + .11 * sin(j * .29);
      const bed = tint(hue, hueShift);
      const point = (p, f, h = 0) => [blend(p.x, p.far, f), p.y + h, p.z];
      const strip = (l, h, r, v, color) => b.quad(
        point(a, l, h), point(c, l, h), point(c, r, v), point(a, r, v), color);
      strip(0, 0, 1, 0, bed);
      retainingWall(b, a, c, a.low - .07, c.low - .07, true, near);
      if (i === count - 1) {
        const lowA = b.ground(a.far, a.z) - .62, lowC = b.ground(c.far, c.z) - .62;
        b.quad(point(a, 1), point(c, 1), [c.far, lowC, c.z], [a.far, lowA, a.z], 0x827159);
      }
      if (j === 0 || j === steps - 1) {
        const p = j === 0 ? a : c;
        b.quad(point(p, 0), point(p, 1), [p.far, b.ground(p.far, p.z) - .54, p.z],
          [p.x, b.ground(p.x, p.z) - .56, p.z], 0x756652);
      }
      // Leave a sheltered shelf for the homes above the western farms.
      const inhabited = side < 0 && a.z > -49 && a.z < -26 && i >= 2;
      if (inhabited) continue;
      if (orchard && j % 3 !== 1) {
        const [x, y, z] = point(a, .5 + .16 * cos(j));
        const h = .84 + .34 * sin(i * 2.64 + j);
        b.beam([x, y, z], [x, y + h, z], .061, 0x63503b, 4, .025);
        for (let k = 0; k < 5; k++) {
          const dir = j + k * 2.47;
          const tip = [x + .39 * h * cos(dir), y + h * (.97 + .123 * k), z + .39 * h * sin(dir)];
          b.leafSpray(tip, dir, h * .71, h * .58, .41 + .34 * sin(k), .19, 3,
            k % 2 ? 0x607c35 : 0x415b31);
        }
      } else if (!orchard) {
        for (let row = 0; row < 5; row++) {
          const f = row * .171 + .082;
          const h = .079 + .055 * sin(i * 1.2 + row);
          const color = tint(hue, .68 + b.rand() * .21);
          strip(f, .012, f + .071, h, color);
          strip(f + .071, h, f + .124, .011, tint(color, 1.31));
          if (near || (row + j) % 4 === 0) {
            const [x, y, z] = point(a, f + .052, h - .015);
            b.grass(x, y, z, .27 + .18 * b.rand(), tint(hue, 1.15));
          }
        }
      }
      if ((j + 5 * i) % 9 === 0 && i !== (east ? 0 : 5)) {
        const [x, y, z] = point(a, .29);
        juniperStand(b, x, y, z, 2.1 + 2.43 * b.rand(), j + i * 3);
      }
    }
  }
  b.block(side * 27.13, (start + end) / 2, 26.37, end - start + .15);
  return (x, z) => {
    const f = (z - start) / (end - start) * steps;
    const j = Math.max(0, Math.min(steps - 1, Math.floor(f)));
    const level = row => (row.find(p => x <= p.far) ?? row.at(-1)).y;
    return blend(level(cuts[j]), level(cuts[j + 1]), f - j);
  };
}

// Behind the village the slope is cut into broad, irregular ledges. The
// flank rejoins the regional terrain before the distant skyline and turns
// down towards the pass, keeping the sea-to-mountain approach open.
function villageBackslope(b) {
  const shelf = [
    [30.5, -3.9], [31.6, -.64], [32.8, 1.52], [33.9, 2.84], [35.2, 3.48],
    [35.4, 4.71], [35.8, 5.24], [37.6, 6.16], [38.2, 6.37], [38.8, 7.46],
    [39.4, 7.71], [41.4, 7.93], [42.7, 7.71], [44.6, 7.81], [46.6, 6.12],
    [49.4, 5.12], [52.2, 1.18], [55.1, -2.6],
  ];
  const n = 113;
  const ridge = (u, v) => {
    const j = Math.round((shelf.length - 1) * v);
    const [span, rise] = shelf[j];
    const z = blend(-62, 41, u);
    const p = .124 * z + .42 * sin(.32 * z);
    const ridge = ease(-62, -33, z) * ease(41, 1, z);
    const crag = sin(1.63 * z + v) * .24 + .31 * sin(z * .93 + 3.16 * v);
    const x = span + 1.56 * sin(p) + .54 * cos(1.68 * p + v) + crag;
    const y = b.ground(x, z) + (rise + crag + 1.14 * cos(p * 2.11)) * ridge - 1.96 * (1 - ridge);
    return [x, y, z, .74 + .14 * sin(p + v) + .23 * crag + (j % 3 === 1 ? -.11 : .08)];
  };
  b.relief(39, -14, n, shelf.length - 1, 0x766756, ridge);
  for (let i = 14; i < 95; i++) {
    if (sin(.55 * i) + cos(.14 * i) < -.42) continue;
    const row = [4, 6, 9, 11, 12][i % 5];
    const [x, y, z] = ridge(i / n, row / (shelf.length - 1));
    juniperStand(b, x, y, z, 1.57 + 2.86 * b.rand(), i);
  }
  b.block(36.8, -12.38, 9.64, 52.04);
}

// A return in the west slope brings the face of the dry-stone terraces
// into view from the saddle. Coordinates run round one contour. Each
// flight is narrower than the previous one and carries a planted level.
const shelfPlan = [
  [-5.81, .71], [-5.83, 3.81], [-6.38, 6.47], [-7.62, 8.45],
  [-10.24, 9.16], [-13.97, 10.19], [-17.64, 10.43], [-21.51, 8.11],
  [-22.75, 5.21], [-22.95, .37], [-21.54, -4.38], [-19.6, -6.82],
  [-16.15, -6.63], [-14.3, -3.42], [-12.3, -2.41], [-10.12, -2.14],
  [-7.71, -2.28], [-6.12, -1.46],
];

function stoneRiser(b, a, c, r) {
  const dx = c.x - a.x, dz = c.z - a.z;
  const length = Math.hypot(dx, dz);
  const nx = dz / length, nz = -dx / length;
  const close = a.x > -16.79 || c.x > -16.79;
  const at = (t, f, reach) => {
    const top = blend(a.y, c.y, t);
    const foot = blend(a.low, c.low, t);
    const lip = (1 - f) * .12 + reach;
    return [a.x + dx * t + lip * nx, blend(foot, top, f), a.z + dz * t + lip * nz];
  };
  const courses = Math.min(close ? 6 : 3, Math.ceil((c.y - c.low + a.y - a.low) / .58));
  const n = Math.ceil(length / (close ? .615 : 1.21));
  b.quad(at(0, 0, -.05), at(1, 0, -.05), at(1, 1, -.05), at(0, 1, -.05), 0x393932);
  for (let j = 0; j < courses; j++) {
    const f = j / courses, g = (j + 1) / courses;
    let prev = 0;
    for (let i = 1; i <= n; i++) {
      const next = i === n ? 1 : (i + (r() - .5) * .58) / n;
      const stone = tint(stoneBase[Math.floor(r() * stoneBase.length)], .77 + .47 * r());
      const outslope = .048 + .09 * r();
      if (close) {
        const chip = .145 * r();
        const tilt = .129 * (r() - .5);
        b.patch(a.x, a.z, 3, 2, stone, (u, v) => {
          const side = u === 0 || u === 1;
          const corner = v !== .5 && side;
          const lip = side ? -.019 : outslope + (v - .4) * tilt;
          const t = blend(prev, next, corner ? blend(1 - u, .5, chip) : 1 - u);
          const k = blend(v, .5, corner ? .21 : .02) + (u - .5) * tilt;
          const p = at(t, blend(f, g, k), lip);
          return [...p, (.59 + .63 * v) * (side ? .74 : 1.07)];
        });
      } else {
        b.quad(at(prev, f, outslope), at(next, f, outslope), at(next, g, outslope), at(prev, g, outslope), stone);
      }
      prev = next;
    }
  }
  const edge = (t, h, reach) => {
    const q = at(t, 1, reach);
    q[1] += h;
    return q;
  };
  for (let j = 0; j < n; j++) {
    const l = j / n, h = (j + 1) / n;
    const lip = .139 + .052 * r(), height = .072 + .062 * r();
    const p = edge(l, height, lip), q = edge(h, height - .018, lip + .019);
    const slate = tint(0xa29780, .79 + .34 * r());
    b.quad(edge(l, -.037, lip), edge(h, -.039, lip), q, p, tint(slate, .68));
    b.quad(p, q, edge(h, height, -.331), edge(l, height, -.333), slate);
  }
}

// Furrows follow the curved wall on each level. A row of orchard trees
// sits above the dark leaf vegetables, with ripening grain on the sunnier lip.
function plantShelf(b, a, c, p, q, level, r) {
  const section = (s, t) => [
    blend(blend(a.x, c.x, s), blend(p.x, q.x, s), t),
    blend(a.y, c.y, s),
    blend(blend(a.z, c.z, s), blend(p.z, q.z, s), t),
  ];
  const length = Math.hypot(c.x - a.x, c.z - a.z);
  const close = a.x > -18.4 || c.x > -18.4;
  const garden = level === 1;
  const harvest = level === 2;
  const green = garden ? 0x5b7833 : harvest ? 0xb5a454 : 0x778740;
  const earth = garden ? 0x63533e : harvest ? 0x988051 : 0x7f723f;
  b.quad(section(0, 0), section(0, 1), section(1, 1), section(1, 0), earth);
  if (!close || a.z > 8.3 && c.x < -13) return;
  for (let i = 0; i < (garden ? 1 : 3); i++) {
    const t = garden ? .49 : .212 + i * .27;
    const [x, y, z] = section(.5, t);
    b.patch(x, z, 3, 2, tint(earth, .88 + r() * .24), (u, v) => {
      const p = section(u, t + (v - .5) * .211);
      p[1] += v === .5 ? .088 + .028 * r() : .003;
      return [...p, .71 + v * .38];
    });
    const n = Math.ceil(length * (garden ? .83 : harvest ? 4.6 : 3.3));
    for (let k = 0; k < n; k++) {
      const [x, y, z] = section((k + .25 + .51 * r()) / n, t + (r() - .5) * .106);
      if (Math.abs(x - (-13.47 + .352 * z)) < .65 && z > 3.62) continue;
      const dir = TAU * r();
      if (garden) {
        const h = .42 + .37 * r();
        b.beam([x, y, z], [x + .044, y + h, z], .034, 0x584331, 4, .016);
        for (let j = 0; j < 9; j++) {
          const a = dir + j * 2.399;
          const p = [x + .244 * cos(a), y + h * (.89 + .051 * j), z + .244 * sin(a)];
          b.leafSpray(p, a, .36 + .127 * r(), .339, .28 + .53 * sin(a), .193, 3,
            j % 2 ? 0x596f33 : 0x476033);
        }
      } else if (harvest) {
        const h = .309 + .269 * r();
        for (let j = 0; j < 3; j++) {
          const a = dir + j * 2.399;
          const u = cos(a), v = sin(a);
          const head = [x + .171 * u, y + h, z + .171 * v];
          const hue = j ? 0x9b9446 : 0xc1a353;
          b.tri([x + .045 * v, y + .042, z - .045 * u], [x - .045 * v, y + .042, z + .045 * u], head, hue);
          b.tri([head[0] - .06, head[1] - .061, head[2]], [head[0] + .024, head[1] - .03, head[2] + .021],
            [head[0] + .039, head[1] + .134, head[2] + .018], 0xd9b86d);
        }
      } else {
        const size = .147 + .13 * r();
        const p = [x, y + size * .78, z];
        b.leafSpray(p, dir, size * 1.51, size, .27, .29, 3, tint(green, .69 + .38 * r()));
        b.leafSpray(p, dir + 1.55, size * 1.44, size, -.47, .1, 3, tint(green, 1.19));
      }
    }
  }
}

function westFarm(b) {
  const r = randomSeed(779135);
  const levels = [[1, 1, 1.06], [.76, .79, 2.066], [.551, .626, 3.122], [.362, .48, 4.191]];
  const center = [-13.47, .29];
  const edges = [];
  for (const [sx, sz, height] of levels) {
    const loop = shelfPlan.map(([px, pz], i) => {
      const x = blend(center[0], px, sx) + .08 * sin(1.73 * i + height);
      const z = blend(center[1], pz, sz) + .09 * cos(2.1 * i + height);
      const y = height + .055 * cos(1.19 * i + height);
      const low = edges.length ? edges.at(-1)[i].y - .044 : Math.min(-.15, b.ground(x, z) - .48);
      return {x, y, z, low};
    });
    edges.push(loop);
  }
  for (let j = 0; j < edges.length; j++) {
    const loop = edges[j], upper = edges[j + 1];
    for (let i = 0; i < loop.length; i++) {
      const k = (i + 1) % loop.length;
      const a = loop[i], c = loop[k];
      stoneRiser(b, a, c, r);
      if (upper) plantShelf(b, a, c, upper[i], upper[k], j, r);
      else b.tri([a.x, a.y, a.z], [center[0], 4.19, center[1]], [c.x, c.y, c.z], 0x8c7e4f);
    }
    // A narrow flight between crop rows reaches each successive shelf.
    const a = loop[4], foot = edges[j - 1]?.[4] ?? {x:-9.74, y:-.05, z:10.71};
    const dx = a.x - foot.x, dz = a.z - foot.z;
    const count = 7, d = Math.hypot(dx, dz) / count;
    b.group(foot.x, foot.y, foot.z, Math.atan2(dx, dz), () => {
      for (let k = 0; k < count; k++) {
        const height = (a.y - foot.y) * ((k + 1) / count);
        b.box(0, height * .5, (k + .5) * d, .91 - .036 * r(), height, d + .015,
          stoneBase[(k + j) % stoneBase.length], .016 * sin(k));
      }
    });
  }
  // The compact storehouse stands on the plateau above the fields.
  house(b, [-13.36, 1.55, 4.03, 3.73, 2, .29, 0], 18, true, {level:4.19, random:r});
  for (const [i, j, h] of [[6, 1, 4.12], [8, 2, 4.77], [9, 1, 4.52], [10, 2, 6.34],
    [11, 1, 4.65], [12, 1, 5.79], [13, 1, 3.41], [14, 2, 2.82], [15, 1, 3.82]]) {
    const a = edges[j][i], c = edges[j + 1][i];
    const x = (a.x + c.x) * .5, z = (a.z + c.z) * .5;
    juniperStand(b, x, a.y, z, h, i);
  }
  // Match the planted edge. The gaps beside the post and the basket
  // continue around the north and south ends of this spur.
  b.block(-10.97, 3.07, 6.97, 10.92);
  b.block(-6.876, 2.63, 2.31, 7.77);
  b.block(-11.33, 8.23, 6.49, 1.91, .306);
  b.block(-9.98, 9.97, .98, 1.71, .325);
}

function farmWall(b) {
  // Gaps in the low garden boundary let a rider turn towards the hive
  // stand or follow the row of fruit trees from either side.
  for (const [x, z, yaw, n] of [[11.77, 5.87, .32, 3], [12.86, 14.61, -.17, 4], [11.22, 26.58, .12, 5]]) {
    b.group(x, b.ground(x, z), z, yaw, () => {
      const right = n * .5;
      b.block(0, 0, .43, n * 1.43);
      for (let i = 0; i < n; i++) {
        const start = (i - right) * 1.43;
        const edge = k => ({ x: -.18, y: .62 + .062 * sin(4.37 * k), z: start + 1.43 * (k - i) });
        const a = edge(i), c = edge(i + 1);
        b.box(0, .261, start + .715, .35, .595, 1.43, 0x6e6556);
        retainingWall(b, a, c, -.04, -.04, true, true);
        for (let k = 0; k < 5; k++) {
          const pz = start + .14 + k * .271;
          const px = -.39 - .14 * sin(k * .24 + i);
          const h = .12 + .16 * (.5 + .5 * sin(pz * 3.27));
          b.leafSpray([px, h * .67, pz], pz, h, h * .95, -.23, .12, 3, 0x647538);
          b.leafSpray([px + .058, h, pz], 1.34 + pz, h * .79, h * .91, .17, .23, 3, 0x8b9046);
        }
      }
      for (const sign of [-1, 1]) {
        const pz = sign * right * 1.43;
        for (let k = 0; k < 5; k++) {
          const z = pz + sign * (.078 + .094 * k);
          const x = .118 * sin(3.08 * z);
          const r = .227 - .029 * k;
          b.stone(x, .062, z, r, .78 * r, 1.2 * r, stoneBase[k], 0, z);
          b.shadow(x, .009, z, r * 1.5, r * 1.46, .25);
        }
      }
    });
  }
}

function highlandVillage(b) {
  const west = terraces(b, -1, -53, 42);
  terraces(b, 1, -55.7, -36.4);
  terraces(b, 1, 9.4, 43.5);
  villageBackslope(b);
  farmWall(b);
  [
    [9.41, -6.41, 6.66, 6.55, 3, -.22, 3],
    [16.47, -7.38, 6.63, 6.23, 3, -.14, 0, .74],
    [9.38, -13.38, 6.34, 5.67, 2, -.02, 3],
    [16.01, -14.54, 6.21, 6.62, 4, -.12, 3, .91],
    [23.37, -13.71, 7.42, 6.43, 3, -.17, 0, 1.36],
    [23.67, -5.6, 5.77, 6.18, 2, -.25, 0, .71],
    [10.68, -26.11, 6.62, 5.73, 2, -.06, 3],
    [17.64, -28.37, 6.73, 5.51, 3, -.11, 0, .56],
    [23.64, -31.96, 5.81, 5.74, 2, -.08, 0, .69],
    [28.18, -23.64, 5.77, 6.82, 4, -.29, 3, 1.42],
    [29.25, -8.67, 5.35, 5.78, 3, -.34, 0, .73],
    [25.21, 3.18, 6.18, 6.11, 3, -.28, 3, .85],
    [18.39, 4.14, 5.61, 5.6, 2, -.25, 3, .62],
  ].forEach((site, i) => house(b, site, i, true));
  [
    [-20.73, -37.76, 5.8, 5.42, 2, .23, 1],
    [-26.9, -39.71, 6.04, 5.23, 3, .16, 0],
    [-26.71, -33.87, 5.54, 5.62, 2, .08, 1],
    [-21.3, -44.7, 5.37, 5.7, 3, .27, 1],
  ].forEach((site, i) => {
    const [x, z] = site;
    const lift = Math.max(.14, west(x + 1.4, z) - b.ground(x, z) + .18);
    house(b, [...site, lift], 13 + i, true);
  });
}

// Fork the woody spray first. Small curved fans at different inclinations
// leave gaps within the crown and break the silhouette at the flower tips.
function highlandSpray(b, base, angle, size, rise, palette, seed, blossom) {
  const c = cos(angle), s = sin(angle);
  const point = (u, v, lift) => [
    base[0] + size * (u * c - v * s),
    base[1] + size * (rise * u + lift + .097 * sin(3.14 * u)),
    base[2] + size * (u * s + v * c),
  ];
  const lean = sin(seed * 3.21 + angle);
  const pine = rise > .38 && !blossom;
  const kind = pine ? 0 : 3;
  const stem = point(.41, .05 * lean, .043);
  const tip = point(.92, .17 * lean, .081);
  twig(b, base, tip, size * .018, 0x54453b);
  twig(b, stem, point(.63, -.34, -.063), size * .009, 0x684d39);
  if (blossom) {
    // Jacaranda racemes form above the spreading, fern-like leaflets.
    twig(b, stem, point(.72, .32, .115), size * .011, 0x70533b);
    b.leafSpray(stem, angle, .42 * size, .225 * size,
      .98 + .32 * lean, rise * .66, 3, seed % 3 ? 0x49632d : 0x617744);
    for (let i = 0; i < 6; i++) {
      const side = i % 2 ? 1 : -1;
      const wave = sin(seed + i * 7.47);
      const extent = .254 + .072 * wave + .057 * (1 + lean);
      const u = .34 + i * .119 + .072 * wave;
      const spread = side * (.322 - .193 * u + .087 * wave);
      const p = point(u, spread, .067 + .116 * wave + .06 * lean * side);
      const hue = palette[(i < 2 ? 0 : i < 4 ? 1 : 2) + (wave > -.2 ? 1 : 0) + (lean > .43 ? 1 : 0)];
      b.leafSpray(p, angle + .75 * side + .56 * wave, size * extent,
        size * (.162 + .051 * lean), .34 + .88 * wave, .22 + .19 * lean, 1, hue);
      if (i % 2) b.leafSpray(p, angle + 1.24, size * .203, size * .157, -.82 + .63 * wave, .076, 1, hue);
    }
  } else {
    for (let i = 0; i < 4; i++) {
      const side = i % 2 ? 1 : -1;
      const u = .24 + .195 * i;
      const wave = cos(seed + 4.27 * i);
      const p = point(u, side * (.2 + .078 * wave), .055 * lean + .06 * side);
      b.leafSpray(p, angle + side * .58 + .37 * wave, size * (.49 + .13 * wave),
        size * (pine ? .41 : .28), .73 + .78 * wave, rise * .68, kind, palette[i]);
    }
  }
}

// Only three faces are needed for a fine twig that ends in a spray.
function twig(b, a, tip, radius, wood) {
  const dx = tip[0] - a[0], dz = tip[2] - a[2], dy = tip[1] - a[1];
  const length = Math.hypot(dx, dy, dz), horizontal = Math.hypot(dx, dz);
  const ux = dz / horizontal, uz = -dx / horizontal;
  const point = (u, v) => [
    a[0] + radius * (u * ux - v * uz * dy / length),
    a[1] - radius * v * horizontal / length,
    a[2] + radius * (u * uz + v * ux * dy / length),
  ];
  const p = point(1, 0), q = point(-.5, .866), r = point(-.5, -.866);
  b.tri(p, q, tip, wood);
  b.tri(q, r, tip, wood);
  b.tri(r, p, tip, wood);
}

// Trace an unbroken bark surface around the bent leader. The fluted base
// narrows quickly above the roots before tapering into the upper branches.
function leader(b, stem, h, phase, wood, close) {
  b.patch(0, 0, close ? 12 : 8, 6, wood, (u, v) => {
    const i = Math.round(6 * v);
    const p = stem[Math.min(i, 5)];
    const a = u * TAU + .18 * v + phase;
    const grooves = cos(a * 5 + .4 * sin(3 * a) + v * 1.7);
    const spread = i === 0 ? .05 + .014 * grooves : .036 - i * .0057;
    const r = h * spread * (1 + .098 * grooves + .12 * sin(3 * a + v));
    return [p[0] + r * sin(a), p[1] + (i === 6 ? h * .048 : 0),
      p[2] + r * cos(a), .56 + .31 * v + .27 * grooves + .11 * cos(3 * a + v * 2)];
  });
  if (close) {
    for (let i = 0; i < 5; i++) {
      const a = i * TAU / 5 + phase;
      const foot = [stem[1][0] * .25, h * .018, stem[1][2] * .25];
      twig(b, foot, [h * .091 * sin(a), -.026, h * .091 * cos(a)], .024 * h, wood);
    }
    b.shadow(0, .012, 0, .103 * h, .097 * h, .53);
  }
}

function bough(b, base, elbow, radius, phase, wood) {
  const dx = elbow[0] - base[0], dy = elbow[1] - base[1], dz = elbow[2] - base[2];
  const length = Math.hypot(dx, dy, dz);
  const w = Math.hypot(dx, dz);
  const c = dx / w, s = dz / w;
  b.patch(base[0], base[2], 6, 3, wood, (u, v) => {
    const a = u * TAU + phase + .28 * v;
    const r = radius * (1.14 - .61 * v) * (1 + .087 * sin(3 * a + phase));
    const bow = v * (1 - v) * length;
    const out = r * sin(a) + bow * (.13 * sin(phase));
    const lift = r * cos(a) + bow * (.18 + .15 * cos(phase));
    return [base[0] + v * dx - s * out - c * dy / length * lift,
      base[1] + v * dy + w / length * lift,
      base[2] + v * dz + c * out - s * dy / length * lift,
      .86 + .21 * cos(3 * a + phase) + .18 * cos(a)];
  });
}

function highlandTree(b, x, z, height, flowering = false, ground = b.ground(x, z)) {
  const close = Math.abs(z) < 28 && Math.abs(x) < 13;
  const foliage = flowering
    ? [0x765082, 0x9263a6, 0x9f74b8, 0xb08aca, 0xc89ede]
    : [0x234437, 0x32553b, 0x426844, 0x567d47, 0x789252];
  const interior = [0x263e2e, 0x384e38, 0x4a673e, 0x5d7747, 0x869343];
  const wood = flowering ? 0x67463c : 0x674433;
  const count = flowering ? 13 : close ? 7 : 6;
  const turn = TAU * b.rand();
  b.group(x, ground, z, turn, () => {
    const h = height;
    const stem = [[0, -.12, 0]];
    const lean = .043 + .064 * cos(turn * 4);
    // The first crown fans out above the field stair, away from the lane.
    const hillside = flowering && x < 0 && z > 10;
    for (let i = 1; i <= 5; i++) {
      const u = i / 5;
      const point = [h * (u * lean + .026 * sin(i * 2.13)), h * (flowering ? .71 : .85) * u,
        h * (.041 * sin(i * 1.65 + turn) + .034 * u)];
      if (hillside) {
        point[0] -= 1.43 * cos(turn) * u;
        point[2] -= 1.43 * sin(turn) * u;
      }
      stem.push(point);
    }
    leader(b, stem, h, turn, wood, close);
    // Short sprays follow the actual bends of the juniper's leader to
    // connect the lower boughs to the crown, even from the side.
    if (!flowering) {
      for (let j=0;j<14;j++) {
        const u=j/13, dir=j*2.398+turn;
        const t=1.1+u*3.88, index=Math.floor(t), f=t-index;
        const p=stem[index].map((a,k)=>a+(stem[index+1][k]-a)*f);
        const w=h*(.196-.095*u)*(.91+.18*cos(dir));
        const m=[p[0]+.37*w*cos(dir),p[1]+w*.13,p[2]+.37*w*sin(dir)];
        b.leafSpray(m,dir,w,.87*w,.3+.45*sin(dir),.46,0,foliage[2+j%2]);
        b.leafSpray(m,dir+1.41,.85*w,w,-.26,.09,0,foliage[2]);
      }
    }
    // Jacarandas divide low and spread. Junipers keep a tall leader with
    // successively shorter, upward-sweeping boughs around it.
    for (let i = 0; i < count; i++) {
      const u = i / (count - 1), phase = b.rand();
      const angle = i * 2.4 + .66 * phase;
      const base = stem[1 + Math.floor(3.98 * u)];
      const reach = h * (flowering ? .42 - .21 * u * u : .21 - .143 * u) * (.85 + .34 * phase) * (hillside ? .84 : 1);
      const tipY = h * (flowering ? .57 + .24 * u + .067 * sin(i + turn) : .29 + .54 * u) + h * .086 * phase;
      const along = (f, yaw, rise) => [base[0] + reach * f * cos(yaw), rise,
        base[2] + reach * f * sin(yaw)];
      const elbow = along(.52 + phase * .119, angle + .38 * sin(i + turn),
        base[1] + (tipY - base[1]) * (flowering ? .58 + phase * .19 : .22));
      const fork = along(.88, angle, tipY);
      const r = h * (flowering ? .021 : .014) * (1 - .51 * u);
      if (close && flowering) bough(b, base, elbow, r, angle, wood);
      else b.beam(base, elbow, r, wood, 5, r * .61);
      twig(b, elbow, fork, r * .79, wood);
      const secondary = along(.93, angle + .49, tipY - h * .061);
      twig(b, elbow, secondary, r * .61, wood);
      const size = h * (flowering ? .27 : .234 - .091 * u);
      b.leafSpray(elbow, angle, size * .39, size * .32, .74 + .36 * sin(i), u * .31, flowering ? 3 : 0, interior[2]);
      if (!flowering) b.leafSpray(base,angle+.31,size*.63,size*.79,.26,.07,0,foliage[2]);
      const branches = flowering ? 5 : close ? 4 : 3;
      for (let j = 0; j < branches; j++) {
        const origin = j === 0 ? elbow : j < 3 ? fork : secondary;
        const dir = angle + [-.6, -.82, .17, .72, 1.95][j] + phase * .27;
        const lift = flowering ? .057 + .27 * phase : .41 + u * .44;
        const bloom = flowering && (j === 0 ? i % 4 === 1 : (i + 3 * j) % 6 > 1);
        const paint = !bloom && (flowering || j === 0) ? interior : foliage;
        highlandSpray(b, origin, dir, size * (.86 + .19 * cos(j * 6.7 + i)), lift, paint, i * 5 + j + turn, bloom);
      }
    }
    for (let i = 0; i < 4; i++) {
      highlandSpray(b, stem[5], i * 2.39, h * (flowering ? .24 : .113),
        flowering ? .53 : 1.21, foliage, i + turn, flowering);
    }
    if (flowering) {
      for (let i = 0; i < 76; i++) {
        const distance = height * .55 * b.rand(), angle = TAU * b.rand();
        const x = distance * cos(angle), z = distance * sin(angle);
        const y = .018 + .014 * b.rand();
        b.tri([x, y, z], [x + .018, y + .012, z + .064], [x + .068, y, z + .02], foliage[i % 5]);
      }
    }
    b.shadow(0, .024, 0, height * .36, height * .29, .33);
    b.block(0, 0, height * .082, height * .082);
  });
}



const paint = [0xb34630, 0x246a74, 0xd6982d, 0x335788, 0x438056];

// A shaded guest room open towards the path. The geometric Al-Qatt motifs
// sit on white plaster on the inner wall, behind the timber posts.
function guestRoom(b) {
  b.group(6.25, 0, -.6, -.36, () => {
    b.shadow(0, .02, 0, 4.4, 3.5, .34);
    b.block(0, 0, 5, 3.3);
    b.box(0, .15, 0, 5.2, .3, 3.6, 0x716052);
    b.box(0, .08, 1.97, 3.4, .17, .5, 0xaa9075);
    b.box(0, 1.62, -1.41, 5.1, 2.7, .31, 0xffedcd);
    // On the sheltered ends of the stone plinth, earthen jars sit beside
    // the shaded seating without encroaching on the chimes in the road.
    for (const [x, z, r, color] of [[-1.91, 1.23, .217, 0x9e5838], [1.88, 1.31, .18, 0xa8633e]]) {
      b.shadow(x, .335, z, r * 1.57, r * 1.41, .48);
      b.cyl(x, .35 + .63 * r, z, r, .69 * r, r * 1.28, color, 14);
      b.cyl(x, .35 + 1.64 * r, z, .43 * r, r, .74 * r, color, 14);
      b.cyl(x, .35 + 2.18 * r, z, .42 * r, .43 * r, .38 * r, tint(color, .88), 12);
      b.cyl(x, .35 + 2.42 * r, z, .53 * r, .48 * r, .116 * r, tint(color, 1.24), 12);
      b.cyl(x, .35 + 2.481 * r, z, .394 * r, .394 * r, .005, 0x38241d, 12);
      for (const height of [1.14, 1.24]) b.cyl(x, .35 + height * r, z, r, r, .048 * r, 0xd5b779, 14);
    }
    for (const x of [-2.32, 2.32]) {
      b.box(x, 1.64, 1.46, .2, 2.68, .2, 0x73412b);
      b.box(x, 2.73, 1.46, .46, .16, .31, 0x975630);
      b.box(x, .44, 1.46, .34, .29, .35, 0xcdba9e);
      b.box(x, 1.6, -.08, .23, 2.6, 2.78, 0x8e7560);
    }
    b.box(0, 2.93, .03, 5.46, .23, 3.92, 0x584233);
    b.box(0, 3.12, .02, 5.36, .16, 3.91, 0xb89064);
    b.box(0, 3.31, .02, 5.28, .24, 3.83, 0xaa7c55);
    b.box(0, 3.46, .02, 5.43, .097, 3.98, 0x756359);
    for (let k = -3; k <= 3; k++) {
      b.box(k * .79, 3.526, 1.88, .784, .073, .35, k % 2 ? 0x826d58 : 0x94846f, .017 * sin(k));
    }
    for (const sign of [-1, 1]) {
      const x = sign * 2.32;
      b.beam([x, 2.18, 1.46], [x - .54 * sign, 2.75, 1.46], .066, 0x73452b, 6);
      b.box(x, .99, 1.471, .224, .14, .248, 0x693b27);
      b.box(x, 2.24, 1.471, .224, .107, .248, 0xab8041);
      b.box(x, 2.32, 1.471, .229, .04, .256, 0xa85438);
    }
    b.beam([-2.46, 2.713, 1.462], [2.46, 2.73, 1.462], .121, 0x68422d, 8);
    b.cyl(-1.6, 2.42, 1.46, .021, .11, .167, 0x523716, 6);
    b.cyl(-1.6, 2.23, 1.46, .092, .077, .22, 0xd4944b, 6);
    b.cyl(-1.6, 2.08, 1.46, .117, .054, .089, 0x4e361c, 6);
    b.beam([-1.6, 2.47, 1.46], [-1.6, 2.68, 1.46], .014, 0x39291d, 4);
    b.nightLamp(-1.6, 2.23, 1.56, 1.74, true);
    for (let i = 0; i < 13; i++) b.box((i - 6) * .4, 2.79, .16, .13, .14, 3.99, 0x8e5438);
    const plane = (x, y) => [x, y, -1.232];
    for (const [y, h, color] of [[.86,.05,0x26444f], [.96,.08,0xcb472a], [1.31,.04,0x393436],
      [1.89,.07,0x275748], [1.97,.04,0xe1a43b], [2.14,.04,0x245669]]) {
      b.box(0, y, -1.244, 4.46, h, .015, color);
    }
    for (let i = 0; i < 12; i++) {
      const x = (i - 5.5) * .368;
      b.tri(plane(x - .182, 1.36), plane(x + .182, 1.36), plane(x, 1.85), paint[i % 5]);
      b.tri([x - .102, 1.38, -1.212], [x + .102, 1.38, -1.212], [x, 1.65, -1.212], 0xf8d9a8);
      b.quad(plane(x - .16, 1.15), plane(x, 1.017), plane(x + .16, 1.15), plane(x, 1.276), paint[(i + 3) % 5]);
      b.tri(plane(x, 2.008), plane(x + .18, 2.12), plane(x - .18, 2.12), paint[(i + 2) % 5]);
    }
    b.box(0, .316, .27, 4.4, .024, 2.52, 0x983a2c);
    for (const z of [-.72, 1.31]) b.box(0, .335, z, 4.3, .021, .07, 0xe6ba7a);
    for (const z of [.98, 1.077, 1.173, 1.414]) b.box(0, .334, z, 4.32, .014, .034, 0x5e3127);
    for (let i = 0; i < 18; i++) {
      const x = (i - 8.5) * .229;
      b.quad([x - .092, .342, 1.211], [x, .342, 1.15], [x + .092, .342, 1.211],
        [x, .342, 1.261], i % 2 ? 0xe9d9a3 : 0xd49b46);
    }
    for (let i = -2; i <= 2; i++) {
      b.box(i * .785, .43, -.82, .76, .23, .62, 0xae4c38);
      b.box(i * .785, .692, -1.035, .73, .36, .15, i % 2 ? 0xc9983a : 0x326f70, 0, -.17);
    }
  });
}

function brassChimes(b) {
  b.group(2.38, 0, 4, -.35, () => {
    b.block(0, 0, .9, .32);
    b.shadow(0, .015, 0, .85, .42, .35);
    for (const x of [-.46, .46]) {
      b.stone(x, .09, 0, .24, .19, .23, 0x857568);
      b.beam([x, .09, 0], [x * .98, 1.91, 0], .055, 0x634536, 7, .044);
      b.box(x * .98, 1.81, 0, .12, .07, .13, 0xbf7933);
    }
    b.box(0, 1.93, 0, 1.16, .112, .126, 0x784227);
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * .113;
      b.tri([x - .047, 1.969, .066], [x + .047, 1.969, .066], [x, 1.887, .066], paint[i % paint.length]);
    }
    // The five hanging pipes pivot individually in encounters.js.
  });
}

function mountainFlowers(b) {
  const flowers = [0xf3b24e, 0xffefb7, 0xf78365, 0xdb9acd, 0xb897da];
  for (let clump = 0; clump < 90; clump++) {
    const side = clump % 3 ? -1 : 1;
    const x = side * (2.95 + b.rand() ** 1.6 * (side < 0 ? 9 : 3.5));
    const z = b.rand() * 101 - 54;
    const y = b.ground(x, z);
    b.grass(x, y, z, .27 + b.rand() * .22, 0x66853e);
    for (let k = 0; k < 4; k++) {
      const px = x + (b.rand() - .5) * .62, pz = z + (b.rand() - .5) * .59;
      const h = .16 + b.rand() * .25;
      const petal = flowers[(clump + (k === 3 ? 1 : 0)) % flowers.length];
      const center = [px + .03, y + h, pz];
      b.tri([px - .009, y, pz], [px + .009, y, pz], center, 0x416443);
      for (const side of [-1, 1]) {
        b.tri([px, y, pz], [px + side * .096, y + h * .54, pz + .074 * sin(px)],
          [px + .012, y + h * .34, pz - .051], side > 0 ? 0x527336 : 0x74943e);
      }
      for (let pet = 0; pet < 5; pet++) {
        const a = TAU * pet / 5 + px;
        const rise = .019 + .016 * sin(a + pz);
        b.tri(center, [px + .03 + cos(a - .54) * .064, y + h + rise, pz + sin(a - .54) * .064],
          [px + .03 + cos(a + .54) * .066, y + h + rise, pz + sin(a + .54) * .066], petal);
      }
    }
  }
}

// Stony pockets in the meadow collect taller grasses and low shrubs. Keep the
// trail margins irregular, with open patches between the groups of flowers.
function meadow(b) {
  for (let i = 0; i < 82; i++) {
    const sign = i % 2 ? 1 : -1;
    const z = -55 + 102 * b.rand();
    const x = sign * (3.05 + 9.4 * b.rand());
    if (sign > 0 && z > -32 && z < 5.8) continue;
    const size = .48 + .86 * b.rand();
    for (let j = 0; j < 8; j++) {
      const tx = x + (b.rand() - .5) * 1.55 * size;
      const tz = z + (b.rand() - .5) * 2.8 * size;
      const ty = b.ground(tx, tz);
      if (j < 3) {
        const r = size * (.26 + .23 * b.rand());
        if (i % 4 === 0) {
          b.stone(tx, ty + r * .17, tz, r, r * .34, r * .83, [0x706259, 0x907969, 0xa89681][j], 0, tx);
        } else {
          const mid = [tx, ty + r * .43, tz];
          b.leafSpray(mid, tx, r, r * .72, .21, .15, 3, 0x50682f);
          b.leafSpray(mid, tx + 1.62, r, r * .83, -.34, .15, 3, 0x799544);
          b.leafSpray(mid, tz, r * .95, r, 1.34, .1, 3, 0x8e9d4a);
        }
      }
      b.grass(tx, ty, tz, .24 + .39 * b.rand(), j % 3 === 0 ? 0x9faf52 : 0x719143);
    }
    b.shadow(x, b.ground(x, z) + .018, z, .95 * size, 1.14 * size, .21);
  }
}

// The rope follows a shallow catenary between each timber post. Keep the
// physical rail and the launch line clear of all new seats and vegetation.
function overlook(b) {
  b.group(0, 0, -61, 0, () => {
    let last;
    for (let i = -6; i <= 6; i++) {
      const x = i * 2.04, z = i * i * .08 - .7;
      const shade = tint(0x73462c, .97 + .096 * cos(i * 3.3));
      b.cyl(x, .51, z, .078, .092, 1.079, shade, 9, i);
      b.cyl(x, .095, z, .104, .117, .19, 0x513c2b, 9);
      b.cyl(x, 1.052, z, .091, .095, .043, 0xae8246, 10);
      b.cyl(x, 1.087, z, .031, .088, .034, 0x7c5d38, 10);
      b.shadow(x, .012, z, .26, .26, .41);
      for (const level of [.476, .938]) {
        b.cyl(x, level, z, .095, .097, .09, 0xa58153, 9);
        if (!last) continue;
        const curve = level > .5 ? .161 : .128;
        let prev = [last.x, level, last.z];
        for (let k = 1; k <= 8; k++) {
          const t = k / 8;
          const sag = (Math.cosh(1) - Math.cosh(2 * t - 1)) / (Math.cosh(1) - 1);
          const p = [blend(last.x, x, t), level - sag * curve, blend(last.z, z, t)];
          b.beam(prev, p, .024, level > .5 ? 0xb7965e : 0x9a7949, 5);
          prev = p;
        }
      }
      last = { x, z };
    }
    b.block(0, -.64, 9.8, .22);
    b.block(-8.43, .71, 8.65, .3, .301);
    b.block(8.43, .71, 8.65, .3, -.301);
    for (const side of [-1, 1]) {
      const x = side * 5.2;
      for (const dx of [-.89, .89]) {
        b.box(x + dx, .115, 3, .33, .24, .51, 0x5d544a);
        b.box(x + dx, .265, 3, .38, .097, .54, 0x8e7b63);
        b.box(x + dx, .337, 3, .27, .071, .58, 0x51382b);
        b.shadow(x + dx, .009, 3, .37, .51, .49);
      }
      b.box(x, .306, 3, 2.46, .098, .125, 0x503829);
      for (let i = -1; i <= 1; i++) {
        const z = 3 + .193 * i;
        b.box(x, .422, z, 2.62, .096, .178, i ? 0x8d5e3a : 0x805032);
        for (const dx of [-.89, .89]) b.cyl(x + dx, .471, z, .017, .016, .005, 0x483934, 6);
      }
      b.block(x, 3, 2.58, .56);
      b.shadow(x, .014, 3, 1.69, .58, .34);
      // Small wind-scoured pockets beyond the rope take the sharp edge
      // off the cut between the level terrace and the steep drop.
      for (let i = 0; i < 43; i++) {
        const px = side * (i * .321 + b.rand() * .15);
        const pz = (px / 2.04) ** 2 * .08 - .7 - .24 - .75 * b.rand();
        const py = b.ground(px, pz - 61);
        const r = .073 + .36 * b.rand();
        const color = stoneBase[i % stoneBase.length];
        b.stone(px, py + r * .09, pz, r, r * .44, r * .76, color, 0, i * 2.38, -.12, .03);
        b.grass(px, py, pz + .19, r * .92, i % 2 ? 0x77773c : 0x65773e);
      }
      for (let i = 0; i < 5; i++) {
        const px = side * (9.84 + i * .94);
        const pz = 2.53 + .71 * sin(i);
        const py = b.ground(px, pz - 61);
        const r = .58 + .27 * b.rand();
        b.stone(px, py, pz, r, .63 * r, r * .74, 0x72675f, 1, i);
        for (let j = 0; j < 6; j++) {
          const a = j * 2.47 + i;
          b.grass(px + r * cos(a), py, pz + r * sin(a), .21 + b.rand() * .51, 0x6c7c3d);
        }
      }
    }
  });
}

// A closer shoulder crosses the cloud layer below the rope. The flanks
// meet the sampled terrain. Low juniper crowns root in the same vertices
// as the outcrop, so the mist can pass in front of and behind them.
function valleySpur(b) {
  const rows = [
    // z, fraction of elevation above the valley floor, diffuse value
    [-70, 0, .49], [-75, .16, .61], [-78, .34, .57], [-79.9, .5, .49],
    [-81, .54, .78], [-81.5, .64, .73], [-83.4, .645, .98],
    [-84, .75, .75], [-85.7, .76, 1.04], [-86.3, .846, .78],
    [-88.4, .853, 1.11], [-89, .913, .79], [-90.8, .929, 1.21],
    [-91.4, .982, .92], [-93.6, 1, 1.16], [-96, .91, .88],
    [-99, .69, .87], [-104, .55, .64], [-111, .33, .51], [-116, 0, .57],
  ];
  const span = 44;
  const point = (i, j) => {
    const [along, rise, light] = rows[j];
    const x = -55 + 48 * i / span;
    const p = .314 * x + .59 * cos(x * .893);
    const z = along + 1.17 * sin(x * .18) + 1.31 * cos(p) + .24 * sin(.514 * x + .64 * j);
    const low = b.ground(x, z) - 2.2;
    const bank = ease(-55, -31, x) * ease(-7, -21, x);
    const crux = -2.47 + 1.013 * cos(.53 * p) + .39 * sin(2.17 * p - .133 * j)
      - .58 * Math.max(0, sin(x * .68)) ** 4;
    const y = blend(low, crux, rise * bank);
    return [x, y, z, light * (.83 + .22 * cos(1.23 * p) + .15 * sin(i * 2.3))];
  };
  b.relief(-24, -91, span, rows.length - 1, 0x535f45, (u, v) =>
    point(Math.round(span * u), Math.round((rows.length - 1) * v)));
  const r = randomSeed(9133);
  for (let i = 10; i < 40; i++) {
    for (const j of [8, 10, 12, 14]) {
      if (cos(i * .428 + j * .71) + r() < .63) continue;
      const [x, y, z] = point(i, j);
      const height = 1.11 + 1.94 * r();
      for (let k = 0; k < 3; k++) {
        const dir = k * 2.41 + i;
        const reach = height * (.47 - .104 * k);
        const p = [x + .417 * cos(dir), y + height * (.29 + .199 * k), z + .45 * sin(dir)];
        const pine = k ? 0x354c35 : 0x263e30;
        b.leafSpray(p, dir, reach, .517 * height, .21 * sin(i * j + k), .22, 0, tint(pine, .87 + .29 * r()));
      }
    }
  }
}

// Above the inhabited lane the trail turns behind a small stone granary.
// Flared bases and three converging field courses follow the same saddle
// as the route, leaving both approaches to the viewing rail open.
function upperFields(b){
  const r=randomSeed(18237);
  const x=-8.69,z=-30.14;
  const y=b.ground(x,z)+.53;
  const yaw=.32,w=4.56,d=4.78;
  const padW=w+.95,padD=d+.97;
  b.group(x,y,z,yaw,()=>{
    b.block(0,0,padW,padD);
    b.box(0,-1.14,0,padW,2.29,padD,0x5b564a);
    for(let i=0;i<5;i++){
      const drop=.14+i*.238;
      b.box(0,-drop,0,padW+.086+i*.019,.203,padD+.087+i*.019,stoneBase[i]);
    }
  });
  house(b,[x,z,w,d,2,yaw,1],20,true,{level:y,random:r});
  const center=[-10.8,-29];
  for(let j=0;j<3;j++){
    const points=[];
    for(let i=0;i<12;i++){
      const a=-.36+1.98*i/11;
      const x=center[0]+(6.51-1.09*j)*cos(a)-.18*sin(i*.77);
      const z=center[1]+(8.2-1.67*j)*sin(a)+.17*cos(.72*i);
      const here=b.ground(x,z);
      points.push({x,z,y:here+.55+.13*j+.081*sin(i*1.59+j),low:here-.39});
    }
    for(let i=1;i<points.length;i++){
      const a=points[i-1],c=points[i];
      stoneRiser(b,a,c,r);
      const tx=blend(a.x,c.x,.5),tz=blend(a.z,c.z,.5);
      const angle=Math.atan2(c.x-a.x,c.z-a.z);
      if(!j){
        b.block(tx,tz,.36,Math.hypot(c.x-a.x,c.z-a.z)+.21,angle);
        for(let k=0;k<4;k++){
          const px=tx+.34*cos(angle)+.43*(r()-.5);
          const pz=tz-.34*sin(angle)+.76*(r()-.5);
          const h=.29+r()*.37;
          b.leafSpray([px,b.ground(px,pz)+h*.32,pz],r()*TAU,h*.58,h*.72,-.37,.24,3,
            k%2?0x51673b:0x808341);
        }
      }
      const back=point=>[blend(point.x,center[0],.24),point.y-.075,blend(point.z,center[1],.24)];
      b.quad([a.x,a.y,a.z],[c.x,c.y,c.z],back(c),back(a),0x666b36);
    }
  }
}

export function buildAsir(b) {
  highlandVillage(b);
  guestRoom(b);
  brassChimes(b);
  for (const [x, z, h] of [[-9.23, 12.73, 6.23], [9.47, 15.88, 5.76], [8.12, -19.47, 5.35], [-7.92, -46.2, 5.1]]) {
    highlandTree(b, x, z, h, true);
  }
  for (const [x, z, h] of [
    [-8.6, 38, 6], [-6.4, 32, 5.1], [13, 40, 6.45], [-13, 20, 5.2], [12.8, 21, 6.8],
    [-9.8, -4, 5.6], [-12, -9, 4.95], [-10.7, -18.5, 5.15], [-12.12, -22.6, 4.38], [6.33, -22.42, 4.62],
    [6.1, -31.8, 6.23], [-13, -35, 4.78], [9, -42, 6.2], [6.25, -44, 4.1], [-11.3, -52, 6.5],
    [10.8, -53, 6.65], [13.2, -51, 5.69], [11, 63, 4.57], [-8.3, 57, 5.16], [-12, 52, 6.35],
  ]) highlandTree(b, x, z, h);
  mountainFlowers(b);
  meadow(b);
  overlook(b);
  westFarm(b);
  valleySpur(b);
  upperFields(b);
}
