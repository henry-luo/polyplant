// Port of the full-detail step of plant/detail.ls: grid sampling and
// nested slot selection from TreeGen lod.js. PolyPlant builds level 0,
// where the source specimen stays whole. Colliders are requested with
// mode "none", for which TreeGen colliders.js returns null.
import { cumsum, raise, error } from '../lambda/core.js';
import * as cycle from '../flora/tree_cycle.js';
import * as specimen from './specimen.js';

// A sketch may be grafted to a level-three twig. Preserve its whole path
// through the original grid IDs even when the adjacent shoots disappear.
function parents(links, id) {
  const parent = links[id * 3];
  return id <= 0 || parent < 0 ? [] : [parent, ...parents(links, parent)];
}
export function layouts(s) {
  const a = s.lodGrids;
  const hosts = Object.keys(s.stems ?? {}).flatMap((id) => parents(s.rigLinks, Math.trunc(Number(id))));
  const parts = [];
  for (let i = 0; i <= Math.trunc(a.length / 3) - 1; i++) {
    const k = i * 3;
    parts.push({ id: i, rows: a[k], cols: a[k + 1], level: a[k + 2], root: s.rigLinks[k] < 0, tip: s.tipCaps[i],
      host: hosts.includes(i), stroke: s.stems?.[String(i)] != null });
  }
  const starts = cumsum([0, ...parts.map((b) => (b.rows + 1) * (b.cols + 1))]);
  return parts.map((b, i) => ({ ...b, start: starts[i] }));
}
function reduce_model(sp, model, options) {
  if (options.collision != null && options.collision !== 'none') raise(error('Plant colliders are not supported in PolyPlant'));
  const factor = options.lod;
  if (factor == null || factor === 1) return { ...model, colliders: null };
  raise(error('Reduced Plant levels are not supported in PolyPlant'));
}
// Crops and vines can identify fruit by its draw range without a custom
// camera. Fit the actual indexed geometry after any distance reduction.
function fruit_focus(model) {
  const s = model.structure;
  if (s == null || s.detail?.organRange != null || s.produce == null || model.settings.bloomStage == null || model.settings.bloomStage <= 100) return model;
  const sites = s.produce.filter((q) => q.role === 'fruit' && q.indices > 0);
  const site = sites[0];
  if (site == null) return model;
  const mesh = model.groups[0].mesh;
  // Grapes and currants share a stalk. Include its main axis and all
  // pedicels, stopping before the next cane. Sampled levels may omit berries.
  const bunch = model.id === 559 ? 31 : model.id === 578 ? 9 : model.id === 579 ? 6 : 1;
  const final_site = bunch === 1 ? site : sites[sites.filter((q) => q.site < bunch).length - 1];
  let start = site.firstIndex;
  if (bunch !== 1) {
    start = 0;
    for (let j = 0; j <= site.firstGrid - 3; j++) start += 6 * s.patchGrids[3 * j] * s.patchGrids[3 * j + 1];
  }
  const end = final_site.firstIndex + final_site.indices;
  let first = Infinity, stop = -Infinity;
  for (let i = start; i < end; i++) { const k = mesh.indices[i]; if (k < first) first = k; if (k + 1 > stop) stop = k + 1; }
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = first * 3; i < stop * 3; i += 3)
    for (let c = 0; c < 3; c++) { const x = mesh.positions[i + c]; if (x < lo[c]) lo[c] = x; if (x > hi[c]) hi[c] = x; }
  const center = [0, 1, 2].map((c) => (lo[c] + hi[c]) * 0.5);
  const detail = { ...(s.detail ?? {}), organRange: [start, end - start],
    organFocus: [...center, Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) * 0.69, 0.48, 0.31, 1.0] };
  return { ...model, structure: { ...s, detail } };
}
export function finish(sp, model, options, card_maps = null) {
  const active = model.structure?.leafFrames != null && model.leaves > 0 && cycle.active(sp, model.settings);
  const plan = active ? cycle.plan(sp, model) : null;
  const raw = reduce_model(sp, model, options);
  if (!active || raw.leaves === 0) return fruit_focus(raw);
  const staged = cycle.grow(sp, { ...raw, structure: { ...raw.structure, ...plan } });
  // The viewer reduces the original leaf slots before rebuilding the
  // staged crown. Preserve which slots started out as native organ cards.
  const structure = { ...staged.structure, nativeOrgans: raw.structure.organs ?? [] };
  return { ...staged, structure, bounds: specimen.placed_bounds(staged.groups) };
}
