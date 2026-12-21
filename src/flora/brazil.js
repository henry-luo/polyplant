// Port of flora/brazil.ls.
// TreeGen nature/brazil.js bracts, sprays and corollas.
import * as L from '../lambda/core.js';
import * as b from '../botany/brush.js';
import * as m from '../botany/mesh.js';
import * as v from '../lambda/scene/camera.js';
import * as flower from './brush_bloom.js';

function tagged(p, parts) {
  return b.tagged(parts, 'flower', null, p?.f);
}

export function costus(p, k, top, a) {
  return tagged(
    p,
    (() => {
      const items = [];
      for (let j = 0, jEnd = 19; j <= jEnd; j++) {
        const r = 0.029 - 0.018 * (j / 20) ** 3;
        items.push(
          b.blade(p, k + j, L.add(top, L.mul(m.UP, 0.005 * j)), a + j * m.TURN, r, 0.038, 0.78 * r, p?.accent, {
            fold: 0.52,
            arch: 0.0,
            curve: 0.005,
          })
        );
      }
      return items;
    })()
  );
}

export function stricta(p, k, tip, a) {
  return tagged(
    p,
    L.range(0, 6).map((j) =>
      b.blade(p, k + j, L.sub(tip, L.mul(m.UP, 0.043 * j)), a + j * Math.PI, 0.048 + 0.015 * j, 0.075, 0.036, p?.accent, {
        arch: -0.018,
        fold: 0.79,
        flare: -0.66,
        paint: (t, x, c) => (t > 0.88 ? b.mix(c, p?.base, 0.77) : L.mul(c, 1 + 0.22 * x)),
      })
    )
  );
}

export function bromeliad(p, k, top) {
  const golden = m.linear('#f9c642');
  const parts = L.truthy(p?.flat)
    ? L.range(0, 10).map((i) =>
        b.blade(
          p,
          L.add(k, i),
          L.sub(top, L.mul(m.UP, L.mul(0.036, i))),
          L.add(p?.phase, L.mul(i, Math.PI)),
          L.add(0.047, L.mul(0.009, i)),
          L.sub(0.132, L.mul(0.004, i)),
          0.051,
          p?.accent,
          {
            power: 0.68,
            fold: 0.652,
            arch: -0.028,
            paint: (t, x, c) => b.mix(c, golden, L.min(1.0, L.max(0.0, L.sub(L.mul(2.4, t), 1.54)))),
          }
        )
      )
    : (() => {
        const items = [];
        for (let i = 0, iEnd = L.truthy(p?.giant) ? 20 : 13; i <= iEnd; i++) {
          const d = p?.phase + i * m.TURN;
          const foot = L.sub(top, L.mul(m.UP, 0.025 * i));
          const z = k + i * (L.truthy(p?.giant) ? 11 : 12);
          const q = L.truthy(p?.giant) ? z : z + 1;
          const tip = L.add(
            foot,
            m.radial(
              d,
              0.064 + i * (L.truthy(p?.giant) ? 0.004 : 0.018),
              L.truthy(p?.giant) ? 0.117 : 0.11 + 0.092 * b.signed(p, z)
            )
          );
          for (const partValue of [
            b.stem(p, foot, tip, L.truthy(p?.giant) ? 0.01 : 0.005, 0.003, p?.accent),
            b.blade(p, q, foot, d, 0.055, 0.096, L.truthy(p?.giant) ? 0.039 : 0.02, p?.accent, {
              fold: 0.6,
            }),
            ...(() => {
              const items = [];
              for (let j = 0, jEnd = 9; j <= jEnd; j++) {
                const pt = b.mix(foot, tip, 0.13 + j * 0.096);
                items.push(
                  L.truthy(p?.giant)
                    ? b.blade(p, q + 1 + j, pt, d + j * Math.PI, 0.059, 0.061, 0.012, golden, {
                        fold: 0.332,
                        twist: 0.5,
                      })
                    : b.bead(p, pt, 0.009, 0.018, b.draw(p, q + 1 + j) < 0.76 ? p?.accent : golden, {
                        rows: 4,
                        cols: 6,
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
  return tagged(p, parts);
}

export function begonia(p, k, at, d) {
  const start = L.add(at, m.radial(d - 0.84, 0.133, -0.118));
  return [
    b.stem(p, at, start, 0.004, 0.002, p?.accent),
    ...(() => {
      const items = [];
      for (let i = 0, iEnd = 6; i <= iEnd; i++) {
        const z = k + 21 * i;
        const pt = L.add(start, m.radial(m.TURN * i, 0.048, -0.045 * b.draw(p, z)));
        for (const partValue of [
          b.stem(p, start, pt, 0.002, 0.001, p?.accent),
          ...flower.bloom(p, z + 1, pt, 0.031, p?.accent, 4, 1, 0.22, {
            axis: m.radial(m.TURN * i, 0.8, -0.6),
            small: true,
          })?.parts,
        ])
          items.push(partValue);
      }
      return items;
    })(),
  ];
}

export function sinningia(p, at, a) {
  const normal = m.radial(a, 0.8, 0.6);
  const tangent = m.radial(a + Math.PI / 2);
  const vertical = v.cross(tangent, normal);
  const pink = m.linear('#ffddf5');
  const corolla = b.patch(
    12,
    30,
    2,
    (u, t, j, i) => {
      const angle = b.TAU * u;
      const scallop = Math.cos(5 * angle);
      const r = 0.022 + 0.061 * t + 0.091 * t ** 5 * (1 + 0.12 * scallop);
      const pt = L.add(
        L.add(L.add(at, L.mul(normal, 0.211 * t + 0.021 * t ** 4 * scallop)), L.mul(tangent, r * Math.cos(angle))),
        L.mul(vertical, r * Math.sin(angle))
      );
      return [pt, b.mix(pink, p?.accent, L.min(1.0, L.max(0.0, (t - 0.29) * 2.2)))];
    },
    {
      wrap: true,
      minRows: 5,
      minCols: 15,
    }
  );
  return tagged(p, [corolla]);
}

export function scape(p, tip, d, golden) {
  return tagged(p, [
    b.bead(p, tip, 0.016, L.truthy(golden) ? 0.021 : 0.014, p?.accent, {
      rows: 5,
      cols: 7,
      axis: d,
    }),
  ]);
}

export function rosette(p, k, top, banded) {
  const c = L.truthy(banded) ? p?.accent : m.linear('#6b3249');
  const size = L.truthy(banded) ? 0.126 : 0.062;
  return tagged(
    p,
    (() => {
      const items = [];
      for (let i = 0, iEnd = 26; i <= iEnd; i++) {
        const at = L.sub(top, L.mul(m.UP, 0.009 * i));
        const a = p?.phase + m.TURN * i;
        const tip = L.add(L.add(at, L.mul(m.radial(a), size)), L.mul(m.UP, 0.081));
        for (const partValue of [
          b.blade(p, k + i, at, a, size, 0.081, p?.w, p?.accent, {
            fold: 0.642,
            arch: 0.002,
          }),
          b.bead(p, tip, 0.015, 0.024, c, {
            rows: 4,
            cols: 6,
          }),
        ])
          items.push(partValue);
      }
      return items;
    })()
  );
}
