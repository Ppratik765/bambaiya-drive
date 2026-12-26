// Weather: clear, haze, rain, storm. Drives uWet, uRain and uFlash, which every surface can read, and the rain passes.
//
//   set(kind, seconds)   change the weather; 0 seconds is a cut. Streets stay wet for a while after the rain has gone.
//   auto(on)             let it drift by itself: hot and clear, hazy, a shower, a storm, and out again
//   strike({ dist, bearing, bolt, hold, soft })   lightning now; metres from the eye, radians clockwise from north; hold freezes the first
//                        flash for so many seconds, for stills
//   onStrike             functions called with (distance in metres, { x, z, bolt, power }) as a stroke lands; thunder is distance / 343 s behind
//   addLights(pos, col, { height, power })   more lamps that should streak on wet ground (the street lamps are found by themselves)
//   lensDrops(0..1)      beads of water on the camera
import { G, Q, camera } from '../engine.js';
import { hooks, later } from '../hooks.js';
import {
  addLights,
  growBolt,
  lookUp,
  mistPass,
  openRoofMap,
  rainPass,
  setDrops,
  setGlow,
  setSmall,
  setWind,
  warm,
  wetPass,
} from '../shade/rain.js';
export { addLights, setDrops as lensDrops };
export const KINDS = ['clear', 'haze', 'rain', 'storm'];
const STATE = {
  clear: { wet: 0, rain: 0, cover: 0, haze: 0 },
  haze: { wet: 0, rain: 0, cover: 0.35, haze: 1 },
  rain: { wet: 1, rain: 0.55, cover: 0.85, haze: 0.6 },
  storm: { wet: 1, rain: 1, cover: 1, haze: 0.75 },
};
export let current = 'clear';
export const now = { ...STATE.clear }; // cover: how much cloud deck, haze: how thick the air, both 0..1
export const onStrike = [];
let from = { ...now },
  goal = STATE.clear,
  t = 1,
  span = 1;
export function set(kind, seconds = 6) {
  if (!STATE[kind]) return;
  current = kind;
  goal = STATE[kind];
  from = { ...now };
  span = Math.max(seconds, 0);
  t = span ? 0 : 1;
  if (!span) Object.assign(now, goal);
  storm = 2 + Math.random() * 4;
}
const ease = (x, a, b) => {
  x = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return x * x * (3 - 2 * x);
};
function drift(dt) {
  if (t < 1) t = Math.min(1, t + dt / span);
  // the cloud comes first and leaves last; rain waits for it
  const up = goal.rain > from.rain;
  now.cover = from.cover + (goal.cover - from.cover) * (up ? ease(t, 0, 0.7) : ease(t, 0.25, 1));
  now.haze = from.haze + (goal.haze - from.haze) * ease(t, 0, 1);
  now.rain = from.rain + (goal.rain - from.rain) * (up ? ease(t, 0.3, 1) : ease(t, 0, 0.6));
  // streets soak in a dozen seconds of real rain, and take a minute and a half to dry
  if (now.rain > 0.03) now.wet = Math.min(1, now.wet + (dt * (0.3 + now.rain)) / Math.max(3, Math.min(span, 14)));
  else if (!goal.wet && span) now.wet = Math.max(0, now.wet - dt / Math.max(90, span * 4));
}

// ---- the day's own weather ----
const NEXT = {
  clear: [
    ['haze', 0.5],
    ['rain', 1],
  ],
  haze: [
    ['clear', 0.45],
    ['rain', 0.8],
    ['storm', 1],
  ],
  rain: [
    ['storm', 0.3],
    ['clear', 0.8],
    ['haze', 1],
  ],
  storm: [
    ['rain', 0.5],
    ['clear', 1],
  ],
};
const STAY = { clear: [160, 360], haze: [90, 200], rain: [60, 150], storm: [70, 140] };
let wander = -1;
export function auto(on = true) {
  wander = on ? 8 + Math.random() * 20 : -1;
}
function roam(dt) {
  if (wander < 0 || (wander -= dt) > 0) return;
  const r = Math.random(),
    k = NEXT[current].find((q) => r <= q[1])[0],
    s = 18 + Math.random() * 22,
    [a, b] = STAY[k];
  set(k, s);
  wander = s + a + Math.random() * (b - a);
}

// ---- lightning ----
let storm = 3,
  since = 99,
  beats = [],
  power = 0,
  reducedLightning = false;
export function setReducedLightning(enabled) {
  reducedLightning = !!enabled;
  if (reducedLightning) {
    G.uFlash.value = Math.min(G.uFlash.value, 0.15);
    setGlow(0);
  }
}
export function strike({ dist, bearing, bolt = Math.random() < 0.62, hold = 0, soft = 1 } = {}) {
  const e = camera.position,
    m = camera.matrixWorld.elements,
    look = Math.atan2(-m[8], m[10]); // most strokes fall somewhere ahead, where they can be seen
  dist ??= 1400 + Math.random() ** 1.6 * 6500;
  bearing ??= look + (Math.random() < 0.75 ? (Math.random() - 0.5) * 1.1 : Math.random() * 6.283);
  const x = e.x + Math.sin(bearing) * dist,
    z = e.z - Math.cos(bearing) * dist;
  G.uStrike.value.set(x - e.x, 900 - Math.min(e.y, 600), z - e.z).normalize();
  const showBolt = bolt && !reducedLightning;
  if (showBolt) growBolt(x, z);
  power = Math.min(1, 0.3 + 1500 / dist) * (showBolt ? 1 : 0.75) * soft * (reducedLightning ? 0.2 : 1);
  // one to three return strokes down the same channel, then the glow dies away
  beats = [{ at: 0, a: 1 }];
  let at = 0;
  for (let i = Math.random() < 0.75 ? 1 + ((Math.random() * 2.4) | 0) : 0; i > 0; i--)
    beats.push({ at: (at += 0.07 + Math.random() * 0.16), a: 0.45 + Math.random() * 0.55 });
  since = -hold;
  shown = showBolt;
  for (const f of onStrike) f(dist, { x, z, bolt: showBolt, power });
}
let shown = false;
function lightning(dt) {
  if (current === 'storm' && now.rain > 0.6 && !frozen && (storm -= dt) <= 0) {
    storm = -Math.log(1 - Math.random() * 0.96) * 6.5 + 1.2;
    if (!reducedLightning) strike();
  }
  // plain rain after dark: now and then a sheet of lightning far beyond the town lights the clouds from within, too far to hear well
  if (current === 'rain' && now.rain > 0.4 && G.uNight.value > 0.5 && !frozen && (storm -= dt) <= 0) {
    storm = 18 + Math.random() * 34;
    if (!reducedLightning) strike({ dist: 9000 + Math.random() * 7000, bolt: false, soft: 0.45 });
  }
  since += dt;
  let f = 0;
  if (since < 2.5)
    for (const b of beats) {
      const s = Math.max(since, 0) - b.at;
      if (s >= 0) f = Math.max(f, b.a * (Math.exp(-s / 0.055) + 0.16 * Math.exp(-s / 0.24)));
    }
  const flashVal = f < 0.004 ? 0 : Math.min(reducedLightning ? 0.15 : 1, f * power);
  G.uFlash.value = flashVal;
  setGlow(shown && !reducedLightning ? Math.min(1, f * 1.4) : 0);
}

let frozen = false;
export function init({ still }) {
  frozen = still;
  const q = new URLSearchParams(location.search),
    k = q.get('w');
  setSmall(Q.near < 2000 && !q.has('lite'));
  openRoofMap();
  hooks.pass.lit.push(wetPass);
  hooks.pass.fogged.push(mistPass);
  hooks.pass.resolved.push(rainPass);
  if (!still) warm(later);
  if (k === 'auto') auto();
  else if (STATE[k]) set(k, 0);
}
let gust = 0;
export function update(dt, eye = camera.position) {
  roam(dt);
  drift(dt);
  gust += dt;
  const w = 1.1 + 2.6 * now.rain;
  setWind(
    w * (1 + 0.35 * Math.sin(gust * 0.31) + 0.2 * Math.sin(gust * 0.83)),
    w * 0.45 * (1 + 0.5 * Math.sin(gust * 0.23 + 1)),
    dt,
  );
  G.uWet.value = now.wet;
  G.uRain.value = now.rain;
  lightning(dt);
  lookUp(eye);
}
