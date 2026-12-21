// Port of plant/spice_storage.ls.
// Display the underground network intact below the stem bases. The
// side shoots, bud rings and absorbing roots follow each segment.
import * as L from '../lambda/core.js';
import * as g from '../flora/geometry.js';
import * as p from '../flora/petals.js';
import * as b from '../flora/florist_bloom.js';

const TURN = 2.39996323;

function section(s, t, a) {
  const f = s?.form;
  const ginger = L.inn(f, ['ginger', 'galangal', 'turmeric', 'cardamom', 'blackcard']);
  const corm = f === 'saffron';
  const r = f === 'horse' ? 29 : f === 'wasabi' ? 24 : f === 'finger' ? 11 : f === 'turmeric' ? 13 : 18;
  const h = f === 'horse' ? 285 : f === 'finger' ? 129 : f === 'wasabi' ? 147 : L.truthy(corm) ? 31 : 73;
  const col =
    f === 'wasabi'
      ? [0.49, 0.61, 0.24]
      : f === 'horse'
        ? [0.83, 0.75, 0.58]
        : f === 'turmeric'
          ? [0.88, 0.51, 0.14]
          : L.truthy(corm)
            ? [0.59, 0.38, 0.21]
            : f === 'galangal'
              ? [0.84, 0.61, 0.48]
              : [0.75, 0.56, 0.34];
  const arc = Math.sin(3.14159 * t);
  const ring = L.max(0.0, Math.cos(42 * t + 0.44 * Math.sin(a * 2) + 0.31 * Math.cos(19 * t + a))) ** 6;
  const rib = Math.cos(a * 15 + 0.73 * t);
  const radius = L.truthy(ginger)
    ? arc ** 0.39 * (0.81 + 0.18 * Math.sin(9 * t) + 0.14 * ring)
    : f === 'horse'
      ? (1 - t) ** 0.71 * (0.98 + 0.046 * Math.sin(17 * t))
      : L.truthy(corm)
        ? arc ** 0.52 * (1.28 - 0.47 * t)
        : arc ** 0.39 * (1.19 - 0.58 * t + 0.12 * ring);
  const pt = g.radial(a, r * (0.008 + radius) * (1 + 0.031 * rib + 0.034 * Math.cos(a * 3 + t * 6)), h * t);
  const x = L.truthy(corm) ? 0 : h * 0.071 * Math.sin(4 * t);
  return g.vertex(L.add(pt, [x, 0, 0]), b.paint(L.mul(col, 0.96 - 0.23 * ring + 0.049 * rib + 0.06 * Math.sin(24 * t + 5 * a))));
}

function rhizome(s) {
  const root = L.inn(s?.form, ['horse', 'wasabi', 'finger']);
  const flesh = g.grid(
    48,
    32,
    true,
    (() => {
      const items = [];
      for (let i = 0, iEnd = 48; i <= iEnd; i++) {
        for (let j = 0, jEnd = 31; j <= jEnd; j++) {
          items.push(section(s, i / 48, (-g.TAU * j) / 32));
        }
      }
      return items;
    })()
  );
  const roots = (() => {
    const items = [];
    for (let i = 0, iEnd = L.truthy(root) ? 24 : 8; i <= iEnd; i++) {
      const a = i * TURN;
      const t = 0.16 + 0.78 * g.random(i + 29);
      const start = section(s, t, a)?.p;
      const w = 7 + 16 * g.random(i);
      const length = L.truthy(root) ? 56 : 23;
      items.push(
        g.stalk(
          [
            start,
            L.add(start, g.radial(a, w, 6)),
            L.add(start, g.radial(a + 0.39, w + 6, length * 0.69)),
            L.add(start, g.radial(a + 0.13, w + 9, length)),
          ],
          [1.26, 0.83, 0.42, 0.073],
          5,
          [0.52, 0.39, 0.24],
          p.CREAM
        )
      );
    }
    return items;
  })();
  const buds =
    L.truthy(root) || s?.form === 'saffron'
      ? []
      : (() => {
          const items = [];
          for (let j = 0, jEnd = 2; j <= jEnd; j++) {
            const a = TURN * j;
            const pt = section(s, 0.18 + 0.27 * j, a)?.p;
            items.push(b.oval(pt, 5.4, 7.2, s?.form === 'turmeric' ? [0.87, 0.61, 0.18] : [0.91, 0.69, 0.56], 9));
          }
          return items;
        })();
  return g.merge([flesh, ...roots, ...buds]);
}

export function groups(s, bases) {
  const f = s?.form;
  const solid = L.inn(f, ['horse', 'wasabi', 'saffron']);
  const color = f === 'wasabi' ? [0.53, 0.64, 0.26] : [0.62, 0.44, 0.28];
  const hub = [0, -17, 0];
  const junctions = L.truthy(solid)
    ? []
    : [
        p.single(
          'stem-stock',
          g.merge([
            b.oval(hub, 21, 23, color, 15),
            ...bases.map((pt) => g.stalk([hub, L.add(L.mul(pt, 0.63), L.mul(hub, 0.58)), pt], [11, 13, 8], 8, color, s?.rib)),
          ])
        ),
      ];
  const poses = L.truthy(solid)
    ? bases.map((pt) => p.scaled(pt, TURN, Math.PI, 1.0))
    : f === 'finger'
      ? L.range(0, 7).map((i) => p.scaled(hub, i * TURN, 2.21 + 0.58 * g.random(i), 0.81 + 0.39 * g.random(i + 89)))
      : (() => {
          const items = [];
          for (const [i, pt] of (bases ?? []).entries()) {
            for (const j of [0, 1] ?? []) {
              const a = i * TURN + 0.57 + j * 2.61;
              items.push(
                p.scaled(L.sub(pt, [0, 6, 0]), a, 1.83 + 0.75 * g.random(i + 3 * j), 0.71 + 0.53 * g.random(i * 47 + j))
              );
            }
          }
          return items;
        })();
  return [...junctions, p.group('storage-' + f, rhizome(s), poses)];
}
