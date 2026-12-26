// The buildings of the hero district as data/hero.json holds them, and the test for what they replace in the generated city.
import { cleared } from '../lm/clear.js';
export const KINDS = [
  'shophouse',
  'house',
  'small block',
  'condominium',
  'glass office',
  'warehouse',
  'mall or big block',
  'temple hall',
  'canopy',
];
let data = null;
// works from the page and from a worker, whether the code is bundled or not
export const dataUrl = (f) =>
  new URL('data/' + f, globalThis.document ? document.baseURI : new URL('..', self.location.href)).href;
// -> { BLOCK: [{ id, name, kind, h, floors, foot, holes, edges, listed, towers, c, area, block }] }, all in plan metres (east, north)
export const heroData = () =>
  (data ??= fetch(dataUrl('hero.json'))
    .then((r) => r.json())
    .then((D) => {
      const out = {};
      for (const block in D.blocks)
        out[block] = D.blocks[block].map(([id, name, kind, h, floors, rings, edges, listed, towers]) => {
          const [foot, ...holes] = rings.map((q) => {
            let x = q[0],
              y = q[1];
            const ring = [[x / 10, y / 10]];
            for (let i = 2; i < q.length; i += 2) ring.push([(x += q[i]) / 10, (y += q[i + 1]) / 10]);
            return ring;
          });
          const m = centre(foot);
          return {
            id,
            name,
            kind: KINDS[kind],
            h,
            floors,
            foot,
            holes,
            edges,
            listed,
            towers,
            c: [m[0], m[1]],
            area: m[2],
            block,
          };
        });
      return out;
    }));
export function centre(ring) {
  let A = 0,
    x = 0,
    y = 0;
  const [ox, oy] = ring[0];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i],
      b = ring[(i + 1) % ring.length],
      k = (a[0] - ox) * (b[1] - oy) - (b[0] - ox) * (a[1] - oy);
    A += k;
    x += (a[0] + b[0] - 2 * ox) * k;
    y += (a[1] + b[1] - 2 * oy) * k;
  }
  return A ? [ox + x / (3 * A), oy + y / (3 * A), Math.abs(A) / 2] : [ox, oy, 0];
}
export function inside(ring, x, y) {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i],
      [p, q] = ring[j];
    if (b > y !== q > y && x < ((p - a) * (y - b)) / (q - b) + a) c = !c;
  }
  return c;
}
// Buildings modelled in js/hero/ that the data does not list: outlines whose generated stand-ins have to go.
export const EXTRA = [
  [[1829, -176], [1897, -188], [1891, -226], [1822, -214]], // Park Ventures, corner of Ploenchit and Wireless Road
  [[1844, -90], [1872, -94], [1884, -20], [1857, -16]], // Wave Place, across Wireless Road from Central Embassy
  [[1846, -113], [1880, -117], [1876, -94], [1847, -90]], // the round showroom at its foot
  [[1641, 12], [1722, -2], [1802, -14], [1812, 48], [1829, 46], [1836, 128], [1776, 143], [1690, 157], [1662, 158], [1658, 90], [1652, 46]], // cleared lot north of Central Embassy
]; // prettier-ignore
// Workers ask this before they make a generic building or tree: true when a modelled building stands there.
let test = null;
export const replaced = () => (test ??= makeTest());
async function makeTest() {
  const D = await heroData(),
    L = Object.values(D)
      .flat()
      .concat(EXTRA.map((foot) => ({ foot, holes: [], c: centre(foot) })))
      .map((b) => {
        const X = b.foot.map((p) => p[0]),
          Y = b.foot.map((p) => p[1]);
        return { ...b, x0: Math.min(...X), x1: Math.max(...X), y0: Math.min(...Y), y1: Math.max(...Y) };
      }),
    X0 = Math.min(...L.map((b) => b.x0)) - 5,
    X1 = Math.max(...L.map((b) => b.x1)) + 5,
    Y0 = Math.min(...L.map((b) => b.y0)) - 5,
    Y1 = Math.max(...L.map((b) => b.y1)) + 5,
    near = (x, y) => x > X0 && x < X1 && y > Y0 && y < Y1;
  return {
    // slack: how far the centre may lie from a modelled building's centre; 0 for trees, which may stand in a courtyard
    at: (x, y, slack = 2.5) =>
      cleared(x, y) ||
      (near(x, y) &&
        L.some(
          (b) =>
            Math.hypot(b.c[0] - x, b.c[1] - y) < slack ||
            (x > b.x0 &&
              x < b.x1 &&
              y > b.y0 &&
              y < b.y1 &&
              inside(b.foot, x, y) &&
              (slack || !b.holes.some((h) => inside(h, x, y)))),
        )),
    // an outline that shares a corner with a modelled one is the same building
    ring: (P) =>
      cleared(...centre(P).slice(0, 2)) ||
      (P.some(([x, y]) => near(x, y)) &&
        (L.some((b) => b.foot.some(([x, y]) => Math.hypot(x - P[0][0], y - P[0][1]) < 0.3)) ||
          EXTRA.some((e) => inside(e, ...centre(P).slice(0, 2))))),
  };
}
