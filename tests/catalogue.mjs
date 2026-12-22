// Keep catalogue coverage, the editor and the generated library in step.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { SPECIES, controls, recipes, slug } from '../src/plant.js';
import { supported } from '../src/plant/catalog.js';
import presets from '../data/plant/presets.json' with { type: 'json' };

assert.deepEqual(presets.pending, {});
const treegen = SPECIES.filter(sp => sp.generator !== 'seedthree');
assert.equal(treegen.length, 1544);
assert.equal(SPECIES.length, 1549);
assert.deepEqual(treegen.map(sp => sp.id).sort((a, b) => a - b), presets.grown);
assert.equal(new Set(presets.grown).size, treegen.length);
assert.equal(new Set(SPECIES.map(sp => slug(sp.name))).size, SPECIES.length);
for (const sp of SPECIES) {
  assert.equal(recipes.entry(sp.id), sp);
  assert.ok(sp.name && sp.latin && supported(sp), String(sp.id));
  assert.ok(controls.describe(sp.id).fields.seed, sp.name);
  assert.ok(existsSync(new URL(`../docs/cards/${sp.id}.webp`, import.meta.url)), sp.name);
  const key = slug(sp.name);
  const page = readFileSync(new URL(`../docs/wiki/${key}.html`, import.meta.url), 'utf8');
  assert.ok(page.includes(`href="../../#${key}"`) && page.includes(`src="../../?embed#${key}"`), sp.name);
}
console.log(SPECIES.length, 'presets with controls, previews and linked wiki pages');
