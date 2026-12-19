// Port of home_flora/tree_crop.ls. A bearing shoot keeps its original
// identity through bud, flower and fruit stages. Meshes here are in units of
// one mature fruit diameter.
import * as g from './geometry.js';
import * as m from '../botany/mesh.js';
import * as groups from '../plant2/groups.js';
import { add, sub, mul, max, min, range, argmax } from '../lambda/core.js';

export const tree = (sp) => sp.kind === 'tree' && groups.edible(sp);
export const trunk = (id) => [877, 878, 899].includes(id);

// Draw from the outside of each section of the canopy. A fixed stride
// through the foliage can repeatedly land inside dense sprays of leaves.
export function exposed(model, pool, limit) {
  const f = model.structure.leafFrames;
  const stride = max(1, Math.trunc(Math.ceil(pool.length / limit)));
  return range(0, pool.length - 1).filter((k) => k % stride === 0).map((k) => {
    const candidates = pool.slice(k, min(k + stride, pool.length));
    const scores = candidates.map((i) => { const j = i * 11; return f[j + 1] ** 2 + f[j + 3] ** 2 - 0.073 * f[j + 2] ** 2; });
    const idx = candidates[argmax(scores)];
    return Math.trunc(f[idx * 11]);
  });
}

// Jackfruit, chempedak and jaboticaba flower on old wood. Read the
// actual trunk rings so the peduncles follow taper, lean and fluting.
export function supports(model, slots) {
  const mesh = model.groups[0].mesh;
  const grid = model.structure.lodGrids;
  const n = min(slots.length, model.id === 899 ? 94 : 14);
  const offset = g.random(model.settings.seed);
  return range(0, n - 1).map((i) => {
    const t = 0.11 + 0.41 * (i + 0.33) / n;
    const row = Math.trunc(Math.floor(grid[0] * t)), col = Math.trunc(Math.floor(grid[1] * ((offset + 0.618034 * i) % 1.0)));
    const j = (row * (grid[1] + 1) + col) * 3, p = mesh.positions.slice(j, j + 3), normal = mesh.normals.slice(j, j + 3);
    return { slot: slots[i], base: sub(p, mul(normal, 0.009)), angle: Math.atan2(normal[0], normal[2]), rig: [0, row / grid[0]] };
  });
}

// Move the packed positions and normals together. Computing a single
// transform for the entire bunch avoids thousands of per-fruit checks.
// Lambda's matmul sums each cell from zero, in order.
export function moved(mesh, at, a, tilt, size, tone) {
  const rot = g.pose(m.ZERO, a, tilt);
  const n = mesh.positions.length;
  const positions = new Array(n), normals = new Array(n);
  for (let i = 0; i < n; i += 3) {
    const x = mesh.positions[i], y = mesh.positions[i + 1], z = mesh.positions[i + 2];
    const u = mesh.normals[i], v = mesh.normals[i + 1], w = mesh.normals[i + 2];
    for (let c = 0; c < 3; c++) {
      positions[i + c] = (0 + x * rot[c] + y * rot[4 + c] + z * rot[8 + c]) * size + at[c];
      normals[i + c] = 0 + u * rot[c] + v * rot[4 + c] + w * rot[8 + c];
    }
  }
  return { ...mesh, positions, normals, colors: mul(mesh.colors, tone) };
}
export const count = (id) => ([94, 1331].includes(id) ? 14 : [880, 881, 882, 886].includes(id) ? 8
  : [19, 899].includes(id) ? 5 : [133, 887, 888, 889, 891].includes(id) ? 3 : 1);

export function suspended(unit, id, q) {
  const n = count(id);
  const stem = [0.145, 0.202, 0.026];
  const bunch = n > 1;
  const along = [94, 1331].includes(id);
  const length = id === 899 ? 0.43 : along ? 10.5 : id === 133 ? 3.66
    : bunch ? 3.15 : trunk(id) ? 0.84 : id === 879 ? 1.19 : 0.52;
  const width = id === 899 ? 0.77 : along ? 0.58 : 0.89;
  const r = trunk(id) || q.diameter > 0.15 ? 0.067 : 0.038;
  const axis = g.tube([m.ZERO, mul(m.UP, length)], [r, r * 0.66], 5, stem);
  const heads = range(0, n - 1).flatMap((i) => {
    const a = m.TURN * i, w = along ? 0.19 : 0.46;
    const u = bunch ? w + (1 - w) * (i + 1) / n : 1.0, top = mul(m.UP, length * u);
    const end = bunch ? add(top, g.radial(a, width * (0.68 + 0.38 * g.random(i)), 0.35)) : top;
    return [...(bunch ? [g.tube([top, end], [r * 0.71, r * 0.42], 4, stem)] : []),
      moved(unit, end, a, bunch ? -0.21 : trunk(id) ? -0.51 : 0.0,
        bunch ? 0.88 + 0.19 * g.random(i + 9) : 1.0, bunch ? 0.78 + 0.26 * g.random(i + 17) : 1.0)];
  });
  const core = m.merge([axis, ...heads]);
  return { ...core, reach: length, extent: along ? 6.3 : bunch ? 2.48 : 1.2 };
}
