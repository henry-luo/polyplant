// Port of plant/urban.ls.
// Woody plants, hedges and vines own their growth and branch sites here.
// Work in millimetres until the grid bridge converts to the Plant2 mesh.
import * as L from '../lambda/core.js';
import * as g from '../flora/geometry.js';
import * as p from '../flora/petals.js';
import * as organic from '../flora/variation.js';
import * as ages from '../flora/leaf_stages.js';
import * as bridge from '../flora/plant_bridge.js';
import * as mesh from '../botany/mesh.js';
import * as leaf from '../botany/urban_leaves.js';
import * as flowers from '../botany/urban_bloom.js';

const BARK = [0.345, 0.231, 0.148];

function stem(points, w, tip) {
  const n = L.len(points) - 1;
  return g.stalk(
    points,
    L.range(0, n).map((i) => w * (1 - (0.78 * i) / n)),
    w > 17 ? 9 : 5,
    BARK,
    tip
  );
}
// All scaffold limbs start on an actual trunk ring.

function backbone(h, j) {
  return [h * 0.022 * Math.sin(j * 0.64), (h * j) / 18, h * 0.013 * (Math.cos(j * 0.72) - 1)];
}

function trunk(sp) {
  const h = sp?.height;
  const width = h * (sp?.habit === 'umbrella' ? 0.039 : 0.028);
  return g.stalk(
    L.range(0, 9).map((i) => backbone(h, i)),
    L.range(0, 9).map((i) => width * (1 - 0.067 * i + 0.48 * Math.exp(-i * 1.4))),
    15,
    [0.21, 0.13, 0.08],
    sp?.id === 'crape-myrtle' ? [0.67, 0.48, 0.32] : BARK
  );
}

function limb(sp, s, i) {
  const n = s?.branches;
  const nominal = sp?.height;
  const k = s?.seed + 201 * i;
  const a = 2.39996 * i + 0.34 * g.random(k);
  const d = Math.sqrt((i + 0.25) / n);
  const r = sp?.spread * d * (sp?.habit === 'umbrella' ? 0.81 : 1.0);
  const h = nominal * (0.94 + 0.11 * g.random(k + 4));
  const vine = L.inn(sp?.habit, ['vine', 'wall']);
  const tree = L.inn(sp?.habit, ['tree', 'umbrella']);
  const hedge = sp?.habit === 'hedge';
  const collar = L.truthy(tree) ? backbone(nominal, 9 - Math.trunc(4.6 * d * d)) : p.ZERO;
  const u = (2 * (i + 0.5)) / n - 1;
  const pts = (() => {
    const items = [];
    for (let j = 0, jEnd = 12; j <= jEnd; j++) {
      const t = j / 12;
      const b = Math.sin(Math.PI * t);
      const twist = Math.sin(a + 14 * t);
      const arch = sp?.habit === 'arch' ? 0.35 : 0.08;
      const x = L.truthy(hedge) ? sp?.spread * u : 0;
      const y = h * t * (1 - (L.truthy(tree) ? 0.18 : sp?.habit === 'cane' ? 0.12 : 0.32) * d * d);
      const fork = t * (1.12 - 0.12 * t);
      items.push(
        L.truthy(vine)
          ? [
              sp?.spread * (u * (0.19 + 0.89 * t) + 0.108 * twist + 0.13 * b * Math.cos(a)),
              h * t,
              sp?.spread * (0.099 * Math.cos(14 * t + a) + 0.044 * Math.sin(a)),
            ]
          : L.truthy(hedge)
            ? [x + sp?.spread * 0.06 * b * twist, h * t, sp?.spread * (0.32 * Math.sin(a) * t + 0.14 * Math.cos(a))]
            : L.truthy(tree)
              ? L.add(
                  collar,
                  g.radial(
                    a + 0.17 * b * Math.sin(k) + 0.072 * twist,
                    r * fork * (1.42 - 0.42 * fork),
                    fork * (h * (sp?.habit === 'umbrella' ? 1 - 0.09 * d : 1 - 0.23 * d * d) - collar?.[1]) +
                      b * 0.048 * h * Math.sin(k)
                  )
                )
              : g.radial(a + 0.08 * twist, r * (t + 0.15 * b), y + arch * h * b)
      );
    }
    return items;
  })();
  return {
    k,
    a,
    points: pts,
    stem: stem(pts, L.truthy(tree) ? 0.014 * h : L.truthy(vine) ? 0.003 * h : 0.009 * h, BARK),
  };
}

function twig(sp, s, ax, j, n) {
  const k = ax?.k + j * 19;
  const tree = L.inn(sp?.habit, ['tree', 'umbrella']);
  const hedge = sp?.habit === 'hedge';
  const a = ax?.a + j * 2.4 + 0.4 * g.random(k);
  const u = (j + 1) / n;
  const index = Math.trunc(Math.floor((L.len(ax?.points) - 1) * (L.truthy(tree) ? 0.31 + 0.69 * u : 0.06 + 0.94 * u)));
  const root = ax?.points?.[index];
  const radius =
    sp?.spread *
    (sp?.habit === 'cane' ? 0.13 : L.truthy(hedge) ? 0.28 : L.truthy(tree) ? 0.34 : 0.37) *
    (0.68 + 0.47 * g.random(k + 1));
  const lift =
    sp?.height * (L.truthy(hedge) ? 0.12 + 0.24 * (1 - u) : L.truthy(tree) ? 0.076 + 0.083 * g.random(k + 5) : 0.16) +
    0.27 * radius * g.random(k + 5);
  const dir = g.radial(a, radius, lift);
  const pts = (() => {
    const items = [];
    for (let m = 0, mEnd = sp?.leaves; m <= mEnd; m++) {
      const t = m / sp?.leaves;
      items.push(
        L.add(
          L.add(root, L.mul(t, dir)),
          g.radial(a + 1.47, Math.sin(3 * t) * 0.09 * radius, 0.27 * lift * Math.sin(Math.PI * t))
        )
      );
    }
    return items;
  })();
  return {
    points: pts,
    a,
    k,
    stem: stem(pts, L.max(1.25, radius * 0.017), sp?.green),
  };
}

function canopy(sp, s, ax) {
  const branch_count = sp?.habit === 'umbrella' ? 7 : 9;
  return (() => {
    const items = [];
    for (let j = 0, jEnd = branch_count - 1; j <= jEnd; j++) {
      const primary = twig(sp, s, ax, j, branch_count);
      for (const partValue of [
        primary,
        ...L.range(0, 2).map((k) =>
          twig(
            {
              ...sp,
              height: sp?.height * 0.38,
              spread: sp?.spread * 0.39,
            },
            s,
            primary,
            k,
            3
          )
        ),
      ])
        items.push(partValue);
    }
    return items;
  })();
}

function foliage(sp, s, ax) {
  const n = L.len(ax?.points) - 1;
  const vine = L.inn(sp?.habit, ['vine', 'wall']);
  const paired = !L.inn(sp?.id, ['boston-ivy', 'passionflower', 'rain-tree', 'trumpet-vine', 'heavenly-bamboo']);
  const leaflets = L.truthy(paired) ? [0, 1] : [0];
  return (() => {
    const items = [];
    for (let j = 1, jEnd = n; j <= jEnd; j++) {
      for (const side of leaflets ?? []) {
        const k = ax?.k + j * 421 + side;
        const t = j / n;
        const a = ax?.a + 2.402 * j + side * Math.PI + 0.36 * g.random(k);
        const size = L.truthy(vine)
          ? 1.24
          : sp?.habit === 'cane'
            ? 1.43
            : sp?.habit === 'umbrella'
              ? 1.58
              : sp?.habit === 'tree'
                ? 1.94
                : sp?.habit === 'hedge'
                  ? 1.32
                  : L.inn(sp?.id, ['persian-shield', 'japanese-spurge']) || L.inn(sp?.habit, ['vine', 'wall', 'cane', 'umbrella'])
                    ? 1.0
                    : 1.32;
        items.push(leaf.node(sp, s, ax?.points?.[j], a, 0.13 + 0.51 * g.random(k + 7), t, k, size));
      }
    }
    return items;
  })();
}

function flowers_on(sp, s, ax) {
  const vine = L.inn(sp?.habit, ['vine', 'wall']);
  const loose = L.truthy(vine)
    ? vine
    : L.inn(sp?.id, ['mexican-false-heather', 'sweet-osmanthus', 'chinese-fringe-flower', 'weigela']);
  const droop = sp?.id === 'golden-dewdrop';
  const n = L.len(ax?.points) - 1;
  const d = sp?.diameter;
  const tassel = L.inn(sp?.id, ['persian-shield', 'japanese-spurge']);
  const count = sp?.id === 'japanese-spurge' ? 18 : sp?.count;
  return (() => {
    const items = [];
    for (let j = 0, jEnd = count - 1; j <= jEnd; j++) {
      const k = ax?.k + 23 * j;
      const t = (j + 0.5) / count;
      const a = L.truthy(vine) ? 1.43 * Math.sin(k) : ax?.a + 2.4 * j;
      const m = L.truthy(loose) ? Math.trunc(Math.floor(n * (0.29 + 0.71 * t))) : n;
      const base = ax?.points?.[m];
      const radius = L.truthy(vine)
        ? 0.59 * sp?.blade + 0.3 * d
        : L.truthy(tassel)
          ? d * 0.54
          : L.truthy(loose)
            ? 0.63 * sp?.blade + 0.31 * d
            : d * Math.sqrt(t) * (sp?.count > 9 ? 2.16 : 1.37);
      const lift = L.truthy(tassel)
        ? sp?.blade * (0.38 + 0.49 * t)
        : L.truthy(droop)
          ? -d * t * 6
          : L.truthy(loose)
            ? 0.52 * sp?.blade
            : sp?.blade * 0.51 +
              d * (L.inn(sp?.id, ['crape-myrtle', 'heavenly-bamboo', 'golden-privet']) ? 5 - 3 * t : 1.54 - 0.94 * t);
      const tip = L.add(base, g.radial(a, radius, lift));
      items.push({
        ...flowers.site(s, base, tip, a, L.truthy(vine) || L.truthy(droop) ? 1.43 : 0.44 + 0.87 * t, t, k),
        sex: sp?.id !== 'japanese-spurge' ? 'bisexual' : j < 2 ? 'female' : 'male',
      });
    }
    return items;
  })();
}

export function model(recipe, entry) {
  const sp = entry?.specimen;
  const s = {
    ...organic.defaults(sp),
    ...ages.DEFAULTS,
    woody: true,
    id: sp?.id,
    seed: recipe?.seed,
    branches: recipe?.branches,
    bloomStage: recipe?.bloomStage,
    size: sp?.diameter < 20 ? 139 : sp?.habit === 'vine' ? 100 : 115,
    opening: 96,
    color: 100,
    leafSize: 100,
    leafVariation: 100 * recipe?.variation,
  };
  const axes = L.range(0, s?.branches - 1).map((i) => limb(sp, s, i));
  const tree = L.inn(sp?.habit, ['tree', 'umbrella']);
  const vine = L.inn(sp?.habit, ['vine', 'wall']);
  const count = sp?.habit === 'hedge' ? 9 : sp?.habit === 'cane' ? 7 : 6;
  const leaders = L.truthy(vine)
    ? axes
    : L.truthy(tree)
      ? (() => {
          const items = [];
          for (const ax of axes ?? []) {
            for (const partValue of canopy(sp, s, ax)) items.push(partValue);
          }
          return items;
        })()
      : (() => {
          const items = [];
          for (const ax of axes ?? []) {
            for (let i = 0, iEnd = count - 1; i <= iEnd; i++) {
              items.push(twig(sp, s, ax, i, count));
            }
          }
          return items;
        })();
  const dense = !L.truthy(tree) && !L.truthy(vine) && !L.inn(sp?.id, ['persian-shield', 'japanese-spurge', 'heavenly-bamboo']);
  const twigs = L.truthy(vine)
    ? (() => {
        const items = [];
        for (const ax of axes ?? []) {
          for (const partValue of [
            ax,
            ...L.range(0, 6).map((i) =>
              twig(
                {
                  ...sp,
                  height: sp?.height * (0.49 + 0.39 * g.random(ax?.k + i)),
                  spread: sp?.spread * 0.71,
                  leaves: 7,
                },
                s,
                ax,
                i,
                7
              )
            ),
          ])
            items.push(partValue);
        }
        return items;
      })()
    : !L.truthy(dense)
      ? leaders
      : (() => {
          const items = [];
          for (const [i, q] of (leaders ?? []).entries()) {
            for (const partValue of [
              q,
              twig(
                {
                  ...sp,
                  height: sp?.height * 0.38,
                  spread: sp?.spread * 0.53,
                },
                s,
                {
                  ...q,
                  a: q?.a + 1.5,
                  k: q?.k + 318,
                },
                1,
                3
              ),
            ])
              items.push(partValue);
          }
          return items;
        })();
  const leaves = (() => {
    const items = [];
    for (const ax of twigs ?? []) {
      for (const partValue of foliage(sp, s, ax)) items.push(partValue);
    }
    return items;
  })();
  const sites = (() => {
    const items = [];
    for (const [i, ax] of (twigs ?? []).entries()) {
      if (
        !L.truthy(
          L.truthy(vine)
            ? i % 8 === 0 || ((i % 8) + (ax?.k % 3)) % 3 === 1
            : (i + 1) % (L.truthy(tree) ? 4 : sp?.habit === 'hedge' ? 5 : !L.truthy(dense) ? 1 : 2) === 0
        )
      )
        continue;
      for (const partValue of flowers_on(sp, s, ax)) items.push(partValue);
    }
    return items;
  })();
  const heads = flowers.build(sp, s, sites);
  const root = L.truthy(tree) ? [trunk(sp)] : [];
  const tendrils = !L.inn(sp?.id, ['passionflower', 'boston-ivy'])
    ? []
    : (() => {
        const items = [];
        for (const ax of axes ?? []) {
          for (const j of [3, 5, 7, 9, 11] ?? []) {
            const rootLocal = ax?.points?.[j];
            const side = j % 4 === 1 ? -1 : 1;
            items.push(
              stem(
                (() => {
                  const items = [];
                  for (let m = 0, mEnd = 20; m <= mEnd; m++) {
                    const u = m * 0.05;
                    items.push(
                      L.add(rootLocal, [
                        side * (92 * u + 9 * Math.sin(17 * u)),
                        45 * u + 13 * Math.sin(u * 19),
                        14 * (Math.cos(u * 19) - 1),
                      ])
                    );
                  }
                  return items;
                })(),
                1.6,
                sp?.green
              )
            );
          }
        }
        return items;
      })();
  const stems = g.merge([
    ...root,
    ...(() => {
      const items = [];
      for (const ax of axes ?? []) {
        if (!!L.truthy(vine)) continue;
        items.push(ax?.stem);
      }
      return items;
    })(),
    ...twigs.map((q) => q?.stem),
    ...tendrils,
    ...heads?.stalks,
  ]);
  return {
    settings: s,
    heads: heads?.heads,
    groups: [p.single('stem', stems), ...leaf.groups(sp, s, leaves), ...heads?.flowers],
  };
}

export function geometry(recipe, entry) {
  const palette = {
    leaf: recipe?.leaf !== entry?.diff?.leaf ? mesh.linear(recipe?.leaf) : null,
    tips: recipe?.tips !== entry?.diff?.tips ? mesh.linear(recipe?.tips) : null,
  };
  return bridge.geometry(
    model(recipe, entry),
    {
      ...recipe,
      variant: L.truthy(recipe?.habit) ? recipe?.habit : recipe?.variant,
    },
    palette
  );
}
