// Port of plant2/foliage_worker.ls. Keep card generation and occlusion on
// the same heap. Wood uses the returned light field, so both materials see
// exactly the same canopy. Wind weights (motion.weights) are not computed:
// PolyPlant's viewer has no wind animation.
import * as grid from './blade_grid.js';
import * as shade from './shade.js';

export function build(p, plans) {
  const g = grid.build(p, plans.filter((s) => s.n > 0).flatMap((s) => grid.spray(p, s)));
  const count = g.links.length;
  const light = count > 0 ? shade.field(g.mesh, count, p) : null;
  const lit = shade.apply_field(g.mesh, light, p);
  return { ...g, mesh: { ...lit, wind: null }, light };
}
