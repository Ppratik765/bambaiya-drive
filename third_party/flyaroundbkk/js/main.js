import * as THREE from 'three';
import * as E from './engine.js';
import { Controls } from './controls.js';
import { CITY } from './city.js';
import { ll, isLonLat, START, GROUND } from './place.js';
import { surveyed } from './extras/ground.js';
import { initMods, updateMods, mods, handmade } from './mods.js';
import * as Tr from './traffic.js';
import { ui } from './ui.js';
import { SPOTS, spotted } from './spots.js';
import './page.js';
import { Governor } from './govern.js';
import { sheets, waiting, queue } from './hooks.js';
import { setAvenues } from './lightmap.js';
import { LIGHT, WIN } from './shade/common.js';
const $ = (q) => document.querySelector(q),
  P = new URLSearchParams(location.search),
  still = P.has('still'),
  cv = $('#c');
// Blocks of the hand-made district whose middle is within so many metres of the eye stand before the first picture
const FIRST = 900;
let C;
async function boot() {
  const parts = handmade().catch((e) => (console.error('extras', e.stack || e), [])); // on its way while the engine starts
  await surveyed;
  if (matchMedia('(pointer:coarse)').matches) {
    // phones and tablets
    sheets.small = true;
    Object.assign(E.Q, {
      shadow: 1024,
      mirror: false,
      tier: 0,
      trees: 1100,
      near: 1700,
      mid: 4800,
      load: 5200,
      photo: 1024,
      wide: 9000,
      out: Math.min(devicePixelRatio || 1, 2),
    });
  }
  if (P.has('lite')) Object.assign(E.Q, { near: 1100, mid: 2200, load: 1500, trees: 700, shadow: 1024, tier: 1 }); // quick test renders
  if (LIGHT)
    Object.assign(E.Q, {
      shadow: 1024,
      mirror: false,
      tier: 0,
      photo: 1024,
      trees: 900,
      near: 1500,
      mid: 3800,
      load: 4200,
      wide: 8000,
    }); // it has failed here before
  E.Q.keen = still && !P.has('live');
  await E.init(cv, still && !P.has('hq'));
  C = new Controls(E.camera, cv);
  if (P.has('q')) E.Q.scale = +P.get('q');
  if (P.has('out')) E.Q.out = +P.get('out');
  // ?at=x,z or longitude,latitude, then distance, turn and tilt in degrees, height of what is looked at
  const at = (P.get('at') || '').split(',').map(Number);
  if (at.length >= 2) {
    const [x, z] = isLonLat(at[0], at[1]) ? ll(at[0], at[1]) : at;
    C.set({ x, z, d: at[2] || 1500, yaw: ((at[3] || 0) * Math.PI) / 180, pit: ((at[4] ?? 25) * Math.PI) / 180, y: at[5] || 0 });
  } else {
    const { d = 2600, yaw = 0.35, pit = 0.34 } = CITY.start;
    C.set({ x: START[0], z: -START[1], d, yaw, pit });
  }
  if (P.has('h')) E.setHour(+P.get('h'));
  if (P.has('fov')) E.camera.fov = +P.get('fov');
  const size = () => {
    const w = innerWidth,
      h = innerHeight;
    E.resize(w, h);
  };
  size();
  // A phone that is being opened or turned, like a window that is dragged, says so many times over, and each time all the pictures
  // the city is drawn on are made anew: the first and the last are enough, in between the picture is stretched
  let calm = 0,
    turned = 0;
  addEventListener('resize', () => {
    const now = performance.now();
    clearTimeout(calm);
    if (now - turned > 500) size();
    else calm = setTimeout(size, 160);
    turned = now;
    window.B?.gov?.pause(1500);
  });
  // The ground all the way to the horizon: small pictures to begin with, the sharp ones once the city is on show
  const half = E.Q.photo < 2048 ? 2 : 1,
    soil = (s, size) =>
      Promise.all(
        ['g0', 'g1'].map((g) =>
          E.loadPhoto(`data/${g}${s}.webp`, null, size).catch((e) => console.warn(g + s, 'left out:', e.message || e)),
        ),
      ),
    sharp = () => soil('', { step: 64, half: half - 1 }),
    [g0, g1 = g0] = GROUND;
  let laid = false;
  const soiled = (still ? sharp() : soil('s', { step: 16, half: 0 })).then(([a, b]) => {
    E.ground([
      [a, ...g0, 0],
      [b, ...g1, 1],
    ]);
    laid = true;
  });
  if (still) await soiled;
  const w = new Worker(new URL('js/static.js', document.baseURI), { type: 'module', name: 'static' });
  let got = 0,
    due = 6; // answers; after the last one the worker is let go with the maps it has read
  w.onerror = (e) => console.error('static', e.message);
  w.onmessage = (e) => {
    const D = e.data;
    if (D.err) {
      // without this layer, rather than never
      console.error('static', D.err);
      got++;
      return;
    }
    if (--due === 0) w.terminate();
    if (D.rails) {
      Tr.setRails(D.rails);
      return;
    }
    if (D.lamps) {
      E.lamps(...D.lamps);
      return;
    }
    if (D.avenues) {
      setAvenues(D.avenues);
      return;
    }
    if (D.sky) E.farSky(D.sky);
    if (D.major) E.farRoads(D.major);
    if (D.water) E.water(D.water);
    got++;
  };
  // a file that not every city has
  const json = (f) =>
    fetch('data/' + f)
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
  if (CITY.temples) json('temples.json').then((D) => D && E.temples(D));
  const landmarks = await parts;
  const LQ = [...landmarks].sort((a, b) => Math.hypot(a.x - C.t.x, a.y + C.t.z) - Math.hypot(b.x - C.t.x, b.y + C.t.z));
  const build = () => {
    const l = LQ.shift();
    if (l)
      try {
        l.o = E.landmark(l);
      } catch (e) {
        console.error('landmark', l.name, e.message);
      }
  };
  Tr.init();
  await initMods({ E, C, Tr, ll, still });
  json('river.json').then((P) => E.setRiver(P || []));
  window.B = { E, C, Tr, SPOTS, ll, THREE, mods, queue };
  let last = performance.now();
  const tick = (dt) => {
    updateMods(dt, E.camera.position);
    C.update(dt);
    E.stream(E.camera.position, C.t);
    Tr.update(dt, E.camera.position);
    E.frame(dt, C.t, C.d);
  };
  if (still) {
    document.body.classList.add('clean');
    $('#load').remove();
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    for (let i = 0; i < 4000 && got < 3; i++) await wait(20);
    while (LQ.length) build();
    let q = 0;
    for (let i = 0; i < 6000 && q < 3; i++) {
      E.stream(E.camera.position, C.t);
      if (E.stat.want === 0 && E.idle()) q++;
      await wait(10);
    }
    for (let i = 0; i < 3; i++) Tr.update(0.4, E.camera.position);
    updateMods(0.001, E.camera.position);
    const n = +(P.get('n') || 10);
    for (let i = 0; i < n; i++) E.frame(i ? 0 : 0.001, C.t, C.d);
    console.log('stat', JSON.stringify(E.stat));
    window.tick = tick;
    window.tickStill = (dt) => {
      updateMods(dt, E.camera.position);
      E.frame(dt, C.t, C.d);
    };
    document.title = 'ready';
    return;
  }
  // ---- live page ----
  await spotted;
  // sets the opening view before anything is streamed, so that the right part of the city arrives first
  const page = ui(C);
  const now0 = () => performance.now();
  let shown = false,
    late = 0, // when the city came on show, until the sharp ground has been sent for
    first = false, // the first picture is being drawn, still behind the loading screen
    t0 = performance.now();
  const pace = E.Q.jobs; // milliseconds of building a frame may carry
  E.Q.jobs = 60; // nothing is drawn yet, so nearly all the time can go into building
  E.Q.early = true; // and the line is kept free for what the first picture needs
  let best = 0,
    high = 0,
    gain = 0, // when the bar last moved
    stood = 0; // when everything the first picture needs was in place
  const loadBar = $('#loadBar'),
    loadText = $('#loadText');
  // the ladder of settings, best first: sharpness goes before distance, and distance before the river's mirror
  const max = Math.min(devicePixelRatio || 1, 1.5),
    phone = !E.Q.mirror,
    { near, mid, trees, tier, out } = E.Q,
    rung = (scale, far = 1, o) => ({
      scale,
      near: near * far,
      mid: mid * far,
      trees: trees * far,
      mirror: !phone,
      tier,
      out,
      ...o,
    }),
    ladder = [1.5, 1.25, 1].filter((k) => k <= Math.max(1, max) + 0.01).map((k) => rung(Math.min(k, max)));
  ladder.push(
    ...(phone
      ? [rung(0.85), rung(0.8, 0.8), rung(0.75, 0.65), rung(0.66, 0.5, { out: Math.min(out, 1.5) })]
      : [
          rung(0.85),
          rung(0.85, 0.85, { tier: 1 }),
          rung(0.75, 0.8, { tier: 1 }),
          rung(0.66, 0.7, { tier: 1 }),
          rung(0.6, 0.55, { tier: 0, mirror: false }),
          rung(0.5, 0.42, { tier: 0, mirror: false }),
        ]),
  );
  const settle = (i) => {
    const was = E.Q.scale + E.Q.out / 100;
    Object.assign(E.Q, ladder[i]);
    if (E.Q.scale + E.Q.out / 100 !== was) size();
  };
  const start = LIGHT ? ladder.length - (phone ? 2 : 1) : ladder.findIndex((r) => r.scale <= (WIN && !phone ? 0.85 : 1)),
    gov = new Governor({ rungs: ladder.length, start, apply: settle });
  settle(start);
  window.B.gov = gov;
  document.addEventListener('visibilitychange', () => gov.pause(1500));
  // How much of the district modelled building by building is up, where the city has one and the view is near it.
  // near: only the blocks round the eye count, which are built first
  const raised = (near) => {
    const h = mods.hero?.hero,
      e = E.camera.position;
    if (!h || h.ready || P.has('nohero') || Math.hypot(e.x - 700, e.z) > 4000) return 1;
    let K = Object.values(h.kits).filter((k) => k.at); // the places outside the district have none
    if (near) {
      const by = K.filter((k) => Math.hypot(k.at[0] - e.x, k.at[1] + e.z) < FIRST);
      if (K.length && by.length) K = by;
    }
    if (near && K.length && K.every((k) => k.stat?.finish !== undefined)) return 1;
    return K.length
      ? Math.min(
          0.99,
          K.reduce(
            (n, k) =>
              n +
              (k.stat?.finish !== undefined
                ? 1
                : k.made
                  ? 0.5 * (1 - k.pending / (k.most = Math.max(k.most || 1, k.pending)))
                  : 0),
            0,
          ) / K.length,
        )
      : 0;
  };
  let ready = 0, // share of the shaders that are compiled
    fine = false; // the few still missing belong to things that can turn up a little later
  // A tab opened in the background gets no frames, and many come from a link opened that way: until the city stands a timer
  // stands in for them, so that it is ready, or nearly, when somebody looks.
  let turn = 0,
    spent = 0; // milliseconds the loading has really been at work, however long the tab was asleep
  const next = () => {
    const mine = ++turn,
      go = (t) => mine === turn && loop(t);
    if (document.hidden && !shown) setTimeout(() => go(performance.now()), 30);
    else requestAnimationFrame(go);
  };
  document.addEventListener('visibilitychange', () => !shown && next());
  const loop = (t) => {
    if (gone) return;
    next();
    const raw = t - last,
      dt = Math.max(0, Math.min(0.1, raw / 1000)); // never backwards, or the flight turns itself inside out
    last = t;
    if (shown && E.Q.jobs > pace && (raised() === 1 || performance.now() - t0 > 240000)) E.Q.jobs = pace;
    if (shown && !document.hidden && E.Q.jobs === pace) gov.frame(raw); // before drawing: a new size wipes the canvas
    if (shown) {
      page.step(dt);
      tick(dt);
      if (late && E.Q.jobs === pace && now0() - late > 4000) ((late = 0), sharp().then(E.reground));
    } else if (first) tick(0);
    else {
      E.Q.jobs = document.hidden ? 400 : 60; // a hidden tab gets one turn a second, and has nobody to keep waiting
      spent += Math.max(0, Math.min(raw, 1500));
      // Behind the loading screen nothing is drawn until everything stands: the first picture has all the shaders to compile,
      // which can take seconds, and that time goes into building
      updateMods(0, E.camera.position);
      E.stream(E.camera.position, C.t);
      const s = E.prepare();
      ready = s.left ? 1 - s.left / Math.max(s.total, 110) : 1;
      fine = s.fine && ready > 0.9;
    }
    build();
    if (!shown) {
      const drawn = first,
        near = E.stat.first ? 1 - E.stat.want / E.stat.first : 0,
        up = raised(true),
        k = (got / 3) * 0.2 + near * 0.3 + up * 0.3 + ready * 0.2;
      loadBar.style.transform = `scaleX(${(high = Math.max(high, k)).toFixed(3)})`; // never backwards
      loadText.textContent = `Building the city, ${Math.round(high * 100)}%`;
      const placed = got >= 3 && laid && E.stat.files >= Math.min(6, E.stat.first) && LQ.length < 16 && up === 1,
        now = spent;
      // a slow machine is given the time it needs for as long as it gets on with the work
      if (k > best + 0.004) ((best = k), (gain = now));
      // the landmarks outside that district are last in the queue: wait a moment for them, or they would be seen half built
      if (placed) stood ||= now;
      window.B.load = { spent, stood, ready };
      first ||=
        !document.hidden &&
        (ready === 1 || (fine && stood && now - stood > 3000) || now > 240000) &&
        ((placed && (!waiting(E.camera.position, 2000) || now - stood > 1500)) ||
          (got >= 3 && laid && now > 40000 && (now - gain > 12000 || now > 120000)));
      if (drawn) {
        E.Q.jobs = raised() === 1 ? pace : 8; // the rest of the district goes up in view, briskly
        E.Q.early = false;
        setTimeout(() => $('#load video, #load img')?.remove(), 2500);
        shown = true;
        mark(`in-${[10, 20, 40, 80, 160].find((s) => spent < s * 1000) || 'more'}`);
        late = now0();
        page.begin();
        $('#load').classList.add('done');
        gov.pause(2000);
      }
    }
  };
  next();
}
// When the graphics card gives up, or the system closes the page for want of memory, the city starts again by itself with less to carry
// (LIGHT in shade/common.js). Twice at most, then it is left to the visitor.
let gone = false;
// How far visitors get: the public site keeps a few empty files, and its server counts how often each is asked for. Nothing about who.
let inside = false,
  failed = false;
const mark = (what) => {
  if (what.startsWith('in-')) inside = true;
  if (self.va) fetch(`mark/${what}.txt`, { keepalive: true, cache: 'no-store' }).catch(() => {});
};
if (!still)
  addEventListener('pagehide', () => {
    if (!inside && !gone && !failed)
      mark(!window.B ? 'left-start' : `left-${Math.floor((+/(\d+)%/.exec($('#loadText')?.textContent)?.[1] || 0) / 25) * 25}`);
  });
const note = (k, v) => {
  try {
    if (v === null) sessionStorage.removeItem(k);
    else sessionStorage.setItem(k, v);
  } catch {} // some browsers inside other apps keep nothing
};
if (!still) {
  let died = false;
  try {
    died = sessionStorage.getItem('city-up') === '1';
  } catch {}
  if (died && LIGHT < 2) {
    // the last run never got to say goodbye
    note('city-light', LIGHT + 1);
    note('city-up', null);
    location.reload();
    gone = true;
  }
  const up = () => note('city-up', document.hidden ? null : '1');
  if (!gone) up();
  document.addEventListener('visibilitychange', () => !gone && up()); // tabs in the background are closed without it being our fault
  addEventListener('pagehide', () => note('city-up', null));
  addEventListener('pageshow', () => !gone && up());
}
cv.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  if (gone) return;
  gone = true;
  $('#load').classList.remove('done');
  const words = $('#loadText'),
    again = () => location.reload();
  if (document.hidden) {
    // phones take the card away from tabs nobody looks at: nothing is wrong, begin again once the page is back
    words.textContent = 'Starting again';
    document.addEventListener('visibilitychange', again, { once: true });
    return;
  }
  note('city-light', LIGHT + 1);
  mark('lost');
  if (LIGHT < 2) {
    words.textContent = 'Too much for this graphics card. Starting a lighter city';
    setTimeout(again, 1200);
  } else {
    words.textContent = 'This device cannot hold the city. Tap here to try again, or open it on a computer.';
    $('#load').addEventListener('click', again, { once: true });
  }
});
if (LIGHT && !gone) window.va?.('pageview', { path: '/lighter' }); // where visitors are counted: how many needed the lighter city
if (!gone)
  boot().catch((e) => {
    console.error(e.stack || e);
    failed = true;
    const card = /webgl/i.test(String(e));
    mark(card ? 'error-card' : 'error-start');
    $('#loadText').textContent = card
      ? 'This browser will not show 3D right now. Close other tabs and tap here to try again, or open the link on a computer.'
      : 'Something failed while loading. Tap here to try again.';
    $('#load').addEventListener('click', () => location.reload(), { once: true });
  });
