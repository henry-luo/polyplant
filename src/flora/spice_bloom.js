// Port of flora/spice_bloom.ls.
// Local flower heads use the same +Y insertion axis as the fruit.
import * as L from '../lambda/core.js';
import * as g from './geometry.js';
import * as p from './petals.js';
import * as b from './florist_bloom.js';
import * as kitchen from './kitchen_flowers.js';
import * as fruit from './spice_fruit.js';
import * as life from '../botany/reproduction.js';

const TURN = 2.39996323;

const WINE = [0.56, 0.058, 0.18];

const YELLOW = [0.97, 0.66, 0.098];

const UP = [0.0, 1.0, 0.0];

function anthers(at, d, n, reach, tall, col) {
  return (() => {
    const items = [];
    for (let i = 0, iEnd = n - 1; i <= iEnd; i++) {
      const a = i * TURN;
      const r = reach * Math.sqrt((i + 1) / n);
      const tip = L.add(at, g.radial(a, r * d, d * tall * (0.69 + 0.43 * g.random(i + 7))));
      for (const partValue of [g.tube([at, tip], [0.011 * d, 0.006 * d], 4, p.CREAM), b.oval(tip, 0.021 * d, 0.033 * d, col, 6)])
        items.push(partValue);
    }
    return items;
  })();
}

function petals(s, at, n, w, l, lift) {
  return (() => {
    const items = [];
    for (let i = 0, iEnd = n - 1; i <= iEnd; i++) {
      const a = (i * g.TAU) / n + 0.078 * Math.sin(i + s?.seed);
      const d = s?.diameter;
      items.push(
        b.blade(
          at,
          a,
          l * d * (0.95 + 0.1 * g.random(s?.seed + i)),
          w * d,
          1.46 - (1.46 - lift) * s?.opening + 0.096 * Math.cos(i * 13),
          -0.12,
          p.mix(s?.petal, YELLOW, 0.34),
          s?.petal,
          n === 6 ? 0.56 : 0.69,
          0.19,
          d < 10 ? 8 : 16
        )
      );
    }
    return items;
  })();
}

function crocus(s) {
  const d = s?.diameter;
  return g.merge([
    ...petals(s, p.ZERO, 6, 0.39, 0.91, 0.97),
    ...anthers(p.ZERO, d, 3, 0.13, 0.42, YELLOW),
    ...(() => {
      const items = [];
      for (let i = 0, iEnd = 2; i <= iEnd; i++) {
        const a = (i * g.TAU) / 3;
        items.push(
          g.stalk(
            (() => {
              const items = [];
              for (let j = 0, jEnd = 16; j <= jEnd; j++) {
                const t = j / 16;
                items.push(g.radial(a + 0.23 * t * t, d * (0.026 * t + 0.236 * t ** 3), d * (0.97 * t - 0.31 * t ** 7)));
              }
              return items;
            })(),
            L.range(0, 16).map((j) => 0.64 + 0.93 * (j / 16) ** 7),
            8,
            [0.94, 0.56, 0.087],
            [0.83, 0.041, 0.017]
          )
        );
      }
      return items;
    })(),
  ]);
}
// Ruffled labellum, with a striped throat in the cardamoms. A vanilla
// orchid has a fused tubular lip and five spreading outer segments.

function trumpet(s, at, orchid) {
  const d = s?.diameter;
  const purple = L.inn(s?.form, ['cardamom', 'finger', 'galangal', 'sesame']);
  const base = L.truthy(purple) ? WINE : [0.79, 0.47, 0.082];
  return g.grid(
    16,
    36,
    true,
    (() => {
      const items = [];
      for (let i = 0, iEnd = 16; i <= iEnd; i++) {
        for (let j = 0, jEnd = 35; j <= jEnd; j++) {
          const t = i / 16;
          const a = (-g.TAU * j) / 36;
          const lobe = Math.cos(5 * a + 0.16);
          const flared = L.truthy(orchid) ? 0.17 : 0.28;
          const r = d * (0.057 + t * 0.083 + flared * t ** 3 * s?.opening) * (1 + 0.12 * lobe);
          const y = d * ((L.truthy(orchid) ? 0.51 : 0.83) * t + 0.053 * lobe * t ** 4 + 0.013 * Math.cos(17 * a) * t);
          const v = L.truthy(purple) ? L.max(0.0, Math.cos(9 * a + 1.77 * t)) ** 5 : 0.0;
          const hue = p.mix(base, s?.petal, L.min(1.0, 1.13 * t) * (1 - 0.71 * v));
          items.push(
            g.vertex(L.add(L.add(at, g.radial(a, r, y)), [0, 0, 0.12 * d * t * t]), b.paint(L.mul(hue, 0.92 + 0.069 * lobe)))
          );
        }
      }
      return items;
    })()
  );
}
// The enlarged lower petal of ginger relatives curls around the
// fertile stamen. Veins diverge from the throat towards the outer rim.

function apron(s, at) {
  const d = s?.diameter;
  const maroon = s?.form === 'ginger';
  const pink = s?.form === 'finger';
  const cream = L.truthy(maroon) ? [0.61, 0.051, 0.13] : s?.petal;
  const w = s?.form === 'galangal' ? 0.26 : L.truthy(pink) ? 0.46 : 0.37;
  const veins = s?.form === 'cardamom' ? 10 : L.truthy(pink) ? 17 : 5;
  return g.grid(
    22,
    30,
    false,
    (() => {
      const items = [];
      for (let i = 0, iEnd = 22; i <= iEnd; i++) {
        for (let j = 0, jEnd = 30; j <= jEnd; j++) {
          const t = i / 22;
          const u = j / 15 - 1;
          const x = w * u * (0.14 + Math.sin(2.92 * t) ** 0.63);
          const wave = Math.cos(18 * u + t);
          const y = 0.42 * t - 0.72 * t ** 3 + 0.27 * u * u * t + 0.044 * wave * t * t;
          const z = 0.75 * t - 0.068 * u * u + 0.042 * wave * t * t;
          const v = L.max(0.0, Math.cos(veins * u + 3 * x + Math.sin(6 * t + 2 * u))) ** 4;
          const striation = L.truthy(maroon)
            ? 0.14
            : L.inn(s?.form, ['turmeric', 'blackcard'])
              ? 0.0
              : (0.22 + 0.73 * v) * (1 - t ** 5);
          const base = p.mix(L.truthy(maroon) ? WINE : YELLOW, cream, L.min(1.0, 3.1 * t));
          const col = p.mix(base, WINE, striation);
          items.push(g.vertex(L.add(at, L.mul([x, y, z], d)), b.paint(L.mul(col, 0.94 + 0.056 * wave))));
        }
      }
      return items;
    })()
  );
}

function lip(s, at) {
  const d = s?.diameter;
  const orchid = s?.flower === 'orchid';
  return [
    ...petals(s, at, L.truthy(orchid) ? 5 : 3, 0.29, L.truthy(orchid) ? 0.66 : 0.58, L.truthy(orchid) ? 0.38 : 0.93),
    L.truthy(orchid) ? trumpet(s, at, true) : apron(s, at),
    b.oval(L.add(L.add(at, L.mul(UP, 0.31 * d)), [0, 0, 0.14 * d]), 0.049 * d, 0.16 * d, p.CREAM, 10),
  ];
}

function cone(s) {
  const turmeric = s?.form === 'turmeric';
  const black = s?.form === 'blackcard';
  const h = L.truthy(turmeric) ? 183 : L.truthy(black) ? 74 : 93;
  const r = L.truthy(turmeric) ? 29 : 22;
  const core = b.oval(L.mul(UP, h * 0.47), r * 0.76, h * 0.48, s?.green, 18);
  return g.merge([
    core,
    ...(() => {
      const items = [];
      for (let i = 0, iEnd = 32; i <= iEnd; i++) {
        const a = i * TURN;
        const t = i / 33;
        const pt = g.radial(a, r * Math.sin(2.96 * t + 0.09) * 0.78, h * t * 0.83);
        const tip =
          L.truthy(turmeric) && t > 0.58
            ? [0.94, 0.79, 0.89]
            : L.truthy(black)
              ? [0.68, 0.19, 0.16]
              : L.truthy(turmeric)
                ? [0.88, 0.94, 0.61]
                : [0.68, 0.76, 0.29];
        items.push(b.blade(pt, a, h * 0.32, r * 1.42, 0.69 + 0.51 * t, 0.28, p.mix(s?.green, tip, 0.41), tip, 0.42, 0.19, 11));
      }
      return items;
    })(),
    ...lip(
      {
        ...s,
        diameter: L.min(s?.diameter, 0.83 * r),
      },
      [0, h * 0.59, r * 0.87]
    ),
  ]);
}

function brush(s) {
  const d = s?.diameter;
  const clove = s?.form === 'clove';
  const top = L.truthy(clove) ? L.mul(UP, 0.71 * d) : p.ZERO;
  const red = p.mix([0.65, 0.69, 0.27], [0.86, 0.16, 0.12], L.min(1.0, 2.4 * s?.opening));
  const calyx = L.truthy(clove)
    ? [
        g.stalk([p.ZERO, L.mul(top, 0.73), top], [1.65, 2.76, 4.83], 14, s?.green, red),
        ...L.range(0, 3).map((i) => b.blade(top, 1.571 * i, 7.4, 5.2, 0.63, -0.18, red, L.mul(red, 0.76), 0.89, 0.21, 9)),
      ]
    : [];
  if (L.truthy(clove) && s?.opening < 0.58) {
    return g.merge([...calyx, b.oval(L.add(top, [0, 4.41, 0]), 5.16, 5.27, p.mix(red, p.CREAM, 0.31), 14)]);
  } else {
    return g.merge([
      ...calyx,
      ...petals(s, top, 4, 0.28, 0.47, 0.21),
      ...anthers(top, d, L.truthy(clove) ? 47 : 20, 0.49, 0.59, YELLOW),
    ]);
  }
}

function floral(s) {
  const f = s?.flower;
  const d = s?.diameter;
  if (f === 'spike' || s?.form === 'sumac') {
    return fruit.spike(s);
  } else if (f === 'crocus') {
    return crocus(s);
  } else if (f === 'bract') {
    return cone(s);
  } else if (L.inn(f, ['clove', 'brush'])) {
    return brush(s);
  } else if (L.inn(f, ['lip', 'orchid'])) {
    return g.merge(lip(s, p.ZERO));
  } else if (f === 'trumpet') {
    return g.merge([trumpet(s, p.ZERO, false), ...anthers(p.ZERO, d, 4, 0.11, 0.68, YELLOW)]);
  } else if (f === 'liplet') {
    return kitchen.flower({
      ...s,
      flower: 'lip',
    });
  } else if (L.inn(f, ['pea', 'umbel', 'cross'])) {
    return kitchen.flower(s);
  } else {
    const n = s?.form === 'star' ? 12 : f === 'bell' ? 3 : s?.blade === 'three' ? 6 : 5;
    const shade = f === 'nigella' ? [0.21, 0.17, 0.41] : YELLOW;
    return g.merge([
      ...petals(s, p.ZERO, n, n === 12 ? 0.158 : n === 3 ? 0.61 : 0.31, 0.54, f === 'bell' ? 1.23 : 0.32),
      ...(s?.sex === 'female' ? [] : anthers(p.ZERO, d, L.inn(f, ['citrus', 'nigella']) ? 24 : 6, 0.19, 0.32, shade)),
      ...(s?.sex === 'male'
        ? []
        : [
            b.oval(L.mul(UP, 0.12 * d), 0.073 * d, 0.11 * d, s?.rib, 10),
            ...L.range(0, f === 'nigella' ? 4 : 0).map((i) =>
              g.stalk(
                [L.mul(L.mul(UP, 0.11), d), g.radial(i * TURN, 0.06 * d, 0.31 * d), g.radial(i * TURN, 0.088 * d, 0.37 * d)],
                [0.021 * d, 0.013 * d, 0.007 * d],
                5,
                s?.green,
                p.CREAM
              )
            ),
          ]),
    ]);
  }
}

export function groups(s, sites) {
  const ripe = s?.bloomStage > 100;
  const scale = L.truthy(ripe) ? life.scale(s) : s?.form === 'clove' ? 0.89 + 0.11 * s?.opening : 0.51 + 0.49 * s?.opening;
  if (L.len(sites) === 0) {
    return [];
  } else {
    const mesh = L.truthy(ripe) ? fruit.mesh(s) : floral(s);
    const poses = sites.map((u) => p.scaled(u?.at, u?.a, -(L.truthy(ripe) ? u?.axis : u?.pitch), scale * u?.size));
    return [
      {
        ...p.group(L.truthy(ripe) ? 'fruit-' + s?.fruit : 'flower-' + s?.flower, mesh, poses),
        sex: s?.sex,
      },
    ];
  }
}
