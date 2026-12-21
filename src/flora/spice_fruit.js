// Port of flora/spice_fruit.ls.
// Fruit is oriented from insertion to style along +Y, in millimetres.
import * as L from '../lambda/core.js';
import * as g from './geometry.js';
import * as b from './florist_bloom.js';
import * as p from './petals.js';
import * as kitchen from './kitchen_fruit.js';
import * as life from '../botany/reproduction.js';

const TURN = 2.39996323;

const DARK = [0.22, 0.11, 0.071];

function spadix(s, bloom) {
  const clustered = s?.form === 'sumac';
  const long = s?.form === 'longpepper';
  const length = L.truthy(bloom) ? (L.truthy(clustered) ? 74 : s?.diameter) : s?.h;
  const n = L.truthy(clustered) ? 115 : L.truthy(long) ? 87 : 52;
  const r = L.truthy(clustered) ? 4.1 : L.truthy(long) ? 1.36 : L.truthy(bloom) ? 1.21 : 2.93;
  const center = L.truthy(bloom) ? s?.petal : s?.paint;
  const spine = (() => {
    const items = [];
    for (let i = 0, iEnd = 10; i <= iEnd; i++) {
      const t = i / 10;
      items.push([length * 0.08 * t * t, length * t, length * 0.027 * Math.sin(t * 4)]);
    }
    return items;
  })();
  return g.merge([
    g.stalk(
      spine,
      L.range(0, 10).map((i) => (L.truthy(long) ? 2.73 : 1.19) * (1 - (0.58 * i) / 10)),
      8,
      s?.green,
      center
    ),
    ...(() => {
      const items = [];
      for (let i = 0, iEnd = n - 1; i <= iEnd; i++) {
        const t = (i + 0.43) / n;
        const a = i * TURN;
        const k = i + s?.seed;
        const span = L.truthy(clustered)
          ? 14 * (1 - t) ** 0.44
          : L.truthy(long)
            ? 3.1 * (1 - 0.38 * t * t)
            : L.truthy(bloom)
              ? 1.67
              : 3.27;
        const base = [length * 0.08 * t * t, length * t, length * 0.027 * Math.sin(t * 4)];
        const pt = L.add(base, g.radial(a, span, 0));
        const w = r * (0.77 + 0.28 * g.random(k));
        const pigment =
          s?.form === 'pepper' && !L.truthy(bloom) && t > 0.72 ? p.mix(center, [0.39, 0.56, 0.16], (t - 0.72) * 3.3) : center;
        for (const partValue of [
          b.oval(
            pt,
            w,
            w * (L.truthy(long) ? 0.83 : 1.07),
            L.mul(pigment, 0.82 + 0.18 * g.random(k + 79)),
            L.truthy(long) || L.truthy(clustered) ? 5 : 8
          ),
          ...(L.truthy(clustered) ? [g.stalk([base, pt], [0.78, 0.61], 4, s?.green, center)] : []),
          ...(L.truthy(bloom) && !L.truthy(clustered) ? [b.oval(L.add(pt, g.radial(a, w, 0)), 0.45, 0.35, p.GOLD, 4)] : []),
        ])
          items.push(partValue);
      }
      return items;
    })(),
  ]);
}

export function spike(s) {
  return spadix(s, true);
}
// The follicles taper radially and separate down the upper seam. Each
// follicle encloses its own seed. Nigella's follicles stand upright.

function follicles(s) {
  const star = s?.fruit === 'star';
  const n = L.truthy(star) ? 8 : 5;
  const l = L.truthy(star) ? s?.h * 0.51 : s?.h * 0.87;
  const gap = life.progress(s) * 0.38;
  return g.merge([
    b.oval(p.ZERO, 3, 2.5, DARK, 9),
    ...(() => {
      const items = [];
      for (let i = 0, iEnd = n - 1; i <= iEnd; i++) {
        const a = (i * g.TAU) / n + 0.046 * Math.sin(i * 31);
        const along = g.radial(a, L.truthy(star) ? 0.95 : 0.31, L.truthy(star) ? 0.25 : 0.91);
        const side = g.radial(a + 1.571, 1, 0);
        const up = g.radial(a, L.truthy(star) ? -0.25 : -0.91, L.truthy(star) ? 0.95 : 0.31);
        const tip = L.add(L.mul(along, l), L.mul(up, 1.8));
        for (const partValue of [
          g.grid(
            18,
            20,
            false,
            (() => {
              const items = [];
              for (let j = 0, jEnd = 18; j <= jEnd; j++) {
                for (let m = -10, mEnd = 10; m <= mEnd; m++) {
                  const t = j / 18;
                  const v = (m / 10) * (3.14 - gap);
                  const arc = 0.039 + Math.sin(3.14159 * t) ** 0.68;
                  const width = arc * (3.49 + 1.4 * t);
                  const pt = L.add(
                    L.add(L.mul(along, l * t), L.mul(side, Math.sin(v) * width)),
                    L.mul(up, 1.8 * t ** 4 - 4.4 * arc * Math.cos(v))
                  );
                  items.push(
                    g.vertex(
                      pt,
                      b.paint(L.mul(s?.paint, 0.82 + 0.14 * t + 0.062 * Math.sin(6 * v + i) + 0.11 * Math.abs(v / 3.14)))
                    )
                  );
                }
              }
              return items;
            })()
          ),
          ...(L.truthy(star)
            ? [b.oval(L.add(L.mul(along, l * 0.53), L.mul(up, 2.5)), 2.24, 2.8, [0.31, 0.12, 0.058], 11)]
            : [
                g.stalk(
                  [tip, L.add(tip, L.mul(along, 4)), L.sub(L.add(tip, L.mul(along, 7)), L.mul(up, 2))],
                  [1.0, 0.64, 0.12],
                  6,
                  s?.paint,
                  DARK
                ),
              ]),
        ])
          items.push(partValue);
      }
      return items;
    })(),
  ]);
}
// Ripe nutmeg exposes the aril between two fleshy valves. A Sichuan
// pepper husk also splits but the shiny seed has no aril.

function valves(s) {
  const mace = s?.fruit === 'mace';
  const r = s?.r;
  const h = s?.h;
  const gap = (L.truthy(mace) ? 0.57 : 0.91) * life.progress(s) ** 3;
  const ripe = life.progress(s);
  const aril = p.mix([0.77, 0.62, 0.24], [0.83, 0.037, 0.044], ripe);
  const seed = L.truthy(mace) ? [0.23, 0.092, 0.043] : [0.059, 0.043, 0.032];
  return g.merge([
    b.oval([0, h * 0.53, 0], r * 0.62, h * 0.34, seed, 17),
    ...[-1, 1].map((sign) =>
      g.grid(
        24,
        24,
        false,
        (() => {
          const items = [];
          for (let i = 0, iEnd = 24; i <= iEnd; i++) {
            for (let j = -12, jEnd = 12; j <= jEnd; j++) {
              const t = i / 24;
              const u = j / 12;
              const a = sign * 1.571 + u * (1.57 - gap * t);
              const w = r * (0.016 + Math.sin(3.14159 * t) ** 0.58) * (1 + 0.08 * Math.cos(11 * t) + 0.07 * Math.cos(4 * a));
              const pt = L.sub(g.radial(-a, w, h * t), [sign * r * gap * t * t, 0, 0]);
              const c = p.mix(s?.paint, L.truthy(mace) ? [0.97, 0.76, 0.42] : [0.81, 0.53, 0.33], Math.abs(u) ** 14);
              items.push(g.vertex(pt, b.paint(L.mul(c, 0.86 + 0.13 * t + 0.039 * Math.sin(29 * t + 17 * a)))));
            }
          }
          return items;
        })()
      )
    ),
    ...(L.truthy(mace)
      ? (() => {
          const items = [];
          for (let i = 0, iEnd = 13; i <= iEnd; i++) {
            const a = i * TURN;
            items.push(
              g.stalk(
                (() => {
                  const items = [];
                  for (let j = 0, jEnd = 12; j <= jEnd; j++) {
                    const t = 0.14 + (0.68 * j) / 12;
                    items.push(
                      g.radial(
                        a + 0.14 * Math.sin(i * 4 + t * 8),
                        r * 0.68 * Math.sqrt(L.max(0.02, 1 - ((t - 0.5) / 0.39) ** 2)),
                        h * t
                      )
                    );
                  }
                  return items;
                })(),
                L.range(0, 12).map((j) => r * (0.091 - (0.069 * j) / 12)),
                6,
                aril,
                L.mul(aril, 0.83)
              )
            );
          }
          return items;
        })()
      : []),
  ]);
}

function shell(s) {
  const f = s?.fruit;
  const r = s?.r;
  const h = s?.h;
  const tube = L.inn(f, ['vanilla', 'sesame']);
  const pill = f === 'ribbed';
  const n = f === 'lime' ? 56 : L.truthy(tube) || L.truthy(pill) ? 29 : 17;
  const cols = f === 'lime' ? 64 : L.truthy(pill) ? 36 : 20;
  const meshLocal = g.grid(
    n,
    cols,
    true,
    (() => {
      const items = [];
      for (let i = 0, iEnd = n; i <= iEnd; i++) {
        for (let j = 0, jEnd = cols - 1; j <= jEnd; j++) {
          const t = i / n;
          const a = (-g.TAU * j) / cols;
          const arc = Math.sin(t * 3.14159);
          const ridge = L.truthy(pill)
            ? Math.cos(3 * a) * 0.13 + Math.cos(12 * a + 0.54 * t) * 0.061
            : f === 'sesame'
              ? 0.14 * Math.cos(4 * a)
              : f === 'vanilla'
                ? 0.14 * Math.cos(3 * a)
                : 0.0;
          const warts =
            f === 'lime'
              ? 0.073 * Math.sin(14 * a + 2 * t) * Math.cos(39 * t + a) + 0.049 * Math.sin(26 * t - 8 * a)
              : s?.form === 'blackcard'
                ? 0.038 * Math.cos(17 * a + 42 * t)
                : 0.0;
          const w = r * (0.006 + arc ** (L.truthy(tube) ? 0.25 : L.truthy(pill) ? 0.62 : 0.51)) * (1 + ridge + warts);
          const x = f === 'vanilla' ? h * (0.12 * t * t + 0.059 * Math.sin(5 * t)) : f === 'sesame' ? h * 0.044 * t * t : 0.0;
          const col = L.mul(s?.paint, 0.84 + 0.11 * arc + 0.047 * Math.sin(6 * a + 14 * t) + 0.42 * ridge + warts);
          items.push(g.vertex(L.add(g.radial(a, w, h * t), [x, 0, 0]), b.paint(col)));
        }
      }
      return items;
    })()
  );
  const tip = L.slice(meshLocal?.positions, 3 * n * cols, 3 * n * cols + 3);
  return g.merge([
    meshLocal,
    b.oval(tip, r * 0.113, r * 0.084, DARK, 6),
    ...(f === 'drupe' ? [b.oval([0, 0.09 * h, 0], 0.74 * r, h * 0.15, s?.rib, 10)] : []),
    ...(L.truthy(pill) || L.truthy(tube)
      ? [
          g.stalk(
            [tip, L.add(tip, [0, h * 0.093, 0]), L.add(tip, [r * 0.21, h * 0.136, 0])],
            [r * 0.18, r * 0.1, 0.054],
            5,
            s?.paint,
            DARK
          ),
        ]
      : []),
    ...(L.inn(s?.form, ['allspice', 'clove'])
      ? L.range(0, 3).map((i) => b.blade(tip, i * 1.571, r * 0.44, r * 0.37, 0.66, -0.31, s?.paint, DARK, 0.66, 0.18, 6))
      : []),
  ]);
}
// Paired mericarps. Five ribs run the length of each half. Caraway
// curves much more strongly than the short, rounded anise fruits.

function mericarps(s) {
  const bend = s?.form === 'caraway' ? 0.24 : s?.form === 'cumin' ? 0.086 : 0.022;
  const slim = L.inn(s?.form, ['cumin', 'chervil', 'caraway']);
  return g.merge(
    [-1, 1].map((sign) =>
      g.grid(
        17,
        24,
        true,
        (() => {
          const items = [];
          for (let i = 0, iEnd = 17; i <= iEnd; i++) {
            for (let j = 0, jEnd = 23; j <= jEnd; j++) {
              const t = i / 17;
              const a = (-g.TAU * j) / 24;
              const rib = L.max(0.0, Math.cos(5 * a + 0.21 * Math.sin(6 * t))) ** 4;
              const arc = Math.sin(3.14159 * t);
              const r = s?.r * (0.024 + arc ** (L.truthy(slim) ? 0.53 : 0.61)) * (0.63 + 0.102 * rib);
              const pt = L.add([sign * s?.r * (0.012 + 0.675 * arc ** 0.61), 0, bend * s?.h * arc], g.radial(a, r, s?.h * t));
              const col = p.mix(s?.paint, [0.89, 0.79, 0.52], 0.51 * rib);
              items.push(g.vertex(pt, b.paint(L.mul(col, 0.91 + 0.052 * Math.sin(43 * t + 7 * a)))));
            }
          }
          return items;
        })()
      )
    )
  );
}

function nutlets(s) {
  const r = s?.r;
  return g.merge([
    b.oval(p.ZERO, r * 2.32, r * 0.51, L.mul(s?.green, 0.51), 12),
    ...(() => {
      const items = [];
      for (let j = 0, jEnd = 3; j <= jEnd; j++) {
        const a = j * 1.571;
        const pt = g.radial(a, r * 1.51, s?.h * 0.48);
        items.push(b.oval(pt, r * 0.97, s?.h * 0.49, L.mul(s?.paint, 0.91 + j * 0.032), 11));
      }
      return items;
    })(),
    ...(() => {
      const items = [];
      for (let j = 0, jEnd = 4; j <= jEnd; j++) {
        const a = (j * g.TAU) / 5;
        items.push(
          b.blade(g.radial(a, r * 1.86, 0), a, s?.h * 0.86, r * 1.46, 1.24, -0.36, L.mul(s?.green, 0.64), DARK, 0.72, 0.15, 8)
        );
      }
      return items;
    })(),
  ]);
}

export function mesh(s) {
  const q = {
    ...s,
    paint: life.color(s, [0.35, 0.56, 0.17], s?.color, [0.46, 0.29, 0.12]),
  };
  const f = s?.fruit;
  if (L.inn(f, ['peppercorn', 'catkin', 'sumac'])) {
    return spadix(q, false);
  } else if (L.inn(f, ['star', 'follicles'])) {
    return follicles(q);
  } else if (L.inn(f, ['mace', 'husk'])) {
    return valves(q);
  } else if (f === 'split') {
    return mericarps(q);
  } else if (f === 'nutlets') {
    return nutlets(q);
  } else if (L.inn(f, ['pod', 'silique'])) {
    return kitchen.mesh(s);
  } else if (L.inn(f, ['nut', 'pair'])) {
    return kitchen.mesh({
      ...s,
      fruit: f === 'pair' ? 'split' : 'nut',
    });
  } else {
    return shell(q);
  }
}
