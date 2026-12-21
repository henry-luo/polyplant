// Port of plant/spice_leaves.ls.
// Millimetres, +Z along a blade. One curved grid carries both faces,
// lateral veins and the rib. Compound foliage has a separate rachis.
import * as L from '../lambda/core.js';
import * as g from '../flora/geometry.js';
import * as p from '../flora/petals.js';
import * as b from '../flora/florist_bloom.js';
import * as greens from './kitchen_leaves.js';

function blade(s, k) {
  const f = s?.form;
  const shape = s?.blade;
  const strap = L.inn(shape, ['rush', 'strap']);
  const heart = L.inn(shape, ['heart', 'kidney']);
  const tooth = L.inn(shape, ['frill', 'serrate', 'crinkle', 'kidney']);
  const parallel = ['cane', 'corm', 'fan'].includes(s?.shoot) || f === 'vanilla';
  const rows =
    L.truthy(tooth) || shape === 'lobed' ? 42 : L.truthy(strap) || s?.shoot === 'cane' ? 28 : s?.shoot === 'tree' ? 10 : 18;
  const cols = L.truthy(heart) || L.truthy(tooth) ? 16 : shape === 'three' ? 12 : L.truthy(strap) ? 6 : 8;
  const sag = shape === 'strap' ? 0.76 : shape === 'rush' ? 0.27 : s?.shoot === 'cane' ? 0.39 : 0.23;
  const bend = sag * (0.71 + g.random(k) * 0.47);
  const tone = L.mul(s?.green, 0.87 + 0.16 * g.random(k + 92));
  return g.grid(
    rows,
    cols,
    false,
    (() => {
      const items = [];
      for (let i = 0, iEnd = rows; i <= iEnd; i++) {
        for (let j = 0, jEnd = cols; j <= jEnd; j++) {
          const t = i / rows;
          const x = (2 * j) / cols - 1;
          const u = Math.abs(x);
          const arc = Math.sin(3.14159 * t);
          const wave = Math.sin(8 * t + k);
          const teeth = L.truthy(tooth)
            ? 0.078 * Math.cos(96 * t + 2 * x) + 0.052 * Math.sin(54 * t + k)
            : shape === 'lobed'
              ? -0.56 * L.max(0.0, Math.cos(22 * t + 0.26 * x)) ** 4 * (1 - t * t)
              : 0.0;
          const w = L.truthy(strap)
            ? 1 - 0.99 * t ** 4
            : shape === 'double'
              ? 0.014 + Math.abs(Math.sin(6.283 * t ** 0.8)) ** 0.64 * (0.59 + 0.52 * t)
              : L.truthy(heart)
                ? arc ** 0.58 * (1.42 - 0.98 * t) + 0.21 * (1 - t) ** 4
                : shape === 'round'
                  ? arc ** 0.49
                  : shape === 'lobed'
                    ? arc ** 0.57 * (0.52 + 0.83 * t)
                    : arc ** (shape === 'lance' ? 0.84 : 0.64) * (1.14 - 0.29 * t);
          const half = (w + 0.005) * (1 + teeth + 0.044 * x * wave);
          const d = u * half;
          const fan = L.truthy(heart) ? 1.91 : L.truthy(parallel) ? 0.94 : 0.59;
          const rib = L.truthy(strap)
            ? Math.cos(14 * x)
            : Math.cos(6.283 * ((L.truthy(parallel) ? 10 : 6) * t - fan * d - 0.25 * d * d));
          const line = shape === 'three' ? L.max(0.0, 1 - 11 * Math.abs(u - 0.53 * arc ** 0.34)) : 0.0;
          const pigment =
            j * 2 === cols
              ? (shape === 'rush' ? 0.95 : 0.58) * (1 - 0.57 * t)
              : 0.59 * line + 0.23 * L.max(0.0, rib) ** 5 * (1 - u);
          const mark = f === 'laksa' ? L.max(0.0, 1 - 11 * Math.abs(t - 0.46 - 0.18 * u)) * 0.89 : 0.0;
          const c = p.mix(p.mix(tone, s?.rib, pigment), [0.33, 0.09, 0.13], mark);
          const fold = shape === 'strap' ? 0.44 * d : 0.12 * d * d + 0.094 * x * half * Math.sin(k + t * 4);
          const blister = L.truthy(tooth) ? 0.027 * Math.sin(29 * x + 3 * t) * (1 - rib) * half : 0.0;
          const z = t - (L.truthy(heart) ? 0.36 * d * d * (1 - t) ** 2 : L.truthy(strap) ? bend * 0.27 * t ** 3 : 0.0);
          const pos = [
            s?.width * (x * half * 0.5 + 0.043 * t * wave),
            s?.width * (fold + blister + 0.026 * Math.sin(31 * t + k) * d - 0.012 * rib) - s?.length * bend * t * t,
            s?.length * z,
          ];
          items.push(g.vertex(pos, b.paint(L.mul(c, 0.86 + 0.14 * t + 0.043 * wave + 0.043 * rib))));
        }
      }
      return items;
    })()
  );
}

function compound(s, k) {
  const divided = L.inn(s?.blade, ['lace', 'divided']);
  const thin = s?.blade === 'lace';
  const triple = s?.blade === 'triple';
  const n = L.truthy(triple) ? 1 : s?.form === 'curry' ? 8 : s?.form === 'sumac' ? 6 : L.truthy(divided) ? 5 : 4;
  const l = L.truthy(triple) ? 0.17 * s?.length : s?.length;
  const w = L.truthy(thin) ? 0.98 : L.truthy(divided) ? s?.width * 0.19 : L.truthy(triple) ? s?.width : s?.width * 0.27;
  const leaf = L.truthy(thin) ? 1.0 : 0.57;
  return g.merge([
    g.stalk([p.ZERO, [0, 0, l * 0.56], [0, 0, l]], [1.25, 0.83, 0.29], 5, s?.rib, s?.green),
    ...(() => {
      const items = [];
      for (let i = 0, iEnd = 2 * n; i <= iEnd; i++) {
        const t = i === 2 * n ? 1.0 : 0.12 + (0.83 * L.idiv(i, 2)) / n;
        const a = i === 2 * n ? 0.0 : (i % 2 === 0 ? 1 : -1) * (1.19 - 0.36 * t + 0.12 * Math.sin(i + k));
        const at = [0, 0, t * l];
        const h = L.truthy(triple) ? s?.length * (0.77 + 0.22 * t) : s?.width * (0.64 - 0.27 * t);
        const y = 0.09 + 0.19 * Math.sin(i + 2 * k);
        for (const partValue of [
          b.blade(at, a, h, w, y, -0.12, L.mul(s?.green, 0.86), L.mul(s?.green, 1.13), leaf, 0.16, L.truthy(thin) ? 4 : 10),
          ...(L.truthy(divided)
            ? (() => {
                const items = [];
                for (let m = 1, mEnd = 5; m <= mEnd; m++) {
                  const u = m / 6;
                  const start = L.add(at, g.radial(a, h * u * Math.cos(y), h * u * (Math.sin(y) - 0.12 * u)));
                  items.push(
                    b.blade(
                      start,
                      a + (m % 2 === 0 ? 0.91 : -0.91),
                      h * (0.67 - 0.37 * u),
                      w * 0.84,
                      0.11,
                      -0.22,
                      s?.green,
                      L.mul(s?.rib, 0.87),
                      leaf,
                      0.14,
                      5
                    )
                  );
                }
                return items;
              })()
            : [
                g.tube(
                  [at, L.add(at, g.radial(a, 0.51 * h * Math.cos(y), 0.51 * h * (Math.sin(y) - 0.062)))],
                  [0.54, 0.093],
                  4,
                  p.mix(s?.green, s?.rib, 0.61)
                ),
              ]),
        ])
          items.push(partValue);
      }
      return items;
    })(),
  ]);
}

export function node(s, at, a, tilt, size, k) {
  return greens.node(s, at, a, tilt - 0.24 * s?.dry, size, k);
}

export function groups(s, nodes) {
  return (() => {
    const items = [];
    for (let j = 0, jEnd = 2; j <= jEnd; j++) {
      const poses = (() => {
        const items = [];
        for (const [i, nodeLocal] of (nodes ?? []).entries()) {
          if (i % 3 !== j) continue;
          items.push(nodeLocal?.pose);
        }
        return items;
      })();
      const k = s?.seed + 53 * j;
      if (!(L.len(poses) > 0)) continue;
      items.push(
        p.group(
          'leaf-' + s?.blade + String(j),
          L.inn(s?.blade, ['triple', 'lace', 'divided', 'pinnate']) ? compound(s, k) : blade(s, k),
          poses
        )
      );
    }
    return items;
  })();
}
