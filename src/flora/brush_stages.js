// Port of flora/brush_stages.ls. Brush flowers are contiguous, tagged
// grids. Change an entire head around its stalk insertion before generating
// normals and separating materials.
import * as life from '../botany/reproduction.js';
import * as flowers from './brush_bloom.js';
import * as capsules from './orchid_capsules.js';
import * as bloom from './bloom_stage.js';
import * as b from '../botany/brush.js';
import * as m from '../botany/mesh.js';
import { add, sub, mul, max, sum, or, idiv, fill } from '../lambda/core.js';

function shape(p, parts, stem, phase, wilt) {
  const head = parts[0];
  const anchor = pivot(head, stem);
  const axis = or(or(head.face, stem?.axis), m.UP);
  const length = max(parts.flatMap((q) => q.points.map((pt) => m.norm(sub(pt.p, anchor)))));
  if (phase === 'bud') {
    const r = 0.16 * length;
    const bud = b.bead(p, add(anchor, mul(axis, 1.68 * r)), r, 1.72 * r, p.accent, {
      axis, tile: 2, cols: 12, rows: 10, shape: (z, a) => (1 - 0.18 * z) * (1 + 0.064 * Math.cos(5 * a + z)),
      paint: (t, a, c, pt) => b.mix(p.base, c, t * t * (0.68 + 0.23 * Math.cos(5 * a + t))),
    });
    return b.tagged([{ ...bud, face: axis }], 'flower', null, 'bud');
  }
  const scale = phase === 'half' ? 0.67 : 1.0 - 0.37 * wilt;
  return parts.map((q) => ({
    ...q, points: q.points.map((pt) => {
      const delta = sub(pt.p, anchor), t = m.norm(delta) / length;
      const sag = wilt * t * t * length * (0.37 + 0.08 * Math.sin(12 * t));
      return {
        ...pt, p: sub(add(anchor, mul(delta, scale + 0.08 * wilt * t * Math.sin(16 * t))), mul(m.UP, sag)),
        c: b.mix(pt.c, [0.22, 0.074, 0.019], wilt * (0.61 + 0.31 * t)),
      };
    }),
  }));
}
// Anchor a replacement at the original point of insertion. Fruits already
// sculpted by the species builder keep their surface, seeds and calyx.
function pivot(head, stem) {
  if (head.organ.at != null) return head.organ.at;
  if (stem?.mount != null) return stem.anchor;
  if (head.wrap) {
    const out = [];
    for (let k = 0; k <= 2; k++) {
      const col = [];
      for (let j = 0; j <= head.cols - 1; j++) col.push(head.points[j].p[k]);
      out.push(sum(col) / head.cols);
    }
    return out;
  }
  return head.points[idiv(head.cols, 2)].p;
}
function ripen(parts, at, s) {
  const scale = life.scale(s);
  return parts.map((q) => ({
    ...q, points: q.points.map((pt) => ({ ...pt, p: add(at, mul(sub(pt.p, at), scale)), c: life.color(s, [0.12, 0.33, 0.025], pt.c, [0.18, 0.071, 0.021]) })),
  }));
}
function set_fruit(p, parts, stem, at, s, i) {
  const head = parts[0];
  const axis = p.m.form === 'wisteria' ? mul(-1.0, m.UP) : or(or(head.face, stem?.axis), m.UP);
  if (p.capsuleFrame != null) return capsules.build(p, at, or(stem?.axis, axis), s, i);
  const size = max(parts.flatMap((q) => q.points.map((pt) => m.norm(sub(pt.p, at))))) * life.scale(s);
  const cactus = or(p.cactus, p.m.form === 'baccifera');
  const pod = p.m.form === 'wisteria';
  const hip = p.m.form === 'climbingRose';
  const w = size * (pod ? 0.23 : cactus || hip ? 0.34 : 0.17);
  const h = size * (pod ? 1.47 : hip ? 0.42 : 0.54);
  const c = life.color(s, [0.12, 0.34, 0.025], hip || cactus ? [0.71, 0.055, 0.025] : [0.35, 0.205, 0.061], [0.156, 0.068, 0.021]);
  const skin = b.bead(p, add(at, mul(axis, h)), w, h, c, {
    axis, rows: 12, cols: 12, depth: pod ? 0.43 : 1.0,
    shape: (z, a) => (pod ? 1 + 0.16 * Math.cos(z * 15) : hip || cactus ? 1 + 0.1 * z : 1 + 0.15 * Math.cos(3 * a)),
  });
  const scar = b.bead(p, add(at, mul(axis, 1.94 * h)), w * 0.33, w * 0.16, [0.14, 0.068, 0.023], { axis, rows: 4, cols: 7 });
  return [{ ...skin, face: axis }, scar];
}
function grow(p, parts, stem, s, i, phase) {
  const first = parts[0], a = first.organ;
  const sex = s.sex || 'bisexual';
  const at = pivot(first, stem);
  const traits = { sex, maturity: life.progress(s), site: i };
  const native = a.role === 'fruit';
  if (life.progress(s) > 0) {
    if (!life.fertile(sex)) return [];
    const body = native ? ripen(parts, at, s) : set_fruit(p, parts, stem, at, s, i);
    return b.tagged(body, 'fruit', 'flower', a.style, traits);
  }
  let petals = parts;
  if (native) {
    const radius = or(a.r, m.norm(sub(first.points[first.points.length - 1].p, at)));
    const heart = sex === 'female' ? [0.26, 0.46, 0.051] : [0.98, 0.57, 0.035];
    const color = ['grape', 'ivy'].includes(p.m.form) ? [0.51, 0.65, 0.21] : [0.98, 0.92, 0.74];
    petals = flowers.bloom(p, i, at, radius, color, 5, 1, 0.22, { small: true, heart }).parts;
  }
  const body = phase === 'open' ? petals : shape(p, petals, stem, phase, 0.0);
  return b.tagged(body, 'flower', null, phase === 'bud' ? 'bud' : a.style, traits);
}
export function apply_stage(p, grids, s) {
  if (s.bloomStage == null || s.opening === 0) return grids;
  const ids = grids.flatMap((q, i) => (q.organ?.part === 0 ? [i] : []));
  const phases = s.bloomStage >= 100 ? fill(ids.length, 'open') : bloom.sequence(s, ids.map(() => 'open'));
  const sites = new Map(ids.map((i, j) => [i, j]));
  return grids.flatMap((q, i) => {
    const j = sites.get(i);
    if (q.organ == null) return [q];
    if (q.organ.part !== 0) return [];
    return grow(p, grids.slice(i, i + q.organ.grids), i === 0 ? null : grids[i - 1], s, j, phases[j]);
  });
}
