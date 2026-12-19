// Port of plant/specimen.ls: one placed mesh per TreeGen draw batch.
// Frames and rigs stay in model space, independent of both the camera and
// the final world placement. PolyPlant does not compute Plant's wind
// weights (motion.weights), since its viewer has no wind animation.
import * as tr from '../lambda/scene/transform.js';
import * as organs from '../botany/organs.js';
import * as fern_surface from './fern_surface.js';
import * as patch_surface from './patch_surface.js';
import { or, raise, error } from '../lambda/core.js';

const IDENTITY = [1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0];

export function bounds(mesh) {
  const pts = mesh.positions, n = Math.trunc(pts.length / 3);
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) {
    const v = pts[i * 3 + j];
    if (v < lo[j]) lo[j] = v;
    if (v > hi[j]) hi[j] = v;
  }
  return n > 0 ? { min: lo, max: hi } : { min: [null, null, null], max: [null, null, null] };
}
function extent(parts) {
  if (parts.length === 0) return { min: [0, 0, 0], max: [0, 0, 0] };
  return {
    min: [0, 1, 2].map((j) => Math.min(...parts.map((b) => b.min[j]))),
    max: [0, 1, 2].map((j) => Math.max(...parts.map((b) => b.max[j]))),
  };
}
export function placed_bounds(groups) {
  const boxes = groups.map((g) => bounds(g.mesh));
  const placed = groups.flatMap((g, i) => g.matrices.map((pose) => tr.bounds(pose, boxes[i].min, boxes[i].max)));
  return extent(placed.map((b) => ({ min: b.lo, max: b.hi })));
}
export const flora = (model) => ({ ...model, generator: 'flora', id: model.settings.id, metres_per_unit: 0.001, bounds: placed_bounds(model.groups) });
function group(kind, mesh, sp, p, batches) {
  const method = batches.method;
  const leaf = kind === 'foliage';
  const swatch = batches.fullAtlas !== true && ['fern', 'crop', 'meadow', 'tussock'].includes(method);
  const saved = batches.retained?.[kind] ?? null;
  const maps = saved != null ? saved.maps
    : swatch && method === 'fern' ? fern_surface.maps(p, sp.profile.form)
    : swatch ? patch_surface.maps(p, sp)
    : leaf && batches.leafMaps == null ? null
    : leaf ? { size: batches.leafMaps.size, albedo: batches.leafMaps.albedo, normal: batches.leafMaps.normal, orm: batches.leafMaps.orm }
    : batches.woodMaps != null ? batches.woodMaps : raise(error('Bark maps are not ported yet'));
  return {
    ...organs.group(kind, mesh, [IDENTITY]),
    material: {
      maps, encoding: 'linear',
      roughness: leaf ? or(or(p.leafRoughness, p.roughness), 0.7) : p.roughness,
      ...(swatch ? { uvScale: 2.0, uvOffset: -1.0 } : {}),
      ...(leaf && saved?.mipmaps != null ? { mipmaps: saved.mipmaps } : leaf && batches.leafMaps != null ? { mipmaps: batches.leafMaps.mipmaps } : {}),
      mask: leaf && !swatch, cutoff: 0.43, transmission: leaf ? p.transmission : null,
    },
  };
}
export function treegen(sp, request, p, batches) {
  const groups = ['wood', 'foliage'].flatMap((kind) => {
    const mesh = batches[kind];
    return mesh.positions.length > 0 ? [group(kind, mesh, sp, p, batches)] : [];
  });
  const box = extent(groups.map((g) => bounds(g.mesh)));
  return {
    generator: 'treegen', id: sp.id, species: sp.name,
    ...(sp.commonNames != null ? { commonNames: sp.commonNames, localNames: sp.localNames } : {}), latin: sp.latin, kind: sp.kind, request,
    settings: p, method: batches.method, metres_per_unit: 1.0, bounds: box, heads: [], diameter: null,
    groups, structure: batches.structure, leaves: batches.leaves,
  };
}
