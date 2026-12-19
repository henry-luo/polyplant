// Port of plant2/junction.ls: TreeGen junction.js. Interpolate the actual
// trunk triangles, wrapping the seam for sampling and unwrapping it for the
// projected bark UV.
import * as v from '../lambda/scene/camera.js';
import * as m from '../botany/mesh.js';
import { add, sub, mul } from '../lambda/core.js';

export function smooth(x, low, high) {
  const t = Math.min(1.0, Math.max(0.0, (x - low) / (high - low)));
  return t * t * (3 - 2 * t);
}
export function surface(trunk, row, column) {
  const sides = trunk.sides;
  const turns = Math.floor(column / sides);
  const col = column - sides * turns;
  const i = Math.trunc(Math.floor(row)), j = Math.trunc(Math.floor(col));
  const x = col - j, y = row - i;
  const k = i * (sides + 1) + j;
  const a = trunk.pts[k], b = trunk.pts[k + (x > y ? 1 : sides + 1)], c = trunk.pts[k + sides + 2];
  const f = 1 - Math.max(x, y), g = Math.abs(x - y), h = Math.min(x, y);
  return m.vertex(add(add(mul(a.p, f), mul(b.p, g)), mul(c.p, h)), m.unit(add(add(mul(a.n, f), mul(b.n, g)), mul(c.n, h))),
    add(add(mul(a.c, f), mul(b.c, g)), mul(c.c, h)),
    a.uv[0] * f + b.uv[0] * g + c.uv[0] * h + turns * trunk.loops, a.uv[1] * f + b.uv[1] * g + c.uv[1] * h);
}
function locate(parent, path, t, radius) {
  const row = t * parent.rows;
  const i = Math.max(1, Math.min(parent.rows - 1, Math.trunc(Math.floor(row + 0.5))));
  const delta = sub(parent.path[i + 1], parent.path[i - 1]);
  const tangent = m.unit(delta);
  const rays = [0, 1, 2, 3].map((j) => sub(parent.pts[i * (parent.sides + 1) + Math.trunc(Math.floor((j * parent.sides) / 4 + 0.5))].p, parent.path[i]));
  const r = rays.reduce((s, x) => s + m.norm(x), 0) * 0.25;
  let free = null;
  for (let k = 1; k <= Math.trunc(Math.floor((path.length - 1) * 0.6)); k++) {
    const d = sub(path[k], path[0]);
    const out = sub(d, mul(tangent, v.dot(tangent, d)));
    if (m.norm(out) >= r + 1.3 * radius) { free = { k, d: m.unit(d), out: m.unit(out) }; break; }
  }
  if (free == null || radius > 0.95 * r || radius < 0.06 * r || r < 1e-7) return null;
  const q = free;
  const sine = v.dot(q.d, q.out);
  const pitch = m.norm(delta) * 0.5;
  const rise = v.dot(q.d, tangent) / sine;
  const center = row + (r * rise) / pitch;
  const x = m.unit(rays[0]);
  if (sine < 0.27 || center + (1.7 * radius) / (pitch * sine) >= parent.rows) return null;
  return { ...q, across: v.cross(tangent, q.out), angle: Math.atan2(v.dot(q.out, v.cross(tangent, x)), v.dot(q.out, x)),
    rise, r, pitch, row, center, tangent };
}
const clamp = (parent, x) => Math.min(parent.rows - 0.001, Math.max(0.0, x));
function column(parent, j, tip, mid) {
  const offset = sub(tip.p, mid);
  const vertical = v.dot(offset, j.tangent) - j.rise * v.dot(offset, j.out);
  const bend = Math.asin(Math.min(0.96, Math.max(-0.96, (1.47 * v.dot(offset, j.across)) / j.r)));
  const row = clamp(parent, j.center + (vertical * (vertical < 0 ? 1.68 : 1.38) - j.rise * j.r * (1 - Math.cos(bend))) / j.pitch);
  const base = surface(parent, row, ((j.angle + bend) * parent.sides) / (2 * Math.PI));
  const r = m.norm(offset), root = sub(base.p, mul(base.n, 0.09 * r));
  const d = mul(sub(tip.p, base.p), 0.57);
  const a = add(add(base.p, d), mul(base.n, 0.09 * r - v.dot(d, base.n)));
  const length = m.norm(sub(tip.p, root));
  return { tip, base, root, a, b: sub(tip.p, mul(j.d, Math.min(0.38 * length, 1.22 * r))), length };
}
function collar(parent, j, origin, c, t, height) {
  const f = 1 - t, w = smooth(t, 0.12, 0.93);
  const pt = add(add(add(mul(c.root, f * f * f), mul(c.a, 3 * t * f * f)), mul(c.b, 3 * t * t * f)), mul(c.tip.p, t * t * t));
  const offset = sub(pt, origin);
  const vertical = v.dot(offset, j.tangent) - j.rise * j.r, side = v.dot(offset, j.across);
  const roll = (m.norm(sub(pt, c.base.p)) * 0.31) / Math.max(0.001, Math.sqrt(side * side + vertical * vertical));
  const row = clamp(parent, j.row + (v.dot(offset, j.tangent) - roll * vertical) / j.pitch);
  const col = ((j.angle + Math.atan2(side, v.dot(offset, j.out)) - (roll * side) / j.r) * parent.sides) / (2 * Math.PI);
  const uv = surface(parent, row, col).uv;
  return { p: pt, n: m.unit(add(c.base.n, mul(sub(c.tip.n, c.base.n), w))), c: add(c.base.c, mul(sub(c.tip.c, c.base.c), w)),
    uv: [c.tip.uv[0], c.tip.uv[1] - (f * c.length) / height], joint: [...uv, 1 - smooth(t, 0.06, 0.55)] };
}
export function join(parent, b, path, pts, height) {
  const j = b.level === 1 && !b.noCollar && b.back == null && !(b.stem > 0) && b.fraction > 0.05 && b.fraction < 0.97
    ? locate(parent, path, b.fraction, b.radius) : null;
  if (j == null) return { pts, extra: 0 };
  const cols = b.sides + 1;
  const curves = Array.from({ length: b.sides + 1 }, (_, s) => column(parent, j, pts[j.k * cols + s], path[j.k]));
  const rows = j.k + 5;
  const out = [];
  for (let i = 0; i <= rows; i++)
    curves.forEach((c, s) => out.push({ ...collar(parent, j, path[0], c, i / rows, height), age: i < 5 ? 0.0 : pts[(i - 5) * cols + s].age }));
  return { extra: 5, pts: [...out, ...pts.slice((j.k + 1) * cols)] };
}
