// Facade styles: what an author writes, how it is packed into the table the shader reads, and the bay grid that shader and relief share.
import * as THREE from 'three';
import { v } from './util.js';
export const lin = (c) =>
  typeof c === 'number' ? [((c >> 16) / 255) ** 2.2, (((c >> 8) & 255) / 255) ** 2.2, ((c & 255) / 255) ** 2.2] : c;
const pick = (list, name, what) => {
  const i = list.indexOf(name);
  if (i < 0) throw new Error(`${what}: "${name}" is not one of ${list.join(', ')}`);
  return i;
};
export const MATS = [
  'plaster',
  'concrete',
  'tile',
  'metal',
  'stone',
  'brick',
  'wood',
  'glass',
  'bare',
  'gravel',
  'membrane',
  'deck',
  'grass',
  'sheet',
  'water',
  'screed',
  'shingle',
];
const SPANDREL = ['wall', 'glass', 'trim', 'louvre'],
  RAIL = ['none', 'glass', 'bars', 'solid', 'block'],
  NIGHT = ['dark', 'office', 'hotel', 'flat', 'shop', 'all'],
  ROOM = ['none', 'office', 'hotel', 'flat', 'shop', 'park', 'lobby'],
  STREET = ['none', 'shop', 'mixed', 'shutter', 'lobby', 'arcade', 'park', 'blank'],
  TOP = ['plain', 'louvre', 'glass', 'panel'],
  LED = ['none', 'slabs', 'fins', 'corners', 'pixels', 'threads'],
  PATTERN = ['grid', 'alternate', 'random', 'stagger', 'strips', 'widths'];
export const DEFAULT = {
  bay: 3.4, floor: 3.3, corner: 0.35, ground: 0, crown: 0.9, // metres
  side: 0.5, sill: 0.9, head: 0.4, recess: 0.18, inset: [0, 0, 0], round: 0, // the opening in its bay; inset: solid wall left round the glass at the back of a deep opening [side, sill, head]
  frame: 0.06, panes: [2, 1], mullion: 0.045,
  wall: 0xcfc8ba, trim: 0x8a8d8f, mat: 'plaster', joint: [0, 0], shift: 0, gap: 0.015,
  spandrel: 'wall', slab: [0, 0], fins: [0, 0, 0], louvres: [0, 0, 0],
  balcony: 0, rail: 'none', railH: 1.05,
  glass: 0x3a4a50, shine: 0.08, mirror: 0, // mirror: how much of the room the glass hides by day
  dirt: 0.35, vary: 0.3, rough: 0.85, gloss: 0.04,
  night: 'flat', lit: 1, warm: 0.7, room: 'flat', depth: 5, curtain: 0.5, roomBays: 1,
  street: 'none', streetBay: 4, top: 'plain',
  glow: null, led: null, pattern: 'grid', p: 0.3,
}; // prettier-ignore
const W = 18,
  MAX = 2048; // the whole tour, with every site built, needs some 1200
export class Styles {
  constructor() {
    this.list = [];
    this.byName = new Map();
    this.data = new Float32Array(W * MAX * 4);
    this.tex = new THREE.DataTexture(this.data, W, MAX, THREE.RGBAFormat, THREE.FloatType);
    this.tex.minFilter = this.tex.magFilter = THREE.NearestFilter;
    this.tex.generateMipmaps = false;
    this.u = v(this.tex);
  }
  // returns a style object that every wall call accepts; { from: other } starts from another style
  add(o) {
    if (o.id !== undefined) return o;
    if (o.name && this.byName.has(o.name)) return this.byName.get(o.name);
    const base = o.from ? (typeof o.from === 'string' ? this.get(o.from) : o.from) : DEFAULT,
      s = { ...DEFAULT, ...base, ...o, id: this.list.length };
    delete s.from;
    if (!o.name) s.name = 'style' + s.id;
    if (s.id >= MAX) throw new Error('too many styles');
    for (const k in o)
      if (!(k in DEFAULT) && !['name', 'from', 'relief', 'id'].includes(k))
        throw new Error(`style ${s.name}: unknown parameter "${k}"`);
    s.relief = { ...(base.relief || {}), ...(o.relief || {}) };
    this.list.push(s);
    this.byName.set(s.name, s);
    this.write(s);
    return s;
  }
  get(name) {
    const s = this.byName.get(name);
    if (!s) throw new Error(`no style called "${name}"`);
    return s;
  }
  write(s) {
    const w = lin(s.wall),
      t = lin(s.trim),
      g = lin(s.glass),
      gl = s.glow || [0, 0],
      led = s.led || [0, 'none', 1],
      out = Math.max(s.slab[1], s.balcony),
      rows = [
        [s.side, s.sill, s.head, s.recess],
        [...w, pick(MATS, s.mat, 'mat')],
        [...t, s.frame],
        [...g, s.shine],
        [s.panes[0], s.panes[1], s.mullion, s.round],
        [s.slab[0], out, s.balcony, pick(SPANDREL, s.spandrel, 'spandrel')],
        [s.fins[0], s.fins[1], s.fins[2], s.mirror],
        [s.louvres[0], s.louvres[1], s.louvres[2], 0],
        [pick(RAIL, s.rail, 'rail'), s.railH, 0, 0],
        [s.joint[0], s.joint[1], s.shift, s.gap],
        [s.dirt, s.vary, s.rough, s.gloss],
        [pick(NIGHT, s.night, 'night'), s.lit, s.warm, pick(ROOM, s.room, 'room')],
        [pick(STREET, s.street, 'street'), s.streetBay, pick(TOP, s.top, 'top'), s.crown],
        [s.depth, s.curtain, s.roomBays, pick(PATTERN, s.pattern, 'pattern')],
        [...lin(gl[0]), gl[1]],
        [...lin(led[0]), pick(LED, led[1], 'led')],
        [...s.inset, s.p],
        [led[2] || 1, led[3] ?? 1, s.bay, s.floor],
      ];
    rows.forEach((r, i) => this.data.set(r, (s.id * W + i) * 4));
    this.tex.needsUpdate = true;
  }
}
// how a style divides a wall L metres long and H high: whole bays and whole floors, so nothing is ever cut at a corner
export function gridOf(s, L, H, up = false) {
  let cor = s.corner,
    gnd = up ? 0 : s.street === 'none' ? 0 : s.ground,
    crown = s.crown;
  if (gnd > H * 0.7) gnd = H;
  if (H - gnd < crown + s.floor * 0.6) crown = Math.min(crown, Math.max(0, H - gnd) * 0.3);
  if (L < s.bay * 0.55 + 2 * cor) cor = Math.min(cor, L * 0.12);
  const nx = Math.max(1, Math.round((L - 2 * cor) / s.bay)),
    ny = Math.max(H - gnd - crown > 1.9 ? 1 : 0, Math.round((H - gnd - crown) / s.floor));
  return {
    cor,
    gnd,
    crown,
    nx,
    ny,
    bw: (L - 2 * cor) / nx,
    fh: ny ? (H - gnd - crown) / ny : 99,
    blank: (L - 2 * cor) / nx < Math.max(2 * s.side + 0.35, s.bay * 0.45), // too short for an opening
  };
}
