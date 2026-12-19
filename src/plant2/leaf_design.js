// Port of plant2/leaf_design.ls: TreeGen foliage.js, leaf-design.js and
// maps.js. The same silhouette drives both alpha-tested cards and the
// overlapping close-up strips.
import * as bark from './bark.js';
import * as grid from './surface_grid.js';
import * as mat from './materials.js';
import * as r from './recipe.js';
import * as mask from './leaf_mask.js';

const PI = Math.PI;
const truthy = (x) => x != null && x !== false && x !== '';
const KEYS = { leafWidth: 'width', leafBend: 'bend', leafRibs: 'ribs', leafTeeth: 'teeth', leafLobes: 'lobes',
  lobeDepth: 'depth', leafPairs: 'pairs', pinnae: 'pinnae', leafFingers: 'fingers', needleBundle: 'tuft',
  needleRise: 'rise', scaleRows: 'rows' };
const WIDTH = { lance: 0.153, maple: 0.54, compound: 0.41, bloom: 0.51, oak: 0.345, needle: 0.42, pine: 0.4,
  oval: 0.33, fan: 0.59, palmate: 0.59, sword: 0.078, scale: 0.35, round: 0.42, star: 0.55, apple: 0.36, citrus: 0.28, succulent: 0.129,
  flame: 0.49, redbud: 0.48, raceme: 0.52, pleated: 0.76, magnolia: 0.36, floss: 0.6, tulip: 0.51, fern: 0.14,
  wattle: 0.16, firebush: 0.29, rhododendron: 0.19, brush: 0.24, silk: 0.41, frond: 0.045, seagrape: 0.51, paddle: 0.179 };
export function profile(p, sp) {
  const source = p.leafSource != null && p.leafSource !== 'native' ? r.entry(p.leafSource) : sp;
  const base = p.shape !== r.defaults(source).shape ? r.RULES.families[p.shape]
    : p.leafForm !== 'native' && source.generic != null ? source.generic : source.profile;
  const edits = Object.fromEntries(Object.entries(KEYS).filter(([k]) => p[k] != null).map(([k, name]) => [name, p[k]]));
  const a = { ...base, ...edits };
  const maturity = truthy(a.juvenile) ? (p.development != null ? p.development : p.habit === 'sapling' ? 0.15 : 1.0) : 1.0;
  const youth = 1 - (p.leafAge != null ? p.leafAge : 1.0) * maturity;
  const width = a.width != null ? a.width * (1 - (truthy(a.juvenile) ? 0.68 : 0.24) * youth) : WIDTH[p.shape];
  return { ...a, ...(p.leafForm !== 'native' ? { form: p.leafForm } : {}),
    gum: p.shape === 'lance' && source.eucalypt === true && p.leafForm === 'native', gumPair: source.name === 'Sydney Red Gum',
    ...(p.margin === 'entire' ? { tooth: 0.0, teeth: 0 } : {}),
    ...(p.terminalLeaf !== 'native' ? { terminal: p.terminalLeaf === 'present' } : {}),
    ...(youth > 0 && truthy(a.juvenile) ? { form: 'strap', teeth: 14 } : {}), width, youth };
}
function oak(b, f, x, side, k, arch) {
  const red = b.oak === 'pointed', bur = b.oak === 'waist';
  const n = b.lobes ?? (red ? 5 : 4);
  const depth = b.depth ?? (bur ? 0.54 : red ? 0.57 : 0.46);
  return grid.outline(f, x, side, k, arch, n, depth, red, bur);
}
export function shape(p, b, u, v, k, speck) {
  const z = 2 * u - 1 + Math.sin(v * PI) * (0.035 * Math.sin(v * 4 + k * 3) + (b.bend ?? 0.0) * (k % 2 === 1 ? 1 : -1));
  const x = Math.abs(z), side = z < 0 ? -1 : 1;
  const serration = 0.016 * Math.sin(163 * v + k) + 0.009 * Math.sin(274 * v + side) + 0.014 * (speck - 0.5);
  const f = truthy(b.petiole) ? mat.clamp((v - b.petiole) / (0.999 - b.petiole)) : mat.clamp((v - 0.069) / 0.93);
  const arch = Math.sin(PI * f);
  const strap = ['sword', 'scale'].includes(p.shape);
  const outline = strap ? mask.sword(p, b, f, arch, serration) : b.oak != null ? oak(b, f, x, side, k, arch)
    : mask.silhouette(p, b, f, x, side, k, arch, speck, serration);
  const teeth = truthy(b.teeth) ? b.teeth : 12;
  const margin = p.margin !== 'native' ? mask.edge(p, f * teeth + 0.19 * side) : 0.0;
  const apex = p.apex > 0 ? 1 - 0.91 * mat.clamp(((f - 1 + p.apex) * 2) / p.apex) : 1.0;
  const width = strap ? outline : Math.min(0.974, (outline + margin) * (1 + p.taper * (f - 0.5) + side * p.asymmetry * arch) * apex);
  const stem = x < (truthy(b.petiole) ? 0.022 : 0.029) && v >= 0 && v < 0.49;
  const needle = ['needle', 'pine'].includes(p.shape) || b.scales === true;
  const multiple = ['compound', 'flame', 'silk'].includes(p.shape) || truthy(b.compound) || b.pinnae > 0;
  const section = needle ? mask.needles(b, x, v, side, k)
    : strap ? { inside: v > 0 && v < 1 && x < width,
      vein: 0.54 * Math.exp(-x * 66) + 0.27 * Math.exp(-Math.abs(Math.sin(x * 39 + 0.9 * f)) * 5) }
    : ['compound', 'palmate', 'flame', 'floss', 'silk'].includes(p.shape) || truthy(b.compound) || b.pinnae > 0 || (p.shape === 'bloom' && truthy(b.fingers))
      ? mask.sample(p, b, { f, x, side, signed: z, stem }, v, k)
    : ['maple', 'star'].includes(p.shape) || (truthy(b.lobes) && p.shape === 'bloom') ? mask.maple(p, b, f, z, side, k)
    : ['paddle', 'pleated', 'fern', 'succulent', 'seagrape'].includes(p.shape) ? mask.exotic(p, b, f, z, side, k, v, arch, serration, stem)
    : p.shape === 'tulip' ? mask.tulip(b, f, x, k, serration)
    : p.shape === 'raceme' ? mask.raceme(b, f, z)
    : b.form === 'cordate' || p.shape === 'redbud' ? mask.cordate(p, b, f, z)
    : p.shape === 'fan' ? mask.exotic(p, b, f, z, side, k, v, arch, serration, stem) : { inside: f > 0 && f < 1 && x < width, t: 0.0 };
  const split = b.form === 'bilobed' && p.splitTip === 0 ? 0.27 : p.splitTip;
  const keep = needle || strap || ['succulent', 'fern', 'paddle'].includes(p.shape) || multiple ? section.inside : stem || section.inside;
  const inside = truthy(keep) && (b.form !== 'notched' || f <= 0.965 - 0.093 * Math.exp(-x * 11)) &&
    (stem || f >= p.basalNotch * Math.exp(-x * 5)) && f <= 1 - split * Math.exp(-x * 5);
  return { x, signed: z, f, side, outline: width, stem, inside, t: strap ? 0.18 * f : section.t ?? null, vein: section.vein ?? null };
}
function scan(p, b, field, k, j) {
  const v = ((j + 0.5) / 64 - 0.021) / 0.958;
  const y = (j + 0.5 + Math.trunc(k / 2) * 64) / 128;
  if (v <= 0 || v >= 1) return [31, 33];
  const xs = [];
  for (let i = 1; i <= 62; i++) {
    const x = (i + 0.5 + (k % 2) * 64) / 128;
    if (shape(p, b, (i + 0.5) / 64, v, k, bark.noise(field, x, y, 151, 167)).inside) xs.push(i);
  }
  return [Math.min(31, ...xs.map((x) => x - 2)), Math.max(33, ...xs.map((x) => x + 3))];
}
// Union of two neighbouring strips at 128 px, with a two-texel margin.
function contour(p, b, field, k) {
  const rows = Array.from({ length: 64 }, (_, j) => scan(p, b, field, k, j));
  return Array.from({ length: 17 }, (_, i) => {
    const window = rows.slice(Math.max(0, i * 4 - 4), Math.min(64, i * 4 + 4));
    return [Math.max(-1.0, Math.min(...window.map((q) => q[0])) / 32 - 1), Math.min(1.0, Math.max(...window.map((q) => q[1])) / 32 - 1)];
  });
}
export function contours(p, b, noise = null) {
  const field = noise == null ? bark.lattice(p.seed) : noise;
  const count = ['flower', 'fruit', 'cone'].includes(p.organ) || ['apple', 'bloom'].includes(p.shape) ? 1 : 2;
  return Array.from({ length: count + 1 }, (_, k) => contour(p, b, field, k));
}
