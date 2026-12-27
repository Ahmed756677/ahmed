import { arabic, text, formatNumber, worldLabel } from './language.js';
import { route } from './flight.js';
import { grids, elevations } from './relief-data.js';
import { createJournal } from './journal.js';

const drawings = {
  falcon: '<path d="m2 6 8 4 2-3 4 1-1 2 7-4-6 9-4-1-4 4 1-6z"/>',
  camera: '<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="3.3"/>',
  course: '<circle cx="12" cy="12" r="9"/><path d="m16 7-2.7 7-6.3 3 3-7z"/>',
  bearing: '<path d="m12 2 7 17-7-4-7 4z" fill="currentColor" stroke="none"/>',
  height: '<path d="m2 19 6-9 4 5 4-6 6 10H2ZM12 3v7m-3-4 3-3 3 3"/>',
  speed: '<path d="M4 18a9 9 0 1 1 16 0M6 12h1m10 0h1M12 6v1m0 8 5-7"/><circle cx="12" cy="15" r="1.5"/>',
  skip: '<path d="m4 5 11 7-11 7Zm15 0v14"/>',
  stick: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/>',
  turn: '<path d="M20 20v-7q0-5-5-5H4m5-5L4 8l5 5"/>',
  map: '<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16"/>',
  journal: '<path d="M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4Q16 3 12 6v15M6 4v8l2-2 2 2V5m5 5 4-1m-4 5 4-1"/>',
  secret: '<path d="M2 12q10-14 20 0-10 14-20 0Z"/><path d="m12 8 3 4-3 4-3-4Z"/>',
  seal: '<path d="m12 2 3 3h4v4l3 3-3 3v4h-4l-3 3-3-3H5v-4l-3-3 3-3V5h4Zm-4 10 3 3 5-6"/>',
  pin: '<path d="M19 9c0 5-7 12-7 12S5 14 5 9a7 7 0 0 1 14 0Z"/><circle cx="12" cy="9" r="2.5"/>',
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

function icon(name, size = 21, outline = false) {
  // Live controls use a second stroke in the same SVG, so even a complete
  // row of stars can be painted without filtered intermediate surfaces.
  const edge = outline ? '<g fill="none" stroke="#071421ad" stroke-width="3.6" transform="translate(0 .85)">'+drawings[name]+'</g>' : '';
  return '<svg aria-hidden="true" focusable="false" width="' + size + '" height="' + size +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' +
    edge + drawings[name] + '</svg>';
}

function rose() {
  return '<svg class="trail-rose" aria-hidden="true" viewBox="0 0 48 48" fill="none"><circle cx="24" cy="24" r="17" stroke="currentColor" stroke-opacity=".65"/><path d="M24 1 27 19 38 10 29 21 47 24 29 27 38 38 27 29 24 47 21 29 10 38 19 27 1 24 19 21 10 10 21 19Z" fill="currentColor"/><path d="m24 6 0 18-3-3Zm18 18H24l3-3ZM24 42V24l3 3ZM6 24h18l-3 3Z" fill="#846447"/></svg>';
}

function iconButton(id, drawing, label) {
  return '<button type="button" class="hud-icon" id="' + id + '" title="' + label + '" aria-label="' + label + '">' + icon(drawing,21,true) + '</button>';
}

// Shared illustrations for the ground list and the journal.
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

function landmark(place) {
  return '<svg viewBox="-38 -32 76 50" width="47" height="33" aria-hidden="true" stroke="#685640" stroke-width="1.15" stroke-linejoin="round" stroke-linecap="round">' + vignettes[place.id] + '</svg>';
}

// North is up in both languages. Equal scales in X and S also mean that
// the falcon arrow and the course to a ring have the same bearing.
const groundSheet={width:600,height:414,cx:303,cy:168,scale:.546};
const airSheet={width:410,height:410,cx:206.8,cy:208.6,scale:.36};
const projectPoint=(sheet,x,s)=>[sheet.cx+x*sheet.scale,sheet.cy-s*sheet.scale];

// Cache one raster per sheet during warmup or on first open while paused.
// It uses the same metre samples as the flight surface, with the
// northern row on top. The route and all interactive marks stay vector-sharp.
function drawRelief(canvas,sheet) {
  if (!canvas || canvas.dataset.drawn) return;
  const ctx=canvas.getContext('2d',{alpha:false});
  if (!ctx) return;
  const night=sheet===airSheet;
  const {width,height,at,low,scale}=grids.sky;
  const palette=night ?
    [[-120,8,26,40],[-1,18,64,78],[0,38,75,79],[500,36,65,73],[1400,66,80,80],[2500,104,99,89]] :
    [[-120,70,126,134],[-1,159,194,179],[0,214,202,161],[500,239,218,177],[1400,205,167,121],[2500,149,104,79]];
  const tones=new Float32Array(256*3);
  for(let i=0;i<256;i++) {
    const h=low+i*scale;
    let k=1;
    while(k<palette.length-1 && h>palette[k][0]) k++;
    const a=palette[k-1],b=palette[k];
    const t=Math.max(0,Math.min(1,(h-a[0])/(b[0]-a[0])));
    for(let j=0;j<3;j++)tones[3*i+j]=a[1+j]+(b[1+j]-a[1+j])*t;
  }
  canvas.width=sheet.width*1.5;
  canvas.height=sheet.height*1.5;
  const image=ctx.createImageData(canvas.width,canvas.height);
  const du=1/(1.5*sheet.scale*2.5);
  const u0=(555-sheet.cx/sheet.scale)/2.5+.5*du;
  const v0=(550+sheet.cy/sheet.scale)/2.5-.5*du;
  let grain=7169;
  for(let y=0,offset=0;y<canvas.height;y++) {
    const row=v0-y*du;
    const v=Math.min(height-1,Math.max(0,row));
    const j=Math.min(height-2,Math.floor(v)), b=v-j;
    for(let x=0;x<canvas.width;x++,offset+=4) {
      const col=u0+x*du;
      const u=Math.min(width-1,Math.max(0,col));
      const i=Math.min(width-2,Math.floor(u)),a=u-i;
      const m=at+j*width+i;
      const sw=elevations[m],se=elevations[m+1],nw=elevations[m+width],ne=elevations[m+width+1];
      const south=sw+(se-sw)*a, north=nw+(ne-nw)*a;
      const sample=south+(north-south)*b, level=low+sample*scale;
      // A grazing light from the northwest picks out the escarpment.
      const dx=(se-sw)*(1-b)+(ne-nw)*b, dy=north-south;
      const slope=dx*dx+dy*dy;
      const light=(dx-dy)/Math.sqrt(60+2*slope);
      const line=Math.abs(level/350-Math.round(level/350));
      const contour=Math.max(0,1-line*21)*Math.min(1,slope*.16);
      const shore=level<0 && level> -17 ? 1+level/17 : 0;
      grain=(Math.imul(1664525,grain)+1013904223)>>>0;
      const shade=((level>0?light*55-contour*14:shore*39)+(grain/4294967296-.5)*7)*(night?.61:1);
      const c=3*Math.round(sample);
      // Keep room for the pilot arrow at the edge of the chart. Fade the
      // last strip of the measured field instead of repeating its last row.
      const ink=night?Math.min(1,Math.max(0,Math.min(row,col,width-1-col,height-1-row)*.11)):1;
      image.data[offset]=8+(tones[c]+shade-8)*ink;
      image.data[offset+1]=26+(tones[c+1]+shade-26)*ink;
      image.data[offset+2]=40+(tones[c+2]+shade*.89-40)*ink;
      image.data[offset+3]=255;
    }
  }
  ctx.putImageData(image,0,0);
  canvas.dataset.drawn='true';
}

function graticule(sheet,step) {
  const h=sheet.height,w=sheet.width;
  let lines='';
  for(let x=sheet.cx%step;x<w;x+=step)lines+='M'+x+' 0v'+h;
  for(let y=sheet.cy%step;y<h;y+=step)lines+='M0 '+y+'h'+w;
  return '<path class="chart-lines" d="'+lines+'"/>';
}

function compass(x,y) {
  return '<g class="chart-compass" transform="translate('+x+' '+y+')">'+
    '<circle r="16" fill="none" stroke="currentColor" stroke-width=".8"/>'+
    '<path d="M0 -23 4 -4 16 0 4 4 0 20 -4 4 -16 0 -4 -4Z" fill="currentColor"/>'+
    '<path d="M0 -20 0 17 -3 3 -13 0 -3 -3Z" fill="#dfc69a"/>'+
    '<text y="-27" fill="currentColor" font-size="13" text-anchor="middle">'+text('N','ش')+'</text></g>';
}

// Label offsets are independent of each anchor, especially on the Gulf.
// The skiff is off Tihamah, south of Jeddah. The airborne sea ring is a
// different stop further north on the way to Madinah.
const labels={
  ahsa:[48,39], eastern:[-58,-39], najd:[-6,44], hail:[53,-14],
  alula:[-23,-39], jeddah:[-87,-10], sea:[-79,29], asir:[64,3],
};
function landscapeMap(places) {
  const positions=places.map(({id})=>{
    const {x,s}=id==='sea'?{x:-180,s:-252}:route.find(p=>p.id===id);
    return projectPoint(groundSheet,x,s);
  });
  const bends=[0,-7,6,12,8,-36,12,-9];
  let path='M'+positions[0].join(' ');
  for(let i=1;i<positions.length;i++) {
    const [x,y]=positions[i], [a,b]=positions[i-1];
    const k=bends[i]/Math.hypot(x-a,y-b);
    path+='Q'+((x+a)*.5-(y-b)*k)+' '+((y+b)*.5+(x-a)*k)+' '+x+' '+y;
  }
  const marks=places.map(({id},index)=>{
    const [x,y]=positions[index], [dx,dy]=labels[id];
    return '<g class="atlas-mark" data-mark="'+index+'" transform="translate('+x+' '+y+')">'+
      '<path class="atlas-leader" d="M0 0L'+dx+' '+dy+'"/>'+
      '<circle class="atlas-halo" r="12"/><circle class="atlas-pin" r="6"/>'+
      '<path class="atlas-gem" d="M0 -5 1.5 -1.5 5 0 1.5 1.5 0 5 -1.5 1.5 -5 0 -1.5 -1.5Z"/>'+
      '<circle class="atlas-hit" r="17"/><text x="'+dx+'" y="'+dy+'" text-anchor="middle"></text></g>';
  }).join('');
  return '<div class="atlas-sheet"><canvas class="relief-plane" aria-hidden="true"></canvas>'+
    '<svg class="atlas-chart" viewBox="0 0 600 414" aria-hidden="true" focusable="false">'+
    graticule(groundSheet,55)+compass(38,60)+
    '<g class="chart-terrain"><text transform="translate(533 69) rotate(32)">'+text('Arabian Gulf','الخليج العربي')+'</text>'+
    '<text transform="translate(465 258) rotate(7)">'+text('Rub’ al Khali','الربع الخالي')+'</text></g>'+
    '<path class="atlas-trace" d="'+path+'"/><path class="atlas-route" d="'+path+'"/>'+marks+
    '<g class="chart-key" transform="translate(391 345)">'+
    '<defs><linearGradient id="chart-hypsometry"><stop stop-color="#d6caa1"/><stop offset=".2" stop-color="#efdab1"/><stop offset=".56" stop-color="#cda779"/><stop offset="1" stop-color="#95684f"/></linearGradient></defs>'+
    '<rect width="152" height="6" fill="url(#chart-hypsometry)" stroke="currentColor" stroke-width=".7"/>'+
    '<text y="21" x="0">'+formatNumber(0)+'</text><text y="21" x="132">'+formatNumber(2500)+text(' m',' م')+'</text></g></svg></div>';
}

// Only the intermediate waypoints are rings. Takeoff and landing have their own marks.
const flightMark = index => index === 0 ? '✦' : index === route.length - 1 ? '◈' : formatNumber(index);

function skyChart() {
  const project = (x,s)=>projectPoint(airSheet,x,s);
  const dots = route.map(p => project(p.x,p.s));
  const path = dots.map(([x,y], i) => (i ? 'L':'M')+x.toFixed(2)+' '+y.toFixed(2)).join(' ');
  const stampSide = [[-15,0],[-12,6],[13,6],[-14,1],[15,-2],[-13,4],[-13,3],[13,0],[-13,3],[-14,0],[15,1],[-16,0],[1,-13],[2,17],[17,0],[15,6]];
  const stamps = dots.map(([x,y],i) => '<g data-air-stop="'+i+'" transform="translate('+x+' '+y+')"><circle r="4"/><text x="'+stampSide[i][0]+'" y="'+(stampSide[i][1]+4)+'">'+flightMark(i)+'</text></g>').join('');
  const svg = '<div class="flight-picture"><canvas class="relief-plane" aria-hidden="true"></canvas>'+
    '<svg class="flight-chart" viewBox="0 0 410 410" aria-hidden="true" focusable="false">'+
    graticule(airSheet,36)+compass(369,53)+
    '<path class="flight-trace" d="'+path+'"/><path class="flight-thread" d="'+path+'"/><polyline id="journey-passed-route"/>'+stamps+
    '<g id="journey-flight-dot"><circle r="9" fill="#1b3543" stroke="#fff1bd"/><path d="M0 -7 -4 5 0 3 4 5Z" fill="#ffe89d"/></g></svg></div>';
  return {svg,project,dots};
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
      <div class="trail-wordmark">${rose()}<span>${text('Suhail', 'سهيل')}</span>
        <span id="journey-pilot" role="status" aria-atomic="true"></span>
      </div>
      <h1 id="journey-place" aria-live="polite" aria-atomic="true"></h1><p id="journey-tagline"></p>
      <div class="trail-stars" id="journey-stars" role="img"></div>
      <div id="journey-rings" hidden aria-hidden="true">${route.slice(1,-1).map(()=>'<i></i>').join('')}</div>
    </header>
    <div id="journey-instruments" hidden>
      <span class="flight-course" id="journey-course" role="img">
        <span class="flight-dial"><span id="journey-needle">${icon('bearing',20)}</span></span>
        <b id="journey-range"></b>
      </span>
      <span>${icon('height',17)}<span id="journey-altitude"></span></span>
      <span>${icon('speed',17)}<span id="journey-speed"></span></span>
      <span id="journey-bend" hidden>${icon('turn',16)}<span></span></span>
    </div>
    <nav class="trail-tools" aria-label="${text('Journey controls', 'أدوات الرحلة')}">
      <span id="journey-meter" hidden dir="ltr"></span>
      ${iconButton('journey-map', 'map', text('Open trail map', 'افتح خريطة الدرب'))}
      ${iconButton('journey-sound', 'sound', text('Mute sound', 'اكتم الصوت'))}
      ${iconButton('journey-settings', 'settings', settingsTitle)}
      <a class="hud-icon" href="../#profile" title="${home}" aria-label="${home}">${icon('home',21,true)}</a>
    </nav>
    <div class="trail-controls">
      <p id="journey-toast" class="trail-toast" role="status"></p>
      <div class="trail-stick" aria-hidden="true"><span></span></div>
      <p id="journey-guide"><span class="keyboard-guide"><kbd dir="ltr">WASD</kbd></span><span class="touch-guide">${icon('stick',18)}</span> <span id="journey-steer"></span> <i>·</i> <span class="look-hint"></span></p>
      <div class="trail-goal">
        <span id="journey-distance"></span><button id="journey-action" type="button" aria-keyshortcuts="E" hidden><span></span><kbd class="keyboard-guide" aria-hidden="true">E</kbd></button>
        <button id="journey-next-region" type="button" aria-keyshortcuts="N" hidden>${icon('run',16)}<span></span><kbd class="keyboard-guide" aria-hidden="true">N</kbd></button>
        <div id="journey-approach" hidden><span id="journey-flight-hint" role="status"></span>
          <button type="button" id="journey-land" aria-keyshortcuts="E" hidden>${text('Land','اهبط')} <kbd class="keyboard-guide" aria-hidden="true">E</kbd></button></div>
      </div>
      <div class="trail-follow">
        <button id="journey-run" type="button" aria-pressed="false">${icon('run',16)}<span>${text('Run','جري')}</span></button>
        <button id="journey-walk" type="button" aria-keyshortcuts="Space"><span></span><b></b></button>
      </div>
      <div id="journey-flight-tools" hidden>
        ${flightButton('boost','run',text('Boost','تسريع'),true)}
        ${flightButton('brake','pause',text('Brake','كبح'),true)}
        ${flightButton('camera','camera',text('View','كاميرا'))}
        ${flightButton('assist','course',text('Assist','مساعدة'))}
      </div>
      <p id="journey-air-guide" hidden><span class="keyboard-guide"><kbd dir="ltr">A / D</kbd> ${text('Turn','للالتفاف')} <kbd dir="ltr">W / S</kbd> ${text('Climb & dive','للصعود والنزول')}</span><span class="touch-guide">${text('Stick to fly · Drag to look','العصا للطيران · اسحب لتلتفت')}</span></p>
      <button type="button" id="journey-skip" hidden lang="en" dir="ltr" aria-keyshortcuts="E">${icon('skip',17)} Skip</button>
    </div>
    <dialog class="trail-dialog atlas-dialog" id="journey-map-dialog" aria-labelledby="atlas-title">
      <header class="sheet-head"><h2 id="atlas-title">${mapTitle}</h2><button class="sheet-close" aria-label="${text('Close map', 'أغلق الخريطة')}" type="button">${icon('close')}</button></header>
      <div class="atlas-short" hidden>
        <button type="button" id="journey-short-trip" aria-describedby="journey-short-help">${icon('run',17)}<span></span></button>
        <p id="journey-short-help"></p>
        <button type="button" id="journey-end-short-trip" hidden>${text('Leave short journey','إنهاء الجولة السريعة')}</button>
      </div>
      <div class="atlas-spread"><div class="atlas-picture">${landscapeMap(places)}</div><div class="atlas-list" role="group" aria-label="${text('Destinations', 'وجهات الرحلة')}"></div></div>
      <div class="atlas-air-link"><button type="button" id="journey-fly">${icon('falcon',20)} ${text('Fly from Asir','حلّق من عسير')}</button><button type="button" id="journey-replay" class="flight-key" hidden>${icon('reset',17)} ${text('New journey','جولة جديدة')}</button></div>
      <div id="journey-air-map" hidden>${chart.svg}<div class="flight-legend">
        <p id="journey-air-caption"></p>
        <ol class="air-index" start="0">${route.map((p,i) => '<li data-flight-index="'+i+'"><bdi>'+flightMark(i)+'</bdi> '+placeName(p)+'</li>').join('')}</ol>
        <p class="air-map-help"><span class="keyboard-guide">${text('A/D turn · W/S climb and dive · Shift boost · Space brake','A/D للانعطاف · W/S للصعود والغوص · Shift للتسريع · المسافة للكبح')}</span><span class="touch-guide">${text('Steer and climb with the stick. Hold Boost or Brake to change speed.','انعطف واصعد بالعصا. اضغط مطوّلًا على تسريع أو كبح لتغيير سرعتك.')}</span></p>
        <button type="button" id="journey-return" class="flight-key">${text('Return to Asir','العودة إلى عسير')}</button>
        </div>
      </div>
    </dialog>
    <dialog class="trail-dialog settings-dialog" id="journey-settings-dialog" aria-labelledby="settings-title">
      <header class="sheet-head"><h2 id="settings-title">${settingsTitle}</h2><button class="sheet-close" aria-label="${text('Close settings', 'أغلق الإعدادات')}" type="button">${icon('close')}</button></header>
      <div class="settings-body">
        <label class="setting-row" for="journey-quality">${text('Scenery detail','تفاصيل المشهد')}<select id="journey-quality"><option value="auto">${text('Auto','تلقائي')}</option><option value="performance">${text('Performance','أداء أسرع')}</option><option value="high">${text('High · cinematic','أقصى واقعية')}</option></select></label>
        <p class="renderer-line">${text('Renderer','محرك العرض')} <span dir="ltr" id="journey-renderer"></span></p>
        <label class="setting-row" for="journey-sky">${text('Sky','السماء')}<select id="journey-sky"><option value="cycle">${text('Day &amp; night','تعاقب الليل والنهار')}</option><option value="day">${text('Day','نهار')}</option><option value="night">${text('Night','ليل')}</option></select></label>
        <p class="flight-sky-note" hidden>${text('The falcon flies at night.','يحلّق الصقر ليلًا.')}</p>
        <label class="setting-row" for="journey-motion">${text('Reduce motion','تقليل الحركة')}<input type="checkbox" id="journey-motion"></label>
        <label class="setting-row" for="journey-meter-setting">${text('Frame counter','عداد الإطارات')}<input type="checkbox" id="journey-meter-setting" aria-describedby="meter-help"></label>
        <p class="renderer-line" id="meter-help">${text('Counts frames sent for rendering each second.','يعرض عدد الإطارات المرسلة للرسم كل ثانية.')}</p>
        <button class="recenter" type="button" id="journey-hide">${text('Hide controls','إخفاء أدوات اللعب')} <kbd>H</kbd></button>
        <p class="renderer-line">${text('Tap the view or press H to bring them back.','المس المشهد أو اضغط H لإظهار الأدوات من جديد.')}</p>
        <label class="setting-row" for="journey-stick-setting"><span class="stick-label">${icon('stick',19)}${text('On-screen stick','التوجيه بالعصا')}</span><input type="checkbox" id="journey-stick-setting"></label>
        <div class="key-guide"><h3>${text('Controls','طريقة اللعب')}</h3>
        <p class="mode-guide">${text('Ride a camel on land and steer a boat on the Red Sea.', 'اركب الجمل برًّا، وقُد القارب في البحر الأحمر.')}</p><dl>
          <div><dt>${text('Steer','التوجيه')}</dt><dd><bdi dir="ltr">WASD</bdi> ${text('/ arrows','أو الأسهم')}</dd></div><div><dt>${text('Faster ride','زيادة السرعة')}</dt><dd>Shift</dd></div>
          <div class="camera-control"><dt>${text('Look around','انظر حولك')}</dt><dd>${text('Drag or swipe','اسحب الشاشة')}</dd></div>
          <div class="camera-control"><dt>${text('Zoom in or out','قرّب أو أبعد')}</dt><dd>${text('Mouse wheel, pinch or','بعجلة الفأرة أو بإصبعين أو')} <bdi dir="ltr">[ / ]</bdi></dd></div>
          <div><dt>${text('Interact','تفاعل')}</dt><dd>E</dd></div>
          <div><dt>${mapTitle}</dt><dd>M</dd></div>
          <div><dt>${text('Quest journal','دفتر المهام')}</dt><dd>J</dd></div>
          <div><dt>${text('Follow the trail','اتبع الدرب')}</dt><dd>${text('Space','مفتاح المسافة')}</dd></div><div class="camera-control"><dt>${text('Reset view and zoom','استعادة زاوية الكاميرا والتقريب')}</dt><dd>C</dd></div>
        </dl></div><button class="recenter camera-control" id="journey-center" type="button">${icon('reset',16)} ${text('Recenter camera','أعد توجيه الكاميرا')}</button>
      </div>
      <div class="flight-help" hidden>
        <h3>${text('Flight controls','التحكم في الطيران')}</h3>
        <p>${text('Fly through all '+formatNumber(route.length - 2)+' gold rings in order. Slow down and descend over Al Ahsa to land.','اعبر الحلقات الذهبية بالترتيب. عند الأحساء خفّف سرعتك وانخفض للهبوط.')}</p>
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

  const elements = new Map([...hud.querySelectorAll('[id^="journey-"]')].map(el=>[el.id.slice(8),el]));
  const byId = id => elements.get(id);
  const atlas = byId('map-dialog');
  const settings = byId('settings-dialog');
  const marks = [...atlas.querySelectorAll('[data-mark]')];
  let pendingStops, pendingFlight;
  const stars = places.map(() => {
    const star = document.createElement('span');
    star.innerHTML = icon('star', 14, true);
    byId('stars').append(star);
    return star;
  });
  let returnFocus = null;
  let ready = false;
  let stickId = null;
  let toastTimer;
  const stick = hud.querySelector('.trail-stick');
  const thumb = stick.firstElementChild;
  const stickSetting = byId('stick-setting');
  const coarse = matchMedia('(any-pointer: coarse)');
  let stickPreference;
  function syncStick() {
    releaseControls();
    stickSetting.checked = stickPreference ?? coarse.matches;
    hud.classList.toggle('has-stick',stickSetting.checked);
  }
  stickSetting.addEventListener('change', () => {
    stickPreference = stickSetting.checked;
    syncStick();
  });
  coarse.addEventListener('change', syncStick);
  let flight = null;
  let handoff = null;
  const held = new Map();
  syncStick();
  for (const [id,key,label] of [
    ['boost','Shift','Shift'], ['brake','Space',text('Space','المسافة')],
    ['camera','C','C'], ['assist','R','R'], ['map','M'], ['settings','Escape']
  ]) {
    const button = byId(id);
    button.setAttribute('aria-keyshortcuts',key);
    if (!label) continue;
    const cap=document.createElement('kbd');
    cap.setAttribute('aria-hidden','true');
    cap.className='keyboard-guide';
    cap.textContent=label;
    button.append(cap);
  }
  function releaseThrottle(kind) {
    if (!held.has(kind)) return;
    const id=held.get(kind), button=byId(kind);
    held.delete(kind);
    if (typeof id==='number' && button.hasPointerCapture(id)) button.releasePointerCapture(id);
    actions.throttle(kind, false);
  }
  function releaseControls() {
    releaseStick();
    for (const kind of ['boost','brake']) releaseThrottle(kind);
  }
  function releaseToggles() {
    for (const [kind,handler] of held) if (handler==='toggle') releaseThrottle(kind);
  }
  for (const kind of ['boost','brake']) {
    const button = byId(kind);
    button.addEventListener('pointerdown', e => {
      if (!flight || handoff || e.button !== 0) return;
      // A prior keyboard activation can be released with the pointer as well.
      if (held.get(kind)==='toggle') return releaseThrottle(kind);
      if (held.has(kind)) return;
      releaseToggles();
      e.preventDefault();
      button.setPointerCapture(e.pointerId);
      held.set(kind,e.pointerId);
      actions.throttle(kind,true);
    });
    for (const event of ['pointerup','pointercancel','lostpointercapture']) button.addEventListener(event, e => {
      if (held.get(kind) === e.pointerId) releaseThrottle(kind);
    });
    button.addEventListener('click', e => {
      if (e.detail !== 0 || !flight || handoff) return;
      if (held.has(kind)) releaseThrottle(kind);
      else { releaseToggles(); held.set(kind,'toggle'); actions.throttle(kind,true); }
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
  const meter=byId('meter'),stats=byId('meter-setting');
  let sampleStart,frames=0;
  function measureFrame(canvas,reset) {
    if(meter.hidden||hud.hidden)return;
    const now=performance.now();
    if(reset||sampleStart===undefined){
      sampleStart=now;
      frames=0;
      meter.textContent='… FPS';
      return;
    }
    frames++;
    const elapsed=now-sampleStart;
    if(elapsed<1000)return;
    meter.textContent=Math.round(frames*1000/elapsed)+' FPS · '+canvas.width+'×'+canvas.height;
    sampleStart=now;
    frames=0;
  }
  stats.addEventListener('change',()=>{
    sampleStart=undefined;
    meter.hidden=!stats.checked;
  });
  function restoreControls(){
    if(!ready||!hud.hidden)return false;
    hud.hidden=false;
    actions.setSceneryOnly?.(false);
    sampleStart=undefined;
    return true;
  }
  function screenOnly(){
    releaseControls();
    if(settings.open)settings.close();
    document.getElementById('world')?.focus({preventScroll:true});
    hud.hidden=true;
    actions.setSceneryOnly?.(true);
  }
  byId('hide').addEventListener('click',screenOnly);
  const journal = createJournal(hud, actions, {
    icon, landmark:index => landmark(places[index]), notify,
    open:openSheet, map:() => openSheet(atlas)
  });
  function isOpen() { return atlas.open || settings.open || journal.dialog.open; }
  function drawActiveRelief() {
    const canvas=atlas.querySelector(flight?'.flight-picture canvas':'.atlas-sheet canvas');
    drawRelief(canvas,flight?airSheet:groundSheet);
  }
  function openSheet(dialog) {
    if (!ready || isOpen()) return;
    restoreControls();
    releaseControls();
    returnFocus = document.activeElement;
    // Populate the paused chart just before showing it, including the current
    // stop for keyboard focus. Route changes never repaint a closed chart.
    if (dialog === atlas) {
      syncAtlas();
      if (flight) {
        const [x,y] = chart.project(flight.x,flight.s);
        byId('flight-dot').setAttribute('transform','translate('+x.toFixed(2)+' '+y.toFixed(2)+') rotate('+(flight.heading*180/Math.PI).toFixed(1)+')');
      }
    }
    dialog.showModal();
    actions.pause(true);
    if (dialog === atlas) drawActiveRelief();
    const currentStop = dialog === atlas && !flight ? dialog.querySelector('[aria-current="location"]') : null;
    (currentStop || dialog.querySelector('.sheet-close')).focus({preventScroll:true});
    dialog.scrollTop=0;
    if (currentStop && currentStop.matches(':focus-visible')) currentStop.scrollIntoView({block:'nearest'});
  }
  for (const dialog of [atlas, settings, journal.dialog]) {
    dialog.querySelector('.sheet-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('keydown', event => {
      if (event.key !== 'Tab' || event.altKey || event.ctrlKey || event.metaKey) return;
      // A scrollable dialog can itself become a tab stop in Chromium.
      const controls = [...dialog.querySelectorAll('button,input,select')].filter(el => !el.disabled && el.getClientRects().length);
      const first = controls[0], last = controls.at(-1);
      if (event.target === dialog || event.target === (event.shiftKey ? first : last)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    });
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
    });
    dialog.addEventListener('close', () => {
      if (isOpen()) return;
      actions.pause(false);
      const target = returnFocus && returnFocus !== document.body && returnFocus.isConnected && returnFocus.getClientRects().length
        ? returnFocus : document.getElementById('world');
      target?.focus({ preventScroll: true });
      returnFocus = null;
    });
  }
  function leaveMap(action) {
    // A destination change returns keyboard control to the traveller.
    returnFocus = document.getElementById('world');
    atlas.close();
    action();
  }
  function travel(index) {
    if (!flight) leaveMap(() => actions.travel(index));
  }
  const list = atlas.querySelector('.atlas-list');
  const stops = places.map((place,index) => {
    const stop = document.createElement('button');
    stop.type = 'button';
    stop.dataset.place = place.id;
    marks[index].querySelector('text').textContent=place.id==='eastern'?text('Al Khobar','الخبر'):place.name;
    stop.innerHTML = landmark(place) + '<span class="atlas-summary"><span class="atlas-name"></span><small class="atlas-progress" hidden>' +
      icon('journal',13) + '<bdi dir="ltr"></bdi></small></span><i aria-hidden="true">' + icon('star',13) + '</i>';
    stop.querySelector('.atlas-name').textContent = place.name;
    stop.addEventListener('click', () => travel(index));
    for (const event of ['focus','pointerenter']) stop.addEventListener(event, () => marks[index].classList.add('pointed'));
    for (const event of ['blur','pointerleave']) stop.addEventListener(event, () => marks[index].classList.remove('pointed'));
    marks[index].addEventListener('click', () => travel(index));
    list.append(stop);
    return stop;
  });
  function syncAtlas() {
    if (flight && pendingFlight) {
      const {target,caption} = pendingFlight;
      setText('air-caption',caption);
      byId('passed-route').setAttribute('points',chart.dots.slice(0,target).map(p=>p.join(',')).join(' '));
      atlas.querySelectorAll('[data-air-stop],[data-flight-index]').forEach(mark => {
        const index=Number(mark.dataset.airStop ?? mark.dataset.flightIndex);
        mark.classList.toggle('passed', index < target);
        if (index === target) mark.setAttribute('aria-current','step');
        else mark.removeAttribute('aria-current');
      });
      pendingFlight = null;
    }
    if (!flight && pendingStops) {
      const {index,earned,discoveries} = pendingStops;
      byId('replay').hidden = earned.size !== places.length;
      stops.forEach((stop,i) => {
        const here = i === index;
        if (here) stop.setAttribute('aria-current', 'location');
        else stop.removeAttribute('aria-current');
        stop.classList.toggle('earned', earned.has(i));
        const found = discoveries?.[i];
        const progress = stop.querySelector('.atlas-progress');
        progress.hidden = !Number.isInteger(found);
        let status = earned.has(i) ? text(', star collected','، جُمعت نجمة المحطة') : '';
        if (!progress.hidden) {
          const value = formatNumber(found), max = formatNumber(4);
          progress.querySelector('bdi').textContent = value + ' / ' + max;
          progress.title = text(value + ' of ' + max + ' discoveries', 'الاكتشافات ' + value + ' من ' + max);
          status += text(', ','، ') + progress.title;
        }
        stop.setAttribute('aria-label', places[i].name + status);
        marks[i].classList.toggle('current', here);
        marks[i].classList.toggle('earned', earned.has(i));
      });
      pendingStops = null;
    }
  }
  for (const id of ['map','settings']) {
    const trigger = byId(id), dialog = byId(id+'-dialog');
    trigger.setAttribute('aria-haspopup','dialog');
    trigger.setAttribute('aria-controls',dialog.id);
    trigger.addEventListener('click', () => openSheet(dialog));
  }
  byId('fly').addEventListener('click', () => leaveMap(actions.fly));
  byId('return').addEventListener('click', () => leaveMap(actions.returnToTrail));
  byId('replay').addEventListener('click', () => leaveMap(actions.replay));
  const shortTrip = byId('short-trip'), endShortTrip = byId('end-short-trip');
  const nextRegion = byId('next-region');
  shortTrip.addEventListener('click', () => leaveMap(actions.shortTrip));
  endShortTrip.addEventListener('click', () => leaveMap(actions.endShortTrip));
  function goNext() {
    if (!ready || hud.hidden || isOpen() || nextRegion.hidden) return;
    releaseControls();
    actions.shortTrip();
    document.getElementById('world')?.focus({preventScroll:true});
  }
  nextRegion.addEventListener('click', goNext);
  for (const [id,action] of [['camera','camera'],['assist','assist'],['land','interact'],['skip','skip'],['walk','toggleAuto'],['run','toggleRun'],['sound','toggleSound']]) {
    byId(id).addEventListener('click', e => {
      if (id==='assist') releaseToggles();
      actions[action]();
      if (e.detail > 0 || id==='skip') document.getElementById('world')?.focus({preventScroll:true});
    });
  }
  byId('action').addEventListener('click', () => actions.interact());
  byId('quality').addEventListener('change', e => actions.setQuality(e.target.value));
  byId('sky').addEventListener('change', e => actions.setSky(e.target.value));
  byId('motion').addEventListener('change', e => actions.setReduced(e.target.checked));
  byId('center').addEventListener('click', () => { settings.close(); actions.recenter(); });
  document.addEventListener('keydown', e => {
    if (!ready || e.defaultPrevented || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
    if(!isOpen()&&e.code==='KeyH'){
      e.preventDefault();
      if(!restoreControls())screenOnly();
      return;
    }
    if(e.key==='Escape'&&restoreControls()){e.preventDefault();return;}
    if(e.key==='Tab')restoreControls();
    if (e.code==='KeyR' && !isOpen()) releaseToggles();
    if (e.key === 'Escape' && !isOpen()) {
      e.preventDefault(); openSheet(settings); return;
    }
    if (settings.open || e.target.closest?.('input,select,textarea,[contenteditable="true"]')) return;
    if (!isOpen() && !hud.hidden && !nextRegion.hidden && (e.code === 'KeyN' || e.key.toLowerCase() === 'n')) {
      e.preventDefault();
      goNext();
      return;
    }
    if ((e.code === 'KeyJ' || e.key.toLowerCase() === 'j') && !atlas.open && !flight && !handoff) {
      e.preventDefault();
      if (journal.dialog.open) journal.dialog.close();
      else journal.inspect();
      return;
    }
    const mapKey = e.code === 'KeyM' || e.key.toLowerCase() === 'm';
    if (!mapKey) return;
    e.preventDefault();
    if (journal.dialog.open) journal.dialog.close();
    if (atlas.open) atlas.close();
    else openSheet(atlas);
  });

  function aimStick(e) {
    const rect = stick.getBoundingClientRect();
    const reach = rect.width * .32;
    const dx = (e.clientX - rect.left - rect.width / 2) / reach;
    const dy = (e.clientY - rect.top - rect.height / 2) / reach;
    // Keep a resting thumb from cancelling assisted travel. Preserve an exact neutral point.
    const radius = Math.hypot(dx,dy);
    const gain = radius < .1 ? 0 : Math.min(1,(radius-.1)/.9)/radius;
    const x = dx * gain, y = dy * gain;
    thumb.style.transform = 'translate(' + x * reach + 'px,' + y * reach + 'px)';
    actions.stick(x, flight ? -y : y);
  }
  stick.addEventListener('pointerdown', e => {
    if (stickId !== null || handoff || e.button !== 0) return;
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
    for (const id of ['rings','air-map']) byId(id).hidden = !air;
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
  const rings=[...byId('rings').children];
  const bends=route.map((p,i)=>{
    if (!i || i===route.length-1) return 0;
    const first=Math.atan2(p.x-route[i-1].x,p.s-route[i-1].s);
    const last=Math.atan2(route[i+1].x-p.x,route[i+1].s-p.s);
    return Math.atan2(Math.sin(last-first),Math.cos(last-first));
  });
  function showFlight(f) {
    const target = Math.max(1,Math.min(route.length-1,f.target));
    const final = target === route.length-1;
    const name = placeName(route[target]);
    if (target !== previous.airTarget || f.phase !== previous.phase) {
      // The glove is an explicit landing, separate from the fourteen rings.
      const count = '\u2066'+formatNumber(Math.min(rings.length,target))+' / '+formatNumber(rings.length)+'\u2069';
      const leg = final ? text('Land','هبوط') : text('Ring ','الحلقة ')+count;
      setText('place',name);
      setText('tagline',text('Falcon flight','رحلة الصقر')+' · '+leg);
      pendingFlight = {target,caption:words[f.phase] || text('Next','الوجهة التالية')+' · '+name+' · '+leg};
      rings.forEach((dot,i)=>{
        dot.classList.toggle('passed',i+1<target);
        dot.classList.toggle('next',i+1===target);
      });
    }
    // Instrument values need fresh readings only when the visible figure changes.
    const range = Math.max(0,Math.round(f.distance));
    const bearing = Math.round(f.bearing*180/Math.PI);
    const clearance = Math.round(f.clearance);
    const speed = Math.round(f.speed*3.6);
    if (bearing!==previous.bearing) byId('needle').style.transform = 'rotate('+bearing+'deg)';
    const direction = Math.abs(f.bearing) < .14 ? text('Straight ahead','أمامك') :
      f.bearing > 0 ? text('Turn right','اتجه يمينًا') : text('Turn left','اتجه يسارًا');
    if (range!==previous.range || direction!==previous.direction) {
      const distance=formatNumber(range)+text(' m',' م');
      setText('range',distance);
      byId('course').setAttribute('aria-label',direction+' · '+distance);
    }
    if (clearance!==previous.clearance) setText('altitude',text('Height ','ارتفاع ')+formatNumber(clearance)+text(' m',' م'));
    if (speed!==previous.speed) setText('speed',formatNumber(speed)+text(' km/h',' كم/س'));
    for (const key of ['boost','brake','assist']) {
      if (previous[key] !== f[key]) byId(key).setAttribute('aria-pressed',String(Boolean(f[key])));
    }
    if (f.view!==previous.view) {
      const label = text('View','كاميرا')+' · '+(views[f.view] ?? views[0]);
      byId('camera').title=label;
      byId('camera').setAttribute('aria-label',label);
    }
    const glide = !final && range < 120 && Math.abs(f.altitudeDelta) > 12 ?
      (f.altitudeDelta > 0 ? text('Climb to the star','اصعد نحو النجمة') : text('Dive toward the star','انخفض نحو النجمة')) : '';
    const correction = !final && Math.abs(f.bearing) > .92 && !f.assist ? direction : '';
    const approach = f.landingHint === 'near' && range < 115 && clearance > 21
      ? text('Descend over the palms','انخفض فوق النخيل') : '';
    const hint = handoff ? '' : words[f.phase] || approach || words[f.landingHint] || correction || glide || '';
    if (hint!==previous.hint) {
      byId('approach').hidden = !hint;
      setText('flight-hint',hint);
    }
    const canLand = !!f.landingHint && f.phase === 'flying' && !handoff;
    const ready = canLand && f.landingHint === 'ready';
    if (canLand!==previous.canLand) byId('land').hidden = !canLand;
    if (ready!==previous.ready) byId('land').disabled = !ready;
    const bend = !final && f.phase==='flying' && range<48 && Math.abs(f.bearing)<.62 && Math.abs(bends[target])>.82 ? target : null;
    if (bend!==previous.bend) {
      const cue=byId('bend');
      cue.hidden=!bend;
      if (bend) {
        cue.classList.toggle('right',bends[target]>0);
        cue.querySelector('span').textContent=text('Next','الوجهة التالية')+' · '+placeName(route[target+1]);
      }
    }
    return {airTarget:target,phase:f.phase,bearing,range,clearance,speed,direction,view:f.view,
      boost:f.boost,brake:f.brake,assist:f.assist,hint,canLand,ready,bend};
  }
  function update(state) {
    const changedMode = Boolean(state.flight) !== Boolean(flight);
    if (changedMode) setMode(Boolean(state.flight));
    flight = state.flight || null;
    const landing = flight?.phase === 'landing';
    if (changedMode || landing !== previous.landing) {
      // Once committed, the approach is cinematic. Keep just its status and navigation
      // until the perch offers Skip or control returns to the ground.
      if (landing) {
        releaseControls();
        if (document.activeElement?.closest('.trail-controls')) document.getElementById('world')?.focus({preventScroll:true});
      }
      hud.classList.toggle('is-landing',landing);
      hud.querySelector('.trail-heading').hidden = landing;
      stick.hidden = landing;
      byId('flight-tools').hidden = byId('instruments').hidden = !flight || landing;
    }
    const steering = flight ? !!flight.assist : !!(state.auto || state.explore?.guided);
    if (steering !== previous.steering) {
      hud.classList.toggle('is-guided',steering);
      setText('pilot',steering ? text('Auto','تلقائي') : text('Manual','يدوي'));
    }
    const switching = state.handoff || null;
    if (switching!==handoff) {
      handoff=switching;
      if (handoff) releaseControls();
      const skip=byId('skip');
      const returnToCanvas=!handoff && document.activeElement===skip;
      skip.hidden=!handoff;
      hud.classList.toggle('in-handoff',Boolean(handoff));
      if (returnToCanvas) document.getElementById('world')?.focus({preventScroll:true});
    }
    const place = places[state.index];
    const changedPlace = previous.index !== state.index || changedMode;
    if (changedPlace && !flight) {
      byId('place').textContent = place.name;
      byId('tagline').textContent = place.tagline;
      byId('action').querySelector('span').textContent = place.action;
    }
    const earnedKey = state.earned.join(',');
    const discoveryTotal = state.explore?.count;
    if (changedPlace || earnedKey !== previous.earnedKey || discoveryTotal !== previous.discoveryTotal) {
      const earned = new Set(state.earned);
      pendingStops = {index:state.index,earned,discoveries:state.discoveries};
      if (earnedKey !== previous.earnedKey) {
        const count = formatNumber(earned.size);
        const total = formatNumber(places.length);
        byId('stars').setAttribute('aria-label', text(count + ' of ' + total + ' stars collected', 'النجوم التي جمعتها: ' + count + ' من ' + total));
        stars.forEach((star,i) => star.classList.toggle('earned',earned.has(i)));
      }
    }
    if (state.auto !== previous.auto || changedMode) {
      const walk = byId('walk');
      walk.setAttribute('aria-pressed',String(state.auto));
      walk.querySelector('span').innerHTML = icon(state.auto ? 'pause':'trail',18);
      walk.querySelector('b').textContent = state.auto ? text('Pause journey','توقف') : text('Follow the trail','اتبع الدرب');
    }
    if (state.sound !== previous.sound) {
      const sound = byId('sound'), label = state.sound ? text('Mute sound','اكتم الصوت') : text('Turn sound on','شغّل الصوت');
      sound.innerHTML = icon(state.sound ? 'sound' : 'muted',21,true);
      sound.setAttribute('aria-label', label);
      sound.title = label;
    }
    if (state.run !== previous.run) byId('run').setAttribute('aria-pressed', String(Boolean(state.run)));
    if (changedPlace || state.boating !== previous.boating) {
      byId('run').hidden = Boolean(state.boating);
      byId('steer').textContent = state.boating ? text('Steer the boat','لتوجيه القارب') : text('Guide the camel','لتوجيه الجمل');
    }
    const collected = state.earned.includes(state.index);
    const canAct = !flight && state.near && !collected && !handoff;
    const next = places[state.nextRegion];
    const canJump = Boolean(state.shortTrip && next && collected && !flight && !handoff);
    if (previous.shortTrip !== state.shortTrip || previous.nextRegion !== state.nextRegion) {
      shortTrip.parentElement.hidden = !state.shortTrip && !next;
      shortTrip.hidden = Boolean(state.shortTrip) || !next;
      endShortTrip.hidden = !state.shortTrip;
      if (next) {
        shortTrip.querySelector('span').textContent = text('Short journey · ','جولة سريعة · ') + next.name;
        nextRegion.querySelector('span').textContent = text('Next · ','تابع إلى ') + next.name;
      }
      setText('short-help', state.shortTrip
        ? text('After each star, choose the next region or press N. You can stay and explore.', 'بعد كل نجمة، اختر المنطقة التالية أو اضغط N. تقدر تبقى وتستكشف.')
        : text('Skip travel between regions. Ride or sail to each star and collect it yourself.', 'تخطَّ المسافات بين المناطق. قُد الجمل أو القارب إلى كل نجمة واجمعها بنفسك.'));
    }
    if (canJump !== previous.canJump) nextRegion.hidden = !canJump;
    journal.update(state.explore, canAct);
    const overlook = text('Asir overlook','مطلّ عسير');
    const guided = !flight && state.auto && Number.isInteger(state.nextStop);
    const target = guided ? (places[state.nextStop]?.name ?? overlook)
      : collected ? (places[state.index + 1]?.name ?? overlook) : place.action;
    const range = guided ? state.nextDistance : collected ? state.remaining : state.distance;
    const showDistance = !flight && !handoff && !canJump && (!canAct || (guided && state.nextStop!==state.index))
      && Number.isFinite(range) && (!collected || range > 0);
    const meters = showDistance ? Math.max(1, Math.round(range)) : null;
    if (previous.canAct !== canAct) byId('action').hidden = !canAct;
    if (target !== previous.target || meters !== previous.meters) {
      const distance = byId('distance');
      if (distance.hidden !== (meters === null)) distance.hidden = meters === null;
      if (!distance.hidden) distance.textContent = target + ' · ' + formatNumber(meters) + '\u00a0' + text('m','م');
    }
    if (state.moved !== previous.moved || changedMode || steering !== previous.steering || landing !== previous.landing) {
      byId('guide').hidden = state.moved || Boolean(flight) || steering;
      byId('air-guide').hidden = state.moved || !flight || steering || landing;
    }
    if (state.backend !== previous.backend) {
      const paper = state.backend === 'Canvas 2D';
      const renderer = byId('renderer');
      renderer.textContent = paper ? text('Canvas 2D','رسم ثنائي الأبعاد') : state.backend;
      renderer.dir = paper && arabic ? 'rtl' : 'ltr';
      hud.querySelector('.look-hint').textContent = paper
        ? (coarse.matches ? text('Tap to move','المس للتحرّك') : text('Click to move','انقر للتحرّك'))
        : (coarse.matches ? text('Swipe to look','اسحب لتلتفت') : text('Drag to look','اسحب لتلتفت'));
      for (const control of hud.querySelectorAll('.camera-control')) control.hidden = paper;
    }
    if (state.quality !== previous.quality) byId('quality').value = state.quality;
    if (state.skyMode !== previous.skyMode || changedMode) byId('sky').value = flight ? 'night' : state.skyMode ?? 'cycle';
    if (state.mutedMotion !== previous.mutedMotion) {
      byId('motion').checked = state.mutedMotion;
      hud.classList.toggle('reduced',Boolean(state.mutedMotion));
    }
    const air = flight ? showFlight(flight) : null;
    if (atlas.open) syncAtlas();
    previous = { index:state.index,auto:state.auto,run:state.run,boating:state.boating,sound:state.sound,
      moved:state.moved,quality:state.quality,backend:state.backend,skyMode:state.skyMode,mutedMotion:state.mutedMotion,
      earnedKey,discoveryTotal,shortTrip:state.shortTrip,nextRegion:state.nextRegion,canJump,
      canAct,meters,target,steering,landing,...air };
  }
  function notify(message) {
    const el = byId('toast');
    clearTimeout(toastTimer);
    el.textContent = message;
    if (message) toastTimer = setTimeout(() => { el.textContent = ''; }, 3600);
  }
  // Paint the HUD beneath the loading veil while the first scene is
  // warming. Keep it inert until the simulation can accept input.
  function prime() {
    ready = false;
    hud.inert = true;
    hud.hidden = false;
    // Paint the chart with the rest of the scene so its first raster work
    // cannot spill into a quick departure. Keep the dialog closed throughout.
    if (previous.backend !== 'Canvas 2D' && !isOpen()) {
      syncAtlas();
      drawActiveRelief();
      atlas.classList.add('prime-chart');
    }
    // Lay out the interaction prompt under the veil. Its first appearance
    // in the world should not load another font face while the player rides.
    if(!flight)byId('action').hidden=false;
  }
  function setReady() {
    atlas.classList.remove('prime-chart');
    byId('action').hidden=!previous.canAct;
    ready = true;
    hud.inert = false;
    hud.hidden = false;
  }
  return { update, notify, isOpen, prime, setReady, measureFrame, restoreControls, releaseControls, inspect:journal.inspect };
}
