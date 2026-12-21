// Port of flora/marsh.ls.
// TreeGen nature/marsh.js. Marsh and saltmarsh flowers and strobili.
import * as L from '../lambda/core.js';
import * as b from '../botany/brush.js';
import * as m from '../botany/mesh.js';

export function holly(p, k, at, dir) {
  const bracts = (() => {
    const items = [];
    for (let i = 0, iEnd = 8; i <= iEnd; i++) {
      const z = k + 2 * i;
      items.push(
        b.blade(
          p,
          z + 1,
          at,
          dir + (b.TAU * i) / 9,
          0.128,
          0.015 + 0.041 * b.signed(p, z),
          0.046,
          b.mix(p?.base, p?.accent, 0.48),
          {
            fold: 0.45,
            edge: (t, x) => 0.71 + 0.41 * Math.cos(t * 5 * Math.PI) ** 6,
            flare: -0.85,
            rows: 10,
            cols: 4,
          }
        )
      );
    }
    return items;
  })();
  const top = L.add(at, L.mul(m.UP, 0.078));
  const white = m.linear('#e3edff');
  const rays = (() => {
    const items = [];
    for (let i = 0, iEnd = 70; i <= iEnd; i++) {
      const y = (2 * i) / 71 - 1;
      const d = m.radial(m.TURN * i, Math.sqrt(1 - y * y), y);
      const root = L.add(L.add(top, L.mul(d, 0.061)), L.mul(m.UP, y * 0.03));
      items.push(
        b.stem(p, root, L.add(root, L.mul(d, 0.022)), 0.013, 0.0014, b.mix(p?.accent, white, 0.4 * b.draw(p, k + 18 + i)), {
          cols: 4,
          fine: true,
        })
      );
    }
    return items;
  })();
  return b.tagged([...bracts, b.bead(p, top, 0.062, 0.099, p?.accent), ...rays], 'flower', null, 'holly');
}

export function lavender(p, k, at, dir) {
  return (() => {
    const items = [];
    for (let j = 0, jEnd = 3; j <= jEnd; j++) {
      const d = m.radial(dir + j * m.TURN);
      const z = k + 7 * j;
      const tip = L.add(L.add(at, L.mul(d, 0.052 + b.draw(p, z) * 0.034)), L.mul(m.UP, 0.049));
      for (const partValue of [
        b.stem(p, at, tip, 0.0029, 0.0016, p?.base),
        ...b.tagged(
          (() => {
            const items = [];
            for (let i = 0, iEnd = 5; i <= iEnd; i++) {
              const pt = L.add(b.mix(at, tip, (i + 0.52) / 6), L.mul(m.radial(i * m.TURN), 0.009));
              items.push(
                b.bead(p, pt, 0.013, 0.022, b.varied(p, z + i + 1, p?.accent, 0.63), {
                  cols: 5,
                  rows: 3,
                  fine: i % 3 !== 0,
                  shape: (zLocal, a) => 1 + 0.54 * zLocal,
                })
              );
            }
            return items;
          })(),
          'flower',
          null,
          'lavender'
        ),
      ])
        items.push(partValue);
    }
    return items;
  })();
}

export function papyrus(p, k, tip, d) {
  return b.tagged(
    L.range(-1, 1).map((j) =>
      b.blade(p, k + 1 + j, tip, d + 0.62 * j, 0.034, 0.026, 0.0043, p?.accent, {
        rows: 3,
        cols: 2,
        minRows: 2,
        fine: true,
      })
    ),
    'flower',
    null,
    'papyrus'
  );
}

export function spike(p, pt, dir) {
  const path = (t) => L.sub(L.add(pt, L.mul(m.radial(dir), 0.103 * Math.sin(t * 1.94))), L.mul(m.UP, 0.253 * t * t));
  return b.tagged(
    [
      b.sweep(p, path, (t) => 0.002 + 0.012 * Math.sin(Math.PI * t) ** 0.69, p?.accent, {
        rows: L.truthy(p?.close) ? 31 : 19,
        cols: 6,
        tile: 3,
        minRows: 5,
        paint: (t, a, c, ptLocal) => L.mul(c, 0.78 + 0.26 * Math.cos(17 * Math.PI * t)),
      }),
    ],
    'flower',
    null,
    'pendula'
  );
}

export function cone(p, at) {
  return b.tagged([b.bead(p, at, 0.018, 0.047, p?.accent)], 'cone', null, 'strobilus');
}

export function rush(p, k, at, a) {
  return (() => {
    const items = [];
    for (let j = 0, jEnd = 8; j <= jEnd; j++) {
      const z = k + 3 * j;
      const tip = L.add(
        L.add(at, L.mul(m.radial(a + m.TURN * j), 0.026 * b.draw(p, z) + 0.024)),
        L.mul(m.UP, 0.073 * b.draw(p, z + 1))
      );
      for (const partValue of [
        b.stem(p, at, tip, 0.0018, 0.0011, p?.base),
        ...b.tagged([b.bead(p, tip, 0.006, 0.012, b.varied(p, z + 2, p?.accent))], 'flower', null, 'rush'),
      ])
        items.push(partValue);
    }
    return items;
  })();
}
