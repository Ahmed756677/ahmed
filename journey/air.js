import * as T from './vendor/three.js';
import { createFalcon } from './falcon.js';
import { createAirLand } from './air-land.js';
import { smooth } from './places.js';
import { route, groundHeight, clamp, gateRadius, gateHeight, landingRadius } from './flight.js';

const tau = 2 * Math.PI;
const moonlight = new T.Vector3(.44, .216, .86).normalize();
const up = new T.Vector3(0, 1, 0);

function paintedSprite(draw) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const context = canvas.getContext('2d');
  context.translate(128, 128);
  draw(context);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

function glowTexture() {
  return paintedSprite(c => {
    const halo = c.createRadialGradient(0, 0, 0, 0, 0, 128);
    halo.addColorStop(0, '#ffffff');
    halo.addColorStop(.12, '#ffffffae');
    halo.addColorStop(.42, '#ffffff34');
    halo.addColorStop(1, '#ffffff00');
    c.fillStyle = halo;
    c.fillRect(-128, -128, 256, 256);
  });
}

function shine(map, color, opacity, size, fog = true) {
  const sprite = new T.Sprite(new T.SpriteMaterial({ map, color, opacity, fog, transparent: true,
    blending: T.AdditiveBlending, depthWrite: false }));
  sprite.scale.setScalar(size);
  return sprite;
}

function nightSky(scene, glow, maps) {
  const sky = new T.Group();
  const sphere = new T.SphereGeometry(860, 56, 48);
  const horizon = new T.Color('#566687'), middle = new T.Color('#193662'), zenith = new T.Color('#060e28');
  const position = sphere.getAttribute('position');
  const colors = [], p = new T.Vector3(), tint = new T.Color();
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i).normalize();
    tint.copy(horizon).lerp(middle, clamp(p.y * 5.7, 0, 1))
      .lerp(zenith, clamp((p.y - .12) * 2.4, 0, 1));
    const glowAmount = Math.pow(Math.max(0, p.dot(moonlight)), 24);
    colors.push(tint.r + .028 * glowAmount, tint.g + .058 * glowAmount, tint.b + .084 * glowAmount);
  }
  sphere.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  const {attribute,texture,uv,mix,smoothstep,vec2,vec3}=T.TSL;
  const dome=new T.MeshBasicNodeMaterial({side:T.BackSide,fog:false,depthWrite:false});
  const base=attribute('color','vec3');
  // The two halves of the panorama meet in a shadowed bank of cloud.
  // Reflect its angular phase on the other side of the chart to close the seam.
  const azimuth=uv().x.mul(2).sub(.341).abs();
  const u=azimuth.sub(1).abs().oneMinus();
  const elevation=uv().y.sub(.493).mul(5.73).clamp(.005,.99);
  const copper=texture(maps.copper,vec2(u,elevation)).rgb;
  const night=texture(maps.starlight,vec2(uv().x,uv().y.mul(.72).add(.25))).rgb;
  const highSky=mix(base,night.mul(vec3(.48,.63,1.04)),.58);
  const high=smoothstep(.612,.673,uv().y);
  const view=mix(copper.mul(vec3(.89,.93,1.03)).add(base.mul(.105)),highSky,high);
  dome.colorNode=mix(vec3(.074,.108,.156),view,smoothstep(.482,.509,uv().y));

  sky.add(new T.Mesh(sphere,dome));

  // Tiny camera-independent diamonds retain a clear silhouette on both backends.
  let seed = 7379;
  const random = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
  const vertices = [], starColors = [], right = new T.Vector3(), top = new T.Vector3();
  for (let i = 0; i < 1900; i++) {
    const az = random() * tau, h = .032 + random() * .965;
    const r = Math.sqrt(1 - h * h);
    p.set(Math.cos(az) * r, h, Math.sin(az) * r);
    if (p.dot(moonlight) > .9996) continue;
    const size = (.34 + random() ** 4 * 1.34) * Math.min(1, h * 8);
    right.crossVectors(p, up).normalize().multiplyScalar(size);
    top.crossVectors(right, p).multiplyScalar(1.24);
    const light = .3 + random() * .69;
    p.multiplyScalar(775);
    for (const [x, y] of [[-1,0],[0,1],[1,0],[1,0],[0,-1],[-1,0]]) {
      vertices.push(p.x + x * right.x + y * top.x, p.y + y * top.y, p.z + x * right.z + y * top.z);
      starColors.push(light, light * .97, .88);
    }
    if (i % 80 === 0) {
      const flare = shine(glow, 0xbee5ff, .45, 19, false);
      flare.position.copy(p);
      sky.add(flare);
    }
  }
  const stars = new T.BufferGeometry();
  stars.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  stars.setAttribute('color', new T.Float32BufferAttribute(starColors, 3));
  sky.add(new T.Mesh(stars, new T.MeshBasicMaterial({
    vertexColors: true, fog: false, side: T.DoubleSide, depthWrite: false
  })));
  sky.children[0].renderOrder = -10;

  const moonMap = paintedSprite(c => {
    c.fillStyle = '#fff5d1';
    c.beginPath();
    c.arc(0, 0, 118, 0, tau);
    c.fill();
    c.globalCompositeOperation = 'destination-out';
    c.beginPath();
    c.arc(39, -34, 107, 0, tau);
    c.fill();
  });
  const moon = shine(moonMap, 0xfff8e7, 1, 19, false);
  const halo = shine(glow, 0xffedca, .29, 138, false);
  moon.material.color.multiplyScalar(2.1);
  moon.position.copy(moonlight).multiplyScalar(680);
  halo.position.copy(moon.position);
  sky.add(moon, halo);
  scene.add(sky);
  return sky;
}

// A narrow brass hoop with luminous inlays and one four-pointed guide star.
// The symbol faces the pilot, including on approaches from behind the route.
function beacons(scene, glow) {
  const gate = new T.Group(), meadow = new T.Group();
  const hoop = (radius, width, color, opacity) => new T.Mesh(
    new T.RingGeometry(radius - width, radius, 80),
    new T.MeshBasicMaterial({ color, opacity, side: T.DoubleSide, transparent: true, depthWrite: false })
  );
  const rim = hoop(1, .007, 0xffdfac, .82);
  const haze = hoop(1.015, .038, 0xfeb751, .08);
  const liner = hoop(.976, .0036, 0xffda8e, .45);
  gate.add(haze, rim, liner);
  // The lit side of the hoop previews the following turn. Use the bearing
  // of the approach, so a player who missed a gate can return from either side.
  const turn=new T.Mesh(new T.RingGeometry(.974,1.006,30,1,-.47,.94),
    new T.MeshBasicMaterial({color:0xfff4c6,transparent:true,side:T.DoubleSide,depthWrite:false}));
  const lead=shine(glow,0xffda77,.9,.47);
  gate.add(turn,lead);
  const flares = [];
  const sparkle = paintedSprite(c => {
    c.fillStyle = '#fffce3';
    c.beginPath();
    c.moveTo(0, -126);
    c.quadraticCurveTo(7, -9, 100, 0);
    c.quadraticCurveTo(7, 9, 0, 126);
    c.quadraticCurveTo(-7, 9, -100, 0);
    c.quadraticCurveTo(-7, -9, 0, -126);
    c.fill();
  });
  for (let i = 0; i < 12; i++) {
    const a = i * tau / 12;
    const star = shine(sparkle, 0xffecb5, 1, i % 3 ? .055 : .151);
    star.position.set(.993 * Math.cos(a), .993 * Math.sin(a), 0);
    gate.add(star);
    if (i % 3 === 0) {
      const glint = shine(glow, 0xffc55a, .53, .28);
      glint.position.copy(star.position);
      gate.add(glint);
      flares.push(glint);
    }
  }
  gate.scale.set(gateRadius, gateHeight, gateRadius);
  const pilotStar = shine(sparkle, 0xfff2bc, 1, 6, false);
  const pilotGlow = shine(glow, 0xffb74c, .97, 14, false);

  const end = route.at(-1);
  const edge = hoop(landingRadius, .48, 0x85ffcb, .9);
  edge.rotation.x = -Math.PI / 2;
  meadow.add(edge);
  for (let i = 0; i < 12; i++) {
    const a = tau * i / 12;
    const lantern = shine(glow, 0x91ffcc, .94, 2.75);
    lantern.position.set(landingRadius * Math.cos(a), 1.19, landingRadius * Math.sin(a));
    meadow.add(lantern);
  }
  meadow.position.set(end.x, end.ground + .28, -end.s);
  // A distant vertical glimmer fades away as the pilot enters the grove.
  const glimmer = shine(glow, 0x87ffce, .7, 1);
  glimmer.scale.set(10, 40, 1);
  glimmer.position.y = 19;
  meadow.add(glimmer);
  scene.add(gate, meadow, pilotStar, pilotGlow);
  return (f, camera, reduced, sceneryOnly) => {
    if(sceneryOnly){
      pilotStar.visible=pilotGlow.visible=gate.visible=meadow.visible=false;
      return;
    }
    const goal = route[f.target];
    meadow.visible = goal === end;
    gate.visible = !meadow.visible;
    gate.position.set(goal.x, goal.y, -goal.s);
    gate.lookAt(camera.position.x, goal.y, camera.position.z);
    const pulse = reduced ? 1 : .9 + .1 * Math.sin(f.time * 3);
    for (const flare of flares) flare.material.opacity = .64 * pulse;
    if(gate.visible) {
      const onward=route[f.target+1];
      const bearing=Math.atan2(onward.x-goal.x,onward.s-goal.s)-Math.atan2(goal.x-f.x,goal.s-f.s);
      const bend=Math.atan2(Math.sin(bearing),Math.cos(bearing));
      const strength=smooth(.20,.67,Math.abs(bend))*(1-smooth(58,136,f.distance));
      turn.rotation.z=bend>0?0:Math.PI;
      turn.material.opacity=strength*.82;
      lead.position.set(Math.sign(bend)*.998,0,0);
      lead.material.opacity=strength*pulse;
      turn.visible=lead.visible=strength>.02;
    }
    pilotStar.position.copy(gate.position);
    if (meadow.visible) pilotStar.position.y = goal.y + 17;
    pilotStar.material.color.set(meadow.visible ? 0xc1ffde : 0xfff2bc);
    pilotGlow.material.color.set(meadow.visible ? 0x73ffd3 : 0xffbd53);
    pilotGlow.position.copy(pilotStar.position);
    const scale = clamp(f.distance / 105, .44, 3.4);
    pilotStar.scale.setScalar(2.74 * scale);
    pilotGlow.scale.setScalar(7 * scale * pulse);
    pilotStar.visible = pilotGlow.visible = f.phase !== 'landing' && f.distance > 10;
    if (meadow.visible) {
      const fade = clamp((f.distance - 27) / 30, 0, 1);
      glimmer.material.opacity = .7 * fade;
      glimmer.visible = fade > 0;
      pilotStar.material.opacity = pilotGlow.material.opacity = fade;
    } else {
      pilotStar.material.opacity = 1;
      pilotGlow.material.opacity = .97;
    }
  };
}

export function createAir(materials,chart,release) {
  const scene = new T.Scene();
  scene.background = new T.Color('#485875');
  scene.fog = new T.FogExp2('#485875', .00345);
  const camera = new T.PerspectiveCamera(60, 1, .09, 980);
  const glow = glowTexture();
  const sky = nightSky(scene, glow, materials.maps);
  const rim = new T.DirectionalLight(0xffdaa0, 3.23);
  rim.position.copy(moonlight).multiplyScalar(20);
  const fill = new T.DirectionalLight(0xc4dcff, .94);
  fill.position.set(-4, 4, -5);
  scene.add(new T.HemisphereLight(0xa7c5f6, 0x86717d, 1.47), rim, fill);

  const falcon = createFalcon(materials);
  scene.add(falcon.root);
  const land = createAirLand(scene,materials,chart);
  const guide = beacons(scene, glow);
  const target = new T.Vector3();
  const shadow = new T.Mesh(new T.PlaneGeometry(1.17, .62), new T.MeshBasicMaterial({
    map: glow, color: 0x070c1e, transparent: true, opacity: .52, depthWrite: false
  }));
  shadow.rotation.x = -Math.PI / 2;
  scene.add(shadow);

  let zoom = 1, elevation = .39, survey = 0;

  function render(lensPass, state, aspect) {
    const f = state.flight;
    const reduced = state.reduced;
    release?.(scene,f,route[0],reduced);
    const push=f.phase==='takeoff'&&!reduced?1-smooth(.04,.61,f.progress):0;
    const flutter = reduced ? 0 : .006 * Math.sin(f.time * 3.5);
    falcon.root.position.set(f.x, f.y + flutter, -f.s);
    falcon.root.rotation.set(f.pitch, -f.heading, -f.bank, 'YXZ');
    if(push&&f.progress<.12) {
      falcon.update({...f,phase:'perched',progress:1,fold:.57*(1-smooth(.005,.114,f.progress))});
    } else falcon.update(f,reduced);
    shadow.visible = f.clearance < 9;
    shadow.position.set(f.x, f.y - f.clearance + .15, -f.s);
    shadow.material.opacity = clamp(1 - f.clearance / 9, 0, .72);
    land(f,reduced,state.tier);

    const lens = aspect < .85 ? 68 : 60;
    if (camera.aspect !== aspect || camera.fov !== lens) {
      camera.aspect = aspect;
      camera.fov = lens;
      camera.updateProjectionMatrix();
    }
    // Scale back on portrait phones so both wing tips stay in frame.
    const fit = .707 / (Math.tan(lens * Math.PI / 360) * aspect);
    const blend = reduced || !f.time ? 1 : 1 - Math.exp(-state.dt * 6.2);
    zoom += ([1, .76, 1.6][f.view] - zoom) * blend;
    // The wide orbit looks down past the bird at the fields and roofs.
    // Keep an unobstructed horizon in chase view for flying the gates.
    // No lateral steering or target change when the pilot cycles cameras.
    survey += ((f.view===2?1:0)-survey)*blend;
    elevation += ([.394, .31, .67][f.view] - elevation) * blend;
    // Close the distance at a near-constant rate of apparent growth. The arc
    // stays relative to the bird, including if the player banks on first input.
    const approach = reduced ? 0 : smooth(0, 1, state.arrival);
    const chase = Math.max(.952, fit) * zoom;
    const distance = chase * Math.pow(1 + 7.3 / chase, approach)*(1+.51*push);
    const azimuth = f.heading + f.lookX - (reduced ? 0 : f.bank * .17) + .28 * approach - 1.05*push;
    const pitch = (reduced ? 0 : f.pitch * .31);
    const slope = elevation + f.lookY - pitch + .88 * approach - .18*push;
    const x = f.x - distance * Math.sin(azimuth), s = f.s - distance * Math.cos(azimuth);
    const h = Math.max(f.y + distance * slope, groundHeight(x, s) + .38, .78);
    camera.position.set(x, h, -s);
    target.set(f.x, f.y + chase * (.19-.372*survey*(1-approach)), -f.s);
    camera.lookAt(target);
    if (!reduced) camera.rotateZ(-f.bank * .08 - .046 * approach);
    scene.fog.density = [ .0054,.0049,.00437,.00401 ][state.tier??2] + .0036 * approach;
    sky.position.copy(camera.position);
    guide(f, camera, reduced,state.sceneryOnly);
    lensPass.paint(scene,camera,state,true);
  }
  return { scene, camera, render };
}
