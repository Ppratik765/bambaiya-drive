// Outlines (plan metres, east and north) whose generated buildings and trees make way for the models here. Read by the workers: numbers only.
import { EDGE, ring } from './places.js';
import { R } from './plan.js';
export default [EDGE, ring(R + 24, 48)];
