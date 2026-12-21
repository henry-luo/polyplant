// Port of plant/blade_grid.ls. The balanced card has two rows of three
// vertices. Generate the attributes directly in mesh order, retaining the
// blade's full frame.
import * as rng from '../botany/random.js';
import * as L from '../lambda/core.js';

function inv(x, y, z) {
  const r = Math.sqrt(x * x + y * y + z * z);
  return r > 0 ? 1.0 / r : 0.0;
}
// Opposite and whorled leaves share their placement and use six draws.
// Alternate leaves also draw their position and angle. Keep the exact
// offsets used by leaves.leaf and blade for the rest of the stream.
function tint(a, b, m, t, s) {
  const c = (a + (b - a) * t) / m;
  return (c > 4.2 ? 4.2 : c) * s;
}
function unit(x, y, z) {
  const r = inv(x, y, z);
  return [x * r, y * r, z * r];
}
function bank(side, dir, angle) {
  const c = Math.cos(angle), s = Math.sin(angle);
  const x = side[0], y = side[1], z = side[2], u = dir[0], v = dir[1], w = dir[2];
  const d = (u * x + v * y + w * z) * (1 - c);
  return [x * c + (v * z - w * y) * s + u * d, y * c + (w * x - u * z) * s + v * d, z * c + (u * y - v * x) * s + w * d];
}
function cross_unit(a, b) {
  return unit(a?.[1] * b?.[2] - a?.[2] * b?.[1], a?.[2] * b?.[0] - a?.[0] * b?.[2], a?.[0] * b?.[1] - a?.[1] * b?.[0]);
}
// A complete whorl shares one anchor and pitch. Keep the original
// six draws per card even for the last, partially populated whorl.
function whorls(p, s) {
  const seed = s?.seed;
  const step = p?.draws;
  const start = s?.k;
  const count = s?.n;
  const g = p?.whorl;
  const groups = Math.trunc(Math.ceil(count / g));
  const line = s?.line;
  const segments = L.len(line) - 1;
  const first = L.max(L.or(s?.start, 0.0), L.truthy(p?.profile?.tipSpray) ? 0.68 : 0.045);
  const axis = s?.tangent;
  const flank = s?.flank;
  const normal = s?.normal;
  const green = p?.green;
  const tip = p?.tip;
  const mix = p?.mix;
  const width = p?.profile?.width * p?.conifer?.aspect;
  const variation = Number(p?.variation);
  const span = Number(p?.shootLength);
  const tone = Number(s?.tint);
  const anchors = (() => {
    const items = [];
    for (let group = 0, groupEnd = groups - 1; group <= groupEnd; group++) {
      const alongLocal = ((group + 0.5) * count) / groups;
      const t = first + ((1 - first) * alongLocal) / count;
      const h = t * segments;
      const j = L.min(segments - 1, Math.trunc(Math.floor(h)));
      items.push({
        t,
        base: L.add(line?.[j], L.mul(L.sub(line?.[j + 1], line?.[j]), h - j)),
        angle: s?.phase + group * Math.PI * 0.5,
        drop: p?.droop * (1 - t * 0.54),
      });
    }
    return items;
  })();
  return (() => {
    const items = [];
    for (let i = 0, iEnd = count - 1; i <= iEnd; i++) {
      items.push(
        (() => {
          const k = start + i * step;
          const anchor = anchors?.[L.idiv(i, g)];
          const angle = anchor?.angle + ((i % g) * 2 * Math.PI) / g;
          const sa = Math.sin(angle);
          const ca = Math.cos(angle);
          const d = L.add(
            L.add(L.mul(axis, 0.6 + 0.23 * rng.signed(seed, k) + 0.45 * anchor?.t), L.mul(flank, ca * 0.8)),
            L.mul(normal, sa * 0.8)
          );
          const dir = unit(d?.[0], d?.[1] - anchor?.drop, d?.[2]);
          const across = L.add(L.mul(flank, -sa), L.mul(normal, ca));
          const dot = across?.[0] * dir?.[0] + across?.[1] * dir?.[1] + across?.[2] * dir?.[2];
          const a = L.sub(across, L.mul(dir, dot));
          const side = bank(unit(a?.[0], a?.[1], a?.[2]), dir, rng.signed(seed, k + 1) * 0.79);
          const size = span * (1 + rng.signed(seed, k + 2) * 0.14);
          const crease = cross_unit(side, dir);
          const n = unit(
            crease?.[0] * 0.43 + dir?.[0] * 0.29,
            crease?.[1] * 0.43 + 0.77 + dir?.[1] * 0.29,
            crease?.[2] * 0.43 + dir?.[2] * 0.29
          );
          const shade = (0.945 + 0.074 * rng.signed(seed, k + 3)) * tone;
          const ratio = (0.25 + 0.23 * rng.draw(seed, k + 4)) * variation;
          return {
            base: anchor?.base,
            dir,
            side,
            width,
            size,
            t: anchor?.t,
            id: s?.id,
            n,
            crease,
            roll: rng.draw(seed, k + 5),
            curl: 0.0,
            c: L.range(0, 2).map((j) => tint(green?.[j], tip?.[j], mix?.[j], ratio, shade)),
          };
        })()
      );
    }
    return items;
  })();
}
function twigs(p, s) {
  if (p?.whorl > 1) {
    return whorls(p, s);
  }
  const seed = s?.seed;
  const variation = Number(p?.variation);
  const green = p?.green;
  const tip = p?.tip;
  const mix = p?.mix;
  const line = s?.line;
  const segments = L.len(line) - 1;
  const count = s?.n;
  const axis = s?.tangent;
  const flank = s?.flank;
  const normal = s?.normal;
  const chords = (() => {
    const items = [];
    for (let j = 0, jEnd = segments - 1; j <= jEnd; j++) {
      const a = line?.[j];
      const b = line?.[j + 1];
      const d = unit(b?.[0] - a?.[0], b?.[1] - a?.[1], b?.[2] - a?.[2]);
      const q = L.add(d, L.mul(L.sub(axis, d), 0.36));
      items.push(unit(q?.[0], q?.[1], q?.[2]));
    }
    return items;
  })();
  const pine = p?.pine;
  const phase = Number(s?.phase);
  const sign = Math.cos(phase) < 0 ? -1.0 : 1.0;
  const first = L.max(L.or(s?.start, 0.0), L.truthy(p?.profile?.tipSpray) ? 0.68 : L.truthy(pine) ? 0.24 : 0.045);
  const width = p?.profile?.width * p?.conifer?.aspect;
  const droop = Number(p?.droop);
  const span = Number(s?.size);
  const step = p?.draws;
  const start = s?.k;
  const tone = Number(s?.tint);
  const cones = s?.cones;
  return L.range(0, count - 1).map((i) =>
    cones != null && cones?.[i] != null
      ? cones?.[i]
      : (() => {
          const k = start + i * step;
          const leader = i === count - 1;
          const t = L.truthy(leader) ? 1.0 : first + ((1 - first) * (i + rng.draw(seed, k))) / count;
          const h = t * segments;
          const j = L.min(segments - 1, Math.trunc(Math.floor(h)));
          const base = L.add(line?.[j], L.mul(L.sub(line?.[j + 1], line?.[j]), h - j));
          const jitter = rng.signed(seed, k + 1);
          const hand = i % 2 === 1 ? -sign : sign;
          const sweep = L.truthy(leader) ? jitter * 0.07 : hand * (1.12 - 0.54 * t + 0.32 * jitter);
          const lift = L.truthy(pine)
            ? 0.39 - 0.55 * droop + rng.signed(seed, k + 2) * 0.36
            : 0.31 * t - 0.53 * droop + rng.signed(seed, k + 2) * 0.37;
          const d = L.add(L.add(chords?.[j], L.mul(flank, sweep)), L.mul(normal, lift));
          const dir = unit(d?.[0], d?.[1], d?.[2]);
          const angle =
            (L.truthy(pine) ? 0.84 : 0.64) * Math.sin(phase + i * 2.4) + (L.truthy(pine) ? 0.19 : 0.24) * rng.signed(seed, k + 3);
          const side = bank(cross_unit(dir, normal), dir, angle);
          const size = span * (L.truthy(leader) ? 1.06 : 0.83 + 0.11 * t) * (1 + 0.21 * rng.signed(seed, k + 4));
          const crease = cross_unit(side, dir);
          const n = unit(
            crease?.[0] * 0.43 + dir?.[0] * 0.29,
            crease?.[1] * 0.43 + 0.77 + dir?.[1] * 0.29,
            crease?.[2] * 0.43 + dir?.[2] * 0.29
          );
          const shade = (0.945 + 0.074 * rng.signed(seed, k + 5)) * (tone * (0.91 + 0.16 * t));
          const ratio = (0.25 + 0.23 * rng.draw(seed, k + 6)) * variation;
          return {
            base,
            dir,
            side,
            width,
            size,
            t,
            id: s?.id,
            n,
            crease,
            roll: rng.draw(seed, k + 7),
            curl: 0.0,
            c: L.truthy(p?.atlas)
              ? L.mul([1.0, 1.0, 1.0], L.mul(shade, L.add(1, L.mul(L.sub(ratio, 0.3), 0.45))))
              : L.range(0, 2).map((jLocal) => tint(green?.[jLocal], tip?.[jLocal], mix?.[jLocal], ratio, shade)),
          };
        })()
  );
}
// Monkey Puzzle leaves follow the entire arm. Each scale is oriented
// along a short section of the axis, which may cross a segment boundary.
function along(line, segments, t) {
  const h = t * segments;
  const j = L.min(segments - 1, Math.trunc(Math.floor(h)));
  const a = line?.[j];
  const b = line?.[j + 1];
  const d = h - j;
  return [a?.[0] + (b?.[0] - a?.[0]) * d, a?.[1] + (b?.[1] - a?.[1]) * d, a?.[2] + (b?.[2] - a?.[2]) * d];
}
export function scale_leaf(p, s, i) {
  const k = s?.k + i * (6 + p?.tileDraws);
  const seed = s?.seed;
  const t = (i + rng.draw(seed, k)) / s?.n;
  const segments = L.len(s?.line) - 1;
  const base = along(s?.line, segments, t);
  const tip = along(s?.line, segments, L.min(1.0, t + 0.02));
  const d = unit(tip?.[0] - base?.[0], tip?.[1] - base?.[1], tip?.[2] - base?.[2]);
  const n = Math.abs(d?.[1]) > 0.95 ? unit(0.0, d?.[2], L.neg(d?.[1])) : unit(-d?.[2], 0.0, d?.[0]);
  const a = bank(n, d, i * 2.4 + 0.042 * rng.signed(seed, k + 1));
  const side = [d?.[1] * a?.[2] - d?.[2] * a?.[1], d?.[2] * a?.[0] - d?.[0] * a?.[2], d?.[0] * a?.[1] - d?.[1] * a?.[0]];
  return {
    base,
    dir: unit(d?.[0] + a?.[0] * 0.84, d?.[1] + a?.[1] * 0.84, d?.[2] + a?.[2] * 0.84),
    side,
    size: p?.scale * (1.06 + 0.2 * rng.signed(seed, k + 2)),
    cluster: s?.line?.[0],
    tint: s?.tint,
    width: p?.profile?.width,
    shade: k + 3,
    t,
  };
}
function scales(p, s) {
  const seed = s?.seed;
  const variation = Number(p?.variation);
  const green = p?.green;
  const tip = p?.tip;
  const mix = p?.mix;
  return (() => {
    const items = [];
    for (let i = 0, iEnd = s?.n - 1; i <= iEnd; i++) {
      items.push(
        (() => {
          const b = scale_leaf(p, s, i);
          const k = b?.shade;
          const d = b?.dir;
          const v = L.sub(L.add(b?.base, L.mul(d, b?.size * 0.58)), b?.cluster);
          const out = unit(v?.[0], v?.[1], v?.[2]);
          const normal = unit(out?.[0] + d?.[0] * 0.32, out?.[1] + 0.65 + d?.[1] * 0.32, out?.[2] + d?.[2] * 0.32);
          const shade = (0.945 + 0.22 * rng.signed(seed, k)) * s?.tint;
          const ratio = (0.63 * rng.draw(seed, k + 1) + 0.06) * variation;
          return {
            ...b,
            id: s?.id,
            n: normal,
            curl: rng.signed(seed, k + 2) * 0.12 + 0.085,
            c: L.range(0, 2).map((j) => tint(green?.[j], tip?.[j], mix?.[j], ratio, shade)),
          };
        })()
      );
    }
    return items;
  })();
}
export function spray(p, s) {
  if (s.ready != null) return s.ready;
  if (s.scales) return scales(p, s);
  if (p.conifer != null) return twigs(p, s);
  const seed = s.seed, start = s.k, count = s.n;
  const tangent = s.tangent, cluster = s.cluster;
  const scale = p.sprayScale, phase = s.phase, variation = p.variation;
  const droop = p.droop, advance = p.advance, tone = s.tint;
  const stride = p.willow ? 1.15 : 0.47;
  const jitter = p.arrangement === 'native' ? 0.45 : 0.072;
  const gum = p.profile.gum;
  const begin = Math.max(gum ? 0.18 : 0.045, s.start ?? 0.0);
  const span = scale * (p.species === 'Mānuka' ? 2.6 : ['Common Heather', 'Rosemary', 'Aak'].includes(p.species) ? 2.25 : p.bush ? 1.56 : 1.0);
  const custom = p.custom && !p.juvenile, offset = s.offset ?? 0;
  const origin = p.floraFruit ? 'flower' : p.organ === 'fruit' ? 'unknown' : null;
  const organSeed = p.seed + 4127;
  const green = p.green, tip = p.tip, mix = p.mix;
  const g = p.whorl, step = p.draws;
  const bloom = p.profile.bloom ?? 0.7;
  // Sun-facing blooms depend on the tint of the entire spray.
  const magnolia = p.shape === 'magnolia';
  const sunRate = magnolia ? (tone > 1.03 ? 0.23 : 0.035) : tone > 1.02 ? 0.67 : 0.16;
  const sunScale = magnolia ? 1.23 : 0.83;
  const groups = Math.ceil(count / g);
  const tx = tangent[0] * stride, ty = tangent[1] * stride, tz = tangent[2] * stride;
  const cherry = p.cherry, atlas = p.atlas, juvenile = p.juvenile, width = p.profile.width;
  const line = s.line, segs = line.length - 1;
  const out = [];
  for (let i = 0; i < count; i++) {
    const cursor = start + step * i;
    const along = g === 1 ? i + rng.draw(seed, cursor) : ((Math.trunc(i / g) + 0.5) * count) / groups;
    const t = begin + ((1 - begin) * along) / count;
    const h = t * segs, j = Math.min(segs - 1, Math.trunc(Math.floor(h)));
    const left = line[j], right = line[j + 1];
    const delta = h - j;
    const x = left[0] + (right[0] - left[0]) * delta, y = left[1] + (right[1] - left[1]) * delta, z = left[2] + (right[2] - left[2]) * delta;
    const a = g > 1 ? phase + Math.trunc(i / g) * Math.PI * 0.5 + ((i % g) * 2 * Math.PI) / g
      : i * advance + phase + rng.signed(seed, cursor + 1) * jitter;
    const k = g === 1 ? cursor + 2 : cursor;
    const sa = Math.sin(a), ca = Math.cos(a);
    const dx = ca + tx, dy = rng.signed(seed, k) * 0.74 + 0.39 - droop + ty, dz = sa + tz;
    const r = inv(dx, dy, dz), ux = dx * r, uy = dy * r, uz = dz * r;
    const vy = gum ? uy - (0.64 + 0.24 * droop - 0.34 * t) : uy;
    const length = gum ? inv(ux, vy, uz) : 1.0;
    const ax = ux * length, ay = vy * length, az = uz * length;
    let across;
    if (gum) across = bank(unit(-az, 0.0, ax), [ax, ay, az], rng.signed(seed, k + 2) * 1.34);
    else {
      const u = ax, v = ay, w = az;
      const angle = rng.signed(seed, k + 1) * 0.97, c = Math.cos(angle), b = Math.sin(angle), d = (u * -sa + w * ca) * (1 - c);
      across = [-sa * c + v * ca * b + u * d, (-w * sa - u * ca) * b + v * d, ca * c + v * sa * b + w * d];
    }
    const chance = p.gumFlowers ? (t > 0.58 ? 1.8 : 0.16) : 1.0;
    const extra = custom && rng.draw(organSeed, offset + i) < p.organDensity * chance;
    const tilted = extra && (p.gumFlowers || p.organ !== 'flower');
    const dir = !tilted ? [ax, ay, az] : p.gumFlowers ? unit(ax * 0.84, ay * 0.84 + 1, az * 0.84) : unit(ax * 0.31, ay * 0.31 - 1, az * 0.31);
    const u = dir[0], v = dir[1], w = dir[2];
    let side = across;
    if (tilted) {
      const dot = across[0] * u + across[1] * v + across[2] * w;
      side = unit(across[0] - u * dot, across[1] - v * dot, across[2] - w * dot);
    }
    const z0 = gum ? k + 1 : k;
    const leafSize = span * (1 + rng.signed(seed, z0 + 2) * 0.31);
    const size = extra ? leafSize * p.organSize : leafSize, mid = size * 0.58;
    const xx = x + u * mid - cluster[0], yy = y + v * mid - cluster[1], zz = z + w * mid - cluster[2];
    const f = inv(xx, yy, zz);
    const nx = xx * f + u * 0.32, ny = yy * f + 0.65 + v * 0.32, nz = zz * f + w * 0.32, n = inv(nx, ny, nz);
    const shade = (0.945 + 0.22 * rng.signed(seed, z0 + 3)) * tone, ratio = (0.63 * rng.draw(seed, z0 + 4) + 0.06) * variation;
    // A blossom uses a wider blade even when juvenile growth hides its
    // flower tile. The extra draw follows the curl in each random sequence.
    const flower = cherry && rng.draw(seed, z0 + 6) < bloom;
    const sun = p.sunFlowers && rng.draw(seed, z0 + 6) < sunRate;
    let rgb;
    if (atlas) {
      const gray = shade * (1 + (ratio - 0.3) * 0.45);
      rgb = [gray, gray, gray];
    } else rgb = [tint(green[0], tip[0], mix[0], ratio, shade), tint(green[1], tip[1], mix[1], ratio, shade), tint(green[2], tip[2], mix[2], ratio, shade)];
    out.push({ id: s.id, t, base: [x, y, z], dir, side, size: sun ? size * sunScale : size,
      role: extra ? p.organ : (flower || sun) && !juvenile ? 'flower' : null, blossom: extra,
      origin: extra ? origin : null,
      width: flower ? 0.52 : extra ? (p.organ === 'cone' ? 0.294 : 0.5) : width, n: [nx * n, ny * n, nz * n], c: rgb,
      curl: rng.signed(seed, z0 + 5) * 0.12 + 0.085 });
  }
  return out;
}
// As in leaves.frame, form the right-handed basis, normalize all three
// columns and extract its unit quaternion. The basis is never reflected.
function rotation(side, dir) {
  const u = dir[0], v = dir[1], w = dir[2];
  let x = side[1] * w - side[2] * v, y = side[2] * u - side[0] * w, z = side[0] * v - side[1] * u;
  if (x * x + y * y + z * z < 1e-12) {
    if (Math.abs(u) < 0.9) { x = 0.0; y = -w; z = v; } else { x = -v; y = u; z = 0.0; }
  }
  const q = inv(x, y, z);
  const l = x * q, m = y * q, n = z * q;
  const xx = v * n - w * m, xy = w * l - u * n, xz = u * m - v * l;
  const sx = Math.sqrt(xx * xx + xy * xy + xz * xz), sy = Math.sqrt(u * u + v * v + w * w), sz = Math.sqrt(l * l + m * m + n * n);
  const a = xx / sx, b = u / sy, c = l / sz, d = xy / sx, e = v / sy, f = m / sz, g = xz / sx, h = w / sy, i = n / sz;
  const trace = a + e + i;
  let rx, ry, rz, rw;
  if (trace > 0) {
    const t = 0.5 / Math.sqrt(trace + 1);
    rx = (h - f) * t; ry = (c - g) * t; rz = (d - b) * t; rw = 0.25 / t;
  } else if (a > e && a > i) {
    const t = 2 * Math.sqrt(1 + a - e - i);
    rx = 0.25 * t; ry = (b + d) / t; rz = (c + g) / t; rw = (h - f) / t;
  } else if (e > i) {
    const t = 2 * Math.sqrt(1 + e - a - i);
    rx = (b + d) / t; ry = 0.25 * t; rz = (f + h) / t; rw = (c - g) / t;
  } else {
    const t = 2 * Math.sqrt(1 + i - a - e);
    rx = (c + g) / t; ry = (f + h) / t; rz = 0.25 * t; rw = (d - b) / t;
  }
  const r = Math.sqrt(rx * rx + ry * ry + rz * rz + rw * rw);
  return [rx / r, ry / r, rz / r, rw / r];
}
export function build(p, blades) {
  const count = blades.length;
  const fold = p.leafFold, cup = p.leafCup, twist = p.leafTwist, curl = p.leafCurl;
  // All cards have two rows. Preserve sin(pi)'s tiny nonzero value.
  const tipWave = Math.sin(Math.PI);
  const tiles = p.atlas || p.organ === 'none' ? 2 : 4;
  const points = new Array(18 * count).fill(0.0), normals = new Array(18 * count).fill(0.0);
  const colors = new Array(18 * count).fill(0.0), uvs = new Array(12 * count).fill(0.0);
  const faces = new Array(12 * count).fill(0), frames = new Array(11 * count).fill(0.0);
  for (let slot = 0; slot < count; slot++) {
    const b = blades[slot];
    const twig = b.crease != null;
    const pos = b.base, dir = b.dir, side = b.side, n = b.n, rgb = b.c;
    const width = b.width, size = b.size, arch = b.curl;
    const axis = twig ? b.crease : n;
    const tile = twig ? Math.trunc(Math.floor(b.roll * tiles)) : b.role != null ? 2 + (b.tile != null ? b.tile : slot % 2) : slot % tiles;
    const rot = rotation(side, dir);
    const j = 11 * slot;
    frames[j] = slot;
    frames[j + 1] = pos[0]; frames[j + 2] = pos[1]; frames[j + 3] = pos[2];
    frames[j + 4] = rot[0]; frames[j + 5] = rot[1]; frames[j + 6] = rot[2]; frames[j + 7] = rot[3];
    frames[j + 8] = width * size * 2; frames[j + 9] = size;
    frames[j + 10] = b.role != null ? 2.0 : twig ? 1.0 : 0.0;
    for (let v = 0; v < 6; v++) {
      const x = (v % 3) - 1, y = v < 3 ? 0.0 : 1.0, edge = x * x;
      const lift = twig ? width * y * (edge * (0.32 + fold + cup * y) + twist * x) - curl * y * y
        : b.blossom ? 0.0 : width * (fold * edge + cup * edge * (0.5 + y) + twist * x * y) - curl * y * y;
      const dy = twig ? 0.0 : edge * width * (0.21 + 0.1 * y) - y * arch + (v < 3 ? 0.0 : tipWave) * (0.087 + arch * 0.22);
      const along = size * y, across = size * width * x, up = lift * size;
      const k = 18 * slot + 3 * v, t = 12 * slot + 2 * v;
      points[k] = pos[0] + dir[0] * along + side[0] * across + axis[0] * up;
      points[k + 1] = pos[1] + dir[1] * along + side[1] * across + axis[1] * up + dy * size;
      points[k + 2] = pos[2] + dir[2] * along + side[2] * across + axis[2] * up;
      const a = x * ((twig ? 0.29 : 0.41) + fold + cup * y) + twist * y, d = (y - 0.5) * 0.38;
      const nx = n[0] + side[0] * a + dir[0] * d, ny = n[1] + side[1] * a + dir[1] * d, nz = n[2] + side[2] * a + dir[2] * d;
      const scale = inv(nx, ny, nz);
      normals[k] = nx * scale; normals[k + 1] = ny * scale; normals[k + 2] = nz * scale;
      colors[k] = rgb[0]; colors[k + 1] = rgb[1]; colors[k + 2] = rgb[2];
      uvs[t] = ((tile % 2) + 0.5 + x * 0.495) * 0.5;
      uvs[t + 1] = (Math.trunc(tile / 2) + 0.005 + y * 0.99) * 0.5;
    }
    for (let col = 0; col < 2; col++) {
      const k = slot * 12 + col * 6, a = slot * 6 + col;
      faces[k] = a; faces[k + 1] = a + 1; faces[k + 2] = a + 4;
      faces[k + 3] = a; faces[k + 4] = a + 4; faces[k + 5] = a + 3;
    }
  }
  return { mesh: { positions: points, normals, colors, uvs, indices: faces }, frames,
    links: blades.map((b) => [b.id, b.t]),
    organs: blades.flatMap((b, i) => (b.role != null ? [{ slot: i, role: b.role, origin: b.origin ?? null, primary: i - (b.plane ?? 0) }] : [])) };
}
