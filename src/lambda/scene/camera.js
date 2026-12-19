// Port of the vector algebra in Lambda's lmd/package/scene/camera.ls.
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const subtract = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const times = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const unit = (a) => times(a, 1.0 / Math.sqrt(dot(a, a)));
export const rotate = (v, axis, angle) =>
  add(add(times(v, Math.cos(angle)), times(cross(axis, v), Math.sin(angle))), times(axis, dot(axis, v) * (1 - Math.cos(angle))));
