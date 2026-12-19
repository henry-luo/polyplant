// Port of plant2/bark.ls: periodic lattice noise and fissured bark from
// TreeGen noise.js and bark.js.
import * as j from './junction.js';
import * as grid from './surface_grid.js';
import * as recipes from './recipe.js';

const clamp = (x) => Math.min(1.0, Math.max(0.0, x));
const smooth = (x) => j.smooth(x, 0.0, 1.0);

export const noise = (data, u, v, w, h) => grid.sample(data, u, v, w, h);
export const cells = (data, u, v, w, h) => grid.distances(data, u, v, w, h);
// Every bark frequency is an integral index into the 256-wide lattice.
export const lattice = (seed) => grid.lattice(seed);
// The trunk, contours and both textures sample the same seed. A standalone
// caller can still build the field directly from its recipe.
export function field(p, lattice_data = null, info = null) {
  const data = lattice_data == null ? lattice(p.seed) : lattice_data;
  const sites = [];
  for (let row = 0; row <= 2; row++)
    for (let i = 0; i <= 3; i++) {
      const r = Array.from({ length: 7 }, (_, q) => data[(row + q * 7) * 256 + i + q * 5]);
      sites.push({ size: (0.38 + 0.62 * r[4]) * smooth((p.scars - r[1]) * 6), x: 0.36 + r[2] * 0.28, y: 0.38 + r[3] * 0.24,
        slant: (r[5] - 0.5) * 0.7, stretch: 0.81 + r[6] * 0.34 });
    }
  const profile = info == null ? pattern(p) : info;
  return { ...profile, data, sites };
}
function finish(p, name, periods) {
  const shag = p.barkType === 'shaggy', red = name === 'Northern Red Oak', gold = name === 'Golden Ash';
  const horn = name === 'European Hornbeam', satin = p.barkType === 'satin';
  if ((p.barkType === 'reticulate' && ['Northern Red Oak', 'Weeping Willow', 'Sweet Chestnut', 'American Elm', 'Black Walnut'].includes(name)) ||
    (shag && ['Sugar Maple', 'Silver Maple'].includes(name)) ||
    (p.barkType === 'diamond' && ['Eastern Cottonwood', 'Small-leaved Lime', 'Golden Ash'].includes(name)))
    return { seam: true, shag, red, gold, w: periods[shag ? 20 : red ? 14 : 17],
      h: periods[shag ? 4 : gold ? 9 : 5], holeW: periods[37], holeH: periods[7],
      along: periods[9], across: periods[13] };
  if (p.barkType === 'smooth' && ['European Beech', 'Common Box', 'American Beech', 'European Hornbeam',
    'African Baobab', 'Grandidier’s Baobab', 'Indian Banyan', 'Moreton Bay Fig', 'Sacred Fig', 'Silk Floss Tree', 'Blue Palo Verde', 'Fever Tree'].includes(name))
    return { fluted: true, horn, green: ['Fever Tree', 'Blue Palo Verde'].includes(name),
      w: periods[horn ? 13 : 8], h: periods[horn ? 2 : 3], across: periods[13], wrinkle: periods[85], spots: periods[16] };
  if ((p.barkType === 'lenticel' && ['Red Maple', 'Japanese Maple'].includes(name)) || (satin && name === 'Tibetan Cherry'))
    return { satin, red: name === 'Red Maple', w: periods[satin ? 8 : 21], h: periods[satin ? 73 : 109],
      stripeW: periods[3], stripeH: periods[31], crackW: periods[15], crackH: periods[4] };
  if (['block', 'diamond', 'cork'].includes(p.barkType) ||
    (p.barkType === 'scaly' && !['European Larch', 'Japanese Larch', 'Tamarack', 'Monkey Puzzle'].includes(name)))
    return { plates: true, block: p.barkType === 'block', diamond: p.barkType === 'diamond', scaly: p.barkType === 'scaly',
      w: periods[13], h: periods[9], cw: periods[10], ch: periods[5], fw: periods[26], fh: periods[21] };
  if (['fibrous', 'box', 'stringybark', 'ironbark', 'shaggy'].includes(p.barkType) &&
    !(p.barkType === 'fibrous' && ['Giant Sequoia', 'Dawn Redwood', 'Coast Redwood', 'Bald Cypress'].includes(name))) {
    const iron = p.barkType === 'ironbark', box = p.barkType === 'box', strand = p.barkType === 'stringybark';
    return { fibres: true, iron, box, strand, shag,
      w: periods[iron ? 17 : shag ? 10 : box ? 23 : 31],
      h: periods[shag ? 2 : box ? 8 : iron ? 4 : 3],
      fw: periods[strand ? 118 : 64], fh: periods[strand ? 4 : 9], along: periods[9] };
  }
  if (['smooth', 'lenticel', 'satin'].includes(p.barkType) && !(p.barkType === 'lenticel' && name === 'Quaking Aspen'))
    return { pores: true, satin, strength: p.barkType === 'smooth' ? 0.17 : satin ? 0.68 : 1.0,
      w: periods[satin ? 10 : 24], h: periods[90], along: periods[148], dots: periods[92] };
  if (p.barkType === 'fine' && ['Fiddle-leaf Fig', 'Lancewood', 'Lilly Pilly', 'Sweet Orange', 'Tawa',
    'Chilean Firebush', 'Golden Wattle', 'Golden Chain Tree', 'Persian Silk Tree', 'Tualang'].includes(name))
    return { grain: true, w: periods[28], h: periods[9], fh: periods[118] };
  if (p.barkType === 'scroll' && ['Paperbark Maple', 'Andean Polylepis'].includes(name)) {
    const maple = name === 'Paperbark Maple';
    return { curled: true, w: periods[maple ? 11 : 18], h: periods[maple ? 9 : 13] };
  }
  if ((p.barkType === 'lace' && name === 'American Sycamore') || (p.barkType === 'scribbly' && name === 'Scribbly Gum')) {
    const plane = name === 'American Sycamore';
    return { patches: true, plane, w: periods[plane ? 8 : 9], h: periods[plane ? 11 : 5],
      along: periods[5], across: periods[9], freq: periods[7] };
  }
  if (['lace', 'spotted', 'scribbly', 'ribbon'].includes(p.barkType) || (p.barkType === 'scroll' && name !== 'Himalayan Birch')) {
    const sheet = p.barkType === 'scroll', long = p.barkType === 'ribbon';
    return { shell: true, sheet, long, pale: p.barkType === 'scribbly', lace: p.barkType === 'lace', tinted: ['lace', 'spotted'].includes(p.barkType),
      w: periods[13], h: periods[9], pw: periods[long ? 21 : sheet ? 6 : 8], ph: periods[long ? 3 : sheet ? 14 : 7] };
  }
  if (p.barkType === 'reticulate' && name !== 'Ginkgo')
    return { net: true, w: periods[17], h: periods[5], fw: periods[28], fh: periods[8] };
  return null;
}
// Gum bark has four ages. Compute their colours once for both painters.
function gum_profile(s, periods) {
  const layers = [0.0, 0.46, 0.83, 1.0].map((a) => {
    const warm = s.warm * (1 - a), cool = s.cool * smooth(a);
    return { age: a, tint: [1 + warm - cool * 0.54, 1 - 0.4 * warm, 1 - warm + cool] };
  });
  return { w: periods[s.across], h: periods[s.along], contrast: s.contrast, layers };
}
export function pattern(p) {
  const name = p.barkSource != null && p.barkSource !== 'native' ? p.barkSource : p.species;
  const plate = p.barkType === 'plate', evergreen = recipes.RULES.evergreenBark[name] === p.barkType;
  const skin = recipes.RULES.gumBark[name], scale = p.grooveScale;
  const periods = Array.from({ length: 256 }, (_, k) => Math.min(255, Math.max(2, Math.trunc(Math.floor(k / scale + 0.5)))));
  const birch = (['Silver Birch', 'Paper Birch', 'River Birch', 'Mountain Birch'].includes(name) && p.barkType === 'paper') ||
    (name === 'Himalayan Birch' && p.barkType === 'scroll');
  const folded = evergreen && ['Italian Cypress', 'Monterey Cypress', 'Cabbage Tree', 'Joshua Tree'].includes(name);
  const folds = folded ? { folds: true, cabbage: name === 'Cabbage Tree', w: Math.min(253, periods[name === 'Monterey Cypress' ? 12 : 18]),
    h: Math.min(253, periods[name === 'Cabbage Tree' ? 19 : name === 'Joshua Tree' ? 11 : 6]),
    fw: Math.min(253, periods[82]), fh: Math.min(253, periods[6]) } : null;
  const fine = birch || ['smooth', 'lenticel', 'satin', 'lace', 'spotted', 'scribbly'].includes(p.barkType);
  return { periods, finish: evergreen ? folds : finish(p, name, periods), evergreen,
    gum: skin != null && skin.type === p.barkType ? gum_profile(skin, periods) : null,
    active: evergreen || ['block', 'diamond', 'cork', 'plate', 'furrowed', 'reticulate', 'shaggy', 'scaly', 'fibrous', 'stringybark', 'ironbark', 'box'].includes(p.barkType),
    type: p.barkType, species: name, grooveScale: p.grooveScale, depth: p.grooveDepth, lean: p.grainLean,
    aspen: name === 'Quaking Aspen' && p.barkType === 'lenticel',
    plainFine: p.barkType === 'fine',
    birch, skinWeight: fine ? 0.24 : 1.0,
    mask: ['smooth', 'lenticel', 'satin', 'spotted', 'scribbly'].includes(p.barkType) ? 0.25
      : p.barkType === 'paper' ? 0.45 : p.barkType === 'fine' ? 0.6 : 1.0,
    w: periods[plate ? 10 : 19], h: periods[plate ? 8 : 4], factor: plate ? 5.2 : 3.3,
    fw: periods[plate ? 11 : 24], fh: periods[plate ? 12 : 5] };
}
const CLEAR = [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0];
function socket(s, x, y, grain, chip, grit, aspen) {
  const dy = (y - s.y) / s.size, dx = (x - s.x) / s.size + dy * s.slant;
  const d2 = aspen ? (0.94 * Math.abs(dx) + 1.24 * Math.abs(dy + 0.57 * dx * dx)) ** 2 : 1.44 * dx * dx + s.stretch * dy * dy;
  const bend = (1 - smooth(d2 / 0.105)) * s.size;
  const d = Math.max(0.0, Math.sqrt(d2) * 7.6 + chip * 0.29 + grit * 0.17);
  const core = 1 - smooth((d - 0.27) * 2.6);
  const wound = 1 - smooth(Math.abs(d - 0.53) * 6);
  const rim = (1 - smooth(Math.abs(d - 0.86) * 2.75)) * (0.91 + grain);
  if (d2 >= 0.105) return CLEAR;
  return [-dx * bend * 0.188, dy * bend * 0.054, 0.41 * rim - 0.39 * wound - 0.32 * core,
    core, wound, rim, Math.sin(d * 30 + 1.9 * grit) * (1 - smooth(d * 0.74))];
}
export function sample(f, u, v) {
  const drift = noise(f.data, u, v, 5, 3) - 0.5, grain = noise(f.data, u, v, 15, 8) - 0.5;
  const chip = noise(f.data, u, v, 47, 31) - 0.5, grit = noise(f.data, u, v, 133, 119) - 0.5;
  const sx = (u - Math.floor(u)) * (f.aspen ? 2 : 4), sy = (v - Math.floor(v)) * 3;
  const s = f.sites[Math.trunc(Math.floor(sy)) * 4 + Math.trunc(Math.floor(sx))];
  const scar = s.size > 0 && f.type !== 'ringed' ? socket(s, sx - Math.floor(sx), sy - Math.floor(sy), grain, chip, grit, f.aspen) : CLEAR;
  const x = u + 0.061 * drift + 0.024 * grain + 0.009 * chip + 0.003 * grit + (f.lean * Math.sin(2 * Math.PI * v)) / 6.283185 + scar[0];
  const y = v + 0.058 * grain + 0.016 * chip + 0.005 * grit + scar[1];
  const furrows = ['plate', 'furrowed'].includes(f.type);
  const edge = !f.evergreen && furrows ? cells(f.data, x, y, f.w, f.h) : 1.0;
  const groove = 1 - smooth(edge * f.factor + 0.32 * chip);
  const face = noise(f.data, x, y, f.fw, f.fh);
  const pattern = f.gum != null ? grid.shed(f.gum, f.data, u, v, drift, grain, chip, grit)
    : f.finish != null ? grid.finish_pattern(f.finish, f.data, x, y, u, v, drift, grain, chip, grit, face)
    : grid.special_pattern(f, x, y, u, v, drift, grain, chip, grit, face, clamp(scar[3] + scar[4]), scar[5]);
  const relief = scar[2] + f.depth * (pattern == null && !furrows ? 0.0
    : pattern == null ? 0.52 * (face - 0.5) + 0.26 * chip - 0.62 * groove
    : f.gum != null ? pattern.lift
    : f.evergreen ? pattern.lift - 0.57 * pattern.channel
    : pattern.lift - 0.56 * pattern.channel + 0.1 * (face - 0.5));
  return { x, y, drift, grain, chip, grit, edge, face, scar, relief,
    groove: pattern == null ? groove : clamp(pattern.channel), stain: pattern?.stain ?? null, tint: pattern?.tint ?? null, fleck: pattern?.fleck ?? 0.0 };
}
export const relief = (f, u, v) => sample(f, u, v).relief;
