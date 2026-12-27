import { places, stops, canalX } from './places.js';

// Two filtered layers share one stereo noise recording made in memory. Brief
// voices are scheduled against the audio clock, independent of the GPU rate.
const winds = {
  // Air centre, level, leaf or surf centre, level, seconds between calls.
  ahsa: [660, .047, 2540, .032, 5.4],
  eastern: [440, .071, 1640, .051, 5.1],
  najd: [390, .071, 1590, .014, 2.6],
  hail: [330, .062, 1440, .019, 6.4],
  alula: [280, .086, 1180, .012, 7.5],
  jeddah: [460, .066, 1950, .019, 5.8],
  sea: [375, .107, 1920, .048, 3.8],
  asir: [540, .061, 3140, .020, 4.7],
};
const tones = { ahsa:659.26, eastern:698.46, najd:392, hail:329.63, alula:440, jeddah:523.25, sea:587.33, asir:493.88 };

function makeNoise(ctx) {
  const noise = ctx.createBuffer(2, 22050 * 7, 22050);
  for (let ch = 0; ch < 2; ch++) {
    const data = noise.getChannelData(ch);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  return noise;
}

function makeInstruments(ctx, noise) {
  const mix = ctx.createGain();
  mix.gain.value = 0;
  mix.connect(ctx.destination);
  const loops = [];

  function breeze(rate) {
    const wind = ctx.createBufferSource();
    wind.buffer = noise;
    wind.loop = true;
    wind.playbackRate.value = rate;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.value = .76;
    const level = ctx.createGain();
    level.gain.value = 0;
    wind.connect(band).connect(level).connect(mix);
    wind.start(0, Math.random() * 4);
    loops.push(wind);
    return (time, frequency, volume) => {
      band.frequency.setTargetAtTime(frequency, time, .38);
      level.gain.setTargetAtTime(volume, time, .32);
    };
  }

  function envelope(source, time, duration, volume, pan, attack) {
    const level = ctx.createGain();
    const side = ctx.createStereoPanner();
    side.pan.value = pan;
    level.gain.setValueAtTime(0, time);
    level.gain.linearRampToValueAtTime(volume, time + attack);
    level.gain.exponentialRampToValueAtTime(.00002, time + duration);
    source.connect(level).connect(side).connect(mix);
  }

  function note(time, frequency, length, volume, pan, end = frequency) {
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(frequency, time);
    osc.frequency.exponentialRampToValueAtTime(end, time + length * .51);
    envelope(osc, time, length, volume, pan, Math.min(.019, length * .12));
    osc.start(time);
    osc.stop(time + length);
  }

  function wash(time, frequency, length, volume, pan) {
    const spray = ctx.createBufferSource();
    spray.buffer = noise;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.value = .72;
    band.frequency.setValueAtTime(frequency, time);
    band.frequency.exponentialRampToValueAtTime(frequency * .56, time + length);
    spray.connect(band);
    envelope(band, time, length, volume, pan, length * .21);
    spray.start(time, Math.random() * 3.5, length);
  }

  function footfall(time, right, front, movement, wood) {
    // A padded impact and a faint scrape of sand, with a slightly brighter
    // second foot on each side. The thud dies away before the next stride.
    const pan = (right ? .21 : -.21) + (Math.random() - .5) * .064;
    const pitch = (.91 + .18 * Math.random()) * (front ? 1.16 : 1);
    const level = (.47 + .53 * movement) * (.86 + .22 * Math.random());
    if(wood){
      note(time,146*pitch,.083,.044*level,pan,111);
      wash(time+.005,1320*pitch,.09,.047*level,pan);
      return;
    }
    wash(time, 245 * pitch, .137, .037 * level, pan);
    wash(time + .013, 835 * pitch, .087, .011 * level, pan);
  }

  function bell(time, frequency, volume, pan) {
    note(time, frequency, 2.2, volume, pan);
    note(time, frequency * 2.016, 1.24, volume * .35, pan);
    note(time, frequency * 2.745, .52, volume * .16, pan);
  }

  function call(index, time, night=0, fire=1) {
    const pan = Math.random() * 1.64 - .82;
    const pitch = .88 + Math.random() * .24;
    if (night>.5 && index!==stops.najd && index!==stops.alula) {
      if(index===stops.sea || index===stops.eastern) {
        wash(time,1020*pitch,2.6,.06,pan);
      } else if(index===stops.jeddah) {
        bell(time,392,.009,pan);
      } else {
        // A few distant crickets instead of daytime birds after dusk.
        for (const t of [0,.095,.19,.65,.745]) {
          note(time+t,2840*pitch,.056,.004,pan,2900*pitch);
        }
      }
      return;
    }
    if (index === stops.ahsa || index === stops.asir) {
      if (index === stops.asir && Math.random() < .35) {
        bell(time, 987.8, .009, pan);
        bell(time + .32, 740, .005, pan);
      } else {
        for (const [offset, frequency, end] of [[0, 2090, 3070], [.17, 2850, 2210], [.255, 2280, 2660]]) {
          note(time + offset, frequency * pitch, .19, .011, pan, end * pitch);
        }
      }
    } else if (index === stops.najd) {
      // Random groups of tiny crackles around the campfire.
      for (let i = 0; i < 6; i++) {
        wash(time + Math.random() * 1.2, 1200 + Math.random() * 3200, .024 + .088 * Math.random(), .064*fire, pan);
      }
    } else if (index === stops.hail) {
      note(time, 1620 * pitch, .29, .012, pan, 2020 * pitch);
      note(time + .32, 1830 * pitch, .74, .010, pan, 940 * pitch);
      wash(time + .47, 860 * pitch, 1.65, .030, -pan);
    } else if (index === stops.alula) {
      wash(time, 760 * pitch, 3.1, .072, pan);
      wash(time + .82, 580 * pitch, 1.7, .032, -pan);
    } else if (index === stops.jeddah && Math.random() < .52) {
      bell(time, 523.25, .012, pan);
      bell(time + .55, 659.26, .007, pan);
    } else {
      // A two-part, falling gull call across the harbour.
      note(time, 996 * pitch, .32, .009, pan, 1280 * pitch);
      note(time + .105, 1280 * pitch, .59, .012, pan, 760 * pitch);
      if (index === stops.sea || index === stops.eastern) wash(time + .4, 1370, 2.4, .08, -pan);
    }
  }

  function chime(index, complete) {
    const time = ctx.currentTime + .015;
    const root = tones[places[index].id];
    if (index === stops.ahsa || index === stops.sea || index === stops.eastern) wash(time, 2230, 1.6, .094, -.3);
    if (index === stops.najd || index === stops.hail) call(index, time);
    bell(time, root, .077, -.22);
    if (index === stops.alula) {
      bell(time + .32, root, .032, .72);
      bell(time + .67, root, .015, -.65);
    } else if (index === stops.asir) {
      for (const [delay, tone, pan] of [[.13, 740, .23], [.27, 988, -.52], [.47, 587.33, .58], [.91, 740, -.23]]) {
        bell(time + delay, tone, .038, pan);
      }
    } else bell(time + .21, root * 1.5, .043, .28);
    if (complete) {
      [392, 493.88, 587.33, 783.99, 987.77].forEach((tone, i) => {
        bell(time + 1.23 + i * .225, tone, .049, (i - 2) * .24);
      });
    }
  }
  function stop() {
    // Discard the entire bus, including any chimes scheduled in the future.
    mix.disconnect();
    for (const source of loops) source.stop();
  }
  mix.gain.setTargetAtTime(.53, ctx.currentTime, .21);
  return { stop, air: breeze(.74), leaves: breeze(1.03), call, wash, footfall, chime, bell };
}

export function createSoundscape() {
  const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  const supported = typeof Context === 'function';
  let enabled = supported, hidden = !!globalThis.document?.hidden;
  let ctx, noise, kit, pending, paused = false, attempted = false;
  let region = -1, nextMix = 0, nextCall = 0, nextWake = 0, wakeSide = 1;
  let phase = NaN, lastFrame = 0, lastStroke = -1;

  function quiet() {
    kit?.stop();
    kit = null;
    phase = NaN;
  }

  function retire() {
    quiet();
    const old = ctx;
    ctx = pending = null;
    paused = false;
    if (!old) return;
    old.onstatechange = null;
    if (old.state !== 'closed') old.close().catch(() => {});
  }

  function listen() {
    if (!enabled || hidden || paused || ctx?.state !== 'running') return;
    pending = null;
    if (kit) return;
    try {
      noise ??= makeNoise(ctx);
      kit = makeInstruments(ctx, noise);
      region = -1;
      nextMix = nextWake = 0;
    } catch {
      enabled = false;
      retire();
    }
  }

  function start() {
    if (!enabled || hidden) return;
    if (ctx?.state === 'running' && !paused) return listen();
    const activation = globalThis.navigator?.userActivation;
    // On older browsers the first call is from boot, the next is usually
    // a gesture from the controller. The browser still decides permission.
    const gesture = activation?.isActive ?? attempted;
    attempted = true;
    if (pending) {
      // A denied resume may never settle. Retire that silent context on a
      // fresh activation or after a timeout, never queue repeated resumes.
      if (!(gesture && !pending.gesture) && performance.now() - pending.at < 1400) return;
      retire();
    }
    try {
      if (!ctx || ctx.state === 'closed') {
        const current = ctx = new Context();
        // Populate the wind buffer under the loading veil. Playback still
        // waits for the browser's activation policy and the player's choice.
        noise ??= makeNoise(ctx);
        current.onstatechange = () => {
          if (current !== ctx) return;
          if (ctx.state === 'running') listen();
          else quiet();
        };
        if (ctx.state === 'running') return listen();
        // The constructor starts playback automatically when permitted. Wait
        // for the first gesture if the browser has suspended a fresh page.
        if (activation?.hasBeenActive === false && !gesture) return;
      }
      paused = false;
      const attempt = pending = { gesture, at: performance.now() };
      ctx.resume().then(() => {
        if (pending !== attempt) return;
        pending = null;
        listen();
      }, () => {
        if (pending === attempt) pending = null;
      });
    } catch {
      pending = null;
      // Some browsers refuse even construction until a trusted interaction.
    }
  }

  function pause() {
    quiet();
    if (!ctx || paused) return;
    if (pending || ctx.state === 'closed') return retire();
    paused = true;
    const current = ctx;
    current.suspend().catch(() => {
      if (current === ctx && paused) retire();
    });
  }

  return {
    get enabled() { return enabled; },
    start,
    toggle() {
      enabled = supported && !enabled;
      if (enabled) start();
      else pause();
      return enabled;
    },
    suspend(value) {
      hidden = !!value;
      if (hidden) pause();
      else start();
    },
    chime(index, complete) {
      if (kit && ctx.state === 'running') kit.chime(index, complete);
    },
    cut() {
      if(!kit)return;
      quiet();
      listen();
    },
    beacon() {
      if(!kit || ctx.state!=='running')return;
      kit.bell(ctx.currentTime+.012,914,.029,0);
      kit.wash(ctx.currentTime,1920,.24,.036,-.1);
    },
    moor() {
      if(!kit || ctx.state!=='running')return;
      kit.wash(ctx.currentTime,242,.36,.098,.5);
      kit.wash(ctx.currentTime+.15,926,.72,.054,-.32);
    },
    update(index, speed, boating, stridePhase, night=0, flight=null, fire=0, s=0, x=0) {
      if (!kit || ctx.state !== 'running') return;
      const t = ctx.currentTime;
      if (flight) {
        // Replace hoof sounds with passing air. The stereo rush follows a bank.
        phase = NaN;
        const stroke=Math.floor(flight.wingCycle+.48);
        if(stroke!==lastStroke && flight.wingPower>.18 && flight.phase!=='perched') {
          kit.wash(t,460+flight.speed*5,.32,.087*flight.wingPower,-.72*flight.bank);
          kit.wash(t+.035,1510,.22,.033*flight.wingPower,.42*flight.bank);
        }
        lastStroke=stroke;
        if (t < nextMix && region === -2) return;
        region = -2;
        nextMix = t + .085;
        const wind = Math.min(1, flight.speed / 45 + Math.max(0,-flight.pitch)*.45);
        kit.air(t, 315 + wind * 405, .043 + .072 * wind);
        kit.leaves(t, 1050 + 1210 * wind, .006 + .033 * wind);
        if (t >= nextWake && (flight.phase==='perched' || flight.phase==='landing' && flight.progress>.55)) {
          kit.wash(t,1190,.81,.035,-.59);
          nextWake=t+.49;
        }
        return;
      }
      const movement = Math.min(1, Math.abs(speed) / 9.2);
      // Foot contacts use the same unwrapped cycles as the legs, independent
      // of the slower ambience clock. Ignore teleports, pauses and restarts.
      const prev = phase;
      phase = !boating && movement > .025 && Number.isFinite(stridePhase) ? stridePhase : NaN;
      if (index === region && phase > prev && phase - prev < .24 && t - lastFrame < .22) {
        const half = Math.floor(phase * 2), hind = half * .5;
        const front = phase >= hind + .11;
        if (prev < hind + (front ? .11 : 0)) kit.footfall(t, half % 2 === 0, front, movement,
          index===stops.ahsa && Math.abs(x-canalX(s))<2.79 && [1.5,-27,31].some(bridge=>Math.abs(bridge-s)<1.04));
      }
      lastFrame = t;
      if (t < nextMix && index === region) return;
      if (region !== index) nextCall = t + .85;
      region = index;
      nextMix = t + .085;
      const [airHz, airGain, highHz, highGain, gap] = winds[places[region].id];
      const swell = .73 + .18 * Math.sin(t * .73) + .09 * Math.sin(t * 1.83);
      const breeze = .87 + .14 * Math.sin(t * .93) + .19 * Math.sin(t * .48);
      kit.air(t, airHz * (.78 + .22 * breeze), airGain * breeze);
      kit.leaves(t, highHz * (.85 + .19 * swell), highGain * (swell + (boating ? movement * .68 : .07)));
      if (t >= nextCall) {
        if(region!==stops.najd || fire>0)kit.call(region, t + .028, night,fire);
        nextCall = t + gap * (.7 + .65 * Math.random());
      }
      if (boating && movement > .065 && t >= nextWake) {
        wakeSide *= -1;
        kit.wash(t, 1450, .95, .068 * movement, wakeSide * .6);
        nextWake = t + .76;
      }
    },
  };
}
