// Port of home_flora/tree_organs.ls: TreeGen grow.js fruiting shoots.
// Specify local growth frames. The host keeps the supporting shoot and RNG.
import * as rng from '../botany/random.js';
import * as m from '../botany/mesh.js';
import * as v from '../lambda/scene/camera.js';
import { add, sub, mul } from '../lambda/core.js';

const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
export function axil(b, tangent, scale, shade) {
  const d = m.unit(add(add(b.dir, mul(tangent, 0.68)), mul(m.UP, 0.34)));
  return { base: b.base, dir: d, side: m.unit(sub(b.side, mul(d, v.dot(b.side, d)))), size: b.size * scale, width: 0.5,
    role: 'flower', cluster: b.cluster, tint: b.tint, t: b.t, shade };
}

export function apple(seed, k, base, scale, site, t) {
  const size = scale * (1.04 + 0.14 * rng.signed(seed, k));
  const dir = m.unit([0.1 * rng.signed(seed, k + 1), -1.0, 0.12 * rng.signed(seed, k + 2)]);
  const a = rng.draw(seed, k + 3) * Math.PI;
  return [0, 1].map((i) => ({ role: 'fruit', origin: 'flower', plane: i, base, dir, side: m.radial(a + i * Math.PI * 0.5),
    size, width: 0.49, tint: site.tint + 0.42, cluster: site.cluster, shade: k + 4 + i * 3, t }));
}

// One opportunity per host shoot. Juvenile plants skip blade shading
// draws, while the inflorescence still consumes its layout draws.
function plume(seed, k, tip, scale, site, phase, i) {
  const a = phase + 2.4 * i;
  const dir = m.unit(m.radial(a, 1.0, 1.15 + 0.6 * rng.signed(seed, k)));
  return { role: 'flower', base: tip, dir, side: m.radial(a + Math.PI / 2),
    size: scale * (1.03 + 0.2 * rng.signed(seed, k + 1)), width: 0.58, tint: site.tint + 0.42, cluster: site.cluster, shade: k + 2, t: 1.0 };
}
export function plumes(p, seed, k, tip, site) {
  const bank = p.shape === 'brush' && ['Coast Banksia', 'Firewood Banksia'].includes(p.species);
  if (p.babul && p.shape === 'wattle') {
    const n = p.juvenile ? 0 : p.close ? 1 : 2;
    if (rng.draw(seed, k) >= 0.38 * p.density) return { next: k + 1, organs: [] };
    const size = p.height * p.bladeScale * 0.0065 * (1 + 0.24 * rng.signed(seed, k + 1));
    const dir = m.unit(m.radial(site.heading, 1.0, 0.75)), side = m.radial(site.heading + Math.PI / 2);
    return { next: k + 2 + 3 * n, organs: range(0, n - 1).map((i) =>
      ({ role: 'flower', base: tip, plane: i, dir, side: m.rotate(side, dir, (i * Math.PI) / 2),
        size, width: 0.34, tint: site.tint + 0.42, cluster: site.cluster, shade: k + 2 + 3 * i, t: 1.0 })) };
  }
  if (rng.draw(seed, k) >= (p.shape === 'silk' ? 0.72 : 0.95)) return { next: k + 1, organs: [] };
  if (bank) {
    const count = p.juvenile ? 0 : p.close ? 1 : 2;
    if (rng.draw(seed, k + 1) > p.density * 0.24) return { next: k + 2, organs: [] };
    const dir = m.unit(m.radial(rng.draw(seed, k + 2) * 2 * Math.PI, 0.26, 1.0));
    const size = p.scale * (1.05 + 0.16 * rng.signed(seed, k + 3));
    const side = m.unit([0.0, dir[2], -dir[1]]);
    return { next: k + 4 + count * 3, organs: range(0, count - 1).map((i) =>
      ({ role: 'flower', plane: i, base: tip, dir, side: m.rotate(side, dir, (i * Math.PI) / 2),
        size, width: 0.29, tint: site.tint + 0.42, cluster: site.cluster, shade: k + 4 + 3 * i, t: 1.0 })) };
  }
  const n = Math.trunc(Math.floor(0.5 + p.density * (p.shape === 'silk' ? 3 : p.species === 'Chinese Fringetree' ? 8 : 5)));
  const phase = rng.draw(seed, k + 1) * 2 * Math.PI;
  return { next: k + 2 + n * (p.juvenile ? 2 : 5), organs: p.juvenile ? []
    : range(0, n - 1).map((i) => plume(seed, k + 2 + 5 * i, tip, p.scale, site, phase, i)) };
}

// TreeGen flowers(). A redbud whorl shares its supporting node. All
// florets on a raceme retain the rig link at the top of the string.
export function whorls(p, seed, k, line, site) {
  const hanging = p.shape === 'raceme', up = p.species === 'Brazilian Coral Tree' ? 1.0 : -1.0;
  const count = Math.trunc(Math.floor(0.5 + p.density * (hanging ? 2 : line.length * 1.43)));
  const n = hanging ? 17 : 6;
  const stride = (hanging ? 2 : 3) + (p.juvenile ? 0 : 3);
  const step = 3 + n * stride;
  const parts = p.juvenile ? [] : range(0, count - 1).flatMap((i) => {
    const z = k + i * step;
    const along = (i + rng.draw(seed, z)) / count, start = m.at(line, along), a = rng.draw(seed, z + 1) * 2 * Math.PI;
    const length = p.scale * (2.1 + 0.56 * rng.signed(seed, z + 2)) * (0.77 + p.droop);
    return range(0, n - 1).map((j) => {
      const t = j / n, angle = a + 2.4 * j, draw = z + 3 + j * stride;
      const h = hanging ? up * (0.55 + t) : 0.93 * rng.signed(seed, draw);
      const d = m.unit(m.radial(angle, 1.0, h)), shade = draw + stride - 3;
      const size = p.scale * (hanging ? 0.55 - 0.23 * t : 0.46) * (1 + 0.19 * rng.signed(seed, shade - 2));
      return { role: 'flower', t: along, cluster: site.cluster, tint: site.tint, shade, width: 0.54, size,
        base: hanging ? add(add(start, mul(m.UP, up * t * length)), mul(m.radial(a), t * t * length * 0.13)) : start,
        dir: d, side: m.rotate(m.radial(angle + Math.PI / 2), d, rng.signed(seed, shade - 1) * 0.85) };
    });
  });
  return { next: k + step * count, organs: parts };
}

export function cannonball(p, seed, k, tip, site) {
  const n = p.close ? 1 : 2;
  return { next: k + 4 * n, organs: range(0, n - 1).map((i) =>
    ({ role: 'fruit', origin: 'flower', plane: i, base: tip, dir: [0.0, -1.0, 0.0], t: 1.0, cluster: site.cluster, tint: 1.1,
      side: m.radial(site.stalk + (i * Math.PI) / 2), width: 0.49, size: p.radius * (0.692 + 0.118 * rng.signed(seed, k + 4 * i)), shade: k + 4 * i + 1 })) };
}
