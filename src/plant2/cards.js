// Port of plant2/cards.ls: TreeGen src/plants/cards.js. Explicit cards and
// distant patch levels.
import * as m from '../botany/mesh.js';
import * as rng from '../botany/random.js';
import { add, mul } from '../lambda/core.js';

const LAYOUTS = { flat: 1, cross: 2, star: 3, hash: 4 };
export const count_for = (planes) => LAYOUTS[planes];
function plane(p, i, count, h, w, phase) {
  const angle = count === 4 ? ((i % 2) * Math.PI) / 2 : (i * Math.PI) / count;
  const side = m.radial(angle);
  const front = [-side[2], 0.0, side[0]];
  const offset = count === 4 ? (i < 2 ? -0.24 : 0.24) : 0.0;
  const tile = (phase + i) % (p.patch ? 3 : 4);
  const inset = p.patch ? 0.035 : 0.0;
  const top = i === 0 ? h : h * (1.0 + (rng.draw(p.seed, i * 5) - 0.5) * p.variation * 0.28);
  const tilt = count === 1 ? 0.0 : i % 2 === 0 ? -0.13 : 0.13;
  const vertices = [];
  for (let y = 0; y <= 1; y++) for (let j = 0; j <= 1; j++) {
    const x = j * 2 - 1;
    const pos = add(add(mul(side, w * x), mul(front, w * (offset + y * tilt))), [p.lean * top * y, top * (y === 0 ? -0.025 : 1.0), 0.0]);
    const n = m.unit(add(add(m.UP, mul(side, x * 0.46)), mul(front, 0.13)));
    const c = (y === 0 ? 0.56 : 1.14) * (1 + (rng.draw(p.seed, i * 5 + 1 + y * 2 + j) - 0.5) * p.variation * 0.33);
    vertices.push(m.vertex(pos, n, [c, c, c], ((tile % 2) + 0.5 + x * (0.5 - inset)) * 0.5, (Math.trunc(tile / 2) + inset + y * (1 - 2 * inset)) * 0.5));
  }
  return m.buffer(vertices, [0, 1, 3, 0, 3, 2]);
}
export function grow(p) {
  const n = p.density > 0 ? LAYOUTS[p.planes] : 0;
  const h = p.height * (p.variant === 'short' ? 0.58 : 1.0);
  const phase = Math.trunc(Math.floor(rng.draw(p.seed, 0) * 4));
  const planes = [];
  for (let i = 0; i <= n - 1; i++) planes.push(plane(p, i, n, h, h * p.spread, phase));
  return { wood: m.EMPTY, foliage: n === 0 ? m.EMPTY : m.merge(planes), leaves: n, structure: {}, method: 'cards' };
}
