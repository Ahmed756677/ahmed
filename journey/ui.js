import { arabic, text, formatNumber, worldLabel } from './language.js';
import { route } from './flight.js';

const drawings = {
  falcon: '<path d="m2 6 8 4 2-3 4 1-1 2 7-4-6 9-4-1-4 4 1-6z"/>',
  camera: '<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="3.3"/>',
  course: '<circle cx="12" cy="12" r="9"/><path d="m16 7-2.7 7-6.3 3 3-7z"/>',
  bearing: '<path d="m12 2 7 17-7-4-7 4z" fill="currentColor" stroke="none"/>',
  map: '<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16"/>',
  sound: '<path d="M4 9h4l5-5v16l-5-5H4zM16 8c3 2 3 6 0 8m2-11c5 4 5 10 0 14"/>',
  muted: '<path d="M4 9h4l5-5v16l-5-5H4zM17 9l5 6m0-6-5 6"/>',
  settings: '<path d="M3 7h6m4 0h8M3 17h10m4 0h4"/><circle cx="11" cy="7" r="2.2"/><circle cx="15" cy="17" r="2.2"/>',
  home: '<path d="m3 11 9-8 9 8m-16-1v10h5v-6h4v6h5V10"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  trail: '<path d="M5 20c-3-2-1-6 4-7s9-2 7-5m-1-2 2-3 3 2m-3-2-1 5"/><circle cx="5" cy="20" r="1.25"/>',
  pause: '<path d="M8 5v14m8-14v14" stroke-width="3"/>',
  run: '<path d="m4 6 6 6-6 6m9-12 6 6-6 6" stroke-width="2.2"/>',
  star: '<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z"/>',
  reset: '<path d="M4 11a8 8 0 1 1 2 6m-2-13v7h7"/>',
};

function icon(name, size = 21) {
  return '<svg aria-hidden="true" focusable="false" width="' + size + '" height="' + size +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' +
    drawings[name] + '</svg>';
}

function rose() {
  return '<svg class="trail-rose" aria-hidden="true" viewBox="0 0 48 48" fill="none"><circle cx="24" cy="24" r="17" stroke="currentColor" stroke-opacity=".65"/><path d="M24 1 27 19 38 10 29 21 47 24 29 27 38 38 27 29 24 47 21 29 10 38 19 27 1 24 19 21 10 10 21 19Z" fill="currentColor"/><path d="m24 6 0 18-3-3Zm18 18H24l3-3ZM24 42V24l3 3ZM6 24h18l-3 3Z" fill="#846447"/></svg>';
}

function iconButton(id, drawing, label) {
  return '<button type="button" class="hud-icon" id="' + id + '" title="' + label + '" aria-label="' + label + '">' + icon(drawing) + '</button>';
}

// Small ink-and-wash landmarks on a schematic travelling map, east on the right.
const pins = {
  ahsa: [399, 207], eastern: [448, 144], najd: [317, 153],
  hail: [241, 88], alula: [159, 115],
  jeddah: [173, 235], sea: [118, 186], asir: [254, 302],
};
const vignettes = {
  eastern: '<path d="M-32 9q8-3 15 0t15 0 15 0 16 0m-48 6q5-2 12 0t13 0" fill="none" stroke="#6e9793"/><path d="m-22 5 15-4 19-1 13 5-17 3h-26z" fill="#c4ac82"/><path d="M-4 2-3-13h6L6 2Z" fill="#f4e2ba"/><path d="m-5-13-8-6 1-4q12-4 24 0l1 4-8 6z" fill="#afc5b8"/><path d="M-12-21H12m-21 4h18" stroke="#627c75"/><path d="M-5-25q6-5 10 0m-5-2v-4" fill="none"/>',
  hail: '<path d="m-34 8 9-10 5 2 8-16 6 8 7-3 8 13 6 5Z" fill="#a37762"/><path d="m-28 7 10-10 6-12 1 13 5-4 8 10z" fill="#c6997e"/><path d="m-9 9 14-13 7-13 13 16 8 10z" fill="#aa9074"/><path d="m3-6 2-13 5-1 1 4 5-1 0-5 5 1 1 16Z" fill="#d7ad71"/><path d="m7-13 2 0m8 0 2 0m-8 7v-4l3-1v4" fill="none"/><path d="M-31 10q23-5 58 0" fill="none" stroke="#a29377"/>',
  ahsa: '<ellipse cy="9" rx="29" ry="5" fill="#ccad78"/><path d="M-10 8q4-15 0-29m18 28q2-11 8-18" fill="none" stroke-width="3"/><path d="M-10-21q-9-10-17-3 8 0 13 6-14-5-18 4 10-4 20-3-9 4-10 14 6-7 12-12 5 3 10 11 0-9-8-16 10 0 16 6-4-11-17-9 5-5 12-6-9-2-13 5Zm26 9q-8-9-15-4 7 0 12 5-7 1-11 8 6-5 12-5 8 0 11 5-1-7-8-9 3-2 8-2-4-3-9 2Z" fill="#70906e"/>',
  najd: '<path d="M-28 10h57l-4-3h-47z" fill="#c4a574"/><path d="m-24 7 1-20 6 2 2-3 4 2 1 18h13l1-20 4 2 3-4 3 4 5-2 2 22Z" fill="#c28d5d"/><path d="m-13 3 1-10 15 1v13h-4l-1-5-4-1-2 6h-5z" fill="#d4ae79"/><path d="M-19-7h2m-2 4h2m24-5h3m-3 5h3" stroke="#6d5343"/>',
  alula: '<path d="M-31 9q28-7 62 0l-10 4h-43z" fill="#caa974"/><path d="m-25 8 3-7 5-5 2-10 6-4 2-8 7-1 2 13 6 7 2 14z" fill="#c68155"/><path d="m2 7 4-12 7-3 2-11 6 1 4 18 6 8z" fill="#dd9b63"/><path d="m-12-10 4-3m-8 11 12-2m14 2 9-1" fill="none"/>',
  jeddah: '<path d="m-28 8 55-1-4 6h-45z" fill="#c0a47a"/><path d="M-21 8v-24l8 2v-9l12 2v11l9-3V7Zm30-1v-22l13-2v24z" fill="#f1dab1"/><path d="M-19-12h5v5h-5zm8-6h7v7h-7zm0 10h7v7h-7zm23-6h8v7h-8zm0 10h8v5h-8z" fill="#6c9289"/>',
  sea: '<path d="M-28 9q8-4 15 0t15 0 15 0 15 0m-54 5q6-3 12 0t12 0 12 0" fill="none" stroke="#668f8b"/><path d="m-20 0 39 1-8 6H-11z" fill="#a17350"/><path d="M0 0v-24M-2-22l-13 19H-3z" fill="#f7e8bd"/><path d="m3-20 13 18H3z" fill="#caa569"/>',
  asir: '<path d="m-33 9 15-22 8 10 9-23 18 22 6-7L34 9z" fill="#6f8b77"/><path d="m-33 9 15-22-5 17 12-7-5 11zM-1-26l-7 23L0-9l17 5z" fill="#a6af8c"/><path d="m-32 11 22-10 8 3 13-13 23 20z" fill="#8c9b7e"/><path d="m-15 10 10-4 5 2 13-8m-5 10 7-4 5 2" stroke="#596e60" fill="none"/>',
};

function landscapeMap(places) {
  const coast = 'M91 52 153 41 175 19 219 37 250 40 282 50 327 59 372 73 393 98 402 113 431 126 446 144 460 147 474 185 494 191 512 194 557 217 550 271 500 307 420 331 372 324 341 333 299 331 280 351 262 346 245 324 222 303 211 276 190 256 177 233 158 208 146 182 135 159 132 137 118 122 115 106 104 87Z';
  const clusters = [
    [110,75,0.7],[136,115,0.8],[156,148,0.85],[174,177,1],
    [188,204,0.75],[214,249,1],[230,277,0.8],[284,310,0.8],
  ].map(([x,y,s]) => '<path transform="translate('+x+' '+y+') scale('+s+')" d="m-9 5 5-9 6 8m-4-3 4-7 5 9m-4-4 3-6 5 8" />').join('');
  const dunes = [
    [236,72],[272,90],[323,107],[412,140],[429,244],
    [459,228],[486,211],[416,278],[373,293],[493,253],
  ].map(([x,y]) => '<path transform="translate('+x+' '+y+')" d="M-12 1q12-5 20 0m-16 4q8-3 14 0"/>').join('');
  const marks = places.map((place,index) => {
    const [x,y] = pins[place.id];
    return '<g class="atlas-mark" data-mark="'+index+'" transform="translate('+x+' '+y+')">' +
      '<circle class="atlas-halo" cy="-2" r="27"/><g stroke="#685640" stroke-width="1.15" stroke-linejoin="round" stroke-linecap="round">'+vignettes[place.id]+'</g><circle cy="18" r="3" fill="#895435"/></g>';
  }).join('');
  return '<svg class="atlas-chart" viewBox="0 0 600 384" aria-hidden="true" focusable="false">' +
    '<defs><pattern id="map-lines" width="46" height="46" patternUnits="userSpaceOnUse"><path d="M46 0H0v46" stroke="#9b8360" stroke-width=".7" fill="none" opacity=".23"/></pattern><clipPath id="map-land"><path d="'+coast+'"/></clipPath></defs>' +
    '<rect width="600" height="384" fill="#ece0c4"/><path d="M0 0h29l69 67 12 43 22 33 10 36 23 42 12 26 27 32 17 34 39 44 25 27h-53l-44-47-32-35-33-52-31-47-25-48-22-44-16-45L0 24zM360 0h240v191l-56-6-32-16-33-16-15-32-31-21-22-26-19-44z" fill="#b7cac0"/>' +
    '<g stroke="#8daaa1" stroke-width=".9" opacity=".8" fill="none"><path d="M34 39q25 27 42 68t42 82 50 89 69 80m-210-317q24 33 37 66t36 76m338-156q14 23 28 37t39 36 57 29m-57-87q13 23 39 34"/><path d="m67 181 8-2 6 2 8-2m3 33 7-2 6 2 7-2m-4 30 8-2 6 2 7-2m417-110 8-2 6 2 7-2"/></g>' +
    '<path d="'+coast+'" fill="#e4d1aa" stroke="#8b7b61" stroke-width="1.4"/><rect width="600" height="384" fill="url(#map-lines)"/>' +
    '<g clip-path="url(#map-land)" fill="none"><path d="M130 56q20 112 84 190t98 98" stroke="#b6ac82" opacity=".22" stroke-width="37"/><g stroke="#99896b" stroke-width=".95">'+clusters+'</g><g stroke="#b49d73" stroke-width="1.25">'+dunes+'</g></g>' +
    '<path d="M399 225Q437 207 448 162Q388 132 317 171Q284 158 241 106Q192 99 159 133Q139 180 173 253Q128 249 118 204Q123 281 254 320" fill="none" stroke="#9d6949" stroke-width="2" stroke-dasharray="2.5 5.5" stroke-linecap="round"/>' + marks +
    '<g transform="translate(537 62)" fill="#766747"><circle r="17" fill="none" stroke="#978565" stroke-width=".8"/><path d="m0-24 3 20 12-8-10 10 19 2-19 3 7 12-10-10-2 19-3-19-12 8 10-11-19-2 19-3-7-12 10 10z"/><text y="-30" text-anchor="middle" font-family="Georgia,serif" font-size="11">'+text('N','ش')+'</text></g>' +
    '<g fill="#677e74" font-family="Georgia,serif" font-size="12" font-style="italic"><text x="477" y="93" text-anchor="middle" transform="rotate(34 477 93)">'+text('Arabian Gulf','الخليج العربي')+'</text></g></svg>';
}

function skyChart() {
  // A north-up sketch using the same coordinate system as the flight surface.
  function project(x,s) { return [205 + x*.319, 154 - s*.26]; }
  const dots = route.map(p => project(p.x,p.s));
  const path = dots.map(([x,y], i) => (i ? 'L':'M')+x.toFixed(2)+' '+y.toFixed(2)).join(' ');
  const coast = 'M44 77 70 75 86 61 105 58 99 48 132 31 167 35 214 54 235 72 258 73 270 82 279 101 304 104 317 118 325 141 348 150 374 148 382 187 344 210 305 231 260 245 224 251 206 265 193 263 185 278 176 275 171 253 154 235 148 217 138 211 129 197 123 173 99 149 81 128 67 111 54 100Z';
  const stampSide = [[-12,0],[-12,6],[13,6],[12,0],[12,0],[-12,4],[-12,3],[12,0],[12,3],[-13,0],[13,1],[-14,0],[1,-12],[2,17],[15,0],[-14,2]];
  const stamps = dots.map(([x,y],i) => '<g data-air-stop="'+i+'" transform="translate('+x+' '+y+')"><circle r="3.75"/><text x="'+stampSide[i][0]+'" y="'+(stampSide[i][1]+3)+'">'+(i?formatNumber(i):'✦')+'</text></g>').join('');
  const stars = Array.from({length:79},(_,i) => '<circle cx="'+((i*173+27)%398)+'" cy="'+((i*47+13)%298)+'" r="'+(i%3?.55:.9)+'"/>').join('');
  const svg = '<svg class="flight-chart" viewBox="0 0 410 304" aria-hidden="true"><rect width="410" height="304" fill="#193545"/>'+
    '<path d="'+coast+'" fill="#304d50" stroke="#9f9e7d" stroke-width=".85"/><g fill="#d5d5b6" opacity=".49">'+stars+'</g>'+
    '<g fill="none" stroke="#aac6ba" opacity=".44" stroke-width=".85"><path d="m64 96 9-9 9 11 7-5 8 10m-17 22 10-12 12 16 5-7 6 7m-1 34 9-10 10 12 7-6 10 11m-2 31 8-9 8 12 4-5 8 11m34-116q24-11 47 5m-52-13q25-11 47 4m-21 118q20-8 39 0t35 2m-69 6q19-8 39 0t35 2m-16-24q23-9 45 1t36 0m-35-15q18-8 34 0"/></g>'+
    '<g transform="translate(372 39)" fill="#ebd9a5"><path d="m0 -9 -5 17 5-4 5 4Z"/><text y="-14" text-anchor="middle" font-size="12">'+text('N','ش')+'</text></g>'+
    '<path class="flight-thread" d="'+path+'"/>'+stamps+
    '<g id="journey-flight-dot"><circle r="9" fill="#1b3543" stroke="#fff1bd"/><path d="M0 -7 -4 5 0 3 4 5Z" fill="#ffe89d"/></g></svg>';
  return {svg,project};
}

function flightButton(id, drawing, name, pointerOnly = false) {
  return '<button type="button" id="journey-'+id+'" class="flight-key'+(pointerOnly?' flight-hold':'')+'">'+icon(drawing,17)+'<span>'+name+'</span></button>';
}

export function createUI(places, actions) {
  const chart = skyChart();
  const placeName = point => text(point.en, point.ar);
  const hud = document.getElementById('hud');
  const home = text('Home', 'الرئيسية');
  const mapTitle = text('Trail map', 'خريطة الدرب');
  const settingsTitle = text('Settings and controls', 'الإعدادات والتحكم');
  hud.hidden = true;
  hud.innerHTML = `
    <header class="trail-heading">
      <div class="trail-wordmark">${rose()}<span>${text('Suhail', 'سهيل')}</span></div>
      <h1 id="journey-place" aria-live="polite" aria-atomic="true"></h1><p id="journey-tagline"></p>
      <div class="trail-stars" id="journey-stars" role="img"></div>
      <div id="journey-instruments" hidden>
        <span class="flight-course" id="journey-course"><span id="journey-needle">${icon('bearing',19)}</span><b id="journey-range"></b></span>
        <span id="journey-altitude"></span><span id="journey-speed"></span>
      </div>
    </header>
    <nav class="trail-tools" aria-label="${text('Journey controls', 'أدوات الرحلة')}">
      ${iconButton('journey-map', 'map', text('Open trail map', 'افتح خريطة الدرب'))}
      ${iconButton('journey-sound', 'sound', text('Mute sound', 'اكتم الصوت'))}
      ${iconButton('journey-settings', 'settings', settingsTitle)}
      <a class="hud-icon" href="../#profile" title="${home}" aria-label="${home}">${icon('home')}</a>
    </nav>
    <div class="trail-controls">
      <p id="journey-toast" class="trail-toast" role="status"></p>
      <div class="trail-stick" aria-hidden="true"><span></span></div>
      <p id="journey-guide"><span class="keyboard-guide"><kbd dir="ltr">WASD</kbd> <span id="journey-steer"></span> <i>·</i> <span class="look-hint"></span></span><span class="touch-guide">${text('Steer with the stick', 'وجّه بالعصا')} <i>·</i> <span class="look-hint"></span></span></p>
      <div class="trail-goal">
        <span id="journey-distance"></span><button id="journey-action" type="button" aria-keyshortcuts="E" hidden><span></span><kbd class="keyboard-guide" aria-hidden="true">E</kbd></button>
        <div id="journey-approach" hidden><span id="journey-flight-hint" role="status"></span>
          <button type="button" id="journey-land" aria-keyshortcuts="E" hidden>${text('Land','اهبط')} <kbd class="keyboard-guide">E</kbd></button></div>
      </div>
      <div class="trail-follow">
        <button id="journey-run" type="button" aria-pressed="false">${icon('run',16)}<span>${text('Run','جري')}</span></button>
        <button id="journey-walk" type="button"><span></span><b></b></button>
      </div>
      <div id="journey-flight-tools" hidden>
        ${flightButton('boost','run',text('Boost','تسريع'),true)}
        ${flightButton('brake','pause',text('Brake','كبح'),true)}
        ${flightButton('camera','camera',text('View','كاميرا'))}
        ${flightButton('assist','course',text('Assist','مساعدة'))}
      </div>
      <p id="journey-air-guide" hidden><span class="keyboard-guide">${text('A/D turn · W/S climb & dive · Shift boost · Space brake','A/D للالتفاف · W/S للصعود والنزول · Shift للتسريع · المسافة للكبح')}</span><span class="touch-guide">${text('Stick to fly · Drag to look','العصا للطيران · اسحب لتلتفت')}</span></p>
    </div>
    <dialog class="trail-dialog atlas-dialog" aria-labelledby="atlas-title">
      <header class="sheet-head"><h2 id="atlas-title">${mapTitle}</h2><button class="sheet-close" aria-label="${text('Close map', 'أغلق الخريطة')}" type="button">${icon('close')}</button></header>
      <div class="atlas-spread"><div class="atlas-picture">${landscapeMap(places)}</div><div class="atlas-list" role="group" aria-label="${text('Destinations', 'وجهات الرحلة')}"></div></div>
      <div class="atlas-air-link"><button type="button" id="journey-fly">${icon('falcon',20)} ${text('Fly from Asir','حلّق من عسير')}</button><button type="button" id="journey-replay" class="flight-key" hidden>${icon('reset',17)} ${text('New journey','جولة جديدة')}</button></div>
      <div id="journey-air-map" hidden>${chart.svg}<div class="flight-legend">
        <p id="journey-air-caption"></p>
        <ol class="air-index" start="0">${route.map((p,i) => '<li data-flight-index="'+i+'"><bdi>'+(i?formatNumber(i):'✦')+'</bdi> '+placeName(p)+'</li>').join('')}</ol>
        <p class="air-map-help"><span class="keyboard-guide">${text('A/D turn · W/S climb and dive · Shift boost · Space brake','A/D للانعطاف · W/S للصعود والغوص · Shift للتسريع · المسافة للكبح')}</span><span class="touch-guide">${text('Steer and climb with the stick. Hold Boost or Brake to change speed.','انعطف واصعد بالعصا. اضغط مطوّلًا على تسريع أو كبح لتغيير سرعتك.')}</span></p>
        <button type="button" id="journey-return" class="flight-key">${text('Return to Asir','العودة إلى عسير')}</button>
        </div>
      </div>
    </dialog>
    <dialog class="trail-dialog settings-dialog" aria-labelledby="settings-title">
      <header class="sheet-head"><h2 id="settings-title">${settingsTitle}</h2><button class="sheet-close" aria-label="${text('Close settings', 'أغلق الإعدادات')}" type="button">${icon('close')}</button></header>
      <div class="settings-body">
        <label class="setting-row" for="journey-quality">${text('Scenery detail','تفاصيل المشهد')}<select id="journey-quality"><option value="auto">${text('Auto','تلقائي')}</option><option value="performance">${text('Performance','أداء أسرع')}</option><option value="high">${text('High','تفاصيل عالية')}</option></select></label>
        <p class="renderer-line">${text('Renderer','محرك العرض')} <span dir="ltr" id="journey-renderer"></span></p>
        <label class="setting-row" for="journey-sky">${text('Sky','السماء')}<select id="journey-sky"><option value="cycle">${text('Day &amp; night','تعاقب الليل والنهار')}</option><option value="day">${text('Day','نهار')}</option><option value="night">${text('Night','ليل')}</option></select></label>
        <p class="flight-sky-note" hidden>${text('The falcon flies at night.','يحلّق الصقر ليلًا.')}</p>
        <label class="setting-row" for="journey-motion">${text('Reduce motion','تقليل الحركة')}<input type="checkbox" id="journey-motion"></label>
        <div class="key-guide"><h3>${text('Controls','طريقة اللعب')}</h3>
        <p class="mode-guide">${text('Ride a camel on land and steer a boat on the Red Sea.', 'اركب الجمل برًّا، وقُد القارب في البحر الأحمر.')}</p><dl>
          <div><dt>${text('Steer','التوجيه')}</dt><dd><bdi dir="ltr">WASD</bdi> ${text('/ arrows','أو الأسهم')}</dd></div><div><dt>${text('Faster ride','زيادة السرعة')}</dt><dd>Shift</dd></div>
          <div class="camera-control"><dt>${text('Look around','انظر حولك')}</dt><dd>${text('Drag or swipe','اسحب الشاشة')}</dd></div><div><dt>${text('Interact','تفاعل')}</dt><dd>E</dd></div>
          <div><dt>${mapTitle}</dt><dd>M</dd></div>
          <div><dt>${text('Follow the trail','اتبع الدرب')}</dt><dd>${text('Space','مفتاح المسافة')}</dd></div><div class="camera-control"><dt>${text('Recenter camera','إعادة توجيه الكاميرا')}</dt><dd>C</dd></div>
        </dl></div><button class="recenter camera-control" id="journey-center" type="button">${icon('reset',16)} ${text('Recenter camera','أعد توجيه الكاميرا')}</button>
      </div>
      <div class="flight-help" hidden>
        <h3>${text('Flight controls','التحكم في الطيران')}</h3>
        <p>${text('Fly through the stars in order. Slow down and descend over Al Ahsa to land.','اعبر النجوم بالترتيب. عند الأحساء خفّف سرعتك وانخفض للهبوط.')}</p>
        <dl>${[
          [text('Turn left / right','التفاف يسارًا / يمينًا'),'A / D · ← →'],
          [text('Climb / dive','صعود / غوص'),'W / S · ↑ ↓'],
          [text('Boost','تسريع'),'Shift'],[text('Brake / hover','كبح / تحويم'),text('Space','المسافة')],
          [text('View','الكاميرا'),'C'],[text('Course assistance','مساعدة التوجيه'),'R'],
          [text('Land','هبوط'),'E'],[text('Flight map','خريطة الطيران'),'M'],
          [text('Pause','توقف'),'Esc'],[text('Free look','التفات'),text('Drag or swipe','اسحب الشاشة')],
        ].map(([label,key])=>'<div><dt>'+label+'</dt><dd><bdi>'+key+'</bdi></dd></div>').join('')}</dl>
      </div>
    </dialog>`;

  const byId = id => hud.querySelector('#journey-' + id);
  const atlas = hud.querySelector('.atlas-dialog');
  const settings = hud.querySelector('.settings-dialog');
  const marks = [...atlas.querySelectorAll('[data-mark]')];
  const stars = places.map(() => {
    const star = document.createElement('span');
    star.innerHTML = icon('star', 14);
    byId('stars').append(star);
    return star;
  });
  let returnFocus = null;
  let ready = false;
  let stickId = null;
  let toastTimer;
  const stick = hud.querySelector('.trail-stick');
  const thumb = stick.firstElementChild;
  let flight = null;
  const held = new Map();
  function releaseThrottle(kind) {
    if (!held.has(kind)) return;
    held.delete(kind);
    actions.throttle(kind, false);
  }
  function releaseControls() {
    releaseStick();
    for (const kind of ['boost','brake']) releaseThrottle(kind);
  }
  for (const kind of ['boost','brake']) {
    const button = byId(kind);
    button.addEventListener('pointerdown', e => {
      if (!flight || e.button !== 0 || held.has(kind)) return;
      e.preventDefault();
      button.setPointerCapture(e.pointerId);
      held.set(kind,e.pointerId);
      actions.throttle(kind,true);
    });
    for (const event of ['pointerup','pointercancel','lostpointercapture']) button.addEventListener(event, e => {
      if (held.get(kind) === e.pointerId) releaseThrottle(kind);
    });
    button.addEventListener('click', e => {
      if (e.detail !== 0 || !flight) return;
      if (held.has(kind)) releaseThrottle(kind);
      else { held.set(kind,'toggle'); actions.throttle(kind,true); }
    });
  }

  function releaseStick() {
    if (stickId === null) return;
    const id = stickId;
    stickId = null;
    if (stick.hasPointerCapture(id)) stick.releasePointerCapture(id);
    thumb.style.transform = '';
    actions.stick(0, 0);
  }
  function isOpen() { return atlas.open || settings.open; }
  function openSheet(dialog) {
    if (!ready || isOpen()) return;
    releaseControls();
    returnFocus = document.activeElement;
    dialog.showModal();
    const currentStop = dialog === atlas && !flight ? dialog.querySelector('[aria-current="location"]') : null;
    (currentStop || dialog.querySelector('.sheet-close')).focus();
  }
  for (const dialog of [atlas, settings]) {
    dialog.querySelector('.sheet-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
    });
    dialog.addEventListener('close', () => {
      const target = returnFocus && returnFocus !== document.body && returnFocus.isConnected ? returnFocus : document.getElementById('world');
      target?.focus({ preventScroll: true });
      returnFocus = null;
    });
  }
  function travel(index) {
    if (flight) return;
    atlas.close();
    actions.travel(index);
  }
  const list = atlas.querySelector('.atlas-list');
  const stops = places.map((place,index) => {
    const stop = document.createElement('button');
    stop.type = 'button';
    stop.dataset.place = place.id;
    const mapLabel = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    mapLabel.setAttribute('text-anchor', 'middle');
    mapLabel.setAttribute('y', '35');
    mapLabel.textContent = place.name;
    marks[index].append(mapLabel);
    const picture = '<svg viewBox="-38 -32 76 50" width="47" height="33" aria-hidden="true" stroke="#685640" stroke-width="1.15" stroke-linejoin="round" stroke-linecap="round">' + vignettes[place.id] + '</svg>';
    stop.innerHTML = picture + '<span></span><i aria-hidden="true">' + icon('star',13) + '</i>';
    stop.querySelector('span').textContent = place.name;
    stop.addEventListener('click', () => travel(index));
    for (const event of ['focus','pointerenter']) stop.addEventListener(event, () => marks[index].classList.add('pointed'));
    for (const event of ['blur','pointerleave']) stop.addEventListener(event, () => marks[index].classList.remove('pointed'));
    marks[index].addEventListener('click', () => travel(index));
    list.append(stop);
    return stop;
  });
  byId('map').addEventListener('click', () => openSheet(atlas));
  byId('settings').addEventListener('click', () => openSheet(settings));
  byId('fly').addEventListener('click', () => { atlas.close(); actions.fly(); });
  byId('return').addEventListener('click', () => { atlas.close(); actions.returnToTrail(); });
  byId('replay').addEventListener('click', () => { atlas.close(); actions.replay(); });
  for (const [id,action] of [['camera','camera'],['assist','assist'],['land','interact']]) {
    byId(id).addEventListener('click', e => {
      actions[action]();
      if (e.detail > 0) document.getElementById('world')?.focus({preventScroll:true});
    });
  }
  byId('sound').addEventListener('click', () => actions.toggleSound());
  byId('walk').addEventListener('click', () => actions.toggleAuto());
  byId('run').addEventListener('click', event => {
    actions.toggleRun();
    if (event.detail > 0) document.getElementById('world')?.focus({ preventScroll: true });
  });
  byId('action').addEventListener('click', () => actions.interact());
  byId('quality').addEventListener('change', e => actions.setQuality(e.target.value));
  byId('sky').addEventListener('change', e => actions.setSky(e.target.value));
  byId('motion').addEventListener('change', e => actions.setReduced(e.target.checked));
  byId('center').addEventListener('click', () => { settings.close(); actions.recenter(); });
  document.addEventListener('keydown', e => {
    if (ready && flight && e.key === 'Escape' && !isOpen() && !e.repeat) {
      e.preventDefault(); openSheet(settings); return;
    }
    const mapKey = e.code === 'KeyM' || e.key.toLowerCase() === 'm';
    if (!ready || !mapKey || e.defaultPrevented || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
    if (settings.open || e.target.closest?.('input,select,textarea,[contenteditable="true"]')) return;
    e.preventDefault();
    if (atlas.open) atlas.close();
    else openSheet(atlas);
  });

  function aimStick(e) {
    const rect = stick.getBoundingClientRect();
    const reach = rect.width * .32;
    const dx = (e.clientX - rect.left - rect.width / 2) / reach;
    const dy = (e.clientY - rect.top - rect.height / 2) / reach;
    const length = Math.max(1, Math.hypot(dx,dy));
    const x = dx / length, y = dy / length;
    thumb.style.transform = 'translate(' + x * reach + 'px,' + y * reach + 'px)';
    actions.stick(x, flight ? -y : y);
  }
  stick.addEventListener('pointerdown', e => {
    if (stickId !== null || e.button !== 0) return;
    stickId = e.pointerId;
    stick.setPointerCapture(stickId);
    e.preventDefault();
    aimStick(e);
  });
  stick.addEventListener('pointermove', e => { if (e.pointerId === stickId) aimStick(e); });
  for (const name of ['pointerup','pointercancel','lostpointercapture']) {
    stick.addEventListener(name, e => { if (e.pointerId === stickId) releaseStick(); });
  }
  window.addEventListener('blur', releaseControls);
  document.addEventListener('visibilitychange', () => { if (document.hidden) releaseControls(); });

  let previous = {};
  const words = {
    takeoff:text('Taking flight','يقلع الصقر'), landing:text('Landing in Al Ahsa','الهبوط في الأحساء'),
    near:text('Approach the landing site','اقترب من موقع الهبوط'), high:text('Descend to land','انخفض للهبوط'),
    fast:text('Brake to land','خفّف سرعتك للهبوط'), ready:text('Clear to land','يمكنك الهبوط الآن'),
  };
  const views = [text('Chase','خلف الصقر'),text('Close','قريبة'),text('Wide','واسعة')];
  function setText(id,content) {
    const el = byId(id);
    if (el.textContent !== content) el.textContent = content;
  }
  function setMode(air) {
    releaseControls();
    document.getElementById('world').setAttribute('aria-label', worldLabel(air));
    hud.classList.toggle('in-flight',air);
    for (const id of ['flight-tools','instruments','air-guide','air-map']) byId(id).hidden = !air;
    for (const selector of ['.atlas-spread','.atlas-air-link','.trail-follow','.key-guide','#journey-stars']) hud.querySelector(selector).hidden = air;
    for (const selector of ['.flight-help','.flight-sky-note']) hud.querySelector(selector).hidden = !air;
    byId('sky').disabled = air;
    hud.querySelector('#atlas-title').textContent = air ? text('Flight map','خريطة الطيران') : mapTitle;
    const mapLabel = air ? text('Open flight map','افتح خريطة الطيران') : text('Open trail map','افتح خريطة الدرب');
    byId('map').title = mapLabel; byId('map').setAttribute('aria-label',mapLabel);
    byId('approach').hidden = true;
    if (air) {
      byId('distance').hidden = true; byId('action').hidden = true; byId('guide').hidden = true;
    }
  }
  function showFlight(f) {
    const target = Math.max(1,Math.min(route.length-1,f.target));
    const name = placeName(route[target]);
    const passed = f.phase === 'landing' ? target : target-1;
    const visited = formatNumber(passed)+text(' of ',' من ')+formatNumber(route.length-1);
    setText('place',name);
    setText('tagline',text('Falcon flight · '+visited+' visited','رحلة الصقر · '+visited));
    const distance = formatNumber(Math.round(f.distance))+text(' m',' م');
    setText('range',distance);
    byId('needle').style.transform = 'rotate('+f.bearing+'rad)';
    const turnDirection = Math.abs(f.bearing) < .14 ? text('Straight ahead','أمامك') :
      f.bearing > 0 ? text('Turn right','اتجه يمينًا') : text('Turn left','اتجه يسارًا');
    byId('course').setAttribute('aria-label',turnDirection+' · '+distance);
    byId('course').title = turnDirection;
    setText('altitude',text('Height ','ارتفاع ')+formatNumber(Math.round(f.clearance))+text(' m',' م'));
    setText('speed',formatNumber(Math.round(f.speed*3.6))+text(' km/h',' كم/س'));
    for (const key of ['boost','brake','assist']) byId(key).setAttribute('aria-pressed',String(Boolean(f[key])));
    const viewLabel = text('Change camera','غيّر الكاميرا')+' · '+(views[f.view] ?? views[0]);
    byId('camera').title = viewLabel; byId('camera').setAttribute('aria-label',viewLabel);
    const glide = f.distance < 120 && Math.abs(f.altitudeDelta) > 12 ?
      (f.altitudeDelta > 0 ? text('Climb to the star','اصعد نحو النجمة') : text('Dive toward the star','انخفض نحو النجمة')) : '';
    const approach = f.landingHint === 'near' && f.distance < 115 && f.clearance > 21
      ? text('Descend toward the green circle','انخفض باتجاه الدائرة الخضراء') : '';
    const hint = words[f.phase] || approach || words[f.landingHint] || glide;
    byId('approach').hidden = !hint;
    setText('flight-hint',hint || '');
    byId('land').hidden = !f.landingHint || f.phase !== 'flying';
    byId('land').disabled = f.landingHint !== 'ready';
    const [x,y] = chart.project(f.x,f.s);
    byId('flight-dot').setAttribute('transform','translate('+x.toFixed(2)+' '+y.toFixed(2)+') rotate('+(f.heading*180/Math.PI).toFixed(1)+')');
    if (target !== previous.airTarget) {
      setText('air-caption',text('Next','الوجهة التالية')+' · '+name+' · '+visited);
      hud.querySelectorAll('[data-air-stop],[data-flight-index]').forEach(mark => {
        const index=Number(mark.dataset.airStop ?? mark.dataset.flightIndex);
        mark.classList.toggle('passed', index < target);
        if (index === target) mark.setAttribute('aria-current','step');
        else mark.removeAttribute('aria-current');
      });
    }
    return target;
  }
  function update(state) {
    const changedMode = Boolean(state.flight) !== Boolean(flight);
    if (changedMode) setMode(Boolean(state.flight));
    flight = state.flight || null;
    const place = places[state.index];
    const changedPlace = previous.index !== state.index || changedMode;
    if (changedPlace) {
      byId('place').textContent = place.name;
      byId('tagline').textContent = place.tagline;
      byId('action').querySelector('span').textContent = place.action;
    }
    const earnedKey = state.earned.join(',');
    if (changedPlace || earnedKey !== previous.earnedKey) {
      const earned = new Set(state.earned);
      byId('replay').hidden = earned.size !== places.length;
      const count = formatNumber(earned.size);
      const total = formatNumber(places.length);
      byId('stars').setAttribute('aria-label', text(count + ' of ' + total + ' stars collected', 'النجوم التي جمعتها: ' + count + ' من ' + total));
      stops.forEach((stop,i) => {
        const here = i === state.index;
        if (here) stop.setAttribute('aria-current', 'location');
        else stop.removeAttribute('aria-current');
        stop.classList.toggle('earned', earned.has(i));
        stop.setAttribute('aria-label', places[i].name + (earned.has(i) ? text(', star collected','، جُمعت نجمة المحطة') : ''));
        stars[i].classList.toggle('earned', earned.has(i));
        marks[i].classList.toggle('current', here);
      });
    }
    if (state.auto !== previous.auto || changedMode) {
      const walk = byId('walk');
      walk.setAttribute('aria-pressed',String(state.auto));
      walk.querySelector('span').innerHTML = icon(state.auto ? 'pause':'trail',18);
      walk.querySelector('b').textContent = state.auto ? text('Pause journey','توقف') : text('Follow the trail','اتبع الدرب');
    }
    if (state.sound !== previous.sound) {
      const sound = byId('sound'), label = state.sound ? text('Mute sound','اكتم الصوت') : text('Turn sound on','شغّل الصوت');
      sound.innerHTML = icon(state.sound ? 'sound' : 'muted');
      sound.setAttribute('aria-label', label);
      sound.title = label;
    }
    if (state.run !== previous.run) byId('run').setAttribute('aria-pressed', String(Boolean(state.run)));
    if (changedPlace || state.boating !== previous.boating) {
      byId('run').hidden = Boolean(state.boating);
      byId('steer').textContent = state.boating ? text('Steer the boat','لتوجيه القارب') : text('Guide the camel','لتوجيه الجمل');
    }
    const collected = state.earned.includes(state.index);
    const canAct = !flight && state.near && !collected;
    const target = collected ? (places[state.index + 1]?.name ?? text('Asir overlook','مطلّ عسير')) : place.action;
    const range = collected ? state.remaining : state.distance;
    const showDistance = !flight && !canAct && Number.isFinite(range) && (!collected || range > 0);
    const meters = showDistance ? Math.max(1, Math.round(range)) : null;
    if (previous.canAct !== canAct) byId('action').hidden = !canAct;
    if (target !== previous.target || meters !== previous.meters) {
      const distance = byId('distance');
      distance.hidden = meters === null;
      if (!distance.hidden) distance.textContent = target + ' · ' + formatNumber(meters) + '\u00a0' + text('m','م');
    }
    if (state.moved !== previous.moved || changedMode) byId('guide').hidden = state.moved || Boolean(flight);
    if (state.backend !== previous.backend) {
      const paper = state.backend === 'Canvas 2D';
      const renderer = byId('renderer');
      renderer.textContent = paper ? text('Canvas 2D','رسم ثنائي الأبعاد') : state.backend;
      renderer.dir = paper && arabic ? 'rtl' : 'ltr';
      hud.querySelector('.keyboard-guide .look-hint').textContent = paper ? text('Click to move','انقر للتحرّك') : text('Drag to look','اسحب لتلتفت');
      hud.querySelector('.touch-guide .look-hint').textContent = paper ? text('Tap to move','المس للتحرّك') : text('Swipe to look','اسحب لتلتفت');
      for (const control of hud.querySelectorAll('.camera-control')) control.hidden = paper;
    }
    if (state.quality !== previous.quality) byId('quality').value = state.quality;
    if (state.skyMode !== previous.skyMode || changedMode) byId('sky').value = flight ? 'night' : state.skyMode ?? 'cycle';
    if (state.mutedMotion !== previous.mutedMotion) byId('motion').checked = state.mutedMotion;
    const airTarget = flight ? showFlight(flight) : null;
    previous = { ...state, earnedKey, canAct, meters, target, airTarget };
  }
  function notify(message) {
    const el = byId('toast');
    clearTimeout(toastTimer);
    el.textContent = message;
    if (message) toastTimer = setTimeout(() => { el.textContent = ''; }, 3600);
  }
  function setReady() {
    ready = true;
    hud.hidden = false;
  }
  return { update, notify, isOpen, setReady };
}
