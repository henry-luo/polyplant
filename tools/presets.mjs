#!/usr/bin/env node
// List the Plant2 presets that the port grows. Each preset in the PolyWorld
// catalogue is generated at its default settings in a scratch copy of src/
// and data/ that holds the full catalogue. Presets that reach a route not
// yet ported are recorded with the reason. Writes data/plant2/presets.json;
// run `node tools/sync.mjs data` afterwards to refresh species.json.
//
//   node tools/presets.mjs --source <PolyWorld checkout> [--jobs 4]
import { spawn } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir, availableParallelism } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { catalogue } from './catalogue.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const option = (name, fallback) => { const i = args.indexOf(name); return i < 0 ? fallback : args.splice(i, 2)[1]; };
const given = option('--source', process.env.POLYWORLD_ROOT);
const JOBS = Math.max(1, Math.min(4, +option('--jobs', Math.min(4, availableParallelism()))));
if (given == null || !existsSync(join(resolve(given), 'plant2', 'catalog.ls'))) {
  console.error('Usage: node tools/presets.mjs --source <PolyWorld checkout> [--jobs n]');
  process.exit(1);
}
const rows = catalogue(resolve(given));
const scratch = mkdtempSync(join(tmpdir(), 'polyplant-presets-'));
cpSync(join(ROOT, 'src'), join(scratch, 'src'), { recursive: true });
cpSync(join(ROOT, 'data'), join(scratch, 'data'), { recursive: true });
writeFileSync(join(scratch, 'data/plant2/species.json'), JSON.stringify(rows));
writeFileSync(join(scratch, 'run.mjs'), `
import * as plant from './src/plant.js';
const ids = process.argv.slice(2).map(Number);
for (const id of ids) {
  try { plant.generate(plant.recipe(id)); console.log(JSON.stringify({ id, ok: true })); }
  catch (e) { console.log(JSON.stringify({ id, ok: false, error: String(e?.message ?? e).replace(/^Error: /, '') })); }
}
`);
const run = (ids) => new Promise((done, fail) => {
  const child = spawn(process.execPath, ['--stack-size=8000', join(scratch, 'run.mjs'), ...ids.map(String)], { stdio: ['ignore', 'pipe', 'inherit'] });
  let out = '';
  child.stdout.on('data', (chunk) => { out += chunk; });
  child.on('close', (code) => (code === 0 ? done(out.trim().split('\n').filter(Boolean).map((line) => JSON.parse(line))) : fail(new Error(`job exited with ${code}`))));
});
const t0 = performance.now();
const results = (await Promise.all([...Array(JOBS).keys()].map((k) => run(rows.filter((_, i) => i % JOBS === k).map((sp) => sp.id))))).flat();
rmSync(scratch, { recursive: true, force: true });
const grown = results.filter((r) => r.ok).map((r) => r.id).sort((a, b) => a - b);
const pending = Object.fromEntries(results.filter((r) => !r.ok).sort((a, b) => a.id - b.id).map((r) => [r.id, r.error]));
writeFileSync(join(ROOT, 'data/plant2/presets.json'), JSON.stringify({ grown, pending }, null, 0).replace(/,"pending"/, ',\n"pending"') + '\n');
console.log(`${grown.length} of ${rows.length} presets grow; ${Object.keys(pending).length} need routes not yet ported (${((performance.now() - t0) / 1000).toFixed(0)} s).`);
