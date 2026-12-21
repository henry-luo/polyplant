// Port of plant/papaya.ls.
// Carica papaya. The trunk, petioles and axils share one stem axis.
// As in orchard.ls, coordinates are in mm until the Plant2 bridge.
import * as L from '../lambda/core.js';
import * as g from '../flora/geometry.js';
import * as p from '../flora/petals.js';
import * as life from '../botany/reproduction.js';
import * as m from '../botany/mesh.js';

const TURN = m.TURN;

const UP = m.UP;

const OLIVE = [0.39, 0.51, 0.19];

const LIME = [0.62, 0.71, 0.28];

function axis(h, t) {
  return [h * 0.012 * Math.sin(5 * t), t * h, h * 0.007 * Math.sin(7 * t)];
}

function radius(t) {
  return 94 - 34 * t + 48 * Math.exp(-20 * t) - 17 * t ** 16;
}

function trunk(h) {
  return g.grid(
    60,
    28,
    true,
    (() => {
      const items = [];
      for (let i = 0, iEnd = 60; i <= iEnd; i++) {
        for (let j = 0, jEnd = 27; j <= jEnd; j++) {
          const t = i / 60;
          const a = (-g.TAU * j) / 28;
          const stripe = Math.cos(a * 7 + 3 * t);
          const blot = Math.sin(a * 5 + 17 * t) * Math.cos(77 * t - 3 * a);
          const r = radius(t) * (1 + 0.014 * stripe + 0.08 * (1 - t) ** 13 * Math.cos(5 * a + t)) * (1 - 0.99 * t ** 200);
          const c = p.mix([0.54, 0.49, 0.384], [0.44, 0.61, 0.195], t * t);
          items.push(g.vertex(L.add(axis(h, t), g.radial(a, r, 0)), L.mul(c, 0.84 + 0.14 * t + 0.041 * stripe + 0.078 * blot)));
        }
      }
      return items;
    })()
  );
}
// Old petiole bases leave broad shield-shaped marks wrapped onto the stem.

function scar(h, t, a) {
  const color = p.mix([0.45, 0.366, 0.268], [0.63, 0.58, 0.348], t);
  const rim = [-6, 4.3, 2.9, 1.8, 2.4, 5, -6];
  return g.grid(
    6,
    14,
    false,
    (() => {
      const items = [];
      for (let i = 0, iEnd = 6; i <= iEnd; i++) {
        for (let j = 0, jEnd = 14; j <= jEnd; j++) {
          const x = j / 7 - 1;
          const v = i / 6;
          const y = (v - 0.55) * (50 - 39 * x * x) + 9 * x * x - 3 * Math.cos(x * 5) * v;
          const u = t + y / h;
          const edge = Math.abs(x) ** 6;
          const lip = L.inn(i, [1, 5]) ? 1.0 : edge;
          const r = radius(u) + rim?.[i] - 9 * edge ** 2;
          const c = L.mul(color, 0.7 + 0.32 * lip + 0.18 * v + 0.09 * Math.cos(x * 16));
          items.push(g.vertex(L.add(axis(h, u), g.radial(a - 0.81 * x, r, 0)), c));
        }
      }
      return items;
    })()
  );
}
// One continuous blade. Adjacent sectors share their basal edges. Each
// transverse row follows a lateral vein, sweeping toward the tip even
// where the margin doubles back. Width samples alternate forks and cuts.
const WIDTH = [
  0.13, 0.161, 0.221, 0.186, 0.146, 0.115, 0.185, 0.242, 0.219, 0.305, 0.198, 0.134, 0.108, 0.185, 0.211, 0.126, 0.084, 0.105,
  0.048, 0.028, 0.001,
];

function lobe(q, age, l, half) {
  const a = l * 2 * half;
  const k = q?.seed + age * 91 + l * 41;
  const baseWidth = Math.tan(half);
  const length = [449, 424, 362, 284, 223]?.[Math.abs(l)] * (0.94 + 0.114 * g.random(k));
  const dir = g.radial(a, 1, 0);
  const side = g.radial(a + 1.570796, 1, 0);
  const lift = 0.05 + 0.13 * g.random(k + 7) + age * 0.033;
  const sag = 0.412 - 0.085 * age + 0.073 * Math.sin(k);
  const green = L.mul(L.mul(q?.green, [0.94, 1.0, 1.43]), 0.83 + 0.057 * age + 0.13 * g.random(k + 3));
  const base = 109.0;
  const span = length - base;
  const sections = (() => {
    const items = [];
    for (let i = 0, iEnd = 48; i <= iEnd; i++) {
      const t = L.max(0.0, (i - 3) / 45);
      const s = 20 * t;
      const j = L.min(19, Math.trunc(s));
      const w = WIDTH?.[j] + (WIDTH?.[j + 1] - WIDTH?.[j]) * (s - j);
      const r = i <= 3 ? 0.5 + ((base - 0.5) * i) / 3 : base + span * t;
      items.push({
        t,
        r,
        w: i <= 3 ? r * baseWidth : w * span + (base * baseWidth - WIDTH?.[0] * span) * (1 - t) ** 9,
        vein: L.inn(i, [7, 18, 23, 34, 41]) ? 1.0 : 0.0,
      });
    }
    return items;
  })();
  return g.grid(
    48,
    12,
    false,
    (() => {
      const items = [];
      for (const v of sections ?? []) {
        for (let j = -6, jEnd = 6; j <= jEnd; j++) {
          const t = v?.t;
          const r = v?.r;
          const s = j / 6;
          const x = s * (0.136 + 0.864 * s * s);
          const u = Math.abs(x);
          const flare = L.min(1.0, 11 * t);
          const w = v?.w * (1 + flare * (0.114 * Math.sin(k + 14 * t + 1.73 * x) + 0.07 * Math.sin(29 * t + k - x)));
          const z = r + u * w * flare * (0.65 + 0.14 * t + 0.086 * Math.cos(k + x) - 0.47 * t ** 6);
          const drift = span * 0.039 * Math.sin(6 * t + k) * t;
          const clearance = baseWidth * (r + 0.59 * w * flare) * (1 - 0.06 * flare) - Math.abs(drift);
          const lateral = L.min(w, clearance) * x + drift;
          const fold = Math.sin(4 * t + k) * x * 0.21 - 0.35 * u * u + 0.128 * Math.cos(19 * t + x * 3 + k) * u;
          const rib = j === 0 ? 1.0 : Math.abs(j) === 1 ? 0.53 : 0.0;
          const y = 0.086 * r + t * z * (lift - sag * t) + flare * (w * fold + 3.8 * v?.vein * u) + 1.34 * rib * (1 - t);
          const surface = L.mul(green, 0.83 + 0.17 * t + 0.08 * u + 0.087 * Math.sin(t * 15 + k + 1.2 * x) + 0.084 * v?.vein);
          const tint = p.mix(surface, LIME, 0.79 * rib * (1 - 0.73 * t) + 0.29 * v?.vein * (1 - 0.63 * u));
          items.push(g.vertex(L.add(L.add(L.mul(dir, z), L.mul(side, lateral)), L.mul(UP, y)), tint));
        }
      }
      return items;
    })()
  );
}

function petiole(q, h, i) {
  const t = (i + 0.5) / q?.branches;
  const k = q?.seed + i * 37;
  const a = 1.56 + TURN * i + 0.109 * Math.sin(k);
  const dir = g.radial(a, 1, 0);
  const across = g.radial(a + 1.5708, 1, 0);
  const start = L.add(axis(h, 0.936 + 0.059 * t), L.mul(dir, 29));
  const reach = (843 + 55 * Math.sin(t * 5.7) - 756 * t ** 2.04) * (0.94 + 0.15 * g.random(k));
  const rise = -120 + 704 * Math.sin(t * 1.38) + 110 * t ** 5 + 76 * (1 - t) * (g.random(k + 5) - 0.5);
  const path = (() => {
    const items = [];
    for (let j = 0, jEnd = 12; j <= jEnd; j++) {
      const u = j / 12;
      const arc = u * (1 - u);
      items.push(
        L.add(
          L.add(L.add(start, L.mul(dir, reach * (u - 0.16 * arc))), L.mul(UP, rise * u + (395 - 323 * t) * arc)),
          L.mul(across, 137 * arc * Math.sin(k))
        )
      );
    }
    return items;
  })();
  const stalk = g.stalk(
    path,
    (() => {
      const items = [];
      for (let j = 0, jEnd = 12; j <= jEnd; j++) {
        const u = j / 12;
        items.push((14.7 + 14 * (1 - u) ** 9 - 8 * u + 4 * u ** 10) * (1 - 0.3 * t ** 5));
      }
      return items;
    })(),
    10,
    p.mix(OLIVE, LIME, 0.27 * t),
    p.mix(LIME, OLIVE, 0.46 * t)
  );
  const size = (1.064 + 0.14 * Math.sin(t * 4.2) - 0.495 * t ** 6) * (0.9 + 0.17 * g.random(k + 9));
  const tilt = -0.38 + 0.64 * t + 0.61 * t ** 5 + 0.12 * Math.sin(k + 1);
  return {
    stalk,
    age: Math.trunc(t * 4),
    pose: g.pose(path?.[12], a + 0.149 * Math.cos(k), tilt, size * (1 - 0.48 * t ** 7), size, size),
  };
}
// Retain the same insertion through flowering, fruit set and drying.
// Upper, younger fruit are smaller and tilt out from the stem.

function female(q, h, i) {
  const t = i / 10;
  const k = q?.seed + 19 * i;
  const a = (i - 4) * TURN;
  const origin = axis(h, 0.73 + 0.0175 * i);
  const dir = g.radial(a, 1, 0);
  const root = L.add(origin, L.mul(dir, 48));
  const at = L.sub(L.add(origin, L.mul(dir, 141 - 28 * t + 6 * Math.sin(k))), L.mul(UP, 19));
  const fruit = q?.bloomStage > 100;
  const maturity = life.progress(q);
  const weight = L.min(1.0, maturity * 4);
  const angle = p.mix(1.31 + 0.16 * Math.sin(k), 2.941 - 0.23 * t + 0.062 * Math.sin(k), weight);
  const end = g.radial(a, Math.sin(angle), Math.cos(angle));
  const path = L.range(0, 8).map((j) =>
    g.cubic(root, L.add(L.add(root, L.mul(dir, 51)), L.mul(UP, 21)), L.sub(at, L.mul(end, 29)), at, j / 8)
  );
  const thickness = L.truthy(fruit) ? 0.41 + 0.59 * maturity : 0.28 + (0.13 * q?.bloomStage) / 100;
  const stalk = g.stalk(path, L.mul([12, 10, 8.3, 7.3, 7, 6.9, 7.2, 8, 10], thickness), 10, OLIVE, [0.25, 0.41, 0.098]);
  const size = (0.97 + 0.073 * g.random(k)) * (L.truthy(fruit) ? 1 - 0.29 * t * t : 1.0);
  return {
    at,
    a,
    axis: angle,
    scale: size,
    sex: 'female',
    stalk,
  };
}
// Modulate the linear colour after sampling, without duplicating meshes.

export function tints(q, sites) {
  const gain = life.progress(q) * (1 - life.dry(q));
  return (() => {
    const items = [];
    for (const [i, s] of (sites ?? []).entries()) {
      const x = i / (L.len(sites) - 1);
      const green = L.min(1.0, L.max(0.0, 1.84 * x - 0.18 + 0.069 * Math.sin(i * 3.8)));
      items.push(p.mix([1, 1, 1], [0.079, 0.56, 0.81], gain * green));
    }
    return items;
  })();
}
// Five pairs of lateral pedicels and a terminal flower on each panicle.

function panicle(q, h, i) {
  const a = L.mul(i, TURN);
  const k = L.add(q?.seed, L.mul(41, i));
  const origin = axis(h, L.add(0.81, L.mul(i, 0.019)));
  const arm = g.radial(a, 398 + 72 * g.random(k), 0);
  const path = (() => {
    const items = [];
    for (let j = 0, jEnd = 14; j <= jEnd; j++) {
      const u = L.div(j, 14);
      items.push(
        L.add(
          L.add(
            L.add(origin, L.mul(arm, L.add(u, L.mul(L.mul(0.73, u), L.sub(1, u))))),
            L.mul(UP, L.sub(L.mul(107, u), L.mul(L.mul(364, u), u)))
          ),
          g.radial(L.add(a, 1.57), 38 * Math.sin(L.mul(4, u)), 0)
        )
      );
    }
    return items;
  })();
  const stalk = g.stalk(
    path,
    L.range(0, 14).map((j) => L.sub(5.2, L.mul(0.27, j))),
    7,
    OLIVE,
    LIME
  );
  const sites = (() => {
    const items = [];
    for (let j = 0, jEnd = 10; j <= jEnd; j++) {
      const base = path?.[L.add(4, j)];
      const sign = j === 10 ? 0 : j % 2 === 0 ? 1 : -1;
      const d = L.add(a, L.mul(sign, 0.74 + 0.44 * g.random(L.add(k, j))));
      const angle = 1.12 + 0.77 * g.random(L.add(L.add(k, j), 1));
      const at = L.add(base, g.radial(d, 37 + 18 * g.random(L.add(L.add(k, j), 3)), -19 - 13 * Math.sin(L.add(k, j))));
      const end = g.radial(d, Math.sin(angle), Math.cos(angle));
      const pts = L.range(0, 4).map((l) =>
        g.cubic(base, L.sub(p.mix(base, at, 0.42), L.mul(UP, 8)), L.sub(at, L.mul(end, 15)), at, L.div(l, 4))
      );
      items.push({
        at,
        a: d,
        axis: angle,
        scale: 0.79 + 0.33 * g.random(L.add(k, L.mul(5, j))),
        sex: 'male',
        stalk: g.stalk(pts, [1.74, 1.38, 1.1, 1.05, 1.21], 6, OLIVE, LIME),
      });
    }
    return items;
  })();
  return {
    stalk,
    sites,
  };
}

export function tree(q) {
  const h = 2291.0;
  const scars = (() => {
    const items = [];
    for (let j = -32, jEnd = 10; j <= jEnd; j++) {
      const t = j < 0 ? 0.716 + 0.021 * j : 0.716 + 0.0175 * j;
      items.push(scar(h, t, (j - 4) * TURN));
    }
    return items;
  })();
  const stalks = L.range(0, q?.branches - 1).map((i) => petiole(q, h, i));
  const leaves = (() => {
    const items = [];
    for (let age = 0, ageEnd = 3; age <= ageEnd; age++) {
      const poses = (() => {
        const items = [];
        for (const s of stalks ?? []) {
          if (s?.age !== age) continue;
          items.push(s?.pose);
        }
        return items;
      })();
      if (!(L.len(poses) > 0)) continue;
      const pairs = L.inn(age, [1, 2]) ? 4 : 3;
      const half = 2.94 / (2 * pairs + 1);
      items.push(p.group('leaf-palmate', g.merge(L.range(-pairs, pairs).map((i) => lobe(q, age, i, half))), poses));
    }
    return items;
  })();
  const male = q?.sex === 'male';
  const sprays = L.truthy(male) && q?.bloomStage <= 100 ? L.range(0, 5).map((i) => panicle(q, h, i)) : [];
  return {
    stems: [trunk(h), ...scars, ...stalks.map((s) => s?.stalk), ...sprays.map((s) => s?.stalk)],
    extra: leaves,
    leaves: [],
    sites: L.truthy(male)
      ? (() => {
          const items = [];
          for (const s of sprays ?? []) {
            for (const partValue of s?.sites) items.push(partValue);
          }
          return items;
        })()
      : L.range(0, 10).map((i) => female(q, h, i)),
  };
}
