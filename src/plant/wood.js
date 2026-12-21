// Port of plant/wood.ls: TreeGen grow.js limb rings. Keep the original
// growth paths in the rig. curveRes changes tessellation after attachments
// have been determined. Site seating is outside this port.
import * as palms from './palms.js';
import * as m from '../botany/mesh.js';
import * as bark from './bark.js';
import * as v from '../lambda/scene/camera.js';
import * as axis from './axes.js';
import * as junction from './junction.js';
import * as peeling from './peeling.js';
import * as roots from './roots.js';
import { add, sub, mul, cumsum, raise, error } from '../lambda/core.js';

const truthy = (x) => x != null && x !== false && x !== '';
const unported = (what) => raise(error('Plant ' + what + ' are not ported'));

function transport(path, rows, acc, i, guide) {
  const delta = sub(path[Math.min(rows, i + 1)], path[Math.max(0, i - 1)]);
  const length2 = v.dot(delta, delta);
  const dir = length2 < 1e-12 ? m.UP : mul(delta, 1.0 / Math.sqrt(length2));
  const old = Math.abs(v.dot(acc.x, dir)) <= 0.98 ? acc.x : guide && Math.abs(dir[1]) > 0.9 ? [0.0, 0.0, 1.0] : m.UP;
  const projected = sub(old, mul(dir, v.dot(old, dir)));
  const span2 = v.dot(projected, projected);
  const x = span2 < 1e-12 ? [1.0, 0.0, 0.0] : mul(projected, 1.0 / Math.sqrt(span2));
  const d = i === 0 ? 0.0 : acc.d + m.norm(sub(path[i], path[i - 1]));
  acc.rings.push({ x, y: m.unit(v.cross(dir, x)), dir, d });
  return { x, d, rings: acc.rings };
}
// Every ring with the same side count uses this closed circle, including
// the duplicated UV seam. Leave phase and taper on the individual limb.
function circle(sides) {
  return Array.from({ length: sides + 1 }, (_, s) => {
    const u = s / sides, a = u * 2 * Math.PI;
    return { u, a, sa: Math.sin(a), ca: Math.cos(a) };
  });
}

// Above the trunk there is no flare, bark relief or UV displacement.
// Evaluate that ring once per row, retaining the original vertex order
// and the same transported frame used by the trunk and collar builders.
function branch_ring(p, b, pos, f, t, loops, height, rad, age0, angles) {
  const phase = b.phase;
  const upper = p.barkTransition >= 1 ? 0.0 : junction.smooth(pos[1] / p.height, p.barkTransition - 0.052, p.barkTransition + 0.074);
  const age = Math.max(upper, age0);
  const dye = add(mul(p.young, age * (upper > 0.001 ? 1.0 : 0.38)), 1.0);
  const vertical = f.d / height + phase;
  const occlusion = 0.6 + 0.4 * Math.min(1.0, t * 7);
  const tangent = mul(f.dir, 0.05), x = f.x, y = f.y;
  const weather = p.weathering, mossLimit = p.height * 0.21, aoLimit = 0.06 * p.height;
  return angles.map((point) => {
    const a = point.a, sa = point.sa, ca = point.ca;
    const nx = x[0] * ca + y[0] * sa, ny = x[1] * ca + y[1] * sa, nz = x[2] * ca + y[2] * sa;
    const wave = 13 * a + 5 * t + phase, curve = Math.sin(5 * a + 3 * t);
    const fluting = 0.029 * Math.sin(wave) + 0.019 * Math.sin(9 * a - 6 * t + phase);
    const radius = (1 + fluting + 0.056 * curve + 0.035 * Math.cos(3 * a - 2 * t)) * rad;
    const h = Math.max(0.0, pos[1] + ny * radius);
    const moss = weather * Math.max(0.0, 1 - h / mossLimit) * (0.6 + 0.4 * Math.sin(a * 4 + phase + t * 15));
    const ao = occlusion * (0.68 + 0.32 * Math.min(1.0, h / aoLimit));
    const slope = 0.12 * curve + 0.1 * Math.cos(wave), sx = -slope * sa, sy = slope * ca;
    const vx = nx + x[0] * sx + y[0] * sy + tangent[0];
    const vy = ny + x[1] * sx + y[1] * sy + tangent[1];
    const vz = nz + x[2] * sx + y[2] * sy + tangent[2];
    const length = Math.sqrt(vx * vx + vy * vy + vz * vz), inv = length === 0 ? 0.0 : 1.0 / length;
    return { p: [pos[0] + nx * radius, h, pos[2] + nz * radius], n: [vx * inv, vy * inv, vz * inv],
      c: [(1 - 0.52 * moss) * ao * dye[0], (1 + 0.09 * moss) * ao * dye[1], (1 - 0.45 * moss) * ao * dye[2]],
      uv: [point.u * loops + phase, vertical], age };
  });
}
function ring(p, b, pos, f, t, loops, height, angles) {
  const level = b.level, phase = b.phase;
  const tip = level === 0 ? 0.027 : p.tipRadius;
  const taper = b.radius * (level === 1 || level === 2 ? 1 + 0.28 * Math.exp(-t * 15) : 1.0) *
    (tip + (1 - tip) * (1 - t) ** (level > 0 ? 0.86 : p.oak ? 0.89 : 0.76));
  const brush = p.branchSketch?.trunk ?? null;
  const trunk = level === 0;
  let rad;
  if (truthy(b.knee)) {
    const shoulder = 0.48 + 0.17 * Math.sin(phase), crown = Math.max(0.0, (t - 0.77) / 0.23);
    rad = b.radius * (shoulder + (1.5 - shoulder) * (1 - t) ** 2 + 0.083 * Math.sin(11 * t + phase)) * Math.sqrt(Math.max(0.035, 1 - crown * crown));
  } else if (trunk && brush != null) rad = b.radius * (brush.taper + (1 - brush.taper) * (1 - t) ** 0.84);
  else if (trunk && truthy(p.isPalm)) rad = b.radius * palms.radius(p, t, b.end);
  else if (trunk && p.species === 'Australian Boab') rad = b.radius * (1.24 + 0.61 * Math.sin(Math.PI * t * 1.34)) * (1 - 0.98 * t ** 8);
  else if (trunk && p.species === 'Kauri') rad = b.radius * (1.28 - 0.17 * t) * (1 - t ** 9);
  else if (trunk && truthy(p.high)) rad = b.radius * (1.58 - 0.34 * t) * (1 - 0.97 * t ** 18);
  else if (trunk && p.species === 'African Baobab') rad = b.radius * (1.75 - 0.76 * t + 0.13 * Math.sin(Math.PI * t * 1.9)) * (1 - 0.98 * t ** 10);
  else if (trunk && truthy(p.quiver)) rad = b.radius * (1.18 - 0.62 * t + 0.23 * (1 - t) ** 5);
  else if (trunk && truthy(p.yucca)) rad = b.radius * (1.02 - 0.58 * t + 0.18 * (1 - t) ** 5);
  else if (trunk && truthy(p.dragon)) rad = b.radius * (1 - 0.39 * t) * (1 - 0.97 * t ** 12);
  else if (trunk && truthy(p.floss)) rad = b.radius * (1 + 0.54 * Math.sin(Math.PI * Math.min(1.0, t * 1.8))) * (1 - t ** 1.56);
  else if (trunk && truthy(p.bristle)) rad = b.radius * (1 - 0.79 * t - 0.18 * t ** 5);
  else if (trunk && p.woodland?.bole != null) rad = b.radius * axis.at(p.woodland.bole, t) * (1 - 0.98 * t ** 16);
  else if (trunk && truthy(p.yew)) rad = b.radius * (1.11 - 0.95 * t ** 0.81);
  else if (trunk && (truthy(p.redwood) || truthy(p.giant))) rad = b.radius * (1 - 0.97 * t ** (truthy(p.giant) ? 1.9 : 1.35));
  else if (trunk && p.form != null) {
    const split = Math.min(0.9, p.start / p.form.height);
    const crown = Math.max(0.0, (t - split) / (1 - split));
    rad = b.radius * ((0.99 - 0.26 * t) * (1 - 0.965 * crown ** 0.87));
  } else rad = b.radius * b.end + taper * (1 - b.end);
  const flare = trunk ? p.flare * Math.exp(-t * (truthy(p.bald) ? 11 : 20)) : 0.0;
  const age0 = Math.min(1.0, (level + t) * 0.44) * p.twigSmooth;
  if (level > 0 && !truthy(b.knee) && !truthy(b.ivory) && p.site == null && !['uprooted', 'charred'].includes(p.habit))
    return branch_ring(p, b, pos, f, t, loops, height, rad, age0, angles);
  if (p.site != null) unported('site seated trees');
  const sway = level > 0 ? 0.0 : Math.sin(9 * t + phase);
  const ripplePhase = level > 0 ? 0.0 : Math.sin(41 * t);
  const vertical = f.d / height + phase;
  const occlusion = 0.6 + 0.4 * Math.min(1.0, t * 7);
  const tangent = mul(f.dir, truthy(b.knee) ? 0.12 + 2.5 * t ** 10 : level > 0 ? 0.05 : 0.065 + flare * 0.38);
  const tingle = ['Red Tingle', 'Yellow Tingle'].includes(p.species);
  const coastal = truthy(p.yew) || truthy(p.cypress) || p.coast != null;
  const buttress = truthy(p.woodland?.buttress) || truthy(p.fig) || truthy(p.treeForm?.buttress);
  const fluted = truthy(p.andean) || truthy(p.bristle) || truthy(p.treeForm?.fluted);
  return angles.map((point) => {
    const u = point.u, a = point.a, sa = point.sa, ca = point.ca;
    const n = add(mul(f.x, ca), mul(f.y, sa)), wave = 13 * a + 5 * t + phase, curve = Math.sin(5 * a + 3 * t);
    const fluting = 0.029 * Math.sin(wave) + 0.019 * Math.sin(9 * a - 6 * t + phase);
    const ripple = level > 0 ? 0.0 : 0.012 * Math.sin(23 * a + sway * 2 + ripplePhase) +
      0.007 * Math.sin(29 * a + t * 25 + phase) + 0.003 * Math.cos(a * 44 + 12 * t);
    const k = 1 + (trunk && fluted ? 0.16 * Math.sin(6 * a + 12 * t) + 0.083 * Math.cos(4 * a - 7 * t) : 0.0) +
      (trunk && p.bands ? 0.31 : 1.0) * (fluting + ripple) + 0.056 * curve +
      0.035 * Math.cos(3 * a - 2 * t) + flare * (1 + (truthy(p.grounded) ? 0.35 : 0.56) * Math.cos(9 * a + 2 * t)) +
      (trunk && tingle ? p.flare * (0.53 + (0.5 + 0.5 * Math.cos(6 * a + 0.48 * Math.sin(10 * t))) ** 3) * Math.max(0.0, 1 - 3.5 * t) ** 2 : 0.0) +
      (trunk && coastal ? (truthy(p.yew) ? 0.149 : 0.064) * Math.sin(8 * a + 1.57 * t + 0.31 * Math.sin(13 * t)) * (1 - 0.6 * t) : 0.0) +
      (trunk && buttress && t < 0.29 ? (0.5 + 0.5 * Math.cos(7 * a + 0.55 * Math.sin(10 * t))) ** 12 * (truthy(p.fig) ? 1.74 : 1.6 + 2.25 * p.flare) * (1 - t / 0.29) ** 2.6 : 0.0);
    const drift = level > 0 ? 0.0 : bark.noise(p.field.data, u, t, 5, 11) - 0.5;
    const stain = level > 0 ? 0.0 : bark.noise(p.field.data, u, t, 8, 6) - 0.5;
    const uv = [u * loops + phase + (level > 0 ? 0.0 : 0.12 * drift + 0.14 * sway),
      vertical + (level > 0 ? 0.0 : (p.bands ? 0.055 : 0.78) * (0.16 * drift + 0.073 * Math.cos(3 * a + 4 * t)))];
    const upper = p.barkTransition >= 1 ? 0.0 : junction.smooth(pos[1] / p.height + 0.062 * stain, p.barkTransition - 0.052, p.barkTransition + 0.074);
    const age = Math.max(upper, age0);
    const relief = trunk && truthy(p.field.active)
      ? Math.min(0.019 * p.barkScale, rad * 0.065) * bark.relief(p.field, uv[0], uv[1]) * (p.barkDevelopment == null ? 1.0 : p.barkDevelopment) * (1 - age) : 0.0;
    const splitAngle = trunk && p.habit === 'lightning' ? a + 1.27 + 0.28 * Math.sin(t * 13) + 0.13 * Math.sin(t * 59) : null;
    const gap = splitAngle == null ? 0 : Math.max(0, 1 - Math.abs(Math.atan2(Math.sin(splitAngle), Math.cos(splitAngle))) / 0.24);
    const pt = add(pos, mul(n, (k - 0.42 * gap) * rad + relief));
    const y = p.habit === 'uprooted' ? pt[1] : trunk && t === 0 && truthy(p.grounded) ? 0.0 : Math.max(0.0, pt[1]);
    const clearance = y;
    const moss = p.weathering * Math.max(0.0, 1 - clearance / (p.height * 0.21)) * (0.6 + 0.4 * Math.sin(a * 4 + phase + t * 15));
    const ao = occlusion * (0.68 + 0.32 * Math.min(1.0, clearance / (0.06 * p.height)));
    const c = mul(mul([1 - 0.52 * moss, 1 + 0.09 * moss, 1 - 0.45 * moss], ao * (1 + stain * 0.49)),
      add(mul(p.young, age * (upper > 0.001 ? 1.0 : 0.38)), 1.0));
    const barkTint = b.ivory ? mul([8.6, 9.1, 9.0], 0.56 + 0.44 * t) : gap > 0.04 ? mul([1.64, 1.24, 0.56], gap > 0.76 ? 0.096 : 1.0) : c;
    const tint = trunk && t > 0.86 && p.species === 'Cuban Royal Palm' ? mul(barkTint, [0.37, 0.73, 0.23])
      : p.habit === 'charred' ? mul(barkTint, 0.59 + 0.31 * Math.cos(a * 8 + t * 7) + 0.18 * Math.sin(t * 93)) : barkTint;
    const slope = 0.12 * curve + 0.1 * Math.cos(wave) + flare * 0.39 * Math.sin(9 * a + 2 * t);
    const normal = m.unit(add(add(add(n, mul(f.x, -slope * sa)), mul(f.y, slope * ca)), tangent));
    return { p: [pt[0], y, pt[2]], n: normal, c: tint, uv, age };
  });
}
// The trunk surfaces and distal ring are read back from a Float32 Batch
// by the collar and root builders. Preserve that rounding before interpolation.
const quantize = (q) => ({ ...q, p: q.p.map(Math.fround), n: q.n.map(Math.fround), c: q.c.map(Math.fround), uv: q.uv.map(Math.fround) });
function limb(p, b, trunk, id) {
  const seg = b.axis.length - 1;
  const rows = p.curveRes === 1 ? seg : Math.max(2, Math.trunc(Math.floor(seg * p.curveRes + 0.5)));
  const path = rows === seg ? b.axis : Array.from({ length: rows + 1 }, (_, i) => axis.at(b.axis, i / rows));
  const guide = b.stroke != null || (id === 0 && p.branchSketch?.trunk != null);
  let frames = { x: [1.0, 0.0, 0.0], rings: [] };
  for (let i = 0; i <= rows; i++) frames = transport(path, rows, frames, i, guide);
  const circ = 2 * Math.PI * b.radius;
  const loops = Math.max(1, Math.trunc(Math.floor(circ / (0.91 * p.barkScale) + 0.5)));
  const height = p.barkType === 'ringed' ? 2.8 * p.barkScale : Math.min(1.14 * p.barkScale, Math.max(0.15, circ * 1.6));
  const angles = p.circles[String(b.sides)];
  const pts = path.flatMap((pos, i) => ring(p, b, pos, frames.rings[i], i / rows, loops, height, angles));
  const result = junction.join(trunk, p.isPalm ? { ...b, noCollar: true } : b, path, b.level < 2 ? pts.map(quantize) : pts, height);
  const rooted = b.root != null || truthy(b.pinned);
  return { ...result, rows: rows + result.extra, sides: b.sides, level: b.level, path, axis: b.axis, radius: b.radius, loops,
    stroke: b.stroke ?? null, stub: b.stub ?? null, initialRoot: b.initialRoot ?? null, root: rooted,
    fraction: b.fraction, parent: rooted ? -1 : b.back != null ? id - b.back : b.stem > 0 ? b.stem + p.extra : 0,
    cap: b.level > 0 && (truthy(b.knee) || p.tipRadius > 0.027 || b.stub === true) };
}
// Join adjacency once per distinct grid. Caps change the last row and
// peeling strips (level 4) reverse the triangle winding.
function faces(b) {
  const base = b.rows * (b.sides + 1);
  const caps = [];
  if (b.cap) for (let i = 1; i <= b.sides - 2; i++) caps.push(base, base + i, base + i + 1);
  if (b.level === 4) {
    const out = [];
    for (let i = 0; i <= b.rows - 1; i++)
      for (let j = 0; j <= b.sides - 1; j++) {
        const k = i * (b.sides + 1) + j;
        out.push(k, k + b.sides + 1, k + b.sides + 2, k, k + b.sides + 2, k + 1);
      }
    return out;
  }
  return [...m.quads(b.rows, b.sides), ...caps];
}
function mesh_buffers(parts) {
  const keys = parts.map((b) => String(b.rows) + '/' + String(b.sides) + (b.level === 4 ? 'strip' : b.cap ? 'cap' : 'open'));
  const grids = new Map();
  keys.forEach((k, i) => { if (!grids.has(k)) grids.set(k, faces(parts[i])); });
  const offsets = cumsum([0, ...parts.map((b) => b.pts.length)]);
  const positions = [], normals = [], uvs = [], colors = [], indices = [];
  for (const b of parts)
    for (const q of b.pts) {
      positions.push(...q.p); normals.push(...q.n); uvs.push(...q.uv); colors.push(...q.c);
    }
  keys.forEach((k, i) => { for (const f of grids.get(k)) indices.push(f + offsets[i]); });
  return { positions, normals, uvs, colors, indices };
}
export function grow(params, axes, field = null) {
  const young = m.linear(params.youngBark), old = m.linear(params.bark);
  const extra = !truthy(params.grounded) || params.surfaceRoots === 0 ? 0 : 5;
  if (params.site != null) unported('site seated trees');
  const circles = {};
  for (const b of axes) if (b.sides > 0 && circles[String(b.sides)] == null) circles[String(b.sides)] = circle(b.sides);
  const p = { ...params, circles, extra, field: field == null ? bark.field(params) : field, bands: ['paper', 'ringed'].includes(params.barkType),
    young: [0, 1, 2].map((i) => Math.min(5.0, young[i] / Math.max(0.025, old[i])) - 1.0) };
  const trunk = limb(p, axes[0], null, 0);
  const offset = extra;
  const parts = [trunk, ...axes.flatMap((b, i) => (i === 0 ? []
    : b.root != null && truthy(p.grounded) ? roots.grow(p, trunk, b) : [limb(p, b, trunk, i + offset)])), ...peeling.grow(p, trunk)];
  const data = !truthy(p.grounded) ? {} : { rootFocus: [0.0, p.radius * 0.77, 0.0, Math.max(0.0, ...parts.filter((b) => b.extent != null).map((b) => b.extent))] };
  const mesh = mesh_buffers(parts);
  const stems = {};
  parts.forEach((b, i) => { if (b.stroke != null) stems[String(i)] = b.stroke; });
  return { site: data, mesh: { ...mesh, youngSkin: parts.flatMap((b) => b.pts.map((q) => q.age ?? 0.0)),
    joint: parts.flatMap((b) => b.pts.flatMap((q) => q.joint ?? m.ZERO)) },
    axes: parts.map((b) => (b.level === 4 ? null : { line: b.axis ?? b.path, radius: b.radius, level: b.level })),
    grids: parts.flatMap((b) => [b.rows, b.sides, b.level]),
    caps: parts.map((b) => b.cap === true),
    stems, links: parts.flatMap((b) => [b.parent, b.fraction, b.extra]), offset };
}
