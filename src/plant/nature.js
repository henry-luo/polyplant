// Port of plant/nature.ls: TreeGen nature/geometry.js dispatches named
// forms before families. PolyPlant ports the kitchen-garden route and one
// other nature asset, the climbing rose (a tropical vine form). The other
// nature families, and the banana, orchard and spice forms, are not ported.
import * as owners from '../botany/ownership.js';
import * as stages from '../flora/brush_stages.js';
import * as brush from '../botany/brush.js';
import * as kitchen from './kitchen.js';
import * as tropical from './tropical.js';
import * as surface from './nature_surface.js';
import { raise, error } from '../lambda/core.js';

export function family(sp) {
  if (owners.delegated(sp)) return 'flora';
  if (sp.specimen?.collection === 'spices') return 'spices';
  if (sp.specimen?.collection === 'kitchen-garden') return 'kitchen-garden';
  if (sp.specimen?.collection === 'orchard') return 'orchard';
  if (sp.specimen?.collection === 'urban') return 'urban';
  if (sp.specimen == null) return null;
  if (tropical.FORMS.includes(sp.specimen.form)) return 'tropical';
  return null;
}
export function geometry(recipe, sp) {
  const kind = family(sp);
  if (sp.specimen?.form !== 'banana' && kind === 'kitchen-garden') return kitchen.geometry(recipe, sp);
  if (sp.specimen?.form === 'banana' || kind !== 'tropical') raise(error(`Plant nature form ${sp.specimen?.form} is not ported to PolyPlant`));
  const p = brush.settings(recipe, sp);
  const grids = tropical.grow(p);
  if (recipe.bloomStage == null) return brush.finish(p, grids);
  return brush.finish(p, stages.apply_stage(p, grids, recipe), brush.frame(p, grids));
}
// PolyWorld paints large atlases on a thread while the geometry grows.
export function grow(recipe, sp) {
  const batches = geometry(recipe, sp);
  return { ...batches, leafMaps: surface.maps(recipe, sp) };
}
