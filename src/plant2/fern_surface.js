// Port of plant2/fern_surface.ls: TreeGen plants/fern-surfaces.js. Three
// blade swatches and a stipe swatch share the upper-right quarter of the
// close-up foliage atlas.
import * as bark from './bark.js';
import * as mat from './materials.js';

const ridge = (phase, power) => Math.abs(Math.cos(phase * Math.PI)) ** power;
function sample(p, field, panel, u, y) {
  const stem = panel === 2, long_blade = p.broad && !stem;
  const t = long_blade ? ((panel === 3 ? 2 : panel) + (y - 0.05) / 0.9) / 3 : y;
  const x = Math.abs(2 * u - 1);
  const idx = long_blade ? 0 : panel;
  const a = u + 0.317 * idx, b = long_blade ? 2.7 * t : t + 0.271 * idx;
  const pigment = bark.noise(field, a, b, 5, 8) - 0.5;
  const patches = bark.noise(field, a, b, 14, 25) - 0.5;
  const grain = bark.noise(field, a, b, 73, 119) - 0.5;
  const warp = 0.29 * pigment + 0.105 * patches;
  const rib = stem || p.fan ? 0.0 : Math.exp(-x * (p.broad ? 49 : 21)) * (1 - 0.68 * t);
  const branch = stem ? 11 * u : p.fan ? 9 * u + 0.41 * Math.sin(7 * u + panel) * t
    : t * (p.pairs + idx * 0.63) - x * (p.broad ? 4.55 : 1.7) * (1.22 - 0.52 * x) + 0.34 * Math.sin(17 * t + idx);
  const fork = p.fan ? t : x;
  const vein = p.veins * (ridge(branch + warp, 14) * (0.87 - 0.36 * fork) + 0.48 * ridge(2 * (branch + warp) + 0.42 * fork, 11) * fork);
  const edge = stem ? 0.0 : mat.clamp((x - 0.73) * 4 + patches) * (0.6 + 0.37 * Math.sin(18 * t + idx));
  const speckle = bark.noise(field, a, b, 37, 64);
  const fleck = mat.clamp((speckle + 0.34 * patches + 0.19 * pigment - 0.88) * 9);
  const wear = stem ? 0.0 : p.spots * (fleck + edge * (0.54 + patches) + (p.dry ? 0.29 : 0.0));
  const lift = p.veins * rib;
  const shade = 0.87 + 0.18 * pigment + 0.12 * patches + 0.056 * grain + (p.broad ? 0.21 : 0.14) * vein +
    (p.form === 'nest' ? -0.53 : 0.26) * lift - 0.046 * edge;
  const warmth = 0.074 * pigment + 0.056 * patches + 0.05 * vein;
  return {
    r: shade + warmth + 0.12 * wear, g: shade - 0.34 * wear, b: shade - warmth - 0.37 * wear,
    ao: 0.96 + 0.04 * patches - 0.07 * wear, rough: p.rough + 0.14 * pigment + 0.11 * patches + 0.09 * grain + 0.12 * wear - 0.042 * vein,
    h: 0.009 * grain + (p.broad ? 0.04 : 0.023) * vein + 0.11 * lift + 0.027 * patches + 0.035 * pigment - 0.021 * wear,
  };
}
export function panels(recipe, f) {
  const size = Math.trunc(recipe.resolution / 4), n = size * 2;
  const fan = ['delta', 'pedatum'].includes(f), strap = ['nest', 'tongue'].includes(f);
  const broad = strap || ['blue', 'paw'].includes(f), wax = strap || ['paw', 'leather'].includes(f);
  const dry = recipe.variant === 'dry';
  const p = {
    ...recipe, form: f, broad, fan, dry,
    rough: 0.23 + 0.68 * recipe.roughness + (dry ? 0.12 : wax ? -0.074 : fan ? 0.05 : 0.0),
    pairs: strap ? 39 : broad ? 24 : f === 'sword' ? 12 : 7,
  };
  const field = bark.lattice(p.seed);
  const rows = [];
  for (let j = 0; j <= n - 1; j++) {
    const y = ((j % size) + 0.5) / size, layer = Math.trunc(j / size) * 2, samples = [];
    for (let i = 0; i <= n - 1; i++) samples.push(sample(p, field, layer + Math.trunc(i / size), ((i % size) + 0.5) / size, y));
    rows.push(mat.row(samples));
  }
  return rows;
}
export const maps = (recipe, f) => mat.swatch(panels(recipe, f), Math.trunc(recipe.resolution / 2));
