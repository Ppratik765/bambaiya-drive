// The film camera's antialiasing forgets things that move by themselves faster, when their material says so; without it, nothing to do.
import * as engine from '../engine.js';
export const moving = engine.moving || ((m) => m);
// Street things are never seen in the river, so they live on a layer the mirror camera does not look at
export const ashore = (o) => {
  o.layers.set(1);
  engine.camera.layers.enable(1);
  return o;
};
