// Standalone check: build presets end to end and verify the meshes,
// instance matrices and painted maps. Default is one preset of each kind;
// pass ids, or --all for every preset in this release (a few minutes).
//   node tests/smoke.mjs [--all | id1,id2,...]
import * as plant from '../src/plant.js';

const arg = process.argv[2];
const firstOfKind = plant.SPECIES.filter((sp, i, all) => all.findIndex((x) => x.kind === sp.kind) === i).map((sp) => sp.id);
const ids = arg === '--all' ? plant.SPECIES.map((sp) => sp.id) : arg ? arg.split(',').map(k => Number.isFinite(+k) ? +k : k) : [...new Set([0, ...firstOfKind])];
const finite = (a) => a.every(Number.isFinite);
let failures = 0;
for (const id of ids) {
  const t0 = performance.now();
  const name = plant.recipes.entry(id).name;
  try {
    const m = plant.generate(plant.recipe(id));
    const problems = [];
    if (!m.groups.length) problems.push('no groups');
    if (!Number.isInteger(m.triangles) || m.triangles <= 0) problems.push('empty or incomplete geometry');
    for (const g of m.groups) {
      const n = g.mesh.positions.length / 3;
      if (!Number.isInteger(n) || g.mesh.normals.length !== 3 * n || !finite(g.mesh.positions) || !finite(g.mesh.normals)) problems.push(`${g.kind}: bad positions/normals`);
      if (g.mesh.colors.length !== 3 * n || !finite(g.mesh.colors)) problems.push(`${g.kind}: bad colours`);
      if (!g.mesh.uvs || g.mesh.uvs.length !== 2 * n || !finite(g.mesh.uvs)) problems.push(`${g.kind}: bad UVs`);
      if (g.mesh.indices.some((i) => !Number.isInteger(i) || i < 0 || i >= n)) problems.push(`${g.kind}: index out of range`);
      if (g.matrices.some((mat) => mat.length !== 16 || !finite(mat))) problems.push(`${g.kind}: bad matrix`);
      const maps = g.material?.maps;
      if (maps != null && ['albedo', 'normal', 'orm'].some((k) => maps[k] != null && maps[k].length !== 4 * maps.size * maps.size)) problems.push(`${g.kind}: map size`);
    }
    if (!finite([...m.bounds.min, ...m.bounds.max])) problems.push('bad bounds');
    const ms = (performance.now() - t0).toFixed(0);
    if (problems.length) { failures++; console.log(`FAIL ${id} ${name}: ${problems.slice(0, 3).join('; ')}`); }
    else console.log(`ok   ${id} ${name} (${m.kind}): ${m.triangles.toLocaleString('en')} triangles, ${m.groups.length} groups, ${ms} ms`);
  } catch (e) {
    failures++;
    console.log(`FAIL ${id} ${name}: ${e.message}`);
  }
}
console.log(failures ? `${failures} of ${ids.length} failed` : `all ${ids.length} passed`);
process.exit(failures ? 1 : 0);
