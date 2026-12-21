// Port of plant/fans.ls.
// TreeGen grow.js. Pleated leaves are radial grids in both detail modes.
// A Traveller's Tree grows broad, torn paddles on alternating petioles.
import * as L from '../lambda/core.js';
import * as axis from './axes.js';
import * as m from '../botany/mesh.js';
import * as rng from '../botany/random.js';
import * as v from '../lambda/scene/camera.js';

export function doum(p, base, k) {
  const a = rng.signed(p?.seed, k) * Math.PI;
  const h = p?.height;
  const parts = (() => {
    const items = [];
    for (const [j, sign] of ([-1, 1] ?? []).entries()) {
      const z = k + 1 + 96 * j;
      const d = m.radial(a, h * p?.spread * 0.42 * sign, h * (0.22 + 0.035 * rng.signed(p?.seed, z)));
      const b = axis.limb(p, z + 1, axis.at(base?.[0]?.axis, 0.95), d, p?.radius * 0.72, 12, 10, 1, -0.075, 0.78);
      for (const partValue of [
        {
          ...b,
          fraction: 0.95,
        },
        ...(() => {
          const items = [];
          for (const [i, side] of ([-1, 1] ?? []).entries()) {
            const u = z + 38 + 29 * i;
            const step = m.radial(a + side * 1.21, h * p?.spread * 0.39 * sign, h * (0.203 + 0.073 * rng.signed(p?.seed, u)));
            const limb = axis.limb(p, u + 1, axis.at(b?.axis, 0.97), step, p?.radius * 0.53, 9, 8, 1, -0.06, 0.81);
            items.push({
              ...limb,
              fraction: 0.97,
              back: i + 1,
            });
          }
          return items;
        })(),
      ])
        items.push(partValue);
    }
    return items;
  })();
  const n = L.len(base);
  return {
    axes: [...base, ...parts],
    stems: [n + 1, n + 2, n + 4, n + 5],
    cursor: k + 193,
  };
}

export function paddle(p, trunk, item) {
  const u = item?.u;
  const k = item?.k + 2;
  const h = p?.height;
  const sign = item?.i % 2 === 0 ? 1 : -1;
  const a = sign * (0.025 + 1.46 * u + 0.016 * rng.signed(p?.seed, k));
  const t = 0.992 - 0.083 * u;
  const base = axis.at(trunk?.axis, t);
  const dir = m.unit([Math.sin(a), Math.cos(a), rng.signed(p?.seed, k + 1) * 0.14]);
  const length = (h * (0.359 - 0.147 * u + 0.019 * rng.signed(p?.seed, k + 2)) * p?.spread) / 0.568;
  const petiole = axis.limb(p, k + 3, base, L.mul(dir, length), p?.radius * (0.31 - 0.09 * u), 10, 7, 1, 0.041, 0.51);
  const bend = a + sign * (u * p?.droop + 0.105 * rng.signed(p?.seed, k + 34));
  const site =
    item?.i >= Math.floor(p?.branches * L.min(1.0, p?.density / 1.45) + 0.5)
      ? null
      : {
          fan: true,
          u,
          cluster: base,
          dir: m.unit([Math.sin(bend), Math.cos(bend), 0.21 * rng.signed(p?.seed, k + 35)]),
          side: m.unit([Math.cos(bend), -Math.sin(bend), 0.85 * rng.signed(p?.seed, k + 36)]),
          seed: p?.growth != null ? L.add(p?.seed, 893) : null,
        };
  return [
    {
      ...petiole,
      fraction: t,
      spray: site,
    },
  ];
}

export function fan(p, trunk, stem, item) {
  const u = item?.u;
  const a = item?.a;
  const k = item?.k + 2;
  const doumLocal = p?.species === 'Doum Palm';
  const skirt =
    p?.species === 'California Fan Palm' ? 0.302 : p?.species === 'Windmill Palm' ? 0.129 : L.truthy(doumLocal) ? 0.217 : 0.0;
  const dry = u < skirt && p?.habit !== 'pruned';
  const rank = L.max(0.0, (u - skirt) / (1 - skirt));
  const t = L.truthy(doumLocal) ? 0.91 + 0.089 * u : 0.951 + 0.048 * u;
  const base = axis.at(trunk?.axis, t);
  const j = rng.signed(p?.seed, k);
  const tilt = L.truthy(dry)
    ? -1.35 + (0.65 * u) / skirt + 0.087 * j
    : (L.truthy(doumLocal) ? -1.12 + 2.61 * rank : -0.81 + 2.19 * rank) +
      0.53 * (p?.lift - 0.52) -
      0.44 * (p?.droop - 0.26) +
      0.154 * j;
  const dir = m.radial(a, Math.cos(tilt), Math.sin(tilt));
  const stalk = L.mul(
    dir,
    p?.height * p?.spread * (0.326 + 0.132 * rng.draw(p?.seed, k + 1)) * (L.truthy(doumLocal) ? 0.46 : 1.0)
  );
  const b = axis.limb(
    p,
    k + 2,
    base,
    stalk,
    p?.radius * (L.truthy(doumLocal) ? 0.094 : 0.126),
    9,
    6,
    1,
    L.truthy(dry) ? -0.028 : 0.086,
    0.44
  );
  const site =
    (item?.i * 0.754877666) % 1.0 >= p?.density / 1.8
      ? null
      : {
          fan: true,
          cluster: base,
          rank,
          dry,
          a,
          dir,
          seed: p?.growth != null ? L.add(p?.seed, 893) : null,
        };
  return [
    {
      ...b,
      stem,
      fraction: t,
      spray: site,
    },
  ];
}

export function blade(p, s) {
  const k = s?.k;
  const tip = s?.line?.[L.len(s?.line) - 1];
  if (L.truthy(p?.traveller)) {
    return {
      base: tip,
      t: 1.0,
      dir: s?.dir,
      side: s?.side,
      width: p?.profile?.width,
      size: p?.scale * (10.54 - 3.15 * s?.u + 0.59 * rng.signed(s?.seed, k)),
      cluster: s?.cluster,
      tint: 1.06 + 0.18 * rng.signed(s?.seed, k + 1),
      shade: k + 2,
    };
  } else {
    const x = m.rotate(m.radial(s?.a + Math.PI / 2), s?.dir, 0.65 * rng.signed(s?.seed, k));
    const d = m.unit(L.add(s?.dir, L.mul(m.UP, L.truthy(s?.dry) ? -0.212 : 0.36 + 0.17 * s?.rank - p?.droop * 0.35)));
    const length = p?.scale * (p?.species === 'Doum Palm' ? 7.56 : 7.73) * (1 + 0.11 * rng.signed(s?.seed, k + 1));
    return {
      base: tip,
      t: 1.0,
      dir: d,
      side: m.unit(L.sub(x, L.mul(d, v.dot(x, d)))),
      size: length,
      width: p?.profile?.width,
      cluster: s?.cluster,
      fanDry: s?.dry,
      tint: 0.84 + 0.31 * s?.rank,
      shade: k + 2,
      id: s?.id,
      rank: s?.rank,
      variation: 1 + 0.22 * rng.signed(s?.seed, k + 2) * p?.variation,
    };
  }
}

export function vertices(p, b, slot) {
  const normal = m.unit(v.cross(b?.side, b?.dir));
  const dry = b?.fanDry;
  const tile = slot % (L.truthy(p?.close) ? 3 : 4);
  const freq = L.or(p?.profile?.fingers, 21) + tile;
  const split = L.or(p?.profile?.split, 0.3);
  const droop = p?.species === 'California Fan Palm' ? 0.167 : p?.species === 'Windmill Palm' ? 0.045 : 0.073;
  const sectors = (() => {
    const items = [];
    for (let i = 0, iEnd = p?.cols; i <= iEnd; i++) {
      const a = 3.04 * (i / p?.cols - 0.5);
      const x = Math.sin(a);
      const y = Math.cos(a);
      const ridge = Math.sin(a * freq);
      const fold = (L.truthy(p?.close) ? 0.043 : 0.024) * ridge * ridge + 0.18 * x * x;
      items.push({
        x,
        y,
        d: L.add(L.add(L.mul(b?.dir, 0.11 + y * 0.76), L.mul(b?.side, x * (L.truthy(dry) ? 0.49 : 0.76))), L.mul(normal, fold)),
        curl: droop * (1 + Math.sin(19 * a + tile)),
        n: L.add(normal, L.mul(b?.side, 0.33 * x + 0.36 * Math.sin(a * 2 * freq))),
      });
    }
    return items;
  })();
  return (() => {
    const items = [];
    for (let r = 0, rEnd = p?.rows; r <= rEnd; r++) {
      const t = 0.002 + (0.998 * r) / p?.rows;
      const flex = L.max(0.0, (t - 1 + split) / split) ** 2;
      const color = L.truthy(dry)
        ? L.mul([1.32, 0.57, 0.42], b?.variation * (0.55 + 0.32 * t))
        : L.mul([1.0, 1.0, 1.0], (0.86 + b?.rank * 0.32) * b?.variation * (0.67 + t * 0.46));
      for (const partValue of (() => {
        const items = [];
        for (const s of sectors ?? []) {
          const pt = L.sub(
            L.add(b?.base, L.mul(s?.d, b?.size * t)),
            L.mul(m.UP, b?.size * (t * t * (0.16 + p?.droop * 0.28) + flex * s?.curl))
          );
          items.push(
            m.vertex(
              pt,
              m.unit(L.add(s?.n, L.mul(m.UP, 0.46 * t))),
              color,
              ((tile % 2) + 0.5 + 0.495 * t * s?.x) * 0.5,
              (L.idiv(tile, 2) + 0.18 + 0.758 * t * s?.y) * 0.5
            )
          );
        }
        return items;
      })())
        items.push(partValue);
    }
    return items;
  })();
}
