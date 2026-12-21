// Port of plant/shoots.ls.
// TreeGen shoot-layout.js. Annual tiers run on a separate stream so
// changing the number of twigs does not move the supporting branches.
import * as L from '../lambda/core.js';
import * as rng from '../botany/random.js';
import * as m from '../botany/mesh.js';
import * as axis from './axes.js';
import * as v from '../lambda/scene/camera.js';

function tiers_at(seed, n, first, k) {
  const count = L.min(n - first, 4 + Math.trunc(Math.floor(3 * rng.draw(seed, k))));
  const phase = 2 * Math.PI * rng.draw(seed, k + 1);
  const layer = (() => {
    const items = [];
    for (let i = 0, iEnd = count - 1; i <= iEnd; i++) {
      const t = (i + 0.5) / count;
      items.push({
        t: (first + count * (0.38 + 0.19 * t + 0.09 * rng.draw(seed, k + 2 + i))) / n,
        angle: phase + (i * 2 * Math.PI) / count,
      });
    }
    return items;
  })();
  if (first + count >= n) {
    return layer;
  } else {
    return [...layer, ...tiers_at(seed, n, first + count, k + 2 + count)];
  }
}

export function tiers(p) {
  return tiers_at(p?.seed + 2639, p?.branches, 0, 0);
}

export function start_spray(p, s) {
  const chord = s?.tangent;
  const u = m.unit(v.cross(chord, Math.abs(chord?.[1]) > 0.95 ? [0.0, 0.0, 1.0] : m.UP));
  const flank = L.truthy(p?.nativeLayout) ? m.rotate(u, chord, 0.37 * Math.sin(s?.phase)) : u;
  const normal = L.truthy(p?.nativeLayout) ? v.cross(flank, chord) : v.cross(chord, flank);
  const span = m.norm(L.sub(s?.line?.[0], s?.line?.[L.len(s?.line) - 1]));
  const size =
    L.min(p?.shootLength * (L.truthy(p?.pine) ? 1.12 : 1.24), p?.shootLength * 0.86 + span * 0.72) *
    (0.96 + 0.12 * Math.cos(s?.phase));
  return {
    ...s,
    flank,
    normal,
    size,
  };
}

function native(p, s, i, k, t) {
  const seed = s?.seed;
  const leader = t === 1.0;
  const b = L.min(L.len(s?.line) - 2, Math.trunc(Math.floor(L.mul(t, L.len(s?.line) - 1))));
  const tangent = m.unit(L.sub(s?.line?.[L.add(b, 1)], s?.line?.[b]));
  const chord = m.unit(L.add(tangent, L.mul(L.sub(s?.tangent, tangent), 0.36)));
  const hand = (i % 2 === 1 ? -1.0 : 1.0) * (Math.cos(s?.phase) < 0 ? -1.0 : 1.0);
  const jitter = rng.signed(seed, k);
  const sweep = L.truthy(leader) ? L.mul(jitter, 0.07) : L.mul(hand, L.add(L.sub(1.12, L.mul(0.54, t)), L.mul(0.32, jitter)));
  const lift = L.truthy(p?.pine)
    ? L.add(L.sub(0.39, L.mul(0.55, p?.droop)), rng.signed(seed, L.add(k, 1)) * 0.36)
    : L.add(L.sub(L.mul(0.31, t), L.mul(0.53, p?.droop)), rng.signed(seed, L.add(k, 1)) * 0.37);
  const dir = m.unit(L.add(L.add(chord, L.mul(s?.flank, sweep)), L.mul(s?.normal, lift)));
  const bank =
    (L.truthy(p?.pine) ? 0.84 : 0.64) * Math.sin(L.add(s?.phase, L.mul(i, 2.4))) +
    (L.truthy(p?.pine) ? 0.19 : 0.24) * rng.signed(seed, L.add(k, 2));
  const side = m.rotate(m.unit(v.cross(dir, s?.normal)), dir, bank);
  const size = L.mul(
    L.mul(s?.size, L.truthy(leader) ? 1.06 : L.add(0.83, L.mul(0.11, t))),
    1 + 0.21 * rng.signed(seed, L.add(k, 3))
  );
  return {
    dir,
    side,
    size,
    tint: L.mul(s?.tint, L.add(0.91, L.mul(0.16, t))),
    shade: L.add(k, 4),
  };
}

function arranged(p, s, i, k, t) {
  const g = p?.whorl;
  const seed = s?.seed;
  const a =
    g > 1
      ? L.add(L.add(s?.phase, L.idiv(i, g) * Math.PI * 0.5), L.div((i % g) * 2 * Math.PI, g))
      : L.add(L.add(L.mul(i, p?.advance), s?.phase), rng.signed(seed, k) * 0.072);
  const q = g > 1 ? k : L.add(k, 1);
  const dir = m.unit(
    L.sub(
      L.add(
        L.add(L.mul(s?.tangent, L.add(0.6 + 0.23 * rng.signed(seed, q), L.mul(0.45, t))), L.mul(s?.flank, Math.cos(a) * 0.8)),
        L.mul(s?.normal, Math.sin(a) * 0.8)
      ),
      L.mul(m.UP, L.mul(p?.droop, L.sub(1, L.mul(t, 0.54))))
    )
  );
  const across = L.add(L.mul(s?.flank, -Math.sin(a)), L.mul(s?.normal, Math.cos(a)));
  const side = m.rotate(m.unit(L.sub(across, L.mul(dir, v.dot(across, dir)))), dir, rng.signed(seed, L.add(q, 1)) * 0.79);
  return {
    dir,
    side,
    size: L.mul(p?.shootLength, 1 + rng.signed(seed, L.add(q, 2)) * 0.14),
    tint: s?.tint,
    shade: L.add(q, 3),
  };
}

export function place(p, s, i) {
  const k = L.add(s?.k, L.mul(i, p?.draws));
  const g = p?.whorl;
  const along = g === 1 ? L.add(i, rng.draw(s?.seed, k)) : L.div(L.mul(L.idiv(i, g) + 0.5, s?.n), Math.ceil(L.div(s?.n, g)));
  const first = L.max(
    L.or(s?.start, 0.0),
    L.truthy(p?.profile?.tipSpray) ? 0.68 : L.truthy(p?.pine) && L.truthy(p?.nativeLayout) ? 0.24 : 0.045
  );
  const t = L.truthy(p?.nativeLayout) && i === L.sub(s?.n, 1) ? 1.0 : L.add(first, L.div(L.mul(L.sub(1, first), along), s?.n));
  const b = L.truthy(p?.nativeLayout) ? native(p, s, i, L.add(k, 1), t) : arranged(p, s, i, L.add(k, g === 1 ? 1 : 0), t);
  return {
    ...b,
    base: axis.at(s?.line, t),
    width: L.mul(p?.profile?.width, p?.conifer?.aspect),
    t,
  };
}

export function vertices(p, b) {
  const tile = Math.trunc(
    Math.floor(L.mul(b?.roll, L.truthy(p?.custom) || p?.organ === 'none' ? 2 : L.truthy(p?.close) && !L.truthy(p?.bush) ? 3 : 4))
  );
  return (() => {
    const items = [];
    for (let r = 0, rEnd = p?.rows; r <= rEnd; r++) {
      for (let x = -1, xEnd = 1; x <= xEnd; x++) {
        const y = L.div(r, p?.rows);
        const lift = L.sub(
          L.mul(
            L.mul(b?.width, y),
            L.add(L.mul(Math.abs(x), L.add(L.add(0.32, p?.leafFold), L.mul(p?.leafCup, y))), L.mul(p?.leafTwist, x))
          ),
          L.mul(L.mul(p?.leafCurl, y), y)
        );
        const pt = L.add(
          L.add(L.add(b?.base, L.mul(b?.dir, L.mul(b?.size, y))), L.mul(b?.side, L.mul(L.mul(b?.size, b?.width), x))),
          L.mul(b?.crease, L.mul(b?.size, lift))
        );
        const n = m.unit(
          L.add(
            L.add(
              b?.n,
              L.mul(b?.side, L.add(L.mul(x, L.add(L.add(0.29, p?.leafFold), L.mul(p?.leafCup, y))), L.mul(p?.leafTwist, y)))
            ),
            L.mul(b?.dir, L.mul(L.sub(y, 0.5), 0.38))
          )
        );
        items.push(
          m.vertex(
            pt,
            n,
            b?.c,
            L.mul(L.add((tile % 2) + 0.5, L.mul(x, 0.495)), 0.5),
            L.mul(L.add(L.idiv(tile, 2) + 0.005, L.mul(y, 0.99)), 0.5)
          )
        );
      }
    }
    return items;
  })();
}
