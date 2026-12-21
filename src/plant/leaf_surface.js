// Port of plant/leaf_surface.ls.
// TreeGen maps.js paintLeaves. Preserve the source's sRGB byte space,
// independent height and cutout, and tile-wrapped normal derivatives.
import * as L from '../lambda/core.js';
import * as m from '../botany/mesh.js';
import * as rng from '../botany/random.js';
import * as autumn from './autumn.js';
import * as design from './leaf_design.js';
import * as mask from './leaf_mask.js';
import * as mat from './materials.js';
import * as bark from './bark.js';
import * as swatch from './patch_surface.js';
import * as needles from './needle_surface.js';
import * as j from './junction.js';

const PI = Math.PI;

const RUST = [0.47, 0.25, 0.106];

function mix(a, b, t) {
  return L.add(a, L.mul(L.sub(b, a), t));
}

function dist(x) {
  return Math.abs(x - Math.floor(x + 0.5));
}

function veins(p, q, b, k, speck, mottling) {
  const x = q?.x;
  const f = q?.f;
  const ribs = L.or(b?.ribs, 8);
  const along =
    p?.shape === 'oak' && b?.oak == null
      ? L.add(L.sub(f, L.mul(0.147, x)), L.mul(0.017, q?.side))
      : b?.form != null
        ? f - x * (0.22 + 0.075 * k) - 0.086 * x * x + 0.012 * q?.side
        : f - (0.29 + 0.037 * k) * x - 0.092 * x * x + 0.034 * Math.sin(8 * f + k) * x + 0.012 * q?.side;
  const network = Math.abs(Math.sin(along * 142 - 31 * x + speck * 0.76 + 1.7 * mottling));
  const line =
    L.inn(p?.shape, ['maple', 'star']) || (L.truthy(b?.lobes) && p?.shape === 'bloom')
      ? q?.vein + 0.17 * Math.exp(-network * 8)
      : b?.form === 'cordate' || p?.shape === 'redbud'
        ? L.add(q?.vein, 0.2 * Math.exp(L.mul(L.neg(network), 9)))
        : b?.blade === 'Outeniqua Yellowwood'
          ? 1.37 * Math.exp(L.mul(L.neg(x), 66)) +
            0.36 * Math.exp(-Math.abs(L.sub(x, 0.12)) * 36) +
            0.16 * Math.exp(-Math.abs(Math.sin(L.add(L.mul(19, x), L.mul(1.2, f)))) * 6)
          : q?.vein != null
            ? q?.vein
            : b?.form === 'strap' || p?.shape === 'frond'
              ? Math.exp(-x * 66) + 0.43 * Math.exp(-Math.abs(Math.sin(x * (1 + 0.5 * f) * ribs * PI)) * 7)
              : Math.exp(-x * 66) + 0.73 * Math.exp(-dist(along * ribs) * 23) * (1 - 0.78 * x) + 0.23 * Math.exp(-network * 9);
  if (p?.venation !== 'native') {
    return mask.pattern(p, q, ribs, speck);
  } else if (p?.veinWidth !== 1) {
    return L.max(0.0, line) ** L.div(1, p?.veinWidth);
  } else {
    return line;
  }
}

function pigment(p, b, q, t, mottle, vein) {
  const color = mix(p?.base, p?.tip, t);
  const fresh =
    b?.youth == null
      ? color
      : b?.flush != null
        ? mix(color, b?.flush, b?.youth)
        : mix(color, [0.67, 0.71, 0.13], b?.youth * 0.56);
  if (p?.season === 0) {
    return fresh;
  } else {
    const age = j.smooth(
      L.sub(L.add(L.add(L.add(0.61, L.mul(mottle, 9)), L.mul(L.sub(q?.f, 0.65), 0.67)), L.mul(0.38, q?.x)), L.mul(1.65, vein)),
      0.0,
      1.0
    );
    const fade = [L.add(0.91, L.mul(0.12, age)), L.sub(1.19, L.mul(0.46, age)), L.sub(1.19, L.mul(0.61, age))];
    return mix(fresh, L.mul(L.mul(autumn.PAPER, L.add(L.add(0.93, L.mul(0.17, t)), mottle)), fade), p?.season);
  }
}

function paint(p, b, field, i, y, k) {
  const n = p?.resolution;
  const grain = rng.draw(p?.seed, y * n + i) - 0.5;
  const a = (i + 0.5) / n;
  const c = (y + 0.5) / n;
  const mottled = bark.noise(field, a, c, 25, 28);
  const speck = bark.noise(field, a, c, 151, 167);
  const mottling = bark.noise(field, a, c, 64, 51);
  const u = 2 * a - (k % 2);
  const v = (2 * c - L.idiv(k, 2) - 0.021) / 0.958;
  const q = design.shape(p, b, u, v, k, speck);
  const f = q?.f;
  const x = q?.x;
  const is_organ = L.truthy(p?.mixed) && k >= 2;
  const sample = !L.truthy(is_organ)
    ? {
        inside: q?.inside,
        t: q?.t,
        vein: veins(p, q, b, k, speck, mottling),
      }
    : mask.organ(p, b, q, v, k, speck, grain);
  const transparent = !L.truthy(sample?.inside) || u < 2 / n || u > 1 - 2 / n || v <= 0 || v >= 1;
  const freckles = j.smooth((0.47 * mottled + 0.38 * mottling + 0.15 * speck - 0.69) * 12, 0.0, 1.0) * p?.spots;
  const edge = mat.clamp((x - q?.outline + 0.065) * 14) * 0.08;
  const vein = sample?.vein * p?.veins;
  const mottle = 0.136 * (mottled - 0.5) + 0.092 * (mottling - 0.5) + 0.053 * (speck - 0.5) + 0.048 * grain;
  const h = Number(
    Math.fround(0.093 * (1 - x) + 0.059 * vein + 0.165 * mottle - 0.031 * freckles + 0.01 * Math.sin(45 * x + f * 15))
  );
  const ratio = mat.clamp(sample?.t + 0.36 * v + 0.24 * vein + 0.07 * k + 0.43 * mottle + edge);
  const t = L.truthy(p?.mixed) && !L.truthy(p?.custom) ? (L.truthy(is_organ) ? 0.96 + 0.04 * ratio : 0.055 * ratio) : ratio;
  const value = 0.82 + 0.18 * f + mottle + 0.226 * vein - 0.25 * freckles;
  const shade = sample?.bulge != null ? value * (0.42 + 0.58 * sample?.bulge) : value;
  const dye = L.truthy(is_organ) ? mask.dye(p, b, q, v, k, sample, t) : pigment(p, b, q, t, mottle, vein);
  const color = L.mul(mix(dye, RUST, freckles * 0.84), shade);
  return {
    r: color?.[0],
    g: color?.[1],
    b: color?.[2],
    cutout: transparent,
    ao: 0.81 + 0.18 * f - 0.19 * freckles,
    h: sample?.bulge != null ? h + 0.5 * sample?.bulge : h,
    rough: sample?.bulge != null ? 0.44 + 0.07 * grain : p?.leafRoughness - 0.12 * vein + 0.12 * grain + 0.15 * freckles,
  };
}

export function settings(recipe, sp) {
  const custom = ['flower', 'cone', 'fruit'].includes(recipe.organ);
  return { ...recipe, resolution: mat.size(recipe, 'leaf'), shrub: sp.shrub ?? null, custom, season: autumn.amount(recipe),
    gumFlowers: sp.eucalypt != null && recipe.organ === 'flower',
    mixed: custom || (recipe.organ === 'native' && ['apple', 'citrus', 'bloom', 'wattle', 'brush', 'silk', 'flame', 'magnolia', 'floss', 'raceme', 'redbud', 'firebush', 'rhododendron'].includes(recipe.shape)),
    fruit: recipe.organ === 'fruit' || (recipe.organ === 'native' &&
      (['apple', 'citrus'].includes(recipe.shape) || (recipe.shape === 'bloom' && sp.shrub?.berries != null))),
    base: autumn.srgb(m.linear(recipe.leaf)), tip: autumn.srgb(m.linear(recipe.tips)),
    organcolor: custom ? autumn.srgb(m.linear(recipe.organColour)) : null };
}

// Project needles once per tile. Mixed atlases use the two remaining
// tiles for cones or flowers, with the same wrapping as the leaf painter.
export function maps(recipe, sp, noise = null, blade = null) {
  const p = settings(recipe, sp);
  const profile = blade ?? design.profile(p, sp);
  const kind = profile.spruce ?? profile.pine ?? profile.branchlet;
  const field = noise ?? (kind == null || p.mixed ? bark.lattice(p.seed) : null);
  const n = p.resolution, size = L.idiv(n, 4), half = L.idiv(n, 2);
  const close = p.detail === 'closeup' && sp.kind === 'tree';
  const count = kind == null ? 0 : p.mixed ? 2 : close ? 3 : 4;
  const tiles = Array.from({ length: count }, (_, k) => needles.tile(p, profile, kind, k));
  const rows = [];
  for (let y = 0; y < n; y++) {
    const high = L.idiv(y, half) * 2;
    const row = [];
    for (let x = 0; x < n; x++) {
      const tile = high + L.idiv(x, half);
      if (tile < count) row.push(tiles[tile][(y % half) * half + (x % half)]);
      else if (close && tile === 3) {
        const cell = (L.idiv(y, size) - 2) * 2 + L.idiv(x, size) - 2;
        row.push(swatch.plain(p, cell, x % size, y % size, size));
      } else row.push(paint(p, profile, field, x, y, tile));
    }
    rows.push(mat.row(row));
  }
  const packed = p.epiphytes != null || p.bloomStage != null ? mat.reserve(rows, n) : null;
  return mat.foliage(rows, n, p.shader, packed);
}
