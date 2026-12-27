import * as T from './vendor/three.js';
import { gauntlet, makePerson } from './traveller.js';
import { createFalcon } from './falcon.js';
import { arrive, footHeight } from './motion.js';
import { smooth, mix } from './places.js';

// One wrist coordinate anchors the shared leather glove and the falcon's feet.
export { gauntlet };

export function makeReception(scene,materials) {
  const root=new T.Group();
  const person=makePerson(root,materials);
  const {arm,fore}=person.arms[1];
  const wrist=gauntlet(fore,materials);
  const falcon=createFalcon(materials);
  root.add(falcon.root);
  person.hips.rotation.y=2.42;
  person.arms[0].arm.rotation.set(.21,0,-.14);
  person.arms[0].fore.rotation.x=.15;
  for(const {thigh,shin,s} of person.legs){
    thigh.rotation.set(s*.12,0,s*.118);
    shin.rotation.x=-.04;
  }
  const base={};
  arrive(base,0);
  const height=footHeight(base.x,base.s);
  person.hips.position.set(1.03,height+.82,1.23-base.s);
  root.visible=false;
  scene.add(root);
  const contact=new T.Vector3(),target=new T.Vector3();
  const camOffset=new T.Vector3();
  const ledge=new T.Group();
  const slab=new T.Mesh(new T.CylinderGeometry(.98,1.26,1,11),
    new T.MeshLambertMaterial({color:0x786650}));
  ledge.add(slab);
  // Both ends of the trip use one falconer. Transfer the standing pose to
  // Asir for take-off, leaving the ground camera free for the mounted rider.
  function release(sky,f,start,reduced) {
    ledge.visible=f.phase==='takeoff'&&!reduced;
    if(!ledge.visible)return;
    if(!ledge.parent)sky.add(ledge);
    if(person.hips.parent!==ledge)ledge.add(person.hips);
    const p=f.progress;
    const side=(f.x-start.x)*Math.cos(f.heading)-(f.s-start.s)*Math.sin(f.heading);
    const launchX=start.x+side*Math.cos(f.heading),launchZ=-start.s+side*Math.sin(f.heading);
    person.hips.position.set(0,.82,0);
    person.torso.rotation.x=-.032;
    person.head.userData.matchFace?.();
    person.head.rotation.set(-.12+.49*smooth(.07,.64,p),-.36+.54*smooth(.08,.74,p),0);
    arm.rotation.set(1.46,0,.14);
    fore.rotation.set(.513,0,-.03);
    ledge.position.set(0,0,0);
    wrist.getWorldPosition(contact);
    ledge.position.set(launchX-contact.x,start.y-contact.y,launchZ-contact.z);
    const height=Math.max(.05,ledge.position.y-start.ground);
    slab.scale.y=height+.3;
    slab.position.y=-(height+.3)*.5;
    const lower=smooth(.12,.47,p);
    arm.rotation.x-=.67*lower;
    fore.rotation.x-=.22*lower;
  }
  function place(state,camera) {
    const f=state.flight;
    const approach=f.approach||f;
    if(person.hips.parent!==root){
      root.add(person.hips);
      person.hips.position.set(1.03,height+.82,1.23-base.s);
    }
    const p=f.progress,hold=state.handoff?.progress??0;
    const reduced=state.reduced;
    const tension=reduced?0:Math.sin(hold*8.4)*Math.exp(-hold*4);
    arm.rotation.set(1.12-.18*tension,0,.14);
    fore.rotation.set(.55-.13*tension,0,-.03);
    person.torso.rotation.x=-.025-.022*tension;
    person.head.userData.matchFace?.();
    person.head.rotation.set(-.04-.19*smooth(.31,1,p)+tension*.031,-.39+.07*p,0);
    wrist.getWorldPosition(contact);

    const end=smooth(.32,1,p);
    const run=(1-p)**1.66;
    const lateral=Math.sin(approach.heading)*.52;
    const path=reduced?0:run*(6.7+approach.speed*.27);
    falcon.root.position.copy(contact);
    falcon.root.position.x-=path*(.64+lateral*(1-p));
    falcon.root.position.y+=path*(.41+.28*(1-p))+.088*Math.sin(p*Math.PI);
    falcon.root.position.z+=path*.94;
    // Show the span during the flare, then turn to face the falconer.
    const turn=reduced?1:smooth(.04,.54,hold);
    const face=mix(-.56,-1.84,smooth(.53,.98,p));
    falcon.root.rotation.set(f.pitch*(1-end),mix(face,-1.524,turn)+(1-end)*f.bank*.31,.082*(1-end),'YXZ');
    falcon.update({...f,time:f.time+hold*2.12,fold:hold,glance:reduced?0:-.185*Math.sin(hold*Math.PI)},reduced);
    // Pull alongside the bird. Maintain a stable horizon and do not aim
    // below the wrist when the arm gives under the weight of the landing.
    const close=reduced?1:smooth(.08,.99,p);
    const portrait=Math.max(1,1.03/camera.aspect);
    const reveal=reduced?0:smooth(.68,1,hold);
    camOffset.set(mix(.06,.257-.103*turn,close)-.59*reveal,mix(.72,.229,close)+.46*reveal,mix(1.64,.824-.026*turn,close)+1.81*reveal);
    camOffset.multiplyScalar(portrait*(1-.175*hold));
    camera.position.copy(falcon.root.position).add(camOffset);
    target.copy(falcon.root.position);
    target.x+=.133*close+.45*reveal;
    target.y+=.164;
    target.z-=.072*close+.58*reveal;
    camera.lookAt(target);
    return {...state,...base,reception:true,focus:camera.position.distanceTo(target),flight:null,night:1,twilight:0,sunHeight:-1,flash:0};
  }
  return {root,place,release};
}
