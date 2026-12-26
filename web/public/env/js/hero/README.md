# The building kit

Everything between Siam and Ploenchit in Bangkok is built from these files (`js/extras/bangkok` brings them in; other cities do without). One file a block (`mbk paragon square pathum central gaysorn erawan chidlom ploenchit`); the kit does walls, windows, rooms, night light, relief, roof plant, signs, screens, shadows and level of detail.

Look at `central.js` first: the hotel and the office tower there are the worked examples and the bar for quality.

```js
export default function (k) {          // or function* with yield between big buildings
  const b = k.take(38);                // I model this one: { id, name, foot, h, floors, listed, towers, edges, c, area, kind }
  k.style({ name: 'maneeya', from: 'office-bands', wall: 0xd8d0be, floor: 3.6 });
  k.tower(b.foot, 0, 84, 'maneeya', { roof: { program: 'office' } });
  k.sign({ text: 'MANEEYA CENTER', wall: [b.foot[0], b.foot[1]], h: 9, w: 14, high: 1.3, style: 'letters' });
  k.autoRest();                        // everything not taken gets an automatic building
}
```

**Units**: metres (east, north, height) from `origin` in `js/city.js`. Outlines run counter-clockwise; the outside of a wall is on your right as you walk along its points. Angles `a` are radians counter-clockwise from east; `face` is a compass bearing in degrees (0 north, 90 east).

**See your work**: `npm run check -- --only desktop --at "x,z,distance,turn,tilt,height" --hour 20` saves a picture (x east and z south in metres, or longitude and latitude). Add `?blocks=central` to the address of the page to load one block only (three times faster), `?nohero` for the bare city. Judge at 15 m, 150 m and 1500 m, at 13:00, 17:30 and 20:00.

## Walls

| call | for |
| --- | --- |
| `k.wall(points, y0, y1, style, o)` | a strip along a line; bays flow round curves. `o`: `closed`, `blank` (no windows), `up` (stands on something: no street storey; automatic when y0 > 2.5), `tint: [r, g, b]` (1 = as in the style), `dirt`, `seed`, `relief: false`, `street: true` (a low wall that is only a shop storey keeps its windows) |
| `k.tower(outline, y0, y1, style, o)` | walls all round plus a roof. Edges that turn less than `smooth` (26) degrees become one curved wall. Extra `o`: `styles: { edge: style }`, `blind: [edges]`, `skip: [edges]`, `roof: {...}` or `false` |
| `k.shell([{ y, pts }, ...], style, o)` | tapering, twisting or bulging towers; every section has the same number of points |
| `k.surface(f, nu, nv, style, o)` | any surface: `f(t, r)` returns `[east, north, height]`, t along the wall, r up it. `o`: `L` (metres along), `y0`, `H`, `back: true` for the inside |
| `k.flat(outline, y, style, { holes, a })`, `k.ring(outer, inner, y, style)` | decks, lawns, plazas, pools, roof bands |
| `k.slope([[x, y, h], ...], style, { tint, a })` | one tilted plane in a ground style: shed roofs, ramps, sloping skylights |

Use the same `seed` and height for neighbouring pieces of one facade and their floors and lights line up. Never leave two walls in one plane: move one 5 cm.

## Styles

`k.style({ name, from, ...changes })`, once per name; at most 1024 in the whole district (the automatic buildings use about 250). `from` is a ready-made style in `styles.js`:

- offices `office-dark office-blue office-green office-bands office-stone office-fins office-sun`
- hotels and flats `hotel-grid hotel-glass condo-balcony condo-white condo-slim condo-glass condo-brown`
- blocks `block-ribbon block-grid block-sun block-screen block-balcony hospital carpark shed mall-panels mall-glass`
- shophouses `sh-steel sh-balcony sh-solid sh-crate sh-blocks sh-clad sh-paint sh-brick sh-back`, houses `house house-wood`
- plain `blank-plaster blank-concrete blank-metal coping parapet plant-louvre plant-metal plant-concrete crown-screen`
- flat `roof-gravel roof-membrane roof-screed roof-dark roof-green roof-white roof-deck roof-sheet(-blue -red -green) paving lawn pool helipad`

| parameter | meaning (metres unless noted) |
| --- | --- |
| `bay floor corner ground crown` | the grid: bay width, floor height, plain strip at corners, height of the street storey, height of the crown. Bays and floors are stretched to whole numbers |
| `side sill head recess inset round` | the opening in its bay: wall left at each side, below, above; how deep it sits; wall round the glass at the back of a deep loggia; corner radius |
| `panes [x, y] frame mullion` | division of the window |
| `mat wall trim joint [w, h] shift gap` | `plaster concrete tile metal stone brick wood glass`, colours, joint pattern (shift .5 = brick bond) |
| `spandrel` | between windows in a row: `wall glass trim louvre` |
| `slab [height, out]`, `fins [every n bays, width, out]`, `louvres [per floor, height, out]` | what stands out. Drawn in the shader at any distance, real geometry near the eye |
| `balcony rail railH` | depth; `none glass bars solid block` |
| `glass shine` | tint; reflectivity seen straight on (.05 clear, .35 mirror) |
| `dirt vary rough gloss` | rain streaks and moss 0..1; difference from panel to panel; surface |
| `pattern p` | `grid`, `alternate`, `random` (share p stays wall), `stagger`, `strips` (whole columns left out), `widths` |
| `night lit warm` | `dark office hotel flat shop all`; how many and how bright; 0 cold tubes .. 1 warm bulbs |
| `room depth curtain roomBays` | seen through the glass: `none office hotel flat shop park lobby`; bays per room |
| `street streetBay` | street storey: `none shop mixed shutter lobby arcade park blank` |
| `mirror` | 0 to 1: how much of the room the glass hides by day |
| `top glow` | crown: `plain louvre glass panel`; `[colour, strength]` lights a glass crown |
| `led` | `[colour, 'slabs' 'fins' 'corners' 'pixels' 'threads', every, strength]` |
| `relief` | chances for what hangs on the wall: `ac cage awning eave shade hood drain laundry plants dish lamps`, `canopy: metres` |

## Roofs

`k.roof(outline, y, o)` with y = top of the wall; the deck lies one parapet lower. Returns `{ deck, inner }`.
`o`: `program` (`none plain office condo hotel mall small garden`), `parapet`, `surface`, `holes`, `keep: [[x, y, radius]]` (leave free for your own things), `beacons`.

Single things, all `(x, y, h, ...)` with h the deck: `coolingTower(x,y,h,r)` `coolingCell(x,y,h,size)` `chiller` `tank(x,y,h,r,H)` `plantRoom(x,y,h,{L,W,H,a})` `liftOverrun` `stairHut` `helipad(x,y,h,r)` `mast(x,y,h,H)` `dish(x,y,h,r)` `gondola` `tree palm shrub` `beacon(x,y,h)` `lamp(x,y,h,{color,size,power})`; along points: `duct(points,h,{w,h})` `pipes` `fence(points,h,{glass})` `bulbs(a,b)`; over an outline: `solar(outline,h,{a})` `skylight` `garden(outline,h,{trees,shrubs})`; `poolDeck(x,y,h,{L,W,a})`.

## Signs, screens, light

```js
k.sign({ text: 'NOODLE BAR', th: 'ก๋วยเตี๋ยว', wall: [p, q], t: .5, h: 4.5, w: 5, high: 1.2, style: 'lightbox', bg: 0x8f1420, color: 0xffffff });
// import { SHOPS } from './sign.js' for the 48 ready-made shops
k.sign({ shop: SHOPS[3], side: true, wall: [p, q], t: .1, h: 4, w: 1.5, high: 1.1 });   // standing out from the wall
k.letters({ text: 'GAYSORN', at: [x, y, h], face: 180, w: 20, high: 2.6, color: 0xfff0d0 });  // on a frame on the roof
k.screen({ wall: [p, q], h: 12, w: 22, high: 13, power: 1 });   // or path: [...] for curved ones; lights its surroundings
k.glow(x, y, radius, color, power);                             // light on the ground
k.wash(p, q, h, high, { step: 4, out: .3, power: 1, color, down });   // floodlights on the wall p -> q, one beam every step metres
```

Shop windows and lobbies light the pavement in front of them by themselves (street storeys `shop mixed arcade lobby`).

Sign styles: `painted lightbox letters neon ticker`. Invented brands only; a building's own name in plain lettering is fine. The atlas is shared: repeat texts where you can, and leave `px` alone.

## Your own geometry

```js
k.solid((b) => b.at(east, north, a, height).ink(0xeeeeea, k.H.white).box(0, 0, 0, 12, .4, 3));  // Build kit, merged per block
const bollard = k.prop('bollard', (b) => b.ink(0x222222, k.H.steel).loft([[.1, 0], [.1, .9]], 8), { range: 200 });
bollard(x, y, 0, { a: 0 });
k.part('parasol', x, y, h, { color: 0xffffff });   // any part from parts.js
```

`k.H`: `plain gold glass white tile metal stone lamp steel grille led water bars fan wire concrete mirror cloth sheet solar deck pipe leaves pane neon`. Parts inked `0xffffff` take the copy's colour. `k.U`: `rect circle arc inset box cut rnd` and other plan geometry.

## Cost

- A wall is 2 triangles per edge, whatever its style. All walls of a block are one draw call.
- All nine blocks as they stand (990 buildings): 0.1 M triangles of walls and solids, 0.4 to 1 M of parts near the eye, 30 to 90 draw calls.
- Relief and roof parts are shared pools: a new kind of part costs one draw call, a copy only its triangles, and only within its range.
- `k.solid` is always drawn at full detail and casts shadows: keep a building under about 5,000 triangles, a block under 60,000. Use `k.prop` for anything repeated more than ten times.
- Heavy work belongs in `k.step(() => ...)` or a `function*`; `tower`, `sign` and friends are cheap enough to call directly.

## Advice

1. Measure heights from a slanted satellite photo, not from `h`. (The comments in the block files that name `plan/` mean such working pictures; they are not part of this repository.)
2. Get the silhouette and the colour right first, then bay and floor, then what stands out, then the roof.
3. Two or three styles on one building (base, shaft, crown) say more than one perfect style.
4. Night: `lit` between .6 and 1.3. If everything glows, nothing does.
5. Real buildings are dirty. Leave `dirt` alone unless the building is new.
