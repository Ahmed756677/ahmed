import * as T from './vendor/three.js';
import { places, stops, spacing, smooth, mix, terrainY, canalX, pathX, seaStart, seaEnd, randomSeed, lastStep, gulfCenter } from './places.js';
import { Scenery } from './scenery.js';
import { buildNajd, buildJeddah } from './old-towns.js';
import { buildAlUla, buildAsir } from './highlands.js';
import { buildOasis, buildSea } from './oasis.js';
import { buildEastern } from './eastern.js';
import { buildHail } from './hail.js';

const designs = {
  ahsa:buildOasis, eastern:buildEastern, najd:buildNajd, hail:buildHail,
  alula:buildAlUla, jeddah:buildJeddah, sea:buildSea, asir:buildAsir,
};
const soils = places.map(p=>new T.Color(p.sand));
const paths = places.map(p=>new T.Color(p.path));
const garden = new T.Color(0x83993f);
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
  const worn = (1-smooth(1.1,2.8+.49*Math.sin(s*.32),distance)) * (1-smooth(lastStep-7,lastStep+2,s));
  out.lerp(paths[i],worn*(1-t)).lerp(paths[i+1],worn*t);
  const variation = 1+.047*Math.sin(x*.78+s*1.55)+.029*Math.sin(x*3.22-s*.43) + .038*Math.sin(s*.43);
  return out.multiplyScalar(variation);
}

function terrain(index, material) {
  // A single indexed strip per region. Only the walking trail, canal and
  // shoreline need a fine grid; distant banks use metre-scale triangles.
  const root = new T.Group();
  const start=index*spacing-step - (index===0 ? 105 : 0);
  const end=index*spacing+step + (index===stops.asir ? 105 : 0);
  const columns = [-185,-142,-102,-76,-61,-48,-38,-30,-24,-19,-15,-12];
  for(let x=-11; x<=11; x+=index===0&&x<-2?.4:.88) columns.push(x);
  columns.push(12,15,19,24,30,38,48,61,76,102,142,185);
  if(index===stops.eastern) {
    columns.push(6,6.72);
    columns.sort((a,b)=>a-b);
  }
  const count=columns.length;
  const lines = [];
  for(let s=start;s<end;s+=index===0?1:2) lines.push(s);
  lines.push(end);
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

export function makeGroundMaterial() {
  const c=document.createElement('canvas');
  c.width=c.height=512;
  const g=c.getContext('2d');
  const r=randomSeed(184);
  g.fillStyle='#faf8f3';
  g.fillRect(0,0,512,512);
  // Layer small brush flecks with broad sandy streaks. No downloaded textures.
  for(let i=0;i<6500;i++) {
    const x=512*r(), y=512*r();
    g.fillStyle=i%2?'rgba(100,76,58,.10)':'rgba(255,255,255,.72)';
    if (i<280) g.fillRect(x,y,3+r()*15,r()*1.96+.44);
    else g.fillRect(x,y,.54+r()*2.5,.72+r());
  }
  const pattern=new T.CanvasTexture(c);
  pattern.wrapS=pattern.wrapT=T.RepeatWrapping;
  pattern.colorSpace=T.SRGBColorSpace;
  pattern.anisotropy=4;
  return new T.MeshLambertMaterial({ vertexColors:true,map:pattern });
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
  if (index===stops.najd || index===stops.alula || index===stops.jeddah) {
    for(let j=0;j<23;j++) {
      const x=(j%2?1:-1)*(51+r()*54),z=-93+r()*170;
      b.rock(x,b.ground(x,z)-6,z,10+r()*21,9+r()*18,11+r()*19,index===stops.alula?0xb66c47:0xcd8852,1,j);
    }
    for(let j=0;j<30;j++) {
      const z=(j%2?1:-1)*(45+r()*38);
      const s=index*spacing-z;
      if (s>seaStart-8) continue;
      const x=pathX(s)+(r()>.5?1:-1)*(8+r()*23);
      b.rock(x,b.ground(x,z)-.45,z,1.8+r()*2.65,1+r()**2*4,1+r()*2.45,0xbe8053,0,j);
      b.block(x,z,3.4,2.9);
    }
  }
}

export function makeRegion(index, materials) {
  const b = new Scenery(index,materials);
  designs[places[index].id](b);
  edges(b);
  const objects=b.finish();
  const root=terrain(index,materials.ground);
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
  const start=gulf?gulfCenter-68:sea?seaStart:-49;
  const end=gulf?gulfCenter+68:sea?seaEnd:52;
  for(let s=start-1; s<=end+1; s++) {
    const x=gulf?width+6:sea?0:canalX(s);
    const y=gulf?places[stops.eastern].height-.60:sea?0:places[0].height-.128;
    const i=positions.length/3;
    positions.push(x-width,y,-s, x+width,y,-s);
    if(i>0) faces.push(i-2,i-1,i+1,i-2,i+1,i);
    const t=sea?mix(.5,1,smooth(0,9,Math.min(s-start,end-s))):.78;
    colors.push(t,t,t,t,t,t);
  }
  const geo=new T.BufferGeometry();
  geo.setIndex(faces);
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  return geo;
}
