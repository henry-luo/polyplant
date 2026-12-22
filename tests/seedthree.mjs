// PolyWorld's Plant output for seed 27: L0/L1/L2 placed triangle counts (including fruit).
import assert from 'node:assert/strict';
import { generate, recipe, SPECIES } from '../src/plant.js';
const expected = {
  tamarisk: [107632, 64982, 24342], blackbrush: [10028, 7304, 5730],
  commonLime: [93924, 46124, 24344], londonPlane: [97437, 48929, 26933], walnut: [103978, 54504, 23986],
};
assert.deepEqual(SPECIES.filter(s => s.generator === 'seedthree').map(s => s.id), Object.keys(expected));
for (const [id, counts] of Object.entries(expected)) {
  const req = recipe(id), m = generate(req);
  assert.equal(req.generator, 'seedthree');
  assert.deepEqual([m.triangles, ...[1, 2].map(level => generate(recipe(id, { level })).triangles)], counts);
  const tip = model => model.groups[1].matrices.at(-1);
  assert.deepEqual(tip(m), tip(generate(recipe(id, { seed: 27 }))));
  assert.notDeepEqual(tip(m), tip(generate(recipe(id, { seed: 28 }))));
  assert.equal(m.method, id === 'blackbrush' ? 'dichotomous' : 'weber-penn');
  assert.equal(m.groups.some(g => g.kind === 'fruit'), ['walnut', 'londonPlane', 'commonLime'].includes(id));
}
assert.ok(generate(recipe('tamarisk', { flowers: 1 })).triangles > expected.tamarisk[0]);
assert.throws(() => generate(recipe('blackbrush', { stems: 9999 })));
console.log('SeedThree levels, seeds, fruit and flower edits passed');
