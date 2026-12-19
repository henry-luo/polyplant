// Port of home_flora/tools/mesh_buffers.hpp. Flat numeric streams in
// the order the viewer's PLY reader returns them: positions, normals,
// colours, uvs, indices, then patch grids or an auxiliary stream.
import { Vec, Box } from './vec.js';
import { divide } from './leaf_fit.js';

const f32 = Math.fround;
const lesser = (a, b) => (b < a ? b : a);
const greater = (a, b) => (a < b ? b : a);
const clamp = (v, lo, hi) => (v < lo ? lo : hi < v ? hi : v);
class MeshData {
  constructor() { this.positions = []; this.normals = []; this.colors = []; this.uvs = []; this.indices = []; this.grids = []; }
  static add(dst, v) { dst.push(v.x, v.y, v.z); }
  vertex(p, n, c, u, v) {
    MeshData.add(this.positions, p); MeshData.add(this.normals, n); MeshData.add(this.colors, c);
    this.uvs.push(u, v);
  }
  send(second = null, aux = null, frames = null) {
    const streams = [];
    const collect = (m) => {
      if (m.positions.length === 0) return;
      for (const v of [m.positions, m.normals, m.colors, m.uvs]) if (v.length) streams.push(v);
      streams.push(m.indices);
      if (aux) streams.push(aux);
      else if (m.grids.length) streams.push(m.grids);
    };
    collect(this);
    if (frames) streams.push(frames);
    if (second) collect(second);
    return streams;
  }
}
const unit = (a) => { const r = a.length(); return r === 0 ? new Vec() : a.mul(1 / r); };
const rounded = (v) => new Vec(f32(v.x), f32(v.y), f32(v.z));
const mix = (a, b, t) => a.add(b.sub(a).mul(t));
const Y = new Vec(0, 1, 0), Z = new Vec(0, 0, 1), X = new Vec(1, 0, 0);
// Expand a batch of open, tapered stalks using the transported frames and
// winding of procart.primitive.sweep. Keep the duplicate seam vertex.
export function stalks(input) {
  const out = new MeshData();
  const count = input.count(100000);
  for (let k = 0; k < count; k++) {
    const m = input.count(4096), n = input.count(4096);
    if (m < 2 || n < 3 || out.positions.length / 3 + m * (n + 1) > 2000000) throw new Error('invalid sweep');
    const base = input.point(), tip = input.point();
    const p = [], dir = [], t = new Array(m), r = [];
    for (let i = 0; i < m; i++) p.push(input.point());
    for (let i = 0; i < m; i++) r.push(input.number());
    for (let i = 0; i < m - 1; i++) dir.push(unit(p[i + 1].sub(p[i])));
    t[0] = dir[0]; t[m - 1] = dir[m - 2];
    for (let i = 1; i < m - 1; i++) t[i] = unit(dir[i - 1].add(dir[i]));
    let side = unit(t[0].cross(Math.abs(t[0].y) < 0.9 ? Y : Z));
    let along = 0;
    for (let i = 0; i < m; i++) {
      if (i) {
        const axis = t[i - 1].cross(t[i]), d = axis.cross(side);
        const rotated = side.add(d.add(axis.cross(d).mul(1 / (1 + t[i - 1].dot(t[i])))));
        side = unit(rotated.sub(t[i].mul(rotated.dot(t[i]))));
        along += p[i].sub(p[i - 1]).length();
      }
      const across = t[i].cross(side), color = mix(base, tip, i / (m - 1));
      const hi = lesser(m - 1, i + 1), lo = greater(0, i - 1);
      const slope = (r[hi] - r[lo]) / p[hi].sub(p[lo]).length();
      for (let j = 0; j <= n; j++) {
        const a = 2 * Math.PI * j / n;
        const normal = side.mul(Math.cos(a)).add(across.mul(Math.sin(a)));
        const c = color.mul(0.95 + 0.045 * Math.cos(3 * a) + 0.023 * Math.sin(a));
        const u = out.positions.length / 3, v = u + n + 1;
        out.vertex(p[i].add(normal.mul(r[i])), slope === 0 ? normal : unit(normal.sub(t[i].mul(slope))), c, j / n, along);
        if (i < m - 1 && j < n) out.indices.push(u, u + 1, v, v, u + 1, v + 1);
      }
    }
    out.grids.push(m - 1, n, 2, m * (n + 1), (m - 1) * n * 6);
  }
  return out.send();
}
// leaves.frame passes a right-handed unit basis to the scene quaternion
// extractor. Keep the column normalization and all four trace branches.
function frame(dst, side, dir) {
  let cross = side.cross(dir);
  if (cross.dot(cross) < 1e-12) cross = (Math.abs(dir.x) < 0.9 ? X : Z).cross(dir);
  let z = unit(cross), x = dir.cross(z);
  x = divide(x, x.length()); dir = divide(dir, dir.length()); z = divide(z, z.length());
  const trace = x.x + dir.y + z.z;
  let a, b, c, d;
  if (trace > 0) {
    const s = 0.5 / Math.sqrt(trace + 1);
    a = (dir.z - z.y) * s; b = (z.x - x.z) * s; c = (x.y - dir.x) * s; d = 0.25 / s;
  } else if (x.x > dir.y && x.x > z.z) {
    const s = 2 * Math.sqrt(1 + x.x - dir.y - z.z);
    a = 0.25 * s; b = (dir.x + x.y) / s; c = (z.x + x.z) / s; d = (dir.z - z.y) / s;
  } else if (dir.y > z.z) {
    const s = 2 * Math.sqrt(1 + dir.y - x.x - z.z);
    a = (dir.x + x.y) / s; b = 0.25 * s; c = (z.y + dir.z) / s; d = (z.x - x.z) / s;
  } else {
    const s = 2 * Math.sqrt(1 + z.z - x.x - dir.y);
    a = (z.x + x.z) / s; b = (z.y + dir.z) / s; c = 0.25 * s; d = (x.y - dir.x) / s;
  }
  const r = Math.sqrt(a * a + b * b + c * c + d * d);
  dst.push(a / r, b / r, c / r, d / r);
}
// Balanced Plant2 leaf cards. Origins, colour, tilt and the arrangement
// of shoot and flower planes come from leaves.ls. Match the rounding in
// shade.apply_field before depositing and propagating canopy occlusion.
export function canopy(input) {
  const height = input.number(), size = input.number(), fold = input.number(), cup = input.number();
  const twist = input.number(), curl = input.number();
  const count = input.count(150000);
  const m = new MeshData();
  const frames = [];
  const vox = new Float64Array(48 * 48 * 48);
  const index = (q) => {
    const cell = (x, offset) => Math.trunc(clamp(Math.floor((f32(x) / height + offset) * 48 / 1.7), 0, 47));
    return cell(q.x, 0.85) + 48 * cell(q.z, 0.85) + 2304 * cell(q.y, 0.08);
  };
  for (let slot = 0; slot < count; slot++) {
    const tile = input.count(16), blossom = input.count(1), dry = input.count(1);
    const base = input.point(), dir = input.point(), side = input.point(), normal = input.point();
    let color = input.point();
    const width = input.number(), scale = input.number(), arch = input.number();
    const twig = input.count(1) !== 0;
    const crease = twig ? input.point() : normal;
    const type = input.count(2);
    frames.push(slot);
    MeshData.add(frames, base);
    frame(frames, side, dir);
    frames.push(width * scale * 2, scale, type);
    if (dry) color = new Vec(f32(color.x) * 2.27, f32(color.y) * 0.63, f32(color.z) * 0.44);
    for (const y of [0, 1]) for (let x = -1; x <= 1; x++) {
      const edge = x * x;
      const lift = twig ? width * y * (Math.abs(x) * (0.32 + fold + cup * y) + twist * x) - curl * y * y
        : blossom ? 0 : width * (fold * edge + cup * edge * (0.5 + y) + twist * x * y) - curl * y * y;
      let p = base.add(dir.mul(scale * y)).add(side.mul(scale * width * x)).add(crease.mul(lift * scale));
      if (!twig) p = new Vec(p.x, p.y + (edge * width * (0.21 + 0.1 * y) - y * arch + Math.sin(Math.PI * y) * (0.087 + arch * 0.22)) * scale, p.z);
      const n = unit(normal.add(side.mul(x * ((twig ? 0.29 : 0.41) + fold + cup * y) + twist * y)).add(dir.mul((y - 0.5) * 0.38)));
      m.vertex(p, n, color, (tile % 2 + 0.5 + x * 0.495) * 0.5, (Math.trunc(tile / 2) + 0.005 + y * 0.99) * 0.5);
      if (!y && x === -1) {
        const k = index(p);
        vox[k] = f32(vox[k] + size * size * 0.48);
      }
    }
    for (const a of [6 * slot, 6 * slot + 1]) m.indices.push(a, a + 1, a + 4, a, a + 4, a + 3);
  }
  for (let y = 46; y >= 0; y--) for (let z = 1; z <= 46; z++) for (let x = 1; x <= 46; x++) {
    const i = x + 48 * z + 2304 * y, j = i + 2304;
    vox[i] = f32(vox[i] + 0.86 * (vox[j] * 0.4 + 0.15 * (vox[j - 1] + vox[j + 1] + vox[j - 48] + vox[j + 48])));
  }
  const factor = (p) => 0.18 + 0.82 * Math.exp(-vox[index(p)] * 1.28);
  for (let i = 0; i < m.positions.length; i += 3) {
    const f = factor(new Vec(m.positions[i], m.positions[i + 1], m.positions[i + 2]));
    for (let k = 0; k < 3; k++) m.colors[i + k] = f32(m.colors[i + k]) * f;
  }
  const woodCount = input.count(1000000);
  const wood = [];
  for (let i = 0; i < woodCount; i++) wood.push(factor(input.point()));
  const colors = [];
  for (const f of wood) MeshData.add(colors, rounded(input.point()).mul(f));
  return m.send(null, colors, frames);
}
// Sample the original indexed surface for each trichome. The six random
// channels and the order of the vertices mirror geometry.strand.
const random = (k) => { const x = Math.sin(k * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
export function velvet(input) {
  const amount = input.count(500000);
  const length = input.number(), width = input.number();
  const dry = input.count(1) !== 0, warp = input.count(1) !== 0;
  const phase = input.number();
  const direction = input.point(), shift = input.point();
  const freq = input.number(), tint = input.number(), damage = input.number();
  const count = input.count(1000000);
  const p = [], n = [], c = [];
  for (let i = 0; i < count; i++) p.push(input.point());
  for (let i = 0; i < count; i++) n.push(input.point());
  for (let i = 0; i < count; i++) c.push(input.point());
  const faces = input.count(2000000);
  if (!count || !faces) throw new Error('empty surface');
  const out = new MeshData();
  const indices = out.indices;
  for (let i = 0; i < faces * 3; i++) indices.push(input.count(count - 1));
  for (let i = 1; i <= amount; i++) {
    const t = Math.trunc(random(i + 0.2) * faces) * 3;
    const a = indices[t], b = indices[t + 1], d = indices[t + 2];
    const u = random(i + 0.3), v = (1 - u) * random(i + 0.4);
    const point = p[a].mul(u).add(p[b].mul(v)).add(p[d].mul(1 - u - v));
    const angle = random(i + 0.5) * (2 * Math.PI);
    const side = new Vec(Math.sin(angle), random(i + 0.61) - 0.5, Math.cos(angle));
    const tip = point.add(n[a].add(side.mul(0.52)).mul(length * (0.24 + random(i + 0.6))));
    const color = new Vec(0.44, 0.44, 0.44).add(c[a].mul(0.55)), normal = n[a];
    for (const vertex of [point.sub(side.mul(width)), point.add(side.mul(width)), tip]) {
      indices.push(p.length);
      p.push(vertex); n.push(normal); c.push(color);
    }
  }
  // Apply the same continuous displacement and inverse-transpose
  // normal as variation.floret, after adding the silhouette hairs.
  let span = 0.001;
  for (const x of p) span = Math.max(span, Math.abs(x.x), Math.abs(x.y), Math.abs(x.z));
  const DRY = new Vec(0.28, 0.57, 0.15), STAIN = new Vec(0.51, 0.27, 0.16);
  for (let j = 0; j < p.length; j++) {
    if (dry) {
      const y = c[j].dot(DRY), light = 0.21 + 0.73 * y;
      c[j] = mix(c[j], new Vec(light, light * 0.864, light * 0.65), 0.38);
    }
    if (warp) {
      const t = direction.dot(p[j]) / span, wave = 1 + freq * Math.sin(phase + 8 * t);
      const slope = 2 * t * wave + 8 * freq * t * t * Math.cos(phase + 8 * t);
      const v = n[j].sub(direction.mul(n[j].dot(shift) * slope / (1 + slope * direction.dot(shift))));
      const z = 9 * (t - 0.72), spot = greater(0, 1 - z * z);
      p[j] = p[j].add(shift.mul(span * t * t * wave));
      n[j] = divide(v, Math.sqrt(v.dot(v) + 1e-28));
      c[j] = mix(c[j], STAIN, lesser(0.8, t * t * t * t * tint + damage * (spot * spot)));
    }
    MeshData.add(out.positions, p[j]); MeshData.add(out.normals, n[j]); MeshData.add(out.colors, c[j]);
  }
  return out.send();
}
class Grid {
  constructor(rows, cols, flags, flower) { this.rows = rows; this.cols = cols; this.flags = flags; this.flower = flower; this.samples = []; }
  // Compact descriptors for repeated brush.bead and straight brush.stem
  // grids. Positions are rounded once here, before the shared warp.
  primitive(input, bead) {
    const p = input.point(), end = input.point();
    const r = input.number(), s = input.number();
    const color = input.point();
    let side = new Vec();
    const center = (t) => mix(p, end, t);
    const { rows, cols } = this;
    for (let j = 0; j <= rows; j++) {
      const t = j / rows;
      let axis = bead ? end : unit(center(lesser(1, t + 0.001)).sub(center(greater(0, t - 0.001))));
      if (!bead && axis.dot(axis) < 0.1) axis = Y;
      if (bead || !j || Math.abs(axis.dot(side)) > 0.998) side = unit(axis.cross(Math.abs(axis.x) < 0.9 ? X : Y));
      else side = unit(side.sub(axis.mul(axis.dot(side))));
      let across = axis.cross(side);
      if (bead) across = side.mul(Math.cos(Math.PI / 2)).add(across.mul(Math.sin(Math.PI / 2)));
      const lat = Math.PI * (t - 0.5);
      const radius = bead ? r * greater(0.004, Math.cos(lat)) : r + (s - r) * t;
      const start = bead ? p.add(axis.mul(s * Math.sin(lat))) : center(t);
      const c = color.mul(bead ? 0.79 + 0.31 * t : 0.78 + 0.26 * t);
      for (let i = 0; i <= cols; i++) {
        const a = (i % cols) / cols * (2 * Math.PI);
        const pt = start.add(side.mul(Math.cos(a) * radius)).add(across.mul(Math.sin(a) * radius));
        const offset = bead ? 1.024 : 0.024;
        this.samples.push({ p: rounded(pt), c, u: (offset + 0.952 * (i / cols)) / 2, v: (offset + 0.952 * t) / 2 });
      }
    }
  }
  emit(m, origin, scale, height, lean) {
    const { rows, cols, flags, samples } = this;
    const base = m.positions.length / 3, w = cols + 1;
    m.grids.push(rows, cols, flags);
    const points = [], normals = samples.map(() => new Vec());
    for (const q of samples) {
      const d = q.p.sub(origin);
      const y = d.y * height;
      points.push(rounded(new Vec(d.x * scale + y * lean, y, d.z * scale)));
    }
    // Match botany/mesh.surface, including Float32 rounding after
    // each face addition and before welding the two seam normals.
    const face = (a, b, c) => {
      const n = points[c].sub(points[b]).cross(points[a].sub(points[b]));
      for (const k of [a, b, c]) {
        normals[k] = rounded(normals[k].add(n));
        m.indices.push(base + k);
      }
    };
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const k = j * w + i;
      face(k, k + 1, k + w + 1);
      face(k, k + w + 1, k + w);
    }
    for (let k = 0; k < normals.length; k++) normals[k] = unit(normals[k]);
    if (flags & 8192) for (let j = 0; j <= rows; j++) {
      const k = j * w;
      normals[k] = normals[k + cols] = unit(rounded(normals[k]).add(rounded(normals[k + cols])));
    }
    const srgb = (x) => lesser(1, Math.pow(greater(0, x), 1 / 2.2));
    for (let i = 0; i < samples.length; i++) {
      const q = samples[i];
      m.vertex(points[i].mul(1000), normals[i], new Vec(srgb(q.c.x), srgb(q.c.y), srgb(q.c.z)), q.u, q.v);
    }
  }
}
const origin = (b) => new Vec((b.lo.x + b.hi.x) / 2, b.lo.y, (b.lo.z + b.hi.z) / 2);
// The shared deformation field must be evaluated before splitting materials.
// Input coordinates, pigments, UVs and growth parameters come from arid.js.
export function surface(input) {
  const height = input.number(), spread = input.number(), lean = input.number(), phase = input.number();
  const asym = input.number(), deform = input.number(), shape = input.number(), age = input.number(), wax = input.number();
  const imperfections = input.number(), weather = input.number(), irregular = input.number();
  const count = input.count(100000);
  const grids = [];
  const raw = new Box(), warped = new Box();
  let vertices = 0;
  for (let i = 0; i < count; i++) {
    const primitive = input.count(2);
    const rows = input.count(4096), cols = input.count(4096), flags = input.count();
    const n = (rows + 1) * (cols + 1);
    if (!rows || !cols || (vertices += n) > 2000000) throw new Error('invalid patch size');
    const g = new Grid(rows, cols, flags, input.count(1) !== 0);
    if (primitive) g.primitive(input, primitive === 1);
    else for (let j = 0; j < n; j++) {
      const p = input.point(), c = input.point(), u = input.number(), v = input.number();
      g.samples.push({ p, c, u, v });
    }
    for (const q of g.samples) raw.add(q.p);
    grids.push(g);
  }
  const o = origin(raw);
  let h = 1 / (raw.hi.y - raw.lo.y);
  const BARK = new Vec(0.27, 0.143, 0.055), WAX = new Vec(0.47, 0.61, 0.65);
  for (const g of grids) for (const q of g.samples) {
    const x = q.p.sub(o);
    const t = x.y * h, a = phase + 4.6 * t;
    const skew = asym * t, bend = deform * x.y, scale = 1 + shape * Math.sin(a);
    const pattern = Math.sin(31 * x.x * h + 27 * t + phase) * Math.sin(25 * x.z * h - 43 * t);
    const stain = imperfections * greater(0, pattern * 7 - 5.9);
    const amount = (g.flower ? 0 : Math.pow(1 - t, 3) * age * 0.01) * weather + stain;
    const aged = mix(q.c.mul(1 + irregular * pattern), BARK, amount);
    q.c = mix(aged, WAX, g.flower ? 0 : wax * t);
    q.p = o.add(new Vec(x.x * (scale + skew) + bend * Math.cos(a), x.y, x.z * (scale - skew) + bend * Math.sin(a)));
    warped.add(q.p);
  }
  h = height / (warped.hi.y - warped.lo.y);
  const body = new MeshData(), organs = new MeshData();
  for (const g of grids) g.emit(g.flower ? organs : body, origin(warped), h * spread, h, lean);
  return body.send(organs);
}
