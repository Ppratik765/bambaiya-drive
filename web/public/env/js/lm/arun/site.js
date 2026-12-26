// Where the temple stands and how its plan is turned.
export const at = [-4517.1, -120]; // the great prang, plan metres
export const TURN = 0.3194; // the temple's long axis, counter-clockwise from east
const c = Math.cos(TURN),
  s = Math.sin(TURN);
// plan metres -> the site's own frame: x along the long axis towards the river, z to the south
export const loc = (e, n) => [(e - at[0]) * c + (n - at[1]) * s, (e - at[0]) * s - (n - at[1]) * c];
// and back to the world: x east, z south
export const world = (x, z) => [at[0] + x * c + z * s, -at[1] - x * s + z * c];
