// Port of plant2/material_worker.ls. PolyWorld paints the rows in threads and
// encodes PNGs; PolyPlant paints all rows at once and keeps raw RGBA bytes,
// {size, albedo, normal, orm}, source row zero first. The filtered mip
// chain of the leaf atlas (foliage_mips) is left to the renderer.
import * as grid from './surface_grid.js';

const rows = (job, field, n, first, stop) =>
  job.wood ? grid.bark_rows(job.p, field, n, first, stop) : grid.leaf_rows(job.p, job.profile, n, field.data, first, stop);
// PolyWorld receives the bark field from the catalogue after starting the job.
export function paint(job, field) {
  const n = job.size;
  return encode(rows(job, field, n, 0, n), n, job.wood);
}
export function encode(data, n, wood) {
  const maps = grid.relief_maps(n, data.h, data.orm, wood);
  return { size: n, albedo: data.albedo, ...(wood ? {} : { mipmaps: null }), ...maps };
}
