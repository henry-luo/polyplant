// Port of plant2/patch_surface.ls: TreeGen flower-surface.js panels shared
// by grass and crops. Crop epidermis and venation replace panels 3 and 0
// per crop-surfaces.js.
import * as mat from './materials.js';
import * as bark from './bark.js';
import { or } from '../lambda/core.js';

export function plain(p, panel, i, j, size) {
  const u = ((i + 0.5) / size - 0.5) * 2.2, t = (j + 0.5) / size;
  const grain = Math.sin(i * 259.3 + j * 126.1 + p.seed) * Math.sin(66 * i - 97 * j);
  const veins = Math.cos((u + 0.028 * Math.sin(10 * t + u * 5)) * 44 + Math.sin(u * 31));
  const rib = Math.exp(-Math.abs(u) * 33);
  const line = Math.sin((p.meadow ? u * 8 : t * 11 - Math.abs(u) * 3) * Math.PI) ** 10;
  const bump = ['apple', 'citrus'].includes(p.shape) ? 0.35 + 0.48 * grain + 0.16 * Math.sin(17 * u + Math.sin(29 * u) + t * 3)
    : Math.sin(u * 32) ** 2 * Math.cos(t * 82) ** 2;
  const shade = panel === 0 ? 0.83 + 0.14 * rib + 0.11 * line + 0.05 * grain + 0.04 * veins
    : panel === 3 ? 0.85 + 0.14 * bump + 0.055 * grain
    : 0.91 + 0.041 * veins + 0.041 * grain + 0.032 * Math.sin(12 * t + u * 6);
  const h = panel === 0 ? 0.13 * rib + 0.038 * line + 0.008 * grain : panel === 3 ? 0.076 * bump : 0.01 * veins + 0.01 * grain;
  return { r: shade, g: shade, b: shade, h, ao: 245 / 255, rough: or(p.leafRoughness, 0.25 + 0.55 * p.roughness) + 0.06 * grain };
}
function skin(p, field, u, t, grain, mottle, detail) {
  const spots = mat.clamp((detail + 0.13) * 1.85) ** 6;
  const stripes = bark.noise(field, u, t, 61, 4) - 0.5;
  const speckle = p.form === 'watermelon' ? 0.24 * spots + 0.17 * stripes + 0.18 * detail
    : p.stipple ? 0.17 * spots + 0.094 * stripes : 0.033 * detail;
  const shade = 0.93 + 0.067 * mottle + 0.048 * grain + speckle;
  const warmth = 0.02 * grain + 0.022 * detail;
  return {
    r: shade + warmth, g: shade, b: shade - warmth, ao: 245 / 255,
    h: 0.006 * grain + 0.005 * detail + (p.stipple ? 0.029 * spots : 0.003 * stripes),
    rough: (p.glossy ? 0.13 : 0.29) + 0.39 * p.roughness + 0.075 * detail,
  };
}
function blade(p, u, t, grain, mottle, detail) {
  // The watermelon surface fans out over five lobes. Repeat the midrib
  // and its branching veins in each lobe, accounting for the UV inset.
  const angle = (u - 0.5) * 5 / 0.89;
  const half = p.form === 'watermelon' ? Math.abs(angle - Math.floor(angle + 0.5)) * 2 : Math.abs(u - 0.5) * 2;
  const rib = Math.exp(-half * (31 + 22 * t)) * (1 - 0.78 * t);
  const branch = (p.straight ? u * 14 : 7 * (t - 0.234 * half - 0.073 * half * half)) + 0.12 * mottle;
  const vein = Math.abs(Math.cos(branch * Math.PI)) ** 17 * (1 - 0.41 * half);
  const side = Math.abs(Math.cos(Math.PI * (branch * 3.7 + half * 7 + 0.41 * detail))) ** 9;
  const mottling = p.form === 'courgette' ? 0.25 * mat.clamp(3 * mottle + 0.37) * side : 0.022 * side;
  const shade = 0.857 + 0.133 * mottle + 0.065 * grain + 0.085 * detail + 0.16 * vein + 0.24 * rib + mottling;
  const warmth = 0.025 * detail + 0.046 * mottle;
  return {
    r: shade + warmth, g: shade, b: shade - warmth, ao: 245 / 255,
    h: 0.012 * grain + 0.026 * detail + 0.032 * vein + 0.087 * rib + 0.009 * side,
    rough: (p.waxy ? 0.22 : 0.32) + 0.5 * p.roughness + 0.087 * detail,
  };
}
function crop(p, field, panel, u, t) {
  const grain = bark.noise(field, u, t, 161, 132) - 0.5;
  const mottle = bark.noise(field, u, t, 9, 12) - 0.5;
  const detail = bark.noise(field, u, t, 39, 44) - 0.5;
  return panel === 3 ? skin(p, field, u, t, grain, mottle, detail) : blade(p, u, t, grain, mottle, detail);
}
export function panels(recipe, sp) {
  const size = Math.trunc(recipe.resolution / 4), n = size * 2;
  const f = sp.profile.form;
  const p = {
    ...recipe, form: f, meadow: sp.meadow || (sp.kind === 'grass' && !sp.patch),
    straight: ['leek', 'onion', 'wheat', 'rice', 'maize', 'barley', 'millet', 'oats', 'rye', 'sorghum'].includes(f),
    waxy: ['cabbage', 'canola', 'leek'].includes(f), glossy: ['eggplant', 'pepper', 'strawberry', 'tomato'].includes(f),
    stipple: ['cucumber', 'courgette', 'watermelon'].includes(f),
  };
  const field = sp.kind === 'crop' ? bark.lattice(recipe.seed) : null;
  const rows = [];
  for (let j = 0; j <= n - 1; j++) {
    const y = j % size, layer = Math.trunc(j / size) * 2, samples = [];
    for (let i = 0; i <= n - 1; i++) {
      const x = i % size, panel = layer + Math.trunc(i / size);
      samples.push(sp.kind === 'crop' && (panel === 0 || panel === 3) ? crop(p, field, panel, (x + 0.5) / size, (y + 0.5) / size)
        : plain(p, panel, x, y, size));
    }
    rows.push(mat.row(samples));
  }
  return rows;
}
export const maps = (recipe, sp) => mat.swatch(panels(recipe, sp), Math.trunc(recipe.resolution / 2));
