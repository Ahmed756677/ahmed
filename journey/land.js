import * as T from './vendor/three.js';
import { places, stops, spacing, smooth, mix, terrainY, canalX, pathX, seaStart, seaEnd, lastStep, gulfCenter, randomSeed } from './places.js';
import { contourNormal, surfaceTrace } from './weathering.js';
import { placeFinds } from './finds.js';
import { tuft } from './groves.js';
import { Scenery } from './scenery.js';
import { courtyardShade } from './courtyard.js';
import { buildNajd, buildJeddah } from './old-towns.js';
import { buildAlUla, buildAsir } from './highlands.js';
import { buildOasis } from './oasis.js';
import { buildSea, waterColumn } from './coast.js';
import { buildEastern } from './eastern.js';
import { buildHail } from './hail.js';

const designs = {
  ahsa:buildOasis, eastern:buildEastern, najd:buildNajd, hail:buildHail,
  alula:buildAlUla, jeddah:buildJeddah, sea:buildSea, asir:buildAsir,
};
const soils = places.map(p=>new T.Color(p.sand));
const paths = places.map(p=>new T.Color(p.path));
const garden = new T.Color(0x675d37);
const coastRock=new T.Color(0x705445),coastBank=new T.Color(0x867960);
const step = spacing / 2;

function soil(x,s,out) {
  const i = Math.max(0,Math.min(places.length-2,Math.floor(s/spacing)));
  const t = smooth(i*spacing+49,(i+1)*spacing-49,s);
  const distance=Math.abs(x - pathX(s));
  out.copy(soils[i]).lerp(soils[i+1],t);
  if (s<63) {
    const green = (1-smooth(35,66,s)) * smooth(1.9,4.3,distance);
    const gardenNoise = Math.sin(x*1.15+s*.55)*.28 + Math.sin(s*.87)*.23;
    out.lerp(garden,Math.min(1,green*(.78+gardenNoise)));
  }
  // A wadi bed braids around patches of harder gravel. Follow the
  // compressed trail through the bends without moving interactive objects.
  const catchment=smooth(1.2,2.25,i+t)*smooth(4.88,4.23,i+t);
  const pulse=.36*Math.sin(s*.52-.13*x)+.48*Math.sin(s*.19+.73);
  const track=Math.abs(x-pathX(s)+pulse*(.25+catchment*.69));
  const worn = (1-smooth(.64,2.13+.39*Math.sin(s*.32)+.36*pulse,track)) * (1-smooth(lastStep-7,lastStep+2,s));
  out.lerp(paths[i],worn*(1-t)).lerp(paths[i+1],worn*t);
  if(catchment>0){
    const fan=smooth(.58,4.39,track+.8*pulse);
    const rubble=.47+.18*Math.cos(.53*x+s*.36)+.244*Math.sin(.91*x-.48*s+.68*Math.sin(.8*x));
    out.multiplyScalar(1-catchment*fan*rubble*.53);
  }
  if(s>seaEnd&&s<seaEnd+64){
    const wet=1-smooth(.4,4.65,s-seaEnd);
    const cut=smooth(14,32,s-seaEnd)*smooth(71,52,s-seaEnd)*smooth(1.75,4.9,distance);
    out.lerp(soils[stops.hail],cut*.93);
    out.lerp(garden,.57*smooth(2.1,7,distance)*smooth(34,62,s-seaEnd));
    out.multiplyScalar(1-.31*wet);
  }
  if (s>seaEnd+23) {
    const rise=smooth(2.2,5.1,distance);
    const wave=Math.sin(.88*x-.72*s+Math.cos(x*1.74))+.61*Math.cos(x*.39+s*.7);
    const outcrop=smooth(.12,1.36,wave)*rise;
    out.lerp(soils[stops.najd],outcrop*.36);
    out.multiplyScalar(1-rise*(.14+.157*Math.sin(x*.34+s*.49)));
  }
  if(s>seaEnd+9 && s<seaEnd+87) {
    const bank=smooth(9,29,s-seaEnd)*smooth(87,62,s-seaEnd)*smooth(2.8,10,distance);
    const slope=Math.abs(Math.sin(.191*x+.127*s+.61*Math.sin(s*.43-x*.31)));
    out.lerp(coastBank,bank*.78).lerp(coastRock,bank*(.32+slope*.55));
    out.multiplyScalar(1-bank*(.137+.217*Math.cos(.7*x-.37*s)));
  }
  if(s>lastStep+7){
    const y=terrainY(x,s);
    out.lerp(garden, (.36+.37*smooth(0,24,y))*smooth(lastStep+7,lastStep+26,s));
    out.multiplyScalar(.49+smooth(-12,22,y)*.39);
  }
  const variation = 1+.047*Math.sin(x*.78+s*1.55)+.029*Math.sin(x*3.22-s*.43) + .038*Math.sin(s*.43);
  return out.multiplyScalar(variation);
}

function terrain(index, material) {
  // A shared cross section keeps adjoining terrain meshes watertight.
  // Beyond the villages, a two to four metre grid resolves the sampled hills.
  const root = new T.Group();
  // The docks, trees and the first pass arrive in the same worker packet.
  // Ownership follows the landing zone even though the skiff disembarks
  // before the climb. A map jump can never draw trees above missing ground.
  const landing=seaEnd+71;
  const start=index===stops.asir?landing:index*spacing-step-(index===0?105:0);
  const end=index===stops.sea?landing:index*spacing+step+(index===stops.asir?105:0);
  const columns = [-186,-178,-171,-164,-158,-153];
  for(let x=-148;x< -44;x+=2.6)columns.push(x);
  const left=columns.slice();
  columns.push(-43,-39,-35,-31,-27,-23,-19,-16,-14,-12);
  for(let i=-27;i<=27;i++)columns.push(i*.425);
  columns.push(6,6.72,12,14,16,19,23,27,31,35,39,43,...left.map(x=>-x));
  columns.sort((a,b)=>a-b);
  // Resolve cross-valley channels under the acacia belt. Subdividing
  // whole spans preserves the exact joins of consecutive district meshes.
  const refined=[];
  for(let c=1;c<columns.length;c++){
    const x=columns[c-1],next=columns[c];
    if(Math.abs(x)>68)continue;
    const n=Math.ceil((next-x)/1.05);
    for(let j=1;j<n;j++)refined.push(mix(x,next,j/n));
  }
  columns.push(...refined);
  columns.sort((a,b)=>a-b);
  const count=columns.length;
  const lines = [];
  for(let s=start;s<end;s+=index===0?1:s>seaEnd&&s<seaEnd+81?.741:index>=stops.sea?1.18:2) lines.push(s);
  lines.push(end);
  // Preserve the lip of both shores. A two-metre triangle across the water
  // boundary used to leave the traveller above the last strip of beach.
  for(const shore of [seaStart,seaEnd]){
    if(shore<=start||shore>=end)continue;
    for(const d of [-.32,-.055,.055,.32])lines.push(shore+d);
    lines.sort((a,b)=>a-b);
  }
  const indices=[],xyz=[],rgb=[],uv=[];
  const tint = new T.Color();
  for (let row=0; row<lines.length; row++) {
    const s=lines[row];
    for (let col=0;col<count;col++) {
      const x = columns[col];
      xyz.push(x,terrainY(x,s),-s);
      uv.push(x*.155,s*.155);
      soil(x,s,tint);
      rgb.push(tint.r,tint.g,tint.b);
      if (row && col) {
        const k=row*count+col;
        indices.push(k-count-1,k-count,k,k-count-1,k,k-1);
      }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.computeVertexNormals();
  const surface = new T.Mesh(geometry,material);
  surface.receiveShadow=true;
  root.add(surface);
  return root;
}

export function makeGroundMaterial(maps) {
  const {texture,positionWorld:p,attribute,uniform,vec2,mix:blend,smoothstep}=T.TSL;
  const color=attribute('color','vec3');
  const grit=texture(maps.trail,p.xz.mul(.321)).r;
  const soil=texture(maps.earth,vec2(p.x.mul(.112).add(p.z.mul(.074)),p.z.mul(.112).sub(p.x.mul(.074)))).r;
  const fine=texture(maps.sand,p.xz.mul(.42)).r;
  const wear=smoothstep(.27,.80,color.r);
  const strength=uniform(1);
  const dunes=blend(soil.mul(2.65).add(.49),fine.mul(1.8).add(.51),wear);
  const clods=texture(maps.earth,p.xz.mul(.45)).rgb;
  const mottling=texture(maps.sand,p.xz.mul(.064)).r;
  const gravel=grit.mul(3.39).add(.075).mul(mottling.mul(1.37).add(.73));
  // Break up the trail with patches of coarser, darker ground and shallow
  // wind-scoured sand. The margins are irregular at two different scales.
  const drift=texture(maps.trail,vec2(p.x.mul(.126).add(p.z.mul(.011)),
    p.z.mul(.097).add(p.x.mul(.017)))).rg;
  const bank=smoothstep(.18,.295,drift.g.add(clods.g.mul(.26)));
  const damp=blend(soil.mul(1.31).add(.48),mottling.mul(.83).add(.85),bank);
  const variation=blend(dunes,gravel,strength.mul(.71)).mul(clods.g.mul(1.41).add(.827))
    .mul(blend(1,damp,strength.mul(.68)));
  const paved=smoothstep(23,36,p.z.add(stops.jeddah*spacing).abs()).oneMinus()
    .mul(smoothstep(10.1,18,p.x.abs()).oneMinus());
  const setts=texture(maps.setts,p.xz.mul(.291)).rgb;
  // Two metres of fine surface relief around the feet, larger patches of
  // gravel and straw beyond. Reflect within each cell to suppress seams.
  const local=vec2(p.x.mul(.32).add(p.z.mul(.107)),p.z.mul(.32).sub(p.x.mul(.107)));
  const uv=local.mul(.5).add(drift.mul(.055)).fract().mul(2).sub(1).abs().mul(.486);
  const sand=texture(maps.footing,uv.add(vec2(.007,.507))).rgb;
  const highland=smoothstep(seaEnd+50,seaEnd+84,p.z.negate());
  const shore=smoothstep(seaStart-12,seaStart-3,p.z.negate()).mul(smoothstep(seaEnd+2,seaEnd+14,p.z.negate()).oneMinus());
  // Move the verge with the actual centre of the coastal pass. Beyond the
  // overlook all visible earth belongs to the hillside.
  const run=p.z.negate().sub(seaEnd).div(72).clamp();
  const bend=run.mul(Math.PI).sin().pow(2).mul(run.mul(6.28).add(.81).sin().mul(3.49).add(3.64));
  const station=p.z.negate().sub(stops.asir*spacing);
  const crest=smoothstep(1,19,station).mul(-1.85).add(smoothstep(21,39,station).mul(3.27))
    .sub(smoothstep(40,55,station).mul(1.42));
  const verge=p.x.sub(bend).sub(crest).abs().add(soil.mul(1.24)).sub(.615);
  const garden=smoothstep(.9,3.2,verge).max(smoothstep(lastStep-8,lastStep,p.z.negate())).mul(highland);
  const localUv=garden.greaterThan(.002).select(vec2(.007,.007),
    shore.greaterThan(.48).select(vec2(.507,.007),vec2(.507,.507)));
  const top=texture(maps.footing,uv.add(localUv)).rgb;
  const wadi=smoothstep(1.74,5.31,p.x.abs().add(soil.mul(3.32))).mul(bank.mul(.54).add(.169))
    .mul(shore.max(highland).oneMinus());
  const raw=blend(sand.mul(T.TSL.vec3(1.8,2.6,3.95)),top.mul(T.TSL.vec3(2.6,4.28,6.68)),wadi);
  const speckle=blend(variation.clamp(.25,1.42),raw.clamp(.18,1.7),strength.mul(.63));
  // The path is compacted in strips rather than painted a uniform colour.
  // Broad washouts and individual dark grains stay fixed as the camera moves.
  const flint=smoothstep(.042,.165,grit.add(soil.mul(.157))).oneMinus();
  const runoff=smoothstep(.146,.371,drift.r.add(drift.g.mul(.58)).add(mottling.mul(.18)));
  const flakes=flint.mul(.54).oneMinus().mul(runoff.mul(.34).add(.74));
  const footpath=color.mul(speckle).mul(T.TSL.vec3(1,.986,.978))
    .mul(blend(1,flakes,strength.mul(.81)));
  const thatch=blend(T.TSL.vec3(.90,.87,.59),T.TSL.vec3(.55,.85,.63),
    smoothstep(.142,.345,drift.g.add(mottling.mul(.43))));
  const meadow=top.mul(thatch).mul(soil.mul(1.95).add(.437))
    .mul(runoff.mul(.4).add(.69));
  const shingle=top.mul(T.TSL.vec3(.848,.805,.764)).mul(damp);
  const far=smoothstep(lastStep+4,lastStep+33,p.z.negate());
  const slope=blend(meadow,drift.g.mul(T.TSL.vec3(.38,.47,.269)).add(.011),far);
  const native=blend(footpath,blend(shingle,slope,highland),garden.max(shore).mul(.828));
  const floor=blend(native,setts.mul(.89).add(clods.mul(.207)),paved.mul(.85));
  // Compacted sand in the middle, cracks where a shallow flood dried
  // outside it. In the foothills exposed rust-coloured shards replace the
  // windblown sand. Both materials use measured surface normals.
  const along=p.z.negate().div(spacing);
  const desert=smoothstep(1.47,1.83,along).mul(smoothstep(4.19,4.61,along).oneMinus());
  const fan=smoothstep(.58,1.56,along.sub(stops.hail).abs()).oneMinus();
  const lane=verge.add(drift.g.mul(2.98)).sub(.36);
  const ford=smoothstep(.095,.297,drift.r.add(soil.mul(.32)));
  const bankWidth=smoothstep(.41,4.9,lane.add(mottling.mul(1.8)).add(ford.mul(.69)));
  const cut=surfaceTrace(maps,local.mul(.811).add(clods.g.mul(.012)),vec2(.5,0));
  const clay=ford.mul(.66).add(.107).mul(bankWidth.mul(.82).add(.18));
  const dryness=clay.mul(desert.add(garden.mul(.36))).mul(strength);
  const coarse=blend(1,gravel.clamp(.16,1.24),fan.mul(bankWidth).mul(.59));
  const crust=cut.b.mul(2.03).add(.77).clamp(.12,1.52);
  const patch=blend(1,crust,dryness).mul(coarse);
  const mineral=T.TSL.vec3(.78,.824,.873).sub(T.TSL.vec3(.165,.067,.025).mul(fan));
  const road=blend(floor,floor.mul(mineral).mul(patch),desert.mul(.87).add(dryness.mul(.12)));
  const material=new T.MeshStandardNodeMaterial({roughness:.92});
  // Broad contact beneath the saddle stays visible with shadow maps off.
  // The articulated hooves add their own much tighter contact marks.
  const body=uniform(new T.Vector4());
  const d=p.xz.sub(body.xy);
  const side=d.x.mul(body.w).add(d.y.mul(body.z));
  const back=d.y.mul(body.w).sub(d.x.mul(body.z));
  const contact=smoothstep(.04,1.68,side.mul(side).mul(2.21).add(back.mul(back).mul(.65)));
  material.colorNode=road.mul(contact.mul(.41).add(.59));
  material.userData.body=body;
  const gravelHeight=grit.mul(bank.mul(.64).add(.83)).add(drift.r.mul(.52)).add(clods.g.mul(.44));
  const bed=blend(gravelHeight,sand.g.mul(.62).add(top.g.mul(.42)),.57);
  const soilNormal=T.TSL.bumpMap(blend(bed,setts.r,paved),strength.mul(.105));
  const gritNormal=T.TSL.vec3(cut.r.mul(.936).sub(cut.g.mul(.313)),0,cut.g.mul(.936).add(cut.r.mul(.313)));
  material.normalNode=contourNormal(soilNormal,gritNormal,dryness.mul(1.87));
  material.userData.strength=strength;
  return material;
}

// Gravel collects just outside the hoof-worn track. Each patch has a
// windward edge, low grass sheltered by the stones and scattered outliers.
// This stream is separate from the one that positions solid obstacles.
function trackside(b){
  const upland=b.index===stops.asir;
  if(!upland&&![stops.najd,stops.hail,stops.alula].includes(b.index))return;
  const random=randomSeed(1765+b.index*349);
  const stone=upland?[0x817f6a,0xa49476,0x5b5746]:b.index===stops.hail?
    [0x724938,0x79534b,0xa08778]:[0xa35d36,0x814739,0xcd9264];
  const shoots=upland?[0x566526,0x7d9346,0x8c813c]:[0x948350,0x796433,0x777b3d];
  const clusters=upland?176:85;
  for(let i=0;i<clusters;i++){
    const offset=(i%2?1:-1)*(1.68+random()**1.55*11.3);
    const along=random()*84-39;
    const centre=offset+(upland?pathX(stops.asir*spacing-along):0);
    const k=.34+random()*.72;
    const grass=upland||random()<.51;
    if(b.index===stops.najd&&centre< -3&&along> -9&&along<17)continue;
    for(let j=0;j<(upland?8:6);j++){
      const x=centre+(random()-.5)*k*1.31;
      const z=along+(random()-.5)*k*2.65;
      const y=b.ground(x,z),r=k*(.04+random()**3*.13);
      if(grass&&j%3){
        const h=k*(.12+.24*random());
        if(j%2 || i%3){
          const height=h*(.77+.92*random());
          const color=upland?(i%4?0x9a9e4f:0xa79961):(j%2?0xb5a06d:0x9d9958);
          const angle=x+z*.71;
          for(let blade=0;blade<5;blade++){
            const a=angle+blade*2.4,dx=Math.cos(a),dz=Math.sin(a);
            const reach=height*(.27+.62*random());
            const rise=height*(.43+.49*random());
            const spread=height*(.016+.018*random());
            b.tri([x-spread*dz,y-.03,z+spread*dx],[x+spread*dz,y-.03,z-spread*dx],
              [x+reach*dx+.04,y+rise,z+reach*dz],color);
          }
        }else b.leafSpray([x,y+h*.37,z],x+j,.65*h,h*.69,.33,.26,2,shoots[i%3]);
      }else{
        b.rock(x,y-r*.076,z,r,.47*r,.73*r,stone[(i+j)%3],0,j*5.1);
      }
    }
    b.shadow(centre,b.ground(centre,along)+.009,along,.75*k,1.38*k,.24);
  }
}

// Weave the field verge around the actual highland trail. Low clipped
// growth and taller seedheads share the existing leaf batches. No extra
// texture lookup, new material, or changes to the district layout seed.
function fieldVerge(b){
  const r=randomSeed(963583);
  const herbs=[0x697e37,0x949746,0x9d9349,0x6e8241,0x546f36,0x807531];
  const stones=[0x756e60,0x625747,0x594638,0x887768];
  for(let i=0;i<1560;i++){
    const z=-56+r()*96;
    const across=pathX(stops.asir*spacing-z);
    const sign=i%2?1:-1;
    const bend=.39*Math.cos(z*.49)+.27*Math.sin(z*.83+.25*sign);
    const away=1.29+r()**1.3*9.1;
    const x=across+sign*(away+bend);
    // Keep the painted reception shelter, chime, store and hive table
    // clear. The lower slopes run all the way into the cultivated fields.
    if((x>1.56&&x<10&&z> -4.3&&z<5.41)||(x>5.7&&z< -5&&z> -30)||
       (x< -5.7&&z> -3.5&&z<8.7)||(z>9.8&&z<12.4&&x>6&&x<8.1))continue;
    const cloud=.5+.21*Math.sin(x*.94-z*.47)+.23*Math.sin(.67*z+.36*x)+.1*Math.sin(3.16*x);
    const stand=smooth(1.01,3.52,away);
    const height=(.081+.174*stand+.031*r())*(.63+.87*cloud);
    if(cloud<.28&&r()<.74)continue;
    const count=(i%4===0?3:2);
    for(let j=0;j<count;j++){
      const px=x+.66*(r()-.5),pz=z+1.48*(r()-.5),y=b.ground(px,pz);
      const h=height*(.56+.81*r());
      const color=herbs[Math.floor(r()*herbs.length)];
      tuft(b,px,y-.007,pz,h,color,(i+j)%6===0?2:j===0&&i%4===0?3:0,r);
    }
    if(i%11===0){
      const a=height*(.24+.69*r());
      b.stone(x,b.ground(x,z)-.024,z,a*1.17,.61*a,.88*a,stones[i%4],0,r()*9.8);
    }
  }
}

// Small-scale breaks in the trodden ground. Wind piles chaff in the
// outside curves. The firmer centre is more sparsely strewn. Build these
// into the street's ordinary stone batch, never into the obstacle list.
function trailFragments(b) {
  const garden=b.index===0;
  const vale=b.index===stops.alula;
  const south=b.index===stops.asir;
  if(!garden&&!vale&&!south&&b.index!==stops.hail&&b.index!==stops.najd)return;
  const r=randomSeed(541830+641*b.index);
  const dry=vale?[0x8a4b2d,0xa75732,0x783e25,0xb87f51]:south?
    [0x544438,0x886e50,0x79654b,0xa08765]:[0x75523b,0xb5966d,0x916d49,0x996744];
  for(let i=0;i<(garden?292:190);i++){
    const z=r()*91-44, base=b.index*spacing-z;
    const side=i%2?1:-1;
    const x=pathX(base)+side*(.43+Math.pow(r(),.71)*3.08);
    const oldLeaf=(garden||vale)&&r()<.38&&Math.abs(x)>1.05;
    const sweep=.37+.91*r();
    for(let j=0;j<6;j++){
      const reach=j===0?0:r()**2*sweep;
      const q=z+reach*Math.sin(i*.89+j*.3);
      const px=x+reach*.61*Math.cos(i*.89+j*.3);
      if(garden&&Math.abs(px-canalX(-q))<2.03)continue;
      const py=b.ground(px,q);
      const size=(.007+.030*r()**2)*(j===0?1.29:.84);
      const theta=.48*i+.38*r()+.65*j;
      if(oldLeaf&&j<3){
        const hue=[0xb28a4b,0x997337,0x84673c,0x948342][(i+j)%4];
        const span=(.039+.156*r())*(j===0?1.34:.74);
        const dx=span*Math.sin(theta),dz=span*Math.cos(theta);
        const x0=px-dx*.53,z0=q-dz*.53;
        const x1=px+dx*.61,z1=q+dz*.61;
        const p0=[x0,b.ground(x0,z0)+.006,z0];
        const p1=[x1,b.ground(x1,z1)+.006,z1];
        const rib=[px,py+.008+r()*.017,q];
        for(const n of [-1,1]) {
          const tip=[px+n*dz*.058,py+.006,q-n*dx*.058];
          b.tri(p0,tip,rib,hue);
          b.tri(p1,rib,tip,hue);
        }
      }else{
        const tip=[px+.34*size,py+(.29+r()*.39)*size,q];
        let prior;
        for(let k=0;k<=5;k++){
          const angle=theta+k*1.256637;
          const foot=[px+Math.sin(angle)*size,py-size*.13,q+Math.cos(angle)*size*.75];
          if(prior)b.tri(prior,foot,tip,dry[(i+j)%4]);
          prior=foot;
        }
      }
    }
  }
}

function edges(b) {
  const r=b.rand;
  const index=b.index;
  const desert=index<=stops.jeddah;
  const count = desert? 520 : 340;
  for(let j=0;j<count;j++) {
    const z=r()*spacing-step;
    const s=index*spacing-z;
    if(s>seaStart-1&&s<seaEnd+1 || s>lastStep+1 || index===stops.eastern && Math.abs(z)<68) continue;
    const u=r();
    const x=pathX(s)+(j%2?1:-1)*(.75 + u*u*18);
    if(index===0 && x<0 && Math.abs(x-canalX(s))<2) continue;
    const y=b.ground(x,z);
    const size=.026+r()**4*.113;
    const pebble = index===stops.asir ? [0x8e805a,0x92796a,0xbda16e] : [0xe2bb8d,0xc2895c,0xa4704e,0xf9cf93];
    if(u<.32 || r()<.39) {
      b.rock(x,y-.006,z,size,.48*size,size*.68,pebble[j%pebble.length],0,j*1.5);
    } else if (index!==stops.jeddah || Math.abs(z)>39) {
      const h=.07+r()**2*(index===stops.asir?.72:.42);
      const paint = index===0 || index===stops.asir ? [0x8d9d41,0x7b943d,0xafad4c] : [0xb09343,0xd5ad53,0x8e8941];
      b.grass(x,y-.035,z,h,paint[j%3]);
    }
  }
  // Guide the eye from one settlement to the next with little wayside beacons.
  for(const z of [-78,-60,-42,42,60,78]) {
    const s=index*spacing-z;
    if(s>seaStart-1&&s<seaEnd+1 || s>lastStep || s< -61 || index===stops.eastern && Math.abs(z)<68) continue;
    const x=pathX(s)+2.25, y=b.ground(x,z);
    b.cyl(x,y+.4,z,.061,.095,.86,0x6b412b,7);
    b.box(x,y+.91,z,.19,.25,.19,0xffc35d);
    b.cyl(x,y+1.1,z,.03,.219,.14,0x75503c,6);
    b.glow(x,y+.91,z,.96,0xffb343);
  }
  if(index===stops.sea)coastalPass(b);
  if(index===stops.asir)backcountry(b);
}

// Acacia and loose scree follow the eroded escarpment above the lagoon.
// The steep folds are part of the shared terrain, reachable from the lane.
function coastalPass(b) {
  const r=randomSeed(261826);
  for(let i=0;i<317;i++){
    const s=seaEnd+18+r()*53;
    const z=spacing*stops.sea-s;
    const x=pathX(s)+(i%2?1:-1)*(3.19+r()**1.13*48);
    const y=b.ground(x,z);
    const size=.059+r()**2*Math.min(.74,Math.abs(x)*.039);
    if(i%4===0){
      b.grass(x,y-.03,z,.29+r()*.43,0x949051);
      continue;
    }
    b.stone(x,y-.19*size,z,size*1.18,size*.768,size*1.23,
      [0x807066,0xa08270,0x917461,0x736453][i%4],0,2.399*i,.37*(r()-.5),.13);
  }
  for(let i=0;i<62;i++){
    const s=seaEnd+24+r()*38;
    const z=spacing*stops.sea-s;
    const x=pathX(s)+(i%2?1:-1)*(4.9+r()**1.26*47);
    const y=b.ground(x,z);
    // Short thorn scrub on exposed rock, taller acacias in the lower
    // folds. Keep the paired timber forks out of the skyline on ridges.
    const h=(1.99+r()*2.59)*(.59+.29*smooth(14,5,y)+.092*Math.sin(.64*x-.55*z));
    const elbow=[x+.33*r(),y+h*.51,z+.41*r()];
    b.beam([x,y-1,z],elbow,.139,0x4c3826,6,.082);
    if(Math.abs(x)<41)b.block(x,z,.32,.35);
    for(let j=0;j<6;j++){
      const a=2.389*j+x;
      const reach=h*(.266+.264*r());
      const p=[elbow[0]+Math.sin(a)*reach,y+h*(.86+.17*r()),elbow[2]+Math.cos(a)*reach];
      b.beam(elbow,p,.063,0x523c2b,5,.017);
      const hue=[0x615c31,0x777a4e,0x625f3e][j%3];
      const gap=.17*Math.sin(1.13*x-2*a);
      b.leafSpray(p,a,(.37+gap)*h,.207*h,.37,.074,2,hue);
      b.leafSpray(p,a+1.2,(.314-gap)*h,.17*h,1.14,.074,2,0x78774a);
    }
  }
}

// Juniper crowns scatter along the contour, with bare channels in the lowest
// folds. Crossed branch sprays break up the distant canopy without extra draws.
function backcountry(b) {
  const r=randomSeed(947102);
  const colors=[0x344732,0x404e2e,0x363f2e,0x55623d,0x38472e,0x535635];
  for(let i=0;i<460;i++){
    const x=r()*276-138,z=-87-r()*88;
    const y=b.ground(x,z);
    if(y< -14||Math.sin(.11*x+z*.13)+Math.cos(.2*x-.085*z)<-.71)continue;
    const k=.7+1.37*r();
    // Extend beneath the sampled slope so that the canopy stays rooted
    // between adjacent vertices even at the coarsest part of the grid.
    b.leafSpray([x,y+.44*k,z],.6*r(),1.48*k,1.98*k,.11,.18,0,colors[i%colors.length]);
    b.leafSpray([x+.25*k,y+.68*k,z+.17],1.68+.6*r(),1.42*k,1.57*k,.26,-.13,0,colors[(i+3)%colors.length]);
  }
}

export function makeRegion(index, materials) {
  const b = new Scenery(index,materials);
  b.courtyard=courtyardShade();
  designs[places[index].id](b);
  edges(b);
  placeFinds(b);
  trackside(b);
  trailFragments(b);
  if(index===stops.asir)fieldVerge(b);

  const objects=b.finish();
  const root=terrain(index,materials.ground);
  b.courtyard.bake(root.children[0].geometry,b.floor,b.center);
  root.add(objects);
  const lights=b.lamps.map(lamp=>({...lamp,y:lamp.y+b.floor,z:lamp.z+b.center}));
  return { root, lights, blocks:b.blocks };
}

export function releaseRegion(region) {
  region.root.removeFromParent();
  region.root.traverse(obj=>obj.geometry?.dispose());
}

export function waterSheet(kind) {
  const positions=[], faces=[],colors=[];
  const gulf=kind==='gulf', sea=kind==='sea';
  const width = gulf?84:sea?170:1.95;
  const start=gulf?gulfCenter-102:sea?seaStart:-49;
  const end=gulf?gulfCenter+123:sea?seaEnd+86:52;
  const columns=sea?[-170,-110,-85,-68,-52]:gulf?[-84,-83.5,-83,-82,-80,-77,-73,-68,-62,-56,-48,-40,-31,-22,-10,5,26,48,84,127]:[];
  if(sea) {
    for(let x=-42;x<=42;x+=.5)columns.push(x);
    columns.push(52,68,85,110,170);
  }else if(!gulf)for(let n=-5;n<=5;n++)columns.push(width*n/5);
  const step=sea?.5:1;
  for(let s=start-1;s<=end+1;s+=sea&&s>seaEnd+4?2:step){
    const center=gulf?width+6:sea?0:canalX(s);
    const y=gulf?places[stops.eastern].height-.60:sea?0:places[0].height-.128;
    const t=sea?mix(.5,1,smooth(0,9,Math.min(s-start,end-s))):.78;
    for(let col=0;col<columns.length;col++){
      const i=positions.length/3,n=columns.length;
      positions.push(center+columns[col],y,-s);
      colors.push(sea?waterColumn(center+columns[col],s):t,t,t);
      if(i>=n&&col)faces.push(i-n-1,i-n,i,i-n-1,i,i-1);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setIndex(faces);
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  return geo;
}
