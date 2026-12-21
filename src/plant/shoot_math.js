// Port of plant/shoot_math.ls.
import * as L from '../lambda/core.js';

// Keep shoot workers independent of the scene and primitive libraries.
// Match mesh.unit's zero-length handling and the camera's component order.
export const ZERO = [0.0, 0.0, 0.0];

export function cross(a, b) {
  return [a?.[1] * b?.[2] - a?.[2] * b?.[1], a?.[2] * b?.[0] - a?.[0] * b?.[2], a?.[0] * b?.[1] - a?.[1] * b?.[0]];
}

export function norm(a) {
  return Math.sqrt(a?.[0] * a?.[0] + a?.[1] * a?.[1] + a?.[2] * a?.[2]);
}

export function unit(a) {
  const d = norm(a);
  if (d === 0) {
    return ZERO;
  } else {
    return L.mul(a, 1.0 / d);
  }
}
