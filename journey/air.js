import * as T from './vendor/three.js';
import { createFalcon } from './falcon.js';
import { createAirLand } from './air-land.js';
import { smooth } from './places.js';
import { route, groundHeight, clamp, gateRadius, gateHeight, landingRadius } from './flight.js';

const tau = 2 * Math.PI;
const moonlight = new T.Vector3(.44, .27, .86).normalize();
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

function nightSky(scene, glow) {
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
  sky.add(new T.Mesh(sphere, new T.MeshBasicMaterial({
    side: T.BackSide, fog: false, depthWrite: false, vertexColors: true
  })));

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
  const moon = shine(moonMap, 0xfff8e7, 1, 46, false);
  const halo = shine(glow, 0xffedca, .37, 175, false);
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
  const rim = hoop(1, .015, 0xffdd87, .91);
  const haze = hoop(1.034, .073, 0xfeb751, .17);
  const liner = hoop(.944, .006, 0xffda8e, .75);
  gate.add(haze, rim, liner);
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
    const star = shine(sparkle, 0xffecb5, 1, i % 3 ? .14 : .33);
    star.position.set(.993 * Math.cos(a), .993 * Math.sin(a), 0);
    gate.add(star);
    if (i % 3 === 0) {
      const glint = shine(glow, 0xffc55a, .85, .54);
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
  return (f, camera, reduced) => {
    const goal = route[f.target];
    meadow.visible = goal === end;
    gate.visible = !meadow.visible;
    gate.position.set(goal.x, goal.y, -goal.s);
    gate.lookAt(camera.position.x, goal.y, camera.position.z);
    const pulse = reduced ? 1 : .9 + .1 * Math.sin(f.time * 3);
    for (const flare of flares) flare.material.opacity = .8 * pulse;
    pilotStar.position.copy(gate.position);
    if (meadow.visible) pilotStar.position.y = goal.y + 17;
    pilotStar.material.color.set(meadow.visible ? 0xc1ffde : 0xfff2bc);
    pilotGlow.material.color.set(meadow.visible ? 0x73ffd3 : 0xffbd53);
    pilotGlow.position.copy(pilotStar.position);
    const scale = clamp(f.distance / 105, .44, 3.4);
    pilotStar.scale.setScalar(6 * scale);
    pilotGlow.scale.setScalar(15 * scale * pulse);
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

export function createAir(materials) {
  const scene = new T.Scene();
  scene.background = new T.Color('#435877');
  scene.fog = new T.FogExp2('#435877', .00345);
  const camera = new T.PerspectiveCamera(60, 1, .09, 980);
  const glow = glowTexture();
  const sky = nightSky(scene, glow);
  const rim = new T.DirectionalLight(0xe1edff, 1.15);
  rim.position.copy(moonlight).multiplyScalar(20);
  const fill = new T.DirectionalLight(0xffdeb8, .68);
  fill.position.set(-4, 9, 2);
  scene.add(new T.HemisphereLight(0xc1daff, 0xa4a1be, 1.65), rim, fill);

  const falcon = createFalcon(materials);
  scene.add(falcon.root);
  const land = createAirLand(scene, materials);
  const guide = beacons(scene, glow);
  const target = new T.Vector3();
  const shadow = new T.Mesh(new T.PlaneGeometry(7, 3.8), new T.MeshBasicMaterial({
    map: glow, color: 0x070c1e, transparent: true, opacity: .52, depthWrite: false
  }));
  shadow.rotation.x = -Math.PI / 2;
  scene.add(shadow);

  let zoom = 1, elevation = .33;

  function render(renderer, state, aspect) {
    const f = state.flight;
    const reduced = state.reduced;
    const flutter = reduced ? 0 : .05 * Math.sin(f.time * 3.5);
    falcon.root.position.set(f.x, f.y + flutter, -f.s);
    falcon.root.rotation.set(f.pitch, -f.heading, -f.bank, 'YXZ');
    falcon.update(f, reduced);
    shadow.visible = f.clearance < 9;
    shadow.position.set(f.x, f.y - f.clearance + .15, -f.s);
    shadow.material.opacity = clamp(1 - f.clearance / 9, 0, .72);
    land(f, reduced);

    const lens = aspect < .85 ? 68 : 60;
    if (camera.aspect !== aspect || camera.fov !== lens) {
      camera.aspect = aspect;
      camera.fov = lens;
      camera.updateProjectionMatrix();
    }
    // Scale back on portrait phones so both wing tips stay in frame.
    const fit = 5.35 / (Math.tan(lens * Math.PI / 360) * aspect);
    const blend = reduced || !f.time ? 1 : 1 - Math.exp(-state.dt * 6.2);
    zoom += ([1, .72, 1.6][f.view] - zoom) * blend;
    elevation += ([.33, .28, .57][f.view] - elevation) * blend;
    // Close the distance at a near-constant rate of apparent growth. The arc
    // stays relative to the bird, including if the player banks on first input.
    const approach = reduced ? 0 : smooth(0, 1, state.arrival);
    const chase = Math.max(7.9, fit) * zoom;
    const distance = chase * Math.pow(1 + 46 / chase, approach);
    const azimuth = f.heading + f.lookX - (reduced ? 0 : f.bank * .17) + .28 * approach;
    const pitch = (reduced ? 0 : f.pitch * .31);
    const slope = elevation + f.lookY - pitch + 1.35 * approach;
    const x = f.x - distance * Math.sin(azimuth), s = f.s - distance * Math.cos(azimuth);
    const h = Math.max(f.y + distance * slope, groundHeight(x, s) + (f.phase === 'flying' ? 10.5 : 2.8), 2.8);
    camera.position.set(x, h, -s);
    target.set(f.x, f.y + chase * .19, -f.s);
    camera.lookAt(target);
    if (!reduced) camera.rotateZ(-f.bank * .08 - .046 * approach);
    scene.fog.density = .00345 + .0036 * approach;
    sky.position.copy(camera.position);
    guide(f, camera, reduced);
    renderer.render(scene, camera);
  }
  return { scene, render };
}
