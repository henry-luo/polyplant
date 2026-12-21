// Port of plant/banana.ls.
// Musa leaves continue along the petiole and midrib. Dimensions are
// fractions of plant height, before the shared spread and lean transform.
import * as L from '../lambda/core.js';
import * as m from '../botany/mesh.js';
import * as b from '../botany/brush.js';
import * as life from '../botany/reproduction.js';
import * as flowers from '../flora/banana.js';

function center(t) {
  return [0.024 * t * t, 0.584 * t, 0.009 * t * t];
}

function radius(t) {
  return 0.037 - 0.013 * t + 0.013 * (1 - t) ** 9;
}
// The pseudostem is made of overlapping leaf sheaths. The exposed edges
// dry first and lift away from the tightly wrapped green inner layers.

function sheath(p, i) {
  const a = i * m.TURN + p?.phase;
  const k = 73 * i + 6;
  const height = 0.125 + 0.073 * i + 0.095 * b.draw(p, k);
  const dry = i < 3;
  const outer = L.truthy(dry) ? [0.34, 0.19, 0.063] : b.mix(p?.base, [0.38, 0.51, 0.114], 0.48);
  const light = L.truthy(dry) ? [0.59, 0.39, 0.158] : [0.56, 0.62, 0.226];
  const lift = L.truthy(dry) ? 0.009 : 0.003;
  return b.patch(
    L.truthy(p?.close) ? 28 : 16,
    L.truthy(p?.close) ? 17 : 11,
    0,
    (u, v, j, l) => {
      const x = 2 * u - 1;
      const t = height * v * (1 - 0.32 * Math.abs(x) ** 2 + 0.114 * x + 0.028 * Math.sin(15 * x + i));
      const edge = Math.abs(x) ** 8;
      const r = radius(t) + 0.00051 * (11 - i) + 0.00035 * Math.cos(27 * x) + lift * v ** 7 * (0.58 + 0.63 * edge);
      const fade = L.truthy(dry) ? 0.0 : (1 - t) ** 3 * (0.52 + 0.28 * Math.cos(5 * x + i));
      const tint = b.mix(
        b.mix(outer, [0.32, 0.153, 0.032], fade),
        light,
        0.13 + 0.49 * edge + 0.19 * v + 0.071 * Math.cos(19 * x)
      );
      const mark = L.max(0.0, Math.sin(28 * x + 4 * t + i) * Math.cos(22 * t - 3 * x + i)) ** 4;
      return [
        L.add(center(t), m.radial(a + x * (1.39 - 0.58 * v * v) + 0.41 * t, r)),
        L.mul(tint, 0.56 + 0.31 * v + 0.115 * Math.cos(32 * u) - 0.46 * mark),
      ];
    },
    {
      minRows: 4,
      minCols: 4,
    }
  );
}

function trunk(p) {
  const core = b.sweep(
    p,
    (t) => center(t),
    (t) => radius(t) * (1 - 0.73 * t ** 17),
    p?.base,
    {
      rows: 20,
      cols: 16,
      paint: (t, a, c, pt) => b.mix(c, [0.46, 0.59, 0.16], 0.39 + 0.18 * Math.sin(9 * a + 2 * t)),
    }
  );
  return [core, ...L.range(0, 10).map((i) => sheath(p, i))];
}
// Each petiole flares into a sheath. The two margins fold in toward the
// stalk as it clears the pseudostem, leaving a shallow channel above it.

function collar(p, a, height, at, green) {
  const root = center(height);
  const curve = m.unit(L.sub(at, root));
  const side = m.radial(a + 1.570796);
  const normal = L.sub(L.mul(m.UP, m.norm([curve?.[0], 0, curve?.[2]])), m.radial(a, curve?.[1]));
  return b.patch(
    L.truthy(p?.close) ? 14 : 9,
    L.truthy(p?.close) ? 16 : 10,
    0,
    (u, v, j, i) => {
      const x = 2 * u - 1;
      const t = height - 0.21 * (1 - v) * (1 - v);
      const r = radius(t) + 0.0016 + 0.0028 * (1 - height) + 0.00084 * Math.cos(a);
      const foot = L.add(center(t), m.radial(a + x * (1.04 - 0.27 * v), r));
      const tip = L.add(
        b.mix(root, at, 0.37),
        L.mul(0.0117, L.sub(L.mul(side, Math.sin(x * 2.12)), L.mul(normal, Math.cos(x * 2.12))))
      );
      const fade = v ** 3;
      const col = L.mul(b.mix(L.mul(green, [1.28, 1.12, 1.33]), green, fade), 0.68 + 0.34 * x ** 6 + 0.078 * Math.sin(x * 14));
      return [b.mix(foot, tip, fade), col];
    },
    {
      minRows: 3,
      minCols: 3,
    }
  );
}
// Adjacent panels share the midrib. A tear opens only toward the outer
// edge and runs in the same direction as the parallel lateral veins.

function panel(p, q, sign, lo, hi) {
  const n = L.max(3, Math.trunc(Math.ceil((hi - lo) * (L.truthy(p?.close) ? 58 : 34))));
  const cols = L.truthy(p?.close) ? 9 : 6;
  const dry = L.min(1.0, p?.dry + (q?.age < 0.25 ? (0.25 - q?.age) * 2.8 : 0.0));
  const verts = (() => {
    const items = [];
    for (let j = 0, jEnd = n; j <= jEnd; j++) {
      for (let i = 0, iEnd = cols; i <= iEnd; i++) {
        const v = j / n;
        const u = sign === 1 ? i / cols : 1 - i / cols;
        const x = sign * u;
        const cut = (lo === 0 ? 0.0 : (1 - v) ** 4) - (hi === 1 ? 0.0 : v ** 4);
        const t = lo + (hi - lo) * v + 0.0037 * cut * u ** 3;
        const w = q?.width * (0.006 + L.max(0.0, Math.sin(t * Math.PI)) ** 0.39) * (1.108 - 0.234 * t);
        const ripple = Math.sin(23 * t + 4 * x + q?.a) + 0.39 * Math.cos(52 * t - 2 * x);
        const flap = (hi === 1 ? 0.0 : v ** 4) * q?.tear;
        const bend = 0.096 * u - 0.43 * u * u + 0.22 * x * Math.sin(5 * t + q?.a) + 0.064 * ripple * u * u - flap * u ** 4;
        const pos = L.add(
          L.add(L.add(q?.path(t), L.mul(L.mul(L.mul(q?.side, w), x), 1 - 0.18 * flap * u * u)), L.mul(q?.dir, 0.23 * u * w)),
          L.mul(m.UP, w * bend)
        );
        const edge = L.max(0.0, u - 0.83) * 5.8;
        const yellow = dry * (0.06 + 0.69 * edge + 0.56 * t ** 6) + 0.07 * edge;
        const col = L.mul(q?.green, 0.73 + 0.29 * t + 0.07 * ripple + 0.14 * u + 0.029 * Math.cos(102 * t));
        items.push([pos, b.mix(col, [0.44, 0.29, 0.039], L.min(0.88, yellow))]);
      }
    }
    return items;
  })();
  const grid = b.grid(n, cols, 1, verts, {
    minRows: 3,
    minCols: 2,
    blade: true,
  });
  return {
    ...grid,
    points: (() => {
      const items = [];
      for (const [i, z] of (grid?.points ?? []).entries()) {
        const u = (i % (cols + 1)) / cols;
        const t = lo + ((hi - lo) * L.idiv(i, cols + 1)) / n;
        items.push({
          ...z,
          uv: [0.512 + 0.238 * (sign === 1 ? 1 + u : u), 0.012 + 0.476 * t],
        });
      }
      return items;
    })(),
  };
}

function leaf(p, i) {
  const k = 101 + i * 41;
  const t = (i + 0.35) / p?.m?.count;
  const a = p?.phase + 0.22 + i * m.TURN + 0.12 * b.signed(p, k);
  const dir = m.radial(a);
  const side = m.radial(a + 1.570796);
  const height = 0.79 + 0.204 * t;
  const root = center(height);
  const at = L.add(L.add(root, L.mul(dir, 0.138 - 0.078 * t)), L.mul(m.UP, 0.054 + 0.133 * t));
  const vigor = 0.93 + 0.13 * b.draw(p, k + 1);
  const length = vigor * (0.401 + 0.098 * Math.sin(Math.PI * t) - 0.26 * t ** 4);
  const rise = vigor * (-0.336 + 0.624 * t);
  const arch = 0.124 - 0.048 * p?.dry - 0.087 * t ** 3 + 0.018 * b.signed(p, k + 2);
  const curve = 0.063 * b.signed(p, k + 3);
  const path = (v) =>
    L.add(
      L.add(L.add(at, L.mul(dir, length * v * (1.24 - 0.24 * v))), L.mul(m.UP, rise * v + 4 * arch * v * (1 - v))),
      L.mul(side, curve * v * v)
    );
  const green = L.mul(b.varied(p, k + 4, L.mul(p?.base, [0.78, 0.77, 0.91]), 0.46), 0.69 + 0.51 * t);
  const mid = b.mix(p?.base, p?.accent, 0.51 + 0.26 * t);
  const petiole = b.sweep(
    p,
    (u) => L.add(b.mix(root, at, u), L.mul(m.UP, 0.013 * u * (1 - u))),
    (u) => 0.0135 - 0.0083 * u,
    mid,
    {
      rows: 7,
      cols: 10,
      paint: (u, theta, c, pt) => L.mul(c, 0.79 + 0.24 * Math.sin(theta) + 0.11 * u),
    }
  );
  const rib = b.sweep(p, path, (v) => 0.0053 * (1 - 0.932 * v), mid, {
    rows: L.truthy(p?.close) ? 44 : 28,
    cols: 7,
    minRows: 8,
    tile: 0,
  });
  const q = {
    age: t,
    dir,
    side,
    path,
    a,
    green,
    tear: (0.256 + 0.41 * p?.dry) * (1 - t),
    width: p?.m?.width * 0.64 * vigor * (1 - 0.37 * t ** 4),
  };
  const panels = (() => {
    const items = [];
    for (const sign of [-1, 1] ?? []) {
      const count = t > 0.76 ? 0 : Math.trunc((1 - t) * 4 + 1.55 * b.draw(p, k + 9 + sign));
      const cuts = [
        0.0,
        ...(() => {
          const items = [];
          for (let j = 1, jEnd = count; j <= jEnd; j++) {
            if (!(count > 0)) continue;
            items.push((j + 0.29 * b.signed(p, k + 21 + sign * 7 + j)) / (count + 1));
          }
          return items;
        })(),
        1.0,
      ];
      for (const partValue of L.range(0, count).map((l) => panel(p, q, sign, cuts?.[l], cuts?.[l + 1]))) items.push(partValue);
    }
    return items;
  })();
  return [collar(p, a, height, at, mid), petiole, rib, ...panels];
}

export function geometry(p) {
  const dry = life.dry(p);
  const shoot = {
    ...p,
    base: b.mix(p?.base, [0.295, 0.147, 0.028], dry * 0.74),
    accent: b.mix(p?.accent, [0.44, 0.25, 0.053], dry),
    dry,
  };
  const leaves = [
    ...trunk(shoot),
    ...(() => {
      const items = [];
      for (let i = 0, iEnd = p?.m?.count - 1; i <= iEnd; i++) {
        for (const partValue of leaf(shoot, i)) items.push(partValue);
      }
      return items;
    })(),
  ];
  if (p?.bloomStage == null) {
    return b.finish(p, leaves);
  }
  const bunch = flowers.bunch(p, center(1.0));
  const grids = [...leaves, ...bunch];
  const frame = b.frame(p, leaves);
  const model = b.finish(p, grids, frame);
  const start = L.sum(leaves.map((g) => 6 * g?.rows * g?.cols));
  const mesh = model?.foliage;
  const begin = L.sum(leaves.map((g) => L.len(g?.points))) + L.len(bunch?.[0]?.points);
  const coords = mesh?.positions;
  const bounds = L.range(0, 2).map((axis) => L.range(begin, L.idiv(L.len(coords), 3) - 1).map((i) => coords?.[3 * i + axis]));
  const origin = bounds.map((v) => (L.min(v) + L.max(v)) * 0.5);
  const span = L.max(bounds.map((v) => L.max(v) - L.min(v)));
  return {
    ...model,
    structure: {
      ...model?.structure,
      detail: {
        organFocus: [...origin, 0.57 * span, 0.72, 0.068, 0.86],
        organRange: [start, L.len(mesh?.indices) - start],
      },
    },
  };
}
