import * as T from './vendor/three.js';

const {sin,cos,PI}=Math;
const {smoothstep}=T.MathUtils;
const tau=2*PI;
export const bell=(x,c,w)=>Math.exp(-(((x-c)/w)**2));
export const signedPower=(x,n)=>Math.sign(x)*Math.abs(x)**n;

// Interpolate whole sections together so a changing radius follows the same
// path as its centre. Also used to lay trim directly on the parent's outline.
export function spline(points,t) {
  const end=points.length-1,k=Math.max(0,Math.min(end,t*end)),i=Math.min(Math.floor(k),end-1);
  const u=k-i,a=points[Math.max(i-1,0)],b=points[i],c=points[i+1],d=points[Math.min(i+2,end)];
  return b.map((x,j)=>x+.5*u*(c[j]-a[j]+u*(2*a[j]-5*x+4*c[j]-d[j]+u*(3*(x-c[j])+d[j]-a[j]))));
}

const mirror=x=>Math.abs(x-2*Math.floor((x+1)*.5));

// Multiple cut panels, bindings and fittings share one indexed mesh per joint.
// Each sample carries [x, y, z, optional ambient shade]. Fabric coordinates
// are reflected within the assigned quadrant, never across an atlas border.
class Pattern {
  points=[]; colors=[]; dress=[]; occlusion=[]; indices=[]; seams=[];
  patch(cols,rows,point,tint,texture=null,closed=false) {
    const color=new T.Color(tint);
    const [tile=0,across=1,along=1,strength=.88,project]=texture||[];
    const x0=.012+.5*(tile%2),y0=.988-.5*Math.floor(tile/2);
    for(let j=0;j<=rows;j++){
      const v=j/rows;
      if(closed)this.seams.push(this.occlusion.length,this.occlusion.length+cols);
      for(let i=0;i<=cols;i++){
        const u=i/cols,p=point(u,v,i,j);
        const n=this.occlusion.length;
        this.points.push(p[0],p[1],p[2]);
        this.colors.push(color.r,color.g,color.b);
        this.occlusion.push(p[3]??1);
        if(texture) {
          const [s,t]=project?project(u,v,p):[u,v];
          this.dress.push(x0+.476*mirror(s*across),y0-.476*mirror(t*along),strength);
        } else this.dress.push(0,0,0);
        if(i&&j)this.indices.push(n-cols-2,n-cols-1,n,n-cols-2,n,n-1);
      }
    }
  }
  // An oval loft in decreasing Y. Narrow terminal sections give a rounded
  // return at hems and a gentle taper at toes, fingers and ears.
  loft(rows,sides,tint,texture=null,detail=2) {
    this.patch(sides,(rows.length-1)*detail,(u,v)=>{
      const [y,rx,rz,x=0,z=0,shade=1]=spline(rows,v);
      return [x+rx*sin(u*tau),y,z+rz*cos(u*tau),shade];
    },tint,texture,true);
  }
  oval(center,radii,tint,texture=null,cols=12,rows=7) {
    this.patch(cols,rows,(u,v)=>{
      const a=u*tau,t=(v-.5)*PI,r=cos(t);
      return [center[0]+radii[0]*r*sin(a),center[1]-radii[1]*sin(t),center[2]+radii[2]*r*cos(a)];
    },tint,texture,true);
  }
  // A transported frame keeps curved leather piping, the agal and wire
  // rings joined even where a bend passes through a vertical tangent.
  cord(path,r,tint,segments=12,sides=6,texture=null) {
    const points=Array.from({length:segments+1},(_,j)=>new T.Vector3().fromArray(path(j/segments)));
    const tangent=new T.Vector3(),axis=new T.Vector3(),normal=new T.Vector3();
    const closed=points[0].distanceToSquared(points[segments])<1e-10;
    this.patch(sides,segments,(u,v,i,j)=>{
      const p=points[j];
      if(!i) {
        tangent.subVectors(points[j===segments?(closed?1:j):j+1],points[j?j-1:(closed?segments-1:0)]).normalize();
        if(!j)axis.set(Math.abs(tangent.x)>.8?0:1,Math.abs(tangent.x)>.8?1:0,0);
        normal.crossVectors(tangent,axis).normalize();
        axis.crossVectors(normal,tangent).normalize();
      }
      const width=typeof r==='function'?r(v,u):r,a=width*cos(tau*u),b=width*sin(tau*u);
      return [p.x+a*axis.x+b*normal.x,p.y+a*axis.y+b*normal.y,p.z+a*axis.z+b*normal.z];
    },tint,texture,true);
  }
  // Short, tapered locks interrupt the silhouette of the coat. Each is
  // part of the skin's index buffer and follows the same muscle deformation.
  lock(root,normal,flow,radius,tint) {
    const n=this.occlusion.length,colour=new T.Color(tint);
    const [x,y,z]=root,[nx,ny,nz]=normal,[dx,dy,dz]=flow;
    const tx=ny*dz-nz*dy,ty=nz*dx-nx*dz,tz=nx*dy-ny*dx;
    const scale=radius/Math.max(.001,Math.hypot(tx,ty,tz));
    const w=scale*tx,h=scale*ty,d=scale*tz;
    this.points.push(x-w,y-h,z-d,x+w,y+h,z+d,x+dx,y+dy,z+dz);
    this.dress.push(0,0,0,0,0,0,0,0,0);
    this.occlusion.push(.68,.73,1.21);
    for(let i=0;i<3;i++)this.colors.push(colour.r,colour.g,colour.b);
    this.indices.push(n,n+1,n+2);
  }
  // Only the dromedary needs regional undercoat colour. The authored
  // pigment varies across one continuous skin without splitting the draw.
  camelCoat(cols,rows,surface,texture,pigment) {
    const first=this.colors.length;
    this.patch(cols,rows,surface,0xc59b67,texture,true);
    const pale=new T.Color(0xefce9d),umber=new T.Color(0x774322);
    const tint=new T.Color();
    let k=first;
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++,k+=3) {
      const tone=pigment(i/cols,j/rows,this.points[k],this.points[k+1],this.points[k+2]);
      tint.fromArray(this.colors,k).lerp(tone>0?pale:umber,Math.min(1,Math.abs(tone)));
      tint.toArray(this.colors,k);
    }
  }
  geometry(){
    const g=new T.BufferGeometry();
    for(const [name,values,size] of [['position',this.points,3],['color',this.colors,3],
      ['dress',this.dress,3],['occlusion',this.occlusion,1]]){
      g.setAttribute(name,new T.Float32BufferAttribute(values,size));
    }
    g.setIndex(this.indices);
    g.computeVertexNormals();
    const n=g.attributes.normal,a=new T.Vector3(),b=new T.Vector3();
    for(let i=0;i<this.seams.length;i+=2) {
      const l=this.seams[i],r=this.seams[i+1];
      a.fromBufferAttribute(n,l).add(b.fromBufferAttribute(n,r)).normalize();
      n.setXYZ(l,a.x,a.y,a.z);
      n.setXYZ(r,a.x,a.y,a.z);
    }
    return g;
  }
}

export function sculpt(parent,materials,name,x,y,z,build) {
  const b=new Pattern();
  build(b);
  const mesh=new T.Mesh(b.geometry(),materials.figure||materials.solid);
  mesh.name=name;
  mesh.position.set(x,y,z);
  mesh.receiveShadow=true;
  parent.add(mesh);
  return mesh;
}

// Only the proximal rings move between the two frames. For a limb the
// second frame is the moving torso. The neck already lives on the torso,
// so its shoulder seam can be held at rest in the parent's coordinates.
export function bindMuscle(mesh,body,hip,weight=(_x,y)=>smoothstep(y,-.52,.013)) {
  const {position,normal}=mesh.geometry.attributes;
  const indices=[],weights=[];
  for(let i=0;i<position.count;i++){
    const f=weight(position.getX(i),position.getY(i),position.getZ(i));
    if(f>0){indices.push(i);weights.push(f);}
  }
  const p=position.array.slice(),n=normal.array.slice();
  const q=new T.Quaternion(),inv=new T.Quaternion(),offset=new T.Vector3();
  const previous=new T.Quaternion(),last=new T.Vector3();
  const v=new T.Vector3(),rest=new T.Vector3();
  position.setUsage(T.DynamicDrawUsage);
  normal.setUsage(T.DynamicDrawUsage);
  return ()=>{
    inv.copy(mesh.quaternion).invert();
    if(body) {
      q.multiplyQuaternions(inv,body.quaternion);
      offset.copy(hip).applyQuaternion(body.quaternion).add(body.position)
        .sub(mesh.position).applyQuaternion(inv);
    } else q.copy(inv);
    if(last.distanceToSquared(offset)<1e-10 && 1-Math.abs(previous.dot(q))<1e-10)return;
    previous.copy(q);
    last.copy(offset);
    for(let k=0;k<indices.length;k++){
      const i=indices[k]*3,f=weights[k];
      rest.fromArray(p,i);
      v.copy(rest).applyQuaternion(q).add(offset);
      rest.lerp(v,f).toArray(position.array,i);
      rest.fromArray(n,i);
      v.copy(rest).applyQuaternion(q);
      rest.lerp(v,f).normalize().toArray(normal.array,i);
    }
    position.needsUpdate=normal.needsUpdate=true;
  };
}

// Blend the rest surface through a moving joint, including the normals.
// Only the rows that can bend need updating, and a held pose costs no writes.
export function bindCloth(mesh,pivot,influence) {
  const {position,normal}=mesh.geometry.attributes;
  const weights=[],indices=[];
  for(let i=0;i<position.count;i++){
    const w=influence(position.getX(i),position.getY(i),position.getZ(i));
    if(w>0){indices.push(i);weights.push(w);}
  }
  const p=position.array.slice(),n=normal.array.slice();
  const rest=new T.Quaternion(),last=new T.Quaternion(),turn=new T.Quaternion(),v=new T.Vector3();
  position.setUsage(T.DynamicDrawUsage);
  normal.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled=false;
  // A second disjoint panel (the loose point of the shemagh) may have
  // a different pivot. Keep both deformations on the same draw.
  const previous=mesh.onBeforeRender;
  mesh.onBeforeShadow=mesh.onBeforeRender=()=>{
    previous();
    const q=pivot.quaternion;
    if(q.equals(last))return;
    last.copy(q);
    const origin=pivot.position;
    let w=-1;
    for(let k=0;k<indices.length;k++){
      if(w!==weights[k])turn.slerpQuaternions(rest,q,w=weights[k]);
      const i=indices[k]*3;
      v.fromArray(p,i).sub(origin).applyQuaternion(turn).add(origin).toArray(position.array,i);
      v.fromArray(n,i).applyQuaternion(turn).toArray(normal.array,i);
    }
    position.needsUpdate=normal.needsUpdate=true;
  };
}

const cotton=0xfbf9f1;
// Long hanging creases run from hip to ankle. Only the compressed side of
// the joint gathers into transverse folds. Stagger the two sides so a crease
// runs out at the seam instead of wrapping all the way around the leg.
function wrinkle(a,t,side,leg) {
  const out=side*sin(a),rear=cos(a);
  const phase=.43*side+(leg?.74:.08);
  const diagonal=t+.063*out+.041*rear+.023*sin(2*a+t*2.7+phase);
  const line=a+phase*.26+.23*sin(5*t+phase)+.13*rear*sin(10*t+1.1);
  const pleat=sin(7*line)+.65*sin(12*line+1.8*t)+.32*cos(19*line-2*t);
  const tuck=bell(sin(4.5*line+1.17),0,.22)*(.6+.4*cos(4*a+.7*t));
  const lengthwise=(leg?.005:.0033)*(pleat-1.32*tuck);
  const inside=leg?rear:-rear;
  const crush=bell(t,leg?.578:.659,leg?.16:.144)*smoothstep(inside,-.57,.76);
  const gather=bell(t,leg?.197:.866,.114);
  const ridge=.0054*sin(48*diagonal+phase)+.0025*cos(75*diagonal+1.6*rear+phase);
  const dart=bell(diagonal,leg?.57:.666,.022)-.72*bell(diagonal,leg?.538:.634,.026);
  const fold=lengthwise*(.75+.32*out)+crush*(ridge-.008*dart)+gather*ridge*.61;
  return [fold,.984+Math.min(0,fold)*14-.071*crush-.044*tuck];
}

export function garment(parent,materials,s,leg) {
  const hinge=leg?.392:.271,end=leg?.713:hinge+.17;
  const start=leg?-.087:-.076,span=end-start;
  const x=leg?s*.112:s*.186,y=leg?0:.457;
  const part=sculpt(parent,materials,leg?'Thobe · gathered skirt':'Thobe · sleeve',x,y,0,b=>{
    const shell=(u,v)=>{
      const a=tau*u,h=start+v*span,face=cos(a),outside=s*sin(a);
      const [offset,shade]=wrinkle(a,v,s,leg);
      const cap=Math.sqrt(.0001+1-(1-smoothstep(v,0,.146))**2);
      const cuff=leg?smoothstep(v,.878,.987):smoothstep(h,hinge+.082,hinge+.128);
      const tension=offset*(1-cuff*.83)*smoothstep(v,.053,.23);
      const drift=leg?0:s*.023*smoothstep(h,-.03,hinge);
      if(leg){
        const knee=bell(v,.598,.109),calf=bell(v,.761,.12);
        // One loose thobe panel continues over the knee, wrapping around
        // the calf and falling farther behind it. The front is pulled taut
        // over the kneecap and the inside is pressed against the blanket.
        const fall=smoothstep(v,.14,.35)*(1-smoothstep(v,.714,.872));
        const spread=fall*smoothstep(outside,-.9,.44)*smoothstep(face,-.69,.83);
        const hem=smoothstep(v,.696,.94);
        const slack=.009*sin(3*a+1.4*s)+.004*cos(7*a+v);
        const base=.115-.044*smoothstep(v,.21,.702)+.008*calf+.006*knee-.019*cuff;
        const width=cap*(base+tension+.011*spread-.012*knee*Math.max(0,-outside));
        const depth=cap*(base+.013+tension+.05*spread+.012*knee-.012*cuff);
        const rake=.019*fall*face+.008*outside;
        return [sin(a)*width+s*.005*fall,-h-rake-hem*(.018*face+slack),
          depth*face-.011*v+.006*calf,.96*shade-.155*Math.max(0,-outside)-.072*hem];
      }
      // Deltoid, narrow elbow, then a little weight hanging below the
      // bent forearm. Keep the gauntlet clear above and below the wrist.
      const bicep=bell(v,.28,.203),elbow=bell(v,.669,.086),lower=bell(v,.786,.102);
      const base=.063+.016*bicep-.011*elbow+.005*lower-.025*cuff;
      const width=cap*(base+tension-.0035*Math.max(0,-outside));
      const depth=cap*(base+tension+.004*lower+.007*elbow);
      const slack=(.009*bicep+.013*lower+.007*elbow)*(1-cuff);
      const fore=-.022*smoothstep(h,hinge,hinge+.139);
      return [drift+sin(a)*width,-h,fore+slack+face*depth,shade-.07*elbow-.095*cuff];
    };
    b.patch(40,56,shell,cotton,null,true);
    // A bias-cut overlap falls across each thigh and tapers at the shin.
    // It moves with the same hinge weights as the underlying sleeve.
    if(leg){
      const overlap=(u,v)=>{
        const turn=.61-.67*v+.12*sin(v*PI)+.047*s;
        const f=.43+.57*sin(PI*v);
        const a=s*(turn+u*1.73*f);
        const t=.093+.762*v+.069*(1-u)*sin(PI*v)-.085*u*u*v;
        const p=shell(a/tau,t);
        const seam=.004+.011*sin(PI*u)+.008*sin(2*PI*u+2*v)*sin(PI*u);
        const lift=seam*smoothstep(v,0,.13);
        return [p[0]+sin(a)*lift,p[1]-.032*sin(PI*u)*v,
          p[2]+cos(a)*lift+.019*(1-u)*sin(PI*v),p[3]*(.87+.16*sin(PI*u))];
      };
      b.patch(16,36,overlap,cotton);
      b.cord(t=>overlap(t,1),.0022,0xe4d9c9,21,5);
      b.cord(t=>overlap(0,t),.0017,0xe9e2d4,32,4);
    }
    const binding=(u,v)=>{
      const p=shell(u,(leg?.976:.928)+(leg?.024:.072)*v);
      const r=.0018+.0011*sin(v*PI);
      p[0]+=r*sin(u*tau);
      p[2]+=r*cos(u*tau);
      return p;
    };
    b.patch(40,4,binding,0xeeeae0,null,true);
    b.cord(t=>binding(t,.1),.001,0xc8bfae,40,4);
    if(!leg) {
      const button=binding(s>0?.235:.765,.59);
      b.oval(button,[.0029,.0051,.0051],0xc5b392,null,8,5);
      b.cord(t=>binding(t,.9),.00082,0xe0d4c3,40,4);
    }
    // Return the cloth to the wrist or ankle without an open cuff.
    b.patch(40,2,(u,v)=>{
      const p=binding(u,1),f=v*(leg?.025:.016);
      return [p[0]-sin(u*tau)*f,p[1]+.006*v,p[2]-cos(u*tau)*f,1-.59*v];
    },cotton,null,true);
  });
  const pivot=new T.Group();
  pivot.position.set(leg?0:s*.023,-hinge,0);
  part.add(pivot);
  const width=leg?.135:.083;
  bindCloth(part,pivot,(_x,y)=>smoothstep(-y,hinge-width,hinge+width));
  return [part,pivot];
}
