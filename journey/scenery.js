import * as T from './vendor/three.js';
import { randomSeed, places, spacing, terrainY } from './places.js';

// Group the thousands of pieces in a street into spatial batches. The renderer
// can cull the far side of the street without issuing a draw call for each shutter.
const forms = new Map();
const white = new T.Color();
const rotation = new T.Euler();
const up = new T.Vector3(0, 1, 0);
const q = new T.Quaternion();
const scale = new T.Vector3();
const pos = new T.Vector3();
const point = new T.Vector3();
const xf = new T.Matrix4();
const unit = new T.Matrix4();

function form(key, create) {
  if (!forms.has(key)) {
    const source = create();
    const geometry = source.index ? source.toNonIndexed() : source;
    forms.set(key, geometry.getAttribute('position').array);
    if (geometry !== source) source.dispose();
    geometry.dispose();
  }
  return forms.get(key);
}

function primitiveMatrix(x,y,z,w,h,d,ry,rx,rz) {
  q.setFromEuler(rotation.set(rx, ry, rz, 'YXZ'));
  return xf.compose(pos.set(x,y,z), q, scale.set(w,h,d));
}

export function color(value, factor) {
  return new T.Color(value).multiplyScalar(factor).getHex();
}

const bark = [
  [0xa48764,0x876f55,0x997958], [0xa07e5b,0x806446,0x9b7d5e],
  [0xbaa17b,0x917f65,0xa08971], [0x967858,0x7c674f,0x917454],
];
const palmGreens = [
  [0x759e59,0x57834f], [0x94ad61,0x658b55], [0x699456,0x42734b],
  [0x9bb567,0x779c50], [0x548760,0x487c55], [0x90ae75,0x719968],
];

function palmTrunk(b,center,radius,height,detail,orientation,r) {
  // Successive collars are offset by half a leaf. Raised, overlapping
  // diamonds form the trunk itself, so scars cannot float off a curved trunk.
  const facets=[5,6,9][detail], rows=Math.max(4,Math.round(height*[.73,1.75,4.15][detail]));
  const barkPoint=(t,a,relief=0)=>{
    t=Math.min(1,Math.max(0,t));
    const p=center(t), rad=radius*(.88+.18*(1-t)+.25*Math.exp(-13*t)+.12*t**5)+relief;
    a+=.12*t;
    return [p[0]+Math.sin(a)*rad,p[1],p[2]+Math.cos(a)*rad];
  };
  for(let row=0;row<=rows;row++) {
    const t=row/rows;
    for(let col=0;col<facets;col++) {
      const a=orientation+(col+.5*(row%2))*Math.PI*2/facets;
      const j=Math.PI/facets;
      const base=barkPoint((row-1)/rows,a), left=barkPoint(t,a-j);
      const right=barkPoint(t,a+j), tip=barkPoint((row+1)/rows,a);
      const ridge=barkPoint(t+(r()*.27-.24)/rows,a+.025*(r()-.5),
        radius*(.055+(detail===2?.23:.13)*t*t+r()*.07));
      const c=bark[Math.floor(r()*bark.length)];
      if (detail===0 || (t<.58 && (row+col)%3!==0)) {
        if(row>0) b.tri(base,left,right,c[1]);
        if(row<rows) b.tri(left,tip,right,c[0]);
        continue;
      }
      if(row>0) {
        b.tri(base,left,ridge,c[1]); b.tri(base,ridge,right,c[2]);
      }
      if(row<rows) {
        b.tri(left,tip,ridge,c[0]); b.tri(ridge,tip,right,c[2]);
      }
    }
  }
}

function palmFrond(b,crown,h,age,azimuth,reach,bow,tint,detail,habit,r,dry) {
  const u=Math.sin(azimuth),v=Math.cos(azimuth);
  const spread=dry ? .15+.08*reach : .28+.14*Math.sin(age*Math.PI)-.13*age**3+.055*reach;
  const radius=h*spread*(.88+habit*.23);
  const end=h*(dry ? -.23-.075*bow : -.175+.43*age+(bow-.5)*.094+(habit-.5)*.065);
  const arc=h*(dry ? .045 : .076+.053*bow);
  const drift=h*(r()-.48)*.13;
  const y=crown[1]+(age-.5)*h*.053;
  const spine=t=>{
    const outward=h*.016+radius*t*(.81+.19*t), side=drift*t*t;
    return [crown[0]+u*outward+v*side,y+end*t+4*arc*t*(1-t),crown[2]+v*outward-u*side];
  };
  const stem=dry?0xa58c58:age>.74?0xafae75:0x939264;
  const under=dry?0x98805c:0x7d8864;
  const slices=[3,4,6][detail];
  // A slender V-shaped rachis, visible edge-on and from below.
  const edges=t=>{
    const p=spine(t), w=h*(.0006+.0083*(1-t)**1.45);
    return [[p[0]-v*w,p[1],p[2]+u*w],[p[0],p[1]+w*.55,p[2]],
      [p[0]+v*w,p[1],p[2]-u*w]];
  };
  let prev=edges(0);
  for(let j=1;j<=slices;j++) {
    const next=edges(j/slices);
    if (detail===2) {
      b.quad(prev[0],prev[1],next[1],next[0],stem);
      b.quad(prev[1],prev[2],next[2],next[1],under);
    } else {
      b.quad(prev[0],prev[2],next[2],next[0],stem);
    }
    prev=next;
  }
  const green=palmGreens[Math.min(5,Math.floor(tint*6))];
  const paint=dry?[0xbba875,0xa69a70]:green;
  const pairs=Math.round(([7,10,20][detail]+r()*[2,3,4][detail])*(dry?.76:.93+.1*Math.sin(age*Math.PI)));
  const maxLength=h*(.078+.025*r()+.016*Math.sin(age*Math.PI))*(dry?.78:1);
  const step=.89/pairs;
  for(const sign of [-1,1]) {
    // Leaflets sit in two irregular ranks on each side of the rachis.
    // Leave the petiole bare and allow daylight between adjacent blades.
    const lag=r()*.47, tilt=r()*.28;
    for(let j=0;j<pairs;j++) {
      if(dry && r()<.17) continue;
      const t=.075+step*(j+.30+lag+.27*(r()-.5));
      const p=spine(t);
      const fan=Math.sin(Math.PI*t)**.52;
      const length=maxLength*(.22+.82*fan)*(.83+.30*r());
      const ahead=length*(.39+.37*t+.14*r());
      const across=sign*length*(.63+.19*r())*(.99-.14*age);
      const lift=length*((dry?-.42:-.13)+.56*age-.45*t+tilt+(j%3===0?.19:0)+.26*(r()-.5));
      const tip=[p[0]+u*ahead+v*across,p[1]+lift,p[2]+v*ahead-u*across];
      // Width decreases with the spacing of pinnae near the end of a frond.
      const width=Math.min(length*.24,radius*step*((detail===2?.55:.68)+.18*r()))*(.78+.33*fan);
      const sheen=r()<.18 ? palmGreens[(Math.floor(tint*6)+1)%6][0] : paint[0];
      const narrow=detail===0 || (detail===1 ? j%4!==1 : t>.76 || age>.82 || (dry && j%2===0));
      if(narrow) {
        b.tri([p[0]-u*width,p[1],p[2]-v*width],
          [p[0]+u*width,p[1]+width*.48,p[2]+v*width],tip,paint[j%2]);
      } else {
        const mid=.35+.11*r();
        const mx=p[0]+(tip[0]-p[0])*mid, mz=p[2]+(tip[2]-p[2])*mid;
        const my=p[1]+lift*mid+length*(.085+.075*r());
        const a=[mx+u*width,my+width*.36,mz+v*width];
        const e=[mx-u*width,my-width*.37,mz-v*width];
        b.tri(p,a,e,paint[1]);
        b.tri(a,tip,e,dry?paint[0]:sheen);
      }
    }
  }
}

function palmDates(b,crown,radius,azimuth,detail,r) {
  const u=Math.sin(azimuth),v=Math.cos(azimuth), size=radius*(.90+.26*r());
  const p=(out,down,side)=>[crown[0]+size*(u*out+v*side),crown[1]-size*down,
    crown[2]+size*(v*out-u*side)];
  const first=p(.50,-.03,0), bow=p(1.78,.45,.08), knot=p(2.13,1.89,.14);
  b.beam(first,bow,size*.11,0xb79450,5,size*.09);
  b.beam(bow,knot,size*.09,0xc69946,5,size*.075);
  const ripe=r()>.48;
  const fruit=ripe?[0xa96739,0xb88145,0xcd9351,0x9a633e]:[0xd9aa51,0xe7bc64,0xc59c48,0xd4ae62];
  const fingers=detail===2?5:3;
  for(let i=0;i<fingers;i++) {
    const angle=i*2.39996+r()*.28, hand=.32+.57*r(), extent=.95+1.0*r();
    const side=hand*Math.cos(angle), out=hand*Math.sin(angle);
    const bottom=p(2.13+out,1.89+extent,.14+side);
    b.beam(knot,bottom,size*.034,0xac8648,3,size*.012);
    const count=detail===2?4:3;
    for(let j=0;j<count;j++) {
      const t=(j+.58+.20*r())/count;
      const pt=p(2.13+out*t+.10*Math.sin(angle+j),1.89+extent*t,.14+side*t+.09*Math.cos(angle+j));
      const w=size*(.117+.037*r());
      // A tapered, oval date. Adjacent fruit overlap into heavy branching
      // strands rather than forming a ring around the crown.
      const [x,y,z]=pt, top=[x,y+w*1.44,z], tip=[x+.015,y-w*1.54,z+.009];
      const a=[x+w,y,z],c=[x-w,y,z],n=[x,y,z-w*.87],s=[x,y,z+w*.87];
      const col=fruit[Math.floor(r()*4)];
      if (detail===2 && j===count-1) {
        b.mesh([top,tip,a,c,n,s],[[0,2,4],[0,4,3],[0,3,5],[0,5,2],
          [1,4,2],[1,3,4],[1,5,3],[1,2,5]],col);
      } else {
        b.mesh([top,tip,a,c,s],[[0,2,3],[0,3,4],[0,4,2],[1,3,2],[1,4,3],[1,2,4]],col);
      }
    }
  }
}

export function solidGeometry(positions, colors) {
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

export function radialTexture(stops) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(64,64,0,64,64,64);
  for (const [offset, alpha] of stops) gradient.addColorStop(offset, 'rgba(255,255,255,' + alpha + ')');
  ctx.fillStyle = gradient;
  ctx.fillRect(0,0,128,128);
  return new T.CanvasTexture(canvas);
}

// A single cutout atlas adds small, separated leaves to the branch structure.
// Every group of leaves is bent around a real bough in world space. There is
// no camera-facing billboard, sorting pass or texture download.
function leafAtlas() {
  const image=document.createElement('canvas');
  image.width=image.height=1024;
  const g=image.getContext('2d'), r=randomSeed(61355);
  // Keep the colour of transparent texels light, so the mipmaps don't
  // leave a black border on sunlit leaves seen from across the valley.
  g.fillStyle='rgba(255,255,255,.004)';
  g.fillRect(0,0,image.width,image.height);
  for (let kind=0;kind<4;kind++) {
    const evergreen=kind===0, blossom=kind===1, thorn=kind===2;
    g.save();
    g.translate((kind%2)*512+256,Math.floor(kind/2)*512+256);
    // Paint a dark interior first and leave small openings in the sunlit rim.
    for (let layer=0;layer<3;layer++) {
      const count=layer===0?42:28;
      for (let i=0;i<count;i++) {
        const a=i*2.39996+1.35*r(), d=Math.sqrt(r())*(layer===0?145:186);
        const x=Math.sin(a)*d, y=Math.cos(a)*d;
        const value=195+layer*26+r()*16;
        const size=layer===0?1.22:.87+.15*r();
        // Fine sprays grow outward in little groups, never solid spheres.
        const dir=Math.atan2(y,x)+.6*(r()-.5);
        const n=evergreen?7:blossom?18:14;
        for (let j=0;j<n;j++) {
          const angle=dir+(r()-.5)*3.7;
          const reach=Math.sqrt(r())*44*size;
          const m=x+Math.cos(angle)*reach, p=y+Math.sin(angle)*reach;
          const hue=Math.min(255,Math.round(value-32*r()+9*Math.cos(angle)));
          g.fillStyle='rgb('+hue+','+hue+','+hue+')';
          if (evergreen) {
            const dx=Math.cos(angle)*size, dy=Math.sin(angle)*size;
            g.beginPath();
            g.moveTo(m-dx*31,p-dy*31);
            for (let k=0;k<5;k++) {
              const off=k*9-27, side=k%2?1:-1;
              g.lineTo(m+off*dx-dy*side*19,p+off*dy+dx*side*19);
              g.lineTo(m+(off-5)*dx,p+(off-5)*dy);
            }
            g.lineTo(m+dx*22,p+dy*22);
            g.lineTo(m-dx*19+dy*5,p-dy*19-dx*5);
            g.closePath();g.fill();
          } else {
            const length=(blossom?6:thorn?10:13)*(1+r())*size;
            g.beginPath();
            g.ellipse(m,p,length,length*(blossom?.72:.4+.22*r()),angle+.47*(r()-.5),0,Math.PI*2);
            g.fill();
          }
        }
      }
    }
    g.restore();
  }
  const map=new T.CanvasTexture(image);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

export function createMaterials() {
  const shade = radialTexture([[0,1],[.44,.74],[.81,.17],[1,0]]);
  const halo = radialTexture([[0,1],[.09,.9],[.23,.46],[.55,.1],[1,0]]);
  return {
    solid: new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, shadowSide: T.DoubleSide }),
    foliage: new T.MeshLambertMaterial({ map:leafAtlas(), vertexColors:true, side:T.DoubleSide,
      shadowSide:T.DoubleSide, alphaTest:.34, alphaToCoverage:true }),
    windows: new T.MeshBasicMaterial({ vertexColors:true, transparent:true,
      depthWrite:false, side:T.DoubleSide, forceSinglePass:true, opacity:0 }),
    shade: new T.MeshBasicMaterial({ map: shade, vertexColors: true, transparent: true,
      depthWrite: false, side: T.DoubleSide, forceSinglePass: true, polygonOffset: true, polygonOffsetFactor: -3 }),
    halo,
  };
}

export class Scenery {
  constructor(index, materials, seed = 0, chunkSize = 36) {
    this.index = index;
    this.materials = materials;
    this.rand = randomSeed((173 + 7919 * index + seed) >>> 0);
    this.solids = new Map();
    this.chunkSize = chunkSize;
    this.shades = { vertices: [], uv: [], colors: [] };
    this.lamps = [];
    this.panes = { vertices:[], colors:[] };
    this.blocks = [];
    this.transform = new T.Matrix4();
    this.angle = 0;
    this.center = -index * spacing;
    this.floor = places[index].height;
  }

  ground(x,z) { return terrainY(x, -this.center - z) - this.floor; }

  batch(x, z) {
    const key = Math.floor(x / this.chunkSize) * 10000 + Math.floor(z / this.chunkSize);
    if (!this.solids.has(key)) this.solids.set(key, { positions: [], colors: [] });
    return this.solids.get(key);
  }

  group(x, y, z, yaw, fn) {
    const previous = this.transform;
    this.transform = previous.clone().multiply(new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z));
    this.angle += yaw;
    fn();
    this.angle -= yaw;
    this.transform = previous;
  }

  append(vertices, matrix, tint) {
    const transform = unit.multiplyMatrices(this.transform, matrix);
    const e = transform.elements;
    const batch = this.batch(e[12],e[14]);
    white.set(tint);
    for (let i = 0; i < vertices.length; i += 3) {
      point.fromArray(vertices,i).applyMatrix4(transform);
      batch.positions.push(point.x, point.y, point.z);
      batch.colors.push(white.r, white.g, white.b);
    }
  }

  box(x,y,z,w,h,d,tint,ry=0,rx=0,rz=0) {
    this.append(form('box', () => new T.BoxGeometry(1,1,1)), primitiveMatrix(x,y,z,w,h,d,ry,rx,rz), tint);
  }

  cyl(x,y,z,top,base,h,tint,sides=10,ry=0,rx=0,rz=0) {
    // Radius ratios repeat on most columns, poles, ceramics and palm trunks.
    const r = Math.max(top,base,.0001);
    const a = Math.round(top/r * 100) / 100, b = Math.round(base/r * 100) / 100;
    const shape = form('c'+[a,b,sides].join('/'), () => new T.CylinderGeometry(a,b,1,sides));
    this.append(shape, primitiveMatrix(x,y,z,r,h,r,ry,rx,rz), tint);
  }

  rock(x,y,z,rx,ry,rz,tint,detail=0,yaw=0,pitch=0,roll=0) {
    const shape = form('r'+detail, () => new T.IcosahedronGeometry(1,detail));
    this.append(shape, primitiveMatrix(x,y,z,rx,ry,rz,yaw,pitch,roll), tint);
  }

  beam(a,b,r,tint,sides=6,endRadius=r) {
    const dx=b[0]-a[0], dy=b[1]-a[1], dz=b[2]-a[2];
    const length = Math.hypot(dx,dy,dz);
    if (length < 1e-6) return;
    const ratio = Math.round(endRadius/r * 100) / 100;
    const shape = form('b'+ratio+'/'+sides, () => new T.CylinderGeometry(ratio,1,1,sides));
    q.setFromUnitVectors(up, point.set(dx,dy,dz).normalize());
    this.append(shape, xf.compose(pos.set(a[0]+dx/2,a[1]+dy/2,a[2]+dz/2),q,scale.set(r,length,r)),tint);
  }

  tri(a,b,c,tint) {
    point.fromArray(a).applyMatrix4(this.transform);
    const batch = this.batch(point.x,point.z);
    white.set(tint);
    for (const v of [a,b,c]) {
      point.fromArray(v).applyMatrix4(this.transform);
      batch.positions.push(point.x,point.y,point.z);
      batch.colors.push(white.r,white.g,white.b);
    }
  }

  quad(a,b,c,d,tint) {
    this.tri(a,b,c,tint);
    this.tri(a,c,d,tint);
  }

  mesh(vertices, faces, tint) {
    for (const face of faces) {
      for (let i=1; i+1<face.length; i++) this.tri(vertices[face[0]],vertices[face[i]],vertices[face[i+1]],tint);
    }
  }

  block(x,z,w,d,angle=0) {
    point.set(x,0,z).applyMatrix4(this.transform);
    const yaw = angle + this.angle;
    this.blocks.push({ x:point.x, z:point.z + this.center, w:w/2, d:d/2, sin:Math.sin(yaw), cos:Math.cos(yaw) });
  }

  shadow(x,y,z,rx,rz,alpha=.25,ry=0) {
    const m = unit.multiplyMatrices(this.transform,primitiveMatrix(x,y+.019,z,rx,1,rz,ry,0,0));
    for (const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]) {
      point.set(u*2-1,0,v*2-1).applyMatrix4(m);
      this.shades.vertices.push(point.x,point.y,point.z);
      this.shades.uv.push(u,v);
      this.shades.colors.push(.050,.025,.024,alpha);
    }
  }

  glow(x,y,z,size,tint,unlocksAt = null) {
    point.set(x,y,z).applyMatrix4(this.transform);
    this.lamps.push({ x:point.x, y:point.y, z:point.z, size, tint, unlocksAt });
  }

  nightLamp(x,y,z,size,illuminate=false) {
    this.glow(x,y,z,size,0xffb451);
    Object.assign(this.lamps[this.lamps.length-1],{nightOnly:true,illuminate});
  }

  // One translucent batch per district, behind the shutters and in front of
  // the dark recess. Sloping facades keep the same batter as the masonry.
  windowPane(x,y,z,w,h,tint=0xffc475,slope=0,halo=0) {
    const {vertices,colors}=this.panes;
    white.set(tint);
    for(const [dx,dy] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]) {
      point.set(x+dx*w*.5,y+dy*h*.5,z-dy*h*.5*slope).applyMatrix4(this.transform);
      vertices.push(point.x,point.y,point.z);
      colors.push(white.r,white.g,white.b);
    }
    if (halo>0) {
      this.glow(x,y,z+.10,halo,tint);
      this.lamps[this.lamps.length-1].nightOnly=true;
    }
  }

  grass(x,y,z,h,tint=0x91a342) {
    const r = this.rand;
    const count = 4 + Math.floor(r()*3);
    const a = r()*6.28;
    for (let i=0; i<count; i++) {
      const t = a + i*2.4, dx = Math.sin(t), dz = Math.cos(t);
      const w=h*(.06+r()*.07), spread=h*(.15+r()*.66), length=h*(.42+r()*.65);
      this.tri([x+w*dz,y,z-w*dx],[x-w*dz,y,z+w*dx],
        [x+dx*spread,y+length,z+dz*spread], color(tint,.72+r()*.48));
    }
  }

  leafSpray(center,angle,width,height,tilt,rise,kind,tint) {
    if (!this.materials.foliage) return;
    this.sprays ??= { vertices:[], colors:[], uv:[] };
    const {vertices,colors,uv}=this.sprays;
    const c=Math.cos(angle), s=Math.sin(angle);
    const ct=Math.cos(tilt), st=Math.sin(tilt);
    white.set(tint);
    const put=(x,y)=>{
      // A shallow convex patch, inclined up the limb and rolled to the sky.
      const k=.22*height*(1-.5*(x*x+y*y));
      const w=width*x, h=height*y;
      point.set(center[0]+w*c+s*(h*st-k*ct),
        center[1]+h*ct+w*rise+k*st,
        center[2]+w*s-c*(h*st-k*ct)).applyMatrix4(this.transform);
      vertices.push(point.x,point.y,point.z);
      const tone=1+y*.11+x*.045;
      colors.push(white.r*tone,white.g*tone,white.b*tone);
      uv.push(.25+.5*(kind%2)+x*.248,.75-.5*Math.floor(kind/2)+y*.248);
    };
    for(let x=-1;x<1;x++) for(let y=-1;y<1;y++) {
      put(x,y);put(x+1,y);put(x+1,y+1);
      put(x,y);put(x+1,y+1);put(x,y+1);
    }
  }

  palm(x,y,z,h) {
    const a=this.rand()*Math.PI*2, habit=this.rand();
    const r=randomSeed(Math.floor(habit*4294967296));
    point.set(x,y,z).applyMatrix4(this.transform);
    const near=Math.abs(point.x)<13 && Math.abs(point.z)<36;
    const mid=Math.abs(point.x)<28 && Math.abs(point.z)<54;
    const detail=near?2:mid?1:0;
    const trunkH=h*(.726+.076*r()), base=Math.max(.13,h*.031);
    const lean=.024+habit*.115, twist=(r()-.5)*.081;
    const u=Math.sin(a),v=Math.cos(a);
    const center=t=>{
      const reach=trunkH*lean*t*(.38+.62*t), side=trunkH*twist*t*(1-t);
      return [x+u*reach+v*side,y+trunkH*t,z+v*reach-u*side];
    };
    palmTrunk(this,center,base,trunkH,detail,a,r);
    const crown=center(1);
    if (detail>0) {
      // Bases of cut fronds make a rough collar between trunk and crown.
      for (let i=0;i<17;i++) {
        const phi=a+i*2.39996, c=Math.cos(phi), s=Math.sin(phi);
        const rad=base*(1.45+.32*Math.cos(i*7.5));
        const root=center(.89+.005*i);
        const tip=[root[0]+c*rad,root[1]+base*(1.5+.4*Math.sin(i*1.7)),root[2]+s*rad];
        const edge=k=>[root[0]+c*base-s*k*base*.58,root[1],root[2]+s*base+c*k*base*.58];
        this.tri(edge(-1),tip,edge(1),i%2?0x725334:0x927543);
        this.tri(root,tip,edge(-1),0x5f502e);
      }
    }
    // Keep the district's coarse seed sequence stable: densifying a frond
    // must never shift neighbouring tree positions, props or collisions.
    const macroCount=Math.abs(x)<21 && Math.abs(z)<46?16:11;
    const count=Math.max(macroCount,[13,18,24][detail])+Math.floor(r()*[1,2,4][detail]);
    const dryCount=r()<.53?1:2;
    for(let f=0;f<count;f++) {
      const draw=f<macroCount?this.rand:r;
      const age=Math.max(0,Math.min(1,(f+.5+(r()-.5)*.65)/count));
      const azimuth=a+f*2.39996+(r()-.5)*.40;
      palmFrond(this,crown,h,age,azimuth,draw(),draw(),draw(),detail,habit,r,f<dryCount);
    }
    // The youngest leaves open last. Folded spears rise between the petioles.
    const spears=detail===0?2:3;
    for(let j=0;j<spears;j++){
      const az=a+j*2.39996, reach=h*(.055+.060*r()), high=h*(.19+.09*r());
      const a0=[crown[0],crown[1]-.10,crown[2]];
      const dx=Math.sin(az),dz=Math.cos(az), w=h*.010;
      const shoulder=[crown[0]+dx*reach*.32,crown[1]+high*.50,crown[2]+dz*reach*.32];
      const left=[shoulder[0]-dz*w,shoulder[1],shoulder[2]+dx*w];
      const right=[shoulder[0]+dz*w,shoulder[1],shoulder[2]-dx*w];
      const tip=[crown[0]+dx*reach,crown[1]+high,crown[2]+dz*reach];
      this.tri(a0,left,tip,0x9aab7e); this.tri(a0,tip,right,0xb2b883);
    }
    if(detail && r()<.77) {
      const bunches=detail===2 ? 2+Math.floor(r()*2):1;
      for(let j=0;j<bunches;j++) palmDates(this,crown,base,a+j*2.39996+r()*.71,detail,r);
    }
    this.shadow(x,y,z,base*4,base*4,.40);
    this.block(x,z,base*1.7,base*1.7);
  }

  finish() {
    const root = new T.Group();
    const { solid, shade } = this.materials;
    if (this.sprays) {
      const geometry=solidGeometry(this.sprays.vertices,this.sprays.colors);
      geometry.setAttribute('uv',new T.Float32BufferAttribute(this.sprays.uv,2));
      const canopy=new T.Mesh(geometry,this.materials.foliage);
      canopy.castShadow=canopy.receiveShadow=true;
      root.add(canopy);
      this.sprays=null;
    }
    if (this.panes.vertices.length && this.materials.windows) {
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(this.panes.vertices,3));
      geometry.setAttribute('color',new T.Float32BufferAttribute(this.panes.colors,3));
      root.add(new T.Mesh(geometry,this.materials.windows));
    }
    for (const batch of this.solids.values()) {
      const geometry = solidGeometry(batch.positions,batch.colors);
      const mesh = new T.Mesh(geometry,solid);
      mesh.castShadow = mesh.receiveShadow = true;
      root.add(mesh);
    }
    if (this.shades.vertices.length) {
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(this.shades.vertices,3));
      geometry.setAttribute('uv',new T.Float32BufferAttribute(this.shades.uv,2));
      geometry.setAttribute('color',new T.Float32BufferAttribute(this.shades.colors,4));
      const mesh = new T.Mesh(geometry,shade);
      mesh.renderOrder=1;
      root.add(mesh);
    }
    root.position.set(0,this.floor,this.center);
    this.solids.clear();
    this.shades = null;
    return root;
  }
}
