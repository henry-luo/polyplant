#!/usr/bin/env node
// Keep PolyPlant in step with PolyWorld, where Plant is developed in
// Lambda Script.
//
// Every JavaScript module names its source in its first comment ("Port of
// plant/wood.ls"). sync.json records a SHA-256 of each source and data
// file as it was when last ported, so a release can see exactly which
// modules need their upstream diffs carried over.
//
//   node tools/sync.mjs status --source <dir>   list changed sources
//   node tools/sync.mjs data   --source <dir>   copy and derive the JSON data
//   node tools/sync.mjs mark   --source <dir>   record the current state
//   node tools/sync.mjs mark src/plant/wood.js  record one ported module
//   ... mark <modules> --note "text"             also log the source state
// <dir> is a PolyWorld source checkout; POLYWORLD_ROOT can name it instead.
// To port from one commit while the checkout has other edits, export it
// (git archive <commit> | tar -x -C <dir>) and pass --commit <sha>.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { catalogue, publish, upstream } from './catalogue.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const option = (name, fallback) => { const i = args.indexOf(name); return i < 0 ? fallback : args.splice(i, 2)[1]; };
const given = option('--source', process.env.POLYWORLD_ROOT);
const NOTE = option('--note', null);
const COMMIT = option('--commit', null);
const [command = 'status', ...only] = args;
const STATE = join(ROOT, 'sync.json');
// JSON data copied from PolyWorld, with plain owner tags (catalogue.mjs).
const DATA = {
  'data/botany/shared.json': 'botany/shared.json',
  'data/flora/cultivars.json': 'flora/cultivars.json',
  'data/flora/exotics.json': 'flora/exotics.json',
  'data/flora/seed_profiles.json': 'flora/seed_profiles.json',
  'data/plant/rules.json': 'plant/rules.json',
  'data/plant/woody.json': 'plant/woody.json',
};

const hash = (text) => createHash('sha256').update(text).digest('hex');
const digest = (path) => (existsSync(path) ? createHash('sha256').update(readFileSync(path)).digest('hex') : null);
const load = () => (existsSync(STATE) ? JSON.parse(readFileSync(STATE, 'utf8')) : { source: {}, sources: {}, data: {} });

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : path.endsWith('.js') ? [path] : [];
  });
}
// Map each ported module to its source from its header comment.
function modules() {
  const map = {};
  for (const path of walk(join(ROOT, 'src'))) {
    const head = readFileSync(path, 'utf8').split('\n').slice(0, 3).join(' ');
    const m = /port of (?:the [^.]*?)?((?:flora|botany|plant)\/[\w/]+\.(?:ls|cpp|hpp))/i.exec(head);
    if (m) map[relative(ROOT, path)] = m[1];
  }
  return map;
}
const usage = () => {
  console.error('Usage: node tools/sync.mjs status|data|mark [module...] --source <PolyWorld checkout> [--commit <sha>] [--note <text>]');
  process.exit(1);
};
if (!['status', 'data', 'mark'].includes(command)) usage();
if (given == null) usage();
const SOURCE = resolve(given);
if (upstream(SOURCE, 'plant/') == null) {
  console.error(`No Plant sources at ${SOURCE}. Pass --source <PolyWorld checkout> or set POLYWORLD_ROOT.`);
  process.exit(1);
}

// Derived data: the merged catalogue rows (tools/catalogue.mjs) of the
// Plant presets that the port grows (data/plant/presets.json, written by
// tools/presets.mjs).
function derived() {
  const presets = JSON.parse(readFileSync(join(ROOT, 'data/plant/presets.json'), 'utf8'));
  const grown = new Set(presets.grown);
  return { 'data/plant/species.json': JSON.stringify(catalogue(SOURCE).filter((sp) => grown.has(sp.id))) + '\n' };
}
const AREAS = () => [upstream(SOURCE, 'plant/').slice(0, -1), 'botany', 'flora'];
function sourceCommit() {
  // A clean export of one commit has no git metadata of its own.
  if (COMMIT != null) return { commit: COMMIT, dirty: false };
  try {
    const head = execFileSync('git', ['-C', SOURCE, 'rev-parse', 'HEAD']).toString().trim();
    const dirty = execFileSync('git', ['-C', SOURCE, 'status', '--porcelain', '--', ...AREAS()]).toString().trim() !== '';
    return { commit: head, dirty };
  } catch { return { commit: null, dirty: null }; }
}

const state = load();
const map = modules();
if (command === 'status') {
  const bySource = {};
  for (const [js, src] of Object.entries(map)) (bySource[src] ??= []).push(js);
  let changed = 0;
  for (const [src, js] of Object.entries(bySource).sort()) {
    const now = digest(join(SOURCE, upstream(SOURCE, src))), then = state.sources[src];
    if (now === then) continue;
    changed++;
    console.log(`${then == null ? 'new    ' : now == null ? 'removed' : 'changed'} ${src} -> ${js.join(', ')}`);
  }
  for (const [dst, src] of Object.entries(DATA)) {
    if (hash(publish(readFileSync(join(SOURCE, upstream(SOURCE, src)), 'utf8'))) !== digest(join(ROOT, dst))) { changed++; console.log(`data    ${src} -> ${dst} (run: node tools/sync.mjs data)`); }
  }
  for (const [dst, text] of Object.entries(derived())) {
    if (hash(text) !== digest(join(ROOT, dst))) { changed++; console.log(`data    plant/catalog.json + profiles.json -> ${dst} (run: node tools/sync.mjs data)`); }
  }
  const { commit, dirty } = sourceCommit();
  console.log(`${changed} to sync. Last synced ${state.source.commit?.slice(0, 8) ?? '-'}${state.source.dirty ? ' (with local changes)' : ''}` +
    ` on ${state.source.date ?? '-'}; the source is now at ${commit?.slice(0, 8) ?? '-'}${dirty ? ' (with local changes)' : ''}.`);
} else if (command === 'data') {
  for (const [dst, src] of Object.entries(DATA)) {
    mkdirSync(dirname(join(ROOT, dst)), { recursive: true });
    writeFileSync(join(ROOT, dst), publish(readFileSync(join(SOURCE, upstream(SOURCE, src)), 'utf8')));
    state.data[dst] = digest(join(ROOT, dst));
  }
  const made = derived();
  for (const [dst, text] of Object.entries(made)) {
    writeFileSync(join(ROOT, dst), text);
    state.data[dst] = hash(text);
  }
  writeFileSync(STATE, JSON.stringify(state, null, 1) + '\n');
  console.log(`Copied ${Object.keys(DATA).length} data files and derived ${Object.keys(made).length}.`);
} else if (command === 'mark') {
  const targets = only.length ? only.map((p) => relative(ROOT, resolve(p))) : Object.keys(map);
  for (const js of targets) {
    if (!map[js]) { console.error(`${js} has no "Port of" header`); process.exit(1); }
    state.sources[map[js]] = digest(join(SOURCE, upstream(SOURCE, map[js])));
  }
  if (!only.length) {
    for (const dst of [...Object.keys(DATA), ...Object.keys(derived())]) state.data[dst] = digest(join(ROOT, dst));
    state.source = { ...sourceCommit(), date: new Date().toISOString().slice(0, 10) };
  }
  if (NOTE != null) {
    // A partial sync can port from a tree with uncommitted changes. Log
    // which files were dirty, so a later sync can tell what it saw.
    const { commit, dirty } = sourceCommit();
    let changed = [];
    if (COMMIT == null) try {
      changed = execFileSync('git', ['-C', SOURCE, 'status', '--porcelain', '--', ...AREAS()]).toString()
        .split('\n').filter((line) => /\.(ls|json)$/.test(line)).map((line) => line.slice(3).replace(/^plant\d*\//, 'plant/'));
    } catch { /* no git */ }
    const ported = targets.map((js) => map[js]);
    (state.notes ??= []).push({ date: new Date().toISOString().slice(0, 10), commit, dirty, note: NOTE,
      modules: ported, uncommitted: ported.filter((src) => changed.includes(src)) });
  }
  state.sources = Object.fromEntries(Object.entries(state.sources).sort());
  writeFileSync(STATE, JSON.stringify(state, null, 1) + '\n');
  console.log(`Recorded ${targets.length} module(s).`);
}
