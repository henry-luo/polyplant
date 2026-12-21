// Port of plant/bryophytes.ls.
// Shoot-scale additions. The unit of repetition is a whole leafy stem,
// a Sphagnum capitulum, or a pinnate runner with annual steps.
import * as L from '../lambda/core.js';
import * as m from '../botany/mesh.js';
import * as b from '../botany/brush.js';

export const FORMS = ['broom', 'juniper', 'bristle', 'palustre', 'rust', 'rose', 'bonfire', 'redshank', 'redstem', 'stair'];

function runner(p, k, foot, a, h, c) {
  const stair = p?.f === 'stair';
  const path = (t) =>
    L.add(
      foot,
      m.radial(
        a + 0.09 * Math.sin(7 * t + k),
        (L.truthy(stair) ? 1.14 : 1.45) * t,
        h * (L.truthy(stair) ? t - 0.086 * Math.sin(4 * Math.PI * t) : 0.53 * t + 0.09 * Math.sin(6 * t))
      )
    );
  const rachis = b.sweep(p, path, (t) => 0.022 - 0.015 * t, m.linear('#994525'), {
    rows: 22,
    cols: 6,
  });
  return [
    rachis,
    ...(() => {
      const items = [];
      for (let j = 0, jEnd = 26; j <= jEnd; j++) {
        const t = (j + 0.5) / 27;
        const d = a + (j % 2 === 0 ? 1 : -1) * (1.1 + 0.15 * b.signed(p, k + j));
        const length = (L.truthy(stair) ? 0.62 : 0.47) * (L.truthy(stair) ? 1 - (t * 2 - Math.floor(t * 2)) ** 2 : 1 - t ** 2);
        const q = path(t);
        const color = b.mix(c, p?.accent, t * 0.5);
        const tip = L.add(q, m.radial(d, length, 0.08));
        for (const partValue of [
          b.blade(p, k + j, q, d, length, 0.08, 0.034, color, {
            rows: 8,
            cols: 2,
            fold: 0.53,
          }),
          ...(() => {
            const items = [];
            for (let u = 0, uEnd = 7; u <= uEnd; u++) {
              const v = (u + 1) / 9;
              items.push(
                b.blade(
                  p,
                  k + 31 + 8 * j + u,
                  L.add(b.mix(q, tip, v), L.mul(m.UP, 0.4 * length * v * (1 - v))),
                  d + (u % 2 === 0 ? 0.81 : -0.81),
                  0.085,
                  0.04,
                  0.023,
                  b.mix(color, p?.accent, 0.3 * v),
                  {
                    rows: 3,
                    cols: 2,
                    fold: 0.67,
                    fine: true,
                  }
                )
              );
            }
            return items;
          })(),
        ])
          items.push(partValue);
      }
      return items;
    })(),
  ];
}

function bog(p, k, foot, a, h, c) {
  const r = p?.m?.width;
  const top = L.add(foot, L.mul(m.UP, 0.71 * h));
  const rust = p?.f === 'rust';
  const head = b.bead(p, L.sub(top, L.mul(L.mul(m.UP, r), 0.51)), r * 0.94, r * 0.67, c, {
    cols: 11,
    rows: 7,
  });
  return [
    head,
    ...(() => {
      const items = [];
      for (let j = 0, jEnd = 12; j <= jEnd; j++) {
        const d = a + j * m.TURN;
        const length = r * (1.26 - 0.059 * j);
        const end = L.add(top, m.radial(d, length, r * (0.074 * j - 0.54)));
        for (const partValue of [
          b.stem(p, top, end, 0.038, 0.017, c),
          ...(() => {
            const items = [];
            for (let s = 0, sEnd = 7; s <= sEnd; s++) {
              const t = (s + 0.5) / 8;
              const cross = L.truthy(rust) ? d + s * m.TURN : d + (s % 2 === 0 ? 0.46 : -0.46);
              items.push(
                b.blade(
                  p,
                  k + j * 8 + s,
                  b.mix(top, end, t),
                  cross,
                  L.truthy(rust) ? 0.073 : 0.124,
                  L.truthy(rust) ? 0.06 : 0.075,
                  L.truthy(rust) ? 0.044 : 0.029,
                  b.varied(p, k + 121 + j * 8 + s, b.mix(c, p?.accent, 0.39 + t * 0.41)),
                  {
                    power: 0.43,
                    rows: 4,
                    cols: 2,
                    fold: 0.53,
                    fine: s % 2 === 0,
                  }
                )
              );
            }
            return items;
          })(),
        ])
          items.push(partValue);
      }
      return items;
    })(),
  ];
}

function broom(p, k, foot, a, h, c) {
  const size = 0.232 + 0.048 * b.draw(p, k);
  const rise = h * 0.55;
  const crown = L.add(foot, L.mul(m.UP, rise));
  const core = b.bead(p, L.sub(crown, L.mul(L.mul(m.UP, size), 0.41)), size, size * 0.84, L.mul(c, 0.64), {
    rows: 10,
    cols: 13,
    shape: (z, u) => 1 + 0.047 * Math.sin(13 * z + 4 * u),
  });
  return [
    core,
    ...(() => {
      const items = [];
      for (let j = 0, jEnd = 58; j <= jEnd; j++) {
        const q = Math.sqrt(j / 59);
        const d = a + j * m.TURN;
        const loc = L.add(crown, m.radial(d, q * size, size * (0.82 * Math.sqrt(1 - q * q) - 0.45)));
        const tilt = p?.phase + 0.46 * b.signed(p, k + j);
        for (const partValue of (() => {
          const items = [];
          for (let s = 0, sEnd = 2; s <= sEnd; s++) {
            const phi = tilt + 0.73 * (s - 1);
            items.push(
              b.blade(p, k + j * 3 + s, loc, phi, 0.086, 0.089, 0.022, b.mix(c, p?.accent, b.draw(p, k + 61 + j)), {
                rows: 4,
                cols: 2,
                fold: 0.57,
                arch: 0.043,
                fine: s !== 0,
              })
            );
          }
          return items;
        })())
          items.push(partValue);
      }
      return items;
    })(),
  ];
}

function shoot(p, k, i, foot, a, h, c) {
  const rose = p?.f === 'rose';
  const hair = L.inn(p?.f, ['juniper', 'bristle']);
  const tall = L.truthy(hair) ? hair : rose;
  const rise = p?.f === 'bristle' ? 0.31 * h : L.truthy(tall) ? 0.71 * h : 0.29 * h;
  const top = L.add(foot, m.radial(a, 0.09, rise));
  const n = p?.f === 'bristle' ? 15 : L.truthy(rose) ? 19 : L.truthy(tall) ? 32 : 18;
  const radius = p?.m?.width;
  const caps =
    !L.truthy(rose) && p?.f !== 'bristle' && i % (p?.f === 'juniper' ? 2 : L.truthy(tall) ? 6 : p?.f === 'bonfire' ? 2 : 3) === 0;
  const bristle = p?.f === 'bristle';
  const blades = (() => {
    const items = [];
    for (let j = 0, jEnd = n - 1; j <= jEnd; j++) {
      const t = (j + 1) / n;
      const d = a + j * m.TURN;
      const mid = b.mix(foot, top, L.truthy(rose) || L.truthy(bristle) ? 0.65 + 0.35 * t : t);
      const length = radius * (1.18 - 0.48 * t);
      const lift = radius * (L.truthy(rose) ? 0.08 + 0.47 * t : 0.1 + 1.2 * t);
      const tint = b.mix(c, p?.accent, 0.14 + 0.67 * t);
      for (const partValue of [
        b.blade(
          p,
          k + j,
          mid,
          d,
          length,
          lift,
          radius * (L.truthy(rose) ? 0.305 : L.truthy(bristle) ? 0.178 : L.truthy(hair) ? 0.064 : 0.19),
          tint,
          {
            rows: L.truthy(tall) ? 8 : 5,
            cols: L.truthy(rose) ? 5 : 2,
            arch: length * 0.21,
            fold: 0.61,
            power: L.truthy(rose) ? 0.39 : 0.89,
            flare: L.truthy(rose) ? 0.66 : -0.71,
          }
        ),
        ...(!L.truthy(bristle)
          ? []
          : (() => {
              const tip = L.add(mid, m.radial(d, length, lift));
              return [
                b.stem(p, tip, L.add(tip, m.radial(d, 0.043, 0.052)), 0.008, 0.001, [0.85, 0.79, 0.67], {
                  cols: 3,
                  fine: true,
                }),
              ];
            })()),
      ])
        items.push(partValue);
    }
    return items;
  })();
  const capsules = !L.truthy(caps)
    ? []
    : (() => {
        const curved = p?.f === 'bonfire';
        const shaft = m.linear(L.inn(p?.f, ['redshank', 'juniper']) ? '#b03624' : '#995025');
        const path = (t) =>
          L.add(
            top,
            m.radial(
              a,
              0.16 * t + (p?.f === 'redshank' ? 0.044 : 0.11) * Math.sin(Math.PI * t),
              h *
                (L.truthy(curved)
                  ? 0.82 * Math.sin(t * 2.02)
                  : p?.f === 'juniper'
                    ? 1.48 * t
                    : p?.f === 'redshank'
                      ? 1.22 * t
                      : L.mul(0.73, t))
            )
          );
        const axis = m.unit(
          m.radial(a, 0.77, L.truthy(curved) ? -0.49 : L.truthy(hair) ? 1.96 : p?.f === 'redshank' ? 0.19 : 0.59)
        );
        return [
          b.sweep(p, path, (t) => 0.011 - 0.005 * t, shaft, {
            rows: 11,
            cols: 5,
          }),
          b.bead(
            p,
            path(1),
            0.034,
            L.truthy(hair) ? 0.143 : 0.065,
            m.linear(L.truthy(hair) ? '#e8ae4f' : p?.f === 'redshank' ? '#824126' : '#c68a44'),
            {
              axis,
              cols: 7,
              rows: 6,
            }
          ),
        ];
      })();
  return [b.stem(p, foot, top, 0.023, 0.014, c), ...blades, ...capsules];
}

export function grow(settings) {
  const p = {
    ...settings,
    f: settings?.m?.form,
  };
  const n = p?.m?.count;
  return (() => {
    const items = [];
    for (let i = 0, iEnd = n - 1; i <= iEnd; i++) {
      const k = 1 + 251 * i;
      const a = i * m.TURN + p?.phase;
      const q = Math.sqrt(i / n);
      const foot = m.radial(a, q * (L.inn(p?.f, ['redstem', 'stair']) ? 0.57 : 0.91) + 0.048 * b.signed(p, k));
      const h = (1 - 0.22 * q) * (0.71 + 0.33 * b.draw(p, k + 1));
      const c = b.varied(p, k + 2, p?.base, 0.56);
      for (const partValue of L.inn(p?.f, ['redstem', 'stair'])
        ? [
            ...runner(p, k, foot, a + 1.24 * b.signed(p, k + 3), h, c),
            ...(p?.f === 'stair' ? runner(p, k + 33, L.mul(foot, 0.61), a + 1.5, 0.72 * h, c) : []),
          ]
        : L.inn(p?.f, ['rust', 'palustre'])
          ? bog(p, k, foot, a, h, c)
          : p?.f === 'broom'
            ? broom(p, k, foot, a, h, c)
            : shoot(p, k, i, foot, a, h, c))
        items.push(partValue);
    }
    return items;
  })();
}
