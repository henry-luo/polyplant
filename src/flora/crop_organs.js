// Port of the sunflower head of home_flora/crop_organs.ls: crop flowers
// and fruit grown on a Plant2 crop. Fruit, pods and trusses belong to
// crop forms that PolyPlant does not port.
import * as life from '../botany/reproduction.js';
import * as s from '../botany/patch.js';
import * as m from '../botany/mesh.js';
import { add, mul, min } from '../lambda/core.js';

export function sunflower(p, top, k) {
  const bearing = p.staged && !p.flowering;
  const aperture = p.staged ? min(1, p.bloomStage / 100) : 1.0;
  const axis = m.unit([0.65 * Math.sin(p.phase), p.staged ? 0.31 - 0.93 * life.progress(p) : p.ripe ? -0.62 : 0.31, 1.0]);
  const basis = m.around(axis);
  const face = add(top, mul(axis, 0.018));
  const rays = [];
  if (!bearing)
    for (let j = 0; j <= 36; j++) {
      const d = m.direction(basis, j * s.TURN), q = k + 3 * j;
      rays.push(s.blade(p, add(face, mul(d, 0.069)), axis, d, 0.082 * s.vary(p, q) * aperture, 0.015 + 0.055 * (1 - aperture), s.vary(p, q + 1) * 0.009, 0.017,
        mul(p.staged ? m.linear('#ffce17') : p.produce, s.vary(p, q + 2)), { panel: 1, fold: 0.45 }));
    }
  const seeds = [];
  for (let j = 0; j <= 159; j++) {
    const t = Math.sqrt(j / 160);
    const pos = add(add(face, mul(m.direction(basis, j * s.TURN), 0.077 * t)), mul(axis, 0.019 * Math.sqrt(1 - t * t)));
    seeds.push(s.bead(p, pos, axis, 0.005, bearing ? 0.011 * p.gain : 0.005,
      bearing ? life.color(p, [0.27, 0.36, 0.07], [0.052, 0.031, 0.015], [0.103, 0.052, 0.019]) : m.linear(t > 0.81 ? '#ab590b' : '#62370f'), 4, 3));
  }
  return s.tagged([s.bead(p, top, axis, 0.093, 0.024, p.green, 18, 6), ...rays,
    s.bead(p, face, axis, 0.081, 0.019, m.linear('#532908'), 22, 8), ...seeds], bearing ? 'fruit' : 'flower', bearing ? 'flower' : null, 'sunflower');
}
