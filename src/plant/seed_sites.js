// Port of plant/seed_sites.ls. Pick distal, exposed shoots from the
// unreduced crown. Source IDs and insertions are independent of age, tissue
// tessellation and camera.
import * as g from '../flora/geometry.js';

export function slots(q, model) {
  const s = model.settings, f = model.structure.leafFrames, n = model.leaves;
  const cone = q.scales != null;
  const density = s.organDensity == null ? 0.12 : s.organDensity;
  const count = q.length > 150 ? 14 : cone ? 21 : 32;
  const limit = Math.min(48, Math.max(1, Math.trunc(Math.ceil((count * density) / 0.12))));
  const step = Math.max(1, Math.trunc(Math.ceil(n / limit)));
  if (density === 0 || n === 0) return [];
  const out = [];
  for (let start = 0; start <= n - 1; start++) {
    if (start % step !== 0) continue;
    const every = Math.max(1, Math.floor(step / 9));
    const ids = [];
    for (let i = start; i <= Math.min(n, start + step) - 1; i++) if ((i - start) % every === 0) ids.push(i);
    const scores = ids.map((i) => {
      const j = 11 * i;
      return f[j + 1] ** 2 + f[j + 3] ** 2 + (cone ? 0.24 : 0.035) * f[j + 2] ** 2 + 0.3 * model.structure.leafLinks[2 * i + 1];
    });
    const best = ids[scores.indexOf(Math.max(...scores))];
    out.push(Math.trunc(f[best * 11]));
  }
  return out;
}
export function pitch(q, slot, stage) {
  const jiggle = g.random(slot + 73) - 0.5;
  if (q.kind === 'fir') return 0.14 + 0.22 * jiggle;
  if (['sealed', 'knob'].includes(q.kind)) return 1.72 + 0.85 * jiggle;
  if (q.scales != null && stage < 150) return 0.36 + (2.34 * stage) / 150 + 0.4 * jiggle;
  return 2.78 + 0.62 * jiggle;
}
