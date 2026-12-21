// Port of plant/orchard.ls.
// Millimetres, with local +Y from flower base toward the stigma. Fruit
// inherits the same stem end. Only the final bridge converts to metres.
import * as L from '../lambda/core.js';
import { parseHex } from '../botany/mesh.js';
import * as g from '../flora/geometry.js';
import * as p from '../flora/petals.js';
import * as b from '../flora/florist_bloom.js';
import * as papaya from './papaya.js';
import * as papaya_flower from '../flora/papaya.js';
import * as pineapple from '../flora/pineapple.js';
import * as fruit from '../flora/orchard_fruit.js';
import * as bridge from '../flora/plant_bridge.js';
import * as life from '../botany/reproduction.js';
import * as m from '../botany/mesh.js';

const TURN = 2.39996323;

const TWIG = [0.285, 0.299, 0.097];

const WOOD = [0.31, 0.215, 0.14];

function stem(path, r, end) {
  const n = L.len(path) - 1;
  return g.stalk(
    path,
    L.range(0, n).map((j) => r + ((end - r) * j) / n),
    r > 10 ? 10 : 6,
    r > 5 ? WOOD : TWIG,
    end > 6 ? L.mul(WOOD, 1.23) : [0.33, 0.47, 0.11]
  );
}

function cubic(root, a, bLocal, end, n = 7) {
  return L.range(0, n).map((j) => g.cubic(root, a, bLocal, end, j / n));
}

function leaf(q, seed) {
  const f = q?.form;
  const wide = L.inn(f, ['kiwi', 'mulberry', 'fig', 'passion', 'honeydew', 'cantaloupe']);
  const teeth = L.inn(f, ['plum', 'nectarine', 'mulberry', 'kiwi', 'passion']);
  const lobes = L.inn(f, ['fig', 'passion', 'honeydew', 'cantaloupe']);
  const n = L.truthy(lobes) ? 26 : 16;
  const curl = 0.13 + 0.26 * g.random(seed);
  const r = L.truthy(wide) ? 0.41 : L.inn(f, ['nectarine', 'pomegranate']) ? 0.127 : f === 'pomelo' ? 0.29 : 0.226;
  const scale =
    f === 'fig'
      ? 207
      : f === 'kiwi'
        ? 164
        : L.inn(f, ['passion', 'mulberry'])
          ? 136
          : L.truthy(wide)
            ? 188
            : f === 'kumquat'
              ? 71
              : f === 'pomegranate'
                ? 81
                : L.inn(f, ['pomelo', 'grapefruit'])
                  ? 157
                  : 107;
  return g.grid(
    n,
    10,
    false,
    (() => {
      const items = [];
      for (let i = 0, iEnd = n; i <= iEnd; i++) {
        for (let j = -5, jEnd = 5; j <= jEnd; j++) {
          const t = i / n;
          const x = j / 5;
          const u = Math.abs(x);
          const margin = (L.truthy(teeth) ? 0.029 * (i % 2) : 0.0) + 0.021 * Math.cos(24 * t + seed);
          const angle = Math.atan2(u * 0.78, t - 0.38);
          const sinuses = !L.truthy(lobes)
            ? 1.0
            : f === 'passion'
              ? 1 - 0.48 * L.max(0.0, Math.cos(5.6 * angle - 3.14)) ** 5
              : f === 'fig'
                ? 1 - 0.34 * L.max(0.0, Math.cos(8.2 * angle - 3.14)) ** 4
                : 1 - 0.156 * Math.sin(4.3 * angle) ** 4;
          const w =
            0.005 +
            Math.sin(3.1415 * t) ** (L.truthy(wide) ? 0.56 : 0.79) *
              (1 + margin) *
              (1 + (L.truthy(wide) ? -0.47 : 0.12) * (t - 0.5));
          const l = 1 - (1 - sinuses) * u ** 2;
          const z = t * l - 0.088 * u * w * (L.truthy(wide) ? 1.0 : 0.0);
          const vein = Math.cos(42 * t - 4 * u + 1.1 * Math.cos(t * 6));
          const y =
            0.115 * Math.sin(3.14 * t) -
            curl * t * t +
            w * r * (0.21 * u + 0.048 * x * x * vein + x * (0.14 - 0.38 * t) + 0.075 * Math.sin(11 * t + seed) * x);
          const c = L.add(
            L.mul(q?.green, 0.62 + 0.38 * t + 0.087 * vein ** 7 + 0.13 * g.random(seed + 5)),
            j === 0 ? L.mul([0.094, 0.107, 0.024], 1 - t) : p.ZERO
          );
          items.push(g.vertex([scale * (r * w * x * l + 0.033 * Math.sin(t * 4 + seed) * t), scale * y, scale * z], c));
        }
      }
      return items;
    })()
  );
}

function blade(pt, a, k) {
  return p.scaled(pt, a, 1.17 * g.random(k) - 0.33, 0.91 + 0.62 * g.random(k + 3));
}

function site(q, root, a, k, reach, fall, sex, scale = 1.0) {
  const side = g.radial(a, reach, 0);
  const at = L.sub(L.add(root, side), [0, fall, 0]);
  const path = cubic(root, L.add(L.add(root, L.mul(side, 0.66)), [0, 0.18 * reach, 0]), L.add(at, [0, fall * 0.54, 0]), at, 5);
  const axis =
    q?.bloomStage > 100
      ? 3.07 - 0.19 * g.random(k)
      : q?.form === 'mulberry'
        ? sex === 'male'
          ? 2.98
          : 2.42
        : 1.17 + 0.34 * g.random(k);
  const stalk = L.max(0.82, q?.r * 0.049) * (sex === 'male' ? 0.57 : 1.0);
  return {
    root,
    at,
    a,
    scale: scale * (0.87 + 0.22 * g.random(k + 3)),
    axis,
    sex,
    stalk: stem(path, stalk * 1.14, stalk),
  };
}

function limb(q, i) {
  const f = q?.form;
  const k = q?.seed + i * 89;
  const h = q?.height * 1000;
  const slender = L.inn(f, ['kumquat', 'pomegranate']);
  const fig = f === 'fig';
  const count = L.truthy(fig) ? 6 : L.truthy(slender) ? 11 : 10;
  const a = TURN * i + 0.23 * Math.sin(k);
  const root = m.at(q?.trunk, i === 0 ? 1.0 : ((i % 5) + 2) / 7);
  const size = h * (i === 0 ? 0.063 : 0.23 + 0.16 * g.random(k));
  const tip = g.radial(a, size, h * (i === 0 ? 1.04 : 0.64 + 0.24 * g.random(k + 1)));
  const path = cubic(
    root,
    L.add(p.mix(root, tip, 0.34), g.radial(a + 0.7, 0.066 * h, 0.023 * h)),
    L.add(tip, g.radial(a + 1.6, 0.078 * h, -0.22 * h)),
    tip,
    count
  );
  const shoots = (() => {
    const items = [];
    for (let j = 1, jEnd = count; j <= jEnd; j++) {
      const start = path?.[j];
      const v = k + j * 43;
      const dir = a + 1.32 * Math.sin(j * 2.18) + 0.46 * g.random(v);
      const end = L.add(start, g.radial(dir, h * (0.077 + 0.081 * g.random(v + 11)), h * (0.126 - 0.155 * g.random(v + 9))));
      const pts = cubic(
        start,
        L.add(p.mix(start, end, 0.29), [0, h * 0.05, 0]),
        L.add(p.mix(start, end, 0.73), g.radial(dir + 1.3, 46, h * 0.023)),
        end,
        7
      );
      items.push({
        pts,
        k: v,
        a: dir,
        stick: stem(pts, L.truthy(fig) ? 13 : 5.6, L.truthy(fig) ? 5 : 1.9),
      });
    }
    return items;
  })();
  const twigs = !L.inn(f, ['nectarine', 'pomegranate'])
    ? []
    : (() => {
        const items = [];
        for (const u of shoots ?? []) {
          for (const l of [2, 4, 6] ?? []) {
            const start = u?.pts?.[l];
            const aLocal = u?.a + l * TURN;
            const end = L.add(start, g.radial(aLocal, 105 + 132 * g.random(u?.k + l), 168 - 219 * g.random(u?.k + l + 5)));
            const pts = cubic(start, L.add(start, [0, 59, 0]), L.add(end, g.radial(aLocal + 1.57, 42, 67)), end, 5);
            items.push({
              pts,
              a: aLocal,
              k: u?.k + l * 79,
              stick: stem(pts, 2.61, 1.1),
            });
          }
        }
        return items;
      })();
  const blades = L.truthy(fig) ? 7 : f === 'mulberry' ? 12 : 20;
  const leaves = (() => {
    const items = [];
    for (const u of [...shoots, ...twigs] ?? []) {
      for (let j = 1, jEnd = blades; j <= jEnd; j++) {
        const t = (j + 0.36 * g.random(u?.k + j)) / (blades + 1);
        items.push(blade(m.at(u?.pts, t), u?.a + j * TURN + 0.67 * g.random(u?.k + j), u?.k + 27 * j));
      }
    }
    return items;
  })();
  const bunch = f === 'kumquat' ? 4 : L.inn(f, ['grapefruit', 'mulberry', 'plum']) ? 2 : 1;
  const sites = (() => {
    const items = [];
    for (const [j, u] of (shoots ?? []).entries()) {
      for (let l = 0, lEnd = bunch - 1; l <= lEnd; l++) {
        if (j % (f === 'pomelo' ? 3 : 2) !== 0) continue;
        const d = u?.a + l * TURN;
        const start = u?.pts?.[l === 0 ? 7 : 7 - l];
        const reach = L.truthy(fig) ? 31 : (f === 'grapefruit' ? 1.15 : 0.49) * q?.r + 8;
        const fall = L.truthy(fig) ? 24 : 0.39 * q?.h + 11;
        const sex = L.truthy(q?.sex) ? q?.sex : L.truthy(fig) ? 'female' : 'bisexual';
        for (const partValue of [
          site(q, start, d, u?.k + l, reach, fall, sex),
          ...(f === 'pomegranate'
            ? L.range(0, 1).map((mLocal) => site(q, u?.pts?.[mLocal + 2], d + mLocal * TURN, u?.k + mLocal, 21, 12, 'male', 0.7))
            : []),
        ])
          items.push(partValue);
      }
    }
    return items;
  })();
  return {
    stems: [stem(path, 0.011 * h, 3.2), ...shoots.map((x) => x?.stick), ...twigs.map((x) => x?.stick)],
    leaves,
    sites,
  };
}

function crown(q) {
  const h = q?.height * 1000;
  const trunk = (() => {
    const items = [];
    for (let i = 0, iEnd = 7; i <= iEnd; i++) {
      const t = i / 7;
      items.push([h * 0.011 * Math.sin(4 * t), t * h * 0.59, h * 0.015 * Math.sin(6 * t)]);
    }
    return items;
  })();
  const parts = L.range(0, q?.branches - 1).map((i) =>
    limb(
      {
        ...q,
        trunk,
      },
      i
    )
  );
  return {
    stems: [
      stem(trunk, h * 0.028, h * 0.009),
      ...(() => {
        const items = [];
        for (const x of parts ?? []) {
          for (const partValue of x?.stems) items.push(partValue);
        }
        return items;
      })(),
    ],
    leaves: (() => {
      const items = [];
      for (const x of parts ?? []) {
        for (const partValue of x?.leaves) items.push(partValue);
      }
      return items;
    })(),
    sites: (() => {
      const items = [];
      for (const x of parts ?? []) {
        for (const partValue of x?.sites) items.push(partValue);
      }
      return items;
    })(),
  };
}
// Melons spread over the soil while kiwi and passion fruit climb on
// twining shoots. All secondary stems start on a node of the same vine.

function vine(q, i) {
  const melon = L.inn(q?.form, ['honeydew', 'cantaloupe']);
  const k = q?.seed + 227 * i;
  const offset = (i - 0.5 * (q?.branches - 1)) * 326;
  const a = (i * g.TAU) / q?.branches + 0.14 * Math.sin(k);
  const h = q?.height * 1000;
  const path = (() => {
    const items = [];
    for (let j = 0, jEnd = 24; j <= jEnd; j++) {
      const t = j / 24;
      items.push(
        L.truthy(melon)
          ? g.radial(a + 0.146 * Math.sin(7 * t + i), 1480 * t, 10 + 4 * Math.sin(j))
          : L.add(
              L.mul(
                [offset * (0.23 + 0.78 * t) + 137 * Math.sin(8 * t + k), h * t, 83 * Math.cos(14 * t + k)],
                L.min(1.0, 4 * t)
              ),
              [0, h * t * L.max(0.0, 1 - 4 * t), 0]
            )
      );
    }
    return items;
  })();
  const stalk = L.truthy(melon) ? stem(path, 4.8, 2.4) : stem(path, 6, 2.4);
  const leafNodes = (() => {
    const items = [];
    for (let j = 1, jEnd = 24; j <= jEnd; j++) {
      const d = j * TURN + 0.34 * Math.sin(j + k);
      const tip = L.add(path?.[j], g.radial(d, L.truthy(melon) ? 147 : 83, L.truthy(melon) ? 136 + 142 * g.random(j + k) : 38));
      items.push({
        pose: L.truthy(melon)
          ? p.scaled(tip, d, 0.07 + 0.42 * g.random(k + 17 * j), 1.01 + 0.34 * g.random(k + j * 31))
          : blade(tip, d, k + j * 17),
        stick: stem([path?.[j], tip], 3.3, 1.53),
      });
    }
    return items;
  })();
  const laterals = L.truthy(melon)
    ? []
    : (() => {
        const items = [];
        for (let j = 2, jEnd = 23; j <= jEnd; j++) {
          if (j % 2 !== 0) continue;
          const d = TURN * j + 1.43;
          const start = path?.[j];
          const end = L.add(start, g.radial(d, 253 + 132 * g.random(k + j), 165 - 223 * g.random(k + 7 * j)));
          const pts = cubic(start, L.add(start, g.radial(d, 69, 114)), L.add(end, g.radial(d + 1.5, 87, 163)), end, 6);
          items.push({
            stick: stem(pts, 3.2, 1.26),
            nodes: L.range(1, 6).map((l) => blade(pts?.[l], d + 1.32 * Math.sin(l * 2.4), k + j * 11 + l)),
          });
        }
        return items;
      })();
  const curls = (() => {
    const items = [];
    for (let j = 2, jEnd = 23; j <= jEnd; j++) {
      if (j % 3 !== 0) continue;
      const d = TURN * j + 1.9;
      items.push(
        stem(
          (() => {
            const items = [];
            for (let l = 0, lEnd = 26; l <= lEnd; l++) {
              const t = l / 26;
              items.push(
                L.add(
                  L.add(path?.[j], g.radial(d, 108 * t, 43 * t)),
                  g.radial(d + 1.57, 11 * t * Math.sin(31 * t), 12 * t * Math.cos(31 * t))
                )
              );
            }
            return items;
          })(),
          1.42,
          0.46
        )
      );
    }
    return items;
  })();
  const sites = L.truthy(melon)
    ? (() => {
        const node = path?.[15];
        const at = L.add(node, g.radial(a + 1.5, 172, q?.r - node?.[1] + 1));
        const female = {
          root: node,
          at,
          scale: 1.0,
          sex: 'bisexual',
          axis: 1.59,
          a: a + 0.66,
          stalk: stem(cubic(node, L.add(node, [0, 66, 0]), L.sub(at, g.radial(a, 53, 0)), at), 5.7, 6.3),
        };
        return [female, ...L.range(1, 12).map((j) => site(q, path?.[j + 4], j * TURN, k + j, 46, -74, 'male'))];
      })()
    : (() => {
        const items = [];
        for (let j = 1, jEnd = 6; j <= jEnd; j++) {
          const d = 0.81 * Math.sin(k + 5 * j);
          items.push(
            site(
              q,
              path?.[j * 3 + 3],
              d,
              k + j * 31,
              173 + 34 * g.random(j + k),
              99 + 34 * g.random(j + k + 78),
              L.or(q?.sex, 'bisexual')
            )
          );
        }
        return items;
      })();
  return {
    stems: [stalk, ...curls, ...laterals.map((u) => u?.stick), ...leafNodes.map((u) => u?.stick)],
    leaves: [
      ...(() => {
        const items = [];
        for (const u of laterals ?? []) {
          for (const partValue of u?.nodes) items.push(partValue);
        }
        return items;
      })(),
      ...leafNodes.map((u) => u?.pose),
    ],
    sites,
  };
}

function vines(q) {
  const parts = L.range(0, q?.branches - 1).map((i) => vine(q, i));
  return {
    stems: (() => {
      const items = [];
      for (const u of parts ?? []) {
        for (const partValue of u?.stems) items.push(partValue);
      }
      return items;
    })(),
    leaves: (() => {
      const items = [];
      for (const u of parts ?? []) {
        for (const partValue of u?.leaves) items.push(partValue);
      }
      return items;
    })(),
    sites: (() => {
      const items = [];
      for (const u of parts ?? []) {
        for (const partValue of u?.sites) items.push(partValue);
      }
      return items;
    })(),
  };
}

function rosette(q) {
  const top = [0, 478, 0];
  const leaves = (() => {
    const items = [];
    for (let j = 0, jEnd = 46; j <= jEnd; j++) {
      const a = j * TURN;
      const t = j / 47;
      const k = j + q?.seed;
      const span = 578 + 177 * g.random(k) - 327 * t * t;
      items.push(
        b.blade(
          [0, 42 + 112 * t, 0],
          a,
          span,
          64 + 27 * g.random(k + 8),
          0.41 + 1.06 * t,
          -0.53 + 0.37 * t,
          L.mul(q?.green, 0.51),
          L.mul(q?.green, 0.94 + 0.39 * g.random(j)),
          0.52,
          0.34,
          20
        )
      );
    }
    return items;
  })();
  return {
    stems: [g.stalk([p.ZERO, top], [33, 14], 12, L.mul(q?.green, 0.62), [0.4, 0.49, 0.113])],
    leaves: [],
    extra: [p.single('leaf-strap', g.merge(leaves))],
    sites: [
      {
        at: top,
        a: 0.0,
        axis: 0.0,
        sex: 'bisexual',
        scale: 1.0,
      },
    ],
  };
}
// A trained pitaya climbs a post. The three winged ribs continue over
// the rim, then hang under the weight of the terminal fruit.

function wing(path, a, r) {
  const n = L.len(path) - 1;
  const d = g.radial(a, 1.0, 0);
  const x = g.radial(a + 1.57, 1.0, 0);
  const c = [0.22, 0.43, 0.116];
  return g.grid(
    n,
    30,
    true,
    (() => {
      const items = [];
      for (let j = 0, jEnd = n; j <= jEnd; j++) {
        for (let i = 0, iEnd = 29; i <= iEnd; i++) {
          const t = j / n;
          const theta = (-i * g.TAU) / 30;
          const axis = m.unit(L.sub(path?.[L.min(n, j + 1)], path?.[L.max(0, j - 1)]));
          const side = m.unit([axis?.[1] * d?.[0], -L.sum(L.mul(axis, d)), axis?.[1] * d?.[2]]);
          const rib = L.max(0.0, Math.cos(3 * theta + 0.61 * t));
          const width =
            r *
            (0.42 + 0.58 * rib ** 2) *
            (0.78 + 0.24 * Math.sin(t * Math.PI) - 0.085 * Math.cos(j * 2.84)) *
            (1 - 0.997 * t ** 21);
          items.push(
            g.vertex(
              L.add(path?.[j], L.mul(width, L.add(L.mul(Math.sin(theta), x), L.mul(Math.cos(theta), side)))),
              L.add(L.mul(c, 0.81 + 0.26 * rib + 0.15 * t), L.mul([0.11, 0.08, 0.016], rib ** 8))
            )
          );
        }
      }
      return items;
    })()
  );
}

function pitaya(q) {
  const post = stem([p.ZERO, [0, 1480, 0]], 68, 63);
  const stemCount = L.max(3, q?.branches);
  const arms = (() => {
    const items = [];
    for (let i = 0, iEnd = stemCount - 1; i <= iEnd; i++) {
      const a = (i * g.TAU) / stemCount;
      const k = i * 53 + q?.seed;
      const start = g.radial(a, 92, 1360 + 156 * g.random(k));
      const tip = g.radial(a, 471 + 198 * g.random(k + 5), 564 + 572 * g.random(k + 12));
      const pts = cubic(start, L.add(start, g.radial(a, 363, 776)), L.add(tip, g.radial(a, 110, 497)), tip, 32);
      const mount = pts?.[29];
      const at = L.add(mount, g.radial(a, 23, -4));
      const start2 = pts?.[9];
      const d = a + g.TAU / (2 * stemCount);
      const end = L.add(start2, g.radial(d, 342 + 164 * g.random(k + 7), -255 - 557 * g.random(k + 17)));
      const branch = cubic(start2, L.add(start2, g.radial(d, 193, 207)), L.add(end, g.radial(d, 48, 365)), end, 29);
      items.push({
        mesh: wing(pts, a, 56),
        branch: wing(branch, d, 51),
        site: {
          at,
          a,
          axis: q?.bloomStage > 100 ? 2.36 : 1.17,
          sex: 'bisexual',
          scale: 0.95 + 0.13 * g.random(k + 42),
        },
        root: wing(
          L.range(0, 23).map((l) => L.add(L.mul(start, l / 23), g.radial(a, 91 * (1 - l / 23), 0))),
          a,
          41
        ),
      });
    }
    return items;
  })();
  return {
    stems: [post],
    leaves: [],
    extra: [
      p.single(
        'leaf-cactus',
        g.merge(
          (() => {
            const items = [];
            for (const u of arms ?? []) {
              for (const partValue of [u?.mesh, u?.branch, u?.root]) items.push(partValue);
            }
            return items;
          })()
        )
      ),
    ],
    sites: arms.map((u) => u?.site),
  };
}

function kiwifruit_flower(male, t) {
  const cream = [0.99, 0.97, 0.88];
  const petals = (() => {
    const items = [];
    for (let j = 0, jEnd = 5; j <= jEnd; j++) {
      const a = (j * g.TAU) / 6;
      items.push(
        b.blade(
          p.ZERO,
          a,
          25 + 1.9 * Math.cos(j),
          19.8,
          1.51 - t * (1.26 + 0.16 * Math.cos(j * 3)),
          -0.23 * t,
          [0.81, 0.71, 0.48],
          cream,
          0.52,
          0.22,
          12
        )
      );
    }
    return items;
  })();
  const pollen = L.truthy(male) ? [1, 0.59, 0.034] : [0.68, 0.38, 0.092];
  const ring = (() => {
    const items = [];
    for (let j = 0, jEnd = L.truthy(male) ? 84 : 55; j <= jEnd; j++) {
      const a = j * TURN;
      const r = L.truthy(male) ? 0.39 + 11.65 * Math.sqrt(L.div(j, 85)) : 7 + 4.78 * g.random(j);
      const tip = g.radial(a, r * t, 8.9 + 2 * g.random(j + 46) - 0.17 * r);
      for (const partValue of [
        g.tube([g.radial(a, r * 0.4, 0), tip], [0.38, 0.21], 4, cream),
        b.oval(tip, 0.66, 1.02, pollen, 6),
      ])
        items.push(partValue);
    }
    return items;
  })();
  const styles = L.truthy(male)
    ? []
    : [
        b.oval([0, 4, 0], 4.7, 5.7, [0.56, 0.72, 0.23], 12),
        ...(() => {
          const items = [];
          for (let j = 0, jEnd = 22; j <= jEnd; j++) {
            const a = j * TURN;
            items.push(
              g.stalk(
                [g.radial(a, 2, 6), g.radial(a, 3, 11), g.radial(a, 6.5 + 1.15 * Math.sin(j), 12)],
                [0.59, 0.46, 0.29],
                6,
                [0.86, 0.91, 0.59],
                cream
              )
            );
          }
          return items;
        })(),
      ];
  return g.merge([b.oval(p.ZERO, 5.7, 2.07, [0.37, 0.55, 0.12], 10), ...petals, ...ring, ...styles]);
}
// The shorter pistillate catkin carries paired styles. Staminate
// catkins hang farther down and expose yellow anthers at anthesis.

function catkin(male, t) {
  const n = L.truthy(male) ? 31 : 19;
  const length = (L.truthy(male) ? 33 : 15) * (0.52 + 0.48 * t);
  const green = [0.47, 0.63, 0.17];
  const parts = (() => {
    const items = [];
    for (let i = 0, iEnd = n - 1; i <= iEnd; i++) {
      const u = (i + 0.41) / n;
      const a = i * TURN;
      const d = (L.truthy(male) ? 1.36 : 2.28) * (0.6 + 0.4 * Math.sin(Math.PI * u));
      const pt = g.radial(a, d, u * length);
      const c = L.mul(green, 0.77 + 0.39 * g.random(i));
      for (const partValue of [
        b.oval(pt, 1.55, 1.98, c, 6),
        ...(() => {
          const items = [];
          for (const j of [-1, 1] ?? []) {
            const tip = L.add(pt, g.radial(a + 0.31 * j, 1.1 + (L.truthy(male) ? 1.6 : 2.8) * t, j * 0.99 + 0.6));
            for (const partValue of [
              g.tube([pt, tip], [0.29, 0.14], 3, p.CREAM),
              ...(L.truthy(male) ? [b.oval(tip, 0.54, 0.77, [0.98, 0.79, 0.23], 5)] : []),
            ])
              items.push(partValue);
          }
          return items;
        })(),
      ])
        items.push(partValue);
    }
    return items;
  })();
  return g.merge([g.tube([p.ZERO, [0, length, 0]], [1.06, 0.91], 6, green), ...parts]);
}

function flower(q, sex) {
  const f = q?.form;
  const t = L.min(1.0, q?.bloomStage * 0.01);
  if (f === 'pineapple') {
    return pineapple.bloom(t);
  }
  const melon = L.inn(f, ['honeydew', 'cantaloupe']);
  const red = f === 'pomegranate';
  const male = sex === 'male';
  if (f === 'kiwi') {
    return kiwifruit_flower(male, t);
  }
  if (f === 'papaya') {
    return papaya_flower.flower(male, t);
  }
  const base = L.truthy(melon)
    ? [0.99, 0.7, 0.034]
    : L.truthy(red)
      ? [0.98, 0.22, 0.068]
      : f === 'nectarine'
        ? [0.99, 0.59, 0.69]
        : [0.99, 0.97, 0.91];
  const flowerSize = f === 'pitaya' ? 125 : f === 'passion' ? 45 : L.truthy(red) ? 22 : f === 'kumquat' ? 8 : 14;
  const petals = f === 'passion' ? 10 : f === 'pitaya' ? 38 : L.truthy(red) ? 7 : 5;
  const bell = L.truthy(melon) || L.truthy(red) ? 0.38 : 0.0;
  const ring = L.truthy(red) || L.truthy(melon) ? (L.truthy(male) ? 3 : 11) : 1;
  const basePt = [0, ring, 0];
  const heart = L.truthy(male) ? [0.98, 0.62, 0.03] : [0.59, 0.68, 0.19];
  const raw =
    f === 'fig'
      ? b.oval([0, 7, 0], 4 + 4 * t, 7 + 3 * t, [0.29, 0.46, 0.11], 14)
      : f === 'mulberry'
        ? catkin(male, t)
        : t < 0.25
          ? b.oval(
              [0, L.mul(0.29, flowerSize), 0],
              L.mul(flowerSize, L.add(0.14, L.mul(0.32, t))),
              L.mul(flowerSize, 0.31),
              p.mix(q?.green, base, L.add(0.11, L.mul(1.58, t))),
              10
            )
          : g.merge([
              b.oval(
                [0, ring * 0.48, 0],
                L.truthy(male) ? 2.1 : L.truthy(red) ? 8 : 4,
                ring * 0.61,
                L.truthy(red) ? [0.74, 0.16, 0.07] : q?.green,
                10
              ),
              ...(() => {
                const items = [];
                for (let i = 0, iEnd = petals - 1; i <= iEnd; i++) {
                  const u = i / petals;
                  items.push(
                    b.blade(
                      basePt,
                      f === 'pitaya' ? i * TURN : g.TAU * u,
                      flowerSize * (0.9 + 0.1 * Math.cos(i)),
                      flowerSize * (f === 'pitaya' ? 0.24 : f === 'passion' ? 0.44 : 0.79),
                      1.54 - t * (1.43 - bell) + 0.072 * Math.sin(i) + (f === 'pitaya' ? 0.82 * u : 0),
                      -0.15,
                      L.mul(base, 0.77),
                      base,
                      0.63,
                      0.28,
                      8
                    )
                  );
                }
                return items;
              })(),
              ...(f !== 'passion'
                ? []
                : (() => {
                    const items = [];
                    for (let i = 0, iEnd = 47; i <= iEnd; i++) {
                      const a = i * TURN;
                      items.push(
                        g.stalk(
                          [basePt, g.radial(a, 9, 7), g.radial(a, 19, 12), g.radial(a, 31, 6)],
                          [0.97, 1.1, 0.96, 0.21],
                          4,
                          [0.28, 0.059, 0.41],
                          [0.94, 0.88, 0.97]
                        )
                      );
                    }
                    return items;
                  })()),
              ...(() => {
                const items = [];
                for (let i = 0, iEnd = L.truthy(male) || f === 'pitaya' ? 18 : 8; i <= iEnd; i++) {
                  const a = i * TURN;
                  const tip = L.add(basePt, g.radial(a, flowerSize * 0.31, flowerSize * (0.32 + 0.08 * Math.cos(i))));
                  for (const partValue of [g.tube([basePt, tip], [0.58, 0.32], 4, p.CREAM), b.oval(tip, 0.84, 1.21, p.GOLD, 5)])
                    items.push(partValue);
                }
                return items;
              })(),
              ...(L.truthy(male)
                ? []
                : [b.oval(L.add(basePt, [0, 0.19 * flowerSize, 0]), 0.13 * flowerSize, 0.27 * flowerSize, heart, 8)]),
            ]);
  return raw;
}

function organs(q, sites) {
  const ripe = q?.bloomStage > 100;
  const sexes = L.unique(sites.map((u) => u?.sex));
  return (() => {
    const items = [];
    for (const sex of sexes ?? []) {
      if (!(!L.truthy(ripe) || L.truthy(life.fertile(sex)))) continue;
      const poses = (() => {
        const items = [];
        for (const u of sites ?? []) {
          if (u?.sex !== sex) continue;
          items.push(p.scaled(u?.at, u?.a, -u?.axis, u?.scale));
        }
        return items;
      })();
      const shape = L.truthy(ripe) ? fruit.mesh(q, q, q?.color) : flower(q, sex);
      items.push({
        ...p.group(L.truthy(ripe) ? 'fruit-' + q?.form : 'flower-' + sex, shape, poses),
        sex,
        ...(L.truthy(ripe) && q?.form === 'papaya'
          ? {
              tints: papaya.tints(q, sites),
            }
          : {}),
      });
    }
    return items;
  })();
}

export function model(recipe, sp) {
  const q = {
    ...sp?.specimen,
    ...recipe,
    id: sp?.specimen?.form,
    orchard: true,
    woody: true,
    green: L.slice(parseHex(recipe?.leaf), 0, 3),
    color: L.slice(parseHex(recipe?.tips), 0, 3),
  };
  const shape =
    q?.form === 'pitaya'
      ? pitaya(q)
      : q?.form === 'papaya'
        ? papaya.tree(q)
        : q?.form === 'pineapple'
          ? rosette(q)
          : L.inn(q?.form, ['kiwi', 'passion', 'cantaloupe', 'honeydew'])
            ? vines(q)
            : crown(q);
  const stems = g.merge([
    ...shape?.stems,
    ...(() => {
      const items = [];
      for (const u of shape?.sites ?? []) {
        if (!(u?.stalk != null && (q?.bloomStage <= 100 || u?.sex !== 'male'))) continue;
        items.push(u?.stalk);
      }
      return items;
    })(),
  ]);
  const leaves = (() => {
    const items = [];
    for (let j = 0, jEnd = 2; j <= jEnd; j++) {
      const poses = (() => {
        const items = [];
        for (const [i, x] of (shape?.leaves ?? []).entries()) {
          if (i % 3 !== j) continue;
          items.push(x);
        }
        return items;
      })();
      if (!(L.len(poses) > 0)) continue;
      items.push(p.group('leaf' + String(j), leaf(q, q?.seed + j), poses));
    }
    return items;
  })();
  return {
    settings: q,
    groups: [p.single('stem', stems), ...leaves, ...(L.truthy(shape?.extra) ? shape?.extra : []), ...organs(q, shape?.sites)],
  };
}

export function geometry(recipe, sp) {
  return bridge.geometry(
    model(recipe, sp),
    {
      ...recipe,
      variant: L.truthy(recipe?.habit) ? recipe?.habit : recipe?.variant,
    },
    {}
  );
}
