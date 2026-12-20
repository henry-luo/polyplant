// Port of flora/orchid_capsules.ls. Closed ripe bodies, length and maximum
// width in millimetres. The fruit review records the measurement or
// reference behind each target.
import * as b from '../botany/brush.js';
import * as m from '../botany/mesh.js';
import * as life from '../botany/reproduction.js';
import { add, mul, max, or } from '../lambda/core.js';

const MEASURED = {
  'aerangis-articulata': [25.0, 6.0], 'aerangis-citrata': [12.0, 8.0], 'aerangis-fastuosa': [20.0, 5.0],
  'phalaenopsis-amabilis': [82.0, 5.6], 'brassia-caudata': [32.0, 8.0], 'epidendrum-nocturnum': [40.0, 14.0],
  'angraecum-magdalenae': [75.0, 25.0], 'angraecum-eburneum': [48.0, 15.0],
};
const ESTIMATED = {
  'angraecum-sesquipedale': [70.0, 20.0], 'angraecum-leonis': [38.0, 12.0],
  'angraecum-viguieri': [54.0, 15.0], 'dendrobium-bigibbum': [36.0, 10.0], 'oncidium-sphacelatum': [20.0, 7.0],
  'cattleya-coccinea': [20.0, 8.0], 'cattleya-labiata': [42.0, 18.0], 'cattleya-purpurata': [42.0, 16.0],
  'cattleya-maxima': [38.0, 15.0], 'dracula-vampira': [25.0, 10.0], 'miltoniopsis-vexillaria': [28.0, 10.0],
  'lycaste-macrophylla': [40.0, 14.0], 'brassia-arcuigera': [34.0, 9.0], 'gongora-quinquenervis': [29.0, 13.0],
  'epidendrum-medusae': [36.0, 13.0],
};
const own = (o, k) => (Object.hasOwn(o, k) ? o[k] : null);
export const dimensions = (id) => or(own(MEASURED, id), own(ESTIMATED, id));

export function build(p, at, axis, s, site) {
  const f = p.capsuleFrame;
  const dims = dimensions(s.id);
  // Draw in a physical frame, then invert the plant's aspect and shear.
  const physical = m.unit([axis[0] * f.scale + p.lean * axis[1] * f.height, axis[1] * f.height, axis[2] * f.scale]);
  const growth = 0.001 * life.scale(s);
  const h = dims[0] * 0.5 * growth, r = dims[1] * 0.5 * growth;
  const phase = site * 2.399963;
  const thin = s.id === 'phalaenopsis-amabilis';
  const pear = s.id === 'angraecum-sesquipedale';
  const broad = s.id === 'aerangis-citrata';
  const round = s.id === 'cattleya-coccinea';
  const rib = pear || round ? 0.032 : thin || broad ? 0.065 : 0.10;
  const depth = thin ? 0.84 : round ? 1.0 : 0.94;
  const tan = thin ? [0.31, 0.27, 0.095] : [0.32, 0.209, 0.082];
  const c = life.color(s, [0.145, 0.31, 0.054], tan, [0.134, 0.077, 0.030]);
  const skin = b.bead(p, mul(physical, h), r, h, c, {
    axis: physical, rows: 20, cols: 30, depth,
    tile: 3, minRows: 5, minCols: 6,
    shape: (z, a) => (1 + (pear ? 0.25 : -0.09) * z) * (1 - rib * (0.56 + 0.44 * Math.cos(3 * a)) ** 4),
    paint: (t, a, color, pt) => {
      const seam = max(0.0, Math.cos(3 * a)) ** 12;
      const grain = Math.sin(46 * t + 1.7 * Math.sin(7 * a + phase)) * Math.cos(13 * a - 9 * t);
      const lines = Math.sin(24 * a + 1.15 * Math.sin(t * 8 + phase));
      return b.mix(mul(color, [1.0, 0.97 + 0.07 * t, 0.85 + 0.17 * t]),
        [0.138, 0.087, 0.040], 0.17 * seam + 0.06 * (1 - grain) + 0.05 * lines * lines);
    },
  });
  return [{
    ...skin, face: axis,
    points: skin.points.map((pt) => {
      const x = pt.p;
      return { ...pt, p: add(at, [(x[0] - p.lean * x[1]) / f.scale, x[1] / f.height, x[2] / f.scale]) };
    }),
  }];
}
