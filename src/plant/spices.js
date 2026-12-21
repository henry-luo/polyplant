// Port of plant/spices.ls.
// Spices & Aromatics. Grow axes and flower sites in millimetres. The Flora
// bridge converts the complete specimen to the requested height in metres.
import * as L from '../lambda/core.js';
import { parseHex } from '../botany/mesh.js';
import * as g from '../flora/geometry.js';
import * as p from '../flora/petals.js';
import * as b from '../flora/florist_bloom.js';
import * as flowers from '../flora/spice_bloom.js';
import * as bridge from '../flora/plant_bridge.js';
import * as life from '../botany/reproduction.js';
import * as leaves from './spice_leaves.js';
import * as storage from './spice_storage.js';

const TURN = 2.39996323;

const UP = [0.0, 1.0, 0.0];

const WOOD = [0.36, 0.25, 0.163];

function stem(s, path, r, w, wood = false) {
  const n = L.len(path) - 1;
  const tint = L.truthy(wood)
    ? WOOD
    : L.inn(s?.form, ['shiso', 'tulsi', 'laksa', 'galangal'])
      ? [0.49, 0.23, 0.24]
      : p.mix(s?.green, s?.rib, 0.44);
  return g.stalk(
    path,
    L.range(0, n).map((i) => r + ((w - r) * i) / n),
    r >= 7 ? 10 : 5,
    tint,
    L.truthy(wood) ? p.mix(WOOD, s?.green, 0.47) : s?.green
  );
}

function site(s, base, a, span, h, pitch, axis, k) {
  const at = L.add(base, g.radial(a, span, h));
  const w = s?.form === 'saffron' ? 2.6 : L.max(0.23, L.min(3.3, s?.diameter * 0.041 + s?.r * 0.047));
  return {
    at,
    a,
    pitch,
    axis,
    key: k,
    size: 0.84 + 0.29 * g.random(k),
    stalk: stem(s, [base, L.add(L.mul(L.add(base, at), 0.5), L.mul(UP, 0.17 * span)), at], 1.18 * w, w),
  };
}
// The small compound umbels branch twice. The other inflorescences form
// racemes, short terminal panicles or whorls on the same stem grid.

function cluster(s, pt, a, k) {
  const f = s?.form;
  const umbel = s?.shoot === 'umbel';
  const mint = s?.shoot === 'mint';
  const tree = s?.shoot === 'tree';
  const count0 = L.truthy(umbel) ? 6 : f === 'sumac' || f === 'nigella' ? 1 : L.truthy(mint) ? 12 : L.truthy(tree) ? 6 : 10;
  const l = L.truthy(umbel) || count0 === 1 ? 0 : L.truthy(tree) ? 49 : L.truthy(mint) ? (f === 'marjoram' ? 25 : 91) : 124;
  const path = (() => {
    const items = [];
    for (let i = 0, iEnd = count0; i <= iEnd; i++) {
      const u = i / count0;
      items.push(L.add(pt, g.radial(a, 0.24 * l * u * u, l * u)));
    }
    return items;
  })();
  const axis = l > 0 ? [stem(s, path, L.truthy(tree) ? 2.1 : 1.16, 0.46)] : [];
  const stalks = !L.truthy(umbel)
    ? []
    : (() => {
        const items = [];
        for (let i = 0, iEnd = count0 - 1; i <= iEnd; i++) {
          const u = i / count0;
          const angle = i * TURN + a;
          items.push(L.add(pt, g.radial(angle, 33 * Math.sqrt(u), 23 + 15 * (1 - u))));
        }
        return items;
      })();
  const whorl = L.truthy(mint) && L.inn(f, ['tulsi', 'shiso', 'savory', 'balm']);
  const sites = L.truthy(umbel)
    ? (() => {
        const items = [];
        for (const [i, top] of (stalks ?? []).entries()) {
          for (let j = 0, jEnd = 4; j <= jEnd; j++) {
            const t = j / 5;
            items.push(site(s, top, j * TURN + i, 7 * Math.sqrt(t), 7 - 3 * t, t * 0.88, t * 0.69, k + i * 37 + j));
          }
        }
        return items;
      })()
    : (() => {
        const items = [];
        for (let i = 0, iEnd = count0 - 1; i <= iEnd; i++) {
          for (let j = 0, jEnd = L.truthy(whorl) ? 2 : 0; j <= jEnd; j++) {
            const u = i / count0;
            const angle = i * TURN + a + 2.094 * j;
            const top = path?.[i];
            const extent = count0 === 1 ? 2 : L.truthy(tree) ? 31 : L.truthy(mint) ? 6 : 22;
            const pitch = count0 === 1 ? 0.12 : L.truthy(mint) ? 1.19 : 0.66 + 0.52 * (1 - u);
            const axis0 =
              s?.fruit === 'silique'
                ? f === 'black'
                  ? 0.17
                  : 0.78
                : L.truthy(tree) && f !== 'sumac' && f !== 'clove'
                  ? 2.24
                  : pitch;
            items.push(site(s, top, angle, extent * (1 - 0.56 * u), L.truthy(mint) ? 3 : 18, pitch, axis0, k + 39 * i + j));
          }
        }
        return items;
      })();
  return {
    stems: [...axis, ...stalks.map((q) => stem(s, [pt, q], 0.83, 0.42))],
    sites,
  };
}

function rosette(s) {
  const f = s?.form;
  const n = s?.branches;
  const fan = s?.shoot === 'fan';
  const corm = s?.shoot === 'corm';
  const bases =
    L.truthy(fan) || L.truthy(corm)
      ? L.range(0, n - 1).map((i) => g.radial(i * TURN, (L.truthy(fan) ? 71 : 21) * Math.sqrt(i), 0))
      : [p.ZERO];
  const stalks = (() => {
    const items = [];
    for (const [i, base] of (bases ?? []).entries()) {
      const length = L.truthy(fan) ? 147 + 216 * g.random(i) : 15;
      items.push(
        (() => {
          const items = [];
          for (let j = 0, jEnd = 12; j <= jEnd; j++) {
            const t = j / 12;
            items.push(L.add(base, g.radial(i * TURN, length * 0.23 * t * t, length * t)));
          }
          return items;
        })()
      );
    }
    return items;
  })();
  const count0 = L.truthy(corm) ? 7 : L.truthy(fan) ? 13 : n;
  const nodes = (() => {
    const items = [];
    for (const [i, path] of (stalks ?? []).entries()) {
      for (let j = 0, jEnd = count0 - 1; j <= jEnd; j++) {
        const t = j / count0;
        const k = s?.seed + 89 * i + j;
        const angle = TURN * j + 0.81 * i + 0.14 * Math.sin(k);
        const lift = L.truthy(corm) ? 1.07 + 0.44 * t : L.truthy(fan) ? 0.58 + 0.93 * t : 0.42 + 0.99 * t;
        const size = (L.truthy(fan) ? 1 - 0.36 * t * t : 1 - 0.25 * t ** 3) * (0.82 + 0.26 * g.random(k));
        items.push(leaves.node(s, path?.[Math.trunc(12 * t)], angle, lift, size, k));
      }
    }
    return items;
  })();
  const bloom =
    L.truthy(fan) || L.truthy(corm) || s?.bloomStage === 0
      ? []
      : (() => {
          const items = [];
          for (let j = 0, jEnd = 2; j <= jEnd; j++) {
            const a = TURN * j;
            const top = g.radial(a, 94, (f === 'horse' ? 493 : 327) - 21 * j);
            const head = cluster(s, top, a, s?.seed + j * 9);
            items.push({
              stems: [stem(s, [p.ZERO, L.mul(top, 0.53), top], 3.1, 1.12), ...head?.stems],
              sites: head?.sites,
            });
          }
          return items;
        })();
  return {
    stems: [
      ...stalks.map((path) => stem(s, path, L.truthy(fan) ? 21 : 6, L.truthy(fan) ? 12 : 4)),
      ...(() => {
        const items = [];
        for (const q of bloom ?? []) {
          for (const partValue of q?.stems) items.push(partValue);
        }
        return items;
      })(),
    ],
    nodes,
    extra: L.truthy(fan) ? [] : storage.groups(s, bases),
    sites: L.truthy(corm)
      ? (() => {
          const items = [];
          for (const [i, pt] of (bases ?? []).entries()) {
            items.push(site(s, pt, i * TURN, 10, 46 + 28 * g.random(i), 0.21, 0.0, s?.seed + i));
          }
          return items;
        })()
      : (() => {
          const items = [];
          for (const q of bloom ?? []) {
            for (const partValue of q?.sites) items.push(partValue);
          }
          return items;
        })(),
  };
}

function canes(s) {
  const f = s?.form;
  const low = L.inn(f, ['turmeric', 'finger']);
  const ground = L.inn(f, ['cardamom', 'blackcard']);
  const n = L.truthy(low) ? 5 : f === 'ginger' ? 14 : 10;
  const bases = L.range(0, s?.branches - 1).map((i) => g.radial(i * TURN, 27 * Math.sqrt(i), 0));
  const paths = (() => {
    const items = [];
    for (const [i, base] of (bases ?? []).entries()) {
      const h = s?.nominal * (L.truthy(low) ? 293 : 758) * (1 - (0.3 * i) / s?.branches);
      items.push(
        (() => {
          const items = [];
          for (let j = 0, jEnd = n; j <= jEnd; j++) {
            const t = j / n;
            items.push(L.add(base, g.radial(i * TURN, 0.22 * h * t * t, h * t)));
          }
          return items;
        })()
      );
    }
    return items;
  })();
  const nodes = (() => {
    const items = [];
    for (const [i, path] of (paths ?? []).entries()) {
      for (let j = 1, jEnd = n; j <= jEnd; j++) {
        const k = s?.seed + 157 * i + 21 * j;
        const t = j / n;
        const a = i * TURN + 3.14159 * j + 0.22 * Math.sin(k);
        const tilt = (L.truthy(low) ? 0.41 : 0.14) + 0.78 * t + 0.13 * Math.sin(k);
        items.push(leaves.node(s, path?.[j], a, tilt, (0.83 + 0.29 * g.random(k)) * (1 - 0.25 * t ** 4), k));
      }
    }
    return items;
  })();
  const sites =
    f === 'galangal'
      ? (() => {
          const items = [];
          for (const [i, path] of (paths ?? []).entries()) {
            for (let j = 0, jEnd = 6; j <= jEnd; j++) {
              const a = j * TURN + i;
              if (i % 2 !== 0) continue;
              items.push(site(s, L.add(path?.[n], L.mul(UP, 16 * j)), a, 32, 26, 0.87, 1.21, s?.seed + 71 * i + j));
            }
          }
          return items;
        })()
      : L.truthy(ground)
        ? (() => {
            const items = [];
            for (const [i, base] of (bases ?? []).entries()) {
              for (let j = 0, jEnd = f === 'cardamom' ? 5 : 0; j <= jEnd; j++) {
                const a = i * TURN + 0.21 * j;
                items.push(site(s, base, a, 115 + 38 * j, 13 + 29 * g.random(j + i), 0.68, 0.86, s?.seed + i * 31 + j));
              }
            }
            return items;
          })()
        : (() => {
            const items = [];
            for (const [i, path] of (paths ?? []).entries()) {
              const a = i * TURN;
              if (i % 2 !== 0) continue;
              items.push(
                site(
                  s,
                  L.truthy(low) ? path?.[n] : path?.[0],
                  a,
                  L.truthy(low) ? 17 : 134,
                  L.truthy(low) ? 53 : 246,
                  0.16,
                  0.21,
                  s?.seed + i
                )
              );
            }
            return items;
          })();
  return {
    nodes,
    sites,
    extra: storage.groups(s, bases),
    stems: [
      ...paths.map((path) => stem(s, path, L.truthy(low) ? 12 : 7, 3.3)),
      ...(f === 'galangal'
        ? (() => {
            const items = [];
            for (const [i, path] of (paths ?? []).entries()) {
              if (i % 2 !== 0) continue;
              items.push(stem(s, [path?.[n], L.add(path?.[n], L.mul(UP, 98))], 3, 1.9));
            }
            return items;
          })()
        : []),
    ],
  };
}

function shoot(s, i) {
  const f = s?.form;
  const vine = s?.shoot === 'vine';
  const mint = s?.shoot === 'mint';
  const sesame = f === 'sesame';
  const n = L.truthy(vine) ? 13 : L.truthy(sesame) ? 12 : L.truthy(mint) ? 8 : 6;
  const k = s?.seed + i * 217;
  const a = TURN * i + 0.28 * g.random(k);
  const length = s?.nominal * (L.truthy(vine) ? 907 : L.truthy(mint) ? 717 : s?.shoot === 'umbel' ? 784 : 773);
  const h = length * (1 - (0.35 * i) / s?.branches + 0.083 * Math.sin(k));
  const w = s?.span * (L.truthy(vine) ? 229 : 367) * Math.sqrt((i + 0.21) / s?.branches);
  const path = (() => {
    const items = [];
    for (let j = 0, jEnd = n; j <= jEnd; j++) {
      const t = j / n;
      items.push(
        L.add(
          g.radial(a + (L.truthy(vine) ? 0.63 * t : 0.32 * Math.sin(t * 3.14)), w * t * (1 + 0.37 * Math.sin(3.14 * t)), h * t),
          g.radial(a + 1.571, (L.truthy(vine) ? 37 : 7) * Math.sin(14 * t), 0)
        )
      );
    }
    return items;
  })();
  const whorl = f === 'verbena' ? 3 : (L.truthy(mint) && f !== 'laksa') || L.truthy(sesame) ? 2 : 1;
  const nodes = (() => {
    const items = [];
    for (let j = 1, jEnd = n; j <= jEnd; j++) {
      for (let m = 0, mEnd = whorl - 1; m <= mEnd; m++) {
        const t = j / n;
        const key = k + 23 * j + m;
        const angle = a + (whorl > 1 ? 1.57 : TURN) * j + (g.TAU * m) / whorl + 0.15 * Math.sin(key);
        const size = (0.91 + 0.26 * g.random(key)) * (1 - 0.37 * t ** 4);
        items.push(leaves.node(s, path?.[j], angle, 0.31 + 0.42 * t + 0.32 * Math.sin(key), size, key));
      }
    }
    return items;
  })();
  const lateral = L.truthy(vine) || L.truthy(sesame) || f === 'fenugreek';
  const head = L.truthy(lateral)
    ? {
        sites: (() => {
          const items = [];
          for (let j = 3, jEnd = n; j <= jEnd; j++) {
            const angle = a + TURN * j + 0.43;
            if (!((!L.truthy(vine) || j % 3 === 0) && (f !== 'fenugreek' || j % 2 === 0))) continue;
            items.push(
              site(
                s,
                path?.[j],
                angle,
                L.truthy(vine) ? 46 : 18,
                L.truthy(vine) ? 0 : 14,
                f === 'pepper' ? 2.73 : f === 'sesame' ? 1.94 : 0.89,
                L.inn(f, ['sesame', 'longpepper']) ? 0.33 : f === 'fenugreek' ? 1.44 : 2.91,
                k + j
              )
            );
          }
          return items;
        })(),
        stems: [],
      }
    : cluster(s, path?.[n], a, k);
  const roots = !L.truthy(vine)
    ? []
    : (() => {
        const items = [];
        for (let j = 2, jEnd = n; j <= jEnd; j++) {
          const pt = path?.[j];
          const u = a + j * TURN;
          items.push(
            g.stalk(
              [pt, L.add(pt, g.radial(u, 17, -7)), L.add(pt, g.radial(u, 34, -52 - 28 * g.random(j)))],
              [1.42, 0.81, 0.16],
              5,
              s?.rib,
              WOOD
            )
          );
        }
        return items;
      })();
  return {
    nodes,
    sites: head?.sites,
    stems: [stem(s, path, L.truthy(mint) ? 2.5 : 4.1, 1.12), ...roots, ...head?.stems],
  };
}

function branches(s) {
  const all_shoots = L.range(0, s?.branches - 1).map((i) => shoot(s, i));
  return {
    nodes: (() => {
      const items = [];
      for (const v of all_shoots ?? []) {
        for (const partValue of v?.nodes) items.push(partValue);
      }
      return items;
    })(),
    sites: (() => {
      const items = [];
      for (const v of all_shoots ?? []) {
        for (const partValue of v?.sites) items.push(partValue);
      }
      return items;
    })(),
    stems: (() => {
      const items = [];
      for (const v of all_shoots ?? []) {
        for (const partValue of v?.stems) items.push(partValue);
      }
      return items;
    })(),
    extra: [],
  };
}
// Fork the lateral shoots from rings on the parent axis. A shallow
// longitudinal relief and warm inner streaks distinguish cinnamon bark.

function trunk(s, path, h) {
  const cinnamon = s?.blade === 'three';
  const base = L.truthy(cinnamon) ? [0.52, 0.32, 0.19] : [0.37, 0.3, 0.21];
  return g.grid(
    20,
    32,
    true,
    (() => {
      const items = [];
      for (let i = 0, iEnd = 20; i <= iEnd; i++) {
        for (let j = 0, jEnd = 31; j <= jEnd; j++) {
          const t = i / 20;
          const a = (-g.TAU * j) / 32;
          const furrow = Math.cos(12 * a + 0.53 * Math.sin(9 * t + 2 * a));
          const r = h * (0.018 - 0.015 * t + 0.009 * (1 - t) ** 7);
          const sun = 0.88 + 0.14 * furrow + 0.18 * g.random(57 * i + j);
          const col = L.truthy(cinnamon) ? p.mix(base, [0.76, 0.38, 0.14], L.max(0.0, furrow) ** 3) : base;
          items.push(g.vertex(L.add(path?.[i], g.radial(a, r * (1 + 0.093 * furrow), 0)), b.paint(L.mul(col, sun))));
        }
      }
      return items;
    })()
  );
}

function crown(s) {
  const h = s?.nominal * 829;
  const n = s?.branches;
  const f = s?.form;
  const feather = s?.blade === 'pinnate';
  const opposite = L.inn(f, ['clove', 'allspice', 'cinnamon', 'cassia']);
  const forks = L.truthy(feather) ? 1 : 2;
  const steps = L.truthy(feather) ? 5 : L.truthy(opposite) ? 6 : 9;
  const path = (() => {
    const items = [];
    for (let i = 0, iEnd = 20; i <= iEnd; i++) {
      const t = i / 20;
      items.push(g.radial(s?.seed + 3 * t, h * 0.038 * Math.sin(4 * t), h * t));
    }
    return items;
  })();
  const limbs = (() => {
    const items = [];
    for (let i = 0, iEnd = n - 1; i <= iEnd; i++) {
      const u = i / n;
      const a = i * TURN + s?.seed;
      const base = path?.[4 + Math.trunc(15 * u)];
      const w = s?.span * 313 * (1 - 0.46 * u * u) * (0.86 + 0.24 * g.random(i + s?.seed));
      items.push(
        (() => {
          const items = [];
          for (let j = 0, jEnd = 6; j <= jEnd; j++) {
            const t = j / 6;
            items.push(
              L.add(base, g.radial(a + 0.12 * Math.sin(t * 5 + i), w * t, h * t * (0.34 - 0.18 * u - 0.109 * Math.sin(3 * t))))
            );
          }
          return items;
        })()
      );
    }
    return items;
  })();
  const shoots = (() => {
    const items = [];
    for (const [i, limb] of (limbs ?? []).entries()) {
      for (let j = 0, jEnd = 5; j <= jEnd; j++) {
        for (let v = 1, vEnd = forks; v <= vEnd; v++) {
          const at = limb?.[j + 1];
          const k = s?.seed + 71 * i + j * 319 + v * 433;
          const a = i * TURN + s?.seed + ((j + v) % 2 === 0 ? -1 : 1) * (0.52 + 1.23 * g.random(k));
          const w = 0.15 * h * (0.61 + 0.59 * g.random(k + 23));
          const rise = 0.14 + 1.23 * g.random(k + 8);
          const pts = (() => {
            const items = [];
            for (let z = 0, zEnd = steps; z <= zEnd; z++) {
              const t = z / steps;
              items.push(L.add(at, g.radial(a + 0.16 * t, w * t, w * t * (rise + 0.52 * t))));
            }
            return items;
          })();
          items.push({
            a,
            k,
            pts,
          });
        }
      }
    }
    return items;
  })();
  const nodes = (() => {
    const items = [];
    for (const q of shoots ?? []) {
      for (let j = 1, jEnd = steps; j <= jEnd; j++) {
        for (let m = 0, mEnd = L.truthy(opposite) ? 1 : 0; m <= mEnd; m++) {
          const k = q?.k + 57 * j + m;
          const a = q?.a + (L.truthy(opposite) ? j * 1.57 + 3.14 * m : j * TURN) + 0.27 * Math.sin(k);
          items.push(
            leaves.node(
              s,
              q?.pts?.[j],
              a,
              0.08 + (0.72 * j) / steps + 0.53 * Math.sin(k),
              (f === 'star' ? 1.38 : L.truthy(feather) ? 1.03 : 1.14) + 0.34 * g.random(k),
              k
            )
          );
        }
      }
    }
    return items;
  })();
  const heads = (() => {
    const items = [];
    for (const [i, q] of (shoots ?? []).entries()) {
      const at = q?.pts?.[steps];
      if (i % (3 * forks) !== 1) continue;
      items.push(
        L.inn(f, ['star', 'nutmeg', 'makrut'])
          ? {
              sites: [site(s, at, q?.a, 28, -18, f === 'nutmeg' ? 2.58 : 0.96, f === 'star' ? 0.74 : 2.92, q?.k)],
              stems: [],
            }
          : cluster(s, at, q?.a, q?.k)
      );
    }
    return items;
  })();
  return {
    stems: [
      trunk(s, path, h),
      ...limbs.map((limb) => stem(s, limb, 0.01 * h, 0.002 * h, true)),
      ...shoots.map((q) => stem(s, q?.pts, h * 0.0027, 1.17, true)),
      ...(() => {
        const items = [];
        for (const q of heads ?? []) {
          for (const partValue of q?.stems) items.push(partValue);
        }
        return items;
      })(),
    ],
    nodes,
    sites: (() => {
      const items = [];
      for (const q of heads ?? []) {
        for (const partValue of q?.sites) items.push(partValue);
      }
      return items;
    })(),
    extra: [],
  };
}

export function model(recipe, sp) {
  const data = sp?.specimen;
  const dry = life.dry(recipe);
  const s = {
    ...data,
    ...recipe,
    id: data?.form,
    nominal: sp?.height,
    dry,
    sex: L.or(recipe?.sex, 'bisexual'),
    opening: L.min(1.0, recipe?.bloomStage / 100),
    green: p.mix(L.slice(parseHex(recipe?.leaf), 0, 3), [0.48, 0.32, 0.12], 0.68 * dry),
    rib: L.slice(parseHex(data?.rib), 0, 3),
    color: L.slice(parseHex(recipe?.tips), 0, 3),
    petal: L.slice(parseHex(data?.petal), 0, 3),
  };
  const shape =
    s?.shoot === 'tree'
      ? crown(s)
      : s?.shoot === 'cane'
        ? canes(s)
        : L.inn(s?.shoot, ['root', 'fan', 'corm'])
          ? rosette(s)
          : branches(s);
  const sites =
    s?.bloomStage === 0 || (s?.bloomStage > 100 && (L.inn(s?.fruit, ['rhizome', 'corm']) || s?.sex === 'male'))
      ? []
      : shape?.sites;
  const stems = [...shape?.stems, ...(shape?.nodes).map((q) => q?.stem), ...sites.map((u) => u?.stalk)];
  return {
    settings: s,
    groups: [p.single('stem', g.merge(stems)), ...shape?.extra, ...leaves.groups(s, shape?.nodes), ...flowers.groups(s, sites)],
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
