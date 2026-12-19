// Port of plant2/leaders.ls: TreeGen grow.js. Extra roots and co-dominant
// stems precede the crown. Each limb draws a phase and three coordinates
// per segment. Palm stilts and canes, mangrove roots, banyan props and
// fallen root plates are not part of this port.
import * as axis from './axes.js';
import * as conditions from './conditions.js';
import * as m from '../botany/mesh.js';
import * as rng from '../botany/random.js';
import { add, mul, raise, error } from '../lambda/core.js';

const unported = (what) => raise(error('Plant2 ' + what + ' are not ported'));
// Only the grounded end of an arch follows the terrain. Without a fitted
// site the limb keeps its shape.
function land(p, b) {
  if (p.site != null) unported('site seated trees');
  return b;
}
function leader(p, trunk, k, a) {
  const h = p.height, river = p.species === 'River Birch';
  const short = river || p.species === 'Himalayan Birch';
  const t = p.crooked ? 0.095 + 0.22 * rng.draw(p.seed, k + 4) : river ? 0.04 : short ? 0.021 : 0.017;
  const angle = a + (river ? 0.56 : short ? 0.29 : 0.34) * rng.signed(p.seed, k);
  const span = p.spread * h * (river ? 0.68 : short ? 0.51 : 0.42 + 0.08 * rng.signed(p.seed, k + 1));
  const rise = short ? 0.62 + 0.19 * rng.signed(p.seed, k + 1) : p.mountain || p.andean ? 0.55 + 0.12 * rng.signed(p.seed, k + 2)
    : p.acai ? 0.54 + 0.1 * rng.signed(p.seed, k + 2) : 0.81 + 0.09 * rng.signed(p.seed, k + 2);
  const step = add(m.radial(angle, span, h * rise), [p.lean * h, 0.0, 0.0]);
  const limb = p.crooked
    ? axis.limb(p, k + 5, axis.at(trunk.axis, t), mul(step, 0.78 + 0.4 * rng.draw(p.seed, k + 3)), p.radius * 0.8, 22, 15, 1, -0.048)
    : axis.limb(p, k + (short ? 2 : 3), axis.at(trunk.axis, t), step, p.radius * (river ? 0.69 : 0.79),
      short ? 21 : 24, short ? 14 : 16, 1, short ? 0.082 : -0.038, p.acai ? 0.78 : 0.0);
  return { ...limb, fraction: t };
}
export function grow(p) {
  const normal = axis.base(p), trunk = normal[0];
  const fallen = p.habit === 'uprooted';
  if (fallen) conditions.plate(p, trunk);
  const base = normal;
  const start = 109 + 28 * (p.isPalm ? 5 : 9);
  if (['Walking Palm', 'Iriartea deltoidea'].includes(p.species)) unported('palm stilts');
  if (p.species === 'Doum Palm' && p.branchSketch?.trunk == null) unported('doum palms');
  if (p.feather?.canes != null && p.branchSketch?.trunk == null) unported('palm canes');
  if (p.bald) {
    // Fourteen knees follow the main roots. The five placement draws and
    // 22 limb draws for each knee precede the crown's random offset.
    const knees = Array.from({ length: 14 }, (_, i) => {
      const k = start + i * 27, a = (2 * Math.PI * i) / 14 + 0.21 * rng.signed(p.seed, k);
      const root = m.radial(a, p.radius * (2.2 + 2.8 * rng.draw(p.seed, k + 1)), 0.0);
      const h = p.radius * (0.57 + 1.47 * rng.draw(p.seed, k + 2));
      const d = [0.08 * rng.signed(p.seed, k + 3), h, 0.08 * rng.signed(p.seed, k + 4)];
      return land(p, axis.limb(p, k + 5, root, d, p.radius * 0.24, 7, 8, 1, 0.0));
    });
    return { axes: [...base, ...knees], stems: [0], cursor: start + 14 * 27 };
  }
  if (['Grey Mangrove', 'Black Mangrove'].includes(p.species) || p.mangrove) unported('mangrove roots');
  if (p.branchSketch?.trunk == null && (p.acai || p.birch || p.mountain || p.andean || p.species === 'Black Alder')) {
    const draws = p.crooked ? 72 : ['River Birch', 'Himalayan Birch'].includes(p.species) ? 66 : 76;
    return { axes: [...base, ...[0.27, 3.26].map((a, i) => leader(p, trunk, start + i * draws, a))],
      stems: [0, base.length, base.length + 1], cursor: start + 2 * draws };
  }
  return { axes: base, stems: [0], cursor: start };
}

// These roots grow on side limbs and precede their forks in the rig.
// A Banyan cluster consumes 34 draws for its prop and 35 per hanging root.
export const root_draws = (p, u) => (p.species === 'Loop-root Mangrove' && u < 0.38 ? 37 : p.species === 'Indian Banyan' && u < 0.67 ? 139 : 0);
export function hanging() {
  unported('hanging roots');
}
export function stalks() {
  unported('cauliflorous stalks');
}
