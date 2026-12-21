// Port of plant/andes.ls.
// TreeGen nature/ecuador-ferns.js and paramo.js.
import * as L from '../lambda/core.js';
import * as m from '../botany/mesh.js';
import * as b from '../botany/brush.js';
import * as flora from '../flora/paramo.js';

export const FORMS = [
  'espeletia',
  'pycnophylla',
  'caracasana',
  'arborea',
  'lophosoria',
  'brasiliense',
  'macrophyllum',
  'serratum',
];

function stalk(p, at, k, i, c) {
  const stride = L.truthy(p?.close) ? 111 : 54;
  const z = k + i * (2 + stride * 6);
  const a = p?.phase + i * m.TURN + 0.17 * b.signed(p, z);
  const reach = 0.165 + 0.207 * b.draw(p, z + 1);
  const height = 0.451 + 0.186 * b.draw(p, z + 2);
  const path = (t) => L.add(L.add(at, L.mul(m.UP, height * t)), m.radial(a, reach * t * (1.36 - 0.36 * t)));
  return [
    b.sweep(p, path, (t) => 0.0055 - 0.0026 * t, c, {
      rows: 9,
      cols: 6,
    }),
    ...(() => {
      const items = [];
      for (let j = 0, jEnd = 5; j <= jEnd; j++) {
        const pt = path(1 - j * 0.058);
        const d = a + j * m.TURN;
        const q = z + 3 + j * stride;
        const end = L.add(
          L.add(pt, L.mul(m.UP, 0.035 + j * 0.008)),
          m.radial(d, j === 0 ? 0.0 : 0.043 + b.draw(p, q - 1) * 0.04)
        );
        for (const partValue of [b.stem(p, pt, end, 0.0032, 0.0023, c), ...flora.daisy(p, q, end, d)]) items.push(partValue);
      }
      return items;
    })(),
  ];
}

function frailejon(p) {
  const c = m.linear('#aaa589');
  const dry = m.linear('#392e2b');
  const silver = m.linear('#d3d5c7');
  const tall = p?.f === 'pycnophylla';
  const at = [0.035 * b.signed(p, 1), (L.truthy(tall) ? 1.164 : 0.376) + 0.035 * b.signed(p, 2), 0.031 * b.signed(p, 3)];
  const stem = b.sweep(
    p,
    (t) => L.mul(at, t),
    (t) => 0.073 + 0.023 * t,
    dry,
    {
      rows: 10,
      cols: 12,
    }
  );
  const n = L.truthy(tall) ? 343 : 195;
  const skirt = (() => {
    const items = [];
    for (let i = 0, iEnd = n - 1; i <= iEnd; i++) {
      const t = 0.12 + (0.88 * i) / n;
      const a = p?.phase + i * m.TURN;
      const k = 4 + 8 * i;
      const start = L.add(L.mul(at, t), L.mul(m.radial(a), 0.056 + 0.022 * t));
      const rise = -L.min(start?.[1], 0.087 + 0.148 * b.draw(p, k));
      items.push(
        b.blade(
          p,
          k + 7,
          start,
          a,
          0.034 + 0.113 * b.draw(p, k + 1) + 0.137 * t ** 9,
          rise,
          p?.w * (0.47 + 0.62 * b.draw(p, k + 2)),
          b.varied(p, k + 4, b.mix(dry, c, 0.025 + 0.35 * b.draw(p, k + 3)), 0.49),
          {
            rows: L.truthy(p?.close) ? 10 : 5,
            cols: L.truthy(p?.close) ? 4 : 2,
            fold: 0.43,
            twist: b.signed(p, k + 5) * 0.62,
            curve: b.signed(p, k + 6) * 0.033,
            arch: 0.007 + 0.049 * t ** 3,
            ripple: 0.31,
            power: 0.77,
          }
        )
      );
    }
    return items;
  })();
  const leaves = (() => {
    const items = [];
    for (let i = 0, iEnd = p?.n - 1; i <= iEnd; i++) {
      const t = (i + 0.5) / p?.n;
      const k = 4 + 8 * (n + i);
      const a = p?.phase + i * m.TURN + 0.09 * b.signed(p, k);
      const tilt = 1.54 - t * 2.16 + 0.15 * b.signed(p, k + 1);
      const size = (0.33 + 0.146 * Math.sin(2.86 * t)) * (0.86 + 0.24 * b.draw(p, k + 2));
      const tint = b.mix(p?.base, silver, 0.06 + 0.54 * b.draw(p, k + 3));
      items.push(
        b.blade(
          p,
          k + 7,
          L.add(at, L.mul(m.UP, (0.5 - t) * 0.073)),
          a,
          size * Math.cos(tilt),
          size * Math.sin(tilt),
          p?.w * (0.72 + 0.53 * b.draw(p, k + 4)),
          tint,
          {
            flutter: true,
            flare: 0.63,
            power: 0.66,
            fold: 0.42,
            arch: 0.032 * t,
            twist: 0.39 * b.signed(p, k + 5),
            curve: 0.037 * b.signed(p, k + 6),
            ripple: 0.053,
            paint: (s, x, cLocal) => L.mul(cLocal, 1 + 0.2 * Math.abs(x) ** 5 + 0.15 * Math.cos(x * 13) ** 16),
          }
        )
      );
    }
    return items;
  })();
  const k = 4 + 8 * (n + p?.n);
  const count = b.draw(p, k) < 0.5 ? 4 : 5;
  return [
    stem,
    ...skirt,
    ...leaves,
    ...(() => {
      const items = [];
      for (let i = 0, iEnd = count - 1; i <= iEnd; i++) {
        for (const partValue of stalk(p, at, k + 1, i, c)) items.push(partValue);
      }
      return items;
    })(),
  ];
}

function trunk(p, at) {
  const shoot = b.sweep(
    p,
    (t) => L.mul(at, t),
    (t) => 0.028 + 0.008 * t ** 4,
    m.linear('#563a28'),
    {
      rows: 18,
      cols: 12,
    }
  );
  const scales = L.range(0, 121).map((i) =>
    b.bead(p, L.add(L.mul(at, i / 122), m.radial(p?.phase + m.TURN * i, 0.028)), 0.008, 0.023, p?.accent, {
      rows: 4,
      cols: 5,
      depth: 0.693,
      fine: true,
    })
  );
  const croziers = (() => {
    const items = [];
    for (let i = 0, iEnd = 2; i <= iEnd; i++) {
      const a = p?.phase + i * m.TURN;
      const end = L.add(at, m.radial(a, 0.07, 0.146 + 0.03 * b.signed(p, i + 1)));
      for (const partValue of [
        b.stem(p, at, end, 0.008, 0.005, p?.accent),
        b.sweep(
          p,
          (t) => L.add(end, m.radial(a, 0.029 * (1 - (1 - t) * Math.cos(8 * t)), 0.029 * (1 - t) * Math.sin(8 * t))),
          0.004,
          p?.accent,
          {
            rows: 18,
            minRows: 9,
          }
        ),
      ])
        items.push(partValue);
    }
    return items;
  })();
  return [shoot, ...scales, ...croziers];
}

function frond(p, at, i) {
  const a = p?.phase + i * m.TURN;
  const t = (i + 0.5) / p?.n;
  const theta = L.truthy(p?.tree) ? -0.625 + t * 1.826 : L.truthy(p?.low) ? -0.274 + t * 1.44 : 0.056 + t * 1.389;
  const pairs = L.truthy(p?.fans) ? 7 : L.truthy(p?.tree) || L.truthy(p?.low) ? 19 : 28;
  const k = (L.truthy(p?.tree) ? 4 : 1) + i * (L.truthy(p?.whole) ? 3 : 1 + 2 * pairs);
  const size =
    (p?.f === 'caracasana' ? 0.424 : L.truthy(p?.tree) ? 0.563 : L.truthy(p?.low) ? 0.827 : 0.796) * (0.91 + 0.14 * b.draw(p, k));
  if (L.truthy(p?.whole)) {
    return [
      b.blade(p, L.add(k, 2), m.ZERO, a, L.mul(size, Math.cos(theta)), L.mul(size, Math.sin(theta)), p?.w, p?.base, {
        flutter: true,
        arch: 0.161,
        twist: b.signed(p, L.add(k, 1)) * 0.428,
        power: 0.548,
        ripple: 0.157,
        flare: 0.482,
        rows: 27,
        cols: 8,
        paint: (u, x, c) =>
          Math.abs(x) < 0.04 ? b.mix(c, p?.accent, 0.568) : L.mul(c, 1 + 0.17 * Math.sin(L.sub(L.mul(98, u), 6 * Math.abs(x)))),
      }),
    ];
  } else {
    const path = (s) => L.add(at, m.radial(a, size * s * Math.cos(theta), size * (s * Math.sin(theta) + 0.769 * s * (1 - s))));
    const c = (L.truthy(p?.red) && t > 0.812) || (L.truthy(p?.fans) && t > 0.887) ? p?.accent : p?.base;
    const axis = b.sweep(
      p,
      path,
      (s) => 0.006 - 0.0049 * s,
      L.truthy(p?.tree) ? p?.accent : L.truthy(p?.fans) ? m.linear('#342619') : c,
      {
        rows: 17,
        cols: 5,
        minRows: 7,
      }
    );
    const leaves = (() => {
      const items = [];
      for (let j = 0, jEnd = pairs - 1; j <= jEnd; j++) {
        for (const side of [-1, 1] ?? []) {
          const u = (j + 0.48 + 0.236 * side) / pairs;
          const s = 0.201 + 0.796 * u;
          const dir = m.radial(a + side * (1.418 - 0.555 * u));
          const w =
            p?.w * (L.truthy(p?.fans) ? 0.864 : 1.05) * Math.sqrt(1 - u ** 1.87) * (L.truthy(p?.low) ? 1.31 - 0.54 * u : 1.0);
          items.push(
            b.blade(
              p,
              k + 2 * j + (side === 1 ? 2 : 1),
              path(s),
              dir,
              w,
              (L.truthy(p?.fans) ? -0.257 : -0.127) * w,
              L.truthy(p?.fans) ? 0.063 : L.truthy(p?.red) ? 0.018 : 0.021,
              c,
              {
                flutter: true,
                rows: L.truthy(p?.tree) || L.truthy(p?.low) ? 19 : 6,
                cols: 2,
                arch: w * 0.197,
                fold: 0.245,
                power: L.truthy(p?.fans) ? 0.48 : 0.711,
                flare: L.truthy(p?.fans) ? 0.62 : 0.039,
                minRows: L.truthy(p?.tree) || L.truthy(p?.low) ? 7 : 3,
                edge: (uLocal, x) =>
                  L.truthy(p?.fans)
                    ? 1 + 0.35 * x * Math.sin(uLocal * Math.PI)
                    : L.truthy(p?.red)
                      ? 1.0
                      : 0.823 + 0.293 * Math.cos(18 * Math.PI * uLocal),
                paint: (uLocal, x, cLocal) => L.mul(cLocal, 1 + 0.18 * Math.cos(18 * Math.PI * uLocal) - 0.09 * Math.abs(x)),
              }
            )
          );
        }
      }
      return items;
    })();
    return [axis, ...leaves];
  }
}

export function grow(settings) {
  const f = settings?.m?.form;
  const p = {
    ...settings,
    f,
    n: settings?.m?.count,
    w: settings?.m?.width,
    tree: L.inn(f, ['caracasana', 'arborea']),
    low: f === 'lophosoria',
    fans: f === 'macrophyllum',
    red: f === 'brasiliense',
    whole: f === 'serratum',
  };
  if (L.inn(f, ['espeletia', 'pycnophylla'])) {
    return frailejon(p);
  } else {
    const at = m.radial(
      p?.phase,
      0.023,
      f === 'caracasana' ? 0.976 : L.truthy(p?.tree) ? 0.693 : L.truthy(p?.low) ? 0.188 : 0.056
    );
    const stem = L.truthy(p?.tree) ? trunk(p, at) : L.truthy(p?.whole) ? [] : [b.stem(p, m.ZERO, at, 0.039, 0.031, p?.base)];
    return [
      ...stem,
      ...(() => {
        const items = [];
        for (let i = 0, iEnd = p?.n - 1; i <= iEnd; i++) {
          for (const partValue of frond(p, at, i)) items.push(partValue);
        }
        return items;
      })(),
    ];
  }
}
