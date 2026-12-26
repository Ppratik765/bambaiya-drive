// The stone front of the big mall towards Rama I: a row of flagship shops at its foot, four tall windows, the screen, the name on
// the cornice, and the glass half further east.
import { band, dist, each, face, shift, slab } from './common.js';
import { SHOPS } from '../sign.js';
import { poster } from './posters.js';
const { PI } = Math;
const WHITE = 0xe6e3da;
const SLOTS = [5, 13, 21, 29], // where the tall windows start, metres from the corner beside the drum
  SLOT = 4.4;

export function* southFront(k, { SW, SM, SE, R, TOP }) {
  const J = [387.5, 174.6], // the glass wall between drum and stone starts here
    S = face(SW, SM),
    { H } = k;
  k.wall([J, SW], 0, TOP, 'pg-front', { seed: 0.33 });
  k.wall([SW, SM], 0, TOP, 'pg-stone', { blank: true, seed: 0.33 });
  k.solid((b) => {
    b.ink(0xe9e2d2, H.stone);
    for (const u of SLOTS) {
      slab(b, S, u - 0.5, u, 15, 48.5, 0.55);
      slab(b, S, u + SLOT, u + SLOT + 0.5, 15, 48.5, 0.55);
      slab(b, S, u - 0.5, u + SLOT + 0.5, 48.5, 49.2, 0.7);
      slab(b, S, u - 0.7, u + SLOT + 0.7, 14.3, 15, 0.8);
    }
    b.ink(0xe6dfce, H.stone);
    const top = [J, SW, SM];
    band(b, top, 50.4, 51, 0.5);
    band(b, top, 53.6, 54.3, 0.75);
    band(b, top, 54.3, 55.3, 1.25);
    b.ink(0xffd7a0, H.neon);
    band(b, top, 50.22, 50.34, 0.42);
    band(b, [SW, SM], 53.44, 53.54, 0.66);
    // frame round the big screen
    b.ink(0x24282b, H.steel);
    slab(b, S, 43.6, 71.4, 22.3, 22.9, 1.5);
    slab(b, S, 43.6, 71.4, 36.9, 37.5, 1.5);
  });
  k.style({ name: 'pg-slot', from: 'pg-drum', bay: 1.45, floor: 5.2, corner: 0, street: 'none', room: 'shop', night: 'shop', depth: 8, roomBays: 3, lit: 1.3, shine: 0.22, led: null }); // prettier-ignore
  SLOTS.forEach((u, i) => {
    k.wall([S.at(u, 0.08), S.at(u + SLOT, 0.08)], 15, 48.5, 'pg-slot', { up: true, seed: 0.41 });
    // cloth on a frame in every other window, lit from behind after dark
    if (i % 2) k.sign({ ...poster(i > 1 ? 'dress' : 'scent'), wall: [SW, SM], t: (u + SLOT / 2) / S.L, h: 17.4, w: 4, high: 29, out: 0.5, depth: 0.12, bright: 0.8, px: 24 }); // prettier-ignore
  });
  yield;
  k.screen({ wall: [SW, SM], t: 57.5 / S.L, h: 23.1, w: 26.6, high: 13.6, power: 1.15, out: 1 });
  k.wash(SW, SM, 13, 37, { step: 8, out: 0.35, power: 3.4 });
  k.wash(SW, SM, 22, 28.2, { step: 8, out: 0.35, power: 1.6, down: true });
  k.wash(J, SW, 9.5, 40, { step: 6, out: 0.9, power: 0.8 });
  k.wash(SM, R, 61.2, 7, { step: 5, out: -0.6, power: 1 });
  // the name stands on the cornice above the screen; a second, smaller one beside it
  k.letters({ text: 'SIAM PARAGON', at: [...S.at(58.5, -0.9), 55.1], a: S.a, w: 31, high: 4.1, color: 0xffffff, bright: 1.7, depth: 0.5, frame: 0x8d8f8e }); // prettier-ignore
  k.sign({ text: 'SIAM PARAGON', wall: [SW, SM], t: 57.5 / S.L, h: 39, w: 15, high: 1.9, style: 'letters', color: 0x7a6338, bright: 0.8, out: 0.2 }); // prettier-ignore
  yield;
  flagships(k, S);
  yield;
  eastHalf(k, SM, R, SE);
}

// five shops with fronts of their own, twelve metres high, standing out from the stone
function flagships(k, S) {
  const { H } = k,
    base = { from: 'mall-glass', bay: 3, floor: 7, ground: 5.6, streetBay: 3, crown: 0, corner: 0, street: 'lobby', relief: { canopy: 0 }, night: 'shop', room: 'shop', lit: 1.35, warm: 0.62, fins: [0, 0, 0] }, // prettier-ignore
    SKIN = [
      { wall: 0x3a2c20, glass: 0x4a3c2c, trim: 0xb08a52 }, // bronze rods
      { wall: 0xe9e6df, glass: 0x5b6a6e, trim: 0xf4f2ec }, // white pleats
      { wall: 0x14171a, glass: 0x1c2226, trim: 0xc9a45a }, // black with a golden net
      { wall: 0xc9b7a4, glass: 0x6a5a50, trim: 0xe8dccc }, // rose stone, round windows
      { wall: 0x1f3d34, glass: 0x24443c, trim: 0x9fb8a4 }, // green tiles
    ],
    NAMES = ['LINNARA', 'OSTREVA', 'KHWAN & MOR', 'VAELLE', 'SILA NUEA'],
    U = [[2.4, 15.6], [16.4, 29.4], [30.2, 43.2], [44, 59.6], [60.4, 76.4]], // prettier-ignore
    HI = [12.4, 11.4, 13.2, 11.8, 12.6];
  U.forEach(([u0, u1], i) => {
    const h = HI[i],
      out = 1.5,
      F = { ...S, at: (u, o = 0) => S.at(u0 + u, o + out) },
      L = u1 - u0,
      s = SKIN[i];
    k.style({ ...base, ...s, name: 'pg-shop' + i });
    k.tower([S.at(u0, out), S.at(u1, out), S.at(u1, -0.1), S.at(u0, -0.1)], 0, h, 'pg-shop' + i, { street: true, skip: [2], seed: 0.2 + i * 0.13, roof: { program: 'none', parapet: 0.2, surface: 'roof-dark', beacons: false } }); // prettier-ignore
    k.solid((b) => {
      const rows = (n, f) => {
        for (let j = 0; j < n; j++) f((L * (j + 0.5)) / n, j);
      };
      // portal and fascia
      b.ink(s.trim, i === 2 || i === 0 ? H.gold : H.metal);
      slab(b, F, 0, L, 5.5, 5.8, 0.28);
      slab(b, F, 0, L, h - 0.35, h + 0.1, 0.3);
      for (const u of [0.15, L - 0.15]) slab(b, F, u - 0.15, u + 0.15, 0, h, 0.32);
      if (i === 0) rows(44, (u, j) => slab(b, F, u - 0.06, u + 0.06, 5.8, h - 0.4, 0.22 + 0.16 * Math.sin(j * 0.55), -0.02)); // prettier-ignore
      if (i === 1)
        rows(22, (u) => {
          // pleats: two leaning faces each
          const w = L / 44,
            v = (q, o, y) => {
              const p = F.at(q, o);
              return b.P(p[0], y, -p[1]);
            };
          b.at(0, 0, 0, 0).ink(0xf0eee8, H.white);
          b.quad(v(u - w, 0.05, 6), v(u, 0.5, 6), v(u, 0.5, h - 0.4), v(u - w, 0.05, h - 0.4));
          b.quad(v(u, 0.5, 6), v(u + w, 0.05, 6), v(u + w, 0.05, h - 0.4), v(u, 0.5, h - 0.4));
        });
      if (i === 2) {
        const n = 8,
          w = L / n,
          v = (u, y) => {
            const p = F.at(u, 0.16);
            return [p[0], y, -p[1]];
          };
        b.at(0, 0, 0, 0).ink(0xd0a850, H.gold);
        for (let j = 0; j < n; j++)
          for (let q = 0; q < 4; q++) {
            const y = 5.9 + q * 1.72;
            b.rod(v(j * w, y), v((j + 1) * w, y + 1.72), 0.05, 0.05, 4).rod(v((j + 1) * w, y), v(j * w, y + 1.72), 0.05, 0.05, 4); // prettier-ignore
          }
      }
      if (i === 3)
        for (let q = 0; q < 2; q++)
          rows(6, (u) => {
            const p = F.at(u, 0.02);
            b.push?.();
            b.at(p[0], p[1], S.a, 7.3 + q * 2.6);
            b.ink(0xffe2bc, H.lamp);
            disc(b, 0.86, 0.06);
            b.ink(0xe8dccc, H.metal);
            ringOf(b, 0.86, 1.05, 0.2);
            b.pop?.();
          });
      if (i === 4) for (let q = 0; q < 9; q++) { b.ink(q % 2 ? 0x2c5a4c : 0x234a3f, H.tile); slab(b, F, 0.3, L - 0.3, 5.9 + q * 0.7, 6.54 + q * 0.7, 0.1 + (q % 2) * 0.1, 0); } // prettier-ignore
      // thin line of light at the head and over the windows
      b.ink([0xffc98a, 0xe8f0ff, 0xffc070, 0xffe0c0, 0xd8ffe8][i], H.neon);
      slab(b, F, 0.2, L - 0.2, h - 0.46, h - 0.38, 0.26, -0.18);
      slab(b, F, 0.2, L - 0.2, 5.4, 5.48, 0.24, -0.16);
    });
    k.sign({ text: NAMES[i], at: [...F.at(L / 2, 0.55), i === 1 || i === 3 ? 5.95 : 8.6], a: S.a, w: Math.min(L * 0.7, 9), high: i === 1 || i === 3 ? 1.1 : 1.6, style: 'letters', color: i === 1 || i === 3 ? 0x2a2622 : 0xfff4dc, bright: 1.6 }); // prettier-ignore
    k.wash(F.at(0.4, 0.3), F.at(L - 0.4, 0.3), 5.9, h - 6.4, { step: 2.4, out: 0.2, power: 1.2, color: [0xffb870, 0xf0f4ff, 0xffc070, 0xffd8b8, 0xc8ffe0][i] }); // prettier-ignore
    for (let q = 0; q < 2; q++) k.glow(...F.at(L * (0.27 + 0.46 * q), 2.2), 5.6, [0xffe0b0, 0xf2f2ff][i % 2], 1.7, 0.2);
  });
  // small signs of what else is inside, on the stone above the shops
  k.sign({ text: 'FOOD HALL', th: 'ฟู้ดฮอลล์', wall: [S.at(0), S.at(S.L)], t: 0.6, h: 14, w: 6.4, high: 1.6, style: 'letters', color: 0xffe9c0, out: 0.2 }); // prettier-ignore
  k.sign({ text: 'CINEMAS', th: 'โรงภาพยนตร์', wall: [S.at(0), S.at(S.L)], t: 0.72, h: 14, w: 7, high: 1.6, style: 'letters', color: 0xff6a50, out: 0.2 }); // prettier-ignore
  k.sign({ text: 'AQUARIUM', th: 'พิพิธภัณฑ์สัตว์น้ำ', wall: [S.at(0), S.at(S.L)], t: 0.85, h: 14, w: 7.4, high: 1.6, style: 'letters', color: 0x7fe0ff, out: 0.2 }); // prettier-ignore
}
// round window and its rim, standing upright on the wall (the wall runs along x, the front looks to +z)
const ROUND = Array.from({ length: 21 }, (_, i) => [Math.cos((i / 20) * 2 * PI), Math.sin((i / 20) * 2 * PI)]);
function disc(b, r, z) {
  for (let i = 1; i < 21; i++) b.tri(b.P(0, 0, z), b.P(ROUND[i - 1][0] * r, ROUND[i - 1][1] * r, z), b.P(ROUND[i][0] * r, ROUND[i][1] * r, z)); // prettier-ignore
}
function ringOf(b, r0, r1, z) {
  for (let i = 1; i < 21; i++) {
    const [c, s] = ROUND[i - 1],
      [e, f] = ROUND[i];
    b.quad(b.P(c * r0, s * r0, z), b.P(c * r1, s * r1, z), b.P(e * r1, f * r1, z), b.P(e * r0, f * r0, z));
    b.quad(b.P(c * r1, s * r1, z), b.P(c * r1, s * r1, 0), b.P(e * r1, f * r1, 0), b.P(e * r1, f * r1, z));
    b.quad(b.P(e * r0, f * r0, z), b.P(e * r0, f * r0, 0), b.P(c * r0, s * r0, 0), b.P(c * r0, s * r0, z));
  }
}

// the glass half further east, over a two-storey annexe that takes the footbridge from the station
function eastHalf(k, SM, R, SE) {
  k.wall([SM, R, SE], 0, 61, 'pg-front', { seed: 0.35 });
  // it rises above the roofs behind it, so its back shows from the air
  const I = shift([SM, R, SE], -0.8);
  k.wall([SE, ...[...I].reverse(), SM], 54, 60.6, 'pg-stone', { blank: true, up: true, seed: 0.4 });
  k.solid((b) => {
    b.ink(WHITE, k.H.white);
    band(b, [SM, R, SE], 59.6, 61.2, 0.9, 0.95);
    slab(b, face(SM, R), -0.9, 0.9, 0, 61.2, 1.1);
    slab(b, face(R, SE), 8.2, 9.8, 0, 61.2, 1.1);
    // dark pylon with vertical lamps
    const f = face(SM, R);
    b.ink(0x2b3034, k.H.steel);
    slab(b, f, 33, 39.4, 9, 58, 2.2);
    b.ink(0xcfe0ff, k.H.neon);
    for (const u of [33.6, 38.8]) slab(b, f, u - 0.08, u + 0.08, 10, 57.6, 2.26, -2.2);
  });
  k.screen({ wall: [SM, R], t: 36.2 / dist(SM, R), h: 14, w: 5, high: 40, power: 0.75, out: 2.35, frame: false });
  const Q = [[471.9, 140.26], [468.77, 130.06], [467.68, 126.5], [478.87, 124.88], [507.74, 120.7], [509.06, 124.57], R]; // prettier-ignore
  k.style({ name: 'pg-annexe', from: 'pg-front', floor: 4.2, ground: 4.6, crown: 0.7, slab: [0.5, 0.5], streetBay: 5 });
  k.tower(Q, 0, 9.4, 'pg-annexe', { seed: 0.36, skip: [6], roof: { program: 'plain', surface: 'roof-white', beacons: false, parapet: 0.7 } }); // prettier-ignore
  for (let i = 0; i < 8; i++) k.part('vrf', 474 + i * 1.5, 134.8 - i * 0.3, 8.7, { a: -0.2, s: 1.1 });
  k.tower(k.U.rect(499, 128.6, 9, 5, -0.16), 8.7, 12.4, 'plant-louvre', { roof: { program: 'none', beacons: false } });
  k.sign({ text: 'SIAM PARAGON', wall: [Q[2], Q[4]], t: 0.5, h: 7.7, w: 15, high: 1.3, style: 'letters', color: 0xffffff, out: 0.7 }); // prettier-ignore
  each([Q[2], Q[4]], 6.5, (x, y, a, i) => {
    k.sign({ shop: SHOPS[[3, 14, 29, 19, 26, 32][i % 6]], at: [x + Math.sin(a) * 0.4, y - Math.cos(a) * 0.4, 4.9], a, w: 4.6, high: 0.95, depth: 0.12 }); // prettier-ignore
    k.glow(x + Math.sin(a) * 2, y - Math.cos(a) * 2, 4.8, 0xffe4bc, 1.4, 0.2);
  });
}
