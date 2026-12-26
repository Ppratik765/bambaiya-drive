// Where the separate parts of the city plug into the renderer.
export const hooks = {
  data: [], //   (D, x0, z0, size, file) => {}   box data about to be uploaded, may be rewritten: a cell (file undefined) or a distant 5 km stand-in
  cell: [], //   (cell, D) => {}   a 1250 m cell has arrived; D is the worker's raw data (see data notes in props.js)
  drop: [], //   (cell) => {}      the cell is leaving
  hour: [], //   (hour) => {}      the sun has moved
  resize: [], // (W, H, rt) => {}  make your own targets here with rt(w, h, options)
  // Full-screen passes. Each is { on(), run(ctx, src) -> target }. ctx = { T, D, px, nf, ty, vp, pvp, ivp, dt, camera, renderer, pass, first, exposure, moved }
  //   lit:      linear HDR straight from the scene, before ambient occlusion and haze
  //   fogged:   after haze, before temporal antialiasing (jittered)
  //   resolved: after antialiasing, before bloom and the final grade
  pass: { lit: [], fogged: [], resolved: [] },
};
// A picture painted on a canvas for the last time: when the graphics card has it, the canvas is emptied and its memory comes back.
export const sheets = { small: false }; // phones: big sheets are brought to half their size, a quarter of the memory
export function spent(t) {
  const c = t.image;
  if (sheets.small && c.width >= 2048) {
    const half = Object.assign(document.createElement('canvas'), { width: c.width / 2, height: c.height / 2 }),
      g = half.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(c, 0, 0, half.width, half.height);
    c.width = c.height = 0;
    t.dispose(); // the card may have the big one already
    t.image = half;
  }
  t.onUpdate = () => {
    t.onUpdate = null;
    if (t.image) t.image.width = t.image.height = 0;
  };
  t.needsUpdate = true;
  return t;
}
// Wraps the per-frame work of the parts: a fault in one is told once and never holds up the others (or the queue below).
export const guard = (kind, f) => {
  const told = new Set();
  return (name, ...a) => {
    try {
      f(name, ...a);
    } catch (e) {
      if (!told.has(name)) console.error(kind, name, e.stack || e);
      told.add(name);
    }
  };
};
// Work spread over frames: queue small jobs instead of doing a whole cell at once.
// Work queued inside from(place, f) belongs to that place, and so does whatever its jobs queue in turn.
export const jobs = [];
export const places = new Map(); // name -> [[x east, y north], ...], where the work of a place shows
let owner = null,
  turn = 0;
export const later = (f) => jobs.push({ f, of: owner });
export const from = (name, f) => {
  const was = owner;
  owner = name;
  try {
    return f();
  } finally {
    owner = was;
  }
};
const away = (name, eye) => {
  const p = places.get(name);
  return p && eye ? Math.min(...p.map(([x, y]) => Math.hypot(x - eye.x, y + eye.z))) : 0;
};
const took = {};
// for checks: what is still waiting, and the milliseconds and jobs each part has had
export const queue = () => ({
  left: jobs.reduce((o, j) => ((o[j.of || 'streets'] = (o[j.of || 'streets'] || 0) + 1), o), {}),
  took: Object.fromEntries(Object.entries(took).map(([k, [ms, n]]) => [k, [Math.round(ms), n]])),
});
// is anything left to do for the streets, or for a place within so many metres?
export const waiting = (eye, reach) => jobs.some((j) => !j.of || away(j.of, eye) < reach);
// The streets round the eye and the nearest place take turns; places further off wait. Each place's own work stays in order.
export function runJobs(ms = 3, eye = null, streets = false) {
  const t = performance.now(),
    far = new Map();
  for (const n of places.keys()) far.set(n, away(n, eye));
  while (jobs.length && performance.now() - t < ms) {
    let plain = -1,
      near = -1,
      best = Infinity;
    for (let i = 0; i < jobs.length; i++) {
      const { of } = jobs[i];
      if (!of) {
        if (plain < 0) plain = i;
      } else if ((far.get(of) ?? 0) < best) [near, best] = [i, far.get(of) ?? 0];
    }
    const first = streets || ++turn & 1 ? [plain, near] : [near, plain],
      [j] = jobs.splice(first[0] < 0 ? first[1] : first[0], 1);
    const s = performance.now();
    try {
      from(j.of, j.f);
    } catch (e) {
      console.error('job', j.of || '', e.stack || e);
    }
    const k = (took[j.of || 'streets'] ??= [0, 0]);
    k[0] += performance.now() - s;
    k[1]++;
  }
}
