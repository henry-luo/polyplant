// Port of the full-detail step of plant2/detail.ls: grid sampling and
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
  if (options.collision != null && options.collision !== 'none') raise(error('Plant2 colliders are not supported in PolyPlant'));
  const factor = options.lod;
  if (factor == null || factor === 1) return { ...model, colliders: null };
  raise(error('Reduced Plant2 levels are not supported in PolyPlant'));
}
export function finish(sp, model, options, card_maps = null) {
  const raw = reduce_model(sp, model, options);
  if (raw.structure?.leafFrames == null || raw.leaves === 0 || !cycle.active(sp, raw.settings)) return raw;
  const plan = cycle.plan(sp, model);
  const staged = cycle.grow(sp, { ...raw, structure: { ...raw.structure, ...plan } });
  return { ...staged, bounds: specimen.placed_bounds(staged.groups) };
}
