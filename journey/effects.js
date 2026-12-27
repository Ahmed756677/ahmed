import * as T from './vendor/three.js';
import { Scenery, radialTexture } from './scenery.js';
import { makeWake, waveY } from './tide.js';
import { encounters, gateLift } from './encounters.js';
import { actionProgress } from './experience.js';
import { clamp, places, stops, pointFor, randomSeed, spacing, smooth, mix, lastStep } from './places.js';

function starTexture() {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=128;
  const ctx=canvas.getContext('2d');
  ctx.translate(64,64);
  ctx.beginPath();
  for(let i=0;i<16;i++) {
    const angle=i*Math.PI*.125;
    const r=i%2===1?10:i%4===0?56:23;
    ctx.lineTo(Math.sin(angle)*r, -Math.cos(angle)*r);
  }
  ctx.closePath();
  ctx.shadowBlur=10;
  ctx.shadowColor='#ffac2e';
  ctx.fillStyle='#fffde9';
  ctx.strokeStyle='#e7982e';
  ctx.lineWidth=4;
  ctx.stroke();
  ctx.fill();
  return new T.CanvasTexture(canvas);
}

function makeWheel(scene,materials) {
  const parts=new Scenery(0,materials,27);
  const p=pointFor(0);
  const rim=(a,r,z=0)=>[Math.cos(a)*r,Math.sin(a)*r,z];
  const step=Math.PI/12;
  for(let i=0;i<24;i++){
    const a=i*step, next=a+step;
    const wood=[0xa6693c,0xb37b49,0x8a502c,0xa76533][i%4];
    parts.beam(rim(a,.49),rim(next,.49),.052,wood,9);
    for(const z of [-.032,.032]){
      parts.beam(rim(a,.517,z),rim(next,.517,z),.011,0x48392e,6);
    }
    if(i%3===0) {
      parts.beam(rim(a,.08),rim(a,.466),.041,wood,8,.028);
      parts.beam(rim(a,.409),rim(a,.466),.038,0x563b29,8,.036);
      parts.beam(rim(a,.488,.038),rim(a,.488,.068),.018,0xdfaa55,7);
    }
  }
  for(const [z,r,d,tint] of [[-.21,.089,.29,0x6b4027],[.022,.135,.14,0x9d6232],
    [.039,.146,.054,0x423830],[.106,.095,.046,0xb1854d],[.135,.058,.043,0x50392c]]){
    parts.beam([0,0,z-d*.5],[0,0,z+d*.5],r,tint,16);
  }
  // A wooden crank turns with the rim as the gate opens.
  parts.beam([0,.493,.03],[0,.493,.185],.021,0x48382d,10);
  parts.beam([0,.493,.081],[0,.493,.171],.035,0xc18b56,9);
  const wheel=parts.finish();
  wheel.position.set(p.x,p.y,-p.s+.205);
  scene.add(wheel);
  return wheel;
}

export function makeEffects(scene,materials) {
  const placesInMotion=encounters(scene,materials);
  const wheel=makeWheel(scene,materials);
  const wake=makeWake();
  const marker=new T.Sprite(new T.SpriteMaterial({ map:starTexture(),transparent:true,depthWrite:false,fog:false }));
  marker.renderOrder=3;
  scene.add(marker);
  const glow=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    map:materials.halo, transparent:true, blending:T.AdditiveBlending,depthWrite:false,fog:false,
  }),340);
  glow.frustumCulled=false;
  glow.renderOrder=2;
  scene.add(glow);
  // Let the entrance lamp wash the steps and the souk lamp reach the stall.
  // Share a single, short-range, shadowless light across all the districts.
  const lamplight=new T.PointLight(0xffa144,0,7.4,2);
  scene.add(lamplight);
  const shadow=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    map:radialTexture([[0,1],[.5,.69],[1,0]]),transparent:true,color:0x451e12,opacity:.46,depthWrite:false,
  }));
  shadow.rotation.x=-Math.PI/2;
  scene.add(shadow);
  const pivot=new T.Object3D();
  const tint=new T.Color();
  const seed=randomSeed(8431);
  const particles=Array.from({length:65},()=>[seed(),seed(),seed(),seed()]);
  const flames=new T.Group();
  for(let i=0; i<5; i++) {
    const flame = new T.Mesh(new T.OctahedronGeometry(.5,0),
      new T.MeshBasicMaterial({color:i%2?0xff9b2b:0xffcf50}));
    flame.position.set(Math.sin(i*3)*.14,.26,Math.cos(i*3)*.14);
    flames.add(flame);
  }
  const camp=pointFor(stops.najd);
  flames.position.set(camp.x,camp.y,-camp.s);
  scene.add(flames);
  let count=0;
  function sparkle(x,y,z,size,paint,h=size) {
    if (count>=glow.instanceMatrix.count) return;
    pivot.position.set(x,y,z);
    pivot.scale.set(size,h,1);
    pivot.updateMatrix();
    glow.setMatrixAt(count,pivot.matrix);
    glow.setColorAt(count,tint.set(paint));
    count++;
  }
  function update(state,camera,y,lamps) {
    const { index,x,s,earned,time:t }=state;
    const here=pointFor(index);
    const active=earned.has(index);
    const foam=wake(state);
    const bob=.07*Math.sin(t*2.15);
    shadow.visible=!state.boating;
    shadow.scale.set(1.98,2.8,1);
    shadow.position.set(x,y+.027,-s);
    pivot.quaternion.copy(camera.quaternion);
    count=0;
    lamplight.intensity=0;
    placesInMotion(state,camera,sparkle);
    for (const l of lamps) {
      const beacon = l.unlocksAt===stops.eastern;
      if (Math.abs(l.z+s)>(beacon?85:54) || Math.abs(l.x-x)>47) continue;
      if (l.unlocksAt !== null && !earned.has(l.unlocksAt)) continue;
      if (l.nightOnly) {
        const size=l.size*Math.min(1,state.night+state.twilight*.47);
        if (l.illuminate) {
          lamplight.position.set(l.x,l.y,l.z);
          lamplight.intensity=4.2*size;
        }
        if (size>.04 && count<150) sparkle(l.x,l.y,l.z,size,l.tint,size*.83);
        continue;
      }
      const delay = Math.min(2,Math.hypot(l.x-here.x,l.z+here.s)*(beacon?.023:.052));
      const amount = l.unlocksAt === index ? smooth(delay,delay+.29,3.9-state.flash) : 1;
      if (amount) sparkle(l.x,l.y,l.z,l.size*amount*(beacon?1.65:1),l.tint);
    }
    marker.visible=!state.sceneryOnly && !state.reception && !active && state.distance<58;
    if(marker.visible) {
      const size=clamp(state.distance*.052,.51,1.17);
      marker.position.set(here.x,here.y+.92+bob,-here.s);
      marker.scale.setScalar(size);
      sparkle(here.x,here.y+.9+bob,-here.s,size*2.78,0xffbe40);
    }
    const flash=state.flash;
    if (flash>0) {
      const progress=1-flash/3.9;
      for (const [a,b,c] of particles) {
        const radius=(.4+c*2.5)*(1-Math.exp(-progress*5));
        const angle=a*6.28+progress*2.1;
        sparkle(here.x+Math.cos(angle)*radius,here.y+.6+b*progress*4.7,-here.s+Math.sin(angle)*radius,
          (.08+b*.25)*(1-progress),0xffce5b);
      }
    }
    if (index===stops.ahsa) {
      const lift=gateLift(actionProgress(state));
      wheel.rotation.z=4.71*lift;
      if (active) {
        for(let j=0;j<14;j++) {
          const k=(t*1.43+j/14)%1;
          if(k>lift)continue;
          sparkle(-2.74+.11*Math.sin(2.4*j),1.51+.051*Math.sin(Math.PI*k),
            -here.s+.31+.52*k,.046,0xb4dbdc,.021);
        }
      }
    }
    if(!state.sceneryOnly&&(index===stops.ahsa||index===stops.najd||index===stops.asir)) {
      for (const [a,b,c,d] of particles) {
        if (count>48+(state.tier??2)*39)break;
        const z=-s+((a*46+s)%46+46)%46-35;
        sparkle(32*(b-.5)+Math.sin(.65*t+a*20),y+.36+c*3.25+.28*Math.sin(t*a+d*7),z,
          .054+d*.125*(.54+.46*Math.sin(t*1.5+c*60)),0xffdf76);
      }
    }
    flames.visible=index===stops.najd&&active;
    if (flames.visible) {
      flames.children.forEach((flame,i)=>{
        const h=.55+.16*Math.sin(t*7.8+i*2.5);
        flame.scale.set(.33,h,.33);
        flame.position.y=h*.33;
        flame.rotation.z=.19*Math.sin(t*6+i);
      });
      sparkle(camp.x,camp.y+.39,-camp.s,2.9,0xff7e25);
      for (let j=0;j<12;j++) {
        const d=(t*.6+j*.33)%1;
        sparkle(camp.x+Math.sin(j*.81+t)*d*.38,camp.y+.44+d,-camp.s+Math.cos(j)*d*.22,.1*(1-d),0xffc948);
      }
    }
    if (active&&index===stops.alula) {
      // Lift the light out of the brass sight and let it sail through the arch.
      const u=smooth(.08,3.34,3.9-flash);
      const sx=here.x*(1-u), sy=mix(here.y,14.8,u)+1.15*Math.sin(u*Math.PI);
      const sz=mix(-here.s,-index*spacing-17,u);
      sparkle(sx,sy,sz,1+u*2,0xffd977);
      for(let i=0;i<10;i++) sparkle(sx+Math.sin(i+t)*1.1*u,sy+.85*Math.sin(t*1.36+i)*u,sz,.28,0xffde6c);
    }
    if (active&&index===stops.jeddah) {
      sparkle(here.x,here.y,-here.s,2.6+.22*Math.sin(5.21*t),0xffad38);
      sparkle(here.x,here.y,-here.s+.193,.72,0xffffbd);
    }
    if(state.boating) {
      if (active && state.distance < 35) {
        const ring = 1.7+((t*.87)%2.8);
        for(let i=0;i<54;i++) {
          const theta=i*2.399;
          const r=ring+.13*Math.sin(i*.74+t);
          sparkle(here.x+r*Math.cos(theta),.106,-here.s+r*Math.sin(theta),.36,0x26ffed,.17);
        }
        sparkle(here.x,here.y+.17,-here.s,1.88+.28*Math.cos(t*1.95),0x52ffe0);
      }
      for(let j=0;j<foam.length;j++){
        const contact=foam[j],age=t-contact.t;
        const strength=(1-smooth(.03,3.5,age))*Math.min(1,contact.speed*.28);
        for(const sign of [-1,1]){
          const spread=sign*(.45+age*.62+.06*Math.sin(12*contact.t));
          const px=contact.x+contact.c*spread,pz=contact.z+contact.s*spread;
          const size=(.43+.24*Math.cos(j*.61))*strength;
          sparkle(px,waveY(px,pz,t)+.055,pz,size,active?0x50eaff:0xdaf8fc,size*.39);
        }
      }
    }
    if(active && index===stops.asir) {
      // Bring the eight stars down to the gold caps of the overlook railing.
      if(earned.size===places.length && s>lastStep-23) {
        const light=smooth(lastStep-23,lastStep-7,s);
        for(let i=-4;i<=4;i++) if (i) {
          const cap=-lastStep+i*i*.08-.7;
          sparkle(i*2.04,places[index].height+1.04,cap,light*(.74+.11*Math.sin(t*1.9+i)),0xffcc64);
        }
      }
      for(const [a,b,c] of particles) {
        const d=(a+t*.098)%1;
        sparkle(here.x-d*24,here.y+Math.sin(d*6.2)*1.3+b*5*d,-here.s+(c-.5)*17*d,.24,0xffda80);
      }
    }
    glow.count=count;
    if (count) {
      glow.instanceMatrix.needsUpdate=true;
      glow.instanceColor.needsUpdate=true;
    }
  }
  return update;
}
