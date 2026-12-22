// PolyPlant's entry point. A Plant recipe, {version: 1, generator:
// "treegen", plant: {id, ...settings}}, grows one specimen at full detail
// with its painted bark and leaf maps. Lengths are metres.
import * as catalog from './plant/catalog.js';
import * as recipes from './plant/recipe.js';
import * as controls from './plant/controls.js';
import * as groups from './plant/groups.js';

export { recipes, controls, groups };
// The presets this release grows, in catalogue order.
export const SPECIES = recipes.SPECIES;
export const recipe = (id, settings = {}) => ({ version: 1, generator: recipes.entry(id).generator ?? 'treegen', plant: { ...settings, id } });
// A readable permalink name: "English Oak" is english-oak.
export const slug = (name) => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export function generate(req) {
  const model = catalog.generate(req);
  const triangles = model.groups.reduce((n, g) => n + (g.mesh.indices.length / 3) * g.matrices.length, 0);
  return { ...model, triangles };
}
