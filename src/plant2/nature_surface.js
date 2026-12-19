// Port of plant2/nature_surface.ls: TreeGen nature/texture.js. Stem,
// lamina, petal and fruit share four relief tiles. Each surface takes its
// pigment from the vertex stream. The fruit skins (fruit_skin.ls) of the
// orchard, kitchen-garden, spice and banana forms are not ported.
import * as bark from './bark.js';
import * as mat from './materials.js';
import { raise, error } from '../lambda/core.js';

function sample(p, data, tile, u, v) {
  const q = Math.abs(u - 0.5) * 2;
  const grain = bark.noise(data, u, v, 89, 101) - 0.5;
  const warp = bark.noise(data, u, v, 6, 9) - 0.5;
  const cloud = bark.noise(data, u, v, 12, 19) - 0.5;
  if (tile === 3 && p.fruitSkin != null) raise(error('Plant2 fruit skins are not ported to PolyPlant'));
  const elevation = 0.49 + 0.083 * grain + 0.15 * cloud + 0.23 * warp;
  const tone = 0.943 + 0.087 * cloud + 0.072 * grain + 0.096 * warp;
  let delta;
  if (tile === 0) {
    const fibre = bark.noise(data, u + 0.017 * warp, v, 43, 5);
    const crack = Math.max(0.0, 0.35 - fibre);
    delta = [0.24 * fibre - 0.36 * crack, 0.11 * (fibre - 0.55) - crack * 0.3];
  } else if (tile === 1) {
    const coord = p.fruitSkin === 'banana' ? v * 57 - 0.64 * q - 0.19 * q * q + 0.13 * warp
      : p.parallel ? u * 18 + 0.13 * Math.sin(7 * v) : v * p.ribs - q * 0.98 - q * q * 0.42;
    const rib = Math.exp(-q * 58) + Math.max(0.0, Math.cos(2 * Math.PI * coord)) ** 12 * 0.54;
    const network = Math.exp(-bark.cells(data, u, v, 27, 33) * 16);
    delta = p.fruitSkin === 'banana' ? [0.28 * rib, p.veins * (0.23 * rib - 0.049)]
      : [0.74 * (0.26 * rib + 0.108 * network), p.veins * (0.124 * rib + 0.047 * network - 0.032)];
  } else if (tile === 2) {
    const pleat = p.kitchen ? 0.19 * Math.sin(u * 38 + 4 * v + warp + cloud)
      : p.fruitSkin === 'papaya' ? 0.32 * Math.sin(u * 59 + 3 * v + warp + cloud) : Math.sin(u * 95 + 5 * v + warp);
    const fleck = p.spots ? Math.max(0.0, bark.noise(data, u, v, 34, 31) - 0.61) * (1 - v) ** 2 : 0.0;
    delta = [pleat * 0.097 + grain * 0.07, 0.045 * pleat - 0.048 * (1 - v) ** 3 - fleck * 1.27];
  } else if (p.lichen) {
    const ridges = Math.exp(-bark.cells(data, u, v, 11, 15) * 9);
    delta = [0.24 * ridges, 0.22 * ridges - 0.094];
  } else if (p.fungus) {
    const pit = p.morel ? Math.min(1.0, bark.cells(data, u, v, 17, 14) * 4) : 0.29 * Math.max(0.0, cloud);
    delta = [-0.41 * pit, -0.46 * pit];
  } else delta = [0.22 * grain, 0.11 * grain];
  const h = Math.fround(mat.clamp(0.5 + (elevation + delta[0] - 0.5) * (p.veins / 0.74)));
  const shade = tone + delta[1];
  // Only the cap has the wet cuticle. Keep the fibrous stalk matte.
  const rough = tile === 3 && p.glossy ? 0.29 + warp * 0.19 : p.roughness;
  return { r: shade, g: shade + 0.015 * cloud, b: shade - 0.02 * warp, h, ao: (205 + h * 55) / 255, rough: rough + 0.082 * grain + 0.11 * cloud };
}
export const settings = (recipe, sp) => ({
  ...recipe, kitchen: ['kitchen-garden', 'spices'].includes(sp.specimen.collection),
  fruitSkin: sp.id === 460 ? 'banana' : sp.id === 1519 ? 'blue-passion' : ['kitchen-garden', 'spices'].includes(sp.specimen.collection) ? 'garden-' + sp.specimen.fruit
    : sp.specimen.collection === 'orchard' ? sp.specimen.form : null,
  ribs: 6 + (recipe.seed % 8), lichen: sp.kind === 'lichen', spots: sp.specimen.collection === 'epiphytes',
  parallel: ['strap', 'tube', 'thread', 'rush'].includes(sp.specimen.blade) || ['bamboo', 'marine', 'succulent', 'epiphyte', 'marsh'].includes(sp.kind) ||
    ['ti', 'cane', 'tulip', 'cattail', 'espeletia'].includes(sp.specimen.form),
});
function scan(p, n) {
  const data = bark.lattice(p.seed);
  const half = Math.trunc(n / 2);
  const rows = [];
  for (let j = 0; j <= n - 1; j++) {
    const y = ((j % half) + 0.5) / half, layer = Math.trunc(j / half) * 2, samples = [];
    for (let i = 0; i <= n - 1; i++) samples.push(sample(p, data, layer + Math.trunc(i / half), ((i % half) + 0.5) / half, y));
    rows.push(mat.row(samples));
  }
  return rows;
}
export function fungus(n, seed, morel, glossy) {
  if (![64, 128, 256, 512].includes(n)) raise(error('Invalid fungus atlas resolution'));
  const p = { seed, veins: 0.74, roughness: 0.76, ribs: 6 + (seed % 8), fungus: true, morel, glossy };
  return mat.swatch(scan(p, n), n);
}
export function maps(recipe, sp) {
  const n = mat.size(recipe, 'leaf');
  return mat.foliage(scan(settings(recipe, sp), n), n, recipe.shader);
}
