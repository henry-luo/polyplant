// Port of home_flora/growth.ls. Stage D. A blade is a stiff lamina on a
// compliant joint. Use the Stage C curvature as its rest shape. Contact
// forces only rotate the whole assembly.
import { add, sub, mul, div, max, min, sum, range } from '../lambda/core.js';

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sq = (x) => x * x;
export const radius = (a, n) => Math.sqrt(sq(dot(a.w, n)) + sq(dot(a.h, n)) + sq(dot(a.l, n)));
const root = (a) => [a.m[12], a.m[13], a.m[14]];

// The extremum on an ellipsoid in direction n gives both its support
// distance and the lever arm for rotation around the attachment.
function arm(a, n) {
  const extent = radius(a, n);
  const r = add(sub(a.c, root(a)), div(add(add(mul(a.w, dot(a.w, n)), mul(a.h, dot(a.h, n))), mul(a.l, dot(a.l, n))), extent + 1e-12));
  const pitch = dot(r, a.z) * dot(n, a.n) - dot(r, a.n) * dot(n, a.z);
  const yaw = r[2] * n[0] - r[0] * n[2];
  return [pitch, yaw];
}
// Freeze the least penetrating plane in the mature rest frame. Its signed
// order persists even when the centres approach one another during growth.
// Tangential sliding costs nothing. The two gradients are in mm/radian.
export function joint(a, b) {
  const d = sub(b.c, a.c);
  const span = a.length + b.length;
  const distance = Math.sqrt(dot(d, d));
  const dir = distance < 1e-9 ? a.n : div(d, distance);
  const roots = sub(root(b), root(a));
  // A projected interval first meets its neighbour when the scaled radii
  // cover the gap between their moving centres. Wait for the last axis.
  const planes = [a.n, b.n, a.x, b.x, a.z, b.z, dir]
    .map((n) => {
      const side = dot(d, n), gap = Math.abs(side) - radius(a, n) - radius(b, n);
      const base = dot(roots, n), rest = Math.abs(side) - gap + 0.055 * span;
      return { n: side < 0 ? mul(-1.0, n) : n, gap, start: Math.abs(base) / (Math.abs(base) + rest - (base < 0 ? -side : side) + 1e-9) };
    })
    .sort((p, q) => q.gap - p.gap);
  const plane = planes[0];
  if (plane.gap > 0.055 * span) return [];
  // In a spiral, preserve the vertical order at insertion even if the tips
  // of two almost parallel neighbours have already crossed.
  const ranked = Math.abs(roots[0]) + Math.abs(roots[2]) < 0.0001 && Math.abs(roots[1]) > 0.0001 && dot(a.z, b.z) > 0.78 && Math.abs(plane.n[1]) > 0.6;
  const inverted = ranked && dot(roots, plane.n) < 0;
  const n = inverted ? mul(plane.n, -1.0) : plane.n;
  const u = arm(a, n), v = arm(b, mul(n, -1.0));
  const norm2 = sq(u[0]) + sq(u[1]) + sq(v[0]) + sq(v[1]) + sq(0.08 * span);
  const base = dot(roots, n);
  const depth = 0.024 * span - plane.gap + (inverted ? 2.0 * dot(d, plane.n) : 0.0);
  const c = { base, start: max(planes.map((p) => p.start)), depth, inv: 1.0 / norm2 };
  return [{ ...c, i: a.i, j: b.i, u, v }, { ...c, i: b.i, j: a.i, u: v, v: u }];
}

// Scale about each insertion. Divide the signed separation by the current
// scale so the torque stays in angular units.
function relax(links, angles, i, size, stiff, limitAngle) {
  const a = angles[i];
  const closure = (1.0 - size) * 0.19;
  const impulses = [];
  for (const c of links) {
    const b = angles[c.j];
    const overlap = c.depth - c.base * (1.0 / size - 1.0) + c.u[0] * (a[0] + closure) + c.u[1] * a[1] + c.v[0] * (b[0] + closure) + c.v[1] * b[1];
    if (size >= c.start && overlap > 0.0) impulses.push(mul(c.u, overlap * c.inv));
  }
  const step = 0.76 / max(1.0, impulses.length * 0.54);
  const delta = [0, 1].map((k) => a[k] * (1.0 - stiff) - step * sum([0.0, ...impulses.map((p) => p[k])]));
  const r = Math.sqrt(sq(delta[0]) + sq(delta[1]));
  return r > limitAngle ? mul(delta, limitAngle / r) : delta;
}
function advance(graph, angles, sizes, k, stiff, limitAngle) {
  for (; k < sizes.length; k++) {
    const size = sizes[k];
    angles = graph.map((links, i) => (links.length === 0 ? angles[i] : relax(links, angles, i, size, stiff, limitAngle)));
  }
  return angles;
}
// Fixed Jacobi schedule. Each blade sees the same snapshot of its neighbours.
export const SIZES = [0.24, 0.48, 0.72, 0.88, 0.96, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0];
export function solve(n, edges, flexible, sizes = SIZES) {
  const sets = {};
  for (const e of edges) (sets[String(e.i)] ??= []).push(e);
  const graph = range(0, n - 1).map((i) => sets[String(i)] ?? []);
  const initial = range(0, n - 1).map(() => [0.0, 0.0]);
  return advance(graph, initial, sizes, 0, flexible ? 0.036 : 0.08, flexible ? 0.21 : 0.13);
}

const BLOOM = [0.24, 0.48, 0.72, 0.88, 1.0, 1.0];
// Rotational symmetry reduces a whorl to one sector. At each size, compare
// the growing half-width with the half chord at the belly of the petal.
// Shingle in one direction around the entire seam, including the last pair.
function seam(row, width, reach, tip, angles, k) {
  for (; ; k++) {
    const size = BLOOM[k];
    const angle = angles[0];
    const pitch = row[5] + (1.0 - size) * 0.39 - angles[1];
    const tipRadius = row[1] + size * (tip[1] * Math.cos(pitch) - tip[0] * Math.sin(pitch));
    const inward = max(0.0, (0.16 * width * size - tipRadius) / (size * row[3]));
    const relief = min(0.28, angles[1] * 0.87 + 0.72 * inward);
    const radiusAt = row[1] + size * reach * max(0.0, Math.cos(pitch));
    const space = radiusAt * Math.sin(Math.PI / row[0]);
    const extent = width * size * Math.cos(angle);
    const pressure = max(0.0, 1.0 - space / (extent + 1e-9));
    const room = min(1.0, max(0.0, 1.55 - (4.0 * tip[0]) / row[3]));
    const next = [angle * 0.48 + 0.52 * min(0.23, pressure * 0.66) * room, relief];
    if (k + 1 === BLOOM.length) return next;
    angles = next;
  }
}
// Rotate the scaled blade about its own longitudinal axis. Normalise
// before mixing columns so non-uniform scale cannot introduce shear.
export function roll(m, angle) {
  const x = [m[0], m[1], m[2]], y = [m[4], m[5], m[6]];
  const ratio = Math.sqrt(dot(x, x) / dot(y, y));
  const c = Math.cos(angle), s = Math.sin(angle);
  return [...add(mul(x, c), mul(y, s * ratio)), 0.0, ...sub(mul(y, c), mul(x, s / ratio)), 0.0, ...m.slice(8, 16)];
}
export function whorl(row, mesh, rows) {
  const cols = Math.trunc(mesh.positions.length / (3 * (rows + 1)));
  const lo = 3 * cols * Math.trunc(rows / 2);
  const hi = lo + 3 * (cols - 1);
  const width = (mesh.positions[hi] - mesh.positions[lo]) * 0.5 * row[4];
  const reach = mesh.positions[lo + 3 * Math.trunc(cols / 2) + 2] * row[3];
  const end = 3 * (rows * cols + Math.trunc(cols / 2));
  const tip = [mesh.positions[end + 1] * row[3], mesh.positions[end + 2] * row[3]];
  return seam(row, width, reach, tip, [0.0, 0.0], 0);
}

// A rolled guard winds around +Y. Its neighbours limit independent opening
// while it has an overlapping angular span. Leave the sculpted seam intact.
export function guard(n, f, opening, k = 0, freedom = 1.0) {
  for (; ; k++) {
    const size = BLOOM[k];
    const unroll = size * opening * (1.0 - f) ** 1.35;
    const width = (size * 0.86 * (1.0 + 0.56 * f)) / (1.0 + 0.26 * unroll);
    const overlap = max(0.0, 1.0 - Math.PI / (width * n));
    const next = 0.45 * freedom + 0.55 / (1.0 + 6.0 * overlap);
    if (k + 1 === BLOOM.length) return next;
    freedom = next;
  }
}
