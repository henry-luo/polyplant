// Port of plant2/leaf_surface.ls: TreeGen maps.js paintLeaves. The Plant2
// hosts paint their leaf atlas in surface_grid.leaf_rows; the direct
// per-texel painter (maps) is not part of this port.
import * as m from '../botany/mesh.js';
import * as autumn from './autumn.js';
import * as mat from './materials.js';

export function settings(recipe, sp) {
  const custom = ['flower', 'cone', 'fruit'].includes(recipe.organ);
  return { ...recipe, resolution: mat.size(recipe, 'leaf'), shrub: sp.shrub ?? null, custom, season: autumn.amount(recipe),
    gumFlowers: sp.eucalypt != null && recipe.organ === 'flower',
    mixed: custom || (recipe.organ === 'native' && ['apple', 'citrus', 'bloom', 'wattle', 'brush', 'silk', 'flame', 'magnolia', 'floss', 'raceme', 'redbud', 'firebush', 'rhododendron'].includes(recipe.shape)),
    fruit: recipe.organ === 'fruit' || (recipe.organ === 'native' &&
      (['apple', 'citrus'].includes(recipe.shape) || (recipe.shape === 'bloom' && sp.shrub?.berries != null))),
    base: autumn.srgb(m.linear(recipe.leaf)), tip: autumn.srgb(m.linear(recipe.tips)),
    organcolor: custom ? autumn.srgb(m.linear(recipe.organColour)) : null };
}
export function maps() {
  throw new Error('Plant2 direct leaf painting is not ported; the hosts use the leaf painter');
}
