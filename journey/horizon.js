import * as T from './vendor/three.js';
import { altitude } from './topography.js';
import { grids } from './relief-data.js';
import { places, spacing, mix, smooth, randomSeed } from './places.js';

// The trail connects the villages at game scale. Outside the street use
// the entire local survey, not a vertical extrusion of its skyline. The
// annulus starts below the walkable mesh and ends within the camera far plane.
// A shared grid lets two elevation fields crossfade on the approach road.
// Keep a full 360 degree mesh. Allocate more azimuth samples to the
// approach and overlook where a single outcrop can fill the screen.
const count=744, rows=102;
function bearing(i){
  const theta=i/count*2*Math.PI;
  return theta-.441*Math.sin(theta);
}
const vertexCount=count*rows;
const settings={
  // World units per metre near and far, then exposed rock and valley tints.
  ahsa:   [.049,.042,0xbd956f,0x857442],
  eastern:[.022,.015,0x91786a,0x856e4d],
  najd:   [.091,.058,0xb0815b,0x876347],
  hail:   [.066,.053,0x745e5c,0x4a3e3d],
  alula:  [.059,.048,0x9c583b,0x6a3121],
  jeddah: [.049,.031,0x8d766a,0x675446],
  sea:    [.037,.025,0x9e8062,0x787350],
  asir:   [.036,.032,0x78634e,0x2f3b2b]
};

// Reuse the cartographic sample positions and sub-pixel erosion across
// surveys. No per-frame allocation or work while staying in one valley.
function chart(positions){
  const points=new Float32Array(vertexCount*5);
  for(let i=0,k=0;i<count;i++){
    const a=bearing(i);
    const east=Math.sin(a),north=Math.cos(a);
    for(let j=0;j<rows;j++,k++) {
      const t=j/(rows-1);
      const radius=54+130*t;
      // Move the sample lattice slightly within each survey cell. This
      // keeps a long geodetic row from aligning with a row of triangles.
      const range=.048+.94*t+.00156*Math.sin(147*a+38*t);
      const x=east*range,s=north*range;
      positions.setXYZ(k,east*radius,0,-north*radius);
      const fold=x*16.3+s*20.8+1.36*Math.sin(31*x-18*s);
      const seam=Math.abs(Math.sin(2.05*fold+.93*Math.cos(31*x+19*s)));
      const fluting=.58*Math.sin(109*x+84*s)+.41*Math.sin(89*x-116*s+fold)+.21*Math.cos(157*x+192*s);
      points[k*5]=x;
      points[k*5+1]=s;
      const cleft=1-Math.abs(Math.sin(289*x+177*s+Math.sin(7.81*fold)));
      points[k*5+2]=(seam-.56)*2.66+.81*fluting-.94*cleft;
      points[k*5+3]=.86+.2*seam+.101*fluting+.072*Math.sin(6*fold);
      points[k*5+4]=smooth(0,.184,t);
    }
  }
  return points;
}

function trace(index,points) {
  const key=places[index].id;
  const [close,far,hue,low]=settings[key];
  const level=Math.max(0,grids[key].base);
  const color=new T.Color(hue),dark=new T.Color(low);
  const height=new Float32Array(vertexCount),tones=new Float32Array(vertexCount*3);
  const rugged=key==='asir'||key==='alula'||key==='hail';
  for(let k=0;k<vertexCount;k++) {
    const t=k%rows/(rows-1);
    const u=points[k*5],v=points[k*5+1];
    const h=altitude(key,u,v);
    const relief=h-level;
    // A broad wash at the foot of the mountains becomes bare ledges
    // higher up. The low-lying side of the Gulf and Red Sea stays open.
    const sea=key==='eastern'?smooth(.023,.119,u):
      key==='jeddah'||key==='sea'?smooth(.038,.152,-u):0;
    const surface=smooth(-27,181,relief);
    // Aja has exposed shoulders, the sandstone belt has steep beds, and
    // in the Sarawat the drainage gullies fall more softly below the ridge.
    const fold=points[k*5+2];
    const texture=key==='asir'?fold*(.113+.165*surface):
      key==='alula'?fold*.293:key==='hail'?fold*.367:fold*.088;
    const y=Math.max(-19,relief*mix(close,far,t)+texture);
    const shelf=rugged?-6.3*(1-smooth(.15,.47,t))+2.43*t:0;
    height[k]=mix(-24,mix(y+shelf,-11,sea),points[k*5+4]);
    const tone=points[k*5+3]*(.81+.23*surface)*(rugged?.88:1);
    const range=key==='asir'?.112+.548*surface:rugged?.19+.67*surface:.54;
    tones[k*3]=mix(dark.r,color.r,range)*tone;
    tones[k*3+1]=mix(dark.g,color.g,range)*tone;
    tones[k*3+2]=mix(dark.b,color.b,range)*tone;
  }
  if(rugged){
    // A relief basin sees less open sky than a crest. Sample both sides
    // of each gully and two channels across it with a wider baseline.
    // This is baked once into the vertex tint, including the rear slopes.
    const humid=key==='asir';
    for(let i=0;i<count;i++){
      const left=(i+count-4)%count*rows,right=(i+4)%count*rows;
      const u=(i+count-10)%count*rows,v=(i+10)%count*rows;
      for(let j=4;j<rows-5;j++){
        const k=i*rows+j,y=height[k];
        const bowl=(height[left+j]+height[right+j]+height[k+2]+height[k-2])*.25-y;
        const sideRidge=(height[u+j]+height[v+j]+height[k+4]+height[k-4])*.25-y;
        const gap=smooth(-1.5,2.9,bowl*.78+sideRidge*.58);
        const field=points[k*5+3];
        const light=(1.12-.57*gap)*(.87+.128*field);
        const scrub=humid?smooth(.805,1.045,field+.157*gap):0;
        tones[k*3]*=light*(1-.36*scrub);
        tones[k*3+1]*=light*(1+.096*scrub);
        tones[k*3+2]*=light*(1-.27*scrub);
      }
    }
  }
  return {height,tones};
}

// Tiny junipers and stone hamlets give the far escarpment scale. Their
// roots use barycentric positions inside the very triangles drawn below.
// One static batch, restricted to the final, fully resolved survey.
function highlandLife(positions,survey,rock) {
  const rand=randomSeed(73129);
  const xyz=[],rgb=[],ix=[],tone=new T.Color();
  function point(x,y,z,color,k) {
    tone.set(color).multiplyScalar(k);
    rgb.push(tone.r,tone.g,tone.b);
    xyz.push(x,y,z);
    return xyz.length/3-1;
  }
  function tree(x,y,z,h,w) {
    const green=rand()<.32?0x505331:0x303524;
    const a=rand()*6.28;
    const top=point(x+.096*h,y+h,z,green,1.5);
    for(let i=0;i<5;i++){
      const r=a+1.256637*i,d=w*(.82+.29*rand());
      const u=x+d*Math.cos(r),v=z+d*Math.sin(r);
      point(u,y+h*(.28+.23*rand()),v,green,.65+.59*rand());
      point(u,y-h*.44,v,green,.37);
    }
    for(let i=0;i<5;i++){
      const k=top+1+i*2,l=top+1+((i+1)%5)*2;
      ix.push(top,l,k,k,l,l+1,k,l+1,k+1);
    }
  }
  function home(x,y,z,w,h) {
    const first=xyz.length/3;
    const tint=rand()<.52?0xddc698:0x987651;
    for(const [dx,dz] of [[-1,-1],[-1,1],[1,1],[1,-1]]){
      point(x+dx*w,y-w*1.36,z+dz*w*.78,tint,.49);
      point(x+dx*w*.87,y+h,z+dz*w*.65,tint,.94);
    }
    for(let i=0;i<4;i++){
      const a=first+i*2,b=first+((i+1)%4)*2;
      ix.push(a,b,b+1,a,b+1,a+1);
    }
    const a=first+1;
    ix.push(a,a+2,a+4,a,a+4,a+6);
    // A bright projecting roof course is still legible across the valley.
    for(const [dx,dz] of [[-1,-1],[-1,1],[1,1],[1,-1]])
      point(x+dx*w,y+h+.046,z+dz*w*.76,0xfbe7c8,1.11);
    const k=first+8;
    ix.push(k,k+1,k+2,k,k+2,k+3);
  }
  // Trace an equal-height line through each triangle in a cultivated
  // pocket. Its two intersections anchor a retaining wall and the lip of
  // the uphill plot. The same terrain vertices are used by the draw mesh.
  const field=survey.height,xyzField=positions.array;
  function contour(a,b,c,h){
    let ax=0,az=0,bx=0,bz=0,n=0;
    for(let e=0;e<3;e++){
      const u=e===0?a:e===1?b:c,v=e===0?b:e===1?c:a;
      const low=field[u],high=field[v];
      if((low>h)===(high>h))continue;
      const t=(h-low)/(high-low);
      const x=mix(xyzField[u*3],xyzField[v*3],t);
      const z=mix(xyzField[u*3+2],xyzField[v*3+2],t);
      if(n++){bx=x;bz=z;}else{ax=x;az=z;}
    }
    const len=Math.hypot(ax-bx,az-bz);
    if(n!==2||len<.033)return;
    const ref=field[a]>=h?a:field[b]>=h?b:c;
    const direction=(bz-az)*(xyzField[ref*3]-ax)+(ax-bx)*(xyzField[ref*3+2]-az)>0?1:-1;
    const dx=(bz-az)*direction/len*.38,dz=(ax-bx)*direction/len*.38;
    const top=h+.236;
    const stone=0x958064,grass=(Math.round(h*3) & 1)?0x8b913d:0x787c36;
    const k=point(ax,h-.093,az,stone,.33);
    point(bx,h-.093,bz,stone,.33);
    point(ax,top,az,stone,1);
    point(bx,top,bz,stone,1);
    point(ax+dx,top+.026,az+dz,grass,1.11);
    point(bx+dx,top+.026,bz+dz,grass,1.11);
    ix.push(k,k+1,k+2,k+1,k+2,k+3,k+2,k+3,k+4,k+3,k+4,k+5);
  }
  function farm(i,j){
    const lo=Math.min(field[i],field[i+1],field[j],field[j+1]);
    const hi=Math.max(field[i],field[i+1],field[j],field[j+1]);
    const step=.767;
    for(let h=step*Math.ceil(lo/step);h<hi;h+=step){
      contour(i,j,j+1,h);
      contour(i,j+1,i+1,h);
    }
  }
  for(let i=0;i<count;i++){
    const a=bearing(i);
    const district=Math.sin(a*13+1.72)+.54*Math.sin(38*a+.7);
    for(let j=11;j<rows-9;j++){
      const k=i*rows+j,l=((i+1)%count)*rows+j;
      const h=survey.height[k],dh=survey.height[k+1]-h,dl=survey.height[l]-h;
      const gradient=Math.hypot(dh,dl);
      if(h<-.63||gradient>1.61)continue;
      const clearing=district+.22*Math.cos(.34*j)+.23*Math.sin(a*17+j*.17);
      const settled=clearing>1.36&&j<61&&j>23&&gradient<.68;
      const tilled=clearing>.59&&j<68&&j>18&&h>.54&&h<17.06&&gradient<1.23;
      if(tilled)farm(k,l);
      const canopy=.41+Math.cos(j*.46+a*44)*.26+Math.sin(j*.22-a*27)*.41;
      const amount=settled?1:Math.floor(rand()+Math.max(0,canopy)*(tilled?.21:1.09));
      for(let n=0;n<amount;n++){
        const u=rand(),v=rand();
        const x=mix(mix(positions.getX(k),positions.getX(k+1),u),mix(positions.getX(l),positions.getX(l+1),u),v);
        const z=mix(mix(positions.getZ(k),positions.getZ(k+1),u),mix(positions.getZ(l),positions.getZ(l+1),u),v);
        const peak=survey.height[l+1]-h;
        const y=h+dh*Math.max(0,u-v)+dl*Math.max(0,v-u)+peak*Math.min(u,v);
        if(settled&&rand()<.72)home(x,y,z,.19+.164*rand(),.37+.51*rand());
        else tree(x,y,z,.21+.39*rand(),.111+.162*rand());
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geo.setIndex(ix);
  geo.computeVertexNormals();
  const ridge=new T.Mesh(geo,rock);
  ridge.name='Asir · upland villages';
  return ridge;
}

export function makeHorizon(scene,maps) {
  const profiles=[];
  const geo=new T.BufferGeometry();
  const positions=new T.BufferAttribute(new Float32Array(vertexCount*3),3).setUsage(T.DynamicDrawUsage);
  const colors=new T.BufferAttribute(new Float32Array(vertexCount*3),3).setUsage(T.DynamicDrawUsage);
  const faces=[];
  const points=chart(positions);
  for(let i=0;i<count;i++)for(let j=1;j<rows;j++) {
    const k=i*rows+j,l=((i+1)%count)*rows+j;
    faces.push(k-1,l-1,l,k-1,l,k);
  }
  geo.setAttribute('position',positions);
  geo.setAttribute('color',colors);
  geo.setIndex(faces);
  const {texture,positionLocal:p,vec2,attribute,normalLocal,uniform,smoothstep,mix:blend,vec3}=T.TSL;
  // The skyline is beyond the near shadow atlas. Shade these samples
  // as diffuse rock and forest, with the very same sun direction as the
  // shadow camera. A shelf of mist occupies the ravines at low elevation.
  const rock=new T.MeshBasicNodeMaterial({fog:false,side:T.DoubleSide});
  const forest=uniform(0),night=uniform(0),haze=uniform(.007);
  const air=uniform(new T.Color()),sun=scene.userData.sunVector;
  const sunTint=uniform(new T.Color()),skyTint=uniform(new T.Color());
  const amber=new T.Color(0xffbc84),gold=new T.Color(0xffeed5);
  const overcast=new T.Color(0xc4d6e7),blue=new T.Color(0x708fca);
  const weight=normalLocal.mul(normalLocal);
  const fissure=texture(maps.basalt,p.zy.mul(.115)).r.mul(weight.x)
    .add(texture(maps.basalt,p.xz.mul(.124)).r.mul(weight.y))
    .add(texture(maps.basalt,p.xy.mul(.115)).r.mul(weight.z));
  const layer=vec2(p.z.sub(p.x.mul(.547)),p.y.add(p.x.mul(.058))).mul(vec2(.06,.23));
  const beds=texture(maps.strata,layer).g;
  const lichen=texture(maps.earth,p.xz.mul(.0905)).r;
  const forestFloor=texture(maps.palm,p.xz.mul(.161)).r;
  const tree=smoothstep(.057,.234,forestFloor.add(fissure.mul(.49)));
  const weathered=fissure.mul(2.4).add(beds.mul(1.81)).add(.26).clamp(.24,1.6);
  const canopy=smoothstep(.066,.61,normalLocal.y).mul(forest);
  const foliage=lichen.mul(2.18).add(tree.mul(.62)).add(.254).clamp(.34,1.5);
  const grain=blend(weathered,foliage,canopy);
  const tint=attribute('color','vec3');
  const gully=texture(maps.earth,p.xz.mul(.034).add(fissure.mul(.027))).r;
  const unplanted=smoothstep(.094,.267,gully.add(lichen.mul(.25)).add(normalLocal.y.mul(.126))).oneMinus();
  const rockface=smoothstep(.108,.319,fissure.add(beds.mul(.5)));
  const broken=forest.mul(unplanted).mul(smoothstep(.018,.24,tint.r).oneMinus());
  const source=blend(tint,tint.mul(vec3(1.39,.967,.85)),broken);
  const granite=source.mul(grain).mul(blend(1,rockface.mul(.54).add(.64),broken));
  const facing=normalLocal.dot(sun).mul(.79).add(.186).clamp();
  const shade=tree.mul(.44).add(.62).mul(canopy).add(canopy.oneMinus());
  const key=sunTint.mul(facing.mul(1.023).mul(shade)).mul(night.oneMinus());
  const skylight=skyTint.mul(normalLocal.y.mul(.128).add(.368)).mul(night.mul(-.68).add(1));
  const lit=granite.mul(key.add(skylight));
  const valley=smoothstep(-3,16,p.y).oneMinus().mul(forest);
  const distance=p.length().sub(29).max(0);
  const fogDepth=distance.mul(haze).mul(forest.mul(.194).add(.86)).add(valley.mul(.21));
  const hazeAmount=fogDepth.mul(fogDepth).negate().exp().oneMinus().mul(forest.mul(-.12).add(1));
  rock.colorNode=blend(lit,air,hazeAmount);

  const horizon=new T.Mesh(geo,rock);
  horizon.name='Local elevation survey';
  horizon.frustumCulled=false;
  scene.add(horizon);
  const normals=new T.BufferAttribute(new Float32Array(vertexCount*3),3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('normal',normals);
  // Compute slope normals once per survey. During a crossing the endpoints
  // already have matching vertices, so only three linear blends are needed.
  function profile(index) {
    if(profiles[index])return profiles[index];
    const sample=trace(index,points);
    for(let j=0;j<vertexCount;j++)positions.array[j*3+1]=sample.height[j];
    geo.computeVertexNormals();
    sample.normals=normals.array.slice();
    profiles[index]=sample;
    return sample;
  }
  let district=-1,progress=-1,upland;
  return (state,camera,y)=>{
    const a=Math.max(0,Math.min(places.length-2,Math.floor(state.s/spacing)));
    const b=a+1;
    const t=smooth(a*spacing+45,b*spacing-45,state.s);
    horizon.position.set(camera.position.x*.944,y-.95,camera.position.z+.046*(state.s-(a+t)*spacing));
    forest.value=a===places.length-2?t:0;
    air.value.copy(scene.fog.color);
    night.value=state.night;
    haze.value=scene.fog.density;
    skyTint.value.copy(overcast).lerp(blue,state.night);
    sunTint.value.copy(gold).lerp(amber,state.twilight);
    if(!upland&&forest.value===1) {
      const last=places.length-1;
      upland=highlandLife(positions,profile(last),rock);
      horizon.add(upland);
    }
    if(upland)upland.visible=forest.value===1&&state.tier>=2;
    if(district===a&&Math.abs(t-progress)<.004&&t!==0&&t!==1)return;
    if(district===a&&t===progress)return;
    [district,progress]=[a,t];
    const left=profile(a),right=profile(b);
    const p=positions.array,c=colors.array,n=normals.array;
    if(t===0||t===1) {
      const one=t?right:left;
      for(let j=0;j<vertexCount;j++)p[j*3+1]=one.height[j];
      c.set(one.tones);
      n.set(one.normals);
    } else {
      for(let j=0;j<vertexCount;j++)p[j*3+1]=mix(left.height[j],right.height[j],t);
      for(let j=0;j<c.length;j++){
        c[j]=mix(left.tones[j],right.tones[j],t);
        n[j]=mix(left.normals[j],right.normals[j],t);
      }
    }
    positions.needsUpdate=colors.needsUpdate=normals.needsUpdate=true;
  };
}
