// Run with node tests/levels.mjs [--all]. Exercise the same worker buffers
// used for the preview and GLB, including a bare tree and an empty patch.
import assert from 'node:assert/strict';
import * as plant from '../src/plant.js';
import { meshLevel } from '../src/viewer/levels.js';

const cases = process.argv.includes('--all') ? plant.SPECIES.map(sp => [sp.id]) :
  [...plant.SPECIES.filter(sp => sp.generator === 'seedthree').map(sp => [sp.id]), [5117], [0], [3], [12], [12, { bloomStage: 160 }], [28], [402], [498], [1403], [1504, { seed: 347, bloomStage: 180 }], [1700], [1900, { bloomStage: 160 }],
    [1010], [113], [388], [1800], [559], [0, { habit: 'winter' }], [5117, { density: 0 }]];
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
      counts.push(groups.reduce((n, g, i) => n + g.indices.length / 3 * (g.matrices ? g.matrices.length / 16 : model.groups[i].matrices.length), 0));
    }
    assert.ok(counts[0] > counts[1] && counts[1] > counts[2], counts.join('/'));
    if (id === 5117) assert.deepEqual(counts, [121932, 58326, 40788]);
    // Retain the palm's fruit clusters through both reductions. The native
    // fronds alone are substantially smaller at each level.
    if (id === 12) assert.deepEqual(counts, settings?.bloomStage === 160 ? [64986, 20892, 13654] : [31316, 9582, 5204]);
    if (id === 3) assert.equal(counts[0], 182888); // Blue Spruce shoots
    if (id === 402) assert.equal(counts[0], 80274); // Watermelon vines
    if (id === 1403) assert.equal(counts[0], 7588); // Andean orchid
    console.log(id, model.method, counts.join('/'));
  } catch (error) {
    failures++;
    console.error('FAIL', id, error);
  }
}
console.log(cases.length - failures, 'of', cases.length, 'passed');
if (failures) process.exitCode = 1;
