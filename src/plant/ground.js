// Port of plant/ground.ls.
// TreeGen nature/ecuador-ground.js. Ground rosettes, cushions and runners.
import * as L from '../lambda/core.js';
import * as m from '../botany/mesh.js';
import * as b from '../botany/brush.js';
import * as flower from '../flora/brush_bloom.js';
import * as flora from '../flora/outcrops.js';

export const FORMS = ['hamata', 'hercules', 'rigidaMat', 'pesCaprae'];

function puya(p) {
  const narrow = p?.f === 'hamata';
  const root = m.radial(p?.phase, 0.004, 0.149);
  const top = m.radial(p?.phase, 0.036, 1.0);
  const dry = m.linear('#977557');
  const leaves = (() => {
    const items = [];
    for (let i = 0, iEnd = p?.n - 1; i <= iEnd; i++) {
      const k = 1 + 3 * i;
      const t = (i + 0.5) / p?.n;
      const a = p?.phase + m.TURN * i;
      const angle = -0.47 + 1.944 * t + b.signed(p, k) * 0.051;
      const size = (L.truthy(narrow) ? 0.283 : 0.383) * (0.813 + 0.188 * b.draw(p, k + 1));
      items.push(
        b.blade(p, k + 2, root, a, size * Math.cos(angle), size * Math.sin(angle), p?.w, t < 0.22 ? dry : p?.base, {
          power: 0.39,
          arch: 0.044 * (1 - t),
          flare: -1.38,
          flutter: true,
          fold: 0.573,
          rows: L.truthy(p?.close) ? 38 : 19,
          minRows: 7,
          edge: (y, x) => (y < 0.83 ? 1 + 0.156 * Math.cos(18 * Math.PI * y) : 1.0),
          paint: (y, x, c) => (Math.abs(x) > 0.981 && Math.cos(18 * Math.PI * y) > 0.5 ? b.mix(c, dry, 0.774) : c),
        })
      );
    }
    return items;
  })();
  return [
    b.stem(p, m.ZERO, root, 0.049, 0.054, dry),
    ...leaves,
    b.stem(p, root, top, 0.012, 0.006, dry),
    ...flora.puya(p, 1 + p?.n * 3, root, top, dry, narrow),
  ];
}

function cushion(p) {
  return [
    b.bead(p, m.ZERO, 1.03, 0.325, m.linear('#484526'), {
      rows: 12,
      cols: 22,
      minRows: 8,
      minCols: 15,
    }),
    ...(() => {
      const items = [];
      for (let i = 0, iEnd = p?.n - 1; i <= iEnd; i++) {
        for (let j = 0, jEnd = 10; j <= jEnd; j++) {
          const a = p?.phase + m.TURN * i;
          const t = (i + 0.5) / p?.n;
          const k = 1 + (i * 11 + j) * 2;
          const at = m.radial(a, 1.014 * Math.sqrt(t), 0.321 * Math.sqrt(1 - t));
          items.push(
            b.blade(
              p,
              k + 1,
              at,
              a + m.TURN * j,
              0.176 - j * 0.012,
              0.062 + 0.008 * j + 0.029 * b.draw(p, k),
              p?.w * 0.546,
              b.mix(p?.base, p?.accent, j * 0.057),
              {
                flutter: true,
                rows: 4,
                cols: 2,
                fold: 0.37,
                power: 0.58,
                flare: 0.59,
                arch: 0.012,
              }
            )
          );
        }
      }
      return items;
    })(),
  ];
}

function runner(p, acc, i) {
  const a = p?.phase + m.TURN * i;
  const size = 0.8 + 0.28 * b.signed(p, acc?.k);
  const stem = [
    {
      k: acc?.k + 1,
      pt: m.ZERO,
      parts: [],
    },
    ...L.range(1, 6),
  ].reduce((prev, j) => {
    const k = prev?.k;
    const pt = m.radial(a + 0.111 * Math.sin(j), (size * j) / 6, 0.018 * b.draw(p, k));
    const angle = a + (j % 2 === 1 ? 1.29 : -1.29);
    const petiole = L.add(pt, m.radial(angle, 0.064, 0.068 + 0.064 * b.draw(p, k + 1)));
    const pair = (() => {
      const items = [];
      for (const [s, sign] of ([-1, 1] ?? []).entries()) {
        items.push(
          b.blade(p, k + 2 + s, petiole, angle + 0.349 * sign, 0.177, 0.014, p?.w * 0.449, p?.base, {
            flutter: true,
            power: 0.459,
            flare: 0.488,
            fold: 0.07,
          })
        );
      }
      return items;
    })();
    const bloom =
      b.draw(p, k + 4) < 0.245
        ? (() => {
            const tip = L.add(pt, L.mul(m.UP, 0.162 + b.draw(p, k + 5) * 0.113));
            const head = flower.bloom(p, k + 6, tip, 0.124, p?.accent, 5, 1, 0.637, {
              heart: m.linear('#6e1965'),
              point: 0.32,
              spread: 1.32,
            });
            return {
              k: head?.k,
              parts: [b.stem(p, pt, tip, 0.006, 0.005, p?.base), ...head?.parts],
            };
          })()
        : {
            k: k + 5,
            parts: [],
          };
    return {
      k: bloom?.k,
      pt,
      parts: [
        ...prev?.parts,
        b.stem(p, prev?.pt, pt, 0.011, 0.008, p?.base),
        b.stem(p, pt, petiole, 0.008, 0.005, p?.base),
        ...pair,
        ...bloom?.parts,
      ],
    };
  });
  return {
    k: stem?.k,
    parts: [...acc?.parts, ...stem?.parts],
  };
}

export function grow(settings) {
  const p = {
    ...settings,
    n: settings?.m?.count,
    f: settings?.m?.form,
    w: settings?.m?.width,
  };
  if (p?.f === 'rigidaMat') {
    return cushion(p);
  } else if (p?.f === 'pesCaprae') {
    return [
      {
        k: 1,
        parts: [],
      },
      ...L.range(0, p?.n - 1),
    ].reduce((acc, i) => runner(p, acc, i))?.parts;
  } else {
    return puya(p);
  }
}
