import * as T from './vendor/three.js';
import { randomSeed, places, spacing, terrainY } from './places.js';
import { dateTrunk, dateFrond, paintShoots, paintGarden, tuft } from './groves.js';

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

export function solidGeometry(positions, colors, indices) {
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  if(indices)geo.setIndex(indices);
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
  image.width=image.height=2048;
  const g=image.getContext('2d'), r=randomSeed(61355);
  // Keep the colour of transparent texels light, so the mipmaps don't
  // leave a black border on sunlit leaves seen from across the valley.
  g.fillStyle='rgba(255,255,255,.004)';
  g.fillRect(0,0,image.width,image.height);
  for (let kind=0;kind<4;kind++) {
    g.save();
    g.translate((kind%2)*512+256,Math.floor(kind/2)*512+256);
    paintShoots(g,kind,r);
    g.restore();
  }
  paintGarden(g);
  const map=new T.CanvasTexture(image);
  map.anisotropy=4;
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

// The right half of the atlas runs along the rachis of each palm leaf.
// Anchor the centre to the raised stem, with the wind catching the tips
// and leaflets. Short grass and low branches take much smaller movements.
function canopy() {
  const {positionLocal:p,uv,uniform,smoothstep,vec3,attribute,sin}=T.TSL;
  const map=leafAtlas();
  const leaf=new T.MeshLambertNodeMaterial({map,vertexColors:true,side:T.DoubleSide,
    shadowSide:T.DoubleSide,alphaTest:.27,alphaToCoverage:true});
  const weather=uniform(new T.Vector3(0,0,0));
  const t=weather.x, palm=uv().x.greaterThan(.5);
  const across=uv().y.mul(4).fract().mul(2).sub(1).abs();
  const along=smoothstep(.5,1,uv().x);
  const pinna=along.mul(across.mul(.084).add(.016));
  const brush=smoothstep(0,.5,p.y).mul(.014);
  const weight=palm.select(pinna,brush).mul(weather.y);
  const gust=sin(p.x.mul(.213).add(p.z.mul(.38)).sub(t.mul(1.83)));
  const flutter=sin(p.x.mul(1.5).add(p.y.mul(.62)).add(t.mul(3.86))).mul(.29);
  const wind=gust.add(flutter).mul(weight);
  leaf.positionNode=p.add(vec3(wind,wind.mul(.37),wind.mul(-.52)));
  // A small transmitted component avoids black paper-thin leaves when
  // looking toward the sun. Older dry petioles keep their amber tint.
  // Thin branchlets point in many directions across the same spray. Bend
  // the light response toward the sky, including on its back-facing side.
  // The paired half-fronds still use their actual twisted normal.
  const {normalView,cameraViewMatrix,vec4}=T.TSL;
  const crown=uv().y.greaterThan(.5);
  const lift=crown.select(.78,.43);
  const skyUp=cameraViewMatrix.mul(vec4(0,1,0,0)).xyz;
  const leafSide=normalView.add(skyUp.mul(lift)).normalize();
  leaf.normalNode=palm.select(normalView,leafSide);
  const edge=palm.select(across.mul(.45).add(.45),crown.select(.56,.34));
  leaf.emissiveNode=attribute('color','vec3').mul(vec3(.21,.163,.067)).mul(edge).mul(weather.z);
  leaf.userData.weather=weather;
  return leaf;
}

export function createMaterials() {
  const shade = radialTexture([[0,1],[.44,.74],[.81,.17],[1,0]]);
  const halo = radialTexture([[0,1],[.09,.9],[.23,.46],[.55,.1],[1,0]]);
  return {
    solid: new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, shadowSide: T.DoubleSide }),
    foliage: canopy(),
    windows: new T.MeshBasicMaterial({ vertexColors:true, transparent:true,
      depthWrite:false, side:T.DoubleSide, forceSinglePass:true, opacity:0 }),
    shade: new T.MeshBasicMaterial({ map: shade, vertexColors: true, transparent: true,
      depthWrite: false, side: T.DoubleSide, forceSinglePass: true, polygonOffset: true, polygonOffsetFactor: -3 }),
    halo,
  };
}

// Cull only static chunks beyond the atmospheric haze, with a margin for
// their real bounds. Physical barriers and interaction distances stay fixed.
export function clipDistant(root,keep) {
  const chunks=[];
  root.updateMatrixWorld(true);
  root.traverse(mesh=>{
    if(!mesh.isMesh||mesh.material===keep)return;
    const geo=mesh.geometry;
    if(!geo.boundingSphere)geo.computeBoundingSphere();
    const sphere=geo.boundingSphere.clone().applyMatrix4(mesh.matrixWorld);
    chunks.push({mesh,x:sphere.center.x,z:sphere.center.z,r:sphere.radius});
  });
  let previous=Infinity,px=0,pz=0;
  return (x,z,limit)=>{
    if(limit===previous && (limit===Infinity||(x-px)**2+(z-pz)**2<16))return;
    px=x;pz=z;previous=limit;
    for(const part of chunks){
      const d2=(part.x-x)**2+(part.z-z)**2;
      const reach=limit+part.r+(part.mesh.visible?6:0);
      part.mesh.visible=limit>=0 && d2<=reach*reach;
    }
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

  batch(x, z, batches=this.solids) {
    const span=batches===this.sprays||batches===this.trunks?this.chunkSize*1.5:this.chunkSize;
    const key = Math.floor(x / span) * 10000 + Math.floor(z / span);
    if (!batches.has(key)) batches.set(key, { positions: [], colors: [] });
    return batches.get(key);
  }

  // Curved patches share vertices so their normals interpolate across the
  // surface. Flat faces stay independent in the same spatial draw call.
  patch(x,z,cols,rows,tint,sample,leaves=false) {
    if(leaves && !this.materials.foliage)return;
    point.set(x,0,z).applyMatrix4(this.transform);
    const batch=this.batch(point.x,point.z,leaves?(this.sprays??=new Map()):this.solids);
    const {positions,colors}=batch;
    const start=positions.length/3;
    const index=batch.index??=[];
    for(let i=batch.indexed??0;i<start;i++)index.push(i);
    if(leaves)batch.uv??=[];
    white.set(tint);
    for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++) {
      const v=sample(i/cols,j/rows);
      point.fromArray(v).applyMatrix4(this.transform);
      positions.push(point.x,point.y,point.z);
      const tone=v[3];
      colors.push(white.r*tone,white.g*tone,white.b*tone);
      if(leaves)batch.uv.push(v[4],v[5]);
      if(i && j){
        const k=start+j*(cols+1)+i;
        index.push(k-cols-2,k-cols-1,k,k-cols-2,k,k-1);
      }
    }
    batch.indexed=positions.length/3;
  }

  // Exposed geology uses its own projection and normal map. Keep it in
  // wide batches separate from the plaster and timber in the same district.
  relief(x,z,cols,rows,tint,sample) {
    const solids=this.solids;
    if(this.materials.relief)this.solids=this.crags??=new Map();
    try { this.patch(x,z,cols,rows,tint,sample); }
    finally { this.solids=solids; }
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
    this.courtyard?.record(unit.elements,w,h,d);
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

  // Weathered river stones have rounded broken corners and a damp foot.
  // Broad sandstone spurs keep a stepped shoulder and vertical gullies.
  // Figure parts retain their own regular ellipsoids in rock().
  stone(x,y,z,rx,ry,rz,tint,detail=0,yaw=0,pitch=0,roll=0) {
    const matrix=primitiveMatrix(x,y,z,rx,ry,rz,yaw,pitch,roll);
    const phase=x*2.47+z*1.73+ry*17.2;
    const large=Math.max(rx,rz)>5 && ry>2;
    const sides=detail?11:8, bands=detail?6:4;
    const power=.64+.17*Math.cos(phase);
    const rounded=v=>Math.sign(v)*Math.abs(v)**power;
    const {sin,cos,PI}=Math;
    if(large){
      // Undercut beds, offset joints, and a sloping summit. A common angle
      // carries each fissure down the entire face and keeps the seam closed.
      const wind=.13*cos(phase),tilt=.12*sin(phase*4.7);
      this.relief(x,z,36,17,tint,(s,t)=>{
        const a=2*PI*s+.11*sin(t*3+phase),dx=sin(a),dz=cos(a);
        const joint=5*a+.54*sin(3*a+phase)+.96*t+phase;
        const split=Math.max(0,cos(joint))**6;
        const shelf=28*t+phase+.86*sin(3*a+1.04)+.51*cos(2*a);
        const crown=Math.min(1,(1-t)*10);
        const bench=.052*sin(shelf)+.028*sin(2.09*shelf);
        const chip=cos(11*a+2*t+phase)*sin(shelf*1.37);
        const width=(1.34-.83*t+bench+.11*sin(3*a+phase)+.081*sin(7*a+2.8*t)
          -.204*split+.038*chip)*crown;
        const h=t*1.9-1+width*(tilt*dx+wind*dz-.14*split+.047*chip+.114*sin(3*a));
        point.set(rounded(dx)*width+wind*h,h,rounded(dz)*width+tilt*h).applyMatrix4(matrix);
        const shade=.58+.38*t+crown*(.093*sin(shelf+.91)-.34*split+.14*chip+.089*dx);
        return [point.x,point.y,point.z,shade];
      });
      return;
    }
    this.patch(x,z,sides,bands,tint,(s,t)=>{
      const a=s*2*PI+.13*sin(t*6.5+phase), u=PI*(t-.5);
      const cleft=Math.max(0,cos(7*a+phase+t*2))**4;
      const furrow=.084*sin(3*a+phase)+.08*cos(5*a+3*phase+t*3)
        +.048*sin(7*a+phase+t*17)-cleft*.044;
      const r=cos(u)**power;
      const width=r*(1+furrow);
      const shelf=.064*sin(3*a+phase)+.057*cos(a+t*7);
      const h=rounded(sin(u))+shelf*r;
      const lean=.084;
      point.set(rounded(sin(a))*width+h*lean*cos(phase),h,
        rounded(cos(a))*width+h*lean*sin(phase)).applyMatrix4(matrix);
      const shade=.32+.83*t;
      return [point.x,point.y,point.z,shade+furrow*.32];
    });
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

  grass(x,y,z,h,tint=0x91a342,kind=0) {
    tuft(this,x,y,z,h,tint,kind);
  }

  leafSpray(center,angle,width,height,tilt,rise,kind,tint) {
    const c=Math.cos(angle), s=Math.sin(angle);
    const ct=Math.cos(tilt), st=Math.sin(tilt);
    this.patch(center[0],center[2],2,2,tint,(u,v)=>{
      const x=2*u-1, y=2*v-1;
      const k=height*(.32-.22*x*x-.156*y*y+.17*x*y);
      const w=width*x, h=height*y;
      return [center[0]+w*c+s*(h*st-k*ct),
        center[1]+h*ct+w*rise+k*st,
        center[2]+w*s-c*(h*st-k*ct),1+y*.195+x*.085,
        .125+.25*(kind%2)+x*.124,.875-.25*Math.floor(kind/2)+y*.124];
    },true);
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
    const saved=this.solids;
    if(this.materials.bark)this.solids=this.trunks??=new Map();
    dateTrunk(this,center,base,trunkH,detail,a,r);
    this.solids=saved;
    const crown=center(1);
    // Keep the district's coarse seed sequence stable: densifying a frond
    // must never shift neighbouring tree positions, props or collisions.
    const macroCount=Math.abs(x)<21 && Math.abs(z)<46?16:11;
    const count=Math.max(macroCount,[17,25,34][detail])+Math.floor(r()*[1,2,4][detail]);
    const dryCount=1+Math.floor(r()*3);
    for(let f=0;f<count;f++) {
      const draw=f<macroCount?this.rand:r;
      const age=Math.max(0,Math.min(1,(f+.5+(r()-.5)*.65)/count));
      const azimuth=a+f*2.39996+(r()-.5)*.40;
      dateFrond(this,crown,h,age,azimuth,draw(),draw(),draw(),detail,habit,r,f<dryCount);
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
    if (this.panes.vertices.length && this.materials.windows) {
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(this.panes.vertices,3));
      geometry.setAttribute('color',new T.Float32BufferAttribute(this.panes.colors,3));
      root.add(new T.Mesh(geometry,this.materials.windows));
    }
    for(const [batches,coating] of [[this.solids,solid],[this.crags,this.materials.relief],[this.trunks,this.materials.bark],
      [this.sprays,this.materials.foliage]]) {
      if(!batches)continue;
      for (const batch of batches.values()) {
        if(!batch.positions.length)continue;
        if(batch.index)for(let i=batch.indexed;i<batch.positions.length/3;i++)batch.index.push(i);
        const geometry=solidGeometry(batch.positions,batch.colors,batch.index);
        if(batches===this.solids||batches===this.trunks)this.courtyard?.bake(geometry);
        if(batch.uv)geometry.setAttribute('uv',new T.Float32BufferAttribute(batch.uv,2));
        const mesh=new T.Mesh(geometry,coating);
        mesh.castShadow=mesh.receiveShadow=true;
        root.add(mesh);
      }
      batches.clear();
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
    this.shades = null;
    return root;
  }
}
