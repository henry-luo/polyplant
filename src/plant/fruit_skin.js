// Port of plant/fruit_skin.ls. Match the pigment and roughness to relief in
// the fruit tile.
import * as grid from './surface_grid.js';
import { max } from '../lambda/core.js';

export function sample(f, data, u, v, grain, cloud, warp) {
  const speck = grid.sample(data, u, v, 161, 119);
  if (f === 'garden-groundnut' || f === 'garden-soy') {
    const hull = f === 'garden-groundnut';
    const groove = hull ? grid.distances(data, u + 0.018 * warp, v + 0.013 * cloud, 16, 21) : 0.0;
    const ridge = hull ? max(0.0, 1.0 - 4.6 * groove) : grid.sample(data, u + 0.04 * warp, v, 123, 42) - 0.5;
    const tint = 0.94 + (hull ? 0.26 : 0.09) * ridge + 0.077 * grain + 0.094 * cloud;
    return {
      r: tint, g: tint + 0.044 * ridge, b: tint + 0.1 * ridge,
      h: 0.41 + (hull ? 0.32 : 0.065) * ridge + 0.074 * grain, rough: 0.78 + 0.09 * grain - 0.09 * ridge,
    };
  }
  if (typeof f === 'string' && f.startsWith('garden-')) {
    const gloss = ['garden-pepper', 'garden-berry', 'garden-bottle'].includes(f);
    const wax = f === 'garden-wax';
    const stripe = grid.sample(data, u + 0.006 * warp, v, 50, 6) - 0.5;
    const fleck = max(0.0, (speck - 0.78) * 4.7) ** 1.6;
    const bloom = wax ? 0.34 * cloud + 0.27 * grain : 0.0;
    const tint = 0.969 + 0.105 * cloud + 0.088 * warp + 0.051 * grain + 0.076 * stripe + bloom;
    return {
      r: tint - 0.16 * fleck, g: tint - 0.30 * fleck, b: tint - 0.39 * fleck,
      h: 0.49 + 0.031 * grain + 0.039 * stripe + 0.042 * warp - 0.038 * fleck + bloom * 0.2,
      rough: (gloss ? 0.29 : wax ? 0.73 : 0.52) + 0.094 * grain + 0.071 * cloud,
    };
  }
  if (f === 'banana') {
    const fiber = grid.sample(data, u + 0.01 * warp, v, 76, 9) - 0.5;
    const fleck = max(0.0, (speck - 0.807) * 5.1) ** 1.42;
    const tint = 0.952 + 0.048 * cloud + 0.045 * warp + 0.034 * fiber + 0.035 * grain;
    return {
      r: tint - 0.53 * fleck, g: tint - 0.75 * fleck, b: tint - 0.66 * fleck,
      h: 0.5 + 0.021 * grain + 0.028 * fiber - 0.11 * fleck, rough: 0.41 + 0.067 * grain + 0.11 * fleck,
    };
  }
  if (f === 'papaya') {
    const fleck = max(0.0, (speck - 0.802) * 5.0) ** 1.52;
    // Match the single-precision height used by materials.row before
    // taking derivatives in the threaded atlas builder.
    const height = Math.fround(0.5 + 0.019 * grain + 0.022 * cloud - 0.062 * fleck);
    const tint = 0.953 + 0.075 * cloud + 0.097 * warp + 0.043 * grain;
    return { r: tint - 0.39 * fleck, g: tint - 0.51 * fleck, b: tint - 0.34 * fleck, h: height, rough: 0.43 + 0.065 * grain + 0.086 * cloud };
  }
  const freckles = max(0.0, (speck - 0.74) * 3.84);
  const wax = ['plum', 'kiwi', 'fig', 'mulberry', 'pitaya', 'pineapple'].includes(f);
  const citrus = ['mandarin', 'tangerine', 'lime', 'kumquat', 'grapefruit', 'pomelo'].includes(f);
  const pores = citrus ? max(0.0, 0.45 - speck) ** 2 * 3.7 : 0.0;
  const dot = ['passion', 'blue-passion', 'fig', 'pomegranate', 'nectarine'].includes(f);
  const net = f === 'cantaloupe'
    ? max(0.0, 1.0 - 5.9 * grid.distances(data, u + 0.009 * cloud + 0.004 * grain, v + 0.005 * grain, 71, 42)) ** 0.84 : 0.0;
  const hair = f === 'kiwi' ? grid.sample(data, u + 0.013 * cloud, v, 211, 83) - 0.5 : 0.0;
  const patches = f === 'plum' ? 0.26 * warp + 0.14 * cloud : 0.0;
  const tint = (dot ? 0.64 * freckles : f === 'kiwi' ? 0.4 * hair : -0.21 * freckles) + patches - 0.061 * pores;
  const shade = 0.904 + 0.106 * cloud + 0.095 * grain + 0.096 * warp + tint;
  const relief = 0.5 + (['blue-passion', 'passion', 'honeydew', 'nectarine', 'plum'].includes(f) ? 0.029 : 0.073) * (grain + cloud) + 0.18 * hair - 0.14 * pores + 0.41 * net;
  const matte = ['kiwi', 'cantaloupe'].includes(f) ? 0.82 : wax ? 0.61 : citrus ? 0.41 : 0.35;
  const rind = f === 'cantaloupe' ? 0.86 * shade + 0.31 * net : shade;
  return { r: rind, g: rind + 0.09 * net, b: rind + 0.16 * net, h: relief, rough: matte + 0.13 * grain + 0.1 * cloud + 0.066 * pores };
}
