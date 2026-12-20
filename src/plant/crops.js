// Port of plant/crops.ls: TreeGen plants/crop-geometry.js. Track the
// number of draws in each shoot separately so a stage change follows the
// original random stream. PolyPlant ports the sunflower and the rosette crop
// forms (rosette.js); cereal, vine and branching crop forms are not ported.
import * as life from '../botany/reproduction.js';
import * as m from '../botany/mesh.js';
import * as grid from './grid_distance.js';
import * as rng from '../botany/random.js';
import * as s from '../botany/patch.js';
import * as organs from '../botany/organs.js';
import * as flora from '../flora/crop_organs.js';
import * as leaf from './crop_leaves.js';
import * as rosette from './rosette.js';
import { add, sub, mul, min, max, cumsum, raise, error } from '../lambda/core.js';

function sunflower(p, i) {
  const k = 1 + i * (p.young ? 43 : 154);
  const top = s.at(m.ZERO, s.radial(i * s.TURN), i * 0.16, 0.85 * s.vary(p, k, 0.04));
  const out = [s.tube(p, m.ZERO, top, 0.014, 0.008, p.green, 9)];
  for (let j = 0; j <= 13; j++) {
    const node = mul(top, 0.12 + 0.059 * j), d = s.radial(p.phase + j * s.TURN);
    const petiole = s.at(node, d, 0.067, 0.05), q = k + 1 + j * 3;
    out.push(s.tube(p, node, petiole, 0.005, 0.003, p.green),
      leaf.broad(p, q + 1, petiole, d, (0.21 - 0.007 * j) * s.vary(p, q), 0.098 - 0.003 * j, -0.077 + 0.007 * j, 0.058, 'cucumber'));
  }
  if (!p.young) out.push(...flora.sunflower(p, top, k + 43));
  return out;
}
function shoot(p, i) {
  if (rosette.FORMS.includes(p.form)) return rosette.grow(p, i);
  if (p.form === 'sunflower') return sunflower(p, i);
  raise(error(`Crop form ${p.form} is not ported to PolyPlant`));
}
// Frame a complete organ, including its calyx or scar. Measure it after
// applying spread and lean so the camera and isolation draw agree.
function melon_focus(mesh, sites) {
  const site = sites.filter((q) => q.sex === 'female')[0];
  if (site == null) return {};
  const ids = mesh.indices.slice(site.firstIndex, site.firstIndex + site.indices);
  const first = min(ids), count = max(ids) + 1 - first;
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 3 * first; i < 3 * (first + count); i += 3)
    for (let c = 0; c < 3; c++) { lo[c] = Math.min(lo[c], mesh.positions[i + c]); hi[c] = Math.max(hi[c], mesh.positions[i + c]); }
  const center = mul(add(lo, hi), 0.5);
  const out = m.unit([center[0], 0.0, center[2]]);
  const direction = add(out, [-out[2] * 1.04, 0.58, out[0] * 1.04]);
  return { detail: { organFocus: [...center, max(sub(hi, lo)) * 0.61, ...direction], organRange: [site.firstIndex, site.indices] } };
}
export function grow(recipe, profile) {
  const n = recipe.density === 0 ? 0 : Math.max(1, Math.trunc(Math.floor(profile.count * recipe.density *
    (recipe.variant === 'sparse' ? 0.53 : 1.0) + 0.5)));
  const staged = recipe.bloomStage != null;
  const young = !staged && recipe.variant === 'young', ripe = staged ? recipe.bloomStage >= 200 : recipe.variant === 'ripe', dry = recipe.variant === 'dry';
  // PolyWorld names this `leaf`; renamed so the crop_leaves import stays visible.
  const foliage = s.mix(m.linear(recipe.leaf), m.linear('#cba052'), dry ? 0.83 : young ? 0.13 : ripe ? 0.26 : 0.0);
  const green = staged ? s.mix(m.linear(recipe.leaf), m.linear('#b08944'), life.dry(recipe)) : foliage;
  const produce = staged ? life.color(recipe, mul(green, 1.57), m.linear(recipe.tips), m.linear('#82532c'))
    : s.mix(s.mix(m.linear(recipe.tips), green, young ? 0.82 : 0.0), m.linear('#d5af77'), dry ? 0.72 : 0.0);
  const p = {
    ...recipe, staged, flowering: staged && recipe.bloomStage <= 100, gain: staged ? life.scale(recipe) : 1.0,
    count: n, form: profile.form, w: profile.spread, ratio: recipe.spread / profile.spread,
    phase: rng.draw(recipe.seed, 0) * Math.PI * 2, young, ripe, green, produce,
  };
  const parts = [];
  for (let i = 0; i <= n - 1; i++) parts.push(...shoot(p, i));
  const offsets = cumsum([0, ...parts.map((b) => b.indices.length)]);
  const sites = [];
  parts.forEach((b, i) => {
    if (b.organ != null) sites.push({ ...b.organ,
      ...(staged && b.organ.origin !== 'storage' ? { sex: b.organ.sex || 'bisexual', maturity: life.progress(p) } : {}),
      owner: organs.owner(b.organ), firstIndex: offsets[i] });
  });
  const mesh = m.merge(parts);
  const focus = p.form === 'watermelon' && !p.projection ? melon_focus(mesh, sites) : {};
  return { wood: m.EMPTY, foliage: mesh, leaves: n, method: 'crop', structure: { surfaceGrids: grid.surfaces(parts), produce: sites, ...focus } };
}
