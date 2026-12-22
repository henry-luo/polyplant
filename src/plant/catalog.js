// Port of the TreeGen host path of plant/catalog.ls. A Plant recipe
// grows one balanced or close-up specimen with its generated materials.
// Forests, ground tiles, atlases, rigs, reduced levels and editable
// rebuilds are not part of PolyPlant.
import * as r from './recipe.js';
import * as owners from '../botany/ownership.js';
import * as cycle from '../flora/tree_cycle.js';
import * as selection from './selection.js';
import * as cards from './cards.js';
import * as crops from './crops.js';
import * as grass from './grass.js';
import * as wild from './wild_grass.js';
import * as fern from './fern.js';
import * as nature from './nature.js';
import * as specimen from './specimen.js';
import * as detail from './detail.js';
import * as grain from './bark.js';
import * as design from './leaf_design.js';
import * as paint from './painting.js';
import * as textures from './material_worker.js';
import * as leaf_surface from './leaf_surface.js';
import * as growth from './growth.js';
import * as bush from './shrub.js';
import * as leaves from './leaves.js';
import * as foliage_grid from './foliage_worker.js';
import * as wood from './wood.js';
import * as shade from './shade.js';
import * as tree from './structure.js';
import * as conditions from './conditions.js';
import WOODY_DATA from '../../data/plant/woody.json' with { type: 'json' };
import { raise, error } from '../lambda/core.js';

// Imported presets carry their origin. Their trees and shrubs use the woody rig.
export const WOODY = [...WOODY_DATA, ...r.SPECIES.filter((sp) => sp.origin != null && ['tree', 'shrub'].includes(sp.kind)).map((sp) => sp.name)];
export const entry = (id) => r.entry(id);
import { generate as seedthree } from '../seedthree/generate.js';
export const supported = (sp) => sp.generator === 'seedthree' || ['grass', 'crop', 'fern'].includes(sp.kind) || WOODY.includes(sp.name) || nature.family(sp) != null;

const truthy = (x) => x != null && x !== false && x !== '';
const or = (a, b) => (truthy(a) ? a : b);

// PolyWorld runs the foliage worker on a thread while the wood grows. Here
// the two run in turn, which yields the same meshes.
function host(p, field, cards = false) {
  const axes = p.bush ? bush.grow(p) : tree.grow(p);
  const local = p.site != null || p.epiphytes != null || p.shader != null || p.habit === 'uprooted';
  const prepared = local ? leaves.grow(p, axes, cards) : leaves.prepare(p, axes, cards);
  const blades = prepared.plans != null ? foliage_grid.build(prepared.parameters, prepared.plans) : null;
  const bark = wood.grow(p, axes, field);
  const grids = blades ?? prepared;
  if (p.close && !p.bush && grids.links.length > 0 && !p.staged) raise(error('Plant close-up crowns are not ported'));
  const canopy = grids;
  const count = canopy.links.length;
  const light = blades != null ? grids.light : !cards && count > 0 ? shade.field(canopy.mesh, count, p) : null;
  const foliage = blades != null ? grids.mesh : shade.apply_field(canopy.mesh, light, p);
  const wood_mesh = shade.apply_field(bark.mesh, light, p);
  const feather = or(p.wax, p.feather != null);
  return { wood: wood_mesh, foliage, method: p.bush ? 'shrub' : p.conifer != null ? 'conifer' : 'broadleaf',
    leaves: count, structure: {
      axes: bark.axes, ...(bark.site ?? {}), rootForks: bark.offset, curvedFans: p.curved, pairedLeaflets: feather, keepBlades: p.traveller,
      rosettes: or(or(p.yucca, p.quiver), p.dragon),
      anchorShoots: [p.wax, p.feather != null, p.traveller, p.yucca, p.quiver, p.dragon, p.conifer != null, p.crooked, p.shrub?.anchorShoots === true,
        ['Andean Oak', 'Kauri', 'Monkey Puzzle', 'Outeniqua Yellowwood'].includes(p.species)].reduce((a, b) => or(a, b)),
      rigLinks: bark.links, lodGrids: bark.grids, tipCaps: bark.caps, stems: bark.stems, leafFrames: canopy.frames,
      leafLinks: canopy.links.flatMap((link) => [link[0] === 0 ? 0 : link[0] + bark.offset, link[1]]),
      organs: canopy.organs, detail: canopy.detail ?? null } };
}
function woody(sp, recipe, options) {
  // site.simulate grows nothing without growth settings, and
  // site.parameters then keeps the recipe.
  if (recipe.growth != null) raise(error('Plant growth simulation is not ported'));
  const evaluated = recipe;
  const retained = {};
  const surface = conditions.material(evaluated);
  const pattern = grain.pattern(surface);
  const blade = design.profile(surface, sp);
  const jobs = paint.jobs(surface, blade, pattern, retained, sp);
  const field = grain.field(surface, null, pattern);
  const trunk = surface.scars === evaluated.scars && surface.barkType === evaluated.barkType ? field : grain.field(evaluated, field.data);
  const p = growth.evaluate(sp, evaluated, recipe.height, field.data, blade);
  const source = host({ ...p, staged: cycle.active(sp, evaluated), ...(p.autumn ? { seasonNoise: field.data } : {}) }, trunk, false);
  if (p.epiphytes != null) raise(error('Plant mounted epiphytes are not ported'));
  const mounted = evaluated.bloomStage == null ? source
    : { ...source, foliage: { ...source.foliage, uvs: source.foliage.uvs.map((x, i) => (i % 2 === 0 ? x : x * 0.875)) } };
  const batches = conditions.apply_condition(p, mounted);
  const colors = jobs.leaf != null ? textures.paint(jobs.leaf, { data: field.data }) : null;
  const wood_maps = jobs.wood != null ? textures.paint(jobs.wood, field) : null;
  const foliage = batches.foliage.positions.length === 0 ? null : colors != null ? colors : leaf_surface.maps(surface, sp, field.data, blade);
  return finish(sp, options, evaluated, { ...batches, leafMaps: foliage, woodMaps: wood_maps, barkField: field }, retained);
}

// Shader graphs are not ported, so shader.bake keeps every batch as it is.
function finish(sp, options, recipe, batches, retained) {
  if (recipe.shader != null) raise(error('Plant shader graphs are not supported in PolyPlant'));
  return specimen.treegen(sp, options, recipe, { ...batches, retained });
}
function full(sp, recipe, options) {
  if (!supported(sp)) raise(error('Plant has catalogue data only for ' + sp.name));
  if (WOODY.includes(sp.name)) return woody(sp, recipe, options);
  // rebuild.materials keeps nothing for a new plant.
  const retained = {};
  if ((recipe.asset === 'nature' && recipe.detail !== 'cards' && recipe.density !== 0) || owners.epiphyte(sp)) {
    const settings = recipe.asset === 'nature' ? recipe : { ...recipe, asset: 'nature' };
    return finish(sp, options, settings, nature.grow(settings, sp), retained);
  }
  // The patch flag selects the distance atlas painter. All specimens have
  // geometry, including grasses whose distant silhouettes are painted.
  if (recipe.detail !== 'cards') {
    if (sp.kind === 'fern') return finish(sp, options, recipe, fern.grow(recipe, sp.profile), retained);
    if (sp.kind === 'crop') return finish(sp, options, recipe, crops.grow(recipe, sp.profile), retained);
    if (sp.name === 'Páramo Grass') return finish(sp, options, recipe, grass.tussock(recipe, sp.profile), retained);
    const blades = sp.meadow ? grass.grow(recipe, sp.profile) : wild.grow(recipe, sp.profile);
    return finish(sp, options, recipe, blades, retained);
  }
  // The painted card atlas (projection.maps) is not ported, so PolyPlant
  // leaves explicit cards without leaf maps.
  const card = cards.grow(recipe);
  return finish(sp, options, recipe, { ...card, leafMaps: null }, retained);
}
function derived(sp, model, recipe, options) {
  if (options.levels != null || options.l3 != null || (options.rig != null && options.rig !== false)) raise(error('Plant levels and rigs are not supported in PolyPlant'));
  return detail.finish(sp, model, options);
}
function plant(options) {
  if (options.generator != null && options.generator !== 'treegen') raise(error('Expected a TreeGen recipe'));
  if (options.version != null && options.version !== 1) raise(error('Unknown Plant recipe version'));
  const request = selection.request(options);
  const sp = r.lookup(request);
  const recipe = r.resolve(sp, request);
  const source = full(sp, recipe, options);
  return derived(sp, source, recipe, options);
}
export function generate(options) {
  if (options.generator === 'seedthree') return seedthree(r.entry(options.plant.id), options);
  // Version 2 recipes run the botanical lifecycle, which is not part of this release.
  if (options.generator === 'treegen' && options.version === 2) raise(error('Botanical (version 2) Plant recipes are not ported in this release'));
  if (['flora', 'atlas', 'forest', 'ground'].includes(options.generator)) raise(error(`Plant ${options.generator} recipes are not supported in PolyPlant`));
  return plant(options);
}
