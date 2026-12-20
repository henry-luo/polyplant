// Port of home_flora/motion.ls. Radiant bends local vertices before applying
// the instance transform. Use one specimen space so the same point has
// exactly one displacement, including both sides of an attachment, in the
// colour and shadow passes.
import * as tr from '../lambda/scene/transform.js';
import * as s from '../lambda/scene/index.js';
import * as v from '../lambda/scene/camera.js';
import * as g from './geometry.js';
import { eq, sum, idiv, raise, error } from '../lambda/core.js';

const IDENTITY = g.pose([0, 0, 0], 0);
export function normals(m, values) {
  const x = m.slice(0, 3), y = m.slice(4, 7), z = m.slice(8, 11);
  const a = v.cross(y, z), b = v.cross(z, x), c = v.cross(x, y);
  const sign = v.dot(a, x) < 0 ? -1.0 : 1.0;
  const out = new Array(values.length - (values.length % 3));
  for (let j = 0; j <= idiv(values.length, 3) - 1; j++) {
    const k = j * 3, p = values[k], q = values[k + 1], r = values[k + 2];
    const n = [a[0] * p + b[0] * q + c[0] * r, a[1] * p + b[1] * q + c[1] * r, a[2] * p + b[2] * q + c[2] * r];
    const f = sign / Math.sqrt(v.dot(n, n) + 1e-32);
    out[k] = n[0] * f;
    out[k + 1] = n[1] * f;
    out[k + 2] = n[2] * f;
  }
  return out;
}
export function bind(part) {
  const m = part.mesh, poses = part.matrices;
  const count = idiv(m.positions.length, 3);
  if (poses.length === 1 && eq(poses[0], IDENTITY)) return part;
  return {
    ...part, slots: null, matrices: [IDENTITY], mesh: {
      positions: poses.flatMap((p) => tr.points(p, m.positions)),
      normals: poses.flatMap((p) => normals(p, m.normals)),
      indices: poses.flatMap((p, i) => m.indices.map((x) => x + i * count)),
      uvs: m.uvs != null ? poses.flatMap(() => m.uvs) : null,
      colors: poses.flatMap(() => m.colors),
    },
  };
}
export function plan(model, amount) {
  if (amount < 0 || amount > 1) raise(error('Wind must be between 0 and 1'));
  const h = model.bounds.max[1];
  const amplitude = amount * (model.succulent ? 0.001 : model.binding != null ? 0.003 : 0.015);
  const cost = sum(model.groups.filter((p) => p.slots != null || model.structure == null)
    .map((p) => p.matrices.length * idiv(p.mesh.positions.length, 3)));
  return { height: h, amplitude, phase: g.TAU * g.random(model.settings.seed ?? 0), flex: amount > 0 && h > 0 && cost <= 145000 };
}
export function clip(plan, ids, prefix = '') {
  if (plan.flex)
    return s.clip('breeze', ids.map((i) => s.track('flora-material-' + String(i) + '.wind-phase', [0.0, 6.0], [plan.phase, plan.phase + g.TAU])),
      { autoplay: true, duration: 6.0 });
  // Preserve instancing on large assemblies. Rotate the common root so
  // leaves cannot drift away from the stem or shear through the petals.
  const times = [];
  for (let j = 0; j <= 32; j++) times.push((j * 6) / 32);
  const samples = times.flatMap((t) => {
    const a = (t * g.TAU) / 6 + plan.phase;
    return tr.quaternion_axis_angle([0.0, 0.0, 1.0], plan.amplitude * (Math.sin(a) + 0.23 * Math.sin(2 * a)));
  });
  return s.clip(prefix + 'breeze', [s.track(prefix + 'flora-root.quaternion', times, samples, 'quaternion')], { autoplay: true, duration: 6.0 });
}
