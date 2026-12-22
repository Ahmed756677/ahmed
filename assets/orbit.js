// A small, hand-drawn night atlas, projected onto a sphere centred over Asir.
// Surface lights and coastlines share the same perspective and horizon.
const rad = Math.PI / 180;
const tau = Math.PI * 2;
const clamp = x => Math.max(0, Math.min(1, x));
const ease = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

const seas = [
  // Sinai, the Red Sea, Bab al-Mandab, the southern coast and the Gulf.
  [[32.5,30],[33.2,29],[34.2,27.75],[34.8,29.55],[35,29.48],[34.8,28.1],
   [35.35,27.5],[36.6,25.95],[37.25,25.3],[37.75,24.25],[38.55,23.86],
   [39,22.55],[39.18,21.56],[39.36,20.78],[40.45,19.8],[41.06,19.5],
   [41.42,18.43],[42.09,17.82],[42.33,17.38],[42.55,16.85],[42.78,16.55],
   [42.68,15.82],[42.96,14.84],[43.32,13.3],[43.55,12.7],[45,12.8],
   [47.1,13.45],[49.25,14.55],[51.75,15.26],[52.3,16.35],[54.2,17],
   [55.1,17.05],[56.2,18.76],[57.75,18.88],[58.7,20.3],[59.8,22.4],
   [58.5,23.66],[57,23.86],[56.35,25.2],[56.4,26.32],[55.28,25.27],
   [54.13,24.2],[52.85,24.03],[51.55,24.29],[51.56,25.23],[51.18,26.15],
   [50.78,25.1],[50.2,25.76],[50.02,26.57],[49.3,27.45],[48.85,27.8],
   [48.42,28.55],[48.04,29.26],[47.72,29.48],[48.23,30],[49.7,30.22],
   [50.7,28.9],[52.6,27.48],[54.7,26.48],[56.4,27.25],[57.2,25.86],
   [61.6,25.1],[66.7,24.9],[68.8,23.4],[72.6,19.4],[77.5,8],[89,7],
   [89,-33],[36,-33],[39,-6],[43,0],[49,6],[51.4,11.88],[46.4,10.8],
   [43.6,11.5],[42.9,12.08],[43.4,12.6],[42.2,13.75],[40,15.38],
   [39.15,16.1],[37.3,19.52],[36.8,22],[35.48,23.8],[34.2,26.32],[33.7,27.8],[32.4,29.55]],
  [[-11,36],[10,37],[11,33],[19,31],[23,32.5],[29,30.92],[32,31.5],[34.25,31.16],
   [35.15,32.79],[35.9,34.3],[35.9,36.4],[31,36.9],[27,37.5],[24,36.2],[15,38.4],
   [11,43],[0,40],[-11,43]],
  [[29,41],[34,42],[40,41.42],[41.5,42],[37,45.5],[34,44.55],[30.8,46.62],[28,43.4]],
  [[49,47.8],[46.75,43.7],[49.5,40],[49,37.4],[52.5,36.78],[54,37.3],[52.5,41.3],[53.1,45]],
];

// Bright coastal strings, inland towns and the chain of lights in the Sarawat.
const towns = [
  [31.2,30,1.4],[29.9,31.2,.65],[32.5,29.95,.36],[36,31.95,.63],[35.5,33.9,.4],
  [36.3,33.5,.7],[44.4,33.3,.93],[47.72,30.55,.56],[47.98,29.32,1],
  [46.69,24.7,1.55],[49.98,26.34,1.08],[49.57,25.37,.59],[50.57,26.17,.55],
  [51.44,25.28,.65],[54.42,24.41,.64],[55.31,25.15,.94],[58.4,23.55,.45],
  [43.98,26.35,.51],[41.7,27.5,.46],[36.57,28.38,.36],[39.61,24.46,.86],
  [38.13,24.1,.25],[39.23,21.56,1],[39.84,21.42,.7],[40.42,21.28,.5],
  [41.47,20.01,.35],[42.53,18.22,.68],[42.73,18.29,.46],[42.62,16.94,.34],
  [44.18,17.5,.45],[44.2,15.4,.6],[45.04,12.84,.31],[38.78,9.04,.48],
  [72.88,19.1,.91],[67,24.88,1],[51.3,35.7,1]
];

function surface(lon, lat) {
  const north = 18.2 * rad, phi = lat * rad, lambda = (lon - 42.55) * rad;
  const z = Math.cos(phi) * Math.cos(lambda);
  return [Math.cos(phi) * Math.sin(lambda),
    z * Math.sin(north) - Math.sin(phi) * Math.cos(north),
    z * Math.cos(north) + Math.sin(phi) * Math.sin(north)];
}

// Break up the long strokes into headlands and coves without moving the
// anchor points. Subdivision happens once in geographic coordinates.
function shoreline(points, random) {
  const outline=[];
  function segment([x,y],[u,v]) {
    const span=Math.hypot(u-x,v-y);
    if (span<.22) { outline.push(surface(x,y)); return; }
    const roughness=Math.min(.34,span*.14)*(random()-.5);
    const middle=[(x+u)*.5+(y-v)*roughness/span,(y+v)*.5+(u-x)*roughness/span];
    segment([x,y],middle);
    segment(middle,[u,v]);
  }
  for(let i=0;i<points.length;i++) segment(points[i],points[(i+1)%points.length]);
  return outline;
}

function atlas(random) {
  const coast = seas.map(line => shoreline(line,random));
  const lights = [];
  const bloom = [];
  for (const [lon,lat,power] of towns) {
    bloom.push([...surface(lon,lat), power]);
    const bearing = random() * tau;
    for (let i=0; i<125*power; i++) {
      const angle = random() * tau, radius = .58*power*random()**1.8;
      const u = Math.cos(angle)*radius, v = Math.sin(angle)*radius*.52;
      lights.push([...surface(lon+u*Math.cos(bearing)-v*Math.sin(bearing),
        lat+u*Math.sin(bearing)+v*Math.cos(bearing)), random()]);
    }
  }
  // A few irregular groups of roadside lights, with long, unlit stretches.
  for (const path of [[0,1],[0,2],[3,4,5],[6,7,8],[9,10,11],[14,15,16],
    [9,17,18],[19,20,22],[20,21],[22,23,24,25,26,27],[26,28],[27,29],[30,31]]) {
    for (let i=1; i<path.length; i++) {
      const [x,y] = towns[path[i-1]], [u,v] = towns[path[i]];
      const n = Math.hypot(x-u,y-v) * 17;
      for (let j=0;j<n;j++) {
        const t=(j+random())/n;
        if (random() > .39+.29*Math.cos(t*28)) continue;
        const drift = Math.sin(t*Math.PI)*(.095*Math.sin(t*13)+.17*Math.cos(t*6));
        lights.push([...surface(x+(u-x)*t+drift+random()*.06,y+(v-y)*t-drift*.46+random()*.05),random()*.48]);
      }
    }
  }
  return {coast,lights,bloom};
}

// Render a soft, multi-scale veil once. During the descent the nearer cloud
// layer traverses the lens faster than the high, distant deck.
function clouds(doc, random) {
  const tile = doc.createElement('canvas');
  tile.width = 576; tile.height = 352;
  const ctx = tile.getContext('2d');
  if (!ctx) return null;
  const lattice = Float32Array.from({length:128*128},random);
  function noise(x,y) {
    const i=Math.floor(x), j=Math.floor(y), a=x-i, b=y-j;
    const u=a*a*(3-2*a), v=b*b*(3-2*b);
    const n=(j&127)*128, m=((j+1)&127)*128;
    return (lattice[n+(i&127)]*(1-u)+lattice[n+((i+1)&127)]*u)*(1-v)
      + (lattice[m+(i&127)]*(1-u)+lattice[m+((i+1)&127)]*u)*v;
  }
  const rock = doc.createElement('canvas');
  rock.width=tile.width; rock.height=tile.height;
  const terrain = rock.getContext('2d');
  const pixels = ctx.createImageData(tile.width,tile.height);
  const relief = ctx.createImageData(tile.width,tile.height);
  for (let y=0;y<tile.height;y++) {
    for (let x=0;x<tile.width;x++) {
      const i=(y*tile.width+x)*4;
      const u=x*.012, v=y*.025+Math.sin(u*1.7)*.46;
      const w=noise(u*.7,v*.68);
      const a=noise(u+w,v+w)*.53 + noise(2*u,2*v+w)*.24 + noise(4*u,4*v)*.13
        + noise(9*u,9*v)*.07 + noise(17*u,17*v)*.03;
      pixels.data[i]=121+a*64;
      pixels.data[i+1]=159+a*55;
      pixels.data[i+2]=187+a*57;
      pixels.data[i+3]=Math.round(216*ease(.44,.82,a));
      const ridge=1-Math.abs(2*a-1);
      const value=192*ridge**5+47*random();
      relief.data[i]=value;
      relief.data[i+1]=value*.87;
      relief.data[i+2]=value*.85;
      relief.data[i+3]=255;
    }
  }
  ctx.putImageData(pixels,0,0);
  terrain?.putImageData(relief,0,0);
  return { tile, rock };
}

let layers;
function skyTexture(doc) {
  let seed=917;
  layers=clouds(doc,()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296));
}
if (typeof window!=='undefined' && window.requestIdleCallback) {
  window.requestIdleCallback(()=>{ if (!layers) skyTexture(document); },{timeout:7500});
}

export function createOrbit(doc) {
  let seed=407;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const { coast, lights, bloom } = atlas(random);
  function paint(ctx,w,h,p) {
    if (p <= .045) return;
    if (layers === undefined) skyTexture(doc);
    const deck=layers?.tile;
    // Perspective projection of the visible half of a unit sphere. A log
    // approach gives steady apparent acceleration, even on a wide display.
    const focal=Math.max(h*1.04,w*.62);
    const start=Math.max(h*.39,Math.min(w*.77,h*.60));
    const dive=ease(.39,.985,p);
    const altitude=(Math.hypot(1,focal/start)-1)*Math.exp(-3.49*dive);
    const camera=1+altitude;
    const radius=focal/Math.sqrt(camera*camera-1);
    const lift=ease(.038,.805,p);
    const cx=w*(.5-.083*(1-lift)), cy=h*.53+(h*.50+start)*(1-lift);
    const zoom=focal/altitude;
    ctx.save();
    ctx.translate(cx,cy);
    ctx.rotate(-.26+.32*lift);
    const halo=ctx.createRadialGradient(0,0,radius*.86,0,0,radius*1.15);
    halo.addColorStop(0,'#367ed100');
    halo.addColorStop(.475,'#88d6ffae');
    halo.addColorStop(.50,'#539cebc0');
    halo.addColorStop(.54,'#327bc853');
    halo.addColorStop(.72,'#1d55872a');
    halo.addColorStop(1,'#15337800');
    ctx.fillStyle=halo;
    ctx.fillRect(-radius*1.15,-radius*1.15,radius*2.3,radius*2.3);
    ctx.beginPath();
    ctx.arc(0,0,radius,0,tau);
    ctx.clip();
    const land=ctx.createLinearGradient(-radius*.6,-radius*.84,radius*.7,radius*.8);
    land.addColorStop(0,'#243f5b');
    land.addColorStop(.43,'#16273c');
    land.addColorStop(.83,'#111b30');
    land.addColorStop(1,'#0d1a2a');
    ctx.fillStyle=land;
    ctx.fillRect(-radius,-radius,radius*2,radius*2);
    if (layers) {
      // Restrict the surface relief to land. Two scales keep the highlands
      // legible as the whole peninsula gives way to the western coast.
      const span=Math.max(2.07*radius,zoom*.61);
      ctx.globalCompositeOperation='soft-light';
      ctx.globalAlpha=.8;
      ctx.drawImage(layers.rock,-span*.50,-span*.50,span,span);
      ctx.globalCompositeOperation='source-over';
      ctx.globalAlpha=1;
    }
    for (const line of coast) {
      ctx.beginPath();
      for(const [x,y,z] of line) {
        const k=z*camera<1 ? radius/Math.hypot(x,y) : focal/(camera-z);
        ctx.lineTo(x*k,y*k);
      }
      ctx.closePath();
      ctx.lineWidth=1.5;
      ctx.strokeStyle='#41678660';
      ctx.stroke();
      ctx.fillStyle='#061325';
      ctx.fill();
    }

    const size=clamp(zoom/2500);
    ctx.globalCompositeOperation='lighter';
    for (const [x,y,z,power] of bloom) {
      if(z*camera<=1)continue;
      const k=focal/(camera-z);
      const a=x*k,b=y*k,r=k*rad*power*.94;
      if (Math.hypot(a,b)>Math.hypot(w,h)+r) continue;
      const lamp=ctx.createRadialGradient(a,b,0,a,b,r);
      lamp.addColorStop(0,'#ffba64ad');
      lamp.addColorStop(.18,'#ffa15367');
      lamp.addColorStop(.53,'#ff913e22');
      lamp.addColorStop(1,'#ff773400');
      ctx.fillStyle=lamp;
      ctx.fillRect(a-r,b-r,r*2,r*2);
    }
    let colour=0;
    const inks=['#ff983b80','#ffc069a2','#ffe8b3ba'];
    ctx.fillStyle=inks[0];
    const limit=Math.hypot(w*.7,h);
    for (const [x,y,z,bright] of lights) {
      if (z*camera<=1) continue;
      const k=focal/(camera-z);
      const a=x*k,b=y*k;
      if (Math.abs(a)>limit || Math.abs(b)>limit) continue;
      const index=bright<.38 ? 0 : bright<.83 ? 1 : 2;
      if (colour!==index) {colour=index;ctx.fillStyle=inks[colour];}
      const side=.31+size*.52+bright*bright*1.04;
      ctx.fillRect(a,b,side,side*.87);
    }
    ctx.globalCompositeOperation='source-over';
    if (deck) {
      const extent=Math.max(w*.72,h)*(.84+.68*dive);
      ctx.globalAlpha=.16+.13*dive;
      ctx.drawImage(deck,-extent,-extent,extent*2,extent*2);
      ctx.globalAlpha=1;
    }

    const edge=ctx.createRadialGradient(0,0,0,0,0,radius);
    edge.addColorStop(0,'#14253e00');
    edge.addColorStop(.72,'#1b406b12');
    edge.addColorStop(.91,'#21487e78');
    edge.addColorStop(.977,'#306daec2');
    edge.addColorStop(.994,'#74c8fdf5');
    edge.addColorStop(1,'#d5f5ff');
    ctx.fillStyle=edge;
    ctx.fillRect(-radius,-radius,2*radius,2*radius);
    ctx.restore();

    ctx.save();
    if (deck && p>.54) {
      const cloud=ease(.54,.96,p);
      const width=Math.max(w,h*1.2)*(1.8+cloud*2.25);
      ctx.globalAlpha=.65*cloud;
      ctx.drawImage(deck,w*.5-width*(.71-.21*cloud), h*.5-width*(.42-.23*cloud),width,width*.74);
    }
    // Finish on the same atmospheric colour as the flight canvas overlay.
    const air=ctx.createLinearGradient(0,0,0,h);
    air.addColorStop(0,'#142b4b');
    air.addColorStop(.56,'#385573');
    air.addColorStop(1,'#293e5f');
    ctx.globalAlpha=ease(.70,1,p);
    ctx.fillStyle=air;
    ctx.fillRect(0,0,w,h);
    ctx.restore();
  }
  return paint;
}
