// Port of home_flora/organ_surface.ls: card silhouettes for Flora organs.
// Plant2 paints the shared atlas.
import { add, sub, mul } from '../lambda/core.js';

export function cone(q) {
  const phase = Math.PI * (q.f * 9 + 0.22 * Math.cos(q.signed * 14));
  const radius = 0.73 * Math.sin(Math.PI * q.f) ** 0.53 * (1.26 - 0.74 * q.f) + 0.055 * Math.cos(phase * 2);
  return { inside: q.stem || (q.f > 0 && q.f < 1 && q.x < radius), t: q.t,
    vein: 0.36 + 0.26 * Math.cos(phase * 2) + 0.16 * Math.cos(q.signed * 23 + phase) };
}
function corolla(q, tile, p, b) {
  const dy = (q.f - 0.5) * 1.74;
  const a = Math.atan2(q.signed, dy);
  const count = b.bracts ?? (p.shape === 'magnolia' && !p.custom ? 8 : p.species === 'Brittlebush' ? 14 : p.species === 'Jungle Geranium' ? 4 : 5);
  const wave = a * count + 0.105 * Math.sin(a * 5 + tile);
  const rad = Math.sqrt(q.signed * q.signed + dy * dy);
  const rim = b.bracts != null ? 0.638 + 0.25 * Math.cos(wave) - (p.species === 'Flowering Dogwood' ? 0.091 * Math.cos(2 * wave) : 0.0)
    : 0.693 + 0.132 * Math.cos(wave) - 0.038 * Math.cos(2 * wave);
  return { inside: q.stem || (q.f > 0 && q.f < 1 && rad < rim), t: 0.31 * Math.min(1.0, rad * 1.45),
    vein: 0.48 * Math.exp(-Math.abs(Math.sin(wave * 0.5)) * rad * 39) + 0.23 * Math.exp(-Math.abs(Math.sin(a * count * 4)) * rad * 8) };
}
export function fruit_rim(p, q) {
  if (p.species === 'Indian Gooseberry') return 0.52 + 0.014 * Math.cos(q.f * 22);
  if (p.species === 'Surinam Cherry') return 0.86 + 0.046 * Math.cos(q.f * 36);
  if (!p.custom && p.shape === 'apple') return 0.955 - 0.16 * Math.exp(-q.x * 8) + 0.075 * Math.sin(q.f * 6);
  return 0.932;
}
function section_of(q, tile, p, v, speck) {
  const x = q.x, f = q.f, s = p.shrub?.bloom, upper = tile === 3;
  const l = Math.sin(Math.PI * f), rib = Math.exp(-66 * x);
  if (p.custom || p.shape !== 'bloom') return null;
  if (upper && (['bells', 'lacecap'].includes(s) || p.species === 'Brittlebush')) return [x < 0.47 - 0.21 * f, rib];
  if (['bells', 'trumpets'].includes(s)) {
    const neck = s === 'bells' ? 0.38 + 0.51 * l ** 0.67 : 0.26 + 0.62 * f * f;
    return [x < neck && v < 0.955 + 0.048 * Math.cos(q.signed * Math.PI * 2.6 + tile), 0.39 * rib + 0.17 * Math.cos(q.signed * 11)];
  }
  if (s === 'pincushion') return [x < (upper ? l ** 0.61 : 0.63 + 0.21 * l), 0.6 * rib];
  if (s === 'forsythia') return [x < 0.82 * l ** 0.69, rib];
  if (p.species === 'Sickle Bush') return [x < 0.68 * l ** 0.54 + 0.12 * speck, 0.43 * rib];
  if (s === 'pendant') return [x < (p.shrub?.funnel != null ? 0.179 + 0.274 * f + 0.512 * f ** 4
    : upper ? 0.92 * l ** 0.46 : 0.9 * l ** 0.78), 0.33 * rib];
  if (p.species === 'Buttonbush') return [x < 0.12 || x * x + ((f - 0.93) * 7) ** 2 < 0.33 ** 2 || (f < 0.55 && x < 0.87), 0.6 * rib];
  if (p.species === 'Poinsettia') return [q.stem || x < l ** 0.761 * (1.15 - 0.41 * f) * (1 + 0.094 * Math.sin(f * Math.PI * 6)),
    Math.exp(-x * 41) + 0.41 * Math.exp(-Math.abs(Math.sin(f * 18 - x * 4)) * 8)];
  if (p.species === 'King Protea') return [x < (upper ? 0.91 - 0.16 * f : 0.94 * l ** 0.7 * (1.3 - 0.72 * f)),
    upper ? 0.39 * Math.abs(Math.cos(18 * x)) ** 4 : 0.35 * rib + 0.2 * (1 - x)];
  return null;
}
export function flower(q, tile, p, b, v, speck, grain = 0.0) {
  const x = q.x, f = q.f;
  const section = section_of(q, tile, p, v, speck);
  if (b.axillary === 'ulmo' && !p.custom) {
    const dy = (f - 0.5) * 1.86, a = Math.atan2(q.signed, dy) + tile * 0.51;
    const r = Math.sqrt(x * x + dy * dy), lobe = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
    const u = (r * lobe) / 0.91, w = r * Math.sqrt(Math.max(0.0, 1 - lobe * lobe));
    const edge = 0.348 * Math.sin(Math.PI * Math.min(1.0, u)) ** 0.54 * (0.55 + 0.93 * u);
    return { inside: q.stem || r < 0.21 || w < edge, t: 0.0, vein: 0.23 * Math.exp(-Math.abs(Math.sin(12 * a)) * r * 8),
      dye: r < 0.29 + 0.026 * Math.sin(31 * a) ? mul([0.98, 0.59, 0.12], 0.78 + 0.36 * speck) : null };
  }
  if (p.gumFlowers) {
    const y = (f - 0.27) * 1.92, a = Math.atan2(q.signed, y), r = Math.sqrt(x * x + y * y);
    const ray = Math.floor(a * 8 + 0.5), off = Math.abs(a * 8 - ray);
    const length = 1.14 - 0.21 * Math.abs(a) + 0.107 * Math.sin(13 * ray + 1.43 * tile);
    const pollen = Math.abs(length - r) < 0.048 && off < 0.41;
    const fan = Math.abs(a) < 1.49 && (pollen || (r < length && off < 0.5 - 0.29 * r));
    return { inside: q.stem || (f > 0.055 && f < 0.31 && x < f * 0.9) || fan, vein: 0.39 + 0.32 * Math.cos(50 * a) + 0.18 * grain,
      pollen, t: 0.0 };
  }
  if (p.shape === 'brush' && !p.custom && ['Coast Banksia', 'Firewood Banksia'].includes(p.species)) {
    const rim = (p.species === 'Firewood Banksia' ? 0.93 - 0.34 * f * f : 0.77) + 0.09 * Math.sin(f * 139 + tile) + 0.054 * grain;
    return { inside: q.stem || (f > 0.1 && f < 1 && x < rim * Math.max(0.0, Math.sin(((f - 0.1) * Math.PI) / 0.9)) ** 0.16),
      vein: 0.4 + 0.23 * Math.cos(f * 163 + 3 * x) + 0.26 * (1 - x), t: 0.0 };
  }
  if (['brush', 'silk'].includes(p.shape) && !p.custom) {
    const y = (f - 0.1) * 1.23, r = Math.sqrt(x * x + y * y), a = Math.atan2(q.signed, y);
    const phase = a * (p.shape === 'silk' ? 33 : 25) + 0.18 * Math.sin(15 * r + tile);
    const i = Math.floor(phase + 0.5), rim = 0.86 + 0.093 * Math.sin(18.13 * i + tile), strand = Math.abs(phase - i);
    return { inside: q.stem || (Math.abs(a) < 1.38 && r < rim + 0.014 && strand < (Math.abs(r - rim) < 0.022 ? 0.47 : 0.46 - 0.15 * r)),
      vein: 0.5 * (1 - strand), t: 0.0 };
  }
  if (p.shape === 'firebush' && !p.custom) {
    const y = (f - 0.07) * 1.7, r = Math.sqrt(x * x + y * y), a = Math.atan2(q.signed, y);
    const delta = a - 0.37 * Math.floor(a / 0.37 + 0.5), length = 1.28 - 0.57 * Math.abs(a) + 0.11 * Math.sin(17 * a + tile);
    return { inside: q.stem || (Math.abs(a) < 1.23 && r < length && Math.abs(delta * r) < 0.074 + 0.055 * (r / length) ** 4),
      vein: 0.67 * Math.exp(-Math.abs(delta) * 16), t: 0.0 };
  }
  if (p.shape === 'wattle' && p.species === 'Babul' && !p.custom) {
    const r = Math.sqrt(x * x + ((f - 0.64) * 2.92) ** 2);
    return { inside: q.stem || (f > 0 && f < 1 && (x < 0.041 || r < 0.79 + 0.2 * speck)),
      vein: 0.76 * (1 - Math.min(1.0, r)) + 0.34 * grain, t: 0.0 };
  }
  if ((p.species === 'Silver Wattle' && p.organ === 'flower') || (p.shape === 'wattle' && !p.custom)) {
    const row = Math.floor(f * 5);
    const dist = Math.sqrt(((q.signed - (Math.trunc(row) % 2 === 1 ? 0.27 : -0.27)) * 2.35) ** 2 + ((f * 5 - row - 0.5) * 1.47) ** 2);
    return { inside: q.stem || (f > 0 && f < 1 && (x < 0.033 || dist < 0.77 + 0.18 * speck)),
      vein: 0.6 * (1 - Math.min(1.0, dist)) + 0.28 * grain, t: 0.0 };
  }
  if (section == null) return corolla(q, tile, p, b);
  return { inside: section[0], vein: section[1], t: 0.0 };
}
const blend = (a, b, t) => add(a, mul(sub(b, a), t));
function smooth(t) {
  const x = Math.min(1.0, Math.max(0.0, t));
  return x * x * (3 - 2 * x);
}
export function pigment(p, b, q, tile, color) {
  const s = p.shrub?.bloom, upper = tile === 3, t = p.tip, f = q.f;
  const r = Math.sqrt(q.signed * q.signed + ((f - 0.5) * 1.74) ** 2);
  if (p.shrub?.berries != null) return mul(t, upper ? 1.12 : 0.85);
  if (['bracts', 'forsythia'].includes(s)) return mul(t, 0.85 + 0.28 * f);
  if (p.species === 'Sickle Bush') return upper ? [1.0, 0.73, 0.096] : t;
  if (p.species === 'Kerda') return mul(t, 0.88 + 0.42 * f);
  if (p.species === 'Aak') return blend([1.0, 0.95, 0.84], t, Math.min(1.0, Math.max(0.0, (r - 0.38) * 3.4 + 0.87 * Math.exp(-r * 10))));
  if (upper && (['bells', 'lacecap'].includes(s) || p.species === 'Brittlebush')) return p.base;
  if (p.species === 'Brittlebush') return r < 0.235 ? [0.66, 0.32, 0.042] : t;
  if (p.species === 'Sage-leaved Rockrose' && r < 0.22) return [0.98, 0.68, 0.075];
  if (s === 'trumpets') return mul(t, 0.75 + 0.39 * f);
  if (p.species === 'Andean Fuchsia') return mul(t, upper ? 0.67 : 1.1);
  if (s === 'pendant' && p.shrub?.funnel != null)
    return blend(p.species === 'Red Angel’s Trumpet' ? [0.98, 0.745, 0.092] : mul(t, 0.65), t, smooth(f * 1.65));
  if (s === 'pendant' && upper) return blend(color, [0.38, 0.045, 0.69], 0.91);
  if (s === 'pincushion') return upper ? [1.0, 0.74, 0.14] : mul(t, 0.76 + 0.35 * f);
  if (p.species === 'Blushing Bride') return upper ? [0.65, 0.24, 0.28] : t;
  if (p.species === 'King Protea' && upper) return blend(color, [0.91, 0.89, 1.0], 0.86);
  if (p.species === 'Mānuka') return mul(color, 0.44 + 0.56 * smooth((r - 0.11) * 5));
  if (b.bracts != null && r < 0.166) return [0.76, 0.72, 0.18];
  return color;
}
