// Port of plant2/autumn.ls: TreeGen autumn.js. Transfer pigment into the
// blade tint as the common atlas lightens. Autumn crowns are not part of
// this port: the Plant2 hosts are drawn in leaf.
import * as j from './junction.js';

export const PAPER = [0.94, 0.88, 0.69];
export const srgb = (rgb) => rgb.map((x) => (x < 0.0031308 ? x * 12.92 : 1.055 * x ** 0.41666 - 0.055));
export const amount = (p) =>
  truthy(p.autumn) && p.species !== 'Kerda' && !['pine', 'needle', 'scale', 'frond', 'pleated', 'sword', 'paddle', 'succulent', 'fern'].includes(p.shape)
    ? j.smooth(p.autumn, 0.0, 0.32) : 0.0;
function truthy(x) {
  return x != null && x !== false && x !== '';
}
export function palette(p, green, tips, mixed) {
  if (amount(p) === 0) return null;
  throw new Error('Plant2 autumn crowns are not ported');
}
