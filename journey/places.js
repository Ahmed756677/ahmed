import { text } from './language.js';

// One world metre is one unit. Local scenery looks down the trail toward -Z.
// Geography is compressed, with a short detour to the Gulf before Najd.
export const spacing = 168;
export const places = [
  { id: 'ahsa', name: text('Al Ahsa','الأحساء'), tagline: text('Among the palms','بين النخيل'),
    action: text('Open the water gate','افتح الساقية'),
    memory: text('Water runs through the date gardens again.','عاد الماء يجري بين النخيل.'),
    point: [-2.12, 1.2, 5], height: 1.4,
    sand: 0xc99861, path: 0xedc68c, sky: ['#4988a5', '#9fc9cb', '#ffdaaa', '#ebae81'], haze: 0xffd9ac },
  { id: 'eastern', name: text('Eastern Province','الشرقية'), tagline: text('Al Khobar Corniche','كورنيش الخبر'),
    action: text('Light the water tower','أضئ برج المياه'),
    memory: text('The tower lights up over the Gulf.','أضاء البرج فوق مياه الخليج.'),
    point: [2.25, 1.35, 5], height: 1.4, approach:26, pitch:.047, yaw:.22,
    sand: 0xd6bd92, path: 0xe6ceaa, sky: ['#347aab', '#97d4dd', '#ffebc3', '#efbb8a'], haze: 0xd4e3da },
  { id: 'najd', name: text('Najd','نجد'), tagline: text('The heart of the desert','في قلب الصحراء'),
    action: text('Light the campfire','أشعل نار المخيم'),
    memory: text('The coffee is warming by the fire.','فاحت رائحة القهوة على الجمر.'),
    point: [-2.28, .34, 4.45], height: 4,
    sand: 0xcd8245, path: 0xeab276, sky: ['#537ea2', '#b0c8ca', '#ffce96', '#de8c58'], haze: 0xffd3a5 },
  { id: 'hail', name: text('Hail','حائل'), tagline: text('A’arif Fort and the Aja Mountains','قلعة أعيرف وجبال أجا'),
    action: text('Release the falcon','أطلق الصقر'),
    memory: text('The falcon glides over Aja.','حلّق الصقر فوق جبال أجا.'),
    point: [-2.24, 1.52, 5], height: 6, approach:27, pitch:.11,
    sand: 0xc19768, path: 0xe6ba7e, sky: ['#576699', '#aab7d1', '#ffca96', '#d78c5d'], haze: 0xf0c3a1 },
  { id: 'alula', name: text('AlUla','العلا'), tagline: text('The sandstone valley','وادي الحجر الرملي'),
    action: text('Align the star','حاذِ النجمة مع القوس'),
    memory: text('A star slips through the arch.','مرّت نجمة من تحت القوس.'),
    point: [-2.38, 1.32, 4], height: 6, approach:35, pitch:.12,
    sand: 0xc77547, path: 0xeaa46d, sky: ['#576b99', '#b0b9d0', '#ffb989', '#bb6d55'], haze: 0xffceb1 },
  { id: 'jeddah', name: text('Historic Jeddah','جدة التاريخية'), tagline: text('The lanes of Al Balad','أزقّة البلد'),
    action: text('Light the lantern','أضئ الفانوس'),
    memory: text('One lantern lights the whole lane.','أضاء فانوس واحد الزقاق كله.'),
    point: [2.25, 2.05, 4.9], height: 1.5,
    sand: 0xbb997c, path: 0xe0ba93, sky: ['#4a7597', '#95c7cc', '#ffd2ae', '#e49b73'], haze: 0xffdbb8 },
  { id: 'sea', name: text('Red Sea','البحر الأحمر'), tagline: text('Beyond the reef','وراء الشعاب المرجانية'),
    action: text('Wake the reef','أيقظ الشعاب'),
    memory: text('A ribbon of light follows your boat.','امتدّ خلف قاربك خيط من نور.'),
    point: [2, .72, 4], height: 0,
    sand: 0xcda676, path: 0xe5c99f, sky: ['#2e769c', '#75c3d0', '#ffeac6', '#e3c1a1'], haze: 0xffe8c6 },
  { id: 'asir', name: text('Asir','عسير'), tagline: text('Above the clouds','فوق السحاب'),
    action: text('Ring the chimes','حرّك الأجراس'),
    memory: text('The valley answers in the wind.','تردّد صدى الأجراس في الوادي.'),
    point: [2.38, 1.38, 4], height: 16, pitch:.12,
    sand: 0x829546, path: 0xc89b69, sky: ['#4778a4', '#9fc2d2', '#ffe4bb', '#adbec3'], haze: 0xe0ded1 },
];
export const stops = Object.freeze(Object.fromEntries(places.map(({id},i)=>[id,i])));
export const gulfCenter = stops.eastern * spacing;
export const seaStart = stops.jeddah * spacing + 68;
export const seaEnd = stops.sea * spacing + 64;
export const firstStep = -61;
export const lastStep = stops.asir * spacing + 61;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const mix = (a, b, t) => a + (b - a) * t;

export function smooth(a, b, value) {
  const t = clamp((value - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

export function randomSeed(seed) {
  let x = seed >>> 0;
  return () => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return x / 4294967296;
  };
}

export function regionAt(s) {
  if (isBoating(s)) return stops.sea;
  if (s > seaEnd) return stops.asir;
  return clamp(Math.round(s / spacing), 0, stops.jeddah);
}

export function pathX(s) {
  const n = Math.floor(s / spacing);
  if (n < 0 || n >= stops.jeddah) return 0;
  const t = clamp((s - n * spacing - 48) / (spacing - 96), 0, 1);
  return (n % 2 ? -1 : 1) * 7 * Math.sin(Math.PI * t) ** 2;
}

export function floorY(s) {
  if (s < 0) return places[0].height;
  if (s >= stops.asir * spacing) return places[stops.asir].height;
  if (isBoating(s)) return 0;
  if (s >= seaStart-20 && s < seaStart) return mix(places[stops.jeddah].height, .05, smooth(seaStart - 20, seaStart, s));
  if (s > seaEnd) return mix(.05, places[stops.asir].height, smooth(seaEnd, stops.asir * spacing - 48, s));
  const n = Math.floor(s / spacing);
  const t = smooth(n * spacing + 48, (n + 1) * spacing - 48, s);
  return mix(places[n].height, places[n + 1].height, t);
}

export function canalX(s) {
  return -6.4 + .5 * Math.sin((s + 4) * .20) + .8 * Math.sin(s * .082);
}

export function terrainY(x, s) {
  const base = floorY(s);
  const ax = Math.abs(x - pathX(s));
  const side = smooth(12, 44, ax);
  const rough = Math.sin(x * .183 + s * .055) * .72 + Math.sin(s * .14 - x * .114) * .45;
  if (s >= seaStart && s <= seaEnd) return -1.75 - .7 * Math.sin(Math.PI * (s - seaStart)/(seaEnd - seaStart));
  if (s > seaEnd) {
    const slope = (x > 0 ? .245 : -.295) * Math.max(0, Math.abs(x) - 15);
    const valley = 25 * smooth(lastStep+1, lastStep+16, s);
    return base + smooth(seaEnd, seaEnd + 38, s) * slope + smooth(65, 118, ax) * rough * 4 - valley;
  }
  if (s < 61) {
    const channel = (1 - smooth(1.44, 2.04, Math.abs(x - canalX(s)))) * smooth(-54, -46, s) * smooth(57, 48, s);
    return base + side * (rough + .5) - channel * 1.05;
  }
  const coast = 1-smooth(55,69,Math.abs(s-gulfCenter));
  if (coast>0 && x>6) return mix(base, -.55, coast*smooth(6,6.7,x));
  const sandstone = s - stops.alula * spacing;
  const rocks = Math.max(smooth(-93,-44,sandstone)*smooth(85,55,sandstone),
    1-smooth(55,87,Math.abs(s-stops.hail*spacing)), coast);
  const dunes = 1-smooth(48,99,Math.abs(s-stops.najd*spacing));
  const d = mix(side, smooth(31, 59, ax), rocks);
  return base + d * Math.max(-.4, (rough + .72) * (1.25 + 4 * dunes)) * smooth(seaStart, seaStart - 30, s);
}

export function isBoating(s) {
  return s >= seaStart && s <= seaEnd;
}

export function pointFor(index) {
  const place = places[index];
  const [x,y,z] = place.point;
  return { x, y: place.height + y, s: index * spacing - z };
}

// Legacy saves predate two stops. Decode them against the original order once,
// then keep permanent place IDs so that translation and route edits are safe.
const oldRoute = ['ahsa','najd','alula','jeddah','sea','asir'];
const progressKey = 'suhail.stars.v2';
const lapKey = 'suhail.lap.v1';
function decodeStars(ids) {
  return new Set(ids.filter(id=>typeof id === 'string' && Object.hasOwn(stops,id)).map(id=>stops[id]));
}
export function loadProgress(storage) {
  try {
    const saved = storage.getItem(progressKey);
    const records = JSON.parse(saved ?? storage.getItem('suhail.stars.v1'));
    if (!Array.isArray(records)) return new Set();
    const ids = saved == null ? records.filter(Number.isInteger).map(i=>oldRoute[i]) : records;
    return decodeStars(ids);
  } catch { /* A private window still gets a full journey this session. */ }
  return new Set();
}

// Each new trip can ring the chimes and light the lanterns again. Its stars
// are tracked separately so replaying never erases a completed constellation.
export function loadLap(storage, collection) {
  if (collection.size === places.length) {
    try {
      const ids = JSON.parse(storage.getItem(lapKey));
      if (Array.isArray(ids)) return decodeStars(ids);
    } catch { /* Fall back to the existing collection. */ }
  }
  return new Set(collection);
}

export function saveProgress(storage, collection, lap = collection) {
  try {
    storage.setItem(progressKey, JSON.stringify([...collection].map(i=>places[i].id)));
    if (collection.size === places.length) {
      storage.setItem(lapKey, JSON.stringify([...lap].map(i=>places[i].id)));
    }
    return true;
  } catch { return false; }
}
