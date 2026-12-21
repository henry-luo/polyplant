// Port of plant/marsh.ls.
// TreeGen nature/marsh.js. Jointed shoots, emergent stems and saltmarsh.
import * as L from '../lambda/core.js';
import * as b from '../botany/brush.js';
import * as m from '../botany/mesh.js';
import * as flora from '../flora/marsh.js';
import * as flower from '../flora/brush_bloom.js';

export const FORMS = ['pendula', 'papyrus', 'rush', 'horsetail', 'eryngium', 'glasswort', 'purslane', 'limonium'];

function jointed(p, root, dir, n, size, depth) {
  return (() => {
    const items = [];
    for (let j = 0, jEnd = n - 1; j <= jEnd; j++) {
      const start = L.add(root, L.mul(dir, 3.28 * size * j));
      const end = L.add(start, L.mul(dir, 3.28 * size));
      const c = b.mix(p?.base, p?.accent, (j / n) ** 2 * 0.98);
      for (const partValue of [
        b.sweep(
          p,
          (t) => b.mix(start, end, t),
          (t) => size * (0.7 + 0.37 * t + 0.156 * Math.sin(t * Math.PI) - 0.414 * t ** 7),
          c,
          {
            tile: 3,
            rows: 5,
            cols: L.truthy(p?.close) ? 9 : 6,
            fine: depth > 1,
          }
        ),
        ...(n >= 7 && j > 1 && j < n - 2 && j % 2 === 0
          ? (() => {
              const items = [];
              for (let i = 0, iEnd = 1; i <= iEnd; i++) {
                const d = m.radial(j * m.TURN + Math.PI * i, 0.535, 0.86);
                for (const partValue of jointed(p, start, m.unit(L.add(d, L.mul(dir, 0.76))), n - j - 1, size * 0.714, depth + 1))
                  items.push(partValue);
              }
              return items;
            })()
          : []),
      ])
        items.push(partValue);
    }
    return items;
  })();
}

function flowering(p, k, path, a, h) {
  const holly = p?.f === 'eryngium';
  const w = p?.w;
  const n = L.truthy(holly) ? 3 : 9;
  const leaves = (() => {
    const items = [];
    for (let j = 0, jEnd = 5; j <= jEnd; j++) {
      const t = j / 6;
      const pt = path(L.truthy(holly) ? 0.049 + t * 0.653 : 0.033 * t);
      const size = w * (L.truthy(holly) ? 3.07 : 4.8) * (1.02 - 0.46 * t);
      items.push(
        b.blade(p, k + j, pt, a + j * m.TURN, size, 0.21 * size, w, p?.base, {
          arch: size * 0.33,
          fold: L.truthy(holly) ? 0.47 : 0.18,
          ripple: 0.067,
          flare: L.truthy(holly) ? 0.14 : 0.74,
          rows: L.truthy(p?.close) ? 21 : 14,
          edge: (tLocal, x) => (L.truthy(holly) ? 0.81 + 0.58 * Math.abs(Math.cos(tLocal * Math.PI * 5)) ** 8 : 1.0),
          paint: (tLocal, x, c) => L.mul(c, 1 + 0.58 * Math.abs(x) ** 6),
        })
      );
    }
    return items;
  })();
  const heads = (() => {
    const items = [];
    for (let j = 0, jEnd = n - 1; j <= jEnd; j++) {
      const dir = a + j * m.TURN;
      const node = path(0.59 + (0.39 * j) / n);
      const z = k + 6 + j * (L.truthy(holly) ? 90 : 29);
      const tip = L.add(
        L.add(node, L.mul(m.radial(dir), j === 0 ? 0.003 : 0.14 + 0.09 * b.draw(p, z - 1))),
        L.mul(m.UP, j === 0 ? h * 0.44 : 0.11)
      );
      for (const partValue of [
        b.stem(p, node, tip, 0.0069, 0.0043, p?.base),
        ...(L.truthy(holly) ? flora.holly(p, z, tip, dir) : flora.lavender(p, z, tip, dir)),
      ])
        items.push(partValue);
    }
    return items;
  })();
  return [...leaves, ...heads];
}

function salt(p, i, a) {
  const pink = p?.f === 'purslane';
  const glass = p?.f === 'glasswort';
  const k = 1 + i * (L.truthy(glass) ? 2 : L.truthy(pink) ? (L.truthy(p?.close) ? 80 : 48) : p?.f === 'eryngium' ? 276 : 267);
  const q = Math.sqrt(i / p?.n);
  const h = (0.74 + 0.28 * b.draw(p, k)) * (1 - 0.28 * q);
  const path = (t) =>
    m.radial(
      a + 0.097 * Math.sin(i + t * 6),
      q * 0.193 + t * (L.truthy(pink) ? 1.09 : 0.59 * q),
      L.truthy(pink) ? 0.032 + t * 0.148 + 0.036 * Math.sin(9 * t) : t * h
    );
  if (L.truthy(glass)) {
    return jointed(
      p,
      m.radial(a, q * 0.193),
      m.unit(m.radial(a, q * 0.91, 1.0)),
      9 + Math.trunc(Math.floor(5 * b.draw(p, k + 1))),
      p?.w,
      0
    );
  } else {
    const stem = b.sweep(
      p,
      path,
      (t) => (L.truthy(pink) ? 0.021 : 0.014) * (1 - 0.58 * t),
      L.truthy(pink) ? m.linear('#aa4440') : p?.base,
      {
        rows: 11,
        cols: 6,
        minRows: 4,
      }
    );
    const head = !L.truthy(pink)
      ? flowering(p, k + 1, path, a, h)
      : [
          ...(() => {
            const items = [];
            for (let j = 0, jEnd = 10; j <= jEnd; j++) {
              for (const [s, sign] of ([-1, 1] ?? []).entries()) {
                const pt = path((j + 0.6) / 11);
                const dir = m.unit(m.radial(a + sign * 1.08, 0.76, 0.65));
                items.push(
                  b.bead(p, L.add(pt, L.mul(dir, 0.132)), p?.w, 0.147, b.varied(p, k + 1 + 2 * j + s, p?.base), {
                    axis: dir,
                    shape: (z, x) => 1 + 0.46 * z,
                    paint: (t, x, c, ptLocal) => b.mix(c, p?.accent, 0.47 * t ** 8),
                  })
                );
              }
            }
            return items;
          })(),
          ...flower.bloom(p, k + 23, path(1.0), 0.104, p?.accent, 5, 1, 0.48)?.parts,
        ];
    return [stem, ...head];
  }
}

function plume(p, k, a, at, j) {
  const d = a + j * m.TURN;
  const q = j / 86;
  const z = k + 4 * j + 3 * L.idiv(j + 3, 4);
  const size = p?.w * (1 - 0.65 * q) * (0.77 + 0.25 * b.draw(p, z));
  const rise = p?.w * (1.19 * q - 0.54);
  const curve = 0.05 * b.signed(p, z + 2);
  const leaf = b.blade(p, z + 3, at, d, size, rise, 0.0022, j % 3 === 0 ? p?.accent : p?.base, {
    arch: size * (0.23 + 0.21 * b.draw(p, z + 1)),
    curve,
    rows: L.truthy(p?.close) ? 12 : 8,
    cols: 2,
    minRows: 4,
    fine: j % 2 === 1,
  });
  const side = m.radial(d + Math.PI / 2);
  const end = L.add(L.add(L.add(at, L.mul(m.radial(d), size)), L.mul(m.UP, rise)), L.mul(side, curve));
  return [leaf, ...(j % 4 === 0 ? flora.papyrus(p, z + 4, end, d) : [])];
}
const SPURS = L.cumsum([0, ...L.range(1, 10).map((j) => 5 + (j % 4))]);

function horsetail(p, k, a, path, i) {
  const joints = (() => {
    const items = [];
    for (let j = 1, jEnd = 10; j <= jEnd; j++) {
      const t = j / 11;
      const pt = path(t);
      const n = L.truthy(p?.m?.unbranched) ? 0 : 5 + (j % 4);
      for (const partValue of [
        b.stem(p, pt, path(t + 0.018), p?.w * 1.34, p?.w * 1.21, p?.accent, {
          cols: 8,
        }),
        ...(() => {
          const items = [];
          for (const s of (n === 0 ? [] : L.range(0, n - 1)) ?? []) {
            const d = (b.TAU * s) / n + 0.36 * j + a;
            const z = k + 2 * (SPURS?.[j - 1] + s);
            const tip = L.add(
              L.add(pt, L.mul(m.radial(d), (0.127 + 0.037 * b.signed(p, z)) * (1 - 0.7 * t))),
              L.mul(m.UP, 0.102 + 0.072 * b.draw(p, z + 1))
            );
            items.push(
              b.stem(p, pt, tip, p?.w * 0.35, p?.w * 0.049, p?.base, {
                cols: 4,
              })
            );
          }
          return items;
        })(),
      ])
        items.push(partValue);
    }
    return items;
  })();
  return [...joints, ...(i % 2 === 0 ? flora.cone(p, path(1.0)) : [])];
}

function marsh(p, i, a) {
  const sedge = p?.f === 'pendula';
  const papyrus = p?.f === 'papyrus';
  const rush = p?.f === 'rush';
  const k =
    1 +
    (L.truthy(rush)
      ? i * 2 + L.idiv(i + 2, 3) * 27
      : L.truthy(sedge)
        ? i * 22
        : L.truthy(papyrus)
          ? i * 416
          : i * (2 + 2 * SPURS?.[10]));
  const q = Math.sqrt((i + 0.5) / p?.n);
  const h = (0.78 + 0.28 * b.draw(p, k)) * (1 - (L.truthy(rush) ? 0.35 : 0.21) * q);
  const foot = m.radial(a, q * (L.truthy(rush) ? 0.114 : p?.f === 'horsetail' ? 0.32 : 0.177));
  const path = (t) =>
    L.add(
      L.add(
        foot,
        L.mul(
          m.radial(a),
          q * t * t * (p?.m?.culmArch != null ? p?.m?.culmArch : L.truthy(sedge) ? 0.572 : L.truthy(papyrus) ? 0.374 : 0.234)
        )
      ),
      L.mul(m.UP, h * t * (1 - (p?.m?.culmArch != null ? p?.m?.culmArch : L.truthy(sedge) ? 0.53 : 0.092) * t ** 5))
    );
  const r = L.truthy(papyrus) ? 0.0091 : L.truthy(sedge) ? 0.005 : p?.w;
  const stem = b.sweep(p, path, (t) => r * (1 - (L.truthy(rush) ? 0.99 * t ** 5 : 0.45 * t)), b.varied(p, k + 1, p?.base), {
    rows: L.truthy(p?.close) ? 19 : 12,
    cols: L.truthy(p?.close) ? 8 : 5,
    minRows: 4,
    paint: (t, x, c, pt) => L.mul(c, 0.58 + t * 0.52 + 0.093 * Math.cos(4 * x)),
  });
  const at = path(1.0);
  const head = L.truthy(papyrus)
    ? [
        ...(() => {
          const items = [];
          for (let j = 0, jEnd = 85; j <= jEnd; j++) {
            for (const partValue of plume(p, k + 2, a, at, j)) items.push(partValue);
          }
          return items;
        })(),
        ...L.range(0, 3).map((j) =>
          b.blade(p, k + 412 + j, at, a + j * 1.57, p?.w, -0.25, 0.014, p?.base, {
            arch: 0.071,
            flare: -0.56,
          })
        ),
      ]
    : L.truthy(sedge)
      ? [
          ...(() => {
            const items = [];
            for (let j = 0, jEnd = 9; j <= jEnd; j++) {
              const t = j / 10;
              const z = k + 2 + 2 * j;
              items.push(
                b.blade(p, z + 1, foot, a + j * m.TURN, 0.64 - 0.31 * t, 0.26 * t + 0.1, p?.w, p?.base, {
                  arch: 0.21 + 0.22 * t,
                  twist: b.signed(p, z) * 0.48,
                  fold: 0.73,
                  rows: L.truthy(p?.close) ? 18 : 11,
                })
              );
            }
            return items;
          })(),
          ...(() => {
            const items = [];
            for (let j = 0, jEnd = 4; j <= jEnd; j++) {
              for (const partValue of flora.spike(p, path(0.672 + j * 0.081), a + j * m.TURN)) items.push(partValue);
            }
            return items;
          })(),
        ]
      : !L.truthy(rush)
        ? horsetail(p, k + 2, a, path, i)
        : i % 3 === 0
          ? flora.rush(p, k + 2, path(0.73), a)
          : [];
  return [stem, ...head];
}

export function grow(settings) {
  const p = {
    ...settings,
    f: settings?.m?.form,
    w: settings?.m?.width,
    n: settings?.m?.count,
  };
  return (() => {
    const items = [];
    for (let i = 0, iEnd = p?.n - 1; i <= iEnd; i++) {
      const a = p?.phase + i * m.TURN;
      for (const partValue of L.inn(p?.f, ['pendula', 'papyrus', 'rush', 'horsetail']) ? marsh(p, i, a) : salt(p, i, a))
        items.push(partValue);
    }
    return items;
  })();
}
