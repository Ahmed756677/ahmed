import * as T from './vendor/three.js';
import { seaStart, seaEnd, mix, smooth } from './places.js';
import { footHeight } from './motion.js';
import { floatHull } from './tide.js';

export function makeHarbour(traveller){
  const {camel,boat,person}=traveller;
  const from=new T.Vector3(),to=new T.Vector3(),contact=new T.Vector3();
  const up=new T.Vector3(0,1,0);
  return state=>{
    const shore=Math.abs(state.s-seaStart)<Math.abs(state.s-seaEnd)?seaStart:seaEnd;
    const side=shore===seaStart?1:-1;
    const crossing=state.handoff;
    if(Math.abs(state.s-shore)>36 || state.reception)return;
    const quay=shore-1.82*side,berth=shore+2.46*side;
    const reach=state.boating?quay:berth;
    const angle=side<0?Math.PI:0;
    const x=crossing?state.x:0;
    const y=footHeight(x,reach)-footHeight(state.x,state.s);
    const moored=state.boating?camel.rig:boat;
    moored.visible=true;
    moored.position.set(x-state.x,y,state.s-reach).applyAxisAngle(up,state.heading);
    moored.rotation.set(0,state.heading-angle,0,'YXZ');
    if(!state.boating) {
      boat.userData.trim(state.time,0,0,state.reduced);
      const sea=floatHull(x,-reach,angle,state.time);
      moored.position.y+=sea.y;
      if(!state.reduced){moored.rotation.x=sea.pitch;moored.rotation.z=sea.roll;}
    }
    if(!crossing || state.reduced)return;
    const p=crossing.progress;
    const u=smooth(.04,.97,state.boating?p:1-p);
    // Convert between the saddle and the rear thwart through the same world
    // frame. When the transition ends the seat takes over with no second rider.
    camel.body.localToWorld(from.set(0,2.282,-.136));
    boat.localToWorld(to.set(0,.479,.71));
    contact.lerpVectors(from,to,u);
    contact.y+=.37*Math.sin(Math.PI*u);
    contact.x+=.56*Math.sin(Math.PI*u);
    person.hips.position.copy(person.hips.parent.worldToLocal(contact));
    person.torso.rotation.x=.23*Math.sin(Math.PI*u)-.05;
    for(const {thigh,shin,s} of person.legs){
      thigh.rotation.set(mix(.68,1.4,u)-.48*Math.sin(Math.PI*u),0,s*mix(.54,.10,u));
      shin.rotation.x=mix(-.94,-.44,u);
    }
    for(const {arm,fore,s} of person.arms){
      arm.rotation.set(mix(.5,.18,u),0,s*(.075+.44*Math.sin(Math.PI*u)));
      fore.rotation.x=mix(.88,.5,u);
    }
  };
}
