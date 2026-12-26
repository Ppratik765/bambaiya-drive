// The hero district, Siam to Ploenchit: outline in metres (east, north). Inside it everything is modelled by js/hero/ instead of generated.
export const HERO = [
  [-262, -190],
  [-59, -190],
  [-37, -85],
  [510, -85],
  [491, -245],
  [1010, -245],
  [1010, -490],
  [1890, -490],
  [1890, 560],
  [-262, 560],
];
export function inHero(x, y) {
  let c = false;
  for (let i = 0, j = HERO.length - 1; i < HERO.length; j = i++) {
    const [a, b] = HERO[i],
      [p, q] = HERO[j];
    if (b > y !== q > y && x < ((p - a) * (y - b)) / (q - b) + a) c = !c;
  }
  return c;
}
