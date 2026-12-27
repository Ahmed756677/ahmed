import { activePilot } from './experience.js';

import { airRelief } from './topography.js';

// Compressed flight chart. x is east, s is north (Three's -Z).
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
// Keep the highland launch shelf and the receiving glove stable on level
// ground. Everywhere else the terrain is sampled from a shared height field.
export function groundHeight(x,s) {
  const y=airRelief(x,s);
  const launch=(x+85)**2+(s+340)**2;
  if(launch<33**2)return lerp(23,y,ease(clamp((Math.sqrt(launch)-10)/23,0,1)));
  const oasis=(x-305)**2+(s-81)**2;
  if(oasis<44**2)return lerp(3,y,ease(clamp((Math.sqrt(oasis)-23)/21,0,1)));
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
    wingCycle:.12, wingPower:0, target: 1, view: 0, lookX: 0, lookY: 0, lookDelay: 0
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
  f.assist = false;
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
  if(f.phase==='perched')return;
  f.time += dt;
  const direct=activePilot(input);
  if(direct)f.assist=false;
  const stroke = (f.time+.5)%8.9;
  const glide=ease(clamp(stroke/.6,0,1))*(1-ease(clamp((stroke-2.1)/1.05,0,1)));
  const power=f.phase==='landing'?.7-.4*f.progress:f.phase==='takeoff'?.97:
    input.brake?.24:input.boost?.87:Math.max(.03+.64*glide,clamp(f.climb/15,0,.75));
  f.wingPower=lerp(f.wingPower,power,1-Math.exp(-dt*7));
  f.wingCycle+=dt*(input.boost?1.85:f.phase==='takeoff'?1.74:1.22+.19*f.speed/43);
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
  let steer = (direct && input.turn) || clamp(headingError * 1.6, -1, 1);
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
  const vertical = (direct && input.lift) || (f.assist ? clamp((goalHeight - f.y) * .085, -1, 1) : 0);
  f.climb = damp(f.climb, vertical * (f.boost ? 23 : 16), 4.9, dt);
  const fromX=f.x,fromS=f.s;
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

  if(final || forward<1e-6)return;
  // Count a pass only when the closest point on this actual motion segment
  // lies in the opening. Turning on the spot cannot trip a neighbouring ring.
  const gate=route[f.target];
  const dx=f.x-fromX,ds=f.s-fromS;
  const u=((gate.x-fromX)*dx+(gate.s-fromS)*ds)/(dx*dx+ds*ds);
  if(u<0 || u>1)return;
  const lateral=Math.hypot(gate.x-fromX-dx*u,gate.s-fromS-ds*u);
  const verticalGap=gate.y-lerp(previous,f.y,u);
  if ((lateral/gateRadius)**2+(verticalGap/gateHeight)**2<=1) {
    f.target++;
    navigate(f);
    return 'beacon';
  }
}
