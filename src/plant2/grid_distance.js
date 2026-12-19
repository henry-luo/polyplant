// Port of plant2/grid_distance.ls. An area budget becomes a linear sampling
// rate along each grid axis. Both Plant2 patches and Flora's instanced lofts
// retain their end rings.
import { min, max } from '../lambda/core.js';

export const rate = (area) => Math.sqrt(area);
export function samples(n, area, minimum) {
  const steps = min(n, max(minimum, Math.trunc(Math.ceil(n * rate(area)))));
  const out = [];
  for (let i = 0; i <= steps; i++) out.push(Math.trunc(Math.floor((i * n) / steps + 0.5)));
  return out;
}
// Instanced blades use slightly denser margins than solid patch surfaces.
export const budget = (level, instanced) =>
  level === 0 ? 1.0 : level === 1 ? (instanced ? 0.189 : 0.12) : instanced ? 0.033 : 0.028;

// Record each m.surface before merge loses the boundary between adjacent
// blades, tubes and fruit. The last corner of its first quad is one row
// ahead. Keep at least three sides around a stem and more on broad lobes.
export const surfaces = (parts) => parts.flatMap((b) => {
  const w = b.indices[5] - 1, h = Math.trunc(b.indices.length / (6 * w));
  const sides = w >= 16 ? 8 : w >= 8 ? 5 : 3;
  const rows = h >= 12 && w >= 8 ? 6 : h >= 6 ? 3 : 2;
  return [h, w, 8192 + 64 * rows + sides];
});
