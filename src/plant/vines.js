// Port of plant/vines.ls.
// Garden Strawberry and cucurbit runners from TreeGen crop-geometry.js.
// Host stems, tendrils and leaves share their sites with Flora organs.
import * as L from '../lambda/core.js';
import * as m from '../botany/mesh.js';
import * as s from '../botany/patch.js';
import * as rng from '../botany/random.js';
import * as flora from '../flora/crop_organs.js';
import * as leaf from './crop_leaves.js';

export const FORMS = ['strawberry', 'watermelon', 'pumpkin', 'courgette', 'cucumber'];

function berry(p, i, k, j, a, d, stalk) {
  const side = s.radial(a + 0.54 * (j - 1));
  const blossom = !L.truthy(p?.staged) && j === 2 && i % 2 === 0;
  const r = (j === 0 ? 0.081 : j === 1 ? 0.064 : 0.046) * s.vary(p, k, 0.18);
  const end = s.at(stalk, side, 0.483 - 0.094 * j, 0.156);
  if (L.truthy(blossom)) {
    return [
      ...s.stem(p, s.curve(stalk, end, 0.046), 0.006, 0.003, p?.green),
      ...flora.bud(p, end, m.unit(L.add(m.UP, L.mul(d, 0.91))), 0.098, m.linear('#fffefa')),
    ];
  } else {
    const tip = [end?.[0], 2.28 * r + 0.025 + 0.048 * rng.draw(p?.seed, k + 1), end?.[2]];
    const axis = m.unit(L.add(m.UP, L.mul(side, -0.3)));
    const color = L.truthy(p?.staged)
      ? p?.produce
      : s.mix(p?.produce, m.linear('#f0dc88'), L.truthy(p?.ripe) ? 0.0 : j === 2 ? 0.83 : j === 1 ? 0.084 : 0.0);
    const rays = m.around(axis);
    return [
      ...s.stem(p, s.curve(stalk, tip, 0.066), 0.006, 0.004, p?.green),
      ...(L.truthy(p?.flowering)
        ? flora.blossom(p, tip, m.unit(L.add(m.UP, L.mul(d, 0.91))), 0.098, m.linear('#fffefa'))
        : [
            ...flora.fruit(
              p,
              L.sub(tip, L.mul(axis, r * 1.056 * p?.gain)),
              axis,
              r * p?.gain,
              1.21 * r * p?.gain,
              color,
              'berry'
            ),
            ...L.range(0, 7).map((b) =>
              s.blade(p, tip, axis, m.direction(rays, b * s.TURN), r * 0.85 * p?.gain, 0.019 * p?.gain, 0.008, 0.015, p?.green, {
                rows: 4,
                cols: 2,
              })
            ),
          ]),
    ];
  }
}

function strawberry(p, i, a, d) {
  const extra = L.truthy(p?.young) ? 0 : L.idiv(i + 5, 6) * 6 + L.idiv(i + 2, 6) * 7;
  const k = 1 + 11 * i + extra;
  const t = (i + 0.4) / p?.count;
  const root = s.at(m.ZERO, d, 0.068, 0.012);
  const petiole = s.at(root, d, (0.11 + 0.476 * t) * s.vary(p, k), (0.652 - 0.453 * t) * s.vary(p, k + 1, 0.16));
  const leaves = (() => {
    const items = [];
    for (let b = -1, bEnd = 1; b <= bEnd; b++) {
      const side = s.radial(a + 1.26 * b);
      const pt = s.at(petiole, side, 0.035, 0.018);
      const q = k + 2 + 3 * (b + 1);
      for (const partValue of [
        s.tube(p, petiole, pt, 0.006, 0.004, p?.green),
        leaf.broad(p, q + 1, pt, side, (b === 0 ? 0.365 : 0.304) * s.vary(p, q), 0.16, 0.122 - 0.211 * t, 0.08, 'berry'),
      ])
        items.push(partValue);
    }
    return items;
  })();
  const fruitLocal =
    L.truthy(p?.young) || i % 3 !== 0
      ? []
      : (() => {
          const stalk = s.at(root, d, 0.35, 0.28 * s.vary(p, k + 11));
          return [
            ...s.stem(p, s.curve(root, stalk, 0.11), 0.01, 0.006, L.mul(p?.green, 1.22)),
            ...(() => {
              const items = [];
              for (let j = 0, jEnd = 2; j <= jEnd; j++) {
                for (const partValue of berry(p, i, k + 12 + j * 2, j, a, d, stalk)) items.push(partValue);
              }
              return items;
            })(),
          ];
        })();
  return [
    ...(i === 0 ? [s.tube(p, m.ZERO, L.mul(m.UP, 0.052), 0.078, 0.047, L.mul(p?.green, 0.73), 10)] : []),
    ...s.stem(p, s.curve(root, petiole, 0.07), 0.012, 0.006, p?.green),
    ...leaves,
    ...fruitLocal,
  ];
}

function tendril(p, root, d, dir, j) {
  const points = [
    root,
    ...L.range(1, 18).map((i) =>
      s.at(L.add(root, L.mul(dir, 0.011 * i)), d, 0.038 * Math.sin(i * 0.74), 0.045 * (1 - Math.cos(i * 0.74)))
    ),
  ];
  return [
    ...L.range(1, 18).map((i) => s.tube(p, points?.[i - 1], points?.[i], 0.003, 0.0023, p?.green, 4)),
    ...(!L.truthy(p?.staged) && !L.truthy(p?.melon) && j === 3
      ? flora.bud(p, points?.[18], m.unit(L.add(m.UP, L.mul(d, 0.35))), 0.072, m.linear('#ffbf0b'))
      : []),
  ];
}

function shoot(p, i, j, k, a, d, root) {
  const bush = p?.bush;
  const turn = L.truthy(bush) ? 0.0 : j % 2 === 1 ? -1.46 : 1.46;
  const angle = a + turn + (rng.draw(p?.seed, k) - 0.5) * (L.truthy(bush) ? 0.39 : 0.68);
  const dir = s.radial(angle);
  const t = L.truthy(bush) ? (i + 0.45) / p?.count : 0.18 + (0.66 * (j + 1)) / p?.nodes;
  const size = L.truthy(bush) ? 0.442 : L.truthy(p?.pumpkin) ? 0.445 : 0.383;
  const petiole = L.add(
    s.at(
      root,
      dir,
      (L.truthy(bush) ? 0.57 * Math.sqrt(t) : size * 0.73) * s.vary(p, k + 1),
      (0.68 - 0.33 * t) * s.vary(p, k + 2, 0.42)
    ),
    L.truthy(bush) ? L.mul(m.UP, 0.11 * Math.sin(i * 1.87)) : m.ZERO
  );
  const style = p?.form === 'cucumber' ? 'cucumber' : 'squash';
  return [
    ...s.stem(p, s.curve(root, petiole, 0.057), L.truthy(bush) ? 0.026 : 0.014, 0.008, p?.green),
    leaf.broad(p, k + 4, petiole, dir, size * s.vary(p, k + 3), size * 0.781, 0.08 - 0.213 * t, 0.125, style),
    ...(!L.truthy(bush) && j % 2 === 1 ? tendril(p, root, d, dir, j) : []),
  ];
}
// One group per pistillate node. Orient the males along the runner and
// stagger their heights. They shed without leaving any fruit geometry.

function males(p, runner, a, i) {
  const n = L.truthy(p?.bush) ? (i % 5 === 0 ? 2 : 1) : L.truthy(p?.pumpkin) ? 10 : 12;
  const size = L.truthy(p?.bush) || L.truthy(p?.pumpkin) ? 0.115 : 0.056;
  if (p?.bloomStage > 115) {
    return [];
  } else {
    return (() => {
      const items = [];
      for (let j = 0, jEnd = n - 1; j <= jEnd; j++) {
        const t = (j + 0.54) / n;
        const root = s.point(runner, t);
        const side = s.radial(a + j * s.TURN + 0.9);
        const axis = m.unit(L.add(m.UP, L.mul(side, 0.64)));
        const tip = s.at(root, side, 0.097 + 0.06 * t, 0.14 + 0.09 * Math.sin(j * 4 + a));
        for (const partValue of [
          s.tube(p, root, tip, 0.005, 0.003, p?.green, 5),
          ...flora.blossom(
            p,
            tip,
            axis,
            size * (L.truthy(p?.flowering) ? 1.0 : L.div(L.sub(116, p?.bloomStage), 16)),
            m.linear('#ffbe13'),
            'male',
            p?.form
          ),
        ])
          items.push(partValue);
      }
      return items;
    })();
  }
}

function staged(p, k, a, side, runner, end, i) {
  const elongated = L.truthy(p?.bush) ? p?.bush : p?.form === 'cucumber';
  const root = L.truthy(p?.bush) ? end : s.point(runner, L.truthy(elongated) ? 0.825 : 0.79);
  const axis = L.truthy(elongated)
    ? m.unit(L.add(s.radial(a + (L.truthy(p?.bush) ? 0.89 : 0.37)), L.mul(m.UP, L.truthy(p?.bush) ? 0.25 : 0.04)))
    : L.neg(m.UP);
  const r = L.truthy(p?.bush) ? 0.092 : L.truthy(elongated) ? 0.081 : 0.312 * s.vary(p, k, 0.26);
  const h = L.truthy(elongated) ? (L.truthy(p?.bush) ? 0.386 : 0.227) * s.vary(p, k, 0.18) : r * 0.93;
  const style = L.truthy(p?.bush) ? 'squash' : p?.form;
  const pt = L.add(root, L.mul(side, 0.314));
  const base = L.truthy(elongated) ? s.at(root, axis, 0.078, 0.071) : [pt?.[0], 1.67 * r * p?.gain, pt?.[2]];
  const center = L.add(base, L.mul(axis, h * p?.gain * (L.truthy(p?.pumpkin) ? 0.87 : 0.97)));
  const stalk = s.stem(p, s.curve(root, base, L.truthy(p?.pumpkin) ? 0.085 : 0.039), 0.012, 0.018, p?.green);
  return [
    ...males(p, runner, a, i),
    ...stalk,
    ...(L.truthy(p?.flowering)
      ? flora.pistillate(p, base, axis, r, h, style)
      : flora.fruit(p, center, axis, r * p?.gain, h * p?.gain, p?.produce, style)),
  ];
}

function fruit(p, k, a, d, side, runner, end) {
  if (L.truthy(p?.bush) || p?.form === 'cucumber') {
    const root = L.truthy(p?.bush) ? end : s.point(runner, 0.825);
    const axis = m.unit(L.add(s.radial(a + (L.truthy(p?.bush) ? 0.89 : 0.37)), L.mul(m.UP, L.truthy(p?.bush) ? 0.25 : 0.04)));
    const h = (L.truthy(p?.bush) ? 0.386 : 0.227) * s.vary(p, k, 0.18);
    const center = s.at(root, axis, h + 0.057, L.truthy(p?.bush) ? 0.042 : 0.059);
    return [
      ...s.stem(p, s.curve(root, L.sub(center, L.mul(axis, h * 0.88)), 0.02), 0.022, 0.016, p?.green),
      ...flora.fruit(
        p,
        center,
        axis,
        L.truthy(p?.bush) ? 0.092 : 0.081,
        h,
        L.mul(p?.produce, 1.56),
        L.truthy(p?.bush) ? 'squash' : 'cucumber'
      ),
      ...(L.truthy(p?.bush) ? flora.bud(p, L.add(center, L.mul(axis, h)), axis, 0.103, m.linear('#ffae21')) : []),
    ];
  } else {
    const root = s.point(runner, 0.79);
    const r = 0.312 * s.vary(p, k, 0.26);
    const pt = L.add(root, L.mul(side, 0.314));
    const center = [pt?.[0], r * 0.869, pt?.[2]];
    const neck = s.at(center, d, 0.057, r * 1.19);
    return [
      ...flora.fruit(p, center, m.UP, r, r * 0.93, p?.produce, 'pumpkin'),
      ...s.stem(p, s.curve(L.add(center, L.mul(m.UP, r * 0.7)), neck, 0.032, d), 0.048, 0.019, m.linear('#6e7836')),
      ...s.stem(p, s.curve(root, neck, 0.04, side), 0.014, 0.011, p?.green),
    ];
  }
}
// Each watermelon runner follows the soil. Use the very same joints for
// leaves, tendrils, pedicels and the stalk that bears the developing fruit.

function melon_leaf(p, i, j, k, a, d, side, root) {
  const t = j / 7;
  const sign = j % 2 === 0 ? 1 : -1;
  const carrying = !L.truthy(p?.young) && i % 2 === 0 && j >= 4;
  const angle = a + 1.27 * (L.truthy(carrying) ? -1 : sign) + 0.58 * rng.signed(p?.seed, k);
  const dir = s.radial(angle);
  const up = (0.39 - 0.17 * t) * s.vary(p, k + 1, 0.68);
  const size = 0.36 * (1 - 0.47 * t ** 4) * s.vary(p, k + 2, 0.46);
  const petiole = s.at(root, dir, 0.205 * s.vary(p, k + 3, 0.58), up);
  const stem = s.curve(root, petiole, 0.046, dir);
  const rise = 0.098 * rng.signed(p?.seed, k + 4) - 0.026;
  const col = L.mul(L.mul(p?.green, 0.81 + 0.33 * t), [0.78, 1.0, 1.13]);
  return [
    ...s.stem(p, stem, 0.011, 0.006, L.mul(p?.green, 1.26)),
    leaf.broad(p, k + 5, petiole, dir, size, 0.87 * size, rise, size * 0.135, 'melon', col),
    ...(j % 2 === 0 ? tendril(p, root, d, side, j) : []),
  ];
}

function melon_flower(p, k, root, d) {
  const side = m.radial(0.48 * k);
  const axis = m.unit(L.add(m.UP, L.mul(side, 0.56)));
  const tip = s.at(root, side, 0.169, 0.348 * s.vary(p, k, 0.59));
  const size = 0.066 * (!L.truthy(p?.staged) || L.truthy(p?.flowering) ? 1.0 : L.div(L.sub(116, p?.bloomStage), 16));
  return [
    ...s.stem(p, s.curve(root, tip, 0.034, d), 0.0059, 0.0034, p?.green),
    ...flora.blossom(p, tip, axis, size, m.linear('#ffcb1b'), 'male', 'watermelon'),
  ];
}

function melon_set(p, k, root, d, side) {
  const r = 0.322 * s.vary(p, k, 0.31);
  const h = r * (1.29 + 0.125 * rng.signed(p?.seed, k + 1));
  const axis = m.unit(
    L.add(L.add(d, L.mul(side, 0.34 + 0.27 * rng.signed(p?.seed, k + 2))), L.mul(m.UP, L.truthy(p?.flowering) ? 0.71 : 0.0))
  );
  const point = L.add(root, L.mul(side, 0.135 + 0.178 * p?.gain));
  const base = [point?.[0], L.truthy(p?.flowering) ? 0.145 : r * p?.gain, point?.[2]];
  const neck = L.add(base, L.mul(axis, h * p?.gain * 0.034));
  const curve = s.curve(root, neck, 0.083, L.neg(d));
  const color = s.mix(p?.green, m.linear('#ac9d4e'), L.truthy(p?.ripe) ? 0.71 : 0.18);
  return [
    ...s.stem(p, curve, 0.012, 0.019, color, 8),
    ...(L.truthy(p?.flowering)
      ? flora.pistillate(p, base, axis, r, h, 'melon')
      : flora.fruit(p, L.add(base, L.mul(axis, h * p?.gain)), axis, r * p?.gain, h * p?.gain, p?.produce, 'melon')),
  ];
}

function watermelon(p, i) {
  const k = i * 100 + 1;
  const a = p?.phase + (i * 2 * Math.PI) / p?.count + 0.141 * rng.signed(p?.seed, k);
  const d = s.radial(a);
  const side = s.radial(a + Math.PI / 2);
  const reach = p?.w * 0.81 * s.vary(p, k + 1, 0.29);
  const roots = (() => {
    const items = [];
    for (let j = 0, jEnd = 14; j <= jEnd; j++) {
      const t = j / 14;
      const bend = 0.115 * Math.sin(7.2 * t + i * 2.1) + 0.09 * Math.sin(3.4 * t + i);
      items.push(s.at(L.mul(side, bend * t ** 0.55), d, reach * t, 0.018 + 0.018 * Math.sin(j * 0.84 + i) ** 2));
    }
    return items;
  })();
  const fertile = !L.truthy(p?.young) && i % 2 === 0;
  return [
    ...L.range(1, 14).map((j) =>
      s.tube(p, roots?.[j - 1], roots?.[j], 0.019 - 0.00081 * (j - 1), 0.019 - 0.00081 * j, p?.green, 7)
    ),
    ...(() => {
      const items = [];
      for (let j = 1, jEnd = 7; j <= jEnd; j++) {
        for (const partValue of melon_leaf(p, i, j, k + 8 * j, a, d, side, roots?.[2 * j])) items.push(partValue);
      }
      return items;
    })(),
    ...(L.truthy(p?.young) || (L.truthy(p?.staged) && (!L.truthy(fertile) || p?.bloomStage > 115))
      ? []
      : (() => {
          const items = [];
          for (let j = 1, jEnd = 7; j <= jEnd; j++) {
            if (!(L.truthy(p?.staged) || j === 3 + (i % 3))) continue;
            for (const partValue of melon_flower(p, k + 60 + j, roots?.[2 * j - 1], d)) items.push(partValue);
          }
          return items;
        })()),
    ...(L.truthy(fertile) ? melon_set(p, k + 77, roots?.[8], d, side) : []),
  ];
}

export function grow(recipe, i) {
  const a = recipe?.phase + s.TURN * i;
  const d = s.radial(a);
  const side = s.radial(a + Math.PI / 2);
  const f = recipe?.form;
  const bush = f === 'courgette';
  const melon = f === 'watermelon';
  const p = {
    ...recipe,
    bush,
    melon,
    pumpkin: f === 'pumpkin',
    nodes: L.truthy(bush) ? 1 : 5,
  };
  if (f === 'strawberry') {
    return strawberry(p, i, a, d);
  } else if (L.truthy(melon)) {
    return watermelon(p, i);
  } else {
    const every = L.truthy(bush) ? 3 : 2;
    const first = L.truthy(bush) ? 0 : 1;
    const k = 1 + i * (first + p?.nodes * 6) + (L.truthy(p?.young) ? 0 : L.idiv(i + every - 1, every));
    const end = s.at(m.ZERO, d, L.truthy(bush) ? 0.087 : p?.w * 0.74 * s.vary(p, k, 0.18), 0.028);
    const runner = s.curve(m.ZERO, end, L.truthy(bush) ? 0.018 : 0.17, side);
    return [
      ...s.stem(p, runner, 0.022, 0.012, p?.green, 10),
      ...(() => {
        const items = [];
        for (let j = 0, jEnd = p?.nodes - 1; j <= jEnd; j++) {
          for (const partValue of shoot(p, i, j, k + first + 6 * j, a, d, s.point(runner, (j + 1) / p?.nodes)))
            items.push(partValue);
        }
        return items;
      })(),
      ...(L.truthy(p?.young) || i % every !== 0
        ? []
        : L.truthy(p?.staged)
          ? staged(p, k + first + p?.nodes * 6, a, side, runner, end, L.idiv(i, every))
          : fruit(p, k + first + p?.nodes * 6, a, d, side, runner, end)),
    ];
  }
}
