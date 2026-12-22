// Each scene is local to its stretch of the trail. South-facing façades and
// the opening of the arch face the approaching traveller, towards positive Z.
const TAU = Math.PI * 2;
const { cos, sin } = Math;

function tint(color, factor) {
  const channel = shift => Math.min(255, Math.round(((color >> shift) & 255) * factor));
  return (channel(16) << 16) | (channel(8) << 8) | channel(0);
}

const sandstone = [
  0x95513f, 0xb7674b, 0xc67751, 0xcf855d, 0xd68b5f, 0xe19b6a, 0xebb179,
];

// A rock is a sequence of irregular cross-sections. Correlated cuts run up
// the face, while the beds bow independently across it. Each row specifies
// [elevation, left edge, right edge, half depth, colour, forward offset].
function outcrop(b, x, y, z, beds, sides) {
  const phase = b.rand() * TAU;
  const top = beds[beds.length - 1];
  const rounded = value => Math.sign(value) * Math.pow(Math.abs(value), .73);
  let last;
  const variance = Array.from({ length: sides }, () => b.rand() - .5);
  for (const [level, left, right, depth, pigment, offset = 0] of beds) {
    const u = level / top[0];
    const ring = [];
    for (let j = 0; j < sides; j++) {
      const angle = TAU * (j + .12 * sin(phase + j * 7.4 + u)) / sides;
      const groove = cos(angle * 6 + phase + u * 1.4);
      const radius = 1 + .052 * sin(angle * 3 + phase) + .10 * variance[j]
        - .083 * Math.pow(Math.max(0, groove), 3) + .023 * sin(level * 2.1 + angle * 4);
      const buckle = .015 * sin(phase + angle * 2 + u * 2) + .008 * sin(angle * 4 - u);
      ring.push([
        x + (left + right) / 2 + (right - left) / 2 * radius * rounded(cos(angle)),
        y + level + top[0] * buckle,
        z + offset + depth * radius * rounded(sin(angle)),
      ]);
    }
    if (last) {
      for (let j = 0; j < sides; j++) {
        const k = (j + 1) % sides;
        const gain = .98 + .115 * variance[j] + .05 * b.rand();
        b.quad(last[j], ring[j], ring[k], last[k], tint(sandstone[pigment], gain));
      }
    }
    last = ring;
  }
  const peak = [x + (top[1] + top[2]) / 2, y + top[0] * 1.024, z + (top[5] || 0)];
  for (let j = 0; j < sides; j++) b.tri(last[j], peak, last[(j + 1) % sides], sandstone[6]);
}

function elephantArch(b) {
  // The massive shoulder and narrower, curved trunk meet above a navigable
  // opening. Keeping the underside in the profiles also works in reverse.
  const z = -19;
  outcrop(b, 0, 0, z, [
    [-1.5, 4.7, 30, 8.5, 1], [.45, 5.3, 29, 8.1, 2], [1.3, 5.7, 28, 7.8, 3],
    [2.9, 6.2, 27.6, 7.2, 2], [4.5, 6.4, 27.4, 7.4, 2, .1],
    [5.1, 6.2, 27.2, 7.8, 4, .1], [5.5, 6.4, 26.7, 7.6, 3, .2],
    [7.1, 5.9, 26.1, 7.6, 2], [8.1, 5.2, 25.3, 7.6, 3],
    [9.4, 4.3, 24.7, 7.7, 3], [10.5, 2.6, 24.2, 7.6, 2],
    [11.2, .7, 24.1, 7.9, 1], [11.8, -2.8, 23.5, 8, 1],
    [12.2, -6, 22.8, 7.9, 2], [12.8, -8.4, 21.8, 7.8, 3],
    [13.2, -8.5, 21.7, 7.7, 4], [14.1, -8.4, 20.7, 7.6, 3],
    [15.4, -8.9, 19.6, 7.4, 4], [16.4, -8.2, 18.4, 6.9, 4],
    [16.9, -7.1, 17.8, 6.5, 5], [17.7, -5.9, 15.1, 5.9, 4],
    [18.8, -4.4, 10.4, 4.6, 5], [19.45, -.9, 8.7, 3.5, 5], [20, 1.2, 6.5, 2.1, 6],
  ], 42);
  outcrop(b, 0, 0, z, [
    [-1, -9.2, -4.7, 4.6, 1, .7], [.45, -9.1, -5.3, 4.2, 2, .7],
    [1.4, -8.9, -5.7, 3.9, 3, .6], [3.6, -9.2, -6, 3.7, 2, .35],
    [4.5, -9.7, -6, 3.9, 3, .35], [5, -10, -5.8, 4.1, 4, .3],
    [5.4, -9.95, -5.9, 4.1, 3, .3], [7.4, -10.8, -5.4, 4.4, 2],
    [8.8, -11.3, -4.5, 4.6, 3], [9.7, -11.7, -3.8, 4.8, 3],
    [10.7, -12.1, -2.6, 5, 2], [11.35, -12.4, -.6, 5.4, 2],
    [12.4, -12.3, 1.8, 5.9, 3], [13.1, -12.1, 2.8, 6.2, 4],
    [14, -11.7, 3.65, 6.1, 3], [15.5, -10.9, 3.8, 5.8, 4],
    [16.7, -9.3, 3.8, 5.7, 4], [17.1, -8.8, 3.9, 5.6, 5],
    [18.1, -7, 3.6, 5.1, 5], [18.6, -5.3, 3.3, 4, 5], [19, -3.7, 2, 3, 6],
  ], 26);
  b.block(16.9, z, 22.8, 14.2);
  b.block(-7.5, z + .5, 3.5, 7.1, -.07);
  b.shadow(14.8, .025, z, 17, 10.5, .45);
  b.shadow(-7.5, .024, z, 4.7, 6.4, .41);
  b.shadow(0, .021, z, 10.3, 6.8, .26);
}

function sandstoneBluff(b, x, z, radius, height, depth, far = false) {
  const base = b.ground(x, z);
  const lean = (b.rand() - .5) * radius * .52;
  const skirt = .7 + .34 * b.rand();
  const profile = far
    ? [[-.37, 1.25, 1], [.24, .95, 2], [.64, .79, 3], [.86, .67, 4], [.96, .58, 5], [1, .34, 5]]
    : [[-.3, 1.24, 1], [.06, 1.04, 2], [.17, .96 * skirt, 3], [.31, .82 * skirt, 2],
      [.34, .87 * skirt, 4], [.44, .88, 3], [.55, .84, 3], [.68, .78, 4], [.7, .83, 5],
      [.72, .81, 4], [.87, .78, 4], [.92, .69, 5], [.97, .56, 4], [1, .37, 5]];
  const beds = profile.map(([u, span, color]) => {
    const center = u * lean + .08 * radius * sin(3.9 * u);
    return [height * u, center - radius * span, center + radius * span,
      depth * span, color, .14 * depth * u];
  });
  outcrop(b, x, base, z, beds, far ? 12 : 18);
  if (!far) {
    b.block(x, z, 1.82 * radius, 1.75 * depth);
    b.shadow(x, base + .02, z, radius * 1.42, depth * 1.41, .36);
  }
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
  for (let i = 0; i < 96; i++) {
    const side = b.rand() > .5 ? 1 : -1;
    const x0 = side * (3 + 23 * b.rand());
    const z0 = 56 - b.rand() * 112;
    const size = .1 + 1.1 * b.rand() ** 2;
    for (let k = 0; k < 4; k++) {
      const x = x0 + side * b.rand() * size * 2.3;
      const z = z0 + (b.rand() - .5) * 3.8 * size;
      const y = b.ground(x, z);
      const r = size / (1 + k * .9);
      const color = stones[Math.floor(b.rand() * stones.length)];
      b.rock(x, y + r * .11, z, r, r * (.31 + b.rand() * .52), r * .7, color, 0, b.rand() * 3, .1, .15);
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

export function buildAlUla(b) {
  elephantArch(b);
  // A broken skyline leaves the centre of the arch open to the distant trail.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const x = side * (44 + 25 * b.rand());
      const z = 69 - i * 17 + b.rand() * 4;
      sandstoneBluff(b, x, z, 10 + b.rand() * 13, 19 + 29 * b.rand(), 14 + b.rand() * 13, true);
    }
  }
  for (const rock of [
    [-17, 45, 8, 13, 12], [24, 40, 9, 17, 10], [12, 34, 3.3, 9, 4],
    [-23, 21, 12, 23, 13], [-14, 15.5, 4.9, 12, 4.2], [29, 13, 10, 26, 13],
    [-30, 0, 12, 29, 13], [-24, -7, 6, 21, 6.4], [21, 3, 6, 9, 6],
    [-34, -25, 14, 20, 14], [-25, -34, 12, 14, 14], [29, -34, 12, 12, 12],
    [-15.6, -52, 5, 17, 8], [-9.6, -50, 2.2, 10, 3.3], [29, -53, 13, 25, 13],
    [14, -59, 4, 12, 6], [18, -67, 4.1, 18, 6], [-27, -68, 11, 23, 10],
  ]) sandstoneBluff(b, ...rock);
  for (const [x, z, h] of [
    [-6.4, 13, 6.3], [-8.1, 10, 4.8], [9.3, 15, 5.6], [11, 10, 6.5],
    [8.7, 6, 4.2], [-14.7, -4.3, 5.4], [-16.7, -7.7, 5.7], [-14, -10.8, 4.4],
    [-5.4, -31, 4.8], [-8, -35, 6.7], [11, -37, 5.4], [8.8, -39.8, 6.5],
  ]) {
    const y = b.ground(x, z);
    b.palm(x, y, z, h);
    b.grass(x + .45, y, z + .45, .45, 0x77914a);
    b.grass(x - .62, y, z + .24, .34, 0xafad50);
  }
  desertFloor(b);
  starSight(b);
}

const orchard = [0x719352, 0x90a958, 0xb1b867, 0x778f4e, 0xa1ad59];

function mountainChain(b, x, z, yaw, length, peak, color) {
  // Offset crests and spurs catch different planes of the light. Successive
  // silhouettes are spaced far enough apart to let the atmosphere separate them.
  b.group(x, 0, z, yaw, () => {
    const phase = b.rand() * TAU;
    const rows = [];
    for (let i = 0; i <= 36; i++) {
      const u = i / 36;
      const px = length * (u - .5);
      const saw = .40 + .27 * sin(phase + u * 18) + .15 * cos(phase + u * 50) + .23 * b.rand();
      // Leave a saddle above the last viewing rail. Both the sunset and the
      // the constellation is in this part of the sky when facing down the path.
      const valley = Math.abs(yaw) < .15 ? .42 + .58 * Math.min(1, Math.abs(px + x - 6) / 61) : 1;
      const py = peak * (.42 + saw) * valley;
      const pz = (b.rand() - .5) * 8;
      rows.push([
        [px, py, pz],
        [px + sin(i) * 2, py * .59, pz + 5 + b.rand() * 8],
        [px + cos(i) * 1.9, py * .2 - 5, pz + 12 + b.rand() * 10],
        [px, -41, pz + 24],
      ]);
    }
    for (let i = 1; i < rows.length; i++) {
      for (let j = 0; j < 3; j++) {
        const left = rows[i - 1], right = rows[i];
        const tone = .82 + b.rand() * .21 - j * .048;
        b.tri(left[j], left[j + 1], right[j + 1], tint(color, tone));
        b.tri(left[j], right[j + 1], right[j], tint(color, tone + .09));
      }
    }
  });
}

// Each planted field follows a separate contour. The top is joined to the
// natural slope with a vertical slate retaining wall on its downhill edge.
function fields(b, side, count) {
  const boundary = (i, z) => side * (15 + i * 4.6 + 1.1 * sin(.11 * z + i * .4) + .42 * cos(.22 * z));
  for (let i = 0; i < count; i++) {
    const crop = orchard[(i + (side > 0 ? 2 : 0)) % orchard.length];
    const edge = z => {
      const a = boundary(i, z), c = boundary(i + 1, z);
      const x = Math.min(a, c);
      const y = b.ground(Math.max(a, c), z) + .14;
      return { x, y, z, far: Math.max(a, c), foot: b.ground(x, z) - .2 };
    };
    const start = -46 + 1.5 * i;
    let a = edge(start);
    for (let j = 1; j <= 25; j++) {
      const c = edge(start + j * 3.4);
      const corner = (p, f, height = 0) => [p.x + (p.far - p.x) * f, p.y + height, p.z];
      b.quad(corner(a, 0), corner(c, 0), corner(c, 1), corner(a, 1), crop);
      for (let row = 0; row < 3; row++) {
        const f = .15 + .3 * row;
        b.quad(corner(a, f, .018), corner(c, f, .018), corner(c, f + .09, .018),
          corner(a, f + .09, .018), tint(crop, .81 + row * .04));
      }
      b.quad([a.x, a.foot, a.z], [c.x, c.foot, c.z], corner(c, 0), corner(a, 0), 0x6e6754);
      b.quad(corner(a, -.013, -.19), corner(c, -.013, -.19), corner(c, -.013), corner(a, -.013), 0x98906b);
      if (j === 1 || j === 25) {
        const end = j === 1 ? a : c;
        b.quad(corner(end, 0), corner(end, 1), [end.far, end.foot, end.z], [end.x, end.foot, end.z], 0x6c674a);
      }
      if (j % 3 === 1) {
        const [x, y, z] = corner(a, .58);
        b.grass(x, y, z, .28 + b.rand() * .26, tint(crop, .76));
      }
      a = c;
    }
  }
  b.block(side * (14.6 + count * 2.3), -3.5, count * 4.6 + 2.2, 85);
}

// A crooked twig carries two ranks of foliage, with daylight between the
// pointed tips. Flowering sprays carry little hanging violet panicles.
function highlandSpray(b, base, angle, size, rise, palette, seed, blossom) {
  const c = cos(angle), s = sin(angle);
  const point = (u, v, lift) => [
    base[0] + size * (u * c - v * s),
    base[1] + size * (rise * u + lift + .16 * sin(3.14 * u)),
    base[2] + size * (u * s + v * c),
  ];
  const lean=sin(seed*3.21+angle);
  const pine=rise>.38 && !blossom;
  const kind=blossom?1:pine?0:3;
  const volume=pine?.63:.54;
  b.leafSpray(point(.5,.04*lean,.05),angle,.82*size,volume*size,
    .58+.41*lean,rise*.89,kind,palette[3]);
  b.leafSpray(point(.47,-.08*lean,.04),angle+1.57,.61*size,volume*size,
    .43-.59*lean,.08+lean*.15,kind,palette[2]);
  b.leafSpray(point(.36,.08,0),angle-.15,.73*size,.57*size,
    1.41+.28*lean,rise*.65,kind,palette[2]);
  if (blossom) {
    b.leafSpray(point(.67,.18*lean,.145),angle+.54,size*.51,size*.32,.34,
      rise*.63,1,palette[4]);
  }
  // Support the leaves with a smaller opaque, shaded interior.
  size*=.57;
  const end = point(1, .06 * sin(seed), .08);
  const mid = point(.53, 0, .12);
  b.tri(base, point(.43, -.18, -.03), mid, palette[0]);
  b.tri(base, mid, point(.54, .19, .01), palette[1]);
  b.tri(mid, point(.56, -.15, 0), end, palette[2]);
  b.tri(mid, end, point(.69, .16, -.04), palette[3]);
  for (let i = 0; i < (blossom ? 7 : 5); i++) {
    const u = .016 + i * (blossom ? .091 : .133);
    const side = i % 2 ? 1 : -1;
    const wave = sin(seed + i * 4.7);
    const span = side * (.49 - u * .33 + .084 * wave);
    const stem = point(u, 0, 0);
    const a = point(u + .16, span * .74, -.03);
    const tip = point(u + .31 + .1 * wave, span, .078 + .11 * wave);
    const back = point(u + .37, span * .17, .09);
    b.tri(stem, a, back, palette[i % 2]);
    b.tri(back, a, tip, palette[2 + (i % 3)]);
    if (blossom) {
      const tassel = point(u + .28, span, -.11 - .08 * wave);
      b.tri(a, tassel, tip, palette[2]);
      b.tri(tip, tassel, point(u + .37, span * 1.09, -.015), palette[4]);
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

function highlandTree(b, x, z, height, flowering = false, ground = b.ground(x, z)) {
  const close = Math.abs(z) < 28 && Math.abs(x) < 13;
  const foliage = flowering
    ? [0x664284, 0x785aa8, 0xa775cf, 0xc38ce6, 0xe2b9f9]
    : [0x234437, 0x32553b, 0x426844, 0x567d47, 0x789252];
  const interior = [0x263e2e, 0x384e38, 0x4a673e, 0x5d7747, 0x869343];
  const wood = flowering ? 0x67463c : 0x674433;
  const count = flowering ? 10 : 7;
  const turn = TAU * b.rand();
  b.group(x, ground, z, turn, () => {
    const h = height;
    const stem = [[0, -.12, 0]];
    const lean = .043 + .064 * cos(turn * 4);
    for (let i = 1; i <= 5; i++) {
      const u = i / 5;
      const point = [h * (u * lean + .026 * sin(i * 2.13)), h * (flowering ? .71 : .85) * u,
        h * (.041 * sin(i * 1.65 + turn) + .034 * u)];
      b.beam(stem[i - 1], point, h * (.041 - i * .0056), wood, 6, h * (.035 - i * .0056));
      stem.push(point);
    }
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
      const reach = h * (flowering ? .4 - .27 * u * u : .23 - .146 * u) * (.85 + .34 * phase);
      const tipY = h * (flowering ? .66 + .17 * u : .29 + .54 * u) + h * .086 * phase;
      const along = (f, yaw, rise) => [base[0] + reach * f * cos(yaw), rise,
        base[2] + reach * f * sin(yaw)];
      const elbow = along(.53, angle + .31 * sin(i), base[1] + (tipY - base[1]) * (flowering ? .69 : .22));
      const fork = along(.88, angle, tipY);
      const r = h * (flowering ? .021 : .014) * (1 - .51 * u);
      b.beam(base, elbow, r, wood, 5, r * .61);
      twig(b, elbow, fork, r * .79, wood);
      const secondary = along(.93, angle + .49, tipY - h * .061);
      twig(b, elbow, secondary, r * .61, wood);
      const size = h * (flowering ? .253 : .245 - .073 * u);
      b.leafSpray(elbow,angle,size*.56,size*.53,.34,u*.37,flowering?3:0,interior[2]);
      if (!flowering) b.leafSpray(base,angle+.31,size*.63,size*.79,.26,.07,0,foliage[2]);
      const branches = close ? 5 : flowering ? 4 : 3;
      for (let j = 0; j < branches; j++) {
        const origin = j === 0 ? elbow : j < 3 ? fork : secondary;
        const dir = angle + [-.6, -.82, .17, .72, 1.95][j] + phase * .27;
        const lift = flowering ? .16 + .33 * phase : .41 + u * .44;
        const bloom = flowering && (j !== 0 || (i%3===1 && u>.22));
        const paint = j === 0 && !bloom ? interior : foliage;
        highlandSpray(b, origin, dir, size * (.86 + .19 * cos(j * 6.7 + i)), lift, paint, i * 5 + j, bloom);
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

const shutterPaint = [0x427f81, 0x944235, 0x497976, 0x825439, 0x2b616a];

// Project the stone courses and painted joinery onto a tapering wall. Even
// the smallest windows follow the batter of the tower on all four façades.
function stoneWall(b, width, depth, floors, masonry, door, close) {
  const batter = .034;
  const pitch = 2.62;
  const h = pitch * floors;
  const point = (x, y, offset = 0) => [x, y, depth / 2 - y * batter + offset];
  function panel(x, y, w, height, offset, color) {
    b.quad(point(x - w / 2, y, offset), point(x + w / 2, y, offset),
      point(x + w / 2, y + height, offset), point(x - w / 2, y + height, offset), color);
  }
  const rows = floors * (close ? 8 : 4);
  const courses = Math.round(width / (close ? 1.28 : 2.1));
  for (let row = 0; row < rows; row++) {
    const y0 = row * h / rows, y1 = (row + 1) * h / rows;
    let u = -.5;
    for (let j = 1; j <= courses; j++) {
      const v = j === courses ? .5 : -.5 + (j + b.rand() * .48 - .24) / courses;
      const lower = width - 2 * y0 * batter, upper = width - 2 * y1 * batter;
      const shade = .86 + b.rand() * .26;
      b.quad(point(u * lower, y0), point(v * lower, y0), point(v * upper, y1),
        point(u * upper, y1), tint(masonry, shade));
      u = v;
    }
  }
  const quartz = 0xf0dfb7;
  const wood = 0x603426;
  for (let floor = 0; floor < floors; floor++) {
    const bottom = pitch * floor;
    const wallWidth = width - (bottom + pitch) * batter * 2;
    const columns = wallWidth > 6.5 ? 3 : 2;
    const shutter = shutterPaint[Math.floor(b.rand() * shutterPaint.length)];
    const count = floor === 0 && door ? 1 : columns;
    for (let k = 0; k < count; k++) {
      const x = wallWidth * ((k + .5) / count - .5) * .93;
      const entrance = door && !floor;
      const w = entrance ? 1.03 : .64;
      const y = entrance ? 0 : bottom + .87;
      const height = entrance ? 1.94 : .93;
      panel(x, y - .09, w + .32, height + .24, .018, quartz);
      panel(x, y, w, height, .035, 0x2d3035);
      panel(x, y + height * .09, w * .81, height * .82, .047, entrance ? wood : shutter);
      if (!entrance && (floor+k+Math.round(width))%3===0) {
        b.windowPane(x,y+height*.5,point(x,y+height*.5,.052)[2],w*.78,height*.79,
          floor%2?0xffbd73:0xffdc97,batter,close?.84:0);
      }
      if (close) {
        panel(x, y + .01, .043, height - .02, .055, 0x392522);
        for (let beam = 1; beam <= 3; beam++) panel(x, y + height * beam / 4, w * .81, .034, .065, wood);
        b.box(x, y - .075, point(x, y)[2] + .05, w + .45, .093, .21, 0xd6cdb7);
        b.tri(point(x - w * .49, y + height + .15, .019), point(x + w * .49, y + height + .15, .019),
          point(x, y + height + .37, .019), quartz);
      }
      if (entrance) {
        panel(x + .15, y + .82, .083, .11, .093, 0xeab567);
        b.box(x, .065, depth * .5 + .23, 1.61, .15, .62, 0x837268);
      }
    }
    const ledgeY = bottom + pitch - .18;
    panel(0, ledgeY, wallWidth, .073, .027, quartz);
    if (close) {
      for (const sign of [-1, 1]) {
        const x = sign * (wallWidth / 2 - .28);
        for (let j = 0; j < 4; j++) panel(x, bottom + .2 + j * .62, .31 + .10 * b.rand(), .145, .022, 0xd7ccb2);
      }
    }
  }
  const roofSpan = width - 2 * batter * h;
  b.box(0, h + .055, depth * .5 - h * batter, roofSpan + .18, .12, .32, 0xdcccb1);
  const spouts = Math.round(roofSpan / 1.1);
  for (let i = 0; i < spouts; i++) {
    const x = ((i + .5) / spouts - .5) * roofSpan;
    b.box(x, h - .09, depth * .5 - h * batter + .13, .105, .108, .48, wood);
  }
}

function stoneTower(b, x, z, width, depth, floors, yaw) {
  const masonry = tint(0x756457, .76 + .38 * b.rand());
  const height = 2.62 * floors;
  const floor = b.ground(x, z) + (x > 15 ? 1.51 : 0);
  const close = Math.abs(z) < 25 && x < 21;
  b.group(x, floor, z, yaw, () => {
    b.block(0, 0, width, depth);
    b.box(0, -1.52, 0, width + .14, 3.05, depth + .14, tint(masonry, .79));
    if (x < 15) b.shadow(0, .02, 0, width * .86, depth * .85, .34);
    for (let side = 0; side < 4; side++) {
      b.group(0, 0, 0, side * Math.PI / 2, () => {
        const lateral = side % 2 === 1;
        stoneWall(b, lateral ? depth : width, lateral ? width : depth, floors,
          masonry, side === 0 || side === 3, close && side !== 1);
        if (x > 15 && (side === 0 || side === 3)) {
          const z = (lateral ? width : depth) / 2;
          for (let step = 0; step < 8; step++) {
            const y = .06 - .2 * (step + 1);
            b.box(0, (y - 2) * .5, z + .61 + .28 * step, 1.68, 2 + y, .28,
              tint(masonry, step % 2 ? 1.14 : 1.04));
          }
          b.block(0, z + 1.38, 1.68, 2.76);
        }
      });
    }
    const inset = height * .068;
    b.box(0, height - .09, 0, width - inset, .18, depth - inset, 0x8c7860);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const px = sx * (width - inset - .35) * .5, pz = sz * (depth - inset - .35) * .5;
      b.box(px, height + .18, pz, .38, .39, .38, masonry);
      b.box(px, height + .39, pz, .45, .055, .45, 0xffebc5);
    }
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
    for (const x of [-2.32, 2.32]) {
      b.box(x, 1.64, 1.46, .2, 2.68, .2, 0x73412b);
      b.box(x, 2.73, 1.46, .46, .16, .31, 0x975630);
      b.box(x, .44, 1.46, .34, .29, .35, 0xcdba9e);
      b.box(x, 1.6, -.08, .23, 2.6, 2.78, 0x8e7560);
    }
    b.box(0, 2.93, .03, 5.46, .23, 3.92, 0x584233);
    b.box(0, 3.12, .02, 5.36, .16, 3.91, 0xb89064);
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
      b.rock(x, .09, 0, .24, .19, .23, 0x857568);
      b.beam([x, .09, 0], [x * .98, 1.91, 0], .055, 0x634536, 7, .044);
      b.box(x * .98, 1.81, 0, .12, .07, .13, 0xbf7933);
    }
    b.box(0, 1.93, 0, 1.16, .112, .126, 0x784227);
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * .113;
      b.tri([x - .047, 1.969, .066], [x + .047, 1.969, .066], [x, 1.887, .066], paint[i % paint.length]);
    }
    for (let i = -2; i <= 2; i++) {
      const x = .16 * i;
      const drop = .74 - Math.abs(i) * .102;
      b.beam([x, 1.9, 0], [x, 1.7, 0], .008, 0x583932, 4);
      b.cyl(x, 1.7 - drop * .5, 0, .042, .046, drop, 0xd69c4c, 8);
      b.cyl(x, 1.7 - drop, 0, .049, .059, .046, 0xf1c469, 8);
    }
    b.beam([0, 1.73, .1], [0, .81, .1], .007, 0x8c5a3f, 4);
    b.box(0, .77, .1, .14, .14, .035, 0x237778, 0, 0, Math.PI / 4);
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
      b.tri([px - .025, y, pz], [px + .025, y, pz], [px + .03, y + h, pz], 0x416443);
      const center = [px + .03, y + h, pz];
      for (let pet = 0; pet < 4; pet++) {
        const a = TAU * pet / 4;
        b.tri(center, [px + .03 + cos(a - .57) * .062, y + h + .044, pz + sin(a - .57) * .062],
          [px + .03 + cos(a + .57) * .062, y + h + .05, pz + sin(a + .57) * .062], petal);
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
        const stone = i % 4 === 0;
        const shade = stone ? [0x706259, 0x907969, 0xa89681] : [0x526e41, 0x709248, 0x9eaf55];
        b.rock(tx, ty + r * .17, tz, r, r * (stone ? .34 : .68), r * .83, shade[j], 0, tx);
      }
      b.grass(tx, ty, tz, .24 + .39 * b.rand(), j % 3 === 0 ? 0x9faf52 : 0x719143);
    }
    b.shadow(x, b.ground(x, z) + .018, z, .95 * size, 1.14 * size, .21);
  }
}

function overlook(b) {
  b.group(0, 0, -61, 0, () => {
    let last;
    for (let i = -6; i <= 6; i++) {
      const x = i * 2.04, z = i * i * .08 - .7;
      b.box(x, .465, z, .138, 1.03, .14, 0x78523b);
      b.box(x, .98, z, .164, .095, .167, 0xdaa452);
      if (last) {
        const middle = [(x + last[0]) * .5, .61, (z + last[2]) * .5];
        b.beam(last, middle, .027, 0xb89259, 5);
        b.beam(middle, [x, .86, z], .027, 0xb89259, 5);
      }
      last = [x, .86, z];
    }
    b.block(0, -.64, 9.8, .22);
    b.block(-8.43, .71, 8.65, .3, .301);
    b.block(8.43, .71, 8.65, .3, -.301);
    for (const side of [-1, 1]) {
      const x = side * 5.2;
      for (const dx of [-.89, .89]) b.rock(x + dx, .16, 3, .29, .26, .33, 0x766759);
      b.box(x, .416, 3, 2.64, .14, .56, 0x8f5437);
      b.block(x, 3, 2.58, .56);
      b.shadow(x, .015, 3, 1.7, .52, .36);
    }
  });
}

export function buildAsir(b) {
  mountainChain(b, -94, 10, Math.PI / 2, 222, 24, 0x638493);
  mountainChain(b, -70, -10, Math.PI / 2, 177, 13, 0x406f6e);
  mountainChain(b, -53, -7, Math.PI / 2, 142, 6, 0x3c6c58);
  mountainChain(b, -15, -143, .03, 241, 29, 0x7889a4);
  mountainChain(b, 0, -119, -.065, 217, 17, 0x59798a);
  mountainChain(b, -8, -96, 0, 174, 8.5, 0x47766c);
  mountainChain(b, 75, 1, -Math.PI / 2, 195, 37, 0x40674d);
  fields(b, 1, 7);
  fields(b, -1, 6);
  for (const tower of [
    [9.23, -6.2, 6.6, 6.5, 3, -.21], [15.65, -7.7, 6.1, 6.2, 4, -.22],
    [9.15, -13.5, 6.55, 6.1, 4, .045], [15.83, -15.3, 6.29, 6.62, 5, -.12],
    [23.2, -13.8, 7.4, 6.3, 5, -.21], [22.5, -5.6, 5.8, 6.1, 3, -.25],
    [9.65, -26, 5.5, 5.5, 3, .07], [16.58, -28.3, 7, 5.5, 4, -.14],
    [22, -31.9, 5.8, 5.9, 3, -.11], [28, -23, 5.6, 6.7, 4, -.29],
    [22.43, 16.2, 5.8, 5.8, 3, -.4], [29.6, 12.8, 6.6, 6, 4, -.29],
  ]) stoneTower(b, ...tower);
  guestRoom(b);
  brassChimes(b);
  for (const [x, z, h] of [[-6.77, 10.25, 6.35], [8.67, 15.88, 5.76], [7.49, -19, 5.72], [-7.92, -46.2, 5.1]]) {
    highlandTree(b, x, z, h, true);
  }
  for (const [x, z, h] of [
    [-8.6, 38, 6], [-6.4, 32, 5.1], [13, 40, 6.45], [-13, 20, 5.2], [12.8, 23, 6.8],
    [-9.8, -4, 5.6], [-12, -9, 4.95], [-10.7, -18.5, 5.15], [-7.5, -21.6, 4.38], [5.7, -22, 4.62],
    [6.1, -31.8, 6.23], [-13, -35, 4.78], [9, -42, 6.2], [6.25, -44, 4.1], [-11.3, -52, 6.5],
    [10.8, -53, 6.65], [13.2, -51, 5.69], [11, 63, 4.57], [-8.3, 57, 5.16], [-12, 52, 6.35],
  ]) highlandTree(b, x, z, h);
  mountainFlowers(b);
  meadow(b);
  overlook(b);
}
