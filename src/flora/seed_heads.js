// Port of home_flora/seed_heads.ls. The same mesh feeds the standalone
// Flora specimen and each attached Plant shoot. Only the host converts
// millimetres to world metres.
import * as profiles from '../botany/seed_profiles.js';
import * as cone from './seed_cone.js';
import * as nut from './seed_nut.js';
import * as g from './geometry.js';
import * as b from './seed_surface.js';
import { raise, error, mul, add } from '../lambda/core.js';

export function build(q, s, l) {
  if (![0, 1, 2].includes(l)) return raise(error('Seed organ level must be 0, 1 or 2'));
  return q.scales != null ? cone.build(q, s, l) : nut.build(q, s, l);
}
export function specimen(q, req, l) {
  const stage = req.plant.bloomStage;
  const tick = stage == null ? 200 : typeof stage === 'number' && stage >= 0 && stage <= 300 ? Math.trunc(stage) : raise(error('Invalid organ stage'));
  const s = { id: profiles.key(q), seed: q.id, bloomStage: tick, section: req.plant.section === true };
  const mesh = build(q, { ...s, fixed: req.version === 3 }, l);
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < mesh.positions.length; i += 3)
    for (let c = 0; c < 3; c++) { const x = mesh.positions[i + c]; if (x < lo[c]) lo[c] = x; if (x > hi[c]) hi[c] = x; }
  const span = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]);
  const role = q.scales != null ? 'cone' : 'fruit';
  const part = {
    kind: role, role, origin: role === 'fruit' ? 'flower' : null,
    mesh, matrices: [g.pose(b.ZERO, 0.0)], material: { encoding: 'linear', roughness: q.kind === 'buckeye' ? 0.43 : 0.72 },
  };
  return {
    id: s.id, settings: s, species: q.name, latin: q.latin, version: 2, generator: 'flora', request: req, seedOrgan: q.id,
    metres_per_unit: 0.001, level: l, triangles: Math.floor(mesh.indices.length / 3), bounds: { min: lo, max: hi }, groups: [part],
    heads: [{ pos: mul(add(hi, lo), 0.5), diameter: span, stage: tick < 160 ? 'young' : 'mature', axis: [0.0, 0.0, 1.0] }],
    diameter: span, blocked: 0,
  };
}
