import { route, groundHeight, wrapAngle, clamp, gateRadius, gateHeight, landingRadius } from './flight.js';
import { randomSeed, smooth } from './places.js';

const tau = Math.PI * 2;
const landmarks = ['village','palm','fort','pine','tower','wave','tower','arch',
  'mesa','grove','tent','fort','palm','glass','waterTowerLit','grove'];

function drawGlider(c, flight, reduced) {
  const flap = reduced ? 0 : Math.sin(flight.time * (flight.boost ? 7.98 : 5.92)) *
    (flight.boost || flight.phase !== 'flying' ? 1 : .18 + .53 * Math.max(0, Math.cos(flight.time)));
  function path(fill, commands) {
    const p = new Path2D(commands);
    c.fillStyle = fill; c.fill(p);
    c.strokeStyle = '#211e34'; c.lineWidth = .82; c.stroke(p);
  }
  c.rotate(flight.bank * .84);
  c.scale(.87 + .13 * Math.abs(Math.cos(flight.lookX)), 1 + flight.pitch * .26);
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    c.rotate(-flap * .24);
    c.fillStyle = '#4a3443';
    c.beginPath(); c.moveTo(0,6); c.lineTo(57,-12); c.lineTo(111,0); c.lineTo(88,9); c.lineTo(20,22); c.fill();
    for (let i=0;i<11;i++) {
      c.save();
      c.translate(9+5.55*i,-11+Math.abs(i-7)*1.36);
      c.rotate(-.52-i*.095+flap*.071);
      const len = i < 6 ? 26+i*2 : 45+(i-6)*2;
      path(i%2 ? '#655263' : '#443e51', 'M-6 0 Q-8 23 0 '+len+' Q7 30 6 0Z');
      c.restore();
    }
    path('#896855','M3 0 Q44 -32 83 -9 Q57 -3 36 12 L7 16Z');
    path('#b6906c','M5 -3 Q39 -29 76 -12 Q44 -15 11 9Z');
    c.restore();
  }
  const spread = flight.brake || flight.phase === 'landing' ? .195 : .091;
  for (let i=-3;i<=3;i++) {
    c.save();
    c.rotate(i * spread);
    path('#574653','M-6 18 Q-10 46 0 49 Q9 46 6 18Z');
    path('#d7b88a','M-6 36H6V40H-6Z');
    c.restore();
  }
  path('#795646','M0 -16 C-28 -14 -23 26 0 31 C23 26 28 -14 0 -16Z');
  path('#2c4255','M-16 0L0 -8 16 0 11 14 0 18 -11 14Z');
  path('#efe5d1','M-11 -22 Q0 -30 11 -22 L15 7 0 1 -15 7Z');
  path('#9f4747','M-8 -34 Q0 -42 8 -34 L13 -9 1 -16 -12 -10Z');
  for (let i=-6;i<=6;i+=4) {
    c.fillStyle = '#ffe2c7';
    for (let y=-33;y<-15;y+=5) c.fillRect(i,y,1.55,1.5);
  }
  path('#281e27','M-9 -33H9V-30H-9Z');
}

// A small rotating chart is projected in horizontal strips. Its coordinates,
// distances, pitch and landing rules are shared with the full 3D scene.
function atlas() {
  const image = document.createElement('canvas');
  image.width = image.height = 1536;
  const c = image.getContext('2d');
  const random = randomSeed(7362);
  c.translate(768, 768);
  for (let s=-768;s<=768;s+=4) {
    for (let x=-768;x<=768;x+=4) {
      const h = groundHeight(x,s);
      const l = 21 + Math.round(h * .36 + random()*3);
      c.fillStyle = h < 0 ? '#164765' : h < 2 ? '#577084' : h > 9 ? '#383757' : 'hsl(324,13%,'+l+'%)';
      c.fillRect(x,-s,4,4);
    }
  }
  c.setLineDash([.7, 2.1]);
  c.lineWidth = .6; c.strokeStyle = '#ffc86496';
  for (let i = 1; i < route.length; i++) {
    const p = route[i-1], q = route[i];
    if (p.id === 'sea' || q.id === 'sea') continue;
    c.beginPath(); c.moveTo(p.x,-p.s);
    c.quadraticCurveTo((p.x+q.x)*.5+11,-(p.s+q.s)*.5+14,q.x,-q.s);
    c.stroke();
  }
  for (const stop of route) {
    if (stop.id === 'ahsa') {
      c.fillStyle = '#254d4a'; c.fillRect(stop.x-28,-stop.s-23,56,46);
      c.lineWidth = 1.45; c.strokeStyle = '#559f9a'; c.setLineDash([]);
      c.strokeRect(stop.x-16,-stop.s-16,32,32);
    }
    for (let i=0;i<150;i++) {
      const a = random()*tau, r = random()*34 + 3;
      const x = stop.x+Math.cos(a)*r, s=stop.s+Math.sin(a)*r;
      if (groundHeight(x,s)<0) continue;
      if (stop.id === 'ahsa' && r < landingRadius) continue;
      c.fillStyle = i%4 ? '#ffc069' : '#ffeda7';
      c.fillRect(x,-s,1,1);
    }
  }
  return image;
}

export function createPaperFlight(sprite) {
  const ground = atlas();
  const frame = document.createElement('canvas');
  frame.width = 840; frame.height = 480;
  const a = frame.getContext('2d');
  const random = randomSeed(7793);
  const stars = Array.from({length:840}, () => [random()*tau,random()*.85,random()*1.55+.27]);
  const clusters = [];
  for (const [i,p] of route.entries()) {
    const oasis = p.id === 'ahsa';
    if (!oasis) clusters.push({x:p.x,s:p.s,y:p.ground,type:landmarks[i],scale:1});
    const types = {
      asir:['pine','hut','terrace'], baha:['pine','jacaranda','terrace'],
      jeddah:['tower','tower','palm','awning'], alula:['mesa','stone'],
      hail:['granite','tent'], najd:['glass','hut','tower'], sea:['reef','wave'],
      eastern:['glass','palm'], ahsa:['grove','palm','palm']
    }[p.id] ?? ['hut','palm','acacia'];
    for (let j=0;j<(oasis?32:15);j++) {
      const angle = j * 2.39996, r = oasis ? 18 + random()*12 : 6 + random()*18;
      const x = p.x + Math.cos(angle)*r, s = p.s + Math.sin(angle)*r;
      const y = groundHeight(x,s);
      if (y < 0 && p.id !== 'sea') continue;
      clusters.push({x,s,y:Math.max(0,y),type:types[j%types.length],scale:.47+random()*.33});
    }
  }
  return function draw(c, width, height, f, reduced, arrival = 0) {
    c.save();
    const approach = reduced ? 0 : smooth(0, 1, arrival);
    const angle = f.heading+f.lookX+.22*approach, lens = Math.min(height*.8,width*1.16)*[1,1.25,.76][f.view];
    const h = height*(.37 + .21*f.pitch - f.lookY*.24 - (f.view===2?.08:0) - .34*approach);
    const shade = c.createLinearGradient(0,0,0,Math.max(1,h));
    shade.addColorStop(0,'#090f29'); shade.addColorStop(.6,'#203b62'); shade.addColorStop(1,'#637b99');
    c.fillStyle = shade; c.fillRect(0,0,width,height);
    c.fillStyle = '#fff4ca';
    for (const [az,elevation,r] of stars) {
      const diff = wrapAngle(az-angle);
      if (Math.abs(diff)>1.4) continue;
      c.fillRect(width*.5+Math.tan(diff)*lens,h-elevation*lens,r,r);
    }
    const moon = wrapAngle(2.81-angle);
    if (Math.abs(moon)<1.42) {
      const x=width*.5+Math.tan(moon)*lens, y=h*.36, r=Math.min(height,width)*.041;
      c.beginPath();
      c.arc(x,y,r,-Math.PI*.46,Math.PI*.98);
      c.arc(x+r*.4,y-r*.32,r*.93,Math.PI*.87,Math.PI*1.47,true);
      c.fill();
    }
    const cameraHeight = f.y + [5,3,12][f.view] + 64*approach;
    const back = 11 + 36*approach;
    a.setTransform(1,0,0,1,0,0);
    a.fillStyle='#3d3b52'; a.fillRect(0,0,840,480);
    a.translate(420,480-back);
    a.rotate(-angle);
    a.drawImage(ground,-768-f.x,-768+f.s);
    for (let y=Math.max(0,Math.ceil(h));y<height;y+=3) {
      const depth = Math.min(479,cameraHeight*lens/(y-h+.1));
      const span = Math.min(840,width*depth/lens);
      c.drawImage(frame,(840-span)*.5,480-depth,span,1,0,y,width,3.3);
    }
    const mist = c.createLinearGradient(0,h,0,h+height*.28);
    mist.addColorStop(0,'#637b99'); mist.addColorStop(1,'#637b9900');
    c.fillStyle = mist; c.fillRect(0,h,width,height*.28);
    function project(x, s, y) {
      const d = (x-f.x)*Math.sin(angle)+(s-f.s)*Math.cos(angle)+back;
      if (d < 3 || d > 470) return;
      const px = width*.5+((x-f.x)*Math.cos(angle)-(s-f.s)*Math.sin(angle))*lens/d;
      return { x:px, y:h+(cameraHeight-y)*lens/d, k:lens/d, d };
    }
    const visible = [];
    for (const item of clusters) {
      const pos = project(item.x,item.s,item.y);
      if (!pos || pos.x < -140 || pos.x > width+140 || pos.y > height+180) continue;
      visible.push({item,pos});
    }
    visible.sort((a,b)=>b.pos.d-a.pos.d);
    for (const {item,pos} of visible) {
      const size = Math.min(2,pos.k*.127)*item.scale;
      c.globalAlpha=clamp(1-pos.d/470,0,.76);
      c.drawImage(sprite(item.type),pos.x-68*size,pos.y-116*size,178*size,144*size);
    }
    c.globalAlpha=1;
    const goal=route[f.target], final=goal===route.at(-1), point=project(goal.x,goal.s,goal.y);
    if (point && f.phase !== 'landing') {
      c.save(); c.translate(point.x,point.y);
      c.shadowBlur=13; c.shadowColor=c.strokeStyle=final?'#86ffd5':'#ffcf78';
      c.lineWidth=2.5;
      c.beginPath(); c.ellipse(0,0,(final?landingRadius:gateRadius)*point.k,(final?4:gateHeight)*point.k,0,0,tau); c.stroke();
      c.fillStyle='#ffefb4'; c.beginPath();
      c.moveTo(0,-17); c.lineTo(4,-4); c.lineTo(15,0); c.lineTo(4,4);
      c.lineTo(0,17); c.lineTo(-4,4); c.lineTo(-15,0); c.lineTo(-4,-4); c.fill();
      c.restore();
    }
    c.translate(width*.5,height*(.63-.11*approach));
    const scale=Math.min(width/324,height/505)*[1,1.29,.72][f.view]*Math.pow(.18,approach);
    c.scale(scale,scale);
    drawGlider(c,f,reduced);
    c.restore();
  };
}
