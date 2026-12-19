// Port of Lambda's lmd/package/scene/transform.ls. Matrices are column-major.
export const numeric = (v) => typeof v === 'number' && Math.abs(v) <= 3.4028234e38;
export const vector = (v, size) => Array.isArray(v) && v.length === size && v.every(numeric);

export const determinant = (m) =>
  m[0] * (m[5] * m[10] - m[9] * m[6]) - m[4] * (m[1] * m[10] - m[9] * m[2]) + m[8] * (m[1] * m[6] - m[5] * m[2]);

export function multiply(a, b) {
  const out = new Array(16);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
      out[c * 4 + r] = s;
    }
  return out;
}

export function inverse(m) {
  const d = determinant(m);
  const r = [
    (m[5] * m[10] - m[6] * m[9]) / d, (m[9] * m[2] - m[1] * m[10]) / d, (m[1] * m[6] - m[5] * m[2]) / d,
    (m[8] * m[6] - m[4] * m[10]) / d, (m[0] * m[10] - m[8] * m[2]) / d, (m[4] * m[2] - m[0] * m[6]) / d,
    (m[4] * m[9] - m[8] * m[5]) / d, (m[8] * m[1] - m[0] * m[9]) / d, (m[0] * m[5] - m[4] * m[1]) / d,
  ];
  return [
    r[0], r[1], r[2], 0.0, r[3], r[4], r[5], 0.0, r[6], r[7], r[8], 0.0,
    0.0 - (r[0] * m[12] + r[3] * m[13] + r[6] * m[14]),
    0.0 - (r[1] * m[12] + r[4] * m[13] + r[7] * m[14]),
    0.0 - (r[2] * m[12] + r[5] * m[13] + r[8] * m[14]),
    1.0,
  ];
}

export const point = (m, p) => [
  m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
  m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
  m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14],
];

export function points(m, coordinates) {
  const out = new Array(coordinates.length);
  for (let i = 0; i < coordinates.length; i += 3) {
    const x = coordinates[i], y = coordinates[i + 1], z = coordinates[i + 2];
    out[i] = m[0] * x + m[4] * y + m[8] * z + m[12];
    out[i + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
    out[i + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
  }
  return out;
}

export function bounds(m, lo, hi) {
  const L = [], H = [];
  for (let r = 0; r < 3; r++) {
    L.push(m[r] * (m[r] < 0 ? hi[0] : lo[0]) + m[4 + r] * (m[4 + r] < 0 ? hi[1] : lo[1]) + m[8 + r] * (m[8 + r] < 0 ? hi[2] : lo[2]) + m[12 + r]);
    H.push(m[r] * (m[r] < 0 ? lo[0] : hi[0]) + m[4 + r] * (m[4 + r] < 0 ? lo[1] : hi[1]) + m[8 + r] * (m[8 + r] < 0 ? lo[2] : hi[2]) + m[12 + r]);
  }
  return { lo: L, hi: H };
}

export const quaternion_axis_angle = (axis, angle) => [...axis.map((x) => x * Math.sin(angle / 2.0)), Math.cos(angle / 2.0)];
export const quaternion_multiply = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
export const quaternion_inverse = (q) => [0.0 - q[0], 0.0 - q[1], 0.0 - q[2], q[3]];
export function quaternion_normalize(q) {
  const length = Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]);
  return length > 0 ? [q[0] / length, q[1] / length, q[2] / length, q[3] / length] : [0.0, 0.0, 0.0, 1.0];
}
export function quaternion_from_matrix(m) {
  const scales = [0, 1, 2].map((c) => Math.sqrt(m[c * 4] * m[c * 4] + m[c * 4 + 1] * m[c * 4 + 1] + m[c * 4 + 2] * m[c * 4 + 2]));
  if (scales.some((s) => s === 0)) throw new Error('scene: singular rotation matrix');
  const sx = determinant(m) < 0 ? 0 - scales[0] : scales[0];
  const a = m[0] / sx, b = m[4] / scales[1], c = m[8] / scales[2];
  const d = m[1] / sx, e = m[5] / scales[1], f = m[9] / scales[2];
  const g = m[2] / sx, h = m[6] / scales[1], i = m[10] / scales[2];
  const trace = a + e + i;
  if (trace > 0) {
    const s = 0.5 / Math.sqrt(trace + 1);
    return [(h - f) * s, (c - g) * s, (d - b) * s, 0.25 / s];
  } else if (a > e && a > i) {
    const s = 2 * Math.sqrt(1 + a - e - i);
    return [0.25 * s, (b + d) / s, (c + g) / s, (h - f) / s];
  } else if (e > i) {
    const s = 2 * Math.sqrt(1 + e - a - i);
    return [(b + d) / s, 0.25 * s, (f + h) / s, (c - g) / s];
  }
  const s = 2 * Math.sqrt(1 + i - a - e);
  return [(c + g) / s, (f + h) / s, 0.25 * s, (d - b) / s];
}
export function quaternion_rotate(q, v) {
  const p = quaternion_multiply(quaternion_multiply(q, [v[0], v[1], v[2], 0.0]), quaternion_inverse(q));
  return [p[0], p[1], p[2]];
}
export function compose(position, q, scale) {
  const [x, y, z, w] = q;
  return [
    (1 - 2 * (y * y + z * z)) * scale[0], 2 * (x * y + w * z) * scale[0], 2 * (x * z - w * y) * scale[0], 0.0,
    2 * (x * y - w * z) * scale[1], (1 - 2 * (x * x + z * z)) * scale[1], 2 * (y * z + w * x) * scale[1], 0.0,
    2 * (x * z + w * y) * scale[2], 2 * (y * z - w * x) * scale[2], (1 - 2 * (x * x + y * y)) * scale[2], 0.0,
    position[0], position[1], position[2], 1.0,
  ];
}
