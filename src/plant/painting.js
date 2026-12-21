// Port of plant/painting.ls. Each worker gets the resolved inputs for this
// request. Textures and branches are independent of blade placement, so
// PolyWorld runs them concurrently; PolyPlant paints them in turn.
import * as m from '../botany/mesh.js';
import * as autumn from './autumn.js';
import * as mat from './materials.js';
import * as surface from './leaf_surface.js';

const truthy = (x) => x != null && x !== false && x !== '';
export function jobs(p, b, f, retained, sp) {
  if (p.shader != null || p.epiphytes != null || p.resolution < 128 || p.resolution > 1024) return {};
  const n = mat.size(p, 'bark');
  let wood = null;
  if (retained.wood == null && n <= 1024 && (f.gum != null || f.finish != null || f.evergreen || f.birch || f.aspen ||
    ['furrowed', 'plate', 'paper', 'fine', 'ringed', 'reticulate', 'fibrous', 'scaly', 'mottled', 'rainbow'].includes(p.barkType))) {
    const t = mat.clamp(p.barkDevelopment ?? 0.0);
    wood = { wood: true, size: n, p: { seed: p.seed, tint: autumn.srgb(m.linear(p.bark)),
      skinMix: p.barkDevelopment == null ? 0.0 : (1 - t * t * (3 - 2 * t)) * (f.type === 'ringed' ? 0.42 : 0.92),
      weathering: p.weathering, roughness: p.roughness, lichen: p.lichen, ridges: p.ridges } };
  }
  // Conifers project each shoot into an atlas tile in leaf_surface.maps.
  // The row painter handles independent pixels on ordinary unstaged leaves.
  const compound = ['palmate', 'compound', 'flame', 'floss', 'silk'].includes(p.shape) || truthy(b.compound) || b.pinnae > 0 ||
    (p.shape === 'bloom' && b.fingers != null && b.fingers > 0);
  const maple = ['maple', 'star'].includes(p.shape) || (p.shape === 'bloom' && b.lobes != null && b.lobes > 0);
  const narrow = ['sword', 'scale'].includes(p.shape);
  const analytic = ['needle', 'pine'].includes(p.shape) || b.scales === true;
  const needles = b.spruce ?? b.pine ?? b.branchlet ?? null;
  const eligible = needles == null && p.bloomStage == null;
  const leaf = retained.foliage == null && eligible && p.detail === 'balanced' && p.density > 0 &&
    !['winter', 'dead', 'charred'].includes(p.habit) && autumn.amount(p) === 0
    ? { wood: false, size: p.resolution, profile: b, p: { ...surface.settings(p, sp), compound, maple, narrow, analytic } } : null;
  return { wood, leaf };
}
