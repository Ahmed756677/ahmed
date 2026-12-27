import * as T from './vendor/three.js';
import { Scenery, clipDistant } from './scenery.js';
import { route, groundHeight } from './flight.js';
import { canalX, randomSeed } from './places.js';
import { sandSea } from './topography.js';
import { grids, elevations } from './relief-data.js';
import { streetGrid } from './district-grid.js';

const { sin, cos, PI, hypot } = Math;
const places = Object.fromEntries(route.map(p => [p.id, p]));
const amber = 0xffae49, honey = 0xffdb82, pearl = 0xfff3cd, blue = 0x73dedf;
const sand = 0xc08a56, clay = 0x9d6042, stone = 0x6c5d5b, lime = 0xe4c995;
const wood = 0x603d2d, slate = 0x45445a, green = 0x4d774e;
const clamp = x => Math.max(0, Math.min(1, x));

// North is increasing s, i.e. negative Three.js Z. A fine lattice covers
// the settlements. The outer strips widen towards the foggy horizon.
function terrain(scene,ground) {
  const edge = [4,8,12,16,20,25,30,35,40,45,50,55,60,66,72,79,86,94,102,111,
    121,132,144,157,172,188,205,224,246,271,300,334,372,414,463,524,640,920,1220];
  const axis = (a,b,start,end) => {
    const row = edge.map(k => a - k).reverse();
    for (let i=a;i<=b;i+=2.5){
      row.push(i);
      if(i>=start&&i<end)row.push(i+1.25);
    }
    return row.concat(edge.map(k => b + k));
  };
  const xs = axis(-510,435,-185,52.5), ss = axis(-515,495,-490,-247.5);
  const width = xs.length, size = width * ss.length;
  const xyz = new Float32Array(size * 3), rgb = new Float32Array(size * 3);
  const indices = new Uint32Array((width - 1) * (ss.length - 1) * 6);
  const sand = new T.Color(0x715138), sandtop = new T.Color(0xa17d5d);
  const stone = new T.Color(0x252630), ridge = new T.Color(0x6b5d54);
  const shore = new T.Color(0xbbac83), meadow = new T.Color(0x44593a);
  const soil = new T.Color(), rock = new T.Color();
  const ironSand=new T.Color(0xb26643), paleSand=new T.Color(0xc28c57);
  const sandstone=new T.Color(0x93543d), floodplain=new T.Color(0xab805e);
  const palms=new T.Color(0x464d2c), gravel=new T.Color(0x654f49);
  const quartz=new T.Color(0xe4d6c2),harrat=new T.Color(0x302d33);
  const loam=new T.Color(0xbe9366),gardenLoam=new T.Color(0x88924e);
  const caliche=new T.Color(0xc2a47b),silt=new T.Color(0x94613e);
  const lowlandTowns=[places.tabuk,places.jawf,places.qassim,places.najd];
  const groves = ['ahsa','asir','baha','jawf','qassim','jazan'].map(id => places[id]);
  let face = 0;
  for (let j = 0; j < ss.length; j++) {
    for (let i = 0; i < width; i++) {
      const k = j * width + i, x = xs[i], s = ss[j];
      const y = groundHeight(x,s);
      xyz[k*3] = x;
      xyz[k*3+1] = y;
      xyz[k*3+2] = -s;
      const fold = sin(.18*x + .21*s + 1.9*sin(.06*x - .08*s));
      const veins = sin(.026*s - .091*x + 1.5*cos(.049*s));
      const elevation = clamp((y - 7 + 1.5*veins) / 11);
      soil.copy(sand).lerp(sandtop,.41 + .27*fold + .16*veins);
      rock.copy(stone).lerp(ridge,clamp(.37 + .24*veins + .22*fold + (y-20)*.015));
      soil.lerp(rock,elevation);
      let garden = 0;
      for (const p of groves) {
        const d = (x - p.x)**2 + (s - p.s)**2;
        garden = Math.max(garden,1 - d/(p.id === 'ahsa' ? 1820 : 980));
      }
      soil.lerp(meadow,garden * (.62 + .16*veins));
      // The colour of each settlement continues out into its alluvial fan.
      // Keep the submerged margin dark and settle the orchard in the wadi.
      if(Math.abs(x-places.alula.x)<68&&Math.abs(s-places.alula.s)<83){
        const dx=x-places.alula.x,ds=s-places.alula.s;
        const extent=clamp(1-dx*dx/4520-ds*ds/6860);
        const valley=clamp(1-Math.abs(dx-4.1*sin(ds*.091))/14.2);
        soil.lerp(sandstone,extent*(.71+.17*fold));
        soil.lerp(floodplain,extent*valley);
        soil.lerp(palms,extent*valley*clamp((12-y)*.16)*(.72+.2*veins));
      }
      if(Math.abs(x-places.hail.x)<60&&Math.abs(s-places.hail.s)<52){
        const extent=clamp(1-(x-places.hail.x)**2/3600-(s-places.hail.s)**2/2704);
        soil.lerp(gravel,extent*(.53+.18*fold));
      }
      // Bake the local rock and drainage into the chart mesh. Keep the
      // height field identical to the one sampled by the flight controls.
      if(Math.abs(x-places.baha.x)<25&&Math.abs(s-places.baha.s)<26){
        const dx=x-places.baha.x,ds=s-places.baha.s;
        const spine=dx+.48*ds-1.3+1.08*sin(ds*.43);
        const talc=clamp(1-spine*spine/123-ds*ds/308);
        soil.lerp(quartz,talc*clamp((y-5)/8)*(.75+.22*fold));
      }
      if(Math.abs(x-places.madinah.x)<55&&Math.abs(s-places.madinah.s)<73){
        const dx=x-places.madinah.x,ds=s-places.madinah.s;
        const lobe=dx+12+7*sin(ds*.12)+1.7*fold;
        const basalt=clamp(1-lobe*lobe/1000-(ds+24)**2/1770);
        soil.lerp(harrat,clamp(basalt*1.6)*(.91+.08*veins));
        const forecourt=clamp(1-((dx-8.3)/24)**2-((ds-7.2)/21)**2);
        soil.lerp(quartz,.71*forecourt*forecourt);
      }
      if(Math.abs(x-places.najran.x)<63&&Math.abs(s-places.najran.s)<43){
        const dx=x-places.najran.x,ds=s-places.najran.s;
        const wadi=ds-3.51*sin(dx*.15)-.64*cos(.31*dx)-.61*fold;
        const fan=clamp(1-dx*dx/3620-wadi*wadi/1210);
        soil.lerp(silt,fan*(.53+.17*veins));
        soil.lerp(floodplain,fan*clamp(1-Math.abs(wadi)/11)*.89);
        soil.lerp(palms,fan*clamp(1-Math.abs(wadi+1.8)/4.4)*.61);
      }
      if(Math.abs(x-places.north.x)<54&&Math.abs(s-places.north.s)<49){
        const dx=x-places.north.x,ds=s-places.north.s;
        const pan=clamp(1-dx*dx/2880-ds*ds/2320);
        const channel=Math.abs(dx-9-4*sin(ds*.16)-1.5*fold);
        soil.lerp(caliche,pan*(.6+.19*veins));
        soil.lerp(gravel,pan*clamp(1-channel/4.8)*.74);
      }
      // Keep the irrigated fan and limestone plain light against the
      // high basalt and granite. Weathered walls extend into exposed marl.
      for(const town of lowlandTowns){
        const dx=x-town.x,ds=s-town.s;
        if(Math.abs(dx)>=57||Math.abs(ds)>=49)continue;
        const flat=clamp(1-dx*dx/3136-ds*ds/2304);
        const fan=clamp(1-Math.abs(ds+7*sin(dx*.084)+fold*2.3)/17);
        const oasis=town===places.qassim||town===places.jawf;
        soil.lerp(loam,flat*(.627+.129*veins+.047*fold));
        if(oasis)soil.lerp(gardenLoam,fan*flat*.32);
      }
      const sea=sandSea(x,s);
      if(sea>0)soil.lerp(s>0?ironSand:paleSand,sea*clamp(y*.482)*(.796+.17*veins));
      soil.lerp(shore,clamp(1-y*.8)*(.54+.21*veins));
      soil.multiplyScalar(.66+.34*clamp(y*4.6));
      soil.multiplyScalar(.91 + .07 * sin(x*2.32 + s*1.72));
      soil.toArray(rgb, k*3);
      if (i && j) {
        indices[face++] = k-width-1; indices[face++] = k-width; indices[face++] = k-1;
        indices[face++] = k; indices[face++] = k-1; indices[face++] = k-width;
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setIndex(new T.BufferAttribute(indices,1));
  geo.setAttribute('position',new T.BufferAttribute(xyz,3));
  geo.setAttribute('color',new T.BufferAttribute(rgb,3));
  // Bake ambient occlusion at multiple terrain scales in the worker.
  // Ridge crests receive the open sky, narrow wadis retain their blue shade.
  for(let j=10;j<ss.length-10;j++)for(let i=10;i<width-10;i++){
    const k=(j*width+i)*3,y=xyz[k+1];
    if(y<.4)continue;
    let shade=0;
    for(const step of [1,4,9]){
      const offset=3*step;
      const rise=(xyz[k+1-offset]+xyz[k+1+offset]+xyz[k+1-width*offset]+xyz[k+1+width*offset])/4-y;
      shade+=clamp(rise/(1.86*step));
    }
    rgb[k]*=1-.34*shade;
    rgb[k+1]*=1-.309*shade;
    rgb[k+2]*=1-.245*shade;
  }
  geo.computeVertexNormals();
  scene.add(new T.Mesh(geo,ground));
  // Sample the rendered triangle for tiny road lights and tree roots.
  function near(row,value){
    let low=0,high=row.length-1;
    while(high-low>1){
      const mid=(low+high)>>1;
      if(row[mid]<=value)low=mid;
      else high=mid;
    }
    return low;
  }
  const sample=(x,s) => {
    if (x < -510 || x >= 435 || s < -515 || s >= 495) return groundHeight(x,s);
    const i=near(xs,x), j=near(ss,s);
    const u=(x-xs[i])/(xs[i+1]-xs[i]), v=(s-ss[j])/(ss[j+1]-ss[j]);
    const k=(j*width+i)*3+1;
    const a = xyz[k], b = xyz[k+3], c = xyz[k+width*3], d = xyz[k+width*3+3];
    return u+v <= 1 ? a + (b-a)*u + (c-a)*v : d + (c-d)*(1-u) + (b-d)*(1-v);
  };
  // Integrate the glow of the towns into their valleys once in the worker.
  // This is one scalar per terrain vertex, independent of the number of lamps.
  function illuminate(lamps){
    const lit=new Float32Array(size);
    for(const lamp of lamps){
      const cx=near(xs,lamp.x),cs=near(ss,-lamp.z);
      const spread=1.21+Math.min(lamp.size,1.47)*2.11;
      const power=1/(spread*spread);
      for(let j=Math.max(0,cs-2);j<=Math.min(ss.length-1,cs+3);j++){
        for(let i=Math.max(0,cx-2);i<=Math.min(width-1,cx+3);i++){
          const k=j*width+i;
          if(xyz[k*3+1]<.13)continue;
          const d2=(xs[i]-lamp.x)**2+(ss[j]+lamp.z)**2+(xyz[3*k+1]-lamp.y)**2*.69;
          const falloff=1-power*d2;
          if(falloff>0)lit[k]=Math.min(1.35,lit[k]+falloff*falloff*Math.min(1,lamp.size*.87));
        }
      }
    }
    geo.setAttribute('lamplight',new T.BufferAttribute(lit,1));
  }
  return {sample,illuminate};
}

function aerialHaze(maps,view,range) {
  const {texture,mix,color,vec2,vec3,smoothstep}=T.TSL;
  // Trace the unperturbed horizon back into the same panorama as the sky.
  // Sky UV is nearly linear in height here, within a few degrees of level.
  const edgeU=T.TSL.equirectUV(view).x.oneMinus().mul(2).sub(.341).abs().sub(1).abs().oneMinus();
  const edgeV=view.y.asin().mul(1/PI).add(.5);
  const bank=texture(maps.copper,vec2(edgeU,edgeV.sub(.493).mul(5.73).clamp(.005,.719))).rgb;
  const sunset=bank.mul(vec3(.89,.93,1.03)).add(color(0x566687).mul(.105));
  const edge=mix(vec3(.074,.108,.156),sunset,smoothstep(.482,.509,edgeV));
  const gulf=smoothstep(294,340,T.TSL.cameraPosition.x).mul(smoothstep(-.25,.34,view.x));
  return mix(color(0x485875),edge,mix(smoothstep(178,897,range),smoothstep(89,228,range),gulf));
}

// The highest static blocker along each moon ray is baked once from the
// same triangles used for the chart. Red measures its height above the soil,
// green stores ground elevation around structures and blue the enclosed sky.
// This also shades roads and terraces underneath the roofs. No extra draws.
function chartLight(maps,onSoil=false) {
  const {positionWorld:p,vec2,texture,smoothstep,abs}=T.TSL;
  const uv=vec2(p.x,p.z.negate()).mul(1/1024).add(.5);
  const atlas=texture(maps.moonlight,uv);
  const extent=smoothstep(480,510,abs(p.x).max(abs(p.z))).oneMinus();
  const rise=onSoil?atlas.r.mul(24):atlas.r.mul(24).add(atlas.g.mul(64)).sub(p.y);
  // Ground elevation between samples can differ slightly on an incline.
  // A wider bias on walls avoids a dark line along exposed parapets.
  const shade=smoothstep(onSoil?.14:.26,onSoil?.95:1.05,rise).mul(extent);
  const cavity=atlas.b.mul(extent);
  const streets=onSoil?smoothstep(.002,.095,texture(maps.moonlight,uv).level(3.25).g).mul(extent):null;
  return {shade,cavity,streets,h:onSoil?null:p.y.sub(atlas.g.mul(64)).max(0)};
}

// A flight metre covers many more bricks than a street metre. Use the
// coarser plaster grain here, with a separate exposure for the high roofs.
function roofscape(maps) {
  const {positionWorld:p,normalLocal,attribute,vec2,vec3,texture,mix,smoothstep,abs}=T.TSL;
  const skin=new T.MeshStandardNodeMaterial({side:T.DoubleSide,roughness:.91});
  const tint=attribute('color','vec3');
  const {shade,cavity,h}=chartLight(maps);
  const n=abs(normalLocal);
  const u=mix(p.x,p.z,smoothstep(.59,.81,n.x));
  const v=mix(p.y,p.z,smoothstep(.51,.87,n.y));
  const grain=texture(maps.plaster,vec2(u,v).mul(.34)).r;
  const chips=texture(maps.adobe,vec2(u,v).mul(.62)).g;
  const broad=texture(maps.earth,vec2(u,v).mul(.13)).r;
  const mottled=grain.mul(.51).add(chips.mul(.34)).add(broad.mul(.39)).add(.697);
  const low=smoothstep(.06,1.28,h).oneMinus();
  const baseDirt=cavity.mul(low).mul(vec3(.52,.51,.45)).oneMinus();
  const exposed=shade.mul(vec3(.65,.537,.345)).oneMinus();
  const stone=tint.mul(mottled.clamp(.66,1.23)).mul(baseDirt).mul(exposed);
  const lantern=tint.r.greaterThan(.883).and(tint.g.lessThan(.632)).and(tint.b.lessThan(.217));
  skin.colorNode=stone;
  skin.emissiveNode=lantern.select(tint.mul(.77),vec3(0));
  return skin;
}

function airGround(maps) {
  const {positionLocal:p,normalLocal,abs,attribute,texture,mix,smoothstep,vec2,vec3,uniform,dot,normalize}=T.TSL;
  const wind=uniform(0);
  const weights=abs(normalLocal).pow(4);
  const w=weights.div(weights.x.add(weights.y).add(weights.z).max(.001));
  const cliff=texture(maps.basalt,p.zy.mul(.061)).r.mul(w.x)
    .add(texture(maps.basalt,p.xz.mul(.061)).r.mul(w.y))
    .add(texture(maps.basalt,p.xy.mul(.061)).r.mul(w.z));
  const detritus=texture(maps.earth,p.xz.mul(.19)).r;
  // Slope, rather than height above sea level, exposes bedrock. Rotate
  // the fine dust beneath the coarse survey to break up repeated seams.
  const cross=vec2(p.x.mul(.812).sub(p.z.mul(.584)),p.z.mul(.812).add(p.x.mul(.584)));
  const outcrop=texture(maps.basalt,cross.mul(.016)).g;
  const silt=texture(maps.sand,cross.mul(.041)).r;
  const scree=cliff.mul(2.84).add(.41).mul(outcrop.mul(1.51).add(.76));
  const sediment=detritus.mul(1.21).add(silt.mul(.61)).add(outcrop.mul(.492)).add(.566);
  const steep=smoothstep(.02,.38,abs(normalLocal.y).oneMinus());
  const talus=mix(sediment,scree,steep.mul(.84).add(.12));
  const shade=texture(maps.earth,p.xz.mul(.0031).add(vec2(wind.mul(.0019),wind.mul(.00076)))).r;
  // The chart remains in blue hour. Shading by the smooth terrain normals
  // avoids specular flashes on the tiny triangles seen from a low pass.
  const ground=new T.MeshBasicNodeMaterial({fog:false});
  const key=dot(normalLocal,normalize(vec3(.41,.38,.85))).mul(.5).add(.5).clamp();
  const light=mix(vec3(.154,.209,.317),vec3(.746,.56,.413),key.pow(2.22));
  const grain=talus.clamp(.39,1.61).mul(smoothstep(.06,.3,shade).mul(.31).add(.789));
  const windowLight=attribute('lamplight','float').mul(vec3(.107,.048,.013));
  const baked=chartLight(maps,true);
  const shadeTint=baked.shade.mul(vec3(.478,.389,.215)).oneMinus();
  const enclosure=baked.cavity.mul(vec3(.453,.43,.359)).oneMinus();
  // Smooth the coarse scree around the actual tree and building footprints.
  const settled=mix(grain,grain.mul(.31).add(.738),baked.cavity.mul(1.71).clamp());
  const colour=attribute('color','vec3');
  const apron=smoothstep(.61,.91,normalLocal.y).mul(baked.streets);
  const court=colour.mul(.744).add(vec3(.154,.104,.068).mul(detritus.mul(.73).add(.839)));
  const soil=mix(colour,court,apron.mul(.876));
  const daylight=soil.mul(settled).mul(light).mul(shadeTint);
  const dry=daylight.add(windowLight.mul(settled)).mul(enclosure);
  // Dampen the first band of soil at the waterline and break up the hard
  // raster boundary where the pale shallows pass beneath the waterfront.
  const tide=p.y.add(detritus.mul(.037)).add(cliff.mul(.028));
  const lit=mix(vec3(.029,.071,.086).add(dry.mul(.15)),dry,smoothstep(.004,.109,tide));
  const delta=T.TSL.positionWorld.sub(T.TSL.cameraPosition);
  const density=uniform(.004);
  const haze=aerialHaze(maps,normalize(delta),delta.length());
  // Equivalent to the exponential fog on the towns at normal flying range.
  const visibility=T.TSL.positionView.z.abs().mul(density).pow(2).negate().exp();
  // Long near-horizontal sightlines across humid Gulf water lose contrast.
  // Preserve the real terrain and its shared flight heights across the bay.
  const seaAir=smoothstep(333,385,p.x).mul(smoothstep(91,187,p.z.negate()))
    .mul(smoothstep(295,338,T.TSL.cameraPosition.x)).mul(smoothstep(38,162,delta.length()));
  ground.colorNode=mix(haze,lit,visibility.mul(seaAir.mul(.947).oneMinus()));
  ground.userData.density=density;
  ground.userData.wind=wind;
  return ground;
}

// Convert national elevation samples into a shallow-water mask for the
// flight shader. Sampling the same chart as the terrain keeps wave crests
// tied to the beaches, including the small islands off the Tihamah plain.
function shoals() {
  const {at,width,height,scale,low}=grids.sky;
  const depths=new Uint8Array(width*height);
  for(let i=0;i<depths.length;i++){
    const h=elevations[at+i]*scale+low;
    depths[i]=h>0?255:Math.round(167*clamp(1+h/120));
  }
  const rim=new T.DataTexture(depths,width,height,T.RedFormat);
  rim.magFilter=rim.minFilter=T.LinearFilter;
  rim.needsUpdate=true;
  return rim;
}

function moonWater(scene,maps) {
  const { positionWorld:p,cameraPosition,uniform,normalize,color,mix,smoothstep,texture,
    vec2,vec3,dot,reflect,pow } = T.TSL;
  const time=uniform(0),drift=time.mul(.005);
  const view=normalize(p.sub(cameraPosition));
  const long=texture(maps.swell,p.xz.mul(.009).add(vec2(drift,drift.mul(.39)))).rgb.sub(.5);
  const chop=texture(maps.swell,vec2(p.x.mul(.018).add(p.z.mul(.021)),p.z.mul(.018).sub(p.x.mul(.021)))
    .add(vec2(drift.mul(-1.67),drift.mul(.87)))).rgb.sub(.5);
  const cap=texture(maps.swell,p.zx.mul(.09).add(vec2(drift,drift.mul(-3.75)))).rg.sub(.5);
  const n=normalize(vec3(long.r.mul(.219).add(chop.g.mul(.196)).add(cap.x.mul(.139)),1,
    long.g.mul(.25).add(chop.r.mul(.14)).add(cap.y.mul(.11))));
  const refl=reflect(view,n);
  const moon=normalize(vec3(.44,.216,.86));
  const alignment=dot(moon,refl).clamp();
  const mist=smoothstep(.11,.83,refl.y);
  const angle=T.TSL.equirectUV(refl).x.oneMinus().mul(2).sub(.341).abs().sub(1).abs().oneMinus();
  const clouds=texture(maps.copper,vec2(angle,refl.y.mul(1.43).add(.07).clamp(.013,.98))).rgb;
  const reflected=mix(color(0x58667e),color(0x112842),mist).mul(.55).add(clouds.mul(.82));
  const deep=mix(color(0x092236),color(0x11425a),long.b.add(.49).clamp());
  const surface=mix(deep,reflected,pow(dot(view.negate(),n).clamp().oneMinus(),2.32).mul(.84).add(.126));
  const trail=pow(alignment,567).mul(2.65).add(pow(alignment,93).mul(.29));
  const water = new T.MeshBasicNodeMaterial({fog:false});
  const range=p.sub(cameraPosition).length();
  const haze=aerialHaze(maps,view,range);
  const chart=shoals(),size=grids.sky;
  water.addEventListener('dispose',()=>chart.dispose());
  const coord=vec2(p.x.add(555),p.z.negate().add(550)).mul(.4).add(.5);
  const shoreUV=coord.add(chop.rg.mul(.62)).add(long.gb.mul(.31)).div(vec2(size.width,size.height));
  const inside=smoothstep(0,.043,shoreUV.x.min(shoreUV.y).min(shoreUV.x.max(shoreUV.y).oneMinus()));
  const level=texture(chart,shoreUV).r.mul(inside);
  const shallows=smoothstep(.037,.82,level);
  const foam=smoothstep(.69,.84,level).mul(smoothstep(.91,.99,level).oneMinus())
    .mul(smoothstep(-.22,.23,chop.b.add(cap.x))).mul(.57);
  const turquoise=vec3(.005,.053,.059).mul(shallows).mul(cap.y.mul(.43).add(.84));
  const shoreGlow=turquoise.add(vec3(.145,.227,.26).mul(foam));
  const light=surface.mul(chop.b.mul(.24).add(.98)).add(color(0xffead1).mul(trail)).add(shoreGlow);
  water.colorNode=mix(light,haze,smoothstep(74,542,range));
  const sea = new T.Mesh(new T.PlaneGeometry(3300,3300),water);
  sea.rotation.x = -PI/2;
  sea.renderOrder = 1;
  scene.add(sea);
  return time;
}

// Crossed, feathered planes remain visible at grazing angles and overhead.
// The small central copies preserve the bright lamp within each diffuse pool.
function cityLights(scene, halo, lamps) {
  const vertices = [], uv = [], indices = [];
  for (const r of [1, .225]) {
    for (let axis = 0; axis < 3; axis++) {
      const start = vertices.length / 3;
      for (const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
        const a = [r*u, r*v, 0];
        vertices.push(a[axis], a[(axis+1)%3], a[(axis+2)%3]);
        uv.push((u+1)/2, (v+1)/2);
      }
      indices.push(start,start+1,start+2,start,start+2,start+3);
    }
  }
  const bulb = new T.BufferGeometry();
  bulb.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  bulb.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  bulb.setIndex(indices);
  const material = new T.MeshBasicMaterial({
    map:halo, transparent:true, blending:T.AdditiveBlending, side:T.DoubleSide,
    forceSinglePass:true, depthWrite:false, opacity:.77,
  });
  const lights = new T.InstancedMesh(bulb,material,lamps.length);
  const matrix = new T.Matrix4(), tint = new T.Color();
  for (let i = 0; i < lamps.length; i++) {
    const { x,y,z,size,tint:paint } = lamps[i];
    matrix.makeScale(size*.47,size*.31,size*.47).setPosition(x,y,z);
    lights.setMatrixAt(i,matrix);
    lights.setColorAt(i,tint.set(paint));
  }
  lights.renderOrder = 2;
  scene.add(lights);
  return lights;
}

// Small architectural and botanical details are merged in world-space by
// Scenery. Nothing here costs a separate object or material per dwelling.
function datePalm(b,x,y,z,h) {
  const a = b.rand()*PI*2;
  const base = [x,y-.31,z], crown = [x+.11*h*cos(a),y+h*.81,z+.11*h*sin(a)];
  b.beam(base,crown,.115,0x885333,5,.073);
  for (let j=0; j<10; j++) {
    const t = a+j*2.4, u = cos(t), v = sin(t), r = h*(.37-.013*j);
    const point = (d,f,w) => [crown[0]+r*(u*d-v*w), crown[1]+h*f, crown[2]+r*(v*d+u*w)];
    const lift = .087+j*.012, tip = point(1,-.12+.029*j,0);
    const l = point(.56,lift-.05,-.156), c = point(.57,lift,0), rgt = point(.53,lift-.056,.168);
    b.quad(crown,l,tip,c, j<5 ? 0x386341 : 0x7ba044);
    b.quad(crown,c,tip,rgt, j<5 ? 0x264f3a : 0x538839);
  }
}

// Silvery, broad lateral olive branches and a compact leader on the
// highland junipers share a small lobed crown mesh. Recesses between the
// sprays are shaded in the static vertex colours, including underneath.
function spray(b,x,y,z,rx,h,rz,phase,paint,spike=false){
  b.patch(x,z,spike&&h<1.51?9:12,spike&&h<1.51?5:7,paint,(u,v)=>{
    const a=u*2*PI,side=sin(4*a+phase-1.62*v)+.39*cos(7*a+v*6);
    const edge=sin(7*a+v*21+phase)*cos(3*a+v*3);
    const fullness=spike?(.24+1.93*(1-v)):1;
    const radius=Math.max(0,sin(PI*v))**.62*fullness*(.85+.137*side+.145*edge);
    const lift=v*(2-v)*sin(phase+1);
    const shade=.34+.58*v+.14*side+.186*edge;
    return [x+rx*(radius*sin(a)+.23*lift),y+h*(v+.078*radius*side),
      z+rz*(radius*cos(a)-.21*lift),Math.max(.18,shade)];
  });
}

function juniper(b,x,y,z,h) {
  const a=x*.73+z*.37,dx=.088*h*cos(a),dz=.071*h*sin(a);
  b.beam([x,y-.17,z],[x+dx,y+h*.84,z+dz],h*.062,wood,5,h*.022);
  spray(b,x+dx,y+.15*h,z+dz,.32*h,.914*h,.31*h,a,0x42684d,true);
  if(h<1.79)return;
  for(const f of [-1,1]){
    const tx=x+f*.23*h*sin(a),tz=z+f*.2*h*cos(a);
    b.beam([x,y+.16*h,z],[tx,y+.43*h,tz],.043,wood,4,.028);
    spray(b,tx,y+.19*h,tz,.198*h,(.421+.083*f)*h,.226*h,a+f,0x426541,true);
  }
}

// A battered mud upper storey sits on a wider stone footing. The projecting
// slate courses mark the Abha highlands, with a stone palette for Al Bahah.
function uplandHouse(b,h,w,abha) {
  const d=w*.88, paint=abha?0xa77c5a:0x897e71, cap=abha?0x584e45:0xb4a28b;
  const width=t=>w*(1-.137*t);
  const depth=t=>d*(1-.137*t);
  for(const side of [-1,1]){
    const corner=(u,v,t)=>[u*.5*width(t),h*t,v*.5*depth(t)];
    b.quad(corner(-1,side,0),corner(1,side,0),corner(1,side,1),corner(-1,side,1),paint);
    b.quad(corner(side,-1,0),corner(side,1,0),corner(side,1,1),corner(side,-1,1),paint);
  }
  const floors=Math.max(2,Math.round(h/1.26));
  for(let i=0;i<floors;i++){
    const t=(i+.59)/floors, y=h*t;
    for(const f of [-1,1]){
      const tone=i===1&&f===1?0xe9ae62:0x382c23;
      b.box(f*w*.21,y,depth(t)*.5,.24,.338,.08,tone);
      b.box(-width(t)*.5,y,d*.201*f,.1,.304,.21,0x473529);
      if(tone===0xe9ae62)b.glow(f*w*.21,y,depth(t)*.5+.131,.73,honey);
    }
    if(abha){
      for(const off of [.05,.21]){
        const at=t+off/floors;
        b.box(0,h*at,0,width(at)+.19,.066,depth(at)+.19,cap);
      }
    }else{
      b.box(0,y+.36,0,width(t)+.09,.082,depth(t)+.09,cap);
      for(const f of [-1,1]){
        b.box(width(t)*.5,y,d*.201*f,.087,.34,.22,i===1&&f===-1?0xf8c686:0x41352c);
        if(i===1&&f===-1)b.glow(width(t)*.5+.056,y,d*.201*f,.81,honey);
      }
    }
  }
  b.box(0,h,0,width(1)+.13,.118,depth(1)+.13,lime);
  b.box(0,h+.077,0,width(1)-.27,.068,depth(1)-.27,0x79614d);
  if(!abha){
    // White quartz teeth set into the dark stone parapets at Dhi Ayn.
    for(let j=-2;j<=2;j++){
      const x=width(1)*.185*j, z=depth(1)*.5+.033;
      b.tri([x-.16,h-.29,z],[x+.16,h-.29,z],[x,h-.069,z],0xf1ead8);
    }
  }
  b.box(0,.5,d*.5,.43,1,.08,wood);
  for(const sign of [-1,1])b.box((width(1)*.5-.13)*sign,h+.15,depth(1)*.5-.12,.27,.36,.25,lime);
}

function mountainQuarter(b,ground,p,launch){
  // Al Bahah sits just above a very steep drop. Search along the contour
  // for a usable footprint and leave the launch corridor open in Asir.
  for(let i=-2;i<=2;i++)for(let j=0;j<2;j++){
    const cx=p.x+(launch?-1:1)*(launch?15.5+j*5.72:3.5+j*5.12);
    const s=p.s+i*4.23+j*.67;
    const angle=(launch?-.24:.29)+sin(i*2.4)*.084;
    const w=2.57+.46*b.rand();
    let siteX,base,drop=Infinity;
    for(const shift of [0,.83,-.83,1.44,-1.44]){
      const x=cx+shift;
      if(launch&&Math.abs(p.x-x)<13.83)continue;
      const {low,high}=site(ground,x,s,w+.27,w*.88+.26,angle);
      if(low>1&&high-low<drop){siteX=x;base=high;drop=high-low;}
    }
    if(drop>3.55)continue;
    b.group(siteX,base+.041,-s,angle,()=>{
      if(!launch){
        // A pale broken rock shoulder reaches nearly up to the lowest
        // stone course. Its base is buried below the downhill corner.
        const skirt=drop+1.44;
        b.relief(0,0,18,6,0xd6c6ad,(u,v)=>{
          const a=u*PI*2,t=sin(5*a+.44*v+i)+.45*cos(9*a+v);
          const r=w*(.69+.23*(1-v)+.042*t)*(v===1?0:1);
          return [sin(a)*r-.29*(1-v),-skirt*(1-v)**1.5-.06+.085*t,
            cos(a)*r*.89+.25*(1-v),.67+.25*v+.11*t];
        });
      }
      b.box(0,-drop*.5,0,w+.16,drop+.54,w*.88+.15,launch?0x695b4f:0x998b75);
      b.box(0,.138,0,w+.26,.18,w*.88+.203,0x8e7a67);
      uplandHouse(b,2.88+.81*j+.93*b.rand(),w,launch);
    });
  }
}

function battlement(b,h,span,d,paint) {
  b.box(0,h*.5-.83,0,span,h+1.66,d,paint);
  for (const f of [-1,1]) {
    b.box(0,h-.21,d*.5*f,span+.24,.13,.34,lime);
    b.box(span*.5*f,h-.21,0,.34,.13,d,lime);
    for (let i=.5; i<span; i+=.91) b.box(i-span*.5,h+.16,d*.5*f,.45,.43,.38,paint);
    for (let i=.55; i<d; i+=.92) b.box(span*.5*f,h+.16,i-d*.5,.38,.43,.45,paint);
  }
  for (let i=1; i<span; i+=1.63) {
    b.box(i-span*.5,h-1.08,d*.5,.21,.45,.12,wood);
    b.glow(i-span*.5,h-1,d*.5+.12,.84,honey);
  }
}

function minaret(b,x,z,h,paint) {
  b.cyl(x,h*.28-.55,z,.34,.54,h*.56+1.1,paint,8);
  b.cyl(x,h*.715,z,.208,.278,h*.31,lime,8);
  for (const y of [h*.54,h*.84]) {
    b.cyl(x,y,z,.56,.42,.24,lime,8);
    b.glow(x,y+.15,z,1.58,honey);
  }
  b.cyl(x,h*.933,z,.012,.34,h*.14,paint,8);
  b.glow(x,h,z,.68,pearl);
}

// A row of windows on a secondary elevation costs two triangles per panel.
// Side faces are the dominant surfaces when a falcon approaches along a street.
function sideWindows(b,w,d,h,rows,coastal=false){
  const columns=w>2.2?3:2;
  const bar=.38*d/columns;
  for(const f of [-1,1]){
    const x=f*(w*.5+.012);
    for(let j=0;j<rows;j++){
      const y=(j+.55)*h/rows;
      const half=Math.min(.24,h*.214/rows);
      for(let i=0;i<columns;i++){
        const z=((i+.5)/columns-.5)*d;
        const tint=(i+3*j+rows+(f>0?2:0))%5===0?0xd69449:coastal?0x30404b:0x3b302b;
        b.quad([x,y-half,z-bar*.5],[x,y-half,z+bar*.5],[x,y+half,z+bar*.5],[x,y+half,z-bar*.5],tint);
      }
      if(coastal){
        const top=y+half+.033;
        b.quad([x,top,-d*.43],[x,top,d*.43],[x+f*.14,top-.037,d*.43],[x+f*.14,top-.037,-d*.43],0x7f6753);
      }
    }
  }
  const z=-d*.5-.015;
  b.quad([-.18,0,z],[.18,0,z],[.18,h*.51,z],[-.18,h*.51,z],wood);
  if(coastal){
    b.box(.19,h*.47,z-.1,w*.47,.08,.42,0x876f58,0,-.16);
    for(let j=1;j<rows;j++){
      const y=h*(j+.53)/rows;
      b.box(-w*.12,y,z-.042,w*.48,.37,.17,0x404f50);
      b.box(-w*.12,y+.22,z-.13,w*.55,.074,.33,0x8c7055);
    }
  }
}

// Offsets from the gate in chart units. Branches stop at the edge of the
// old town, the railway or cultivated ground. Keep the open approach side
// of each landmark clear of new compounds.
const lanesByVillage={
  jawf:[
    [[5.4,10.9],[1.9,15.1],[-2.1,19],[-12.7,19.4],[-16.4,22.5]],
    [[-2.1,19],[.1,25.3],[-2,31]],
    [[-12.7,19.4],[-10.6,25.6],[-5.5,26.1]],
    [[8.1,-9.4],[13.7,-10],[16.6,-9],[19.8,-9.6],[23.2,-8]],
    [[16.6,-9],[18,-14.7],[23.2,-14.1]],
    [[-17.2,-14.9],[-20.3,-9.4],[-21.4,-4.2]]
  ],
  north:[
    [[-17.9,-16.5],[-22,-12.3],[-22.8,-8.9]],
    [[4.9,-18.8],[11,-20.1],[15.1,-22.8],[20,-22.5]]
  ],
  tabuk:[
    [[9.7,-14],[2.6,-19.4],[-6.8,-19.1],[-18.2,-17.8],[-27,-17.2]],
    [[-18.2,-17.8],[-17.9,-9],[-19.1,4.3],[-18.3,9.8]],
    [[-27,-17.2],[-26.4,-10.8],[-27,1.1]],
    [[-17.9,-9],[-26,-9.4]],
    [[-6.8,-19.1],[-6.5,-27.6],[-9.4,-33.8]],
    [[20.7,7.3],[18.7,14.6],[20.7,22.2],[26.5,29]],
    [[18.7,14.6],[11.3,19.2],[6.2,19.3]],
    [[20.7,22.2],[14.3,25.4],[8.2,24.8]]
  ],
  qassim:[
    [[-12.3,-8.2],[-14.2,-3.3],[-13.7,.6]],
    [[-20.5,8],[-22.4,1.1],[-22.4,-5.8],[-18.4,-12.3]],
    [[-22.4,1.1],[-27.8,.1],[-35.2,1],[-42.2,5.8]],
    [[-22.4,-5.8],[-29.8,-7.4],[-34.8,-5.8]],
    [[-35.2,1],[-35.7,-8.3],[-37.9,-14.1]],
    [[-24.6,-16.3],[-22.3,-22.9],[-20.8,-29.9],[-16.2,-36.1]],
    [[-22.3,-22.9],[-30.1,-24.7],[-34.4,-24.2]],
    [[-16.3,-10.9],[-14,-17.3],[-7.1,-18.2],[.4,-17.7],[8.1,-15],[12.1,-4.4]],
    [[-14,-17.3],[-14.4,-25.1],[-11.7,-29.6]],
    [[-7.1,-18.2],[-6.4,-25.4],[-1.6,-29.6],[.6,-36.8]],
    [[8.1,-15],[8.6,-23.4],[11.7,-32]],
    [[8.6,-23.4],[2.2,-25.3],[-6.4,-25.4]],
    [[-13.9,4.9],[-14.4,12.1],[-14,18.4],[-11.2,24.5]],
    [[21.1,-12.4],[24.5,-3.2],[22.9,6.3],[24.8,14.9]],
    [[24.5,-3.2],[31.4,-4.2],[38.6,-2.4]],
    [[31.4,-4.2],[31,4.3],[33.6,10.7]]
  ],
  madinah:[
    [[23.3,1.7],[20.7,9.2],[21.3,16.8],[20.1,25.6],[17.7,34.1]],
    [[30.2,3.9],[28.1,12.3],[28.8,21.5],[26.4,29.3],[28.5,38.4]],
    [[32.7,4.4],[36,12.7],[38,22.7],[40.9,28.2]],
    [[20.7,9.2],[28.1,12.3],[36,12.7]],
    [[-11.4,10],[-6.8,16.1],[1.7,19.7],[10.9,19.9],[21.3,16.8],[28.8,21.5]],
    [[-12.6,20.5],[-4.8,23.2],[2.7,27.3],[13,27.7],[20.1,25.6]],
    [[1.7,19.7],[2.7,27.3],[.2,36.1],[-3.4,44.7]],
    [[10.9,19.9],[13,27.7],[9,36.8],[11.9,44.1]],
    [[-13.7,17.1],[-19.5,14.8],[-25.4,14.2],[-31.5,19.4]],
    [[-19.5,14.8],[-23.8,21.6],[-23.7,29.1],[-21,33.7]],
    [[-23.8,21.6],[-31.6,26.2],[-37.8,34]],
    [[17.8,2],[17,-6.2],[18.4,-15.6],[20,-22]],
    [[3.6,-14.2],[9.5,-10],[17,-6.2],[24.9,-5.3],[32.9,-7.5],[43.5,-6]],
    [[8.8,-25.8],[20,-22],[27,-20.4],[35.9,-21.7]],
    [[24.9,-5.3],[26.6,-14.6],[27,-20.4]],
    [[32.9,-7.5],[36.9,-15.7],[35.9,-21.7],[39.8,-32.1]]
  ],
  najran:[
    [[-17.5,3.9],[-16,-1],[-18,-10],[-13,-15],[-6,-16]],
    [[-22.5,5],[-20,9],[-14,14],[-3,15],[2,20]]
  ],
  baha:[
    [[-10.4,16.7],[-6,21],[1,21.4],[6,25],[11,25.2]],
    [[6.9,-20.8],[.2,-20.5],[-6,-24],[-14,-22],[-22,-15],[-26,-7],[-25,4]]
  ],
  asir:[
    [[-10,16.6],[-7,23],[1,25],[10,25.3],[16,24]],
    [[7,-28],[13,-32],[20,-31],[25,-26]]
  ],
  hail:[
    [[-4.2,31.3],[2,24],[9,19],[16,18],[22,13]],
    [[-11.9,-10.4],[-9,-18],[-.3,-23],[7,-20],[12.6,-12.5]]
  ]
};

// The sun strikes the rooftops first. Keep the many different roof
// planes visible from above, from packed clay to modern pale parapets.
const villagePaint={
  madinah:[[0xcda982,0xc5b499,0xebd8ba,0x968577,0xb6a190],[0x9b8671,0x938b80,0xceb799,0x817467]],
  qassim:[[0xa9693c,0xc38a54,0xb4855f,0xdaaa73,0xbe8e67],[0x9c714b,0xb38d68,0x845932,0xc7965f]],
  tabuk:[[0xbb8863,0x9e795d,0xb69a7c,0xa46e4b],[0x69493b,0x956348,0xa88868,0x857263]],
  jawf:[[0x956343,0x885e3a,0xaf8053,0xb6855c],[0x7b5834,0x886442,0x976e4b,0xaf855f]],
  north:[[0x977758,0xa3815f,0x9f7252],[0x775a41,0x8c704f]]
};

function villageCompound(b,p,plot,random,w,d,h,foot,type){
  const urban=p.id==='madinah',najdi=p.id==='qassim',stone=p.id==='north';
  const detail=randomSeed(Math.floor(6017*w+99571*d+9187*h));
  const palette=villagePaint[p.id]||[[plot.tint,0x847265,0x997d67],[0x8c7152,0x78624e]];
  const pick=a=>a[Math.floor(random()*a.length)];
  const paint=pick(palette[0]),roof=pick(palette[1]);
  const edge=urban?0xdecaac:najdi?0xcc9c67:0xaf8960;
  const sign=random()<.5?-1:1;
  // Upper storeys and parapets step around the unroofed family court.
  const room=(x,z,span,depth,top,finish=paint,lid=roof)=>{
    b.box(x,(top-foot)*.5,z,span,top+foot,depth,finish);
    b.box(x,top,z,span+.052,.071,depth+.054,random()<.67?finish:edge);
    const left=x-span*.5+.081,right=x+span*.5-.081;
    const front=z+depth*.5-.078,back=z-depth*.5+.078;
    b.quad([left,top+.043,front],[right,top+.043,front],
      [right,top+.043,back],[left,top+.043,back],lid);
  };
  const pane=(x,y,z,r,t,paint)=>{
    b.quad([x-r,y-t,z],[x+r,y-t,z],[x+r,y+t,z],[x-r,y+t,z],paint);
  };
  const glass=()=>random()<.17?0xe0a157:urban?0x3e4649:0x423027;
  const windows=(x,z,span,top,back=false)=>{
    const rows=Math.max(1,Math.floor(top/(urban?.96:1.24)));
    const cols=Math.max(2,Math.floor(span/(urban?.71:.98)));
    for(let j=0;j<rows;j++){
      const y=top*(j+.61)/rows;
      for(let k=0;k<cols;k++){
        const pos=x+span*((k+.5)/cols-.5);
        if(!back&&!j&&Math.abs(pos-door)<.38)continue;
        pane(pos,y,z,urban?.13:.096,Math.min(.17,top*.16),glass());
      }
    }
  };
  // Render the return walls as well as the alley-facing elevation. Their
  // silhouettes are often seen first from a low oblique approach.
  function ends(span,depth,top,shift=0,along=0){
    const levels=Math.max(1,Math.floor(top/1.17));
    for(const sign of [-1,1]){
      const x=shift+sign*(span*.5+.014);
      for(let j=0;j<levels;j++){
        const y=top*(j+.57)/levels,sp=Math.min(.161,top*.19);
        for(const f of [-1,1]){
          const z=along+depth*.217*f;
          b.quad([x,y-sp,z-.127],[x,y-sp,z+.127],[x,y+sp,z+.127],[x,y+sp,z-.127],
            detail()>.82?0xf7b566:0x49392e);
        }
      }
    }
  }
  let door=sign*w*.197,front=d*.5,entryHeight=Math.min(.89,h*.74),height=h;
  if(type==='yard'||type==='ruins'){
    // Dark sand under an open court, a main room and a projecting
    // service wing. Northern caravan yards retain only partial walls.
    const ruins=type==='ruins',kerb=ruins?.32:.84;
    b.box(0,-foot*.5,0,w,foot+.11,d,roof);
    room(0,-d*.294,w,d*.412,h);
    room(sign*w*.344,d*.136,w*.311,d*.464,h*(ruins?.53:.68),pick(palette[0]));
    b.box(-sign*w*.47,(kerb-foot)*.5,.093*d,.136,kerb+foot,d*.811,paint);
    if(!ruins){
      b.box(0,(kerb-foot)*.5,d*.47,w,kerb+foot,.158,paint);
      b.box(sign*w*.46,(kerb-foot)*.5,d*.42,.184,kerb+foot,d*.181,paint);
      b.box(door,.44,d*.47,.86,1.09,.246,edge);
      front=d*.47+.141;
      entryHeight=.836;
      if(najdi)for(let i=-2;i<=2;i++){
        const x=i*w*.186,y=h+.024,z=-d*.088;
        b.tri([x-.151,y,z],[x+.151,y,z],[x,y+.194,z],edge);
      }
    }else{
      b.box(-w*.318,.114,d*.435,w*.38,.384,.22,paint);
      b.box(-w*.14,.18,d*.14,.18,.43,d*.62,paint);
    }
    if(!ruins){
      ends(w,d*.412,h,0,-d*.294);
      // A shaded split canopy over the working side of a courtyard.
      const x=-sign*w*.188;
      b.box(x,h*.43,.032*d,w*.463,.059,.278*d,detail()>.39?0x604435:0x996634,0,.108);
      for(const f of [-1,1])b.beam([x+w*.198*f,0,.151*d],[x+w*.198*f,h*.43,.151*d],.032,wood,4);
    }
    windows(0,-d*.5-.019,w,h,true);
    windows(-sign*w*.154,-d*.088+.023,w*.623,h);
  }else if(type==='shed'){
    // Deep parallel sheds face the railway service track.
    const eave=h*.76;
    b.box(0,(eave-foot)*.5,0,w,eave+foot,d,paint);
    for(const f of [-1,1]){
      const z=f*d*.503,x=f*w*.526;
      b.tri([-w*.5,eave,z],[w*.5,eave,z],[0,h,z],paint);
      b.quad([0,h,-d*.527],[0,h,d*.527],[x,eave,d*.527],[x,eave,-d*.527],roof);
      pane(f*w*.229,eave*.436,d*.5+.023,w*.187,eave*.46,0x46382f);
    }
    sideWindows(b,w,d,eave,1);
    for(let j=-1;j<=1;j++)for(const f of [-1,1]){
      const z=d*.34*j;
      b.beam([0,h+.024,z],[f*w*.531,eave+.022,z],.051,0x76523c,4);
    }
  }else if(type==='hotel'){
    // Sand-coloured hotel plinth with bands of recessed glazing higher up.
    const podium=h*.29,towerW=w*(.69+.27*random()),towerD=d*.78;
    const offset=sign*(w-towerW)*.38;
    room(0,0,w,d,podium,0xc9ad88);
    room(offset,-d*.057,towerW,towerD,h,paint);
    const rows=Math.max(2,Math.floor((h-podium)/.81));
    const z=towerD*.5-d*.057;
    for(let j=0;j<rows;j++){
      const y=podium+(j+.56)*(h-podium)/rows;
      for(const f of [-1,1]){
        pane(offset,y,-d*.057+f*(towerD*.5+.018),towerW*.424,.188,j%3?0x45545a:0x716455);
        const x=offset+f*(towerW*.5+.011);
        b.quad([x,y-.188,z-.17],[x,y-.188,z-towerD+.17],
          [x,y+.188,z-towerD+.17],[x,y+.188,z-.17],0x4d5053);
      }
    }
    for(let i=-2;i<=2;i++){
      b.box(offset+i*towerW*.19,(h+podium)*.5,z+.03,.061,h-podium,.093,edge);
      pane(i*w*.184,.554,d*.5+.017,.19,.41,0x584637);
    }
    b.box(offset,h+.21,-d*.11,towerW*.52,.34,towerD*.43,0xb8a58a);
    b.box(door,1.02,d*.5+.21,1.43,.113,.522,edge);
    entryHeight=.98;
  }else{
    // Long market wings, traditional L-shaped houses and slender
    // apartment blocks all vary in height and sit on the downhill footing.
    if(type==='wing'){
      const width=w*(.303+random()*.185),main=w-width;
      height=h*(.41+random()*.34);
      room(-sign*width*.5,-.108*d,main,d*.784,h);
      room(sign*main*.5,0,width,d,height,pick(palette[0]),pick(palette[1]));
      door=sign*main*.5;
      entryHeight=Math.min(entryHeight,height*.75);
      windows(-sign*width*.5,d*.284+.017,main,h);
      windows(-sign*width*.5,-d*.5-.022,main,h,true);
      ends(main,d*.784,h,-sign*width*.5,-d*.108);
      ends(width,d,height,sign*main*.5);
      if(!urban&&detail()<.58){
        const x=-sign*width*.44;
        b.box(x,h*.47,d*.349,main*.84,.062,d*.136,0x6a4735,0,.16);
      }
    }else{
      room(0,0,w,d,h);
      windows(0,d*.5+.019,w,h);
      windows(0,-d*.5-.021,w,h,true);
      if(urban||random()<.47)sideWindows(b,w,d,h,Math.max(1,Math.floor(h/1.25)));
      if(type==='shop'){
        const awning=pick([0x8d462c,0x794631,0xbb965e,0x475f53]);
        b.box(0,h*.72,d*.5+.161,w*.97,.071,.394,awning,0,.22);
        for(let j=-1;j<=1;j++){
          const x=j*w*.298;
          pane(x,h*.318,d*.5+.043,w*.124,h*.321,0x584237);
          if(najdi){
            const z=d*.5+.162;
            b.box(x,.132,z,w*.237,.294,.27,0x98703e);
            b.quad([x-w*.103,.289,z+.113],[x+w*.103,.289,z+.113],
              [x+w*.103,.289,z-.113],[x-w*.103,.289,z-.113],detail()<.45?0x653319:0xa85a23);
          }
        }
        if(najdi&&detail()<.61){
          for(const f of [-1,1])b.beam([f*w*.436,-.15,d*.5+.279],[f*w*.436,h*.73,d*.5+.279],.032,wood,4);
        }
      }else if(plot.rooftop&&random()<.66){
        b.box(w*.19,h+.164,-d*.17,w*.351,.247,.541,paint);
      }
    }
    if(urban&&random()<.54){
      const x=type==='wing'?-.23*w*sign:-w*.21;
      b.cyl(x,h+.206,-d*.16,.183,.183,.331,0x9d9486,7);
    }
  }
  if(!stone&&type!=='shed'){
    pane(door,entryHeight*.5,front+.052,.186,entryHeight*.5,0x402f23);
    if(random()<.71)b.glow(door,.76*entryHeight,front+.124,plot.size*.71,plot.light);
  }
  if(plot.lamp&&!stone)b.glow(-sign*w*.34,height*.79,-d*.524,plot.lamp*.67,amber);
  return door;
}

// Short walled garden between farms. The alley retains its trees inside
// the plot so that the longer rows of the main orchard stay unobstructed.
function villageGarden(b,ground,x,s,w,d,yaw,random,olives){
  const ca=cos(yaw),sa=sin(yaw);
  const at=(u,v)=>{
    const tx=x+ca*u-sa*v,ts=s+sa*u+ca*v;
    return [tx,ground(tx,ts),-ts];
  };
  b.patch(x,-s,6,7,olives?0x69583b:0x64613d,(u,v)=>{
    const [tx,y,z]=at(w*(u-.5),d*(v-.5));
    return [tx,y+.052,z,.65+.14*sin(u*31+v)];
  });
  for(const f of [-1,1]){
    let prev;
    for(let i=0;i<=5;i++){
      const a=at(f*w*.48,d*(i/5-.5));
      if(prev)b.quad(prev,a,[a[0],a[1]+.274,a[2]],[prev[0],prev[1]+.274,prev[2]],0x997554);
      prev=a;
    }
    const [tx,y,z]=at(f*w*.21,f*d*.18);
    const h=1.71+.91*random(),phase=random()*2*PI;
    const top=[tx+.15*cos(phase),y+h*.84,z+.12*sin(phase)];
    b.beam([tx,y-.12,z],top,.113,wood,4,.057);
    if(olives){
      for(const k of [-1,1]){
        const ox=top[0]+k*.39*cos(phase),oz=top[2]+k*.39*sin(phase);
        spray(b,ox,top[1]-.39,oz,.744,1.07,.62,phase+k,0x667249);
      }
    }else for(let j=0;j<11;j++){
      const a=phase+j*2.4,r=h*(.433-.013*j),u=cos(a),v=sin(a);
      const tip=[top[0]+r*u,top[1]+h*(.015*j-.121),top[2]+r*v];
      const mid=k=>[top[0]+r*(u*.57-v*k),top[1]+h*(.063+j*.006),top[2]+r*(v*.57+u*k)];
      b.quad(top,mid(-.16),tip,mid(0),0x506b39);
      b.quad(top,mid(0),tip,mid(.16),0x304e33);
    }
  }
}

// Connect the threshold and the shoulder of the lane, including the
// retaining sides of a cut platform on the uphill side of a street.
function doorstep(b,ground,x,s,yaw,w,d,reach,base,door,tint){
  const ca=cos(yaw),sa=sin(yaw),step=d*.5-.047;
  let prev;
  for(const v of [0,.56,1]){
    const z=reach*(1-v)+step*v,half=w*(.387-.21*v);
    const row=[-1,1].map(f=>{
      const u=door*(.54+.46*v)+f*half,tx=x+ca*u+sa*z,ts=s+sa*u-ca*z;
      const y=ground(tx,ts);
      return [tx,Math.max(y+.037,y+(base+.023-y)*v),-ts,y];
    });
    if(prev){
      b.quad(prev[0],prev[1],row[1],row[0],tint);
      for(const j of [0,1]){
        const a=prev[j],c=row[j];
        if(Math.max(a[1]-a[3],c[1]-c[3])>.093)
          b.quad(a,c,[c[0],c[3]-.085,c[2]],[a[0],a[3]-.085,a[2]],0x76583f);
      }
    }
    prev=row;
  }
}

function outlyingTent(b,w,d,h,foot){
  for(const f of [-1,1]){
    const end=f*w*.493;
    b.quad([0,h,-d*.5],[0,h,d*.5],[end,h*.59,d*.5],[end,h*.59,-d*.5],0x3e2922);
    b.quad([end,h*.59,d*.5],[end,-foot,d*.5],[end,-foot,-d*.5],[end,h*.59,-d*.5],0x674232);
    for(const z of [-d*.26,d*.21])b.beam([0,h+.019,z],[end,h*.59+.026,z],.032,0xe0c293,4);
    b.beam([0,-foot,d*.46*f],[0,h,d*.46*f],.059,wood,4);
  }
  b.glow(0,.45,.48*d,.91,honey);
}

function villageLanes(b,ground,p,reserve,plots){
  const id=p.id,mountain=['asir','baha','najran'].includes(id);
  const urban=id==='madinah',market=id==='qassim',north=id==='north';
  const random=randomSeed(20179+p.s*37+p.x);
  const built=[],roads=[],lanes=[];
  for(const path of lanesByVillage[id]){
    const lane=[],half=urban?.293+.274*random():mountain?.176:.19+.144*random();
    const paint=urban?0x514c4b:mountain?0x79634b:north?0x8b7755:0x836744;
    const points=[path[0]];
    for(let i=1;i<path.length-1;i++){
      for(const t of [-1,1])points.push(path[i].map((u,k)=>.84*u+.16*path[i+t][k]));
    }
    points.push(path.at(-1));
    const stride=mountain?.451:.731;
    let previous;
    for(let i=1;i<points.length;i++){
      const [x,s]=points[i-1],dx=points[i][0]-x,ds=points[i][1]-s;
      const length=hypot(dx,ds),steps=Math.ceil(length/stride);
      for(let j=i===1?0:1;j<=steps;j++){
        const tx=p.x+x+dx*j/steps,ts=p.s+s+ds*j/steps;
        const y=ground(tx,ts);
        const side=k=>{
          const u=tx-ds*half*k/length,v=ts+dx*half*k/length;
          return [u,ground(u,v)+.047,-v];
        };
        const l=side(1),r=side(-1),row={x:tx,s:ts,y,l,r,half};
        if(Math.min(l[1],r[1])<.18||Math.abs(l[1]-r[1])>half*1.03||
          runway(tx,ts)||(previous&&Math.abs(previous.y-y)>.69*stride)){
          previous=null;
          continue;
        }
        if(previous){
          b.quad(previous.l,previous.r,r,l,paint);
          for(const edge of ['l','r']){
            const a=previous[edge],v=row[edge];
            if(Math.abs(a[1]-v[1])>.084||Math.abs(l[1]-r[1])>.11)
              b.quad(a,v,[v[0],v[1]-.31,v[2]],[a[0],a[1]-.31,a[2]],0x614b38);
          }
        }
        previous=row;
        lane.push(row);
      }
    }
    lanes.push(lane);
    roads.push(...lane);
  }

  function protectedSite(x,s,r){
    const dx=x-p.x,ds=s-p.s;
    const overlaps=(west,east,south,north)=>
      dx+r>west&&dx-r<east&&ds+r>south&&ds-r<north;
    if(runway(x,s)||hypot(dx,ds)<7.13+r||onRoad(reserve,x,s,r*.79))return true;
    if(id==='tabuk')return overlaps(-15.1,-4.7,-16.4,16.4)||
      overlaps(7.71,16.61,-8.64,.11)||overlaps(.47,14.37,6.35,15.42);
    if(id==='jawf')return overlaps(-17,-1,-2.51,14.21)||overlaps(4.2,19.3,-2.3,10.6);
    if(market)return overlaps(-11,-3.4,4.3,12.1)||overlaps(2.3,18.1,-1.84,15.23)||
      overlaps(-10.1,5.4,-13.34,-7.65);
    if(urban)return overlaps(1.78,15.59,2.23,14.91)||overlaps(-18.59,-2,-17.81,-.17);
    if(north)return overlaps(-17.9,.62,-.33,15.1)||overlaps(3.2,16,-7,12.7);
    return false;
  }
  // A rectangle around each plot admits much narrower alleys than a
  // circle around a whole street. Reject footprints crossing a turn.
  function occupied(x,s,ca,sa,hw,hd){
    for(const v of roads){
      const dx=v.x-x,ds=v.s-s;
      if(Math.abs(dx*ca+ds*sa)<hw+v.half&&Math.abs(ds*ca-dx*sa)<hd+v.half)return true;
    }
    for(const v of built){
      const dx=v.x-x,ds=v.s-s;
      if(Math.abs(dx)>6.9||Math.abs(ds)>6.9)continue;
      const c=Math.abs(ca*v.ca+sa*v.sa),t=Math.abs(ca*v.sa-sa*v.ca);
      if(Math.abs(dx*ca+ds*sa)<hw+c*v.hw+t*v.hd&&
        Math.abs(ds*ca-dx*sa)<hd+c*v.hd+t*v.hw&&
        Math.abs(dx*v.ca+ds*v.sa)<v.hw+c*hw+t*hd&&
        Math.abs(ds*v.ca-dx*v.sa)<v.hd+c*hd+t*hw)return true;
    }
    return false;
  }

  let cursor=0;
  for(const [k,lane] of lanes.entries()){
    for(let i=1;i<lane.length-1;i++){
      const a=lane[i-1],c=lane[i+1],r=lane[i];
      if(hypot(c.x-a.x,c.s-a.s)>1.75)continue;
      const angle=Math.atan2(c.s-a.s,c.x-a.x);
      for(const side of [-1,1]){
        // A sheltered railway yard, dense northern hotel blocks and
        // farming lanes leave different intervals of unbuilt ground.
        if(north&&(side===1||random()<.52))continue;
        if(!urban&&!market&&sin(i*.23+k*3+side+p.s)<-.557)continue;
        if(market&&k>=12&&side===1&&random()<.38)continue;
        const plot=plots[cursor%plots.length];
        const yaw=angle+(side<0?PI:0)+(random()-.5)*(urban?.082:.213);
        const ca=cos(yaw),sa=sin(yaw),roll=random();
        let type,w,d,h;
        if(north){
          type=k===0?'tent':roll<.61?'ruins':'yard';
          w=3.29+1.13*random();d=2.5+1.418*random();h=k===0?1.76:.697+.72*random();
        }else if(urban){
          const central=k<8;
          type=roll<(central?.44:.16)?'hotel':roll<.59?'wing':roll<.81?'block':'shop';
          w=type==='hotel'?2.74+1.47*random():1.442+1.72*random();
          d=1.94+1.21*random();
          h=type==='hotel'?4.41+3.18*random():type==='shop'?1.56+random()*.61:
            (central?2.08:1.43)+random()*2.23;
        }else if(market){
          type=k>=12&&roll<.286?'garden':roll<.288?'yard':roll<.62?'shop':roll<.83?'block':'wing';
          w=(type==='yard'?2.59:1.69)+random()*1.51;
          d=(type==='yard'?2.66:1.58)+random()*1.12;
          h=(type==='shop'?1.24:1.71)+random()*(type==='shop'?.63:1.61);
        }else if(id==='tabuk'){
          type=k<4&&roll<.72?'shed':roll<.386?'yard':roll<.551?'garden':roll<.81?'block':'wing';
          w=(type==='shed'?2.86:2.13)+1.64*random();
          d=1.72+1.53*random(); h=1.29+1.46*random();
        }else if(id==='jawf'){
          type=roll<.142?'garden':roll<.503?'yard':roll<.81?'wing':'block';
          w=1.74+random()*1.97;d=2.08+random()*1.12;h=1.29+random()*1.77;
        }else{
          type=roll<.48?'wing':roll<.77?'block':'yard';
          w=1.34+random()*1.19;d=1.27+random()*.96;
          h=mountain?1.44+plot.h*.91:1.02+plot.h*.84;
        }
        const reach=d*.5+r.half+.23+random()*(urban?.52:1.16);
        const x=r.x-sa*reach,s=r.s+ca*reach;
        if(protectedSite(x,s,Math.max(w,d)*.561)||
          occupied(x,s,ca,sa,w*.5+.087,d*.5+.086))continue;
        const {low,high}=site(ground,x,s,w+.221,d+.186,yaw);
        if(low<.38||high-low>(mountain?1.59:urban?1.41:1.27))continue;
        if(hypot(x-p.x,s-p.s)<20&&p.y-high-h<15.81)continue;
        const base=high-.027,foot=base-low+.531;
        built.push({x,s,ca,sa,hw:w*.5+.087,hd:d*.5+.086});
        cursor++;
        if(type==='garden'){
          villageGarden(b,ground,x,s,w,d,yaw,random,id==='jawf');
          continue;
        }
        let door=0;
        b.group(x,base,-s,yaw,()=>{
          if(type==='tent')outlyingTent(b,w,d,h,foot);
          else door=villageCompound(b,p,plot,random,w,d,h,foot,type);
        });
        if(type!=='ruins')doorstep(b,ground,x,s,yaw,w,d,reach,base,door,urban?0xa69881:0x9c7958);
      }
    }
  }
  // Leave the front of the station and mosque open. Place small street
  // trees only in the measured gaps between the larger compounds.
  if(urban||market||id==='jawf'||id==='tabuk'){
    const garden=randomSeed(80923+p.x+13*p.s);
    for(let i=3;i<roads.length-2;i+=7){
      const a=roads[i-1],c=roads[i+1],r=roads[i];
      const angle=Math.atan2(c.s-a.s,c.x-a.x);
      const ca=cos(angle),sa=sin(angle),side=garden()<.5?-1:1;
      const x=r.x-side*sa*(r.half+.84),s=r.s+side*ca*(r.half+.84);
      if(protectedSite(x,s,.63)||occupied(x,s,ca,sa,.5,.5))continue;
      const {low,high}=site(ground,x,s,.93,.93);
      if(low<.56||high-low>.44)continue;
      const y=ground(x,s),h=.921+garden()*1.1;
      if(id==='jawf'){
        b.beam([x,y-.107,-s],[x,y+h*.84,-s],.081,wood,5,.046);
        spray(b,x,y+h*.61,-s,.71,h*.68,.62,angle,0x778050);
      }else{
        const top=[x,y+h*1.19,-s];
        b.beam([x,y-.167,-s],top,.081,wood,5,.064);
        for(let j=0;j<9;j++){
          const t=angle+j*2.4,dx=cos(t)*h,dz=sin(t)*h;
          const tip=[x+.424*dx,y+h*(1.076+j*.023),-s+.424*dz];
          const frond=k=>[x+.21*dx+.069*k*dz,y+h*1.272,-s+.21*dz-.069*k*dx];
          b.tri(top,frond(-1),tip,0x425e32);
          b.tri(top,tip,frond(1),0x6b813b);
        }
      }
      built.push({x,s,ca,sa,hw:.622,hd:.622});
    }
  }
}

function cityBlocks(b,ground,p,reserve,blocks) {
  if (p.id==='sea' || p.id==='alula') return;
  const neighborhood=lanesByVillage[p.id] ? [] : null;
  const coast=p.id==='jazan'||p.id==='asir'||p.id==='baha';
  const port=p.id==='jeddah'||p.id==='eastern'||p.id==='jazan';
  const dense = ['jeddah','najd','eastern','madinah'].includes(p.id);
  const rural = ['north','jawf','baha','tabuk','asir','hail','najran'].includes(p.id);
  const street = dense?7:coast?7:rural?4:5;
  const turn = .31*sin(p.s*.047), ca = cos(turn), sa = sin(turn);
  const paints = rural ? [stone,clay,0x976755,0xc19974] : [0x766567,0x998274,0xb89b7a,0x78625b];
  for (let i=-street; i<=street; i++) {
    for (let j=-street; j<=street; j++) {
      const radial = hypot(i,j);
      if (radial < (p.id==='ahsa'?4.97:3.61) || radial > street+.84 || b.rand() < (rural ? .44 : .27)) continue;
      const step=coast?4.6:6.1;
      const u=i*step+b.rand()*1.82-.91, v=j*step+b.rand()*1.37-.69;
      if(coast&&hypot(i,j)<4.42)continue;
      const x = p.x + ca*u-sa*v, s = p.s + sa*u+ca*v;
      const y = ground(x,s);
      if(y<(port?.045:.42)||runway(x,s))continue;
      // Leave the closer quays, farms and hillside compounds to their
      // district-specific plots. The general city grid fills the background.
      if(p.id==='jazan'&&x-p.x>6&&x-p.x<19.3&&s-p.s>1&&s-p.s<19.5)continue;
      if((p.id==='asir'||p.id==='baha')&&x-p.x>11&&x-p.x<31&&Math.abs(s-p.s)<20)continue;
      if(port&&Math.abs(s-p.s)<31){
        const shoreline=coastAt(ground,p,s);
        if(shoreline!==undefined&&Math.abs(x-shoreline)<(p.id==='jeddah'?13:8))continue;
      }
      const h=(coast?.415:.66)+b.rand()**1.65*(dense?3.24:coast?.88:1.41);
      const w=(coast?.87:1.32)+b.rand()*(coast?.78:2.19),d=w*(.64+b.rand()*.41);
      const yaw=turn+.14*sin(i*j);
      if(onRoad(reserve,x,s,w*.46))continue;
      const {low,high}=site(ground,x,s,w+.19,d+.19,yaw);
      if(low<.032||high-low>(coast?.85:1.56))continue;
      // Consume the same per-plot variations for every city, even when
      // a housing cluster replaces the outer grid. Later harbours and
      // the receiving oasis keep their exact procedural seeds.
      const tint=paints[Math.floor(b.rand()*paints.length)];
      const rooftop=b.rand()>.33,tank=coast&&b.rand()>.48;
      const size=(coast?.246:.46)+b.rand()*.31,light=b.rand()<.18?pearl:honey;
      const lamp=b.rand()<.45?.48+b.rand()*.32:0;
      if(neighborhood){
        neighborhood.push({tint,w,d,h,size,light,lamp,rooftop,tank});
      }else{
        blocks.push({x,s,y,w,d,h,yaw,i,j});
        // A retaining wall reaches the lowest corner. Parapets, water tanks,
        // courtyards and shaded windows stay level on the hillside.
        const base=Math.max(.026,high-.046),foundation=base-low+.41;
        b.group(x,base,-s,yaw,()=>{
          b.box(0,-foundation*.5,0,w+.136,foundation+.042,d+.136,0x4c3b36);
          b.box(0,h*.5,0,w,h,d,tint);
          b.box(0,h,0,w+.071,coast?.049:.078,d+.071,coast?0x937767:0xc1a68f);
          b.box(0,h+.045,0,w-.16,.047,d-.16,0x554941);
          if (rooftop) b.box(w*.17,h+(coast?.137:.22),-d*.19,w*.43,coast?.25:.39,d*.39,0x7e695a);
          if (tank) b.cyl(-w*.27,h+.152,-d*.21,.092,.092,.23,0x88786c,8);
          sideWindows(b,w,d,h,Math.max(1,Math.round(h/1.13)));
          if(coast||dense){
            for(let k=-1;k<=1;k++){
              const px=k*w*.265;
              b.box(px,h*.63,d*.5+.022,w*.127,Math.min(.206,h*.215),.042,k===0?0xffca72:0x352e25);
            }
            if(dense)b.box(0,h*.81,d*.5+.092,w*.81,.064,.27,0x634f47);
          }
          b.glow(0,h*.64,d*.5+.067,size,light);
          if(lamp)b.glow(-w*.22,h+.127,d*.34,lamp,amber);
          if(dense&&h>1.65)b.glow(-w*.54,h*.72,d*.36,.73,pearl);
        });
        if(coast){
          // A broken skirt of exposed rock and young trees softens the plinth.
          for(const side of [-1,1]){
            const tx=x+side*(w*.5+.24),ts=s+.41*cos(i*7+j*.3),ty=ground(tx,ts);
            if(ty<.024)continue;
            b.stone(tx,ty-.083,-ts,.38,.27,.35,0x4a4038,0,side);
            if(sin(i+j*1.72+side)>-.21){
              if(p.id==='jazan')datePalm(b,tx,ty,-ts,1.39+.43*cos(i));
              else juniper(b,tx,ty,-ts,.83+.37*cos(i));
            }
          }
        }
      }
      if(b.rand()>.43) {
        const lx=x+(w*.71+.17)*ca,ls=s+(w*.71+.17)*sa;
        if(ground(lx,ls)>.02){
          const size=.46+b.rand()*.57,tint=b.rand()<.075?blue:amber;
          if(!neighborhood)b.glow(lx,ground(lx,ls)+.23,-ls,size,tint);
        }
      }
    }
  }
  if(neighborhood?.length)villageLanes(b,ground,p,reserve,neighborhood);
}

// Points of light follow both banks of the switchbacks. A crossing or ravine
// breaks a settlement into separate clusters, just as it does on the chart.
function hillsideLights(b,ground) {
  for(let cluster=0;cluster<48;cluster++){
    const coreX=-96+b.rand()*178, coreS=-479+b.rand()*153;
    const turn=b.rand()*PI,spread=4.8+b.rand()*11;
    for(let i=0;i<35;i++) {
      const u=(b.rand()-.5)*spread,v=(b.rand()-.5)*5.85;
      const x=coreX+cos(turn)*u+sin(turn)*v;
      const s=coreS+cos(turn)*v-sin(turn)*u;
      const y=ground(x,s);
      if(y<.46||runway(x,s)||Math.abs(y-ground(x+.63,s-.4))>.48)continue;
      const tone=b.rand();
      b.glow(x,y+.16,-s,.239+b.rand()**3*.763,tone<.52?amber:tone<.88?honey:pearl);
      if(i%11===0&&y>1.32){
        for(let j=-1;j<=1;j++){
          const u=x+.68*cos(turn)*j,v=s+.68*sin(turn)*j;
          const foot=ground(u,v);
          if(Math.abs(foot-y)>.38)continue;
          const h=.19+.127*cos(2*j+turn);
          b.box(u,foot-.281+h*.5,-v,.56,.64+h,.38,0x56443b,turn);
          b.box(u,foot+h+.035,-v,.585,.051,.407,0x806452,turn);
        }
      }
    }
  }
}

function grove(b,ground,p) {
  // Outer palms frame the landing corridor.
  for (const sign of [-1,1]) {
    for (let i=-3; i<=3; i++) {
      for (let j=0; j<5; j++) {
        const u = sign*(19.3+j*3.32) + b.rand()*1.44;
        const v = i*4.68 + 1.62*b.rand();
        const x = p.x+u, s = p.s+v, y = ground(x,s);
        if (y < .3 || runway(x,s)) continue;
        datePalm(b,x,y,-s,3.78+2.38*b.rand());
        if ((i + j)%3 === 0) b.glow(x,y+.39,-s,1.48,honey);
      }
      const x = p.x+i*4.53+1.6*sign, s = p.s+sign*(18+b.rand()*2);
      if (!runway(x,s)&&ground(x,s)>.021) datePalm(b,x,ground(x,s),-s,3.87+1.61*b.rand());
    }
  }
  // Same three crossings, winding canal and pair of gate towers as the
  // ground set. Align the approach from Khobar with the axis of the track.
  const east=places.eastern;
  const yaw=Math.atan2(east.x-p.x,p.s-east.s);
  const k=.39, origin=22;
  const worldZ=z=>(z-origin)*k;
  b.group(p.x,ground(p.x,p.s),-p.s,yaw,()=>{
    const bank=(z,side)=>[k*(canalX(-z)+side*1.76),.041,worldZ(z)];
    for(let z=-34;z<48;z+=2) {
      b.quad(bank(z,-1),bank(z,1),bank(z+2,1),bank(z+2,-1),0x3cabb1);
      for(const side of [-1,1])b.beam(bank(z,side),bank(z+2,side),.063,0xbfa775,4);
      if((z+2)%8===0){
        const x=k*(canalX(-z)-3.2), v=worldZ(z);
        datePalm(b,x,0,v,2.84+b.rand()*1.27);
        b.glow(x,.42,v,.96,honey);
      }
    }
    b.box(0,.019,worldZ(6),1.94,.035,31.8,0xc69c67);
    for(const z of [27,-1.5,-31]) {
      const x=canalX(-z)*k;
      b.box(x,.115,worldZ(z),2.14,.104,.82,wood);
      for(const side of [-1,1]){
        b.box(x,.28,worldZ(z)+side*.39,2.13,.04,.047,0xb38760);
        b.glow(x+side*.89,.36,worldZ(z),.85,amber);
      }
    }
    for(const [x,z,h] of [[4.4,16,8.6],[6.4,6.6,8.1],[3.9,-4.8,7.6],[-3.65,14,7.6],[-4.45,-11,8.25],[4.6,28,9.3]]) {
      datePalm(b,x*k,0,worldZ(z),k*h);
    }
    for(const side of [-1,1]) {
      const x=side*5.8*k, z=worldZ(-28), h=k*(side<0?10.9:8.6);
      b.cyl(x,h*.5,z,1,1.23,h,sand,12);
      b.cyl(x,h-.18,z,1.1,1.04,.19,lime,12);
      for(let j=0;j<9;j++){
        const a=j*PI*2/9;
        b.box(x+.93*sin(a),h+.1,z+.93*cos(a),.36,.27,.22,clay,a);
      }
      b.glow(x,h+.1,z,1.36,honey);
      b.box(side*13.3*k,.97,z-.21,4.34,1.97,.64,0xc37b50);
    }
    b.box(0,2.31,worldZ(-28),3.32,.61,.67,sand);
    b.cyl(-.84,.58,worldZ(-5),.48,.48,.12,wood,12,0,PI*.5);
    b.glow(-.84,1.32,worldZ(-5),1.63,honey);
    for(const [x,z] of [[9,11],[7,-12],[-15,-4],[-16,24]]) {
      const y=1.22+b.rand()*.58;
      b.box(x*k,y*.5,worldZ(z),1.97,y,3.58,clay);
      b.box(x*k,y,worldZ(z),2.06,.11,3.67,sand);
      b.glow(x*k,1.23,worldZ(z)+1.86,1.27,honey);
    }
  });
}

function terraces(b,ground,p) {
  // Slice the *rendered* hillside triangles into level beds. Every
  // exposed edge descends to the sampled slope. Omit the steepest faces,
  // the pass and the drainage slot between the two farming shelves.
  const baha=p.id==='baha',pitch=baha?.712:.568;
  const plots=[],border=new Map();
  const along=(a,c,h)=>{
    const t=(h-a[1])/(c[1]-a[1]);
    return [a[0]+t*(c[0]-a[0]),h,a[2]+t*(c[2]-a[2])];
  };
  function clip(points,h,d){
    const shape=[];
    for(let j=0;j<points.length;j++){
      const a=points[j],c=points[(j+1)%points.length];
      const inside=d*(a[1]-h)>=0;
      if(inside)shape.push(a);
      if(inside!==(d*(c[1]-h)>=0))shape.push(along(a,c,h));
    }
    return shape;
  }
  const point=(x,s)=>[x,ground(x,s),-s];
  const beginX=Math.ceil((p.x+12.48)/1.25)*1.25;
  const beginS=Math.ceil((p.s-14)/1.25)*1.25;
  const endS=p.s+(baha?16:17);
  for(let s=beginS;s<endS;){
    const step=s< -247.5?1.25:2.5;
    for(let x=beginX;x<p.x+29;x+=1.25){
      const dx=x-p.x,ds=s-p.s;
      if(baha&&ds>3.5+.61*(dx-12)&&ds<11.8+.82*(dx-12))continue;
      if(!baha&&(ds<-12.2||ds>15.5-.39*(dx-15)))continue;
      if(((dx-20.1)/8.79)**2+((ds-1)/17.41)**2>1)continue;
      const a=point(x,s),c=point(x+1.25,s),d=point(x,s+step),e=point(x+1.25,s+step);
      for(const tri of [[a,c,d],[e,d,c]]){
        const [u,v,w]=tri;
        if(hypot((u[1]-v[1])/1.25,(u[1]-w[1])/step)>.71)continue;
        const low=Math.min(u[1],v[1],w[1]),high=Math.max(u[1],v[1],w[1]);
        for(let level=Math.ceil((low+.051)/pitch);level*pitch<high+pitch;level++){
          const h=level*pitch;
          const poly=clip(clip(tri,h-.854*pitch,1),h-.051,-1);
          if(poly.length<3)continue;
          const top=poly.map(([tx,,tz])=>[tx,h,tz]);
          const face={poly,top,level,adjacent:new Set()};
          plots.push(face);
          for(let i=0;i<poly.length;i++){
            const a=poly[i],c=poly[(i+1)%poly.length];
            const key=[level,Math.round((a[0]+c[0])*1000),Math.round((a[2]+c[2])*1000)].join('/');
            const other=border.get(key);
            if(other){
              face.adjacent.add(other.face);
              other.face.adjacent.add(face);
              border.delete(key);
            }else border.set(key,{face,i});
          }
        }
      }
    }
    s+=step;
  }
  const fields=[0x52603a,0x66733f,0x57643c,0x80774b];
  const usable=new Set(),seen=new Set(),beds=[];
  for(const face of plots){
    if(seen.has(face))continue;
    const block=new Set([face]);
    for(const item of block)for(const next of item.adjacent)block.add(next);
    for(const item of block)seen.add(item);
    if(block.size<5)continue;
    const crop=fields[face.level%fields.length];
    for(const item of block){
      usable.add(item);
      const {top}=item;
      for(let i=1;i<top.length-1;i++)b.tri(top[0],top[i],top[i+1],crop);
    }
  }
  for(const {face,i} of border.values()){
    if(!usable.has(face))continue;
    const {poly,top}=face,j=(i+1)%poly.length;
    const a=poly[i],c=poly[j],len=hypot(a[0]-c[0],a[2]-c[2]);
    if(len<.018)continue;
    b.quad(top[i],top[j],[c[0],c[1]-.11,c[2]],[a[0],a[1]-.11,a[2]],0x6a5942);
    if(len>.37&&top[i][1]-a[1]>.33*pitch){
      b.beam(top[i],top[j],.073,0x978768,4);
      beds.push(top[i]);
    }
  }
  // Use the same tree candidates as the chart layout. Move only the
  // roots that can reach a planted bank, leaving exposed crags bare.
  const planted=[];
  for(let i=1;i<6;i+=2)for(let j=-14;j<=14;j+=7){
    const x=p.x+13+i*2.63+sin(j*.144+i*.21)*1.45;
    const z=-p.s+j*1.035,y=ground(x,-z),end=ground(x+2.43,-z);
    if(Math.min(y,end)<1||Math.abs(y-end)>1.37)continue;
    const h=1.8+b.rand()*.83;
    let pick,dist=5.12;
    for(const v of beds){
      const r=hypot(v[0]-x-1.32,v[2]-z);
      if(r>=dist||planted.some(w=>hypot(w[0]-v[0],w[2]-v[2])<2.73))continue;
      dist=r;pick=v;
    }
    if(!pick)continue;
    planted.push(pick);
    const [tx,ty,tz]=pick;
    juniper(b,tx,ground(tx,-tz),tz,h);
    if(planted.length%3===1)b.glow(tx,ty+.244,tz,.64,honey);
  }
}

function launchDeck(b,p,ground) {
  for (const side of [-1,1]) {
    // Dark slate retaining walls open to the southern take-off corridor.
    for (let i=-4; i<=4; i++) {
      const x = p.x+side*11.75, z = -p.s+i*2.18, y = ground(x,-z);
      const {low}=site(ground,x,-z,1.46,2.24);
      const footing=y-low+.63;
      b.box(x,y+.17-footing*.5,z,1.46,footing,2.24,stone);
      b.box(x,y+.177,z,1.51,.11,2.25,lime);
      if (i%2===0) {
        b.box(x,y+.65,z,.14,.91,.14,wood);
        b.glow(x,y+1.15,z,1.81,honey);
      }
    }
  }
}

// In the air the shoreline can cross the centre of a nominal city. Start
// inland and follow the sampled land to a sustained stretch of navigable water.
// The Gulf lies to the east. The Red Sea is west of both Jeddah and Jazan.
function coastAt(ground,p,s) {
  const dir=p.id==='eastern'?1:-1;
  let dry;
  for(let i=-24;i<35;i+=.5){
    const x=p.x+i*dir;
    if(ground(x,s)>0){dry=x;continue;}
    if(dry===undefined||ground(x+dir*2.5,s)>0||ground(x+dir*5,s)>0)continue;
    let wet=x;
    for(let k=0;k<7;k++) {
      const m=.5*(dry+wet);
      if(ground(m,s)>0)dry=m;
      else wet=m;
    }
    return dry;
  }
}

// Sample the actual rotated footprint, including the supporting corners.
// A little extra stone is sunk below the low side to meet the next triangle.
function site(ground,x,s,w,d,angle=0) {
  const c=cos(angle),a=sin(angle);
  let low=Infinity,high=-Infinity;
  for(const u of [-w*.5,0,w*.5])for(const v of [-d*.5,0,d*.5]){
    const y=ground(x+c*u+a*v,s+a*u-c*v);
    low=Math.min(low,y); high=Math.max(high,y);
  }
  return {low,high};
}

function sail(b) {
  // A raked stem, dark keel and triangular lateen sail read at a low pass.
  const stations=[[-2.16,.018,.67],[-1.43,.5,.39],[-.24,.747,.32],[1.2,.63,.36],[1.71,.49,.52]];
  const rail=([z,w,h],side,t)=>[side*w*(1-.49*t),h-(h+.23)*t,z*(1-.17*t)];
  for(let i=1;i<stations.length;i++){
    const start=stations[i-1],end=stations[i];
    for(const f of [-1,1]){
      b.quad(rail(start,f,0),rail(end,f,0),rail(end,f,.25),rail(start,f,.25),0xb8935a);
      b.quad(rail(start,f,.25),rail(end,f,.25),rail(end,f,1),rail(start,f,1),0x724531);
    }
    b.quad(rail(start,-1,.12),rail(end,-1,.12),rail(end,1,.12),rail(start,1,.12),0x80523b);
  }
  const stern=stations.at(-1);
  b.quad(rail(stern,1,0),rail(stern,-1,0),rail(stern,-1,1),rail(stern,1,1),wood);
  const top=[0,3.66,-.14];
  b.beam([0,.23,0],top,.061,wood,5,.039);
  b.beam([-.02,4.08,-1.28],[0,.97,1.64],.049,wood,5,.034);
  b.beam(top,[0,.59,-2.12],.018,lime,4);
  b.tri([0,3.94,-1.17],[-.45,1.07,-.44],[-.27,.82,-1.18],0xe2c69a);
  b.tri([0,3.94,-1.17],[0,1,1.56],[-.45,1.07,-.44],0xe8d3b2);
  b.tri([0,3.17,-.11],[.31,.81,-1.85],[.044,.57,-.21],0xbc9268);
  b.glow(0,3.68,-.14,.84,pearl);
  b.glow(0,.61,-1.8,.74,amber);
}

function moor(b,ground,x,s,yaw){
  if(site(ground,x,s,1.83,4.81,yaw).high>=-.022)return false;
  b.group(x,0,-s,yaw,()=>sail(b));
  return true;
}

// The same flared stem, pointed ribs and three tiers of blue glass as the
// walk below. The flight model shares rings and leaves off the small inlays.
function waterTower(b) {
  const ivory=0xf3e2c5,peach=0xd79e79;
  const radial=(a,r,y)=>[sin(a)*r,y,cos(a)*r];
  b.cyl(0,-.12,0,3.86,4.32,1.12,0x827462,32);
  b.cyl(0,.47,0,3.83,3.91,.13,ivory,32);
  b.cyl(0,.54,0,3.61,3.64,.057,0xb6a48e,32);
  b.cyl(0,.61,0,2.96,3.09,.15,ivory,24);
  b.cyl(0,.984,0,2.36,2.47,.65,0x1c3c4a,24);
  b.cyl(0,1.33,0,2.65,2.72,.15,ivory,24);
  const profile=[[1.4,2.61],[1.57,1.98],[1.91,1.28],[2.42,.937],[3.48,.773],
    [4.78,.732],[5.81,.806],[6.47,1.04],[7.05,1.73],[7.53,2.24],[8.18,2.49]];
  b.patch(0,0,48,profile.length-1,peach,(u,v)=>{
    const [y,r]=profile[Math.round(v*(profile.length-1))];
    return [...radial(u*PI*2,r,y),.84+.13*cos(u*32*PI)];
  });
  b.cyl(0,8.69,0,2.68,2.48,1.19,0x1f4256,32);
  for(let j=0;j<4;j++){
    const r=2.57+.074*j;
    b.cyl(0,8.14+j*.365,0,r,r+.042,.059,ivory,32);
  }
  for(let i=0;i<16;i++){
    const a=i*PI/8;
    b.beam(radial(a,2.51,.647),radial(a,2.47,1.34),.052,ivory,4);
    const flange=(t,v)=>{
      const y=7.14+1.98*sin(PI*t)**.71;
      return radial(a+t*PI/8,2.25+.292*(y-7.14)+(3.01-2.25-.292*(y-7.14))*v,
        y+(9.86-y)*v);
    };
    b.patch(0,0,6,2,peach,(u,v)=>[...flange(u,v),.66+.39*v+.091*cos(u*PI*2)]);
    for(let k=0;k<6;k++){
      const u=k/6,t=(k+1)/6;
      b.quad(flange(u,0),flange(t,0),flange(t,.11),flange(u,.11),ivory);
    }
    b.quad(radial(a-.036,1.013,6.27),radial(a+.036,1.013,6.27),
      radial(a+.039,2.39,7.64),radial(a-.039,2.39,7.64),ivory);
    b.quad(radial(a-.032,2.38,7.63),radial(a+.032,2.38,7.63),
      radial(a+.032,2.76,9.14),radial(a-.032,2.76,9.14),ivory);
    for(let j=0;j<4;j++){
      const y=2.93+j*.884, angle=a+(j%2)*PI/16;
      const point=(t,h)=>radial(angle+t,(j===0||j===3?.912:.817)+.045*h*h,y+h);
      b.tri(point(0,-.31),point(.157,0),point(-.157,0),0x8f5442);
      b.tri(point(0,.31),point(.157,0),point(-.157,0),ivory);
    }
    if(i%2===0){
      b.glow(...radial(a+.21,2.68,8.62),.75,blue);
      b.glow(...radial(a,3.64,.66),.51,honey);
    }
  }
  b.cyl(0,9.88,0,3.034,3.066,.133,ivory,48);
  b.cyl(0,10.026,0,1.85,2.91,.236,0xbda488,32);
  b.cyl(0,10.19,0,.57,1.85,.106,ivory,32);
  b.cyl(0,10.265,0,.49,.58,.066,0x807261,16);
  for(let j=0;j<16;j++){
    const a=j*PI/8;
    b.quad(radial(a-.019,2.92,9.957),radial(a+.019,2.92,9.957),
      radial(a+.019,1.84,10.162),radial(a-.019,1.84,10.162),0xd6c6b0);
  }
}

function causeway(b,ground,edge,s) {
  // Keep the island off the intertidal tongue, even when the gently
  // smoothed pedestrian boulevard turns inland at this part of the bay.
  const start=edge-1.22, shore=coastAt(ground,places.eastern,s)??edge;
  let x=Math.max(edge+16.8,shore+6.68);
  while(x<edge+28&&site(ground,x,s,8.33,8.33).high>=0)x+=.79;
  if(x>=edge+28)return;
  const span=x-3.67-start;
  const rise=Math.max(.114,ground(start,s)+.079);
  const path=(t,side,h=0)=>{
    const f=PI*t,offset=1.54*sin(f)**2;
    const slope=1.54*PI*sin(2*f)/span,l=hypot(slope,1);
    return [start+span*t-side*slope/l,rise+(.571-rise)*t+.421*sin(f)+h,-s+offset+side/l];
  };
  for(let j=0;j<18;j++){
    const a=j/18,c=(j+1)/18;
    b.quad(path(a,-.71),path(a,.71),path(c,.71),path(c,-.71),j%2?0xd6cab5:0xcbbaa2);
    for(const f of [-1,1]){
      const q=(u,h)=>path(u,f*.701,h);
      b.quad(q(a,0),q(c,0),q(c,-.198),q(a,-.198),0x817469);
      b.quad(q(a,.253),q(c,.253),q(c,.325),q(a,.325),0xf3e2c5);
      if(j%3===0){
        b.beam(q(a,0),q(a,.324),.028,0x546069,4);
        if(j){
          const [px,py,pz]=path(a,f*.489,-.095);
          const floor=Math.min(-.29,ground(px,-pz));
          b.beam([px,floor-.2,pz],[px,py,pz],.131,stone,6,.089);
          if(f>0)b.glow(...q(a,.359),.68,pearl);
        }
      }
    }
  }
  b.group(x,0,-s,0,()=>waterTower(b));
}

// Both end walls are visible when flying parallel to Al Balad. A return
// bay on the side, high shutters, shade ledges and an occupied roof break
// the otherwise blank stack of identical coral-stone party walls.
function roshan(b,h,w,d,paint) {
  const style=Math.floor(h*19)%4, f=style%2?1:-1;
  const tone=[0x306c69,0x724233,0x2b5167,0x52654d][style];
  const trim=[0x72918a,0xb0805f,0x617e8b,0x889168][style];
  const levels=Math.max(3,Math.round(h/1.09)), lift=h/levels;
  b.box(0,h*.5,0,w,h,d,paint);
  b.box(0,h,0,w+.097,.11,d+.096,0xe8d6b7);
  b.box(0,h+.058,0,w-.21,.046,d-.22,0x856d5a);
  // Raised stairhead and a terrace screened from the adjoining lane.
  const extra=style===1?.93:.33+.095*style;
  b.box(f*w*.19,h+extra*.5,-d*.186,w*.476,extra,d*.44,paint);
  b.box(f*w*.19,h+extra,-d*.186,w*.522,.097,d*.492,0xf0dfc3);
  for(const side of [-1,1]){
    b.box(side*(w*.5-.05),h+.145,0,.117,.238,d,paint);
    b.box(0,h+.163,side*(d*.5-.05),w,.274,.105,paint);
  }
  if(style%2===0){
    b.box(-f*w*.25,h+.431,d*.27,w*.396,.52,.133,tone);
    b.box(-f*w*.25,h+.715,d*.27,w*.432,.087,.3,wood);
  }
  const bay=(u,y,width,projection,lit)=>{
    const p=(x,j,z=projection)=>[u+width*x,y+lift*j,z];
    b.quad(p(-.5,-.38),p(.5,-.38),p(.5,.36),p(-.5,.36),tone);
    for(const sign of [-.5,.5]){
      b.quad(p(sign,-.38,0),p(sign,-.38),p(sign,.36),p(sign,.36,0),wood);
    }
    for(let i=-1;i<=1;i++){
      const mid=i*.314,z=projection+.014;
      b.quad(p(mid-.131,-.093,z),p(mid+.131,-.093,z),p(mid+.131,.246,z),p(mid-.131,.246,z),
        lit&&i===0?0xc6894f:0x2a3431);
      b.quad(p(mid-.137,-.328,z),p(mid+.137,-.328,z),p(mid+.137,-.164,z),p(mid-.137,-.164,z),trim);
    }
    b.quad(p(-.573,.426,0),p(.573,.426,0),p(.573,.355,projection+.102),p(-.573,.355,projection+.102),wood);
    b.quad(p(-.51,-.39),p(.51,-.39),p(.51,-.328),p(-.51,-.328),trim);
  };
  for(let i=1;i<levels;i++){
    const y=lift*(i+.425);
    b.group(0,0,d*.5,0,()=>{
      if(style===2||i===levels-1&&style===3){
        for(const sign of [-1,1])bay(sign*w*.223,y,w*.309,.284,i%2===1&&sign===1);
      }else bay(f*.055*w,y,w*(style?.704:.532),.302,i%2===1);
    });
    for(const sign of [-1,1]){
      b.group(sign*w*.5,0,0,sign*PI*.5,()=>{
        bay(.135*d*f,y,d*(sign===f?.469:.34),.17,i%3===1&&sign===f);
        b.box(-d*.268*f,y,.024,.264,lift*.42,.061,0x433d33);
      });
    }
    if(i%2)b.glow(.119,y,d*.5+.336,.71,honey);
  }
  b.box(.13,.479,d*.5,.49,.96,.085,wood);
  b.box(.089,.99,d*.5+.27,w*.64,.091,.71,0xb4a181,.0,.17);
  b.box(0,h*.443,-d*.5,w*.54,h*.638,.106,tone);
}

// Three profiles give the Gulf boulevard glass corner towers, stepped
// hotel balconies and lower retail arcades in the gaps between them.
function gulfFront(b,h,w,d,idx) {
  const style=idx%3, marble=0xeadbc3;
  const levels=Math.max(2,Math.round(h/.93));
  const paint=[0x315361,0x567585,0x41606a][style];
  b.box(0,h*.5,-.106,w*.946,h,d*.819,paint);
  b.box(0,.327,0,w,.66,d,0x324248);
  b.box(0,.69,0,w+.12,.13,d+.127,marble);
  for(let i=0;i<levels;i++){
    const y=.76+(i+1)*(h-.76)/levels;
    const setback=style===1&&i>levels*.58?.145:0;
    const face=(t,dy,q)=>[(t-.5)*w*(1+q),y+dy,d*(.322+.159*sin(PI*t)*(style===2?.21:1)-setback)+q];
    for(let j=0;j<5;j++){
      const a=j/5,c=(j+1)/5,lo=-(h-.76)/levels;
      const color=(j+i+idx)%8===1?0x927657:(j+idx)%3?paint:0x294553;
      b.quad(face(a,lo,0),face(c,lo,0),face(c,0,0),face(a,0,0),color);
      b.quad(face(a,0,.079),face(c,0,.079),face(c,-.103,.079),face(a,-.103,.079),marble);
      b.quad(face(a,0,.079),face(c,0,.079),face(c,0,-.017),face(a,0,-.017),0xb5ac9c);
    }
    b.box(0,y-.046,-.072,w+.052,.098,d*.79,marble);
    if(i%2===0)b.glow(-w*.17,y-.32,d*.502,.674,i%3?pearl:honey);
  }
  const side=idx%2?1:-1;
  b.box(side*w*.407,h*.527,-.244,w*.19,h*1.06,d*.669,style?0xb69371:marble);
  b.box(-side*w*.164,h+.246,-.196,w*.51,.512,d*.527,0xc5baa4);
  if(style===2)b.cyl(0,h+.571,-.117,.247,.467,.375,0x87999c,12);
  for(const j of [-1,0,1])b.box(j*w*.425,.364,d*.5,.115,.639,.153,marble);
}

function thatchedHut(b,rise,r) {
  b.cyl(0,.29,0,r*.931,r,.723,0xa88758,12);
  const top=.57+rise;
  b.patch(0,0,24,6,0xa87b41,(u,v)=>{
    const a=u*PI*2;
    const radius=r*(1.18-.993*v)*(1+.056*cos(12*a)+.047*sin(5*a+v));
    return [radius*sin(a),.57+rise*v+.059*sin(3*a)*(1-v),radius*cos(a),
      .85+.19*cos(12*a)+.12*v-.096*cos(6*v*PI)];
  });
  for(let i=1;i<=3;i++){
    const t=.29*i,k=r*(1.22-.993*t);
    b.cyl(0,.57+rise*t,0,k-.028,k,.047,0x73502c,12);
  }
  b.cyl(0,top+.061,0,.024,r*.224,.183,0xb88d55,9);
  b.box(0,.254,r*.973,.321,.56,.057,0x36281b);
  b.glow(.153,.421,r*1.04,.52,amber);
}

function waterfront(b,ground,p,x,s,dir,idx) {
  const historic=p.id==='jeddah', gulf=p.id==='eastern';
  const yaw=dir*PI*.5;
  const front=x-dir*(historic?4.82:4.04);
  const w=historic?2.76:2.19,d=historic?2.45:1.74;
  const {low,high}=site(ground,front,s,w+.19,d+.19,yaw);
  if(low<.018||high-low>.81||runway(front,s))return;
  b.group(front,high,-s,yaw,()=>{
    const h=high-low+.32,roll=b.rand();
    const width=w*(.933+.065*cos(idx*2.37));
    b.box(0,-h*.5,0,width+.132,h+.035,d+.13,0x725945);
    if(historic){
      roshan(b,3.31+2.41*roll,width,d,[0xc8ac8a,0xd7bf9e,0xe3d9be][idx%3]);
    }else if(gulf){
      const height=[5.17,3.78,2.45,6.6,3.31,2.8,4.41][idx%7]+1.387*roll;
      gulfFront(b,height,width,d,idx);
    }else if(idx%4===2){
      thatchedHut(b,1.07+roll*.337,.782);
    }else{
      const height=(idx%5===0?2.41:1.04)+.534*roll;
      const paint=[0xe0c79e,0xd1ac81,0xc2ab8f][idx%3];
      b.box(0,height*.5,0,width,height,d,paint);
      sideWindows(b,width,d,height,height>2?2:1,true);
      b.box(0,height,0,width+.083,.105,d+.1,0xe8d3ad);
      b.box(.27,height+.16,-.12,width*.41,.286,d*.52,paint);
      for(const side of [-1,1])b.box(side*width*.464,height+.122,0,.11,.25,d,paint);
      b.box(0,.524,d*.5,width*.754,.59,.068,0x325257);
      b.glow(-width*.17,.533,d*.5+.065,.674,honey);
      if(idx%3!==1){
        b.box(0,.89,d*.5+.25,width*.93,.076,.78,idx%2?0x875040:0xb99457,0,.19);
        for(const f of [-1,1])b.box(f*width*.401,.371,d*.5+.54,.052,.84,.052,wood);
      }
    }
  });
}

// Smooth the boulevard on its landward side. Limit the lateral change
// between cross-sections so irregular inlets retain water and a drivable road.
function corniche(ground,p,dir) {
  const bank=[];
  for(let i=-24;i<=24;i++)bank.push(coastAt(ground,p,p.s+i*1.19));
  const limit=(i,j)=>{
    if(bank[i]!==undefined&&bank[j]!==undefined)bank[i]=dir*Math.min(dir*bank[i],dir*bank[j]+.82);
  };
  for(let i=1;i<bank.length;i++)limit(i,i-1);
  for(let i=bank.length-2;i>=0;i--)limit(i,i+1);
  return bank.map((x,i)=>{
    if(x===undefined)return;
    const avg=((bank[i-1]??x)+(bank[i+1]??x)+x*2)*.25;
    return dir*Math.min(dir*x,dir*avg);
  });
}

function harbor(b,p,ground) {
  const gulf=p.id==='eastern', dir=gulf?1:-1;
  const bank=corniche(ground,p,dir);
  const at=s=>bank[Math.round((s-p.s)/1.19)+24];
  let prev;
  for(let i=-24;i<=24;i++){
    const s=p.s+i*1.19, edge=bank[i+24];
    if(edge===undefined){prev=undefined;continue;}
    // The Corniche and quay run a little inland, following each bend.
    const x=edge-dir*1.22;
    const a=x-.46, d=x+.46;
    const row=[[a,ground(a,s)+.046,-s],[d,ground(d,s)+.046,-s]];
    if(prev&&Math.abs(prev[0][0]-a)<2.33&&prev[0][1]>.054&&prev[1][1]>.054&&
      row[0][1]>.054&&row[1][1]>.054&&ground((prev[0][0]+a)*.5,s-.595)>0){
      b.quad(prev[0],prev[1],row[1],row[0],gulf?0xbab39b:0x8e7960);
      b.beam(prev[dir>0?1:0],row[dir>0?1:0],.054,0xd0af7e,4);
    }
    prev=row;
    if(i%2===0&&ground(x,s)>0)b.glow(x,ground(x,s)+.212,-s,.677,i%4?amber:honey);
    if(p.id==='jazan'&&Math.abs(i)%12>=6&&Math.abs(i)%12<=9){
      // Tidal mangrove clumps follow the sampled bank, between the jetties.
      const shore=coastAt(ground,p,s);
      for(let j=0;j<5;j++){
        const t=i*5+j,dx=.12+1.16*sin(t*2.4)**2,ds=.69*cos(t*1.26);
        const px=shore-dx,py=ground(px,s+ds);
        if(py<-.36||py>.044)continue;
        const radius=.42+.175*cos(t*1.71);
        b.rock(px,.29,-s-ds,radius,.313+.11*sin(t*.93),radius*.83,
          j%2?0x506638:0x607645,0,t);
        b.beam([px,py-.12,-s-ds],[px+.041,.331,-s-ds],.059,wood,4);
      }
    }
    if(i%3===0&&i!==0)waterfront(b,ground,p,edge,s,dir,(i+24)/3);
    if((i+1)%3===0){
      const tx=x-dir*.844, y=ground(tx,s);
      if(y>.023&&!runway(tx,s))datePalm(b,tx,y,-s,1.45+.84*b.rand());
    }
    if(ground(x,s)<=0)continue;
    if(gulf&&i===0){causeway(b,ground,edge,s);continue;}
    if(i%12===0&&Math.abs(i)!==24) {
      const coast=coastAt(ground,p,s);
      const length=(p.id==='jazan'?6.39:5.24)+Math.max(0,(coast-edge)*dir);
      const mid=x+dir*length*.5;
      b.box(mid,.168,-s,length,.232,.85,wood);
      for(let j=.21;j<length;j+=1.22)for(const f of [-1,1]){
        const px=x+dir*j, py=Math.min(.08,ground(px,s-.37*f));
        b.cyl(px,py*.5,-s+f*.37,.056,.082,.84-py,wood,5);
      }
      b.box(x+dir*length,.19,-s,1.24,.25,2.64,0x876446);
      b.glow(x+dir*length,.45,-s+.67,.92,blue);
      if(p.id==='jazan'||p.id==='jeddah'&&i===0){
        // Landings have a shaded sorting bench and mooring posts. Leave a
        // clear strip on the outer edge for the fishermen to bring nets in.
        const tx=x+dir*(length-.24);
        for(const f of [-1,1])for(const k of [-1,1]){
          b.box(tx+f*.405,.66,-s+k*.938,.067,.998,.067,wood);
        }
        b.box(tx,.455,-s,.502,.29,1.49,0x80513b);
        for(const f of [-1,1]){
          b.quad([tx,1.42,-s-1.124],[tx,1.42,-s+1.124],
            [tx+f*.627,1.094,-s+1.124],[tx+f*.627,1.094,-s-1.124],
            p.id==='jeddah'?0x45695f:f===1?0xc6a16e:0x917552);
        }
      }
    }
    if(Math.abs(i)%8===4&&(!gulf||Math.abs(i)>4)){
      const yaw=.48*sin(i*2.74)+.41, shore=coastAt(ground,p,s);
      for(let k=0;k<8;k++){
        if(moor(b,ground,shore+dir*(8.04+k*1.54),s,yaw))break;
      }
    }
  }
  return at;
}

function skyline(b) {
  // The sky bridge and the spherical observation deck have very different
  // silhouettes, so the capital stays readable against a field of lights.
  b.box(0,2.62,0,3.71,6.92,1.72,0x466b86);
  for (const sign of [-1,1]) {
    const x = sign*1.52;
    b.box(x,7.81,0,.69,3.47,1.69,0x527991);
    for (const f of [-1,1]) {
      b.tri([sign*1.22,8.73,f*.84],[0,6,f*.84],[sign*1.22,6,f*.84],0x7196b0);
      b.box(x,5.22,f*.88,.13,8.51,.08,0x9ed3d6);
    }
    for (let i=0;i<5;i++) b.glow(x,1.36+1.96*i,.92,1.11,blue);
  }
  b.box(0,9.47,0,3.79,.39,1.61,0x9aafb8);
  b.glow(0,9.74,0,2.11,pearl);
  b.group(7.81,0,2.91,.36,()=>{
    b.cyl(0,2.47,0,.68,2.35,7.02,0x78675c,4);
    b.rock(0,6.42,0,.91,.91,.91,0xd49731,1);
    b.glow(0,6.54,0,1.74,amber);
    for (const dx of [-1,1]) for (const dz of [-1,1]) {
      b.beam([dx*1.69,0,dz*1.69],[0,8.96,0],.11,lime,4,.052);
    }
  });
}

// A continuous, eroded sandstone opening. The narrow toe and broad back
// join above the channel rather than balancing separate boulders in the air.
function archedRock(b) {
  const bodies=[
    [[-1.9,-4.14,-1.78,2.31],[.2,-4.3,-1.83,2.15],[1.51,-4.3,-2.29,1.84],
      [3.41,-4.78,-2.18,1.85],[4.72,-4.89,-1.08,1.89],[5.36,-4.93,.11,1.96],
      [6.15,-4.39,1.62,1.84],[7.32,-2.34,1.73,1.33],[7.88,-.36,.19,.014]],
    [[-2.46,1.46,8,3],[1,1.92,7.99,2.59],[2.01,2.31,7.86,2.44],
      [3.46,2.03,7.42,2.67],[4.32,1.54,7.17,2.55],[5.11,-.38,6.72,2.43],
      [5.66,-2.46,6.38,2.43],[6.71,-1.94,5.87,2.24],[7.43,-1.07,3.41,1.82],
      [7.79,.54,1.98,.02]]
  ];
  for(const levels of bodies){
    b.relief(0,0,28,levels.length-1,0x885440,(u,v)=>{
      const [y,left,right,depth]=levels[Math.round(v*(levels.length-1))];
      const a=u*PI*2;
      const rib=sin(a*7+v*2.4)*.096+cos(a*11-v*10)*.055;
      const ridge=1+.056*sin(3*a)+.033*cos(13*v+a)+rib*.43;
      const shape=t=>Math.sign(t)*Math.abs(t)**.74;
      return [(left+right)*.5+shape(cos(a))*(right-left)*.5*ridge,
        y+.115*sin(5*a+v*4.3),shape(sin(a))*depth*ridge,.82+.19*v+.69*rib];
    });
  }
  for(const sign of [-1,1])b.glow(sign*2,1,1.9,1.74,amber);
}

// The valley walls and the Aja foothills sit on the sampled terrain. The
// former follow more horizontal beds while the latter break into granite.
function valleyWall(b,ground,p,side,granite) {
  const tint=granite?0x574949:side>0?0x794936:0x694533;
  b.relief(p.x+side*17,-p.s,68,18,tint,(u,v)=>{
    const axis=u*PI*(granite?12:8)+.18*sin(u*31),stratum=cos(v*23+.47*sin(u*47));
    const ledge=sin(axis)+.49*sin(axis*3)+.24*cos(axis*5.12);
    const width=3.48*(1+.097*ledge+.021*stratum);
    const x=p.x+side*((granite?15.47:17.32)+(v*2-1)*width+1.01*sin(13*u));
    const z=-p.s+37.52*(u-.5)-4.18+.25*sin(v*9+u*8);
    const cap=(granite?sin(PI*v)**.74:Math.min(1,1.37*sin(PI*v)**.58))*sin(PI*u)**.42;
    const h=(granite?5.58:6.51)+2.08*ledge+.21*stratum+.81*cos(39*u);
    return [x,ground(x,-z)-1.35+h*cap,z,.74+.175*cap+.093*ledge+.042*stratum];
  });
}

// Darb Zubaydah on the northern plain. The circular collecting basin,
// twin rims, broad stair and linked rectangular filter recall al-Thulaymah.
function caravanStop(b,ground,p){
  const x=p.x+9.6,s=p.s-.56,r=5.56;
  const {high,low}=site(ground,x,s,2*r,2*r);
  const water=high+.064, foot=water-low+.45;
  b.group(x,water,-s,0,()=>{
    b.cyl(0,-foot*.5,0,r,r+.41,foot,0x8a7056,40);
    b.cyl(0,.015,0,r-.63,r-.63,.043,0x356069,40);
    b.cyl(0,.041,0,r-1.16,r-1.16,.021,0x28444c,40);
    for(const [radius,w,h] of [[r,.218,.45],[r-.43,.39,.57]]){
      for(let i=0;i<40;i++){
        if(i===20)continue;
        const a=i*PI/20;
        b.box(radius*sin(a),.5*h,radius*cos(a),radius*.163,h,w,
          i%3?0xb0926c:0xc7a37a,a);
      }
    }
    for(let i=0;i<6;i++)b.box(0,.48-.081*i,4.57-.275*i,2.12,.212,.322,0xcfb592);
    for(const a of [.31,2.11,4.01,5.52])b.glow(sin(a)*r,.74,cos(a)*r,.93,honey);
    // The filter is level with the channel to the pool.
    b.box(0,-.61,-9.73,6.93,1.19,4.99,0x8b6a4a);
    b.box(0,.011,-9.73,6.61,.062,4.8,0x5d7b74);
    b.box(0,.027,-6,1.23,.087,3.7,0x406465);
    for(const f of [-1,1]){
      b.box(f*.684,-.079,-6.1,.27,.961,3.16,0xb09269);
      b.box(f*3.34,.113,-9.73,.32,.59,4.98,0xc6a279);
      b.box(f*2.01,.113,-7.35,2.68,.59,.28,0xb99a72);
    }
    b.box(0,.113,-12.15,6.99,.59,.32,0xb99a72);
  });
  // Pitch each woven tent on its own patch of gravel around the fire.
  const cx=p.x-8.54,cs=p.s+5.46,cy=ground(cx,cs);
  for(let i=-2;i<=2;i++){
    const a=i*.85+.24,tx=cx+6.1*sin(a),ts=cs+6.1*cos(a);
    const {low,high}=site(ground,tx,ts,4.4,3.35,-a);
    b.group(tx,high,-ts,-a,()=>{
      for(const f of [-1,1]){
        const edge=f*2.19;
        b.quad([0,2.17,-1.67],[0,2.17,1.67],[edge,.88,1.67],[edge,.88,-1.67],0x36272b);
        b.quad([edge,.88,-1.67],[edge,.88,1.67],[edge,low-high,1.67],[edge,low-high,-1.67],0x583733);
        b.tri([0,2.17,-1.67],[edge,.88,-1.67],[0,.88,-1.67],0x412c2b);
        for(const z of [-1.35,-.92,1.26])b.beam([0,2.193,z],[edge,.896,z],.052,lime,4);
        b.beam([edge,.87,1.64],[edge*1.21,low-high,1.89],.026,wood,3);
      }
      b.box(0,1+(low-high)*.5,1.63,.092,2.37+high-low,.092,wood);
      b.glow(.43,.82,1.76,.91,honey);
    });
  }
  b.rock(cx,cy+.34,-cs,.51,.92,.49,0xfa6f2c);
  b.glow(cx,cy+.76,-cs,3.16,amber);
}

// Tabuk's station sits beside a straight section of the Hejaz line.
// Keep the rails level under the preserved steam engine, then return the
// shoulders of the ballast to the actual terrain at each end.
function hejazStation(b,ground,p){
  const x=p.x-6.36;
  const {high,low}=site(ground,x-2.71,p.s,8.12,12.8);
  const platform=high+.12;
  let prev;
  for(let j=-20;j<=20;j++){
    const d=j*.8,s=p.s+d;
    const rate=clamp((Math.abs(d)-6.4)/9.6);
    const y=platform+(ground(x,s)+.18-platform)*rate;
    const row=[-1.46,-1.02,1.02,1.46].map((u,k)=>[x+u,k===0||k===3?ground(x+u,s)-.18:y,-s]);
    if(prev)for(let k=0;k<3;k++)b.quad(prev[k],prev[k+1],row[k+1],row[k],k===1?0x60534c:0x8a705b);
    prev=row;
    b.box(x,y+.044,-s,1.89,.114,.2,0x54392e);
    if(j%4===2)b.glow(x+1.59,y+.4,-s,.74,honey);
    if(j>-20){
      const before=clamp((Math.abs(d-.8)-6.4)/9.6);
      const start=platform+(ground(x,s-.8)+.18-platform)*before;
      for(const f of [-1,1]){
        const tx=x+f*.637;
        b.beam([tx,start+.162,-s+.8],[tx,y+.162,-s],.072,0xafac9c,4);
      }
    }
  }
  b.group(x,platform+.213,-p.s,0,()=>{
    // Boiler, cab, stack, brass bands, connecting rods and one coach.
    b.box(0,.56,.02,1.86,.32,11.53,0x473431);
    b.cyl(0,1.51,-3.31,.661,.661,4.28,0x242323,12,0,PI*.5);
    for(const z of [-5.39,-4.26,-2.41,-1.36])
      b.cyl(0,1.51,z,.696,.696,.104,0x9d7546,12,0,PI*.5);
    b.cyl(0,2.41,-4.77,.227,.319,.97,0x302924,10);
    b.cyl(0,2.89,-4.77,.368,.309,.22,0x4f3a2d,10);
    b.box(0,1.572,-.34,1.91,1.96,1.91,0x682e22);
    b.box(0,2.63,-.34,2.13,.16,2.14,0x3d302a);
    b.box(0,1.58,3.32,2.07,1.74,4.76,0x854a32);
    b.box(0,2.52,3.32,2.19,.179,4.9,0xb39a74);
    for(const f of [-1,1]){
      b.box(f*.96,2.04,-.34,.061,.693,.93,0xdb8941);
      b.box(f*1.041,1.426,3.32,.059,.18,4.7,0xc79456);
      for(let j=0;j<5;j++)b.box(f*1.048,1.94,1.61+j*.86,.071,.592,.617,j%2?0x443733:0xe0a25b);
      for(const t of [-4.75,-3.47,-2.19,-.61,1.69,4.75]){
        b.cyl(f*.78,.416,t,.434,.434,.31,0x2c2726,8,0,0,PI*.5);
        b.cyl(f*.96,.416,t,.243,.243,.068,0xab6236,8,0,0,PI*.5);
      }
      b.box(f*1.034,.406,-3.47,.061,.098,2.81,0xa18664);
    }
    b.glow(0,1.42,-5.5,1.3,pearl);
  });
  // Limestone platform, lower wings and a taller arched ticket hall.
  b.group(x-4.63,platform,-p.s,PI*.5,()=>{
    const base=platform-low+.69;
    b.box(0,.19-base*.5,0,15.83,base+.42,6.03,0xa38a6f);
    b.box(0,.426,0,15.89,.093,6.12,0xe0c8a1);
    for(let i=-1;i<=1;i++){
      const h=i?2.65:4.34,dx=i*4.72;
      b.box(dx,.441+h*.5,-.54,4.69,h,3.68,0xb18867);
      b.box(dx,h+.446,-.54,4.85,.18,3.83,0xdfc5a0);
      b.box(dx,h+.549,-.54,4.43,.131,3.52,0x8d674d);
      for(let k=-1;k<=1;k++){
        const a=dx+1.38*k;
        for(let level=0;level<(i?1:2);level++){
          const y=.96+level*1.99;
          const arch=(r,tint,z)=>{
            b.box(a,y+.406,z,2*r,1.71,.079,tint);
            for(let q=0;q<6;q++){
              const edge=t=>[a+r*cos(PI*t/6),y+1.26+r*sin(PI*t/6),z+.038];
              b.tri([a,y+1.25,z+.038],edge(q),edge(q+1),tint);
            }
          };
          arch(.563,0xe0bf95,1.313);
          arch(.394,level&&k?0xd29758:0x3e3027,1.376);
          if(!level)b.glow(a,y+1.16,1.54,.92,honey);
        }
      }
    }
  });
  // A low square fortress and date planting occupy the other side of
  // the road. The open court remains visible from the air.
  const fx=p.x+12.32,fs=p.s-4.21;
  const pad=site(ground,fx,fs,7.82,7.78);
  b.group(fx,pad.high,-fs,0,()=>{
    const foot=pad.high-pad.low+.54;
    b.box(0,.126-foot*.5,0,7.98,foot+.29,7.84,0xab8963);
    for(let k=0;k<4;k++)b.group(0,0,0,PI*k*.5,()=>{
      b.box(0,1.62,3.09,6.74,3.19,1.53,0xb98e64);
      b.box(0,3.21,3.09,7.23,.174,1.71,0xddbd93);
      for(let i=-2;i<=2;i++)b.box(i*1.13,2.13,3.87,.242,.589,.086,0x513725);
      b.cyl(3.27,1.827,3.27,.74,.932,4.62,0x9b704d,10);
      b.glow(3.21,4.13,3.21,.92,honey);
    });
    b.box(0,1.18,3.93,1.29,2.21,.13,wood);
    b.cyl(.14,.514,.25,.683,.74,.68,0x957353,12);
    b.cyl(.14,.861,.25,.511,.57,.062,0x403737,12);
  });
  for(let i=0;i<15;i++)orchardPalm(b,ground,p.x+2.38+i%5*2.62,p.s+7.76+Math.floor(i/5)*2.89,2.46+b.rand()*1.12);
}

// A stone lower storey grows from the ridge. Four tapering towers
// and weathered earthen rooms face the olive plots across the valley.
function jawfCitadel(b,ground,p){
  const x=p.x+11.8,s=p.s+4.25,angle=.27;
  const {high,low}=site(ground,x,s,11.51,8.27,angle);
  b.group(x,high,-s,angle,()=>{
    b.relief(0,0,36,9,0x977554,(u,v)=>{
      const a=u*2*PI;
      const fold=.047*cos(7*a+v)+.039*sin(11*a-1.35*v);
      const corner=t=>Math.sign(t)*Math.abs(t)**.59;
      const k=(1+.25*(1-v)+fold)*(v===1?0:1);
      return [5.33*corner(sin(a))*k,(low-high-.77)*(1-v)+2.19*v+.72*fold,
        4.07*corner(cos(a))*k,.58+.37*v+2.72*fold];
    });
    b.box(0,1.944,0,9.29,.61,6.4,0x8a6448);
    for(const f of [-1,1]){
      // Variations in height break the silhouette of the surviving walls.
      for(let i=-2;i<=2;i++){
        const h=4.61+.29*sin(i*1.84+f);
        b.box(i*1.69,2.53,3.06*f,1.73,2.28,.81,0x75553d);
        b.box(i*1.69,(3.59+h)*.5,3.06*f,1.71,h-3.58,.74,0xb28358);
        b.box(i*1.69,h-.43,3.41*f,.167,.329,.124,0x473429);
      }
      b.box(f*4.12,2.57,0,.953,2.38,5.88,0x846046);
      b.box(f*4.12,4.24,0,.821,1.17,5.91,0xad7a50);
      for(const side of [-1,1]){
        const h=6.15+.53*f-.43*side;
        b.group(f*4.04,0,side*2.73,0,()=>{
          b.cyl(0,2.61,0,1.13,1.49,2.87,0x785b44,11);
          b.cyl(0,(h+4)*.5,0,.881,1.142,h-4,0xb98c62,11);
          b.cyl(0,h+.019,0,.698,.731,.061,0x604532,11);
          for(let j=0;j<8;j++){
            const a=j*PI*.25;
            b.box(.951*sin(a),h-.76,.951*cos(a),.124,.424,.118,0x4d3a2b,a);
          }
          b.glow(f*1.44,2.17,side*1.11,1.51,amber);
        });
      }
    }
    b.box(1.42,4.43,-.78,3.33,5.14,3.48,0xa17657);
    b.box(1.42,7.014,-.78,2.93,.082,3.12,0x614333);
    for(let i=-1;i<=1;i++)b.box(1.42+i*.93,6.13,.961,.329,.57,.143,0x433226);
    b.box(-4.69,2.95,0,.21,1.93,1.03,wood);
    for(let k=0;k<7;k++)b.box(-4.84-.224*k,1.96-.227*k,0,.271,.61,1.22,0xba8c62);
    b.glow(-4.83,3.62,.79,1.18,honey);
  });
  // Long furrows meander between rows of silver olive canopies.
  // Keep farm edges in the groves and leave the branching road clear.
  const random=randomSeed(1371);
  for(let i=0;i<5;i++){
    const rowX=v=>p.x-3.17-i*3.05+.23*sin(v*4.12+i*.37);
    const rowS=v=>p.s-.32+v*14.11-.19*i;
    b.patch(rowX(.5),-rowS(.5),7,19,i%2?0x70623e:0x61563b,(u,v)=>{
      const x=rowX(v)+(u-.5)*(2.89-.45*sin(PI*v)),s=rowS(v);
      return [x,ground(x,s)+.047+.019*cos(17*u),-s,
        .81+.143*sin(19*u)+.12*sin(9*v+13*u)-.37*sin(4*PI*v)**2];
    });
    for(let j=0;j<5;j++){
      const v=.07+.215*j;
      const tx=rowX(v)+.35*random()-.19,ts=rowS(v)+.35*random()-.16;
      const base=ground(tx,ts),h=.87+.37*random(),f=2*PI*random();
      const fork=[tx+.11*sin(f),base+h*.84,-ts+.13*cos(f)];
      b.beam([tx,base-.23,-ts],fork,.194,0x60412e,5,.113);
      for(let k=0;k<3;k++){
        const a=k*2.09+f+.38*random(),w=.65+.33*random();
        const cx=tx+.67*sin(a),cz=-ts+.54*cos(a),y=base+h+.29*random();
        b.beam(fork,[cx,y+.47,cz],.09,0x4a382c,4,.032);
        spray(b,cx,y-.26,cz,w,1.06+.59*random(),w*.87,a,[0x78854e,0x778558,0x8c995b][k]);
      }
      if(!i&&j%2===0)b.glow(tx+1.15,base+.42,-ts,.72,honey);
    }
  }
}

// Buraydah's mushroom-shaped water tower, auction lanes and date rows
// stand in separate fields between the two highways.
// The larger date gardens read as ragged, spreading crowns from above.
// Each split frond rolls over the crown and turns down toward the tip.
function orchardPalm(b,ground,x,s,h) {
  const phase=2*PI*b.rand(),y=ground(x,s);
  const crown=[x+.092*h*cos(phase),y+h*.817,-s+.092*h*sin(phase)];
  b.beam([x,y-.32,-s],crown,.133,0x875b3e,6,.082);
  for(let i=0;i<15;i++){
    const a=phase+i*2.4,u=cos(a),v=sin(a),r=h*(.393-.009*i);
    const at=(d,f,w)=>[crown[0]+r*(u*d-v*w),crown[1]+h*f,crown[2]+r*(v*d+u*w)];
    const arc=.08+i*.011,tip=at(1,-.171+.023*i,0);
    const mid=at(.63,arc-.052,0),high=at(.29,arc*.8,0);
    for(const f of [-1,1]){
      const tint=f>0?(i>6?0x657f3b:0x416336):(i>6?0x455e34:0x304e32);
      const root=at(.29,arc*.8-.022,f*.088);
      const middle=at(.63,arc-.086,f*.121);
      b.tri(crown,high,root,tint);
      b.quad(high,mid,middle,root,tint);
      b.tri(mid,tip,middle,tint);
      b.tri(middle,mid,at(.833,arc-.113,f*.13),tint);
    }
  }
}

function dateMarket(b,ground,p){
  const x=p.x-7.14,s=p.s+8.18;
  b.group(x,ground(x,s),-s,0,()=>{
    b.cyl(0,.11,0,2.62,2.91,.94,0xb9986f,18);
    b.cyl(0,3.37,0,.65,.97,6.97,lime,12);
    b.cyl(0,6.33,0,2.74,.71,1.843,0xb5875b,20);
    b.cyl(0,7.38,0,2.73,2.75,.64,0x515868,20);
    b.cyl(0,7.751,0,2.77,2.827,.173,0xf2dbb8,20);
    b.cyl(0,7.97,0,.13,2.71,.374,0xc4ae88,20);
    for(let i=0;i<20;i++){
      const a=i*PI*.1;
      b.box(2.706*sin(a),7.37,2.706*cos(a),.142,.75,.146,0xdec19c,a);
      if(i%4===0)b.glow(2.81*sin(a),7.33,2.81*cos(a),.96,honey);
    }
    b.glow(0,8.29,0,1.24,pearl);
  });
  // Continuous irrigation furrows tie the individual palms to their plots.
  for(let j=0;j<4;j++){
    const rowX=v=>p.x+4.84+j*3.69+.137*sin(v*6+j);
    b.patch(rowX(.5),-p.s-7,8,19,j%2?0x636636:0x525a32,(u,v)=>{
      const tx=rowX(v)+(u-.5)*(3.48-.36*cos(v*14)),ts=p.s-.91+v*15.72;
      return [tx,ground(tx,ts)+.046,-ts,.82+.137*sin(u*26)-.31*sin(PI*5*v)**2];
    });
    for(let i=0;i<5;i++){
      const s=p.s+.38+3.3*i+.15*cos(j+i);
      orchardPalm(b,ground,rowX(i*.237),s,3.79+b.rand()*1.64);
    }
  }

  for(let i=0;i<5;i++){
    const x=p.x-8.18+2.95*i,s=p.s-11.35;
    const {low,high}=site(ground,x,s,2.89,4.44);
    b.group(x,high,-s,PI,()=>{
      const h=2.24+.18*sin(i*1.6),t=high-low+.41;
      b.box(0,-t*.5,2.11,2.96,t+.1,3.25,0x806343);
      b.box(0,(h-t)*.5,0,2.91,h+t,3.21,i%2?0xb37b51:0x9d6341);
      b.box(0,h,0,2.98,.113,3.39,0xceb181);
      b.box(0,h+.072,0,2.46,.056,2.94,0x815b3b);
      for(let k=-1;k<=1;k++){
        b.box(k*.68,1.33,-1.62,.327,.53,.089,0x473421);
        if(k===1)b.glow(k*.68,1.37,-1.76,.76,honey);
      }
      if(i%2===0)b.box(-.19,h+.366,-.39,1.31,.57,1.12,0xa4734f);
      b.box(0,.91,1.612,2.33,1.87,.086,0x4a3224);
      b.box(0,1.96,2.48,2.93,.081,1.96,i%2?0x99442f:0xd1b083,0,.19);
      for(const f of [-1,1])b.box(f*1.26,.77,3.23,.131,2.19,.144,wood);
      b.glow(0,1.51,2.08,1.24,honey);
      for(let j=-1;j<=1;j++){
        b.box(j*.73,.29,2.76,.671,.59,.65,0xb2844f);
        b.box(j*.73,.602,2.76,.611,.083,.59,j===0?0x955326:0x72341c);
      }
    });
  }
}

// In the Najran valley the mud houses narrow towards the sky. Each
// storey has a different opening rhythm and white gypsum surrounds.
function valleyHouses(b,ground,p){
  const sites=[[5.12,11.16,3],[8.72,7.11,5],[13.61,7.91,3],
    [10.27,2.72,4],[13.55,-1.43,3],[9.81,-8.38,4],[5.07,-5.32,5]];
  for(const [i,[dx,ds,levels]] of sites.entries()){
    const x=p.x+dx,s=p.s+ds,angle=-1.11+.13*sin(i);
    const w=3.49,d=3.22,h=levels*1.46;
    const {low,high}=site(ground,x,s,w+.32,d+.32,angle);
    const base=high-.33,drop=base-low+.68;
    b.group(x,base,-s,angle,()=>{
      b.box(0,-drop*.5,0,w+.18,drop+.21,d+.21,0x71564a);
      const taper=y=>1-.19*y/h;
      const gypsum=0xf1d9b7,earth=i%2?0xac6745:0xbf8253;
      for(let j=0;j<4;j++)b.group(0,0,0,j*PI*.5,()=>{
        const width=j%2?d:w,depth=j%2?w:d;
        const pt=(u,y,out=0)=>[u*taper(y),y,depth*.5*taper(y)+out];
        const panel=(u,v,a,t,offset,tint)=>{
          b.quad(pt(u-a,v-t,offset),pt(u+a,v-t,offset),pt(u+a,v+t,offset),pt(u-a,v+t,offset),tint);
        };
        panel(0,h*.5,width*.5,h*.5,0,earth);
        for(let k=0;k<levels;k++){
          const y=.84+1.46*k,n=k===0?1:k===levels-1?3:2;
          for(let f=0;f<n;f++){
            const u=(f-(n-1)*.5)*.976;
            const door=!k&&!j,r=door?.377:!k?.114:.212;
            const lit=k&&j<2&&(k+i*3+f+j)%5===1;
            panel(u,y,r+.109,door?.89:!k?.23:.42,.032,gypsum);
            panel(u,y,r,door?.805:!k?.147:.327,.058,lit?0xf8b754:0x473127);
            if(lit)b.glow(...pt(u,y,.13),.641,honey);
          }
        }
        panel(0,h-.133,width*.5,.072,.039,gypsum);
        for(const f of [-1,0,1]){
          const u=f*width*.37;
          b.tri(pt(u-.253,h),pt(u+.253,h),pt(u,h+.39),gypsum);
        }
      });
      b.box(0,h-.102,0,w*.81,.21,d*.81,0x785139);
      b.box(0,h+.014,0,w*.84,.074,d*.84,gypsum);
      b.box(0,h+.062,0,w*.729,.039,d*.729,0x8e6045);
    });
  }
  for(let i=0;i<3;i++)orchardPalm(b,ground,p.x-7.68+.21*i,p.s+5.33+3.65*i,4.01+.51*sin(i));
}

// Narrow palm plots above the dry channel. Sample both banks from the
// same rendered triangles as the road, even as the wadi falls to the east.
function wadiPlots(b,ground,p,reserve){
  const random=randomSeed(712459);
  const channel=dx=>p.s-1.29+1.55*cos(dx*.203)+.26*cos(dx*.38)
    -4*clamp((dx-8)/8)+3.45*clamp((dx-15)/11);
  b.patch(p.x,-p.s,8,92,0xb68b63,(u,v)=>{
    const dx=-14.9+43.1*v,x=p.x+dx;
    const s=channel(dx)+(u-.5)*(1.92+.41*cos(14*v)+.36*sin(19*v));
    const rim=Math.abs(u-.5)*2;
    return [x,ground(x,s)+.034+.07*rim**4,-s,.78+.17*rim+.087*cos(u*15+v*27)];
  });
  const plots=[[-10.6,3.09,4.42,4.21],[-9.7,7.34,4.05,4.87],
    [-4.68,4.67,4.96,4.81],[-3.92,9.58,4.73,3.63],
    [.72,5.91,3.88,6.97],[1.43,11.08,2.89,3.01],
    [17.97,2.14,4.29,5.27],[22.11,2.86,3.62,6.18],
    [18.61,8.11,5.68,5.91],[24.49,8.8,4.96,5.24]];
  for(const [i,[dx,ds,w,d]] of plots.entries()){
    const x=p.x+dx,s=p.s+ds,skew=sin(i*1.7)*.154;
    const locate=(u,v)=>[x+w*(u-.5)+(v-.5)*skew,s+(v-.5)*d-(u-.5)*.34];
    b.patch(x,-s,10,12,[0x60673a,0x899146,0x656732,0x83643a][i%4],(u,v)=>{
      const [tx,ts]=locate(u,v);
      const edge=u*v*(1-u)*(1-v)===0;
      const level=ground(tx,ts);
      return [tx,level+(edge?.101:.039),-ts,edge?1.16:.91+.14*cos(u*PI*10)+.048*cos(9*v)];
    });
    for(let j=0;j<6;j++){
      if(random()<.16)continue;
      const [tx,ts]=locate((j%2)*.51+.23+random()*.13,Math.floor(j/2)*.328+.12+random()*.09);
      if(onRoad(reserve,tx,ts,.76)||Math.abs(channel(tx-p.x)-ts)<1.35)continue;
      if(hypot(tx-p.x,ts-p.s)<3.9)continue;
      orchardPalm(b,ground,tx,ts,1.78+random()*1.291);
    }
  }
}

function madinahQuarter(b,ground,p){
  // Broken lips and shaded craters at the northern end of Harrat Rahat.
  // Their skirts sample the terrain mesh and stay west of the arrival road.
  for(const [dx,ds,r,h] of [[-11.76,-6.11,6.29,3.67],[-6.21,-13.33,3.79,2.23]]){
    const x=p.x+dx,s=p.s+ds,crest=ground(x,s)+h;
    b.relief(x,-s,30,9,0x42393a,(u,v)=>{
      const a=u*2*PI,broken=cos(7*a)+.45*sin(11*a);
      const ridge=.43+.049*cos(4*a);
      const t=(1-v)*(1+.092*broken);
      const tx=x+r*t*sin(a),ts=s-r*t*cos(a);
      const cap=crest+h*(.054*broken+.14*sin(a)-.28*Math.max(0,cos(a+.28))**12);
      const end=ground(tx,ts)-.78;
      const y=v<ridge?end+(cap-end)*v/ridge:cap-.67*h*(v-ridge)/(1-ridge);
      return [tx,v===1?crest-.68*h:y,-ts,.84+.116*broken+(v<ridge?.21:-.35)];
    });
  }
  // Two level courts on the slope leave the southern approach road open.
  const x=p.x+8.81,front=p.s+5.11,court=p.s+10.52;
  const terrace=(s,d)=>{
    const {low,high}=site(ground,x,s,12.46,d);
    const drop=high-low+.53;
    b.box(x,high+.048-drop*.5,-s,12.31,drop+.21,d,0xb48f67);
    b.box(x,high+.21,-s,12.49,.177,d+.08,0xe9d7b2);
    return high+.298;
  };
  const south=terrace(front,4.95),north=terrace(court,5.91);
  b.group(x,south,-front,0,()=>{
    b.box(0,1,0,11.63,2.12,4.38,0xd3b38e);
    b.box(0,2.12,0,11.81,.15,4.46,lime);
    for(let j=-5;j<=5;j++){
      b.box(j,.83,2.21,.637,1.43,.067,0x805d44);
      b.glow(j,1.41,2.29,.87,honey);
    }
    b.cyl(1.98,2.41,.13,1.496,1.496,.728,lime,20);
    b.patch(1.98,.13,24,10,0x1f805d,(u,v)=>{
      const a=2*PI*u,r=1.53*cos(v*PI*.5)*(1-.035*cos(a*12));
      return [1.98+r*sin(a),2.76+1.886*sin(PI*.5*v),.13+r*cos(a),.67+.28*v+.064*cos(12*a)];
    });
    b.cyl(1.98,4.945,.13,.021,.108,.716,honey,7);
    for(let j=-4;j<=0;j++)for(const k of [-1,1])b.rock(j,2.187,k*.86,.449,.41,.449,0xf1e6d1);
  });
  for(const f of [-1,1]){
    b.group(x+5.54*f,south,-front+1.96,0,()=>minaret(b,0,0,9.12,lime));
    b.group(x+5.54*f,north,-court,0,()=>{
      minaret(b,0,2.44,9.12,lime);
      minaret(b,0,-2.56,9.12,lime);
    });
  }
  for(let j=-1;j<=1;j++)for(const f of [-1,1]){
    const tx=x+j*3.04,z=-court+1.36*f;
    b.cyl(tx,north+.844,z,.104,.167,1.83,0xdcad75,6);
    b.patch(tx,z,8,8,pearl,(u,v)=>{
      const dx=u*2-1,dz=1-v*2;
      const fold=Math.max(Math.abs(dx),Math.abs(dz));
      return [tx+dx*1.412,north+1.77+.521*fold-.263*dx*dx*dz*dz,z+dz*1.262,.97-.14*Math.abs(dx*dz)];
    });
    b.glow(tx,north+1.35,z+.74,1.08,honey);
  }
}

function runway(x,s) {
  const u = x-places.ahsa.x, v = s-places.ahsa.s;
  return (x-places.asir.x)**2 + (s-places.asir.s)**2 < 144 || u*u + v*v < 256 ||
    (u>0 && v>0 && Math.abs(u-v)<10 && u+v<86);
}

// Route each strip along the lower-gradient side of the valley. This runs
// once in the chart worker. Water, steep crossfall and large side steps cost
// more than a gentle departure from the hand-drawn alignment.
function roadTrace(ground,from,to,bend) {
  const terminus=id=>{
    const p=places[id];
    if(id==='jazan')return {x:p.x+11.5,s:p.s-2.9};
    if(id==='jeddah')return {x:p.x+12.4,s:p.s-2.24};
    if(id==='eastern')return {x:p.x-14.7,s:p.s+2.33};
    return p;
  };
  const a=terminus(from),end=terminus(to);
  const dx=end.x-a.x,ds=end.s-a.s,length=hypot(dx,ds);
  const steps=Math.ceil(length/2.44), bank=[];
  for(let i=0;i<=steps;i++){
    const t=i/steps, centre=(bend+4.1*sin(11*t+dx)+1.52*cos(23*t))*sin(PI*t);
    const row=[];
    const spread=i===0||i===steps?0:7;
    for(let j=-spread;j<=spread;j++){
      const offset=centre+j*1.61;
      const x=a.x+dx*t-ds*offset/length, s=a.s+ds*t+dx*offset/length;
      const y=ground(x,s), high=ground(x+.59*ds/length,s-.59*dx/length);
      const low=ground(x-.59*ds/length,s+.59*dx/length);
      const cost=(Math.min(low,high,y)<.02?1e4:0)+Math.abs(high-low)*.74+j*j*.015;
      let best=i?Infinity:cost,prev;
      if(i)for(const v of bank[i-1]){
        if(Math.abs(v.j-j)>2)continue;
        const rise=Math.abs(y-v.y),grade=rise/hypot(x-v.x,s-v.s);
        const candidate=v.cost+cost+grade*grade*6.7+rise*.41+(v.j-j)**2*.16;
        if(candidate<best){best=candidate;prev=v;}
      }
      row.push({x,s,y,j,cost:best,prev});
    }
    bank.push(row);
  }
  const path=[];
  for(let node=bank.at(-1)[0];node;node=node.prev)path.push(node);
  path.reverse();
  return path.map((v,i)=>{
    if(!i||i===steps)return v;
    const a=path[i-1],b=path[i+1],x=(a.x+b.x+2*v.x)*.25,s=(a.s+b.s+2*v.s)*.25;
    return ground(x,s)>.02?{x,s}:v;
  });
}

function roads(b,ground,reserve) {
  // Intercity roads and the flight itinerary have different purposes.

  const paths = [
    ['jazan','asir',5], ['asir','najran',-9], ['asir','baha',10], ['baha','jeddah',-7],
    ['baha','najd',-24], ['jeddah','madinah',-18], ['madinah','alula',-8],
    ['madinah','qassim',-16], ['alula','tabuk',8], ['alula','hail',7],
    ['tabuk','jawf',-14], ['jawf','north',3], ['north','hail',6], ['jawf','hail',14],
    ['hail','qassim',-11], ['qassim','najd',9], ['najd','eastern',14],
    ['najd','ahsa',-12], ['eastern','ahsa',-6],
  ];
  const lanes=[];
  for(const [from,to,bend] of paths){
    const path=roadTrace(ground,from,to,bend);
    const mountain=places[from].s< -240||places[to].s< -240;
    const cuts=mountain?4:2, half=mountain?.222:.32;
    let previous,lane;
    for(let i=0;i<path.length-1;i++){
      const a=path[i],c=path[i+1],next=path[i+2]||c;
      const before=path[i-1]||a;
      for(let j=0;j<cuts;j++){
        const t=j/cuts;
        const x=a.x+(c.x-a.x)*t, s=a.s+(c.s-a.s)*t;
        const dx=(c.x-before.x)*(1-t)+(next.x-a.x)*t;
        const ds=(c.s-before.s)*(1-t)+(next.s-a.s)*t;
        const norm=half/hypot(dx,ds), wx=ds*norm, wz=dx*norm;
        const left=ground(x+wx,s-wz),right=ground(x-wx,s+wz);
        if(Math.min(left,right,ground(x,s))<.012||runway(x,s)){
          previous=null;
          continue;
        }
        const l=[x+wx,left+.063,-s+wz],r=[x-wx,right+.063,-s-wz];
        // Buttress the downhill edge of each mountain cut against the
        // rendered triangles. Split traffic lanes wherever the trace breaks.
        if(previous) {
          b.quad(previous.l,previous.r,r,l,0x363239);
          if(mountain&&Math.abs(left-right)>.068){
            const u=left<right?previous.l:previous.r,v=left<right?l:r;
            b.quad(u,v,[v[0],v[1]-.46,v[2]],[u[0],u[1]-.46,u[2]],0x706150);
          }
        }else {lane=[];lanes.push(lane);}
        previous={l,r};
        reserve.add(2048*Math.round(s)+Math.round(x));
        if(j)continue;
        lane.push([x,(l[1]+r[1])*.5,-s]);
        if(b.rand()>.28)b.glow(l[0],l[1]+.113,l[2],.36+b.rand()*.67,i%7?amber:honey);
        if(i%15===3)b.glow(r[0],r[1]+.19,r[2],1.08,pearl);
      }
    }
  }
  return lanes.filter(lane=>lane.length>7);
}

function onRoad(reserve,x,s,r) {
  const step=Math.ceil(r);
  for(let i=-step;i<=step;i++)for(let j=-step;j<=step;j++){
    if(reserve.has(2048*(Math.round(s)+j)+Math.round(x)+i))return true;
  }
  return false;
}

function inland(b,ground,p,at,palm) {
  if (p.id==='alula') {
    at(-4.8,8.7,()=>archedRock(b),-.27);
    for(const side of [-1,1])valleyWall(b,ground,p,side,false);
    for(let i=0;i<18;i++){
      const z=-14+1.22*i;
      palm(4.52+b.rand()*2.13,z,2.43+b.rand());
      if(i%2)palm(8.13+b.rand()*1.71,z-.25,1.46+b.rand()*.91);
    }
    for(let i=0;i<10;i++){
      const x=p.x-4.85-(i%2)*2.66,s=p.s-12.64+Math.floor(i/2)*2.88;
      const {low,high}=site(ground,x,s,2.37,2.39,.22);
      const drop=high-low+.29;
      b.group(x,high,-s,.22,()=>{
        b.box(0,-drop*.5,0,2.27,drop+.16,2.33,stone);
        const h=1.23+.46*(i%3);
        b.box(0,h*.5,0,2.14,h,2.19,i%2?0xae754b:0x916042);
        b.box(0,h,0,2.27,.111,2.34,0xb98556);
        b.box(0,h+.062,0,1.91,.043,1.94,0x734b34);
        b.box(1.07,h*.51,-.27,.087,h*.84,.47,wood);
        b.glow(1.18,h*.73,.44,.78,honey);
      });
    }

  } else if (p.id==='tabuk') {
    hejazStation(b,ground,p);
  } else if (p.id==='jawf') {
    jawfCitadel(b,ground,p);
  } else if (p.id==='hail') {
    at(9,-5,()=>{
      b.relief(0,0,32,9,0x745646,(u,v)=>{
        const a=u*2*PI;
        const shoulder=1+.071*sin(5*a+v)+.043*cos(12*a+2*v);
        const k=v===1?0:(1-.26*v)*shoulder;
        const shape=t=>Math.sign(t)*Math.abs(t)**.65;
        return [8.53*shape(cos(a))*k,-1.84+4.87*Math.min(1,v*1.18)+.066*sin(a*7),
          5.23*shape(sin(a))*k,.66+.31*v+.07*cos(7*a)];
      });
      b.group(0,2.72,0,0,()=>{
        battlement(b,3.45,11,5.65,sand);
        b.group(-3.63,0,1.24,0,()=>battlement(b,5.95,3.31,3.65,clay));
      });
    },.34);
    valleyWall(b,ground,p,-1,true);
    for(let j=0;j<15;j++)palm(-3.19-(j%3)*3.2,Math.floor(j/3)*3.59-3,2.31+b.rand()*1.91);
  } else if (p.id==='north') {
    caravanStop(b,ground,p);
  } else if (p.id==='qassim') {
    dateMarket(b,ground,p);
  } else if (p.id==='najd') {
    at(-10,8,()=>skyline(b),-.57);
    for (let i=-3; i<=3; i++) {
      at(7+b.rand()*4,i*4.53,()=>{
        const h = 4+b.rand()*5;
        b.box(0,h*.5-.55,0,2.83,h+1.1,2.9,0x536583);
        for (let j=1; j<h; j+=1.47) b.box(0,j,0,2.96,.139,3.02,0x9baabb);
        b.glow(0,h+.31,0,1.82,i%2 ? blue : pearl);
      },.29);
    }
  } else if (p.id==='eastern') {
    harbor(b,p,ground);
  }
}

// Jazan's coastal plain carries irrigated plots inland of the port. Break
// the fields along gullies, keep the circular thatched homes on dry soil,
// and pitch the individual field strips to the same slopes as the town.
function tihamah(b,ground,p,atShore) {
  const paint=[0x535a35,0x7b733e,0x445432,0x6c733e];
  for(let i=-2;i<=2;i++){
    const s=p.s+5.21+i*2.35;
    const edge=atShore(s);
    if(edge===undefined)continue;
    const x=edge+7.37+1.55*sin(i*1.9);
    const {low,high}=site(ground,x,s,1.78,1.78);
    if(low<.017||high-low>.55)continue;
    b.group(x,high,-s,-1.28+.27*sin(3*i),()=>{
      const r=.659+.084*cos(i*3.6);
      b.cyl(0,-.362,0,r,r*1.18,.839,0x68543d,12);
      thatchedHut(b,1.12+.193*cos(2.55*i),r);
    });
    const y=ground(x+1.36,s-.84);
    if(y>.025)datePalm(b,x+1.36,y,-s+.84,1.49+b.rand()*.87);
  }
  for(let field=0;field<9;field++){
    const cx=p.x+10.34+(field%3)*3.12, cs=p.s+5.72+Math.floor(field/3)*5.34;
    const {low,high}=site(ground,cx,cs,3.16,5.38);
    if(low<=.06||high-low>1.31)continue;
    const point=(i,j)=>{
      const x=cx+i*.65+j*.069, s=cs+j*.81-i*.066;
      return [x,ground(x,s)+.053,-s];
    };
    for(let i=-2;i<2;i++){
      for(let j=-3;j<3;j++){
        const a=point(i,j),c=point(i,j+1);
        b.quad(a,point(i+1,j),point(i+1,j+1),c,paint[(i+field+5)%4]);
        if(i===-2)b.beam(a,c,.046,0xb39a67,4);
      }
    }
    for(let j=-2;j<=2;j+=2){
      const [x,y,z]=point(2,j);
      if(field%3===0)datePalm(b,x,y,z,1.12+b.rand()*.71);
      else if(field%2){
        b.beam([x,y-.17,z],[x,y+.47,z],.06,wood,4,.046);
        b.rock(x,y+.51,z,.39,.34,.41,green,0,j);
      }
    }
  }
}

// The chart uses the same static-buffer transfer path as a district. Only
// the main thread acquires texture bindings and creates the moving elements.
export function buildAirChart(materials) {
  const basin=new T.Group();
  const {sample:ground,illuminate}=terrain(basin,materials.airGround);
  const b=new Scenery(0,materials,1847,128);
  const reserve=new Set();
  const lanes=roads(b,ground,reserve);
  // A change of slope can reject a plot. Start each settlement from its
  // own saved sequence so that a new farm never reshuffles distant towns.
  const plans={asir:383193698,jazan:1856435859,najran:1325474323,baha:2923996209,
    jeddah:1002441809,sea:1423276501,madinah:1423276501,alula:4021946044,
    tabuk:3037585979,jawf:658393409,north:4040032686,hail:153360592,
    qassim:1162873649,najd:4027460187,eastern:2484074074,ahsa:1829947318};
  const quarters=[];
  for(const place of route) {
    b.rand=randomSeed(plans[place.id]);
    const plots=[];
    cityBlocks(b,ground,place,reserve,plots);
    landmark(b,ground,place);
    if(place.id==='najran')wadiPlots(b,ground,place,reserve);
    if(plots.length)quarters.push({place,plots});
  }
  b.rand=randomSeed(3951997063);
  hillsideLights(b,ground);
  // Local streets join only accepted building plots. City lighting includes
  // the shop fronts, but the highway and receiving glove stay unobstructed.
  const reserved=(x,s,r)=>onRoad(reserve,x,s,r)||runway(x,s);
  for(const {place,plots} of quarters) {
    const dir=place.id==='eastern'?1:place.id==='jeddah'?-1:0;
    const bank=dir?corniche(ground,place,dir):undefined;
    streetGrid(b,ground,place,plots,bank,reserved);
  }
  illuminate(b.lamps);
  const root=b.finish();
  root.position.set(0,0,0);
  for(const mesh of root.children)mesh.castShadow=mesh.receiveShadow=false;
  root.add(basin);
  return {root,lights:b.lamps,lanes};
}

function passingLights(scene,bulbs,lanes) {
  // Keep vehicles on the sampled road bed, even along the steep coastal
  // switchbacks. A lane is split wherever the road enters a settlement.
  const pairs=new T.InstancedMesh(bulbs.geometry,bulbs.material,lanes.length*4);
  const matrix=new T.Matrix4(),white=new T.Color(0xfff4d8),red=new T.Color(0xff6340);
  pairs.frustumCulled=false;
  pairs.renderOrder=3;
  scene.add(pairs);
  for(let i=0;i<lanes.length*4;i++)pairs.setColorAt(i,i%2?red:white);
  return (f,reduced,tier)=>{
    pairs.visible=!reduced&&tier>=2;
    if(!pairs.visible)return;
    let count=0;
    for(let i=0;i<lanes.length;i++){
      const pts=lanes[i], length=pts.length-1;
      for(let k=0;k<(tier===3?2:1);k++){
        const direction=k?-1:1;
        const t=(f.time*(.74+(i%5)*.097)+(length*(.13+.24*k+i*.297)))%length;
        const u=k?length-t: t, j=Math.min(length-1,Math.floor(u));
        const a=pts[j],b=pts[j+1],x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
        const px=a[0]+x*(u-j)-z*direction*.066,pz=a[2]+z*(u-j)+x*direction*.066;
        if((px-f.x)**2+(pz+f.s)**2>63000)continue;
        const fade=Math.min(t,length-t,1);
        for(let side=1;side>=-1;side-=2){
          const d=direction*side*.085;
          const size=(side===1?.91:.59)*fade;
          matrix.makeScale(size,size*.53,size).setPosition(px+d*x,a[1]+(u-j+d)*y+.22,pz+d*z);
          pairs.setMatrixAt(count++,matrix);
        }
      }
    }
    pairs.count=count;
    pairs.instanceMatrix.needsUpdate=true;
  };
}

export function createAirLand(scene,materials,loadChart) {
  const soil=airGround(materials.maps);
  const active={...materials,solid:roofscape(materials.maps),airGround:soil};
  const {root,lights,lanes}=loadChart?loadChart(active):buildAirChart(active);
  const clip=clipDistant(root,soil);
  const time=moonWater(scene,materials.maps);
  const traffic=passingLights(scene,cityLights(scene,materials.halo,lights),lanes);
  scene.add(root);
  return (flight,reduced,tier)=>{
    clip(flight.x,-flight.s,tier===0?296:tier===1?414:Infinity);
    soil.userData.density.value=scene.fog.density;
    if(!reduced)time.value=soil.userData.wind.value=flight.time;
    traffic(flight,reduced,tier);
  };
}

function landmark(b,ground,p) {
  const at = (dx,ds,fn,yaw=0) => {
    const x = p.x+dx, s = p.s+ds, y=ground(x,s);
    if(y>0)b.group(x,y,-s,yaw,fn);
  };
  const palm = (dx,ds,h) => {
    const x = p.x+dx, s = p.s+ds;
    if (!runway(x,s) && ground(x,s)>0) datePalm(b,x,ground(x,s),-s,h);
  };
  if (p.id==='asir' || p.id==='baha') {
    const launch = p.id==='asir';
    if (launch) launchDeck(b,p,ground);
    terraces(b,ground,p);
    mountainQuarter(b,ground,p,launch);

    for (let j=0; j<27; j++) {
      const angle = j*2.4, r = 18 + b.rand()*14;
      const x = p.x+cos(angle)*r, s = p.s+sin(angle)*r;
      if (x>p.x || (launch && Math.abs(x-p.x)<10 && s<p.s)) continue;
      if(ground(x,s)>.41)juniper(b,x,ground(x,s),-s,2+b.rand()*2.1);
    }
  } else if (p.id==='ahsa') {
    grove(b,ground,p);

  } else if (p.id==='jazan') {
    const atShore=harbor(b,p,ground);
    tihamah(b,ground,p,atShore);

  } else if (p.id==='najran') {
    valleyHouses(b,ground,p);
  } else if (p.id==='jeddah') {
    const atShore=harbor(b,p,ground);
    // The second line of houses faces the port across an irregular lane.
    for(let i=-3;i<=3;i++){
      const s=p.s+i*3.81;
      const edge=atShore(s);
      if(edge===undefined)continue;
      const x=edge+9.21+.25*sin(i*2.8),yaw=-PI*.5+.084*cos(i);
      const {low,high}=site(ground,x,s,3.34,3.81,yaw);
      if(low<=.012||high-low>1.52)continue;
      b.group(x,high,-s,yaw,()=>{
        const depth=high-low+.28;
        b.box(0,-depth*.5,0,3.23,depth+.018,3.28,0x8c7864);
        if(i===1)minaret(b,0,0,8.67,lime);
        else roshan(b,4.45+2.43*b.rand(),3.04,3.18,i%2?0xcdb59b:0xe2caa2);
      });
    }

  } else if (p.id==='sea') {
    for (let j=0; j<9; j++) {
      const x = p.x+sin(j*2.4)*(8+j*1.78), s = p.s+cos(j*2.4)*(8+j*1.78);
      moor(b,ground,x,s,.19+j*.13);
    }
  } else if (p.id==='madinah') {
    madinahQuarter(b,ground,p);
  } else inland(b,ground,p,at,palm);
}
