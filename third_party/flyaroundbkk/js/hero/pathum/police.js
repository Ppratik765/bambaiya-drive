// The police compound south of Rama I: the glass headquarters tower, the older 20-floor slab behind it and the low blocks round them.
// Measured on both slanted photos: 128 m for the tower, 82 m for the slab.
import { cabin, frame, frameOf, pitched, lodge, solarField, canopy, ledge, along, strip, PI } from './shared.js';
const TH = 'สำนักงานตำรวจแห่งชาติ',
  EN = 'ROYAL THAI POLICE';
export function* police(k) {
  headquarters(k);
  yield;
  slab(k);
  yield;
  nursing(k);
  yield;
  offices(k);
  yield;
  halls(k);
  yield;
  yard(k);
}
// ---- headquarters: a dark glass slab, a pale service strip on its back, a glass podium in front and a low pale block behind ----
function headquarters(k) {
  for (const id of [475, 608, 975, 1092]) k.take(id); // scraps the survey mapped where the tower stands
  const T = frame(638, 24, 56, 20, -0.183),
    seed = 0.23,
    up = { up: true, seed };
  // glass slab, 14 cm proud of nothing: every face is one curtain wall
  k.tower(T.sub(0, 0, 56, 20), 0, 128, 'rtp-glass', { seed, up: true, roof: false, skip: [0] });
  k.tower(T.sub(0.8, -4.5, 53.2, 4.6), 0, 121, 'rtp-glass', { seed, up: true, skip: [0], roof: false });
  // the terrace where the front strip stops seven metres short of the roof
  k.flat(T.sub(0.8, -4.5, 53.2, 4.5), 121, 'roof-pale');
  ledge(k, T.at(55, -4.4), T.at(-0.2, -4.4), 120.6, { out: 0.7, thick: 1.1, back: 0.9 });
  k.wall([T.at(54, -0.1), T.at(13, -0.1)], 121, 125.4, 'rtp-glass', up);
  for (let i = 0; i < 9; i++) k.glow(...T.at(4 + i * 5.8, -1.6), 4.2, 0xffe0b0, 1.6, 121.1);
  // pale strip on the back
  const back = T.sub(0, 20, 56, 5);
  k.wall([back[3], back[0]], 0, 126, 'rtp-slits', up);
  k.wall([back[1], back[2]], 0, 126, 'rtp-slits', up);
  k.wall([back[0], back[1]], 66, 90, 'rtp-panel', up);
  k.wall([back[0], back[1]], 90, 126, 'rtp-louvre', up);
  k.flat(back, 125.2, 'roof-pale');
  const low = T.sub(0, 25, 54, 4);
  k.tower(low, 0, 66, 'rtp-panel', { seed, up: true, styles: { 3: 'rtp-slits', 1: 'rtp-slits' }, roof: { program: 'none', parapet: 0.5, surface: 'roof-white', beacons: false } }); // prettier-ignore
  ledge(k, low[0], low[1], 65, { out: 0.8, thick: 1.2 });
  // west end: three strips of glass between white mullions, the southern one broken into dashes
  k.solid((b) => {
    const H = k.H;
    for (const [w, dash] of [
      [-0.1, 0],
      [12.4, 1],
      [19.9, 0],
      [-4.4, 0],
    ]) {
      const [x, y] = T.at(0, w);
      b.at(x, y, T.a, 0).ink(0xe8e8e2, H.white);
      const top = w < -4 ? 121 : 128;
      if (dash) for (let h = 16; h < 126; h += 3.9) b.box(-0.22, h, 0, 0.5, 2.3, 0.4);
      else b.box(-0.2, 0, 0, 0.55, top, w === 19.9 ? 0.7 : 0.42);
      b.ink(0xcfe2ff, H.neon).box(-0.5, 15, 0, 0.05, top - 16, 0.12);
    }
    // the same white edge up the east end
    for (const w of [0, 20]) b.at(...T.at(56, w), T.a, 0).ink(0xe8e8e2, H.white).box(0.15, 0, 0, 0.4, 128, 0.5); // prettier-ignore
  });
  // roof: deep dark well with two white beams, two round fans, white plant rooms
  const r0 = k.roof(T.sub(0, 0, 56, 20), 128, { program: 'none', parapet: 1.4, thick: 0.5, surface: 'roof-pale', holes: [T.sub(28, 5, 14, 13.5)], beacons: true, edgeTint: [1.1, 1.1, 1.1] }), // prettier-ignore
    d = r0.deck,
    pit = T.in(28, 5, 14, 13.5);
  k.wall([...pit.all].reverse(), 117, d + 0.9, 'wall-dark', {
    closed: true,
    blank: true,
    up: true,
    relief: false,
    tint: [0.85, 1, 1.12],
  });
  k.tower(pit.all, d, d + 0.9, 'coping', { blank: true, up: true, roof: false, relief: false });
  k.flat(pit.all, 117, 'roof-dark');
  k.solid((b) => {
    b.ink(0xeeeeea, k.H.white);
    for (const w of [3.4, 9.6]) b.at(...pit.at(7, w), T.a, d - 0.4).box(0, 0, 0, 13.4, 1, 0.9);
  });
  for (let i = 0; i < 3; i++) k.coolingCell(...pit.at(3 + i * 4, 6.6), 117, 3.4, { a: T.a });
  for (const u of [17.5, 23.4]) k.coolingTower(...T.at(u, 5), d, 2.4, { h: 3 });
  cabin(k, T, 14, 10, 9.6, 8.4, d, 4.4);
  k.plantRoom(...T.at(25.4, 10), d, { L: 3, W: 6, H: 3, a: T.a });
  for (let i = 0; i < 4; i++) k.coolingCell(...T.at(10.6, 4 + i * 3.7), d, 3, { a: T.a, h: 2.6 });
  cabin(k, T, 1.4, 2, 7.4, 12, d, 3.2);
  cabin(k, T, 43, 1.6, 11, 5, d, 3.4);
  cabin(k, T, 43.4, 8.6, 11.4, 7, d, 5);
  k.duct([T.at(43.5, 17), T.at(55, 17)], d, { w: 1.3, h: 1 }).pipes([T.at(13.5, 3), T.at(13.5, 18)], d, { w: 1.2 });
  k.duct([T.at(27, 2.4), T.at(43, 2.4)], d, { w: 1.1 });
  k.gondola(...T.at(8, 17), d, { a: T.a, color: 0xb4b8b4 });
  k.coolingTower(...T.at(46, 21.8), 125.2, 2.3, { h: 2.4 });
  k.mast(...T.at(24, 14), d + 4.4, 13);
  k.dish(...T.at(16, 12), d + 4.4, 1.5).dish(...T.at(48, 12), d + 5, 1.3);
  // cool line of light along the roof and the terrace step
  strip(k, [T.at(-0.4, 20.2), T.at(-0.4, -0.2), T.at(56.4, -0.2), T.at(56.4, 20.2)], 126.9, 0xcfe0ff, { high: 0.45, wide: 0.2 });
  strip(k, [T.at(0.4, -4.8), T.at(54.4, -4.8)], 119.5, 0xcfe0ff, { high: 0.45, wide: 0.2 });
  k.sign({ th: TH, text: EN, wall: [T.at(0, 0), T.at(0, 20)], t: 0.5, h: 115, w: 15, high: 5, out: 0.55, style: 'letters', color: 0xffffff, depth: 0.3 }); // prettier-ignore
  // ---- podium: walls of dark glass under a wide pale rim, white metal roof and a sunken plant yard ----
  const P = frame(640, 54, 54, 28, -0.15);
  k.tower(P.all, 0, 13, 'rtp-podium', { seed: 0.4, skip: [0], roof: { program: 'none', parapet: 1.6, thick: 2.8, surface: 'roof-dark', beacons: false, edge: 'wall-white', cap: 'roof-pale' } }); // prettier-ignore
  k.tower(P.sub(3.2, 3.2, 28.5, 24), 11, 12.7, 'wall-white', { blank: true, up: true, relief: false, roof: false });
  k.flat(P.sub(3.2, 3.2, 28.5, 24), 12.7, 'roof-rib', { a: P.a + PI / 2 });
  for (const u of [34.6, 41.4]) k.coolingTower(...P.at(u, 10.4), 11.4, 2.9, { h: 3 });
  for (let i = 0; i < 3; i++) k.chiller(...P.at(36 + i * 5, 17), 11.4, { a: P.a + PI / 2 });
  k.plantRoom(...P.at(47.6, 14), 11.4, { L: 4, W: 14, H: 2.4, a: P.a });
  k.duct([P.at(33, 5), P.at(50, 5)], 11.4, { w: 1.4, h: 1 }).pipes([P.at(33, 21.4), P.at(46, 21.4)], 11.4, { w: 1.4 });
  // entrance: a deep white canopy, flags of light on the glass, the name in both scripts
  canopy(k, P.in(17, -7.5, 20, 7.6), 5.6, { thick: 0.7, posts: 9 });
  k.sign({ th: TH, text: EN, wall: [P.at(54, 0), P.at(0, 0)], t: 0.5, h: 7.4, w: 21, high: 3.6, style: 'letters', color: 0xfff2d8, out: 0.3, depth: 0.25, glow: 0.6 }); // prettier-ignore
  k.solid((b) => {
    // two broad steps under the canopy, clear of the pavement
    b.at(...P.at(27, -2.2), P.a, 0)
      .ink(0xcac6bc, k.H.stone)
      .box(0, 0, 0, 19, 0.24, 4.4)
      .box(0, 0.24, 0.5, 18, 0.14, 3.4);
  });
  // ---- the block behind: pale metal with rows of dots, a wide rim round white plant roofs ----
  const S = frame(633, -2, 55, 16, -0.19);
  k.tower(S.all, 0, 31, 'rtp-dots', { seed: 0.61, styles: { 0: 'rtp-panel' }, roof: { program: 'none', parapet: 1.5, thick: 2.6, surface: 'roof-dark', beacons: false, edge: 'wall-white', cap: 'roof-pale' } }); // prettier-ignore
  cabin(k, S, 8, 3.2, 36, 6.4, 29.5, 2.4);
  cabin(k, S, 45.2, 3.2, 6.6, 9.4, 29.5, 2.8);
  for (let i = 0; i < 9; i++) k.part('vrf', ...S.at(6 + i * 4, 11.6), 29.5, { a: S.a });
  k.duct([S.at(5, 10.4), S.at(44, 10.4)], 29.5, { w: 0.9 });
  k.glow(...S.at(27, 24), 16, 0xdfe9ff, 0.5);
}
// ---- the older slab: white gable walls with three columns of small windows, darker stair ends standing over the roof ----
function slab(k) {
  const F = frameOf(k, k.take(71).foot),
    h = 82,
    seed = 0.57,
    st = { 0: 'pc-tower', 2: 'pc-tower' };
  k.style({ name: 'pc-tower', from: 'office-bands', bay: 1.75, floor: 3.95, sill: 1.35, head: 0.35, wall: 0xc3c2ba, glass: 0x26323a, slab: [0.35, 0.55], trim: 0xd6d4ca, street: 'none', crown: 1.4, dirt: 0.6, lit: 0.95, warm: 0.35, relief: { sill: 0 } }); // prettier-ignore
  k.style({ name: 'pc-three', from: 'pc-gable', bay: 6.03, floor: 3.95, side: 2.1, sill: 1.15, head: 1.1, recess: 0.3, wall: 0xfaf8f2, glass: 0x141a1e, dirt: 0.22 }); // prettier-ignore
  k.tower(F.sub(5, 0, F.L - 10, 17.5), 0, h, 'pc-tower', { seed, up: true, roof: { program: 'none', parapet: 1.2, surface: 'roof-screed', beacons: false } }); // prettier-ignore
  k.tower(F.sub(F.L - 21, 17.3, 16, 6), 0, h, 'pc-tower', {
    seed,
    up: true,
    roof: { program: 'plain', parapet: 1, beacons: false },
  });
  for (const u of [0, F.L - 5]) {
    k.tower(F.sub(u, -0.3, 5, 18.1), 0, h + 4.2, 'wall-white', { seed, up: true, styles: { 1: 'pc-three', 3: 'pc-three' }, roof: { program: 'none', parapet: 0.6, surface: 'roof-dark', beacons: true } }); // prettier-ignore
    k.tower(F.sub(u + 0.4, 5, 4.2, 7), h + 3.6, h + 6.4, 'plant-concrete', { up: true, roof: { program: 'none', parapet: 0.2, beacons: false } }); // prettier-ignore
  }
  // roof: a painted ring, tanks and a long plant house
  const d = h - 1.2;
  k.flat(k.U.circle(...F.at(38, 8.6), 7, 36), d + 0.06, 'roof-white');
  k.flat(k.U.circle(...F.at(38, 8.6), 5.9, 36), d + 0.1, 'roof-screed');
  k.flat(k.U.circle(...F.at(38, 8.6), 2.4, 24), d + 0.14, 'roof-white');
  k.plantRoom(...F.at(25, 8), d, { L: 7, W: 11, H: 4.6, a: F.a, style: 'plant-concrete', tint: [1.25, 1.25, 1.22] });
  k.tank(...F.at(25, 5.6), d + 4.6, 1.5, 2.6).tank(...F.at(25, 10.6), d + 4.6, 1.5, 2.6).mast(...F.at(27, 8), d + 4.6, 17); // prettier-ignore
  for (let i = 0; i < 4; i++) k.coolingTower(...F.at(52 + (i % 2) * 5, 5 + (i >> 1) * 6), d, 2);
  for (let i = 0; i < 8; i++) k.part('vrf', ...F.at(8 + i * 1.7, 15.4), d, { a: F.a });
  k.dish(...F.at(19, 3), d, 1.6).dish(...F.at(12, 3), d, 1.1);
  k.pipes([F.at(31, 13), F.at(60, 13)], d, { w: 1.2 });
  // two-storey podium on the south with a white deck
  k.tower(F.sub(0, 17.5, F.L, F.W - 17.5), 0, 8, 'pc-foot', { seed: 0.12, roof: { program: 'plain', parapet: 0.7, surface: 'roof-white', keep: [[...F.at(54, 21), 11]] } }); // prettier-ignore
  k.solar(F.sub(4, 25, 38, 7), 7.3, { a: F.a });
  for (let i = 0; i < 6; i++) k.part('vrf', ...F.at(6 + i * 3, 20), 7.3, { a: F.a });
  canopy(k, F.in(24, F.W, 12, 5), 4.4, { thick: 0.5, posts: 6 });
}
// ---- nursing college and its hostels at the south-west corner ----
function nursing(k) {
  // college: a running track on the roof of the western wing
  const b = k.take(122);
  k.tower(b.foot, 0, 24, 'pc-bands', {
    seed: 0.3,
    roof: { program: 'none', parapet: 1.3, surface: 'roof-pale', beacons: false },
  });
  const W = frame(539.4, -171.6, 24.6, 34, -0.12),
    t = 22.75,
    track = (r, w) => {
      const c = [W.at(12.3, r + 2.6 + (9.6 - r)), W.at(12.3, 34 - 2.6 - 9.6)],
        q = [];
      for (let i = 0; i <= 24; i++) {
        const g = (i / 24) * 2 * PI + W.a,
          m = c[Math.sin(g - W.a) >= 0 ? 0 : 1];
        q.push([m[0] + Math.cos(g) * (r - w), m[1] + Math.sin(g) * (r - w)]);
      }
      return q;
    };
  k.flat(track(9.6, 0), t, 'ground-red').flat(track(9.6, 2.6), t + 0.06, 'grass');
  k.fence([W.at(1, 1), W.at(23.4, 1), W.at(23.4, 33), W.at(1, 33), W.at(1, 1)], 24, { H: 2.6 });
  const E = frame(569, -186.6, 23.4, 20, -0.12);
  k.plantRoom(...E.at(8, 9), 22.7, { L: 10, W: 7, H: 3.4, a: E.a, style: 'plant-concrete' });
  for (let i = 0; i < 8; i++) k.part('vrf', ...E.at(4 + i * 2.1, 16.6), 22.7, { a: E.a });
  k.tank(...E.at(17, 5), 22.7, 1.2, 2.4).tank(...E.at(20, 5), 22.7, 1.2, 2.4);
  k.sign({ th: 'วิทยาลัยพยาบาลตำรวจ', text: 'POLICE NURSING COLLEGE', wall: [b.foot[5], b.foot[6]], h: 17, w: 14, high: 2.4, style: 'letters', color: 0xf4f0e4, depth: 0.2 }); // prettier-ignore
  // 15 floors behind a lattice of sunshades, a white wing across its east end and a lower stair tower north of that
  const F = frameOf(k, k.take(165).foot),
    A = frame(606.4, -188.4, 42.4, 17.4, -0.133),
    e = frame(648.3, -178.8, 15.2, 32, -0.133),
    top = 47.3;
  k.style({ name: 'pc-slots', from: 'pc-three', bay: 5.8, floor: 3.25, side: 1.75, sill: 0.3, head: 0.35, recess: 0.45 });
  k.tower(A.all, 0, 48.5, 'pc-lattice', { seed: 0.7, styles: { 3: 'pc-slots' }, skip: [1], roof: { program: 'plain', parapet: 1.2, surface: 'roof-screed' } }); // prettier-ignore
  k.tower(e.all, 0, 50, 'pc-lattice', { seed: 0.7, styles: { 1: 'pc-flats', 3: 'pc-gable' }, roof: { program: 'none', parapet: 1.2, surface: 'roof-screed', beacons: true } }); // prettier-ignore
  k.take(934);
  k.tower(frame(645.6, -169.9, 13.8, 8.8, -0.133).all, 0, 33, 'pc-lattice', { seed: 0.72, styles: { 1: 'pc-slots', 3: 'pc-gable' }, roof: { program: 'none', parapet: 1, surface: 'roof-dark', beacons: false } }); // prettier-ignore
  // lift house beside the joint, drying frames over the north end of the wing
  k.tower(A.sub(33.4, 5.6, 7.4, 9), top, top + 4.4, 'wall-white', { blank: true, up: true, roof: { program: 'none', parapet: 0.7, surface: 'roof-screed', beacons: false } }); // prettier-ignore
  k.solid((b) => {
    b.ink(0xf0eee8, k.H.white);
    for (const w of [1.6, 4, 6.4]) b.at(...e.at(6.4, w), e.a, 48.8).box(0, 2.9, 0, 9.4, 0.4, 0.34);
    for (const u of [2, 6.4, 10.8]) b.at(...e.at(u, 4), e.a, 48.8).box(0, 2.5, 0, 0.34, 0.4, 5.4).box(0, 0, -2.4, 0.34, 2.9, 0.34).box(0, 0, 2.4, 0.34, 2.9, 0.34); // prettier-ignore
  });
  k.plantRoom(...e.at(8, 15), 48.8, { L: 6, W: 6, H: 3, a: e.a }).tank(...e.at(4.4, 22), 48.8, 1.4, 2.6).tank(...e.at(8, 22), 48.8, 1.4, 2.6); // prettier-ignore
  for (let i = 0; i < 6; i++) k.part('vrf', ...A.at(5 + i * 2.2, 12.6), top, { a: A.a });
  k.dish(...A.at(24, 4), top, 1.3);
  canopy(k, frame(...F.at(14, 6), 16, 5, F.a), 4, { thick: 0.4 });
  // hostels
  const n = frameOf(k, k.take(299).foot);
  k.tower(n.all, 0, 24, 'pc-flats', { seed: 0.42, styles: { 0: 'pc-lattice', 1: 'pc-gable', 3: 'pc-gable' }, roof: { program: 'condo', parapet: 1, surface: 'roof-white', keep: [[...n.at(14, 5.5), 13]] } }); // prettier-ignore
  k.tower(n.sub(1.5, 1.5, 25, 8), 23, 25.6, 'wall-cream', { blank: true, up: true, roof: false });
  pitched(k, n.in(1.5, 1.5, 25, 8), 25.6, 1.3, { hip: 0, mat: 'sheet', color: 0x4c4642, caps: null, over: 0.5 });
  const g = frameOf(k, k.take(332).foot);
  k.tower(g.all, 0, 13, 'pc-flats', { seed: 0.9, roof: { program: 'plain', parapet: 0.8, surface: 'roof-brown' } });
}
// ---- mid-height office and laboratory blocks ----
function offices(k) {
  const plain = (id, h, style, o = {}) => {
    const F = o.F || frameOf(k, k.take(id).foot);
    k.tower(F.all, 0, h, style, { seed: (id * 0.317) % 1, styles: o.styles, roof: { parapet: 1, beacons: false, ...o.roof } });
    return F;
  };
  // forensic institute: white bands, a ridge monitor along a white roof
  let F = plain(213, 15, 'pc-foot', { roof: { program: 'none', surface: 'roof-white', parapet: 0.8 } });
  k.tower(F.sub(7, 4, 5, F.W - 8), 14, 16.4, 'plant-louvre', { up: true, roof: false });
  pitched(k, F.in(6.4, 3.4, 6.2, F.W - 6.8), 16.4, 1.1, {
    ns: true,
    hip: 0,
    mat: 'sheet',
    color: 0xc9cac5,
    caps: null,
    over: 0.3,
  });
  for (let i = 0; i < 9; i++) k.part('vrf', ...F.at(15.6, 6 + i * 4.4), 14.2, { a: F.a + PI / 2 });
  for (let i = 0; i < 5; i++) k.part('mushroom', ...F.at(3, 7 + i * 8), 14.2, { s: 1.4 });
  k.sign({ th: 'สถาบันนิติเวชวิทยา', text: 'FORENSIC MEDICINE', wall: [F.at(0, 0), F.at(0, F.W)], h: 10.4, w: 11, high: 2, style: 'letters', color: 0xf4f0e4 }); // prettier-ignore
  // tall white slab beside it
  F = frame(580, -110, 16, 22, -0.1);
  k.take(389);
  plain(389, 25, 'pc-bands', { F, styles: { 0: 'pc-gable', 2: 'pc-gable' }, roof: { program: 'condo', surface: 'roof-screed' } });
  // recreation building: white bands on the west, dark roof
  F = plain(336, 16, 'pc-foot', { roof: { program: 'none', parapet: 0.6, surface: 'roof-brown' } });
  for (let i = 0; i < 6; i++) k.part('mushroom', ...F.at(4 + (i % 2) * 7, 4 + i * 4.4), 15.4, { s: 1.6 });
  k.plantRoom(...F.at(8, 25), 15.4, { L: 6, W: 5, H: 2.4, a: F.a });
  // canteen block with a south terrace and a dark green plant house at its east end
  F = plain(268, 19.5, 'pc-foot', { roof: { program: 'none', surface: 'roof-white', parapet: 0.9 } });
  k.tower(F.sub(2, 0.5, 38, 7.4), 18.6, 22.8, 'pc-bands', { up: true, roof: { program: 'plain', parapet: 0.5, surface: 'roof-white', beacons: false } }); // prettier-ignore
  k.tower(F.sub(43, 1.5, 12, 9), 18.6, 23, 'plant-louvre', { up: true, roof: { program: 'none', parapet: 0.3, surface: 'roof-green', beacons: false } }); // prettier-ignore
  for (let i = 0; i < 10; i++) k.part('vrf', ...F.at(3 + i * 3.7, 10.6), 18.6, { a: F.a });
  k.tank(...F.at(41.4, 4), 18.6, 0.9, 2).tank(...F.at(41.4, 7), 18.6, 0.9, 2);
  // officers' flats: five floors over a base, solar panels on every flat roof
  const b = k.take(163);
  k.tower(b.foot, 0, 33, 'pc-flats', {
    seed: 0.37,
    roof: { program: 'none', parapet: 1, surface: 'roof-white', beacons: false },
  });
  F = frameOf(k, b.foot);
  for (const [x, y, L, W, r] of [[735.6, -196.4, 15, 12.6, 6], [750.2, -208.4, 25, 12.4, 6], [766.8, -198, 24.4, 10.6, 5]]) solarField(k, frame(x, y, L, W, F.a), 32.1, { rows: r, cols: Math.round(L / 6), gap: 0.25 }); // prettier-ignore
  k.stairHut(...frame(752.6, -198.6, 12, 6, F.a).at(5.6, 4), 32, { a: F.a, L: 4.4, W: 5 }).tank(...F.at(26.6, 4), 32, 1.1, 2.2);
  // car deck with solar roof bays, white western front, in the middle of the hospital lane
  F = plain(310, 28, 'pc-bands', { styles: { 2: 'pc-lattice' }, roof: { program: 'none', parapet: 0.7, surface: 'roof-dark' } });
  for (const u of [1.4, 20.4]) for (const w of [1.2, 8]) solarField(k, F.in(u, w, 17.4, 5.6), 27.3, { rows: 3, cols: 2, tilt: 0.12 }); // prettier-ignore
  // slim white tower of flats, small windows in even rows
  k.take(355);
  F = frame(883.8, -102.6, 17, 25.6, -0.16);
  k.tower(F.all, 0, 40, 'pc-flats', { seed: 0.66, styles: { 3: 'ph-dots', 0: 'ph-dots' }, roof: { program: 'none', parapet: 1, surface: 'roof-screed' } }); // prettier-ignore
  for (const w of [2.4, 13.6]) solarField(k, F.in(6.5, w, 8.5, 9), 39.1, { rows: 4 });
  k.stairHut(...F.at(3.2, 13), 39, { a: F.a, L: 4, W: 6 }).tank(...F.at(3, 4), 39, 1, 2);
}
// ---- low halls, workshops and old wooden-roofed offices ----
function halls(k) {
  const F = (id, g) => frameOf(k, k.take(id).foot, g);
  // quadrangle of pale gabled ranges round a central hall
  let f = F(84);
  const range = (u, w, l, d, e, r, ns, color = 0xb7b1a3) => lodge(k, f.in(u, w, l, d), e, r, 'pc-hall', { ns, hip: 0, mat: 'sheet', color, caps: null, over: 0.7, seed: 0.2 }); // prettier-ignore
  range(0, 0, f.L, 9, 9.6, 2.2, false);
  range(0, f.W - 9, f.L, 9, 9.6, 2.2, false, 0xc4beb0);
  range(0, 9, 9, f.W - 18, 9.6, 2, true);
  range(f.L - 9, 9, 9, f.W - 18, 9.6, 2, true, 0x9e9889);
  range(19, 11.5, 22, f.W - 23, 11, 3, false, 0xe2dfd4);
  k.flat(f.sub(9, 9, f.L - 18, f.W - 18), 0.12, 'ground-concrete');
  // dark hipped roof with a white gutter
  f = F(197);
  lodge(k, f, 9.6, 2.6, 'pc-old', { color: 0x4a3f3a, mat: 'sheet', caps: 0x6a5d55, fascia: 0xeceae2, over: 1, seed: 0.5 });
  // long old offices with grey-brown gables
  f = F(230);
  lodge(k, f, 9.4, 3.6, 'pc-old', { ns: true, hip: 0.5, color: 0x6f665c, mat: 'tile', caps: 0x9a9184, over: 1.3, seed: 0.35 });
  f = frame(584, -23.6, 29, 16, -0.15);
  k.take(421);
  lodge(k, f.in(0, 0, 15, 16), 7.6, 2.2, 'pc-hall', { ns: true, hip: 0, color: 0xc8c2b4, mat: 'sheet', caps: null, seed: 0.3 });
  lodge(k, f.in(15, 0, 14, 16), 7.6, 2.2, 'pc-hall', { ns: true, hip: 0, color: 0x57504a, mat: 'sheet', caps: null, seed: 0.3 });
  // drill hall: one great cream hipped roof
  k.take(358);
  f = frame(594, -85.5, 75, 24, -0.15);
  k.tower(f.sub(1, 1, 73, 22), 0, 7, 'pc-hall', { seed: 0.8, roof: false });
  pitched(k, f, 6.9, 3.2, { hip: 0.6, mat: 'sheet', color: 0xa8a498, caps: 0xf0ece0, over: 0.6, fascia: 0xd8d4c8 });
  for (let i = 0; i < 7; i++) k.part('turbine', ...f.at(12 + i * 8.6, 12), 10, { s: 1.5 });
  // multi-purpose halls with white sheet roofs
  k.take(187);
  f = frame(597, -115.4, 33, 30, -0.15);
  k.tower(f.all, 0, 11.4, 'pc-hall', { seed: 0.15, roof: false });
  for (const u of [0, 16.5]) pitched(k, f.in(u, 0, 16.5, 30), 11.4, 1.7, { ns: true, hip: 0, mat: 'sheet', color: 0xe3e2da, caps: null, over: 0.12 }); // prettier-ignore
  for (let i = 0; i < 6; i++) k.part('turbine', ...f.at(i % 2 ? 24.7 : 8.2, 5 + (i >> 1) * 9.6), 13, { s: 1.5 });
  f = frame(637.6, -121.4, 21, 24, -0.15);
  k.tower(f.all, 0, 7.2, 'pc-hall', { seed: 0.45, roof: false });
  pitched(k, f, 7.2, 1.2, { ns: true, hip: 0, mat: 'sheet', color: 0xe8e8e2, caps: null, over: 0.5 });
  // food hall with a ribbed cream roof and white awnings on its south side
  f = F(295);
  lodge(k, f, 10.4, 1.6, 'pc-foot', { hip: 0, mat: 'sheet', color: 0xc4bdab, caps: null, over: 0.8, seed: 0.2 });
  for (let i = 0; i < 4; i++) canopy(k, f.in(3 + i * 13.6, f.W, 11, 3.6), 3.9, { thick: 0.25, posts: 5, under: i % 2 === 0 });
  f = F(218);
  k.tower(f.sub(0, -4.6, f.L, f.W + 4.6), 0, 11.6, 'pc-old', { seed: 0.4, roof: false });
  pitched(k, f.in(0, -4.6, f.L, f.W + 4.6), 11.6, 2.4, { ns: true, hip: 0, mat: 'sheet', color: 0xaba594, caps: null });
  f = F(376);
  lodge(k, f, 10, 1.9, 'pc-old', { hip: 0, mat: 'sheet', color: 0x524c47, caps: null, seed: 0.1 });
  k.tower(f.sub(2, -9, 18, 8), 0, 7, 'pc-hall', { seed: 0.6, roof: { program: 'plain', parapet: 0.3, surface: 'roof-white' } });
  f = F(399);
  lodge(k, f, 9.6, 1.5, 'pc-foot', { hip: 0, mat: 'sheet', color: 0x5a544e, caps: null, seed: 0.7 });
  // old police station front on Rama I: cream hipped roofs with a cross gable
  f = F(190);
  k.tower(f.all, 0, 11, 'pc-old', { seed: 0.25, roof: false });
  pitched(k, f, 10.9, 4, { hip: 1, color: 0xd9cdb4, caps: 0xf0e8d6, over: 1.4 });
  pitched(k, f.in(22, -2.4, 15, f.W + 4.8), 11.1, 4.4, { ns: true, hip: 0, color: 0xd9cdb4, caps: 0xf0e8d6, over: 0.8 });
  k.tower(f.sub(22.6, -2, 13.8, 2.4), 0, 11.1, 'pc-old', { seed: 0.25, skip: [0], roof: false });
  // terracotta wing
  f = F(278);
  lodge(k, f, 9.8, 4, 'pc-old', { ns: true, hip: 0.6, color: 0x94705f, caps: 0xcdb0a2, over: 1.2, seed: 0.66 });
  for (const w of [10, 30]) pitched(k, f.in(-2.4, w - 4, f.L / 2 + 2.4, 8), 9.9, 2.8, { hip: 0, color: 0x94705f, caps: 0xcdb0a2, over: 0.4 }); // prettier-ignore
  // white T-shaped hall behind the headquarters
  for (const id of [350, 618, 691]) k.take(id);
  f = frame(591.6, 41, 42, 42, -0.17);
  k.tower(f.sub(0, 1, 30, 14), 0, 9, 'pc-hall', { seed: 0.9, roof: { program: 'plain', parapet: 0.4, surface: 'roof-white' } });
  k.tower(f.sub(25, 1.2, 14.6, 37), 0, 10, 'pc-foot', { seed: 0.92, roof: { program: 'none', parapet: 0.5, surface: 'roof-white' } }); // prettier-ignore
  for (let i = 0; i < 5; i++) k.part('mushroom', ...f.at(32, 6 + i * 7), 9.5, { s: 1.5 });
  // ribbed drill shed west of the tower
  f = frame(592, -1.6, 33, 15, -0.15);
  k.tower(f.sub(0.5, 0.5, 32, 14), 0, 6.4, 'pc-hall', { seed: 0.31, roof: false });
  for (let i = 0; i < 4; i++) pitched(k, f.in(i * 8.25, 0, 8.25, 15), 6.4, 1.2, { ns: true, hip: 0, mat: 'sheet', color: i % 2 ? 0x857d72 : 0x6d665e, caps: null, over: 0.05 }); // prettier-ignore
  // quadrangle of grey gabled wings
  f = F(83);
  k.tower(f.sub(0, 0, f.L, 12), 0, 13, 'pc-old', { seed: 0.44, roof: { program: 'plain', parapet: 0.8, surface: 'roof-pale' } });
  k.tower(f.sub(0, 12, 14, f.W - 12), 0, 13, 'pc-old', { seed: 0.44, roof: false });
  pitched(k, f.in(0, 11, 14, f.W - 11), 13, 2.6, { ns: true, hip: 0, mat: 'sheet', color: 0x6a645e, caps: null });
  k.tower(f.sub(14, f.W - 13, f.L - 14, 13), 0, 13, 'pc-old', { seed: 0.48, roof: false });
  pitched(k, f.in(14, f.W - 13, f.L - 14, 13), 13, 2.6, { hip: 0, mat: 'sheet', color: 0xc9c3b5, caps: null });
  k.tower(f.sub(f.L - 15, 12, 15, f.W - 25), 0, 15, 'pc-old', { seed: 0.48, roof: { program: 'small', parapet: 0.9, surface: 'roof-screed' } }); // prettier-ignore
  k.tower(f.sub(17, 13, f.L - 35, 10), 0, 10, 'pc-hall', {
    seed: 0.4,
    roof: { program: 'plain', parapet: 0.6, surface: 'roof-white' },
  });
  // twin hipped halls in red clay tiles
  f = F(192);
  k.tower(f.sub(1, 1, f.L - 2, f.W - 2), 0, 5.6, 'pc-old', { seed: 0.7, roof: false });
  pitched(k, f.in(0, 0, 32, f.W), 5.5, 4, { color: 0x80503f, caps: 0xb58c78, over: 0.4 });
  pitched(k, f.in(31, 1, f.L - 31, f.W - 2), 5.5, 3.7, { color: 0x855543, caps: 0xb58c78, over: 0.4 });
  // red-roofed offices
  f = F(217);
  lodge(k, f, 11, 3.2, 'pc-old', { hip: 0.7, color: 0x875043, caps: 0xb58c78, seed: 0.77, over: 1.1 });
  f = F(234);
  lodge(k, f, 9.4, 2.9, 'pc-old', { hip: 0.7, color: 0x765045, caps: 0xb77a66, seed: 0.17, over: 1 });
  f = F(307);
  lodge(k, f, 11, 3, 'pc-old', { ns: true, hip: 0.7, color: 0x7d5a50, caps: 0xb77a66, seed: 0.27, over: 1 });
  // staff garage north of the quadrangle: white sheds, dark plant beds between them
  f = F(193);
  k.tower(f.sub(0, 0, 22, f.W), 0, 9, 'pc-hall', { seed: 0.5, roof: { program: 'plain', parapet: 0.5, surface: 'roof-white' } });
  lodge(k, f.in(23, 1, 18, f.W - 3), 6, 1.6, 'pc-hall', { hip: 0, mat: 'sheet', color: 0x4d4946, caps: null, seed: 0.5 });
  lodge(k, f.in(43, 0, f.L - 43, f.W), 7, 2, 'pc-hall', { hip: 0, mat: 'sheet', color: 0xb8b2a4, caps: null, seed: 0.5 });
}
// ---- the open north-east quarter of the compound: forecourt, lawns, the big car park, the fence and guard posts on Rama I ----
function yard(k) {
  const lawn = [
    [[727.6, 23.4], [735.4, 22.4], [738.4, 24], [741.6, 38], [730.6, 40]],
    [[745.8, 15], [774.6, 9.6], [775.6, 14.8], [793.4, 12.6], [792.6, 6.4], [807.6, 3.6], [809, 8.6], [820, 6.6], [827, 2], [833.4, 18.6], [830, 21.6], [749, 36]],
    [[743.8, 7.4], [740, -16.4], [762, -20], [766, 4.2]],
  ]; // prettier-ignore
  for (const P of lawn) {
    k.flat(P, 0.24, 'grass', {});
    k.wall(k.U.ccw(P), 0, 0.26, 'coping', { closed: true, blank: true, relief: false });
  }
  const r = k.U.rnd(19);
  for (const P of lawn)
    for (let i = 0; i < 46; i++) {
      // clipped hedge along the kerbs
      const q = k.U.inset(P, 0.7),
        j = r.int(0, q.length - 1),
        m = along(q[j], q[(j + 1) % q.length], r());
      k.shrub(m[0], m[1], 0.2, r.in(0.6, 0.9), r.pick([0x4f6a34, 0x5c7a3a, 0x6a8644]));
    }
  // forecourt island with rounded corners, four beds and a row of flags
  const F = frame(719.4, 13.4, 14, 21, -0.17),
    round_ = (f, R) => {
      const o = [];
      for (const [u, w, g] of [[R, f.W - R, PI], [f.L - R, f.W - R, 1.5 * PI], [f.L - R, R, 0], [R, R, 0.5 * PI]]) for (let i = 0; i <= 5; i++) { const t = g + (i / 5) * (PI / 2) + f.a, c = f.at(u, w); o.push([c[0] + Math.cos(t) * R, c[1] + Math.sin(t) * R]); } // prettier-ignore
      return o;
    },
    isle = round_(F, 4);
  k.tower(isle, 0, 0.34, 'coping', { blank: true, relief: false, roof: false });
  k.flat(isle, 0.34, 'ground-marble', { tint: [1.35, 1.33, 1.28] });
  for (const [u, w] of [
    [1.6, 2.4],
    [8, 2.4],
    [1.6, 13],
    [8, 13],
  ]) {
    const b = round_(F.in(u, w, 4.4, 5.4), 1.6);
    k.flat(b, 0.42, 'grass');
    for (let i = 0; i < 9; i++) k.shrub(...F.at(u + r.in(0.8, 3.6), w + r.in(0.8, 4.6)), 0.4, r.in(0.6, 1.1), r.pick([0x5c7a3a, 0x8a4a56, 0x9a8a44])); // prettier-ignore
  }
  k.solid((b) => {
    b.at(...F.at(7, 10.4), F.a, 0.34)
      .ink(0xd8d4c8, k.H.stone)
      .box(0, 0, 0, 5.4, 0.3, 4.4)
      .box(0, 0.3, 0, 4.2, 0.3, 3.2);
    // the national flag on the tallest of three poles
    for (const [x, h] of [[-1.4, 11], [0, 13], [1.4, 11]]) b.ink(0xd4d8d8, k.H.steel).rod([x, 0.6, 0], [x, h, 0], 0.07, 0.04, 6).ink(0xd8b050, k.H.gold).box(x, h, 0, 0.18, 0.18, 0.18); // prettier-ignore
    [0xa8202c, 0xf0eee8, 0x2a3060, 0x2a3060, 0xf0eee8, 0xa8202c].forEach((c, i) =>
      b.ink(c, k.H.plain).box(1.35, 10.9 + i * 0.32, 0, 2.7, 0.32, 0.03),
    );
  });
  k.glow(...F.mid, 9, 0xfff0d8, 0.9, 0.5);
  // fence along the pavement of Rama I, with a stone name wall and two guard posts
  const at = (x) => [x, 35.2 - 0.182 * (x - 750)];
  for (const [p, q] of [
    [697, 723],
    [731, 744.6],
    [752, 837],
    [846, 913],
  ]) {
    const n = Math.round((q - p) / 6);
    for (let i = 0; i < n; i++) {
      const A = at(p + ((q - p) * i) / n),
        B = at(p + ((q - p) * (i + 1)) / n);
      k.solid((b) => {
        const l = Math.hypot(B[0] - A[0], B[1] - A[1]);
        b.at((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, -0.18, 0)
          .ink(0xe6e2d6, k.H.stone)
          .box(0, 0, 0, l, 0.6, 0.35)
          .box(-l / 2, 0, 0, 0.5, 2.3, 0.5);
        b.ink(0x2f3436, k.H.bars).box(0.2, 0.6, 0, l - 0.5, 1.4, 0.06);
      });
    }
  }
  const A = at(735.4),
    B = at(744);
  k.solid((b) => b.at((A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + 0.6, -0.18, 0).ink(0x6a2f2a, k.H.stone).box(0, 0, 0, 9, 2.6, 0.7)); // prettier-ignore
  k.sign({ th: TH, text: EN, wall: [at(744), at(735.4)], t: 0.5, h: 0.6, w: 7.8, high: 1.7, out: 0.95, style: 'letters', color: 0xf4d890, depth: 0.08 }); // prettier-ignore
  for (const x of [725.4, 750.4, 844.6]) booth(k, ...at(x), -0.18);
  // white canopy over the inner gate, and a small pavilion among the trees
  k.take(1138);
  canopy(k, frame(738.6, 28.2, 6, 5, -0.17), 4.6, { thick: 0.35, posts: 6 });
  booth(k, 746.6, 24.6, -0.17);
  const s = frameOf(k, k.take(1230).foot);
  k.solid((b) => {
    b.at(...s.mid, s.a, 0)
      .ink(0xcfcabd, k.H.stone)
      .box(0, 0, 0, s.L + 1, 0.45, s.W + 1)
      .ink(0x6a4a34, k.H.deck);
    for (const x of [-1, 1]) for (const z of [-1, 0, 1]) b.box(x * (s.L / 2 - 0.3), 0.45, z * (s.W / 2 - 0.3), 0.18, 2.6, 0.18);
  });
  pitched(k, s, 3, 1.7, { ns: s.W > s.L, hip: 0.8, color: 0x80503f, caps: 0xb58c78, over: 0.8 });
}
// guard booth: white kiosk with a band of tinted glass under a thin overhanging roof, a striped barrier beside it
function booth(k, x, y, a) {
  k.solid((b) => {
    const H = k.H;
    b.at(x, y + 1.4, a, 0)
      .ink(0xb9b5aa, H.stone)
      .box(0, 0, 0, 2.5, 0.2, 2.1);
    b.ink(0xe9e7df, H.white).box(0, 0.2, 0, 2, 0.95, 1.6).box(0, 2.15, 0, 2, 0.3, 1.6).box(0, 2.45, 0, 2.7, 0.12, 2.3);
    for (const p of [-0.95, 0.95]) for (const q of [-0.75, 0.75]) b.box(p, 1.15, q, 0.1, 1, 0.1);
    b.ink(0x1f3038, H.mirror).box(0, 1.15, 0, 1.92, 1, 1.52).ink(0x33507a, H.steel).box(0, 0.95, 0, 2.03, 0.16, 1.63);
    b.ink(0xffe2b0, H.led).box(0, 2.1, 0.82, 1.5, 0.05, 0.04);
    b.ink(0xd8d6cc, H.steel).box(-2, 0.1, 0.4, 0.26, 0.95, 0.26);
    for (let i = 0; i < 8; i++) b.ink(i % 2 ? 0xb3262a : 0xf0eee8, H.steel).box(-2.35 - i * 0.5, 0.92, 0.4, 0.5, 0.09, 0.05);
  });
  k.glow(x, y + 0.2, 2.6, 0xffe2b0, 0.7, 0.2);
}
