// Run with node tests/levels.mjs [--all]. Exercise the same worker buffers
// used for the preview and GLB, including a bare tree and an empty patch.
import assert from 'node:assert/strict';
import * as plant from '../src/plant.js';
import { meshLevel } from '../src/viewer/levels.js';

const cases = process.argv.includes('--all') ? plant.SPECIES.map(sp => [sp.id]) :
  [[5117], [0], [1010], [113], [388], [1800], [559], [0, { habit: 'winter' }], [5117, { density: 0 }]];
let failures = 0;
for (const [id, settings] of cases) {
  try {
    const model = plant.generate(plant.recipe(id, settings));
    const packed = model.groups.map(({ kind, mesh }) => ({ kind, ...mesh }));
    assert.notEqual(model.method, 'cards');
    assert.equal(meshLevel(model, packed, 0), packed);
    if (!packed.length) {
      assert.equal(settings?.density, 0);
      continue;
    }
    const counts = [model.triangles];
    for (const level of [1, 2]) {
      const groups = meshLevel(model, packed, level);
      assert.equal(groups.length, packed.length);
      for (const g of groups) {
        for (const buf of [g.positions, g.normals, g.colors, g.uvs]) assert.ok(buf.every(Number.isFinite));
        const n = g.positions.length / 3;
        assert.equal(g.normals.length, n * 3);
        assert.equal(g.colors.length, n * 3);
        assert.equal(g.uvs.length, n * 2);
        assert.ok(g.indices.length && g.indices.length % 3 === 0 && g.indices.every(i => i < n));
      }
      counts.push(groups.reduce((n, g, i) => n + g.indices.length / 3 * model.groups[i].matrices.length, 0));
    }
    assert.ok(counts[0] > counts[1] && counts[1] > counts[2], counts.join('/'));
    if (id === 5117) assert.deepEqual(counts, [121932, 58326, 40788]);
    console.log(id, model.method, counts.join('/'));
  } catch (error) {
    failures++;
    console.error('FAIL', id, error);
  }
}
console.log(cases.length - failures, 'of', cases.length, 'passed');
if (failures) process.exitCode = 1;
