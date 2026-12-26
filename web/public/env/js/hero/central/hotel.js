const { cos, sin, PI } = Math;
// ---- the hotel: two curved shells round a dark glass core, white ribs on every floor ----
export function hotelStyles(k) {
  k.style({ name: 'cg-lobby', from: 'mall-glass', bay: 1.9, floor: 5.7, corner: 0, crown: 0, sill: 0.05, head: 0.25, glass: 0x4a5a5c, wall: 0x50585a, trim: 0xe9ebe8, slab: [0.4, 0.5], fins: [1, 0.12, 0.35], street: 'none', ground: 0, night: 'all', room: 'lobby', roomBays: 8, depth: 11, lit: 1.7, warm: 0.92, shine: 0.14, led: null }); // prettier-ignore
  k.style({ name: 'cg-deck', from: 'roof-deck', wall: 0x5d4a3a });
  k.style({
    name: 'cg-ribs',
    bay: 3.05,
    floor: 3.55,
    corner: 0,
    crown: 0,
    side: 0.06,
    sill: 0.62,
    head: 0.08,
    recess: 0.08,
    panes: [2, 1],
    mullion: 0.05,
    mat: 'glass',
    wall: 0x5a6b75,
    spandrel: 'glass',
    trim: 0xe9ebe8,
    glass: 0x1a2a34,
    shine: 0.34,
    slab: [0.5, 1.2],
    fins: [2, 0.12, 0.5],
    night: 'hotel',
    room: 'hotel',
    warm: 0.9,
    lit: 1.15,
    curtain: 0.4,
    dirt: 0.12,
    led: [0xcfe4ff, 'slabs', 1, 0.22],
  });
  k.style({
    name: 'cg-wide',
    from: 'cg-ribs',
    floor: 6.1,
    sill: 0.9,
    slab: [0.8, 1.2],
    fins: [0, 0, 0],
    glass: 0x141d22,
    lit: 0.6,
    room: 'lobby',
    depth: 8,
  }); // the darker band low down
  k.style({
    name: 'cg-core',
    from: 'office-dark',
    bay: 1.6,
    floor: 3.55,
    sill: 0.5,
    head: 0.1,
    corner: 0,
    crown: 0,
    glass: 0x141e25,
    wall: 0x141e25,
    trim: 0x2c363c,
    fins: [0, 0, 0],
    slab: [0.1, 0.05],
    shine: 0.36,
    night: 'hotel',
    room: 'hotel',
    warm: 0.9,
    lit: 0.8,
    street: 'none',
  });
  k.style({
    name: 'cg-bar',
    from: 'cg-core',
    bay: 1.2,
    floor: 4.6,
    sill: 0.05,
    head: 0.3,
    room: 'lobby',
    night: 'all',
    lit: 1.3,
    warm: 0.95,
    shine: 0.1,
    slab: [0.3, 0.6],
    trim: 0xd9d4c8,
  });
}
export function hotel(k) {
  // Each shell is a piece of a cylinder whose top edge sweeps down from the nose to where the two shells meet.
  const W = { x: 834.2, y: 358.7, r: 15.65, a0: 46.6, a1: 296.4, nose: 180, top: 235, low: 120 },
    E = { x: 851.2, y: 356.2, r: 15.6, a0: 227.7, a1: 476, nose: 360, top: 222, low: 106 },
    deck = 215,
    rad = PI / 180;
  const edge = (s, a) => {
    const f = Math.min(1, Math.abs(a - s.nose) / (s.nose - s.a0));
    return s.low + (s.top - s.low) * (0.5 + 0.5 * cos(f * PI)) ** 0.85;
  };
  const shell = (s, y0, y1, style, o = {}) => {
    const c = s.r * (s.a1 - s.a0) * rad;
    k.surface(
      (t, r) => {
        const a = (s.a0 + (s.a1 - s.a0) * t) * rad,
          top = y1 ?? Math.max(y0, edge(s, a / rad));
        return [s.x + cos(a) * s.r, s.y + sin(a) * s.r, y0 + (top - y0) * r];
      },
      40,
      y1 ? 1 : 10,
      style,
      { L: c, y0, H: (y1 ?? s.top) - y0, up: true, ...o },
    );
  };
  shell(W, 0, 11.4, 'cg-lobby', { seed: 0.3 });
  shell(W, 11.4, 48, 'cg-ribs', { seed: 0.21 });
  shell(W, 48, 91, 'cg-wide', { seed: 0.21 });
  shell(W, 91, null, 'cg-ribs', { seed: 0.21 });
  shell(E, 40, null, 'cg-ribs', { seed: 0.57 });
  // backs of the shells where they stand free above the deck
  shell(W, deck - 2, null, 'coping', { back: true, seed: 0.1 });
  shell(E, deck - 4, null, 'coping', { back: true, seed: 0.1 });
  // the core, seen where the shells sweep away
  const ringOf = (s, r, n = 44) => k.U.circle(s.x, s.y, r, n);
  k.tower(ringOf(W, 14.9), 40, deck, 'cg-core', { roof: false });
  k.tower(ringOf(E, 14.9), 40, deck - 4, 'cg-core', { roof: false });
  k.flat(ringOf(E, 14.9), deck - 4, 'cg-deck');
  k.flat(ringOf(W, 14.9), deck, 'cg-deck');
  // white rims, the open ribs over the last floors and the ring at 92 m
  k.solid((b) => {
    const tube = (s, h, r, w, tall, a0 = s.a0, a1 = s.a1, n = 48) => {
      for (let i = 0; i < n; i++) {
        const p = (a0 + ((a1 - a0) * i) / n) * rad,
          q = (a0 + ((a1 - a0) * (i + 1)) / n) * rad,
          y = typeof h === 'number' ? [h, h] : [h(p / rad), h(q / rad)],
          c = (a, d, e) => b.P(s.x + cos(a) * d, e, -s.y - sin(a) * d),
          f = r + w;
        b.quad(c(p, f, y[0]), c(q, f, y[1]), c(q, f, y[1] + tall), c(p, f, y[0] + tall));
        b.quad(c(p, f, y[0] + tall), c(q, f, y[1] + tall), c(q, r, y[1] + tall), c(p, r, y[0] + tall));
        b.quad(c(q, r, y[1]), c(p, r, y[0]), c(p, r, y[0] + tall), c(q, r, y[1] + tall));
        b.quad(c(q, f, y[1]), c(p, f, y[0]), c(p, r, y[0]), c(q, r, y[1]));
      }
    };
    b.at(0, 0, 0, 0).ink(0xeceeea, k.H.white);
    tube(W, (a) => edge(W, a) - 0.5, W.r - 0.35, 1.5, 0.95);
    tube(E, (a) => edge(E, a) - 0.5, E.r - 0.35, 1.7, 1.3);
    tube(W, 91, W.r - 0.2, 2.1, 1.1);
    // a pair of white fins that climbs the south-western side from the ring at 48 m to the rim
    for (const a of [213, 218]) {
      const c = cos(a * rad),
        s = sin(a * rad);
      b.at(W.x + c * (W.r + 0.45), W.y + s * (W.r + 0.45), (a + 90) * rad, 12.6).box(0, 0, 0, 0.45, edge(W, a) - 12.8, 1.1);
    }
    b.at(0, 0, 0, 0);
    // over the drive: a white ring beam that stands clear of the tower, clear panes on spokes between the two
    tube(W, 13, W.r + 7, 1.8, 1, 118, 242, 34);
    b.ink(0x8f979a, k.H.steel);
    for (let a = 122; a < 242; a += 7.5) {
      const c = cos(a * rad),
        s = sin(a * rad),
        at = (r, h) => [W.x + c * r, h, -W.y - s * r];
      b.rod(at(W.r + 7.2, 13.5), at(W.r, 13.5), 0.14, 0.1, 5).rod(at(W.r + 7, 13.7), at(W.r, 19), 0.05, 0.05, 4);
      if (Math.round((a - 122) / 7.5) % 2 === 0) b.rod(at(W.r + 7.8, 0), at(W.r + 7.8, 13), 0.3, 0.26, 10);
    }
    b.ink(0x9fb6b8, k.H.pane);
    tube(W, 13.62, W.r + 0.2, 6.8, 0.04, 122, 238, 30);
    b.ink(0xffe0b0, k.H.neon);
    tube(W, 12.88, W.r + 7.2, 0.4, 0.12, 120, 240, 34);
    tube(W, 13.3, W.r + 8.82, 0.04, 0.3, 119, 241, 34);
  });
  // the roof bar: a drum of light on the deck, a glass balustrade, lamps and tables
  // name over the drive, and the light that falls on the cars below
  k.sign({
    style: 'letters',
    text: 'CENTARA GRAND',
    at: [W.x - W.r - 8.7, W.y + 0.4, 14.2],
    face: 270,
    w: 15,
    high: 1.5,
    color: 0xffe9c4,
  });
  for (let a = 128; a < 240; a += 16) {
    const c = cos(a * rad),
      s = sin(a * rad);
    k.glow(W.x + c * (W.r + 4), W.y + s * (W.r + 4), 5.5, 0xffd09a, 2);
    k.lamp(W.x + c * (W.r + 5.4), W.y + s * (W.r + 5.4), 13.3, { color: 0xffd8a4, size: 0.26, power: 2.4 });
  }
  // the round bar in the middle: a glowing counter under a crown of white ribs, rings of lamps hung between them
  const bar = [845.5, 357.4];
  k.tower(k.U.circle(...bar, 3.3, 24), deck, deck + 3.6, 'cg-bar', { roof: { program: 'none', parapet: 0.2, surface: 'roof-dark', beacons: false } }); // prettier-ignore
  k.solid((b) => {
    const [x, y] = bar;
    b.at(x, y, 0, deck).ink(0x3a2a20, k.H.plain).loft([[4.6, 0], [4.7, 1.05], [5.1, 1.1], [5.1, 1.18], [4.2, 1.18]], 32); // prettier-ignore
    b.ink(0xffb768, k.H.neon).loft([[4.72, 0.5], [4.72, 0.9]], 32); // prettier-ignore
    b.ink(0xeceae4, k.H.white);
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * 2 * PI,
        c = cos(a),
        s = sin(a);
      b.rod([c * 6.7, 0, s * 6.7], [c * 6.9, 5.6, s * 6.9], 0.09, 0.08, 5).rod(
        [c * 6.9, 5.6, s * 6.9],
        [c * 2.6, 7, s * 2.6],
        0.13,
        0.09,
        5,
      );
    }
    for (const [r, h] of [[6.9, 5.5], [5.4, 6], [4, 6.5], [2.6, 6.9]]) b.loft([[r - 0.22, h], [r + 0.22, h], [r + 0.22, h + 0.3], [r - 0.22, h + 0.3], [r - 0.22, h]], 40); // prettier-ignore
    b.ink(0xffc98a, k.H.neon);
    for (const [r, h] of [[6.9, 5.4], [5.4, 5.9], [4, 6.4]]) b.loft([[r - 0.1, h], [r + 0.1, h]], 40); // prettier-ignore
  });
  for (let i = 0; i < 28; i++) k.lamp(bar[0] + cos(i * 0.2244) * 6.9, bar[1] + sin(i * 0.2244) * 6.9, deck + 5.9, { color: 0xffc27a, size: 0.24, power: 2.6 }); // prettier-ignore
  // two small dark pods, a service hut and sofas in arcs beside the western shell
  for (const [x, y] of [[834.4, 367.4], [832.6, 350.4]]) k.tower(k.U.circle(x, y, 2.5, 16), deck, deck + 2.9, 'cg-bar', { roof: { program: 'none', parapet: 0.2, surface: 'roof-dark', beacons: false } }); // prettier-ignore
  k.tower(k.U.rect(833.6, 359, 3.4, 5.6, -0.1), deck, deck + 3.4, 'coping', { roof: { program: 'none', parapet: 0.2, surface: 'roof-white', beacons: false } }); // prettier-ignore
  for (const [x, y] of [[834.4, 367.4], [832.6, 350.4]])
    for (let i = 0; i < 9; i++) k.part('block', x + cos(i * 0.6 - 1) * 4.3, y + sin(i * 0.6 - 1) * 4.3, deck, { a: i * 0.6 - 1, size: [0.8, 0.7, 1.5], color: 0xeeeae0 }); // prettier-ignore
  for (let i = 0; i < 14; i++) {
    const a = i * 0.4488,
      r = 11.4 + (i % 3) * 0.7;
    k.part(i % 4 ? 'parasol' : 'shrub', W.x + cos(a) * r, W.y + sin(a) * r, deck, {
      color: i % 4 ? 0xe8e2d4 : 0x4a7a30,
      s: i % 4 ? 0.8 : 1.6,
    });
    k.lamp(W.x + cos(a) * 13.6, W.y + sin(a) * 13.6, deck + 1.1, { color: 0xffb060, size: 0.22, power: 2 });
  }
  k.fence(ringOf(E, 14.5, 30), deck - 4, { glass: true });
  // tables for two and four with a candle on each, in arcs that follow the rim; planters between the tables and the rail
  const table = k.prop('cg-table', (b) => {
    b.ink(0x2b2320, k.H.plain).loft([[0.42, 0.72], [0.42, 0.76]], 12).ink(0x3a3f42, k.H.steel).loft([[0.22, 0], [0.04, 0.05], [0.04, 0.72]], 8); // prettier-ignore
    b.ink(0xffb468, k.H.lamp).box(0, 0.76, 0, 0.09, 0.14, 0.09);
    for (const q of [0, 1, 2, 3]) {
      const c = cos(q * PI * 0.5),
        n = sin(q * PI * 0.5);
      b.ink(0xe4dccb, k.H.cloth).box(c * 0.8, 0.26, n * 0.8, 0.46, 0.2, 0.46);
      b.box(c * 1.02, 0.5, n * 1.02, 0.07 + Math.abs(n) * 0.4, 0.46, 0.07 + Math.abs(c) * 0.4);
    }
  }, { range: 420 }); // prettier-ignore
  for (const [r, n, off] of [
    [12.2, 15, 0],
    [9.2, 11, 0.12],
    [6.2, 7, 0.3],
  ])
    for (let i = 0; i < n; i++) {
      const a = -1.75 + ((i + 0.5) / n) * 3.5 + off * 0.2;
      if ((i * 7 + n) % 9) table(E.x + cos(a) * r, E.y + sin(a) * r, deck - 4, { a: a + (i % 3) * 0.3 });
    }
  for (let i = 0; i < 22; i++) {
    const a = -1.95 + (i / 21) * 3.9;
    k.part('planter', E.x + cos(a) * 13.9, E.y + sin(a) * 13.9, deck - 4, { a: a + PI / 2 });
  }
  k.glow(E.x + 4, E.y, 13, 0xffa04a, 1.6, deck - 3.9);
  k.glow(845.5, 356.6, 15, 0xffa04a, 3, deck + 0.1);
  k.beacon(W.x - W.r, W.y, W.top, { size: 0.9, period: 1.9 }).beacon(E.x + E.r, E.y, E.top, {
    size: 0.9,
    period: 1.9,
    phase: 0.5,
  });
}
