// Port of plant/autumn.ls.
// TreeGen autumn.js. Transfer pigment into the blade tint as the common
// atlas lightens. Sample the existing petiole and roll to preserve the rig.
import * as L from '../lambda/core.js';
import * as m from '../botany/mesh.js';
import * as bark from './bark.js';
import * as j from './junction.js';
import * as mat from './materials.js';

export const PAPER = [0.94, 0.88, 0.69];

export function srgb(rgb) {
  return rgb.map((x) => (x < 0.0031308 ? x * 12.92 : 1.055 * x ** 0.41666 - 0.055));
}

export function amount(p) {
  return L.truthy(p?.autumn) &&
    p?.species !== 'Kerda' &&
    !L.inn(p?.shape, ['pine', 'needle', 'scale', 'frond', 'pleated', 'sword', 'paddle', 'succulent', 'fern'])
    ? j.smooth(p?.autumn, 0.0, 0.32)
    : 0.0;
}

export function atlas(green, factor) {
  const base = srgb(green);
  return L.add(base, L.mul(L.sub(PAPER, base), factor)).map((x) =>
    x < 0.04045 ? L.mul(x, 0.0773993808) : L.add(L.mul(x, 0.9478672986), 0.0521327014) ** 2.4
  );
}

export function palette(p, green, tips, mixed) {
  const factor = amount(p);
  if (factor === 0) {
    return null;
  } else {
    const mean = L.add(green, L.mul(L.sub(tips, green), L.truthy(mixed) ? 0.015 : 0.3));
    return {
      field: p?.seasonNoise == null ? bark.lattice(p?.seed) : p?.seasonNoise,
      factor,
      mean,
      atlas: atlas(mean, factor),
      gold: m.linear('#e8b82e'),
      late: m.linear(p?.autumnColour),
    };
  }
}

export function pigment(p, base, roll, tint, shade) {
  const a = p?.palette;
  const point = L.mul(base, L.div(1, p?.height));
  const x = point?.[0];
  const y = point?.[1];
  const z = point?.[2];
  const outer = L.min(
    1.0,
    L.div(Math.sqrt(L.sub(x, L.mul(p?.lean, y)) ** 2 + L.sub(z, L.mul(L.or(p?.leanZ, 0.0), y)) ** 2), p?.spread)
  );
  const high = mat.clamp(L.div(L.sub(y, p?.start), L.sub(1, p?.start)));
  const patch = bark.noise(a?.field, L.add(x, L.mul(z, 0.41)), L.add(y, L.mul(z, 0.57)), 5, 5);
  const cluster = bark.noise(a?.field, L.sub(z, L.mul(0.55, x)), L.add(y, L.mul(0.3, x)), 17, 15);
  const exposure = L.add(L.add(L.add(L.mul(0.32, high), L.mul(0.16, outer)), L.mul(0.38, patch)), L.mul(0.2, cluster));
  const onset = L.min(0.77, L.max(0.105, L.sub(L.sub(0.99, exposure), L.mul(L.sub(roll, 0.5), 0.13))));
  const t = L.sub(p?.autumn, onset);
  const dry = j.smooth(t, 0.35, 0.76);
  const shade0 = L.add(a?.gold, L.mul(L.sub(a?.late, a?.gold), j.smooth(L.add(t, L.mul(L.sub(cluster, 0.5), 0.18)), 0.04, 0.37)));
  const next = L.mul(
    L.add(shade0, L.mul(L.sub(a?.gold, shade0), L.mul(L.mul(0.16, L.sub(1, dry)), L.sub(1, L.mul(roll, 0.7))))),
    L.mul(L.mul(shade, L.add(0.85, L.mul(0.21, roll))), L.sub(1, L.mul(dry, 0.41)))
  );
  const prev = L.mul(tint, a?.mean);
  const final = L.add(prev, L.mul(L.sub(next, prev), j.smooth(t, -0.09, 0.12)));
  return (() => {
    const items = [];
    for (const [i, xLocal] of (final ?? []).entries()) {
      const value = L.div(xLocal, L.max(0.001, a?.atlas?.[i]));
      items.push(L.sub(value, L.mul(a?.factor, L.max(0.0, L.sub(value, 1)))));
    }
    return items;
  })();
}
