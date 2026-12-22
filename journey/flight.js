// Compressed, hand-drawn flight chart. x is east, s is north (Three's -Z).
// These are game units, not geographic coordinates or navigational data.
const stops = [
  ['asir',    -85, -340,  0, 'Asir',             'عسير'],
  ['jazan',   -78, -429, 38, 'Jazan',            'جازان'],
  ['najran',   -4, -389, 49, 'Najran',           'نجران'],
  ['baha',   -132, -245, 60, 'Al Bahah',         'الباحة'],
  ['jeddah', -226, -158, 34, 'Historic Jeddah',  'جدة التاريخية'],
  ['sea',    -272, -107, 22, 'Red Sea',          'البحر الأحمر'],
  ['madinah',-237,   32, 42, 'Madinah',          'المدينة المنورة'],
  ['alula',  -307,  150, 53, 'AlUla',            'العلا'],
  ['tabuk',  -411,  264, 43, 'Tabuk',            'تبوك'],
  ['jawf',   -210,  355, 32, 'Al Jawf',          'الجوف'],
  ['north',  -165,  414, 48, 'Northern Borders', 'الحدود الشمالية'],
  ['hail',   -125,  207, 58, 'Hail',             'حائل'],
  ['qassim',   -1,  140, 36, 'Al Qassim',        'القصيم'],
  ['najd',    132,   28, 51, 'Riyadh',           'الرياض'],
  ['eastern', 341,  139, 34, 'Al Khobar',        'الخبر'],
  ['ahsa',    305,   81,  0, 'Al Ahsa',          'الأحساء']
];

export const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
export const wrapAngle = a => Math.atan2(Math.sin(a), Math.cos(a));
const ease = t => t * t * (3 - 2 * t);
const lerp = (a, b, k) => a + (b - a) * k;
const damp = (value, goal, k, dt) => lerp(value, goal, 1 - Math.exp(-k * dt));
const west = [[-900, 120], [-490, -63], [-427, -94], [-360, -106], [-254, -182],
  [-196, -194], [-160, -237], [-70, -268], [17, -327], [129, -412], [202, -486], [296, -506], [900, -490]];
const east = [[-900, 790], [-50, 660], [51, 405], [100, 385], [149, 347],
  [195, 318], [244, 235], [305, 219], [380, 378], [900, 515]];

function shoreAt(points, s) {
  for (let i = 1; i < points.length; i++) {
    const [start, a] = points[i - 1], [end, b] = points[i];
    if (s <= end) return lerp(a, b, clamp((s - start) / (end - start), 0, 1));
  }
  return points.at(-1)[1];
}

// A shared surface for the low-poly mesh, flight envelope and illustrated view.
// West-coast escarpment, inland rocky ridges, eastern dunes and two level perches.
export function groundHeight(x, s) {
  const coast = shoreAt(west, s) + Math.sin(s * .19) * 1.6 + Math.cos(s * .052) * 2.4;
  const distance = Math.min(x - coast, shoreAt(east, s) + Math.cos(s * .14) * 2 - x);
  if (distance < 0) return Math.max(-6, distance * .44);
  const ridge = Math.exp(-(((x - coast - 47) / 44) ** 2));
  const rock = Math.sin(x * .093 + s * .045) * Math.cos(s * .15) + Math.cos(x * .24 - s * .067) * .42;
  const dunes = Math.sin(.09 * x + .05 * s + Math.sin(.027 * s) * 2) * .88;
  const interior = 3.6 + dunes + (1 + Math.sin(s * .022 + x * .031)) * (1.6 + rock);
  const y = (interior + ridge * (12.5 + rock * 6.7)) * ease(clamp(distance / 18, 0, 1));
  const launch = (x + 85) ** 2 + (s + 340) ** 2;
  if (launch < 38 ** 2) return lerp(23, y, ease(clamp((Math.sqrt(launch) - 11) / 27, 0, 1)));
  const oasis = (x - 305) ** 2 + (s - 81) ** 2;
  if (oasis < 50 ** 2) return lerp(3, y, ease(clamp((Math.sqrt(oasis) - 25) / 25, 0, 1)));
  return y;
}

export const route = stops.map(([id, x, s, height, en, ar]) => {
  const ground = Math.max(0, groundHeight(x, s));
  return { id, x, s, en, ar, ground, y: height ? Math.max(ground + 22, height) : ground + 1.8 };
});

export const gateRadius = 18;
export const gateHeight = 13;
export const landingRadius = 15;
const last = route.length - 1;
const destination = route[last];
const floorAt = (x, s) => Math.max(0, groundHeight(x, s));

function navigate(f) {
  const goal = route[f.target];
  const east = goal.x - f.x, north = goal.s - f.s;
  f.distance = Math.hypot(east, north);
  f.bearing = wrapAngle(Math.atan2(east, north) - f.heading);
  f.clearance = f.y - floorAt(f.x, f.s);
  f.altitudeDelta = goal.y - f.y;
  f.landingHint = f.target !== last ? null
    : f.distance > landingRadius ? 'near'
    : f.clearance > 21 ? 'high'
    : f.speed > 14 ? 'fast' : 'ready';
}

export function createFlight(offset = 0, { airborne = false } = {}) {
  const start = route[0], first = route[1];
  const heading = Math.atan2(first.x - start.x, first.s - start.s);
  const x = start.x + clamp(offset, -6, 6) * Math.cos(heading);
  const s = start.s - clamp(offset, -6, 6) * Math.sin(heading);
  const f = {
    phase: 'takeoff', progress: 0, time: 0, x, s, y: start.y, heading,
    pitch: 0, bank: 0, speed: 0, climb: 0, boost: false, brake: false, assist: false,
    target: 1, view: 0, lookX: 0, lookY: 0, lookDelay: 0
  };
  // A visit from space joins the route in the air. The overlook still has
  // its own on-deck takeoff and always starts before the first beacon.
  if (airborne) {
    f.phase = 'flying';
    f.y = first.y;
    f.speed = 9;
  }
  navigate(f);
  return f;
}

// Touchdown is an explicit player decision. Missing the meadow leaves the falcon
// fully manoeuvrable, including braking to a hover and turning in place.
export function requestLanding(f) {
  if (f.phase !== 'flying' || f.landingHint !== 'ready') return false;
  f.phase = 'landing';
  f.progress = 0;
  f.boost = f.brake = false;
  f.approach = { x: f.x, s: f.s, y: f.y, heading: f.heading, speed: f.speed };
  f.lookDelay = 0;
  return true;
}

function settle(f, dt) {
  const a = f.approach;
  f.progress = Math.min(1, f.progress + dt / 2.65);
  const k = ease(f.progress);
  // Fly in on a curved final, then flare just above the palm grove.
  const toward = Math.atan2(destination.x - a.x, destination.s - a.s);
  const lead = Math.min(6, a.speed * .65) * Math.sin(f.progress * Math.PI);
  if (Math.hypot(destination.x - a.x, destination.s - a.s) > 2) {
    f.heading = wrapAngle(a.heading + wrapAngle(toward - a.heading) * ease(Math.min(1, f.progress * 2.1)));
  }
  f.x = lerp(a.x, destination.x, k) + Math.sin(a.heading) * lead;
  f.s = lerp(a.s, destination.s, k) + Math.cos(a.heading) * lead;
  f.y = lerp(a.y, destination.y, ease(clamp((f.progress - .36) / .64, 0, 1)));
  f.speed = a.speed * (1 - k);
  f.pitch = -.23 * Math.sin(k * Math.PI * 1.6);
  f.bank = damp(f.bank, 0, 4, dt);
  navigate(f);
  if (f.progress === 1) return 'landed';
}

// All renderers share this fixed-substep simulation. There is no timed destination
// advance: even with steering assistance a beacon is awarded only on a physical pass.
export function fly(f, input, dt) {
  f.time += dt;
  if (f.lookDelay > 0) f.lookDelay -= dt;
  else {
    f.lookX = damp(f.lookX, 0, 3, dt);
    f.lookY = damp(f.lookY, 0, 3, dt);
  }
  if (f.phase === 'landing') return settle(f, dt);
  if (f.phase === 'takeoff') {
    f.progress = Math.min(1, f.progress + dt / 2.1);
    f.y = lerp(route[0].y, route[1].y, ease(f.progress));
    f.pitch = .48 * Math.sin(f.progress * Math.PI);
    f.speed = 19 * ease(f.progress);
    f.x += Math.sin(f.heading) * f.speed * dt;
    f.s += Math.cos(f.heading) * f.speed * dt;
    if (f.progress === 1) f.phase = 'flying';
    navigate(f);
    return;
  }

  const final = f.target === last;
  const guide = f.assist && !(final && f.distance < 10);
  const headingError = guide ? f.bearing : 0;
  let steer = input.turn || clamp(headingError * 1.6, -1, 1);
  // The horizon extends beyond the playable chart. Turn back softly at the rim.
  const rim = Math.max(Math.abs(f.x), Math.abs(f.s));
  if (rim > 515) {
    const inward = wrapAngle(Math.atan2(-f.x, -f.s) - f.heading);
    steer = lerp(steer, clamp(inward * 2, -1, 1), ease(clamp((rim - 515) / 25, 0, 1)));
  }
  const autoSlow = f.assist && !input.boost;
  f.boost = !!input.boost && !input.brake;
  f.brake = !!input.brake;
  const cruise = f.brake ? 0 : f.boost ? 43
    : autoSlow && final ? clamp((f.distance - 6) * .38, 0, 20)
    : autoSlow && Math.abs(headingError) > .7 ? 12 : 20;
  f.speed = damp(f.speed, cruise, f.brake ? 4 : 1.95, dt);
  f.bank = damp(f.bank, steer * .79, 5.8, dt);
  f.heading = wrapAngle(f.heading + f.bank * (2.33 - f.speed * .015) * dt);

  const goalHeight = final ? destination.ground + 15 : route[f.target].y;
  const vertical = input.lift || (f.assist ? clamp((goalHeight - f.y) * .085, -1, 1) : 0);
  f.climb = damp(f.climb, vertical * (f.boost ? 23 : 16), 4.9, dt);
  const forward = f.speed * dt * Math.cos(f.pitch);
  f.x += Math.sin(f.heading) * forward;
  f.s += Math.cos(f.heading) * forward;
  const ahead = Math.min(13, f.speed * .53);
  const floor = Math.max(floorAt(f.x, f.s) + 12,
    floorAt(f.x + Math.sin(f.heading) * ahead, f.s + Math.cos(f.heading) * ahead) + 10);
  const previous = f.y;
  f.y = clamp(f.y + f.climb * dt, floor, 124);
  const rise = (f.y - previous) / dt;
  f.pitch = damp(f.pitch, clamp(Math.atan2(rise, Math.max(f.speed, 17)), -.67, .6), 6, dt);
  navigate(f);

  // Cross the plane of the ring. A close off-centre pass counts at its
  // nearest point, so the hoop stays in view until the rider reaches it.
  const inGate = (f.distance / gateRadius) ** 2 + (f.altitudeDelta / gateHeight) ** 2 <= 1;
  if (!final && inGate && (f.distance <= 1.2 || Math.abs(f.bearing) >= Math.PI / 2)) {
    f.target++;
    navigate(f);
    return 'beacon';
  }
}
