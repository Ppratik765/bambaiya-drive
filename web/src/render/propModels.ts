import * as THREE from 'three';

export interface UpgradedTreeGeometries {
  readonly palmTrunk: THREE.BufferGeometry;
  readonly palmCrown: THREE.BufferGeometry;
  readonly rainTreeTrunk: THREE.BufferGeometry;
  readonly rainTreeCrown: THREE.BufferGeometry;
  readonly gulmoharTrunk: THREE.BufferGeometry;
  readonly gulmoharCrown: THREE.BufferGeometry;
  readonly banyanTrunk: THREE.BufferGeometry;
  readonly banyanCrown: THREE.BufferGeometry;
  readonly mangroveTrunk: THREE.BufferGeometry;
  readonly mangroveCrown: THREE.BufferGeometry;
  readonly broadleafTrunk: THREE.BufferGeometry;
  readonly broadleafCrown: THREE.BufferGeometry;
  dispose(): void;
}

export interface UpgradedPropGeometries {
  readonly busShelter: THREE.BufferGeometry;
  readonly chaiTapri: THREE.BufferGeometry;
  readonly tetrapod: THREE.BufferGeometry;
  readonly hoarding: THREE.BufferGeometry;
  readonly bench: THREE.BufferGeometry;
  readonly bollard: THREE.BufferGeometry;
  readonly dustbin: THREE.BufferGeometry;
  readonly planter: THREE.BufferGeometry;
  dispose(): void;
}

/**
 * Fictional Mumbai hoarding brand titles — strictly zero real brands/logos.
 */
export const FICTIONAL_HOARDING_BRANDS: readonly string[] = [
  'KALA GHODA COFFEE',
  'COLABA SPICE CO.',
  'ARABIAN BREEZE TEA',
  'MALABAR TEXTILES',
  'DAFFODIL FANS',
  'MONSOON UMBRELLAS',
];

function mergeGeoms(parts: readonly THREE.BufferGeometry[]): THREE.BufferGeometry {
  const normalized = parts.map((g) => (g.index ? g.toNonIndexed() : g.clone()));
  let totalVerts = 0;
  for (const g of normalized) {
    totalVerts += g.getAttribute('position').count;
  }

  const pos = new Float32Array(totalVerts * 3);
  const norm = new Float32Array(totalVerts * 3);
  const col = new Float32Array(totalVerts * 3);
  let hasColor = false;
  for (const g of normalized) {
    if (g.getAttribute('color')) {
      hasColor = true;
      break;
    }
  }

  let off = 0;
  for (const g of normalized) {
    const pAttr = g.getAttribute('position');
    const nAttr = g.getAttribute('normal');
    const cAttr = g.getAttribute('color');
    for (let i = 0; i < pAttr.count; i += 1) {
      const idx = (off + i) * 3;
      pos[idx] = pAttr.getX(i);
      pos[idx + 1] = pAttr.getY(i);
      pos[idx + 2] = pAttr.getZ(i);
      norm[idx] = nAttr ? nAttr.getX(i) : 0;
      norm[idx + 1] = nAttr ? nAttr.getY(i) : 1;
      norm[idx + 2] = nAttr ? nAttr.getZ(i) : 0;
      if (hasColor) {
        col[idx] = cAttr ? cAttr.getX(i) : 1;
        col[idx + 1] = cAttr ? cAttr.getY(i) : 1;
        col[idx + 2] = cAttr ? cAttr.getZ(i) : 1;
      }
    }
    off += pAttr.count;
    g.dispose();
  }

  for (const p of parts) {
    p.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  if (hasColor) {
    merged.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  merged.computeBoundingSphere();
  return merged;
}

function paintGeom(geom: THREE.BufferGeometry, hex: number): THREE.BufferGeometry {
  const count = geom.getAttribute('position').count;
  const col = new Float32Array(count * 3);
  const c = new THREE.Color(hex);
  for (let i = 0; i < count; i += 1) {
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  geom.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geom;
}

function buildCurvedTube(
  points: readonly THREE.Vector3[],
  rBottom: number,
  rTop: number,
  radialSegs: number,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([...points]);
  const geo = new THREE.TubeGeometry(curve, Math.max(6, points.length * 3), 1, radialSegs, false);
  const pos = geo.getAttribute('position');
  const tubularSegs = Math.max(6, points.length * 3);
  const ringCount = radialSegs + 1;
  const center = new THREE.Vector3();
  const v = new THREE.Vector3();

  for (let t = 0; t <= tubularSegs; t += 1) {
    const u = t / tubularSegs;
    const r = THREE.MathUtils.lerp(rBottom, rTop, u);
    curve.getPointAt(u, center);
    for (let s = 0; s < ringCount; s += 1) {
      const idx = t * ringCount + s;
      v.fromBufferAttribute(pos, idx).sub(center).multiplyScalar(r).add(center);
      pos.setXYZ(idx, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Upgraded Mumbai flora geometries:
 * - Curved coconut palm with 10 arching fronds
 * - Wide rain tree canopy
 * - Crimson gulmohar canopy
 * - Multi-prop-root banyan
 * - Coastal mangrove with stilt roots
 * - Layered broadleaf avenue tree
 */
export function createUpgradedTreeGeometries(): UpgradedTreeGeometries {
  // 1. Curved coconut palm + 10 fronds
  const palmTrunk = buildCurvedTube(
    [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.45, 2.8, 0.15),
      new THREE.Vector3(1.05, 6.2, 0.3),
      new THREE.Vector3(1.2, 9.2, 0.35),
    ],
    0.26,
    0.13,
    7,
  );
  const fronds: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 10; i += 1) {
    const ang = (i / 10) * Math.PI * 2;
    const droop = i % 2 === 0 ? -0.85 : -0.35;
    const f = new THREE.BoxGeometry(0.42, 0.08, 3.1);
    f.translate(0, 0, 1.5);
    f.rotateX(0.32 + droop * 0.4);
    f.rotateY(ang);
    f.translate(1.2, 9.15, 0.35);
    fronds.push(f);
  }
  const palmCrown = mergeGeoms(fronds);

  // 2. Wide rain tree (umbrella canopy)
  const rainT: THREE.BufferGeometry[] = [
    new THREE.CylinderGeometry(0.34, 0.56, 4.4, 8).translate(0, 2.2, 0),
  ];
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2;
    const limb = new THREE.CylinderGeometry(0.14, 0.24, 3.0, 6);
    limb.translate(0, 1.5, 0);
    limb.rotateZ(0.65);
    limb.rotateY(a);
    limb.translate(0, 3.9, 0);
    rainT.push(limb);
  }
  const rainTreeTrunk = mergeGeoms(rainT);
  const rainTreeCrown = mergeGeoms([
    new THREE.DodecahedronGeometry(3.2, 1).scale(1.45, 0.55, 1.45).translate(0, 6.2, 0),
    new THREE.DodecahedronGeometry(2.1, 1).scale(1.25, 0.52, 1.25).translate(2.0, 5.7, 1.1),
    new THREE.DodecahedronGeometry(2.0, 1).scale(1.2, 0.5, 1.2).translate(-2.1, 5.6, -1.0),
  ]);

  // 3. Crimson gulmohar
  const gulmoharTrunk = mergeGeoms([
    new THREE.CylinderGeometry(0.24, 0.38, 3.8, 7).translate(0, 1.9, 0),
    new THREE.CylinderGeometry(0.11, 0.19, 2.4, 6)
      .translate(0, 1.2, 0)
      .rotateZ(0.7)
      .translate(0, 3.2, 0),
    new THREE.CylinderGeometry(0.11, 0.19, 2.4, 6)
      .translate(0, 1.2, 0)
      .rotateZ(-0.68)
      .rotateY(0.8)
      .translate(0, 3.2, 0),
  ]);
  const gulmoharCrown = mergeGeoms([
    new THREE.DodecahedronGeometry(2.6, 1).scale(1.4, 0.48, 1.35).translate(0, 5.4, 0),
    new THREE.DodecahedronGeometry(1.7, 1).scale(1.25, 0.45, 1.25).translate(-1.5, 5.0, 0.9),
    new THREE.DodecahedronGeometry(1.6, 1).scale(1.2, 0.42, 1.2).translate(1.6, 5.1, -0.7),
  ]);

  // 4. Multi-prop-root banyan
  const banyanParts: THREE.BufferGeometry[] = [
    new THREE.CylinderGeometry(0.6, 0.92, 4.6, 8).translate(0, 2.3, 0),
  ];
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const rad = 1.65 + (i % 2) * 0.55;
    banyanParts.push(
      new THREE.CylinderGeometry(0.08, 0.11, 4.4, 5).translate(
        Math.cos(a) * rad,
        2.2,
        Math.sin(a) * rad,
      ),
    );
  }
  const banyanTrunk = mergeGeoms(banyanParts);
  const banyanCrown = mergeGeoms([
    new THREE.DodecahedronGeometry(3.4, 1).scale(1.5, 0.62, 1.5).translate(0, 6.2, 0),
    new THREE.DodecahedronGeometry(2.2, 1).scale(1.3, 0.55, 1.3).translate(2.3, 5.4, -0.8),
    new THREE.DodecahedronGeometry(2.1, 1).scale(1.25, 0.55, 1.25).translate(-2.2, 5.3, 1.2),
  ]);

  // 5. Coastal mangrove with arched stilt roots
  const mRoots: THREE.BufferGeometry[] = [
    new THREE.CylinderGeometry(0.18, 0.24, 2.8, 6).translate(0, 1.9, 0),
  ];
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    const root = new THREE.CylinderGeometry(0.05, 0.08, 1.6, 5);
    root.translate(0, 0.8, 0);
    root.rotateZ(0.58);
    root.rotateY(a);
    root.translate(0, 0.05, 0);
    mRoots.push(root);
  }
  const mangroveTrunk = mergeGeoms(mRoots);
  const mangroveCrown = mergeGeoms([
    new THREE.DodecahedronGeometry(1.75, 1).scale(1.25, 0.72, 1.25).translate(0, 3.6, 0),
    new THREE.DodecahedronGeometry(1.2, 0).translate(1.0, 3.1, 0.6),
  ]);

  // 6. Layered broadleaf avenue tree
  const broadleafTrunk = new THREE.CylinderGeometry(0.2, 0.32, 3.6, 7).translate(0, 1.8, 0);
  const broadleafCrown = mergeGeoms([
    new THREE.DodecahedronGeometry(2.0, 1).scale(1.15, 0.85, 1.15).translate(0, 4.4, 0),
    new THREE.DodecahedronGeometry(1.45, 1).translate(0.9, 5.4, 0.4),
    new THREE.DodecahedronGeometry(1.35, 1).translate(-0.85, 5.2, -0.5),
  ]);

  return {
    palmTrunk,
    palmCrown,
    rainTreeTrunk,
    rainTreeCrown,
    gulmoharTrunk,
    gulmoharCrown,
    banyanTrunk,
    banyanCrown,
    mangroveTrunk,
    mangroveCrown,
    broadleafTrunk,
    broadleafCrown,
    dispose: () => {
      palmTrunk.dispose();
      palmCrown.dispose();
      rainTreeTrunk.dispose();
      rainTreeCrown.dispose();
      gulmoharTrunk.dispose();
      gulmoharCrown.dispose();
      banyanTrunk.dispose();
      banyanCrown.dispose();
      mangroveTrunk.dispose();
      mangroveCrown.dispose();
      broadleafTrunk.dispose();
      broadleafCrown.dispose();
    },
  };
}

/**
 * Upgraded vertex-colored South Mumbai street props (zero real logos/brands).
 */
export function createUpgradedPropGeometries(): UpgradedPropGeometries {
  // BEST-inspired red/steel bus shelter (zero real logos)
  const busShelter = mergeGeoms([
    paintGeom(new THREE.BoxGeometry(4.4, 0.14, 1.6).translate(0, 2.65, 0), 0xc81e1e),
    paintGeom(new THREE.BoxGeometry(4.2, 1.4, 0.08).translate(0, 1.35, -0.68), 0x64748b),
    paintGeom(new THREE.BoxGeometry(0.12, 2.6, 0.12).translate(-2.0, 1.3, -0.62), 0x334155),
    paintGeom(new THREE.BoxGeometry(0.12, 2.6, 0.12).translate(2.0, 1.3, -0.62), 0x334155),
    paintGeom(new THREE.BoxGeometry(3.2, 0.48, 0.5).translate(0, 0.52, -0.35), 0x475569),
    paintGeom(new THREE.BoxGeometry(4.1, 0.34, 0.12).translate(0, 2.48, 0.72), 0xfef08a),
  ]);

  // Chai tapri stall with awning & counter
  const chaiTapri = mergeGeoms([
    paintGeom(new THREE.BoxGeometry(2.3, 0.98, 1.25).translate(0, 0.49, 0), 0x7c4a2d),
    paintGeom(new THREE.BoxGeometry(2.45, 0.08, 1.45).translate(0, 1.0, 0), 0xd6d3d1),
    paintGeom(new THREE.BoxGeometry(0.08, 2.25, 0.08).translate(-1.05, 1.12, -0.52), 0x475569),
    paintGeom(new THREE.BoxGeometry(0.08, 2.25, 0.08).translate(1.05, 1.12, -0.52), 0x475569),
    paintGeom(
      new THREE.BoxGeometry(2.6, 0.1, 1.9).rotateX(0.22).translate(0, 2.35, 0.18),
      0x0f766e,
    ),
    paintGeom(new THREE.CylinderGeometry(0.16, 0.18, 0.28, 8).translate(-0.5, 1.18, 0.1), 0x94a3b8),
  ]);

  // Detailed 4-legged Marine Drive concrete tetrapod
  const legDirs = [
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(0.94, -0.33, 0),
    new THREE.Vector3(-0.47, -0.33, 0.81),
    new THREE.Vector3(-0.47, -0.33, -0.81),
  ];
  const up = new THREE.Vector3(0, 1, 0);
  const tetraParts: THREE.BufferGeometry[] = [];
  for (const d of legDirs) {
    const leg = new THREE.CylinderGeometry(0.24, 0.36, 1.25, 8);
    leg.translate(0, 0.56, 0);
    const q = new THREE.Quaternion().setFromUnitVectors(up, d.clone().normalize());
    leg.applyQuaternion(q);
    leg.translate(0, 0.72, 0);
    tetraParts.push(paintGeom(leg, 0x8f8c84));
  }
  const tetrapod = mergeGeoms(tetraParts);

  // Hoarding billboard frame (blank/fictional panel — zero real brand logos)
  const hoarding = mergeGeoms([
    paintGeom(new THREE.CylinderGeometry(0.18, 0.22, 4.6, 8).translate(-2.0, 2.3, 0), 0x334155),
    paintGeom(new THREE.CylinderGeometry(0.18, 0.22, 4.6, 8).translate(2.0, 2.3, 0), 0x334155),
    paintGeom(new THREE.BoxGeometry(6.4, 3.1, 0.22).translate(0, 5.6, 0), 0x1e293b),
    paintGeom(new THREE.BoxGeometry(6.0, 2.7, 0.26).translate(0, 5.6, 0), 0xf8fafc),
    paintGeom(new THREE.BoxGeometry(5.6, 0.55, 0.28).translate(0, 6.4, 0), 0xd97706),
  ]);

  // Promenade stone/wood bench
  const bench = mergeGeoms([
    paintGeom(new THREE.BoxGeometry(2.1, 0.12, 0.58).translate(0, 0.46, 0), 0x8d6e63),
    paintGeom(new THREE.BoxGeometry(2.1, 0.42, 0.1).translate(0, 0.74, -0.26), 0x8d6e63),
    paintGeom(new THREE.BoxGeometry(0.16, 0.45, 0.52).translate(-0.85, 0.22, 0), 0x475569),
    paintGeom(new THREE.BoxGeometry(0.16, 0.45, 0.52).translate(0.85, 0.22, 0), 0x475569),
  ]);

  // Yellow/black kerb bollard
  const bollard = mergeGeoms([
    paintGeom(new THREE.CylinderGeometry(0.1, 0.12, 0.65, 8).translate(0, 0.32, 0), 0x1f2937),
    paintGeom(new THREE.CylinderGeometry(0.105, 0.105, 0.16, 8).translate(0, 0.72, 0), 0xfacc15),
    paintGeom(new THREE.CylinderGeometry(0.06, 0.105, 0.12, 8).translate(0, 0.86, 0), 0x1f2937),
  ]);

  // Public dustbin
  const dustbin = mergeGeoms([
    paintGeom(new THREE.CylinderGeometry(0.24, 0.2, 0.78, 10).translate(0, 0.39, 0), 0x0f766e),
    paintGeom(new THREE.CylinderGeometry(0.26, 0.26, 0.1, 10).translate(0, 0.82, 0), 0x1e293b),
  ]);

  // Terracotta avenue planter
  const planter = mergeGeoms([
    paintGeom(new THREE.BoxGeometry(1.1, 0.58, 1.1).translate(0, 0.29, 0), 0xb45309),
    paintGeom(new THREE.BoxGeometry(0.96, 0.08, 0.96).translate(0, 0.6, 0), 0x3f2e21),
    paintGeom(new THREE.DodecahedronGeometry(0.45, 0).translate(0, 0.92, 0), 0x2f6f3e),
  ]);

  return {
    busShelter,
    chaiTapri,
    tetrapod,
    hoarding,
    bench,
    bollard,
    dustbin,
    planter,
    dispose: () => {
      busShelter.dispose();
      chaiTapri.dispose();
      tetrapod.dispose();
      hoarding.dispose();
      bench.dispose();
      bollard.dispose();
      dustbin.dispose();
      planter.dispose();
    },
  };
}
