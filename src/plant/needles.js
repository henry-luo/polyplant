// Port of plant/needles.ls.
// TreeGen pine.js and spruce.js. Local +Y runs along a shoot.
// Needles, stems and buds share a seed per atlas tile, independent of
// the host tree. Do not advance the tree's leaf or branch streams here.
import * as L from '../lambda/core.js';
import * as branchlet from './branchlet.js';
import * as m from './shoot_math.js';
import * as rng from '../botany/random.js';

function draw(p, k) {
  return rng.draw(p?.seed, k);
}

function jitter(p, k) {
  return rng.signed(p?.seed, k);
}

function rounded_count(x) {
  return Math.trunc(Math.floor(x + 0.5));
}

function blend(a, b, t) {
  return L.add(a, L.mul(L.sub(b, a), t));
}

function frame(a, b) {
  const axis = m.unit(L.sub(b, a));
  const side = m.unit(m.cross(axis, [0.0, 0.0, 1.0]));
  return {
    a,
    b,
    axis,
    side,
    face: m.cross(side, axis),
    size: m.norm(L.sub(b, a)),
  };
}

function limit(parts, n) {
  const size = L.len(parts);
  if (size <= n) {
    return parts;
  } else {
    return L.range(0, L.sub(n, 1)).map((i) => parts?.[L.idiv(L.mul(i, size), n)]);
  }
}
// Spruce needles spiral around each internode. Each additional fork
// starts its own spiral at the next draw in the tile's stream.

function spruce_twig(p, acc, k, a, b, order, fresh, terminal) {
  const f = frame(a, b);
  const r = order === 0 ? 0.0032 - 0.0019 * fresh : order === 1 ? 0.0017 : 0.001;
  const density = (1 + p?.pairs * 0.02) * (order === 0 ? 0.54 : 1.0);
  const n = L.max(2, rounded_count((f?.size * density) / ((L.truthy(p?.short) ? 0.001 : 0.00145) * p?.tuft)));
  const phase = draw(p, k) * 6.28;
  const step = 1 + 4 * p?.tuft;
  const leaves = (() => {
    const items = [];
    for (let i = 0, iEnd = n - 1; i <= iEnd; i++) {
      for (let j = 0, jEnd = p?.tuft - 1; j <= jEnd; j++) {
        const q = k + 1 + i * step;
        const t = (i + 0.5 + 0.29 * jitter(p, q)) / n;
        const root = L.add(a, L.mul(f?.axis, f?.size * t));
        const z = q + 1 + j * 4;
        const angle = phase + i * 2.39996 + 0.27 * jitter(p, z) + (j * 6.283) / p?.tuft;
        const slope = L.max(0.04, L.min(1.28, p?.rise * 1.46 + 0.26 * jitter(p, z + 1) + 0.52 * t ** 5));
        const axis = L.add(
          L.mul(
            m.unit(L.add(L.mul(f?.side, Math.cos(angle)), L.mul(f?.face, Math.sin(angle) * p?.kind?.depth))),
            Math.cos(slope)
          ),
          L.mul(f?.axis, Math.sin(slope))
        );
        const mm = p?.kind?.min + (p?.kind?.max - p?.kind?.min) * (0.15 + 0.7 * draw(p, z + 2) + 0.15 * Math.sin(3.14 * t));
        const light = 0.05 + 0.37 * fresh + 0.18 * t + 0.34 * jitter(p, z + 3) + axis?.[2] * 0.24;
        items.push({
          a: root,
          b: L.add(root, L.mul(axis, mm * 0.001)),
          light,
        });
      }
    }
    return items;
  })();
  return {
    k: k + 1 + n * step,
    stems: [
      ...acc?.stems,
      {
        a,
        b,
        r,
        leaves,
      },
    ],
    buds: L.truthy(terminal)
      ? [
          ...acc?.buds,
          {
            b,
            dir: f?.axis,
            r: order === 2 ? 0.0014 : 0.0021,
          },
        ]
      : acc?.buds,
  };
}

function spruce_fork(p, acc, j, node, tip, hand, forks, t, d) {
  const k = acc?.k;
  const terminal = j === forks;
  const u = L.truthy(terminal) ? 1.0 : (j + 0.6 + 0.22 * jitter(p, k)) / (forks + 0.5);
  const arc = Math.sin(u * Math.PI);
  const knot = L.add(blend(node, tip, u), [arc * d?.[0] * 0.12, -arc * d?.[1] * 0.13, 0.0]);
  const line = spruce_twig(p, acc, L.truthy(terminal) ? k : k + 1, acc?.prev, knot, 1, u * 0.7 + t * 0.3, terminal);
  if (L.truthy(terminal)) {
    return line;
  } else {
    const side = (j % 2 === 1 ? 1 : -1) * hand;
    const q = line?.k;
    const b = L.add(
      L.mul(
        [d?.[0] * 0.24 - side * d?.[1] * 0.32, d?.[1] * 0.28 + side * d?.[0] * 0.38, p?.span * 0.32 * jitter(p, q)],
        0.36 + 0.61 * draw(p, q + 1)
      ),
      knot
    );
    const w = L.max(p?.span * 0.4, L.min(p?.span * 0.84, p?.span * 0.96 - p?.reach));
    const end = [L.max(-w, L.min(w, b?.[0])), L.min(p?.peak, b?.[1]), b?.[2]];
    return {
      ...spruce_twig(p, line, q + 2, knot, end, 2, 0.65 + 0.35 * t, true),
      prev: knot,
    };
  }
}

function spruce_layer(p, acc, i) {
  const k = acc?.k;
  const terminal = i === p?.count;
  const t = L.truthy(terminal) ? 1.0 : 0.065 + (0.81 * (i + 0.39 + jitter(p, k) * 0.32)) / p?.count;
  const node = [p?.lean * t + p?.curve * Math.sin(3.14 * t), p?.peak * t, p?.span * 0.14 * t * t];
  const leader = spruce_twig(p, acc, L.truthy(terminal) ? k : k + 1, acc?.prev, node, 0, t, terminal);
  if (L.truthy(terminal)) {
    return leader;
  } else {
    const q = leader?.k;
    const hand = (i + p?.tile) % 2 === 1 ? 1 : -1;
    const w = (p?.span * 0.91 - hand * node?.[0]) * (1 - 0.68 * t * t);
    const d = [
      hand * L.max(p?.span * 0.1, w - p?.reach * 0.74) * (0.62 + 0.38 * draw(p, q)),
      L.min(p?.peak * (1 - t) * 0.85, p?.span * (p?.kind?.sweep + 0.31 + 0.62 * draw(p, q + 1))),
      p?.span * (0.44 * jitter(p, q + 2) + 0.13),
    ];
    const n = (p?.kind?.max < 18 ? 2 : 1) + Math.trunc(Math.floor(draw(p, q + 3) * (p?.kind?.max >= 24 ? 2 : 3)));
    const fork = [
      {
        ...leader,
        k: q + 4,
        prev: node,
      },
      ...L.range(0, n),
    ].reduce((stage, j) => spruce_fork(p, stage, j, node, L.add(node, d), hand, n, t, d));
    return {
      ...fork,
      prev: node,
    };
  }
}

function spruce(params, tile) {
  const seed = params?.seed + 7381 + 7607 * tile;
  const s = params?.conifer;
  const profile = params?.profile;
  const span = s?.length * profile?.width * s?.aspect;
  const shortValue = s?.max <= 8;
  const frequency = L.truthy(shortValue) ? 0.95 : L.min(0.64, L.max(0.21, (0.54 * s?.length) / (s?.max / 1000) / 32));
  const n = L.max(5, L.min(19, rounded_count(profile?.pairs * (frequency + 0.15 * rng.draw(seed, 0)))));
  const reach = L.min(0.23 * s?.length, s?.max / 1000);
  const p = {
    ...profile,
    seed,
    kind: s,
    tile,
    count: n,
    reach,
    peak: s?.length * 0.955 - reach,
    span,
    short: shortValue,
    lean: span * (rng.signed(seed, 1) * 0.19 + L.or(profile?.bend, 0.0)),
    curve: span * (0.065 + rng.draw(seed, 2) * 0.14) * (tile % 2 === 1 ? 1 : -1),
  };
  const result = [
    {
      k: 3,
      prev: m.ZERO,
      stems: [],
      buds: [],
    },
    ...L.range(0, n),
  ].reduce((acc, i) => spruce_layer(p, acc, i));
  const needles = limit(
    (() => {
      const items = [];
      for (const b of result?.stems ?? []) {
        for (const partValue of b?.leaves) items.push(partValue);
      }
      return items;
    })(),
    12000
  );
  return {
    stems: result?.stems,
    buds: result?.buds,
    needles,
    triangles: L.len(result?.stems) * 8 + L.len(result?.buds) * 24 + L.len(needles) * 4,
  };
}

export function plan(p, tile) {
  return p?.profile?.spruce != null ? spruce(p, tile) : p?.profile?.pine != null ? pine(p, tile) : branchlet.plan(p, tile);
}
// TreeGen pine.js. A site on an annual stem carries a whole fascicle.
// Preserve the shared base and reduce dense shoots only in whole bundles.

function fascicle(p, b, first, turn, i) {
  const k = first + i * (5 + 3 * p?.tuft);
  const t = b?.low + ((1 - b?.low) * (i + 0.5 + 0.35 * jitter(p, k))) / b?.sites;
  const base = blend(b?.a, b?.b, t);
  const age = b?.start + (b?.end - b?.start) * t;
  const az = turn + i * 2.39996 + 0.21 * jitter(p, k + 1);
  const slope = L.min(1.44, L.max(0.16, p?.rise * 0.92 + 0.31 * age + 0.44 * age ** 4 + 0.2 * jitter(p, k + 2)));
  const size = p?.needle * (0.72 + 0.36 * draw(p, k + 3)) * (1 - 0.13 * age ** 7);
  const splay = (L.truthy(p?.bristle) ? 0.31 : 0.12) + 0.19 * draw(p, k + 4);
  return (() => {
    const items = [];
    for (let j = 0, jEnd = p?.tuft - 1; j <= jEnd; j++) {
      const z = k + 5 + 3 * j;
      const a = ((j + 0.25 * jitter(p, z)) * 2 * Math.PI) / p?.tuft;
      const theta = az + Math.cos(a) * splay;
      const up = slope + Math.sin(a) * splay * 0.69;
      const dir = m.unit(
        L.sub(
          L.add(
            L.mul(L.add(L.mul(b?.side, Math.cos(theta)), L.mul(b?.face, Math.sin(theta))), Math.cos(up)),
            L.mul(b?.axis, Math.sin(up))
          ),
          [0.0, 0.0, p?.weep * (1 - 0.63 * age)]
        )
      );
      const pt = L.add(base, L.mul(dir, size * (0.92 + 0.13 * draw(p, z + 1))));
      const tip = [pt?.[0], L.max(0.018 * p?.length, pt?.[1]), pt?.[2]];
      const middle = L.truthy(p?.short)
        ? null
        : L.add(L.add(L.mul(L.add(base, tip), 0.5), L.mul(b?.axis, size * p?.fall * (0.55 - 0.22 * age))), [
            0.0,
            0.0,
            size * p?.fall * 0.42,
          ]);
      const light = 0.06 + 0.52 * age + 0.24 * dir?.[2] + 0.29 * jitter(p, z + 2) + (L.truthy(b?.leader) ? 0.02 : 0.0);
      items.push({
        a: base,
        b: L.sub(tip, [0.0, 0.0, size * p?.fall * (0.52 - 0.26 * age)]),
        mid: middle,
        light,
      });
    }
    return items;
  })();
}

function pine_stem(p, acc, k, a, b, leader, start, end) {
  const r = L.min(0.005, p?.length * 0.011) * (L.truthy(leader) ? 1 - 0.48 * start : 0.57);
  const line = frame(a, b);
  const bare = L.truthy(leader) ? p?.bare : 0.09;
  const low = L.max(0.0, (bare - start) / (end - start));
  const count = end <= bare ? 0 : L.max(1, rounded_count((line?.size * (1 - low) * p?.density) / p?.tuft));
  const spec = {
    ...line,
    low,
    sites: count,
    leader,
    start,
    end,
  };
  const turn = draw(p, k) * Math.PI * 2;
  const needles =
    count === 0
      ? []
      : (() => {
          const items = [];
          for (let i = 0, iEnd = count - 1; i <= iEnd; i++) {
            for (const partValue of fascicle(p, spec, k + 1, turn, i)) items.push(partValue);
          }
          return items;
        })();
  return {
    k: count === 0 ? k : k + 1 + count * (5 + 3 * p?.tuft),
    stems: [
      ...acc?.stems,
      {
        a,
        b,
        r,
        leaves: needles,
      },
    ],
    buds:
      end === 1
        ? [
            ...acc?.buds,
            {
              b,
              dir: line?.axis,
              r: r * 1.38,
            },
          ]
        : acc?.buds,
  };
}

function pine_layer(p, acc, i) {
  const terminal = i === p?.forks;
  const n = L.idiv(i, 3);
  const t = L.truthy(terminal)
    ? 1.0
    : L.truthy(p?.tipSpray)
      ? 0.41 + i * 0.061 + 0.025 * jitter(p, acc?.k)
      : 0.13 + (0.54 * (n + 0.32 + 0.17 * (i % 3) + 0.07 * jitter(p, acc?.k))) / Math.ceil(p?.forks / 3);
  const node = [p?.lean * t + 0.085 * p?.span * Math.sin(Math.PI * t), p?.tip * t, p?.span * 0.16 * t * t];
  const stem = pine_stem(p, acc, L.truthy(terminal) ? acc?.k : acc?.k + 1, acc?.prev, node, true, acc?.t, t);
  if (L.truthy(terminal)) {
    return stem;
  } else {
    const k = stem?.k;
    const angle = p?.phase + ((i % 3) * 2 * Math.PI) / 3 + n * 2.4 + 0.27 * jitter(p, k);
    const across = L.max(p?.span * 0.32, p?.span * 0.98 - p?.needle * 0.63);
    const b = [
      Math.cos(angle) * across * (0.83 + 0.16 * draw(p, k + 1)),
      p?.tip * (t + (1 - t) * (0.32 + 0.52 * draw(p, k + 2))),
      Math.sin(angle) * p?.span * 0.45 + p?.span * 0.14,
    ];
    return {
      ...pine_stem(p, stem, k + 3, node, b, false, 0.0, 1.0),
      prev: node,
      t,
    };
  }
}

function pine(recipe, index) {
  const s = recipe?.conifer;
  const b = recipe?.profile;
  const seed = recipe?.seed + 5197 + 31583 * index;
  const span = s?.length * b?.width * s?.aspect;
  const shortValue = s?.needle < 0.07;
  const bristle = s?.needle <= 0.03;
  const count = L.truthy(bristle) ? 1 : L.min(7, L.max(3, rounded_count(s?.length / (s?.needle * 1.75))));
  const forks = L.truthy(b?.tipSpray)
    ? s?.needle / s?.length > 0.2
      ? 0
      : 3
    : count + Math.trunc(Math.floor(rng.draw(seed, 1) * 3));
  const p = {
    ...b,
    ...s,
    seed,
    span,
    tip: s?.length * 0.965 - s?.needle * 1.07,
    short: shortValue,
    bristle,
    forks,
    lean: span * (L.or(b?.bend, 0.0) + 0.19 * rng.signed(seed, 0)),
    fall: L.truthy(shortValue) ? 0.0 : L.min(0.27, s?.needle * 0.56 + 0.18 * s?.weep),
    density:
      (0.52 + 0.059 * b?.pairs) *
      (L.truthy(bristle) ? 5400 : L.truthy(shortValue) ? 970 : 630) *
      (L.truthy(b?.tipSpray) ? 1.54 : 1.0),
    bare: L.truthy(bristle)
      ? 0.028
      : L.truthy(b?.tipSpray)
        ? 0.23 + 0.29 * rng.draw(seed, 1)
        : L.truthy(shortValue)
          ? 0.09
          : 0.19,
    phase: rng.draw(seed, 2) * Math.PI * 2,
  };
  const result = [
    {
      k: 3,
      prev: m.ZERO,
      t: 0.0,
      stems: [],
      buds: [],
    },
    ...L.range(0, forks),
  ].reduce((acc, i) => pine_layer(p, acc, i));
  const all_leaves = (() => {
    const items = [];
    for (const q of result?.stems ?? []) {
      for (const partValue of q?.leaves) items.push(partValue);
    }
    return items;
  })();
  const sx =
    (span * 0.96) / L.max([span * 0.96, ...all_leaves.map((q) => L.max(Math.abs(q?.b?.[0]), Math.abs(L.or(q?.mid?.[0], 0.0))))]);
  const sy = (s?.length * 0.99) / L.max([s?.length * 0.99, ...all_leaves.map((q) => L.max(q?.b?.[1], L.or(q?.mid?.[1], 0.0)))]);
  const scale = [sx, sy, 1.0];
  const n = L.idiv(L.truthy(shortValue) ? 12000 : 4200, b?.tuft);
  const total = L.idiv(L.len(all_leaves), b?.tuft);
  const retained =
    total <= n
      ? all_leaves
      : (() => {
          const items = [];
          for (let i = 0, iEnd = L.sub(n, 1); i <= iEnd; i++) {
            for (let j = 0, jEnd = L.sub(b?.tuft, 1); j <= jEnd; j++) {
              items.push(all_leaves?.[L.add(L.mul(L.idiv(L.mul(i, total), n), b?.tuft), j)]);
            }
          }
          return items;
        })();
  const needles = retained.map((q) => ({
    a: L.mul(q?.a, scale),
    b: L.mul(q?.b, scale),
    mid: L.truthy(shortValue) ? null : L.mul(q?.mid, scale),
    light: q?.light,
  }));
  return {
    stems: (result?.stems).map((q) => ({
      a: L.mul(q?.a, scale),
      b: L.mul(q?.b, scale),
      r: q?.r,
    })),
    buds: (result?.buds).map((q) => ({
      ...q,
      b: L.mul(q?.b, scale),
    })),
    needles,
    triangles: 8 * L.len(result?.stems) + 24 * L.len(result?.buds) + (L.truthy(shortValue) ? 4 : 12) * L.len(needles),
  };
}
