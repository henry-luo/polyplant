// Port of plant/needle_surface.ls.
// TreeGen conifer.js paintConifer. Project each shoot into one atlas tile.
// Preserve stroke order and Float32 depth comparisons at overlapping tips.
import * as L from '../lambda/core.js';
import * as needles from './needles.js';

function clamp(x) {
  return x < 0.0 ? 0.0 : x > 1.0 ? 1.0 : x;
}
const WOOD = [0.46, 0.3, 0.18];

// Paint bent needles before the straight tips. Equal depths are resolved
// by the last stroke, so interleaving these two passes changes the atlas.
function* strokes(plan) {
  for (const q of plan.stems) yield { a: q.a, b: q.b, r: q.r, light: 0.38, wood: !L.truthy(q.green) };
  for (const q of plan.needles) {
    if (q.mid == null) continue;
    const r = q.r ?? 0.00083;
    yield { a: q.a, b: q.mid, r, light: q.light - 0.09 };
    yield { a: q.mid, b: q.b, r, light: q.light, taper: true };
  }
  for (const q of plan.needles) {
    if (q.mid == null) yield { a: q.a, b: q.b, r: q.r ?? 0.00083, light: q.light, taper: true };
  }
  for (const q of plan.buds) {
    yield { a: q.b, b: L.add(q.b, L.mul(q.dir, 2.2 * q.r)), r: q.r, light: 0.74, wood: true };
  }
}

export function tile(p, profile, kind, index) {
  const plan = needles.plan({ ...p, profile, conifer: kind }, index);
  const n = L.idiv(p.resolution, 2);
  const sy = (0.99 * n) / kind.length;
  const sx = (0.495 * n) / (profile.width * kind.aspect * kind.length);
  const width =
    kind.layout === 'trimerous'
      ? 0.007
      : L.inn(kind.layout, ['fan', 'cypress', 'sequoia'])
        ? 0.0048
        : L.inn(kind.layout, ['alternate', 'opposite'])
          ? 0.00148
          : 0.0025;
  const rough = Math.sqrt(p.leafRoughness);
  const ground = {
    r: p.base[0],
    g: p.base[1],
    b: p.base[2],
    cutout: true,
    h: 0.05,
    ao: 239 / 255,
    rough,
  };
  const pixels = Array(n * n).fill(ground);
  const z = new Float32Array(n * n).fill(-1000);
  for (const s of strokes(plan)) {
    const x0 = n * 0.5 + s.a[0] * sx - 0.5;
    const y0 = n * 0.005 + s.a[1] * sy - 0.5;
    const dx = (s.b[0] - s.a[0]) * sx;
    const dy = (s.b[1] - s.a[1]) * sy;
    const inv = 1 / Math.max(0.00001, dx * dx + dy * dy);
    const size = Math.max(s.wood ? 1.26 : 0.78, Math.max(s.r * sy, n * (s.wood ? 0.0037 : width)));
    const x1 = Math.max(1, Math.ceil(x0 + Math.min(0.0, dx) - size));
    const x2 = Math.min(n - 2, Math.floor(x0 + Math.max(0.0, dx) + size));
    const y1 = Math.max(1, Math.ceil(y0 + Math.min(0.0, dy) - size));
    const y2 = Math.min(n - 2, Math.floor(y0 + Math.max(0.0, dy) + size));
    if (x1 > x2 || y1 > y2) {
      continue;
    }
    const fade = Math.max(0.0, Math.min(0.78, s.light * 0.59));
    const rgb = s.wood ? WOOD : L.add(p.base, L.mul(L.sub(p.tip, p.base), fade));
    for (let y = y1; y <= y2; y++) {
      for (let x = x1; x <= x2; x++) {
        const a = x - x0;
        const b = y - y0;
        const t = clamp((a * dx + b * dy) * inv);
        const d = (a - dx * t) ** 2 + (b - dy * t) ** 2;
        const w = size * (s.taper ? 1 - 0.62 * t ** 4 : 1 - 0.16 * t);
        if (d > w * w) {
          continue;
        }
        const k = y * n + x;
        const depth = s.a[2] + (s.b[2] - s.a[2]) * t;
        if (z[k] > depth) {
          continue;
        }
        z[k] = depth;
        const ridge = 1 - d / (w * w);
        const exposure = clamp(y / n + 0.8 * Math.abs(x / n - 0.5));
        const value =
          0.57 + 0.32 * s.light + 0.13 * ridge * p.veins + 0.18 * t + 0.22 * exposure - 0.12 * p.spots * (1 - s.light);
        pixels[k] = {
          r: rgb[0] * value,
          g: rgb[1] * value,
          b: rgb[2] * value,
          cutout: false,
          h: 0.05 + 0.086 * ridge + 0.058 * s.light,
          ao: Math.min(1.0, 0.67 + 0.21 * s.light + 0.18 * exposure),
          rough: s.wood ? 0.84 : rough + 0.06 - 0.08 * ridge,
        };
      }
    }
  }
  return pixels;
}
