// Who comes down the street, and what they put on. Every person is drawn once from a repeatable generator: a build, a face, and clothes that
// go together. The result is twelve numbers for the shaders in gait.js (iD, iE, iF there).
import { number as N } from './figure.js';
// what the body is busy with; the angles are in gait.js
export const ACT = { free: 0, phone: 1, call: 2, strap: 3, carry: 4, brolly: 5, clasp: 6, cross: 7, hip: 8, chat: 9, eat: 10, cup: 11, bowl: 12, lead: 13, led: 14, pocket: 15 }; // prettier-ignore
const NO = 7,
  hex = (s) => s.split(' ').map((c) => parseInt(c, 16));
// colours as the eye sees them; the shader squares them, which is near enough to linear
const pack = (c) => ((c >> 16) & 255) + 256 * ((c >> 8) & 255) + 65536 * (c & 255);
const SKIN = hex('d1ae94 c7a084 bf9778 b68b6c ac7f60 a07355 92674d 825a41 704c37'),
  PALE = hex('dfc0ab d8b49d dcbaa7'),
  HAIR = hex('1c1614 1a1513 211a17 171312 2a201b 1e1815'),
  DYED = hex('4a2f20 5a3a26 6b4a30 3a2418 7a5a3c'),
  GREY = hex('5e5a57 7d7975 a19d99 c6c2be 4a4644'),
  TEE = hex(
    'f1efe9 ece9e0 f5f4f1 1d1e22 24262b 2c2e34 1f3a63 2d5a8c 7fa8cc 9aa3ac 5b6169 8c2a2a b8433a 27553f 4e7a5a c9a23a e2c25a d98a7a e6b8b4 6c4f7d b59ac4 b3a07c 7a6a50 df7f34 3c7f86 c9d6dc',
  ),
  SHIRT = hex('f4f4f2 eef1f5 e9eef4 cfdced b9cde4 dfe6e0 e8dccb d9c7c9 f1ecd9 8fa9c4 33425c 23262c a7b8a4 c9b79c'),
  BLOUSE = hex('f3efe8 efe3d8 e9c9c4 dcaeb2 c98b94 f0d9a8 b8cfc6 8db3ad a9bad6 7a8fbf 8a5a78 b8453f d9763f 2a2c33 3d5a4a f5f2ee'),
  DRESS = hex('2b3350 7a2f3c b9574c d8a08e e7cfc0 e8d7a4 4a6b5a 8fb0a4 6e8fb8 a87fa0 23252b f0ebe2 c9853a 5b3f66'),
  TROUSER = hex('1c1e24 22252d 2a2d35 30343c 3a3a3c 4a4a4c 5a5148 7d7058 a39474 bdb092 2b3448 3f4a38'),
  DENIM = hex('2a3b57 33486a 3d5678 4f6b8e 6b86a4 1f2a3d 23262e'),
  SHORT = hex('2a2d35 3a3d42 8c7f64 b5a687 56604a 2c3c58 6d6f72 c2bba8 7a3a34'),
  SILK = hex('5a2338 3a2a5c 274a55 7a4a22 2c4a33 6d2a2a 8a6a2c 32324a'),
  BAG = hex('1e1f23 2a2c32 3a3f4a 6b4a30 8a6440 b08a5c 2f4a6a 7a2c30 d8cdb8 c98f94 4d5a48 e9e3d6 b8903a'),
  PLASTIC = hex('f2f1ee e9e6df d43a34 e58aa0 f0b93a 6fae5e 4b8fc4 eeeeee'),
  HAT = hex('22242a e8e4da 2f4a72 7a2c2c b7a37c 3f5a45 d9b9b4 5a5d63 c2b08a'),
  SCARF = hex('2b2d36 6b5a72 b9a9a0 8fa3b5 d8c3bb 39504a 7a3f4c e6ded2'),
  SHOES = hex('e9e7e2 d8d6d2 2a2b2f 1c1c20 8d9096 b5434a 3f5f8c c9b79a'),
  LEATHER = hex('17161a 1c1512 3a2417 5a3a24'),
  THONG = hex('26272b 3a2c22 6a4a34 2f4f7a 8c2f2f d9c9b0 1f5f58'),
  APRON = hex('2c3a55 7a2a2a 274f3a 1f2024 c9a23a b9b2a4 5a3a66'),
  UMBRELLA = hex('1d2026 24406b 7a1f28 d8d5cc a8506a 1f5a4a c79a2a 5a6c86');
const luck = (r, w) => {
  // picks a key with these weights
  let s = 0;
  for (const k in w) s += w[k];
  let q = r() * s;
  for (const k in w) if ((q -= w[k]) < 0) return k;
  return Object.keys(w)[0];
};
const pick = (r, a) => a[Math.min(a.length - 1, (r() * a.length) | 0)];
const shade = (c, k) => {
  const f = (s) => Math.min(255, Math.max(0, Math.round(((c >> s) & 255) * k)));
  return (f(16) << 16) | (f(8) << 8) | f(0);
};
const PAT = {
  plain: 0,
  stripe: 1,
  check: 2,
  flower: 3,
  denim: 4,
  pin: 5,
  band: 6,
  print: 7,
  reflex: 8,
  block: 9,
  dot: 10,
  hem: 11,
};

const SPORT = hex('eceae4 1c1d22 2458b8 d6322c d8e03a ea7a1e 159a8c c83a80 3a3d44 7ac0e8');
// Looks. Each fills in o: numbers of the shapes and colours. she: a woman or girl.
const LOOK = {
  casual(o, r, she) {
    o.trunk = luck(r, she ? { tee: 5, loose: 2, blouse: 3, singlet: 1, open: 0.8 } : { tee: 6, loose: 2.5, open: 1.6, singlet: 0.35 });
    o.top = pick(r, o.trunk === 'blouse' ? BLOUSE : TEE);
    if (o.trunk === 'open') [o.collar, o.arm] = ['shirt', r() < 0.6 ? 'loose' : 'rolled'], (o.top = pick(r, SHIRT)); // prettier-ignore
    else if (o.trunk === 'singlet') o.arm = 'none';
    else if (o.trunk === 'loose') o.arm = 'loose';
    else if (o.trunk === 'blouse') o.arm = luck(r, { cap: 3, tee: 2, rolled: 1.4, none: 0.8 });
    else if (!she && r() < 0.18) o.collar = 'polo';
    if (r() < 0.45) o.patTop = luck(r, o.trunk === 'open' ? { check: 4, stripe: 1, flower: 3, pin: 2 } : o.trunk === 'blouse' ? { flower: 4, dot: 2, stripe: 1.5, check: 1 } : { print: 6, stripe: 2.4, block: 1.6 }); // prettier-ignore
    const low = luck(r, she ? { jeans: 4, trousers: 1.5, wide: 1.6, shorts: 1, brief: 1.4, aline: 1.3, mini: 0.9, midi: 1.2, cropped: 0.7 } : { jeans: 5, trousers: 2.2, shorts: 3, cropped: 0.4 }); // prettier-ignore
    bottom(o, r, low, she);
    o.foot = luck(r, she ? { trainer: 4, thong: 2.4, sandal: 2.4, flat: 2.4 } : { trainer: 5, thong: 3.4, sandal: 1.4, leather: 0.5 });
  },
  dress(o, r) {
    o.trunk = 'bodice';
    o.skirt = luck(r, { maxi: 2, midi: 3, mini: 2, aline: 2 });
    o.leg = 'bare';
    o.arm = luck(r, { cap: 3, tee: 2, none: 2, rolled: 0.8 });
    o.top = o.low = pick(r, DRESS);
    o.patTop = o.patLow = luck(r, { plain: 4, flower: 4, dot: 1.4, stripe: 0.8, check: 0.6 });
    o.foot = luck(r, { sandal: 3, flat: 3, trainer: 1.6 });
  },
  office(o, r, she) {
    o.top = pick(r, SHIRT);
    if (r() < 0.25) o.patTop = luck(r, { pin: 4, check: 1, stripe: 0.6 });
    o.trunk = she && r() < 0.6 ? 'blouse' : 'tucked';
    o.arm = luck(r, she ? { rolled: 2, long: 2, tee: 2, cap: 1 } : { long: 4, tee: 2.4, rolled: 2 });
    if (!she || r() < 0.6) o.collar = 'shirt';
    bottom(o, r, she ? luck(r, { pencil: 4, trousers: 3, aline: 1.5, wide: 1.2 }) : 'trousers', she);
    if (o.patLow === 'denim') o.patLow = 'plain';
    o.low = pick(r, TROUSER.slice(0, 7));
    o.foot = she ? luck(r, { flat: 4, sandal: 1 }) : 'leather';
    if (r() < 0.42) (o.gear = 'pass'), (o.trim = pick(r, hex('1f3f8a 1c1d22 9a2430 2a6a4a')));
  },
  // white shirt, navy skirt or shorts, white socks
  school(o, r, she) {
    o.top = 0xf4f4f1;
    o.trunk = 'tucked';
    o.arm = 'tee';
    o.collar = 'shirt';
    o.low = 0x1f2a47;
    if (she) (o.skirt = 'pleats'), (o.leg = 'sock');
    else bottom(o, r, 'shorts', she), (o.low = r() < 0.5 ? 0x1f2a47 : 0x7a6444);
    o.patLow = 'plain';
    o.foot = 'leather';
    o.gear = r() < 0.75 ? 'pack' : 0;
    o.bag = pick(r, BAG.slice(0, 7));
  },
  // university: white shirt, black skirt or trousers
  campus(o, r, she) {
    o.top = 0xf3f3f1;
    o.trunk = she ? 'blouse' : 'tucked';
    o.arm = she ? 'tee' : r() < 0.5 ? 'long' : 'tee';
    o.collar = 'shirt';
    bottom(o, r, she ? (r() < 0.6 ? 'pencil' : 'pleats') : 'trousers', she);
    o.low = 0x1b1c21;
    o.patLow = 'plain';
    o.foot = she ? 'flat' : 'leather';
  },
  market(o, r, she) {
    LOOK.casual(o, r, she);
    if (['bodice', 'singlet'].includes(o.trunk)) (o.trunk = 'tee'), (o.arm = 'tee');
    o.gear = 'apron';
    o.bag = pick(r, APRON);
    if (r() < 0.5) o.hat = luck(r, { ngob: 1.2, sun: 2, cap: 2, bucket: 1.4 });
    o.foot = luck(r, { thong: 5, sandal: 2, trainer: 1.4 });
  },
  rider(o, r, she) {
    o.trunk = 'jacket';
    o.arm = 'jacket';
    o.collar = 0;
    o.top = pick(r, hex('d9661f 2f7d46 c94f78 2f5f9c 3a3d44'));
    o.patTop = 'reflex';
    bottom(o, r, r() < 0.7 ? 'jeans' : 'trousers', false);
    o.foot = luck(r, { trainer: 4, thong: 1 });
    if (r() < 0.4) o.hat = 'cap';
    o.gear = r() < 0.4 ? 'cross' : 0;
  },
  // for a run in the park
  sport(o, r, she) {
    o.trunk = luck(r, she ? { tee: 4, singlet: 4, loose: 1 } : { tee: 6, singlet: 2, loose: 1 });
    o.arm = o.trunk === 'singlet' ? 'none' : 'tee';
    o.top = pick(r, SPORT);
    if (r() < 0.4) o.patTop = luck(r, { block: 3, print: 2, stripe: 0.6 });
    o.leg = luck(r, she ? { slim: 5, brief: 4, shorts: 1 } : { shorts: 6, brief: 3, slim: 1 });
    o.low = r() < 0.7 ? pick(r, hex('1b1c21 23262e 1f2a47 3a3d44')) : pick(r, SPORT);
    o.hair = she ? luck(r, { tail: 6, low: 2, bob: 1, crop: 1 }) : undefined;
    o.gear = '0';
    if (r() < 0.25) o.hat = 'cap';
  },
  // for tai chi in the morning
  silk(o, r) {
    o.trunk = 'loose';
    o.arm = r() < 0.5 ? 'robe' : 'loose';
    o.top = r() < 0.7 ? 0xf0eee6 : pick(r, hex('9a2430 2a4a6a 1b1c21 d9c9a0'));
    o.leg = 'wide';
    o.low = r() < 0.6 ? o.top : 0x1b1c21;
    o.foot = 'flat';
    o.shoe = 0x1c1c1e;
    o.gear = '0';
  },
  monk(o, r) {
    o.head = r() < 0.4 ? 'elder' : 'man';
    o.hair = 'shaved';
    o.trunk = 'robe';
    o.skirt = 'monk';
    o.leg = 'bare';
    o.arm = 'none';
    o.armL = 'robe';
    o.collar = 'sash';
    o.top = o.low = pick(r, hex('c8690f bf5f10 b4560f a4500f'));
    o.foot = r() < 0.5 ? 'bare' : 'thong';
    o.shoe = 0x5a3a24;
    o.gear = 0;
  },
  elder(o, r, she) {
    if (she) {
      o.trunk = 'blouse';
      o.arm = luck(r, { cap: 2, rolled: 2, tee: 2 });
      o.top = pick(r, BLOUSE);
      o.patTop = luck(r, { flower: 5, plain: 2, dot: 1 });
      if (r() < 0.5) (o.skirt = 'sarong'), (o.leg = 'bare'), (o.low = pick(r, SILK)), (o.trim = 0xc9a35a), (o.patLow = 'hem');
      else bottom(o, r, r() < 0.5 ? 'wide' : 'cropped', she), (o.patLow = r() < 0.4 ? 'flower' : 'plain');
      o.foot = luck(r, { sandal: 4, flat: 2, thong: 2 });
    } else {
      o.trunk = 'open';
      o.arm = 'loose';
      o.collar = 'shirt';
      o.top = pick(r, SHIRT);
      o.patTop = luck(r, { plain: 3, check: 3, stripe: 1 });
      bottom(o, r, luck(r, { trousers: 4, shorts: 1.6 }), she);
      o.foot = luck(r, { sandal: 3, thong: 2, leather: 2 });
    }
  },
  tourist(o, r, she) {
    LOOK.casual(o, r, she);
    if (r() < 0.45) (o.leg = 'harem'), (o.skirt = 'seat'), (o.low = pick(r, hex('2b3f66 7a2c30 2d2d33 3f6a58 a5632a'))), (o.trim = 0xe8dcc0), (o.patLow = 'band');
    o.gear = luck(r, { pack: 5, cross: 2, 0: 1 });
    if (r() < 0.4) o.hat = luck(r, { sun: 2, bucket: 2, cap: 3 });
    if (r() < 0.35) o.wear = 2;
    o.skin = pick(r, PALE);
    if (r() < 0.5) o.hue = pick(r, DYED.concat(hex('a9865a 8a6844')));
  },
}; // prettier-ignore
function bottom(o, r, k, she) {
  o.skirt = 'seat';
  if (k === 'jeans') (o.leg = r() < (she ? 0.75 : 0.45) ? 'slim' : 'straight'), (o.low = pick(r, DENIM)), (o.patLow = 'denim');
  else if (k === 'trousers') (o.leg = r() < 0.4 ? 'slim' : 'straight'), (o.low = pick(r, TROUSER));
  else if (k === 'wide') (o.leg = 'wide'), (o.low = pick(r, TROUSER.concat(BLOUSE.slice(0, 4))));
  else if (k === 'cropped') (o.leg = 'cropped'), (o.low = pick(r, TROUSER));
  else if (k === 'shorts' || k === 'brief') (o.leg = k), (o.low = pick(r, r() < 0.35 ? DENIM : SHORT)), (o.patLow = DENIM.includes(o.low) ? 'denim' : 'plain');
  else {
    o.skirt = k;
    o.leg = 'bare';
    o.low = pick(r, k === 'midi' || k === 'maxi' ? DRESS : TROUSER.concat(DENIM));
    if (r() < 0.4 && k !== 'pencil') o.patLow = luck(r, { flower: 3, check: 2, dot: 1, pleat: 0 });
  }
} // prettier-ignore

// r: the generator. kind: 'walk' | 'stand' | 'chat' | 'sport' | 'silk' (tai chi) | 'mat' (on the ground) | 'bench' | 'cross' | 'sit' | 'win' (motorcycle-taxi rank) | 'child' | 'cart' (stallholder) | 'parent'
// act: what the arms do, if that is settled already. Returns the twelve numbers.
export function dress(r, kind, act = null) {
  const child = kind === 'child',
    she = r() < (kind === 'win' ? 0.1 : 0.52);
  const old = !child && kind !== 'win' && kind !== 'parent' && r() < (kind === 'silk' ? 0.7 : 0.13);
  const look = child ? (r() < 0.4 ? 'school' : 'casual')
    : kind === 'win' ? 'rider'
    : kind === 'cart' ? 'market'
    : kind === 'sport' || kind === 'silk' ? kind
    : kind === 'mat' ? 'casual'
    : kind === 'walk' && !she && r() < 0.012 ? 'monk'
    : old ? 'elder'
    : luck(r, { casual: 50, dress: she ? 13 : 0, office: 17, campus: 5, tourist: 8, rider: she ? 0 : 2.4, school: 2.5 }); // prettier-ignore
  const o = {
    head: child ? 'child' : old ? 'elder' : she ? (r() < 0.55 ? 'lady' : 'round') : r() < 0.6 ? 'man' : 'broad',
    trunk: 'tee', arm: 'tee', leg: 'straight', skirt: 'seat', foot: 'trainer', collar: 0, hat: 0, gear: 0, hold: 0,
    patTop: 'plain', patLow: 'plain', wear: 0,
    skin: pick(r, SKIN),
    trim: pick(r, TEE), bag: pick(r, BAG),
  }; // prettier-ignore
  if (r() < 0.3) o.skin = pick(r, SKIN.slice(0, 5));
  LOOK[look](o, r, she);
  if (kind === 'mat') (o.gear = '0'), o.skirt === 'seat' || o.skirt === 'maxi' || bottom(o, r, r() < 0.5 ? 'jeans' : 'shorts', she); // prettier-ignore
  // with a skirt the top goes into the waistband
  if (o.skirt !== 'seat' && look !== 'monk')
    o.trunk = { tee: 'slipped', loose: 'slipped', blouse: 'bodice', open: 'tucked', singlet: 'bodice' }[o.trunk] ?? o.trunk;
  const monk = look === 'monk',
    girl = child && she;
  o.hair ??= old
    ? luck(r, she ? { perm: 5, bob: 1.4, low: 2, crop: 1 } : { thin: 5, crop: 2.4, parted: 1 })
    : girl
      ? luck(r, { bob: 3, tail: 3, shoulder: 1.4, bun: 0.6 })
      : child
        ? luck(r, { crop: 1, fringe: 4 })
        : she
          ? luck(r, { long: 4.4, shoulder: 3, waves: 2.4, tail: 3.6, bun: 1.8, low: 1.6, bob: 2, scarf: 0.75, crop: 0.3 })
          : luck(r, { crop: 5, parted: 3.6, fringe: 3.6, thin: 0.6, shaved: 0.35 });
  if (o.hair === 'scarf') {
    // covered arms and legs go with it
    if (o.trunk === 'singlet' || o.trunk === 'bodice') o.trunk = 'tee';
    o.arm = 'long';
    if (o.leg !== 'slim') ((o.leg = 'wide'), (o.skirt = r() < 0.5 ? 'maxi' : 'seat'));
    o.hat = 0;
    o.collar = 0;
    o.cap = pick(r, SCARF);
  }
  o.hue ??= old
    ? r() < 0.75
      ? pick(r, GREY)
      : pick(r, HAIR)
    : r() < (she ? 0.24 : 0.1) && !child
      ? pick(r, DYED)
      : pick(r, HAIR);
  if (monk) o.hue = 0x3a302a;
  if (!monk && !child && !o.hat && o.hair !== 'scarf' && !['bun', 'perm'].includes(o.hair) && r() < 0.1)
    o.hat = luck(r, { cap: 5, bucket: 2, sun: she ? 1.6 : 0.2 });
  if (o.hat && ['bun', 'tail', 'perm'].includes(o.hair)) o.hair = 'low';
  if (!o.wear && !monk && !child) o.wear = r() < 0.11 ? 1 : r() < 0.07 ? 2 : 0; // a mask, dark glasses
  if (!o.gear && !monk && look !== 'rider' && look !== 'market') o.gear = child ? (r() < 0.25 ? 'pack' : 0) : luck(r, she ? { tote: 3, cross: 3, pack: 1, 0: 4 } : { pack: 2.4, cross: 1.4, tote: 0.3, 0: 6 }); // prettier-ignore
  if (o.gear === '0') o.gear = 0;
  // ---- what the hands do ----
  const busy = act !== null;
  if (!busy) {
    const w = monk ? { bowl: kind === 'walk' ? 3 : 1, free: 1 }
      : kind === 'walk' || kind === 'cross' ? { free: 10, phone: 1.3, carry: 2.4, cup: 1.1, call: 0.5, strap: o.gear === 'tote' || o.gear === 'pack' ? 3 : 0, pocket: she ? 0 : 0.8 }
      : kind === 'sit' ? { eat: 5, phone: 2.4, chat: 2.4, clasp: 1 }
      : kind === 'sport' || kind === 'silk' ? { free: 1 }
      : kind === 'mat' ? { free: 5, eat: 2, chat: 3, phone: 1.4 }
      : kind === 'bench' ? { free: 3, phone: 4.4, chat: 3, clasp: 3, cup: 1 }
      : kind === 'chat' ? { chat: 6, clasp: 1.2, cross: 1, free: 1, phone: 0.5, cup: 0.6, pocket: she ? 0 : 0.8 }
      : kind === 'cart' ? { eat: 3, chat: 2, clasp: 1 }
      : { phone: 4.4, free: 2, clasp: 1.4, cross: 1.2, hip: 0.8, cup: 1.4, carry: 1.3, call: 0.6, pocket: she ? 0.2 : 1.3, strap: o.gear === 'tote' ? 1.5 : 0 }; // prettier-ignore
    act = ACT[luck(r, w)];
  }
  if (act === ACT.cup || act === ACT.phone || act === ACT.carry || act === ACT.bowl)
    o.hold = { [ACT.cup]: 'cup', [ACT.phone]: 'phone', [ACT.carry]: 'bag', [ACT.bowl]: 'bowl' }[act];
  if (act === ACT.call) o.hold = 'phone';
  const handR =
      o.hold && o.hold !== 'bowl'
        ? o.hold === 'bag'
          ? 'fist'
          : 'hold'
        : act === ACT.strap || act === ACT.led
          ? 'fist'
          : act === ACT.hip || act === ACT.cross
            ? 'flat'
            : 'easy',
    handL = act === ACT.lead ? 'fist' : act === ACT.phone ? 'hold' : 'easy';
  // a pattern needs two colours that can be told apart
  const apart = (a, b) =>
    Math.abs((a >> 16) - (b >> 16)) + Math.abs(((a >> 8) & 255) - ((b >> 8) & 255)) + Math.abs((a & 255) - (b & 255));
  for (let i = 0; i < 12 && (apart(o.trim, o.top) < 130 || (o.low && o.patLow !== 'plain' && o.patLow !== 'denim' && apart(o.trim, o.low) < 130)); i++) o.trim = pick(r, TEE); // prettier-ignore
  // ---- the build ----
  const tall = child
      ? kind === 'child' && act === ACT.led
        ? 0.6 + 0.12 * r()
        : 0.62 + 0.24 * r()
      : (she ? 0.925 : 1.0) + (r() + r() - 1) * 0.075 - (old ? 0.03 : 0) + (look === 'tourist' ? 0.045 : 0),
    fat =
      Math.max(-1, Math.min(1, (r() + r() + r() - 1.5) * 0.95 + (old ? 0.22 : -0.06) + (r() < 0.1 ? 0.6 : 0))) *
      (child ? 0.5 : 1),
    fem = child ? 0.35 : she ? 0.75 + 0.25 * r() : 0.18 * r(),
    age = child ? Math.round(1 + 6 * Math.max(0, Math.min(1, (0.95 - tall) / 0.35))) : old ? 8 + Math.round(2 + 5 * r()) : 8;
  const n = (k, v) => (v ? N[k][v] : NO),
    q = (x, m) => Math.max(0, Math.min(m, Math.round(x)));
  // a plastic bag from a shop is not the colour of the handbag
  const bag = o.hold === 'bag' && !o.gear ? pick(r, PLASTIC) : o.bag;
  const wet = !monk && !child && r() < 0.62 ? 1 : 0,
    sunny = she && r() < 0.075 && act !== ACT.lead ? 1 : 0;
  return [
    N.head[o.head] + 16 * N.hair[o.hair] + 256 * N.trunk[o.trunk] + 4096 * n('collar', o.collar) + 32768 * n('hat', o.hat),
    N.arm[o.arm] + 8 * N.arm[o.armL ?? o.arm] + 64 * N.hand[handR] + 256 * N.hand[handL] + 1024 * N.leg[o.leg] + 16384 * N.skirt[o.skirt] + 262144 * N.foot[o.foot],
    n('gear', o.gear) + 8 * n('hold', o.hold) + 64 * act + 1024 * (PAT[o.patTop] ?? 0) + 16384 * (PAT[o.patLow] ?? 0) + 262144 * wet + 524288 * (r() < 0.12 && !busy ? 1 : 0) + 1048576 * sunny + 2097152 * o.wear + 8388608 * (r() < 0.14 ? 1 : 0),
    pack(o.trim),
    pack(shade(o.top, 0.92 + 0.14 * r())), pack(shade(o.low ?? pick(r, TROUSER), 0.92 + 0.14 * r())), pack(bag), pack(o.cap ?? (o.hat ? (o.hat === 'ngob' ? 0xb99a5c : pick(r, HAT)) : pick(r, UMBRELLA))),
    pack(shade(o.skin, 0.95 + 0.1 * r())), pack(o.hue), pack(o.shoe ?? pick(r, o.foot === 'leather' || look === 'office' ? LEATHER : o.foot === 'trainer' ? SHOES : THONG)),
    q(((tall - 0.55) / 0.65) * 255, 255) + 256 * q((fat + 1) * 127.5, 255) + 65536 * (q(fem * 15, 15) + 16 * age),
  ]; // prettier-ignore
}
