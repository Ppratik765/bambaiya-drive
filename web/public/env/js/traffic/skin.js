// A smooth skin over rows of points for the older modelling kit (js/build.js); the boats are made with it.
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// A smooth skin over rows of points; quads are kept hard along the ring positions listed in `hard`.
export function skin(b, rows, { mat, uv, hard = [], ink = () => null, seams = [] }) {
  const I = rows.length,
    J = rows[0].length,
    P = rows.map((r) => r.map((q) => V(...q))),
    c = V(0, 0, 0);
  P.forEach((r) => r.forEach((q) => c.addScaledVector(q, 1 / (I * J))));
  const F = [];
  let sign = 0;
  for (let i = 0; i < I - 1; i++) {
    F.push([]);
    for (let j = 0; j < J - 1; j++) {
      const d1 = P[i + 1][j + 1].clone().sub(P[i][j]),
        d2 = P[i][j + 1].clone().sub(P[i + 1][j]),
        n = d1.cross(d2);
      F[i].push(n);
      sign += n.dot(
        P[i][j]
          .clone()
          .add(P[i + 1][j + 1])
          .multiplyScalar(0.5)
          .sub(c),
      );
    }
  }
  sign = Math.sign(sign) || 1;
  const H = new Set(hard),
    HI = new Set(seams),
    N = (i, j, qi, qj) => {
      const n = V(0, 0, 0);
      for (const a of [i - 1, i])
        for (const e of [j - 1, j])
          if (F[a]?.[e] && (e === qj || !H.has(j)) && (a === qi || !HI.has(i))) {
            const l = F[a][e].length();
            if (l > 1e-9) n.addScaledVector(F[a][e], 1 / Math.sqrt(l));
          }
      if (n.lengthSq() < 1e-12) n.copy(F[qi][qj]);
      return n.lengthSq() < 1e-12 ? V(0, 1, 0) : n.multiplyScalar(sign).normalize();
    };
  for (let i = 0; i < I - 1; i++)
    for (let j = 0; j < J - 1; j++) {
      const m = mat(i, j);
      if (m < 0) continue;
      const q = [
          [i, j],
          [i, j + 1],
          [i + 1, j + 1],
          [i + 1, j],
        ],
        a = q.map(([x, y]) => P[x][y]),
        n = q.map(([x, y]) => N(x, y, i, j)),
        u = q.map(([x, y]) => (uv ? uv(x, y, i, j) : [0, 0])),
        col = b.col;
      b.ink(ink(i, j) || col, m);
      if (a[0].distanceToSquared(a[1]) > 1e-8 && a[1].distanceToSquared(a[2]) > 1e-10)
        b.tri(a[0], a[1], a[2], n.slice(0, 3), u.slice(0, 3));
      if (a[2].distanceToSquared(a[3]) > 1e-8 && a[3].distanceToSquared(a[0]) > 1e-10)
        b.tri(a[0], a[2], a[3], [n[0], n[2], n[3]], [u[0], u[2], u[3]]);
      b.ink(col, b.mat);
    }
  return b;
}
