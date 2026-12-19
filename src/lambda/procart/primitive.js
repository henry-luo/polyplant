// Port of the sweep and merge buffers in Lambda's lmd/package/procart/primitive.ls.
import * as v from '../scene/camera.js';

// Minimal rotation follows the path tangent without an arbitrary ring twist.
function transport(normal, a, b) {
  const cross = v.cross(a, b);
  const rotated = v.add(normal, v.add(v.cross(cross, normal), v.times(v.cross(cross, v.cross(cross, normal)), 1.0 / (1.0 + v.dot(a, b)))));
  return v.unit(v.subtract(rotated, v.times(b, v.dot(rotated, b))));
}

export function frames(points) {
  const n = points.length;
  const directions = [];
  for (let i = 0; i <= n - 2; i++) directions.push(v.unit(v.subtract(points[i + 1], points[i])));
  const tangents = [directions[0]];
  for (let i = 1; i <= n - 2; i++) tangents.push(v.unit(v.add(directions[i - 1], directions[i])));
  tangents.push(directions[directions.length - 1]);
  const first = v.unit(v.cross(tangents[0], Math.abs(tangents[0][1]) < 0.9 ? [0.0, 1.0, 0.0] : [0.0, 0.0, 1.0]));
  const acc = [{ t: tangents[0], n: first }];
  for (let i = 1; i <= n - 1; i++) {
    const last = acc[acc.length - 1];
    acc.push({ t: tangents[i], n: transport(last.n, last.t, tangents[i]) });
  }
  return acc;
}

export function arc_lengths(points) {
  const out = [0.0];
  let s = 0.0;
  for (let i = 1; i < points.length; i++) {
    const d = v.subtract(points[i], points[i - 1]);
    s += Math.sqrt(v.dot(d, d));
    out.push(s);
  }
  return out;
}

// A radius array shares plant taper geometry with constant-radius tubes.
export function sweep(points, radius, segments, capped, distances = null, path_frames = null) {
  const fr = path_frames == null ? frames(points) : path_frames;
  const tapered = Array.isArray(radius);
  const radii = tapered ? radius : points.map(() => radius);
  const along = distances != null ? distances : arc_lengths(points);
  const angles = [];
  for (let j = 0; j <= segments; j++) {
    const a = (2.0 * Math.PI * j) / segments;
    angles.push([Math.cos(a), Math.sin(a)]);
  }
  const rings = [];
  const last = points.length - 1;
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const frame = fr[i];
    const across = v.cross(frame.t, frame.n);
    const lo = Math.max(0, i - 1), hi = Math.min(last, i + 1);
    let slope = 0.0;
    if (tapered) {
      const delta = v.subtract(points[hi], points[lo]);
      slope = (radii[hi] - radii[lo]) / Math.sqrt(v.dot(delta, delta));
    }
    for (let j = 0; j < angles.length; j++) {
      const a = angles[j];
      const normal = v.add(v.times(frame.n, a[0]), v.times(across, a[1]));
      rings.push({
        p: v.add(p, v.times(normal, radii[i])),
        n: slope === 0.0 ? normal : v.unit(v.subtract(normal, v.times(frame.t, slope))),
        uv: [j / segments, along[i]],
      });
    }
  }
  const row = segments + 1;
  const caps = [];
  if (capped) {
    for (const end of [0, last]) {
      const normal = v.times(fr[end].t, end === 0 ? -1.0 : 1.0);
      caps.push({ p: points[end], n: normal, uv: [0.5, 0.5] });
      for (let j = 0; j < angles.length; j++) {
        const a = angles[j];
        caps.push({ p: rings[end * row + j].p, n: normal, uv: [0.5 + 0.5 * a[0], 0.5 + 0.5 * a[1]] });
      }
    }
  }
  const all = rings.concat(caps);
  const positions = [], normals = [], uvs = [], indices = [];
  for (const q of all) {
    positions.push(q.p[0], q.p[1], q.p[2]);
    normals.push(q.n[0], q.n[1], q.n[2]);
    uvs.push(q.uv[0], q.uv[1]);
  }
  for (let i = 0; i <= points.length - 2; i++)
    for (let j = 0; j <= segments - 1; j++) {
      const a = i * row + j, b = a + row;
      indices.push(a, a + 1, b, b, a + 1, b + 1);
    }
  if (capped)
    for (let end = 0; end <= 1; end++) {
      const base = rings.length + end * (segments + 2);
      for (let j = 0; j <= segments - 1; j++)
        if (end === 0) indices.push(base, base + j + 2, base + j + 1);
        else indices.push(base, base + j + 1, base + j + 2);
    }
  return { positions, normals, uvs, indices };
}

// Concatenate indexed buffers once. Offsets count vertices, not floats.
export function merge(buffers) {
  const out = { positions: [], normals: [] };
  const uvs = buffers.length > 0 && buffers.every((b) => b.uvs != null);
  const colors = buffers.length > 0 && buffers.every((b) => b.colors != null);
  if (uvs) out.uvs = [];
  if (colors) out.colors = [];
  out.indices = [];
  let offset = 0;
  for (const b of buffers) {
    push(out.positions, b.positions);
    push(out.normals, b.normals);
    if (uvs) push(out.uvs, b.uvs);
    if (colors) push(out.colors, b.colors);
    const idx = b.indices;
    for (let i = 0; i < idx.length; i++) out.indices.push(idx[i] + offset);
    offset += Math.trunc(b.positions.length / 3);
  }
  return out;
}

function push(dst, src) {
  if (src == null) return;
  for (let i = 0; i < src.length; i++) dst.push(src[i]);
}
