// ?stats: what every pass of a frame draws, by the part of the city that put it there. Read it with B.E.report().
// Nothing here runs without the address switch.
const by = new Map(); // pass -> source -> [calls, triangles]
let frames = 0;
const where = (skip) => {
  for (const l of (new Error().stack || '').split('\n').slice(2)) {
    const m = l.match(/(?:at (?:new )?([\w.]+) )?.*?js\/([\w/-]+)\.js[^:]*:(\d+):\d+/);
    if (!m || m[2] === 'stats' || skip.test(m[2] + ' ' + m[1])) continue;
    return m[2] + ':' + m[3];
  }
  return '?';
};
const SKIP = /^(engine add|props |hero\/pool |trees (stand|settle|undefined))/;
export function watch({ renderer, scenes }) {
  for (const s of scenes) {
    const add = s.add;
    s.add = function (...o) {
      const w = where(SKIP);
      for (const q of o) q.from ??= w;
      return add.apply(this, o);
    };
  }
  const draw = renderer.renderBufferDirect;
  renderer.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
    const i = renderer.info.render,
      c = i.calls,
      t = i.triangles;
    draw.call(this, camera, scene, geometry, material, object, group);
    const target = renderer.getRenderTarget(),
      full = !scene?.isScene || camera.name === 'screen',
      pass = full ? 'screen' : camera.name || 'other',
      size = target ? target.width + 'x' + target.height : 'canvas',
      from = full ? (material.name || 'pass') + ' ' + size : object.name || object.from || object.type,
      p = by.get(pass) || by.set(pass, new Map()).get(pass),
      r = p.get(from) || p.set(from, [0, 0, 0]).get(from);
    r[0] += i.calls - c;
    r[1] += i.triangles - t;
    if (full) r[2] += target ? target.width * target.height : renderer.domElement.width * renderer.domElement.height;
  };
}
export const tick = () => frames++;
// { pass: { calls, tris, top: [[source, calls, triangles], ...] } }, per frame since the last reset
export function report(reset = true, top = 12) {
  const n = Math.max(1, frames),
    out = { frames };
  for (const [p, m] of by) {
    const L = [...m].map(([k, r]) => [k, +(r[0] / n).toFixed(2), Math.round(r[1] / n), Math.round(r[2] / n)]);
    out[p] = {
      calls: +L.reduce((s, r) => s + r[1], 0).toFixed(1),
      tris: L.reduce((s, r) => s + r[2], 0),
      px: L.reduce((s, r) => s + r[3], 0),
      top: L.sort((a, b) => b[2] - a[2] || b[3] - a[3]).slice(0, top),
    };
  }
  if (reset) {
    by.clear();
    frames = 0;
  }
  return out;
}
