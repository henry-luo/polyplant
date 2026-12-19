// Port of home_flora/brush_bloom.ls: TreeGen nature/brush.js. Preserve the
// draw cursor across the petals, receptacle and anthers. All grids of a
// flower form one attachment.
import * as b from '../botany/brush.js';
import * as m from '../botany/mesh.js';
import { add, mul, max, min, range, cumsum } from '../lambda/core.js';

function petal(p, q, k, i, count, t) {
  const angle = p.phase + ((i + 0.04 * b.signed(p, k)) * b.TAU) / count + q.layer * m.TURN;
  const r = q.r * (1 - 0.73 * t) * (0.97 + 0.055 * b.signed(p, k + 1));
  return b.blade(p, k + 4, add(q.at, mul(q.axis, t * q.r * 0.13)), m.direction(q.basis, angle),
    r * (q.spread ?? 1.0), (q.cup + 0.74 * t + 0.065 * b.signed(p, k + 2)) * q.r,
    r * min(0.67, 4.25 / count), mul(q.c, 1 - 0.28 * t), {
      axis: q.axis, tile: 2, arch: q.r * (0.095 - 0.32 * t), fold: 0.33, power: q.point ?? 0.55, flare: 0.37,
      twist: b.signed(p, k + 3) * 0.28, ripple: 0.055, cols: q.small ? 2 : p.close ? 6 : 4,
      rows: q.small ? 4 : p.close ? 9 : 6, flutter: q.flutter, fine: q.layer >= 2, minRows: 2,
    });
}
export function bloom(p, k, at, r, c, petals = 8, layers = 1, cup = 0.2, options = {}) {
  const axis = options.axis ?? m.UP;
  const heart = options.heart ?? m.linear('#e9af32');
  const basis = m.around(axis);
  const q = { ...options, axis, basis, at, r, c, cup };
  const counts = range(0, layers - 1).map((i) => max(3, Math.trunc(Math.floor(petals * (1 - 0.35 * (i / layers)) + 0.5))));
  const starts = cumsum([0, ...counts]);
  const blades = [];
  for (let i = 0; i <= layers - 1; i++)
    for (let j = 0; j <= counts[i] - 1; j++) blades.push(petal(p, { ...q, layer: i }, k + 5 * (starts[i] + j), j, counts[i], i / layers));
  const end = k + 5 * blades.length;
  const core = b.bead(p, at, r * 0.245, r * 0.206, heart, { axis, rows: 4, cols: 8, fine: q.fineHeart });
  const anthers = p.close && !q.small && layers < 3
    ? range(0, 15).map((i) => {
        const z = end + 2 * i;
        const pt = add(add(at, mul(m.direction(basis, i * m.TURN), 0.22 * r * Math.sqrt(i / 16))), mul(axis, r * (0.2 + 0.1 * b.draw(p, z))));
        return b.bead(p, pt, r * 0.043, r * 0.061, b.varied(p, z + 1, heart), { cols: 4, rows: 3, fine: true });
      })
    : [];
  return { k: end + anthers.length * 2, parts: b.tagged([...blades, core, ...anthers], 'flower', null, 'bloom') };
}
export const aloe = (p, k) =>
  range(0, 33).flatMap((i) => {
    const a = i * m.TURN;
    return b.tagged([b.bead(p, m.radial(a, 0.037, 1 + i * 0.013), 0.021, 0.075, b.varied(p, k + i, p.accent), { axis: m.radial(a, 0.6, 0.8), cols: 6 })], 'flower', null, 'aloe');
  });

export function victoria(p, k, tip) {
  const flower = bloom(p, k, tip, 0.277, p.accent, 17, 4, 0.66, { point: 0.81, flutter: true });
  const heart = b.bead(p, add(tip, mul(m.UP, 0.1)), 0.044, 0.041, m.linear('#f6ba61'));
  return b.tagged([...flower.parts, heart], 'flower', null, 'victoria');
}
