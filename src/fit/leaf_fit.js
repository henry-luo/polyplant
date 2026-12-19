// Port of home_flora/tools/leaf_fit.hpp. Batched broad phase for
// contact.js. Return trial indices, never rounded matrices. The caller
// applies the same two proposals and performs grounding and deformation.
// Stage D returns angles for the same poses.
import { Vec, Box, Frame } from './vec.js';

const sq = (x) => x * x;
export const divide = (p, d) => new Vec(p.x / d, p.y / d, p.z / d);
const clamp = (v, lo, hi) => (v < lo ? lo : hi < v ? hi : v);
const lesser = (a, b) => (b < a ? b : a);
const greater = (a, b) => (a < b ? b : a);
const radius = (a, n) => Math.sqrt(sq(a.w.dot(n)) + sq(a.h.dot(n)) + sq(a.l.dot(n)));
const byCenter = (bodies) => (i, j) => (bodies[i].center.x < bodies[j].center.x ? -1 : bodies[j].center.x < bodies[i].center.x ? 1 : 0);
const iota = (n) => Array.from({ length: n }, (_, i) => i);

function emptyBody() {
  const z = new Vec();
  return { pose: new Frame(), profile: { slope: 0, mid: 0, half: 0 }, center: z, w: z, h: z, l: z, x: z, n: z, z, thickness: 0, length: 0, bend: 0, box: new Box(), stem: false };
}
function blade(m, f, spec, bend) {
  const a = emptyBody();
  a.pose = m; a.profile = f; a.bend = bend;
  const sy = m.y.length(), sz = m.z.length(), slope = f.slope + 1.1 * bend;
  a.length = spec.length * sz;
  const along = m.z.add(m.y.mul(slope)), normal = m.y.sub(m.z.mul(slope * sy * sy / (sz * sz)));
  a.z = divide(along, along.length());
  a.x = divide(m.x, m.x.length());
  a.n = divide(normal, normal.length());
  a.center = m.o.add(m.z.mul(spec.length * 0.552)).add(m.y.mul(f.mid + bend * 0.3047 * spec.length));
  a.w = m.x.mul(spec.width * 0.49);
  a.h = normal.mul(f.half * sy / normal.length());
  a.l = a.z.mul(a.length * 0.454);
  a.thickness = radius(a, a.n);
  const extent = (k) => Math.sqrt(sq(a.w.at(k)) + sq(a.h.at(k)) + sq(a.l.at(k))) + 0.055 * a.length;
  const e = new Vec(extent(0), extent(1), extent(2));
  a.box = new Box(a.center.sub(e), a.center.add(e));
  return a;
}
function penetration(a, b) {
  if (b.stem) {
    const d = b.pose.o.sub(a.center), span = b.pose.z.sub(b.pose.o);
    const local = (v) => new Vec(v.dot(a.x) / (a.w.length() + b.thickness), v.dot(a.n) / (a.h.length() + b.thickness),
      v.dot(a.z) / (a.l.length() + b.thickness));
    const x = local(d), v = local(span);
    const t = clamp(-x.dot(v) / (v.dot(v) + 1e-9), 0, 1);
    return (1 - x.add(v.mul(t)).length()) * (a.h.length() + b.thickness);
  }
  const d = b.center.sub(a.center);
  let depth = a.thickness + radius(b, a.n) - Math.abs(d.dot(a.n));
  if (depth <= 0) return 0;
  depth = lesser(depth, b.thickness + radius(a, b.n) - Math.abs(d.dot(b.n)));
  if (depth <= 0) return 0;
  for (const axis of [divide(d, d.length() + 1e-9), a.x, b.x, a.z, b.z]) {
    depth = lesser(depth, radius(a, axis) + radius(b, axis) - Math.abs(d.dot(axis)));
    if (depth <= 0) return 0;
  }
  return depth;
}
function propose(a, spec, pitch, yaw, bend) {
  const m = a.pose;
  const ratio = m.y.length() / m.z.length();
  const f = Math.abs(ratio - 1) < 1e-12 ? 1 : ratio;
  const c = Math.cos(pitch), s = Math.sin(pitch), u = Math.cos(yaw), v = Math.sin(yaw);
  const turn = (p) => new Vec(u * p.x + v * p.z, p.y, -v * p.x + u * p.z);
  return blade(new Frame(turn(m.x), turn(m.y.mul(c).sub(m.z.mul(s * f))), turn(m.z.mul(c).add(m.y.mul(s / f))), m.o), a.profile, spec, bend);
}
// Returns [choice, body] where body is the chosen proposal (or null).
function relax(a, near, spec, factor) {
  const cost = (b) => {
    let sum = 0;
    for (const item of near) {
      const d = penetration(b, item);
      if (d > 0) sum += d * (d + 0.028 * b.length);
    }
    return sum;
  };
  const prior = cost(a), turn = 0.000045 * sq(a.length), bend = 0.00036 * sq(a.length);
  if (prior <= turn) return [0, null];
  const t = spec.step * factor;
  let best = prior, choice = 0, out = null;
  const test = (ordinal, x, y, z) => {
    const b = propose(a, spec, x, y, z);
    if (x + z - a.bend < 0 && b.center.y + b.z.y * b.length * 0.45 <= 0.075 * b.length) return;
    const score = cost(b) + (z !== a.bend ? bend : turn);
    if (score < best) { best = score; out = b; choice = ordinal; }
  };
  test(1, t, 0, a.bend); test(2, -t, 0, a.bend); test(3, 0, t, a.bend); test(4, 0, -t, a.bend);
  if (spec.flexible && prior > bend && a.bend === 0) {
    test(5, t * 0.34, 0, 0.105); test(6, -t * 0.34, 0, -0.105);
  }
  return [choice, out];
}
// Stage D, using the grounded rest poses from contact.js. Iterate links in
// the same order as growth.joint, including the reverse link for each pair.
function arm(a, n) {
  const r = a.center.sub(a.pose.o).add(divide(a.w.mul(a.w.dot(n)).add(a.h.mul(a.h.dot(n))).add(a.l.mul(a.l.dot(n))), radius(a, n) + 1e-12));
  return { x: r.dot(a.z) * n.dot(a.n) - r.dot(a.n) * n.dot(a.z), y: r.z * n.x - r.x * n.z };
}
export function grow(input) {
  const length = input.number(), width = input.number();
  const spec = { length, width, step: 0, flexible: input.count(1) !== 0 };
  const steps = input.count(100);
  const sizes = [];
  for (let k = 0; k < steps; k++) sizes.push(input.number());
  const count = input.count(10000);
  const bodies = [];
  for (let i = 0; i < count; i++) {
    const f = { slope: input.number(), mid: input.number(), half: input.number() };
    const bend = input.number();
    bodies.push(blade(input.pose(), f, spec, bend));
  }
  const order = iota(count).sort(byCenter(bodies));
  const graph = bodies.map(() => []);
  for (let i = 0; i < count; i++) for (const j of order) {
    const a = bodies[i], b = bodies[j];
    if (j <= i || !a.box.meets(b.box)) continue;
    const d = b.center.sub(a.center), roots = b.pose.o.sub(a.pose.o);
    let n = new Vec();
    const span = a.length + b.length;
    let gap = -1e30, start = 0;
    const dir = d.length() < 1e-9 ? a.n : divide(d, d.length());
    for (const axis of [a.n, b.n, a.x, b.x, a.z, b.z, dir]) {
      const side = d.dot(axis), base = roots.dot(axis);
      const g = Math.abs(side) - radius(a, axis) - radius(b, axis);
      if (g > gap) { gap = g; n = side < 0 ? axis.mul(-1) : axis; }
      const rest = Math.abs(side) - g + 0.055 * span;
      start = greater(start, Math.abs(base) / (Math.abs(base) + rest - (base < 0 ? -side : side) + 1e-9));
    }
    if (gap > 0.055 * span) continue;
    const flip = Math.abs(roots.x) + Math.abs(roots.z) < 0.0001 && Math.abs(roots.y) > 0.0001 &&
      a.z.dot(b.z) > 0.78 && Math.abs(n.y) > 0.6 && roots.dot(n) < 0;
    const depth = 0.024 * span - gap + (flip ? 2 * d.dot(n) : 0);
    if (flip) n = n.mul(-1);
    const u = arm(a, n), v = arm(b, n.mul(-1));
    const inv = 1 / (sq(u.x) + sq(u.y) + sq(v.x) + sq(v.y) + sq(0.08 * span));
    const base = roots.dot(n);
    graph[i].push({ j, u, v, base, start, depth, inv });
    graph[j].push({ j: i, u: v, v: u, base, start, depth, inv });
  }
  let angles = bodies.map(() => ({ x: 0, y: 0 }));
  const stiff = spec.flexible ? 0.036 : 0.08, limit = spec.flexible ? 0.21 : 0.13;
  for (const size of sizes) {
    const closure = (1 - size) * 0.19;
    const next = new Array(count);
    for (let i = 0; i < count; i++) {
      const a = angles[i];
      let dx = 0, dy = 0, hits = 0;
      for (const e of graph[i]) {
        const b = angles[e.j];
        const overlap = e.depth - e.base * (1 / size - 1) +
          e.u.x * (a.x + closure) + e.u.y * a.y + e.v.x * (b.x + closure) + e.v.y * b.y;
        if (size < e.start || overlap <= 0) continue;
        hits++;
        dx += e.u.x * (overlap * e.inv);
        dy += e.u.y * (overlap * e.inv);
      }
      const step = 0.76 / greater(1, hits * 0.54);
      const qx = a.x * (1 - stiff) - step * dx, qy = a.y * (1 - stiff) - step * dy;
      const r = Math.sqrt(sq(qx) + sq(qy));
      next[i] = r > limit ? { x: qx * (limit / r), y: qy * (limit / r) } : { x: qx, y: qy };
    }
    angles = next;
  }
  return angles.map((a) => [a.x, a.y]);
}
// Contact-site Jacobi iterations for dense flower clusters. Preserve the
// sorted neighbour order and recompute the graph between passes.
export function sites(input) {
  const count = input.count(20000);
  let centers = [], pos = [];
  const radii = [];
  for (let i = 0; i < count; i++) { centers.push(input.point()); radii.push(input.number()); }
  for (const factor of [1, 0.34]) {
    const order = iota(count).sort((i, j) => (centers[i].x < centers[j].x ? -1 : centers[j].x < centers[i].x ? 1 : 0));
    const graph = centers.map(() => []);
    for (let i = 0; i < count; i++) for (const j of order) {
      const span = radii[i] * factor + radii[j] * factor;
      const d = centers[i].sub(centers[j]);
      if (Math.abs(d.x) >= 1.28 * span) continue;
      const distance = d.length();
      if (distance > 1e-6 && distance < 1.28 * span) graph[i].push({ j, n: divide(d, distance), span });
    }
    pos = centers.slice();
    for (const size of [0.30, 0.58, 0.82, 1, 1, 1]) {
      const next = new Array(count);
      for (let i = 0; i < count; i++) {
        let total = new Vec();
        let hits = 0;
        for (const edge of graph[i]) {
          const overlap = edge.span * size - pos[i].sub(pos[edge.j]).dot(edge.n);
          if (overlap > 0) { total = total.add(edge.n.mul(overlap)); hits++; }
        }
        const d = pos[i].sub(centers[i]).mul(0.93).add(total.mul(0.43 / greater(1, 0.42 * hits)));
        next[i] = centers[i].add(d.mul(lesser(1, radii[i] * factor * 0.28 / (d.length() + 1e-8))));
      }
      pos = next;
    }
    centers = pos;
  }
  return pos.map((p) => [p.x, p.y, p.z]);
}
export function solve(input) {
  const spec = { length: input.number(), width: input.number(), step: input.number(), flexible: input.count(1) !== 0 };
  const count = input.count(100000);
  let bodies = [];
  for (let i = 0; i < count; i++) {
    const f = { slope: input.number(), mid: input.number(), half: input.number() };
    bodies.push(blade(input.pose(), f, spec, 0));
  }
  const stems = input.count(100000);
  for (let i = 0; i < stems; i++) {
    const b = emptyBody();
    const p = input.point(), q = input.point();
    b.stem = true; b.thickness = input.number(); b.center = p.add(q).mul(0.5);
    b.pose = new Frame(new Vec(), new Vec(), q, p);
    const pad = new Vec(b.thickness, b.thickness, b.thickness);
    b.box.add(p); b.box.add(q);
    b.box = new Box(b.box.lo.sub(pad), b.box.hi.add(pad));
    bodies.push(b);
  }
  const picks = new Array(count).fill(0);
  for (const factor of [1.0, 0.52]) {
    const order = iota(bodies.length).sort(byCenter(bodies));
    const next = bodies.slice();
    for (let i = 0; i < count; i++) {
      const near = [];
      const a = bodies[i].box;
      for (const j of order) {
        const b = bodies[j].box;
        if (i !== j && b.lo.x < a.hi.x && b.hi.x > a.lo.x && b.lo.y < a.hi.y && b.hi.y > a.lo.y &&
          b.lo.z < a.hi.z && b.hi.z > a.lo.z) near.push(bodies[j]);
      }
      const [choice, out] = relax(bodies[i], near, spec, factor);
      if (out) next[i] = out;
      picks[i] = picks[i] * 10 + choice;
    }
    bodies = next;
  }
  return picks;
}
