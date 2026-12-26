// For ground.js in a city's extras: takes the generated deck away where a modelled bridge brings its own. A generated one stands on a
// pillar every 34 m, which no suspension or cable-stayed bridge does.
//   on(x, y): is this point on the modelled part? plan metres. `from`: only roads higher than this count, so that a quay below stays
//   export const { decked, pieces } = cut((x, y) => ...);
export function cut(on, from = 5) {
  const decked = (x, y, h) => h > from && on(x, y);
  // the line in pieces, on the bridge and off it by turns; { name: null } are the ones to build
  const pieces = (L, ox, oy) => {
    const out = [];
    let was = null,
      P = [];
    const shut = () => {
      if (P.length < 2) return;
      out.push({ name: was ? 'bridge' : null, x: P.map((p) => p[0]), y: P.map((p) => p[1]), h: P.map((p) => p[2]) });
    };
    for (let i = 0; i < L.x.length; i++) {
      const steps = i ? Math.max(1, Math.ceil(Math.hypot(L.x[i] - L.x[i - 1], L.y[i] - L.y[i - 1]) / 1.5)) : 1;
      for (let k = 1; k <= steps; k++) {
        const between = (a) => (i ? a[i - 1] + ((a[i] - a[i - 1]) * k) / steps : a[i]),
          p = [between(L.x), between(L.y), between(L.h)],
          now = decked(p[0] + ox, p[1] + oy, p[2]);
        if (was !== null && now !== was) {
          P.push(p);
          shut();
          P = [p];
        }
        was = now;
        if (k === steps) P.push(p);
      }
    }
    shut();
    return out.length === 1 && !out[0].name ? [{ name: null, whole: true }] : out;
  };
  return { decked, pieces };
}
