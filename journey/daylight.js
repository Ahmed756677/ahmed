import { places, smooth } from './places.js';

// The same clock keeps running when you cross a border or stop to look
// around. Only a deliberate map jump sets a new starting time for a view.
const starts = {
  ahsa:.466, eastern:.39, najd:.725, hail:.865,
  alula:.275, jeddah:.837, sea:.517, asir:.673,
};
export const cycleSeconds = 120;

export function placeSky(state) {
  state.skyPhase = starts[places[state.index].id];
  advanceSky(state,0,true);
}

export function advanceSky(state,seconds,snap=false) {
  const cycling = state.skyMode === 'cycle';
  if (cycling && !state.reduced) {
    state.skyPhase = (state.skyPhase + seconds/cycleSeconds) % 1;
  }
  const phase = cycling ? state.skyPhase : state.skyMode === 'night' ? .94 : .47;
  const height = -Math.cos(2*Math.PI*phase);
  // Soft light around the two horizon crossings. Night is fully independent
  // of the star collection, which controls only the connected constellation.
  const night = smooth(.055,-.35,height);
  const twilight = 1-smooth(0,.46,Math.abs(height));
  const k = snap || state.reduced ? 1 : 1-Math.exp(-seconds*2.25);
  state.night = (state.night ?? night)*(1-k)+night*k;
  state.twilight = (state.twilight ?? twilight)*(1-k)+twilight*k;
  state.sunHeight = (state.sunHeight ?? height)*(1-k)+height*k;
}

export function celebrateSky(state) {
  if (state.skyMode !== 'cycle') return;
  // Give the player time to look up, then continue to the next dawn.
  state.skyPhase = .88;
  if (state.reduced) advanceSky(state,0,true);
}
