// Port of plant/leaders.ls.
// TreeGen grow.js. Extra roots and co-dominant stems precede the crown.
// Each limb draws a phase and three coordinates per segment.
import * as L from '../lambda/core.js';
import * as axis from './axes.js';
import * as palms from './palms.js';
import * as fans from './fans.js';
import * as conditions from './conditions.js';
import * as m from '../botany/mesh.js';
import * as rng from '../botany/random.js';

function land(p, b) {
  if (p.site != null) throw new Error('Plant site seated trees are not ported');
  return b;
}

function pencil(p, k, angle, reach, i) {
  const base = m.radial(angle + 0.105 * rng.signed(p?.seed, k), p?.radius * 1.4 + (reach * (i + rng.draw(p?.seed, k + 1))) / 10);
  const h = p?.height * (0.025 + 0.054 * rng.draw(p?.seed, k + 2));
  const step = L.mul([0.09 * rng.signed(p?.seed, k + 3), 1.0, 0.09 * rng.signed(p?.seed, k + 4)], h);
  const radius = p?.height * (0.0021 + 0.0011 * rng.draw(p?.seed, k + 5));
  const root = axis.limb(p, k + 6, base, step, radius, 4, 5, 2, 0.0, 0.22);
  return land(
    p,
    {
      ...root,
      pinned: true,
    },
    'up',
    true
  );
}

function aerial(p, k, angle, trunk) {
  const t = 0.17 + 0.35 * rng.draw(p?.seed, k);
  const top = axis.at(trunk?.axis, t);
  const a = angle + 0.33 * rng.signed(p?.seed, k + 1);
  const span = p?.height * p?.spread * (0.27 + 0.32 * rng.draw(p?.seed, k + 2));
  const radius = p?.radius * (0.31 + 0.15 * rng.draw(p?.seed, k + 3));
  const primary = land(
    p,
    axis.limb(p, k + 4, top, m.radial(a, span, -top?.[1] - 0.04), radius, 14, 8, 1, 0.21, 0.42),
    'down',
    true
  );
  return [
    {
      ...primary,
      fraction: t,
    },
    ...(() => {
      const items = [];
      for (const [i, side] of ([-1, 1] ?? []).entries()) {
        const j = k + 47 + 31 * i;
        const u = 0.4 + 0.31 * rng.draw(p?.seed, j);
        const start = axis.at(primary?.axis, u);
        const phi = a + side * (0.56 + 0.52 * rng.draw(p?.seed, j + 1));
        const d = m.radial(phi, span * (0.4 + 0.29 * rng.draw(p?.seed, j + 2)), -start?.[1] - 0.04);
        const branch = axis.limb(p, j + 3, start, d, p?.radius * 0.16, 9, 6, 2, 0.12, 0.4);
        items.push(
          land(
            p,
            {
              ...branch,
              fraction: u,
              back: i + 1,
            },
            'down',
            true
          )
        );
      }
      return items;
    })(),
  ];
}

function leader(p, trunk, k, a) {
  const h = p?.height;
  const river = p?.species === 'River Birch';
  const shortValue = L.truthy(river) ? river : p?.species === 'Himalayan Birch';
  const t = L.truthy(p?.crooked)
    ? 0.095 + 0.22 * rng.draw(p?.seed, L.add(k, 4))
    : L.truthy(river)
      ? 0.04
      : L.truthy(shortValue)
        ? 0.021
        : 0.017;
  const angle = a + (L.truthy(river) ? 0.56 : L.truthy(shortValue) ? 0.29 : 0.34) * rng.signed(p?.seed, k);
  const span = p?.spread * h * (L.truthy(river) ? 0.68 : L.truthy(shortValue) ? 0.51 : 0.42 + 0.08 * rng.signed(p?.seed, k + 1));
  const rise = L.truthy(shortValue)
    ? 0.62 + 0.19 * rng.signed(p?.seed, k + 1)
    : L.truthy(p?.mountain) || L.truthy(p?.andean)
      ? 0.55 + 0.12 * rng.signed(p?.seed, k + 2)
      : L.truthy(p?.acai)
        ? 0.54 + 0.1 * rng.signed(p?.seed, k + 2)
        : 0.81 + 0.09 * rng.signed(p?.seed, k + 2);
  const step = L.add(m.radial(angle, span, h * rise), [p?.lean * h, 0.0, 0.0]);
  const limb = L.truthy(p?.crooked)
    ? axis.limb(
        p,
        L.add(k, 5),
        axis.at(trunk?.axis, t),
        L.mul(step, 0.78 + 0.4 * rng.draw(p?.seed, L.add(k, 3))),
        L.mul(p?.radius, 0.8),
        22,
        15,
        1,
        -0.048
      )
    : axis.limb(
        p,
        k + (L.truthy(shortValue) ? 2 : 3),
        axis.at(trunk?.axis, t),
        step,
        p?.radius * (L.truthy(river) ? 0.69 : 0.79),
        L.truthy(shortValue) ? 21 : 24,
        L.truthy(shortValue) ? 14 : 16,
        1,
        L.truthy(shortValue) ? 0.082 : -0.038,
        L.truthy(p?.acai) ? 0.78 : 0.0
      );
  return {
    ...limb,
    fraction: t,
  };
}

export function grow(p) {
  const normal = axis.base(p);
  const trunk = normal?.[0];
  const fallen = p?.habit === 'uprooted';
  const base = L.truthy(fallen) ? [trunk, ...conditions.plate(p, trunk), ...L.slice(normal, 1, L.len(normal))] : normal;
  const start = 109 + 28 * (L.truthy(p?.isPalm) ? 5 : 9) + (L.truthy(fallen) ? 17 * 135 : 0);
  if (L.inn(p?.species, ['Walking Palm', 'Iriartea deltoidea'])) {
    const stilts = (() => {
      const items = [];
      for (let i = 0, iEnd = 14; i <= iEnd; i++) {
        const t = 0.076 + (i % 5) * 0.044;
        const top = axis.at(trunk?.axis, t);
        const foot = m.radial(i * 2.4, p?.height * (0.052 + 0.036 * (i % 3)), -0.008 * p?.height);
        const b = axis.limb(p, start + 25 * i, top, L.sub(foot, top), p?.radius * (0.41 + 0.05 * (i % 4)), 8, 6, 1, 0.036, 0.62);
        items.push(
          land(
            p,
            {
              ...b,
              pinned: true,
              fraction: t,
            },
            'down',
            true
          )
        );
      }
      return items;
    })();
    return {
      axes: [...base, ...stilts],
      stems: [0],
      cursor: start + 375,
    };
  } else if (p?.species === 'Doum Palm' && p?.branchSketch?.trunk == null) {
    return fans.doum(p, base, start);
  } else if (p?.feather?.canes != null && p?.branchSketch?.trunk == null) {
    return palms.canes(p, base, start);
  } else if (L.truthy(p?.bald)) {
    const knees = (() => {
      const items = [];
      for (let i = 0, iEnd = 13; i <= iEnd; i++) {
        const k = start + i * 27;
        const a = (2 * Math.PI * i) / 14 + 0.21 * rng.signed(p?.seed, k);
        const root = m.radial(a, p?.radius * (2.2 + 2.8 * rng.draw(p?.seed, k + 1)), 0.0);
        const h = p?.radius * (0.57 + 1.47 * rng.draw(p?.seed, k + 2));
        const d = [0.08 * rng.signed(p?.seed, k + 3), h, 0.08 * rng.signed(p?.seed, k + 4)];
        items.push(land(p, axis.limb(p, k + 5, root, d, p?.radius * 0.24, 7, 8, 1, 0.0), 'up', false));
      }
      return items;
    })();
    return {
      axes: [...base, ...knees],
      stems: [0],
      cursor: start + 14 * 27,
    };
  } else if (L.inn(p?.species, ['Grey Mangrove', 'Black Mangrove']) && !L.truthy(fallen)) {
    const roots = (() => {
      const items = [];
      for (let ray = 0, rayEnd = 16; ray <= rayEnd; ray++) {
        const k = start + ray * 192;
        const a = ray * 2.39996 + 0.17 * rng.signed(p?.seed, k);
        const reach = p?.height * p?.spread * (0.65 + 0.46 * rng.draw(p?.seed, k + 1));
        for (const partValue of L.range(0, 9).map((i) => pencil(p, k + 2 + i * 19, a, reach, i))) items.push(partValue);
      }
      return items;
    })();
    const cursor = start + 17 * 192;
    const angle = rng.signed(p?.seed, cursor) * Math.PI;
    const leaders = (() => {
      const items = [];
      for (let i = 0, iEnd = 1; i <= iEnd; i++) {
        const k = cursor + 1 + i * 47;
        const step = m.radial(
          angle + 2.87 * i,
          p?.height * p?.spread * 0.45,
          p?.height * (0.52 + 0.065 * rng.signed(p?.seed, k))
        );
        const b = axis.limb(p, k + 1, axis.at(trunk?.axis, 0.115), step, p?.radius * 0.71, 15, 12, 1, -0.12);
        items.push({
          ...b,
          fraction: 0.115,
        });
      }
      return items;
    })();
    return {
      axes: [...base, ...roots, ...leaders],
      stems: [0, 180, 181],
      cursor: cursor + 95,
    };
  } else if (L.truthy(p?.mangrove)) {
    return {
      axes: [
        ...base,
        ...(() => {
          const items = [];
          for (let i = 0, iEnd = 10; i <= iEnd; i++) {
            for (const partValue of aerial(p, start + i * 109, i * 2.39996, trunk)) items.push(partValue);
          }
          return items;
        })(),
      ],
      stems: [0],
      cursor: start + 11 * 109,
    };
  } else if (
    p?.branchSketch?.trunk == null &&
    (L.truthy(p?.acai) || L.truthy(p?.birch) || L.truthy(p?.mountain) || L.truthy(p?.andean) || p?.species === 'Black Alder')
  ) {
    const draws = L.truthy(p?.crooked) ? 72 : L.inn(p?.species, ['River Birch', 'Himalayan Birch']) ? 66 : 76;
    return {
      axes: [
        ...base,
        ...(() => {
          const items = [];
          for (const [i, a] of ([0.27, 3.26] ?? []).entries()) {
            items.push(leader(p, trunk, start + i * draws, a));
          }
          return items;
        })(),
      ],
      stems: [0, L.len(base), L.len(base) + 1],
      cursor: start + 2 * draws,
    };
  } else {
    return {
      axes: base,
      stems: [0],
      cursor: start,
    };
  }
}
// These roots grow on side limbs and precede their forks in the rig.
// A Banyan cluster consumes 34 draws for its prop and 35 per hanging root.

export function root_draws(p, u) {
  return p?.species === 'Loop-root Mangrove' && u < 0.38 ? 37 : p?.species === 'Indian Banyan' && u < 0.67 ? 139 : 0;
}

export function hanging(p, main, k, a) {
  if (p?.species === 'Loop-root Mangrove') {
    const top = axis.at(main?.axis, 0.63);
    const d = m.radial(a, p?.height * 0.16, -top?.[1] - 0.04);
    const b = axis.limb(p, k, top, d, p?.radius * 0.225, 12, 7, 2, 0.11, 0.52);
    return [
      land(
        p,
        {
          ...b,
          fraction: 0.63,
          back: 1,
        },
        'down',
        false
      ),
    ];
  } else {
    return (() => {
      const items = [];
      for (let i = 0, iEnd = 3; i <= iEnd; i++) {
        const prop = i === 0;
        const z = L.truthy(prop) ? k : k + 34 + (i - 1) * 35;
        const t = L.truthy(prop) ? 0.44 + 0.43 * rng.draw(p?.seed, z) : 0.42 + 0.57 * rng.draw(p?.seed, z);
        const top = axis.at(main?.axis, t);
        const drop = L.truthy(prop) ? top?.[1] : top?.[1] * (0.23 + 0.68 * rng.draw(p?.seed, z + 1));
        const j = z + (L.truthy(prop) ? 1 : 2);
        const foot = L.add(top, [
          p?.height * rng.signed(p?.seed, j) * 0.012,
          -drop,
          p?.height * rng.signed(p?.seed, j + 1) * 0.012,
        ]);
        const b = L.truthy(prop)
          ? axis.limb(p, j + 2, foot, L.sub(top, foot), p?.radius * 0.2, 10, 8, 1, 0.0, 0.65)
          : axis.limb(p, j + 2, top, L.sub(foot, top), p?.radius * 0.035, 10, 6, 1, 0.0);
        items.push(
          L.truthy(prop)
            ? land(
                p,
                {
                  ...b,
                  fraction: 0.0,
                },
                'base',
                false
              )
            : {
                ...b,
                fraction: t,
                back: i + 1,
              }
        );
      }
      return items;
    })();
  }
}
// Cauliflory. Woody stalks persist when fruit density changes.

export function stalks(p, trunk, k) {
  return (() => {
    const items = [];
    for (let i = 0, iEnd = 29; i <= iEnd; i++) {
      const a = i * 2.4;
      const t = 0.15 + (0.49 * (i + 0.5)) / 30;
      const foot = axis.at(trunk?.axis, t);
      const d = m.radial(a, p?.radius * (1.52 + 0.14 * (i % 3)), -p?.radius * (0.71 + 0.76 * (i % 4)));
      const b = axis.limb(p, k + 19 * i, foot, d, p?.radius * 0.062, 6, 4, 1, 0.22, 0.76);
      items.push({
        ...b,
        fraction: t,
        spray:
          (i * 17) % 30 >= p?.density * 24
            ? null
            : {
                skip: true,
                stalk: a,
                cluster: foot,
              },
      });
    }
    return items;
  })();
}
