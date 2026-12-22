// PolyPlant page: pick a Plant preset, edit its recipe, view and export it.
import { Stage } from './scene.js';
import * as plant from '../plant.js';

const { recipes, controls, groups } = plant;
const $ = (sel) => document.querySelector(sel);
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  for (const c of children) node.append(c);
  return node;
};
const stage = new Stage($('#view'));
const presets = plant.SPECIES.map((sp) => ({
  id: sp.id, name: sp.name, latin: sp.latin ?? '', kind: sp.kind, slug: plant.slug(sp.name), groups: groups.tags(sp),
  search: [sp.id, `#${sp.id}`, sp.name, sp.latin, sp.kind, ...(sp.commonNames ?? []), ...(sp.localNames ?? []), ...(sp.tags ?? []), ...(sp.regions ?? []), ...(sp.habitats ?? []),
    ...Object.entries(recipes.RULES.aliases).filter(([, name]) => name === sp.name).map(([alias]) => alias)].join(' ').toLowerCase(),
})).sort((a, b) => a.name.localeCompare(b.name));
const byId = new Map(presets.map((p) => [p.id, p]));
const bySlug = new Map(presets.map((p) => [p.slug, p]));
const find = (key) => byId.get(key) ?? byId.get(Number(key)) ?? bySlug.get(String(key).toLowerCase()) ??
  presets.find((p) => p.name.toLowerCase() === String(key).toLowerCase());
const state = { id: byId.has(0) ? 0 : presets[0].id, overrides: {}, fields: null, settings: null, model: null };
if (matchMedia('(max-width: 900px)').matches) $('#search').placeholder = 'Search name or ID…';
$('#tagline').textContent = `${presets.length} procedural plants`;

// ---- Recipe fields (plant/controls.js), grouped for the panel ----
// Options that need routes this release does not port.
const HIDDEN = ['planes', 'barkSource', 'leafSource', 'branchSketch', 'shader', 'growth', 'deadStubs', 'epiphytes', 'rootSite'];
// These overrides still require the scaffold simulation, close-up crowns
// or a larger bark painter. Gridded trees and shrubs use their own controls.
const WOODY_UNPORTED = {
  habit: ['dead', 'charred', 'lightning', 'storm', 'snow', 'moss', 'pollarded', 'uprooted'],
  detail: ['closeup'], resolution: [2048, 4096], barkResolution: [2048, 4096],
};
// The preset's recipe fields as this release can grow them.
function describe(id) {
  const fields = controls.describe(id).fields;
  // A whole-plant card is now a preview of the solid recipe. Never send
  // the generator's legacy untextured "cards" path as an L0 specimen.
  if (fields.detail) fields.detail.choices = fields.detail.choices.filter(c => c !== 'cards');
  const sp = recipes.entry(id);
  if (recipes.gridded(sp) || !['tree', 'shrub'].includes(sp.kind)) return fields;
  return Object.fromEntries(Object.entries(fields).map(([key, field]) =>
    [key, WOODY_UNPORTED[key] && field.choices ? { ...field, choices: field.choices.filter((c) => c === field.default || !WOODY_UNPORTED[key].includes(c)) } : field]));
}
const FORM = ['seed', 'levels', 'crownShape', 'branchDensity', 'branchAngle', 'gnarliness', 'trunks', 'trunkThickness', 'stems', 'stemSplay', 'armLength', 'forkGenerations', 'branchiness', 'armFalloff', 'forkSpread', 'forkRadiusKeep', 'branchRepel', 'habit', 'variant', 'heightMode', 'height', 'radius', 'lean', 'bend', 'irregularity', 'branches', 'forks', 'start',
  'spread', 'lift', 'twist', 'droop', 'tipRadius', 'flare', 'surfaceRoots', 'trunkNoise', 'trunkNoiseScale', 'trunkSmooth', 'windAngle', 'coastalExposure'];
const FLOWERS = ['flowers', 'bloomStage', 'sex', 'organ', 'organColour', 'organDensity', 'organSize'];
const DETAIL = ['detail', 'curveRes', 'ringRes', 'resolution', 'barkResolution'];
const BARK = ['bark', 'barkType', 'barkScale', 'barkTransition', 'youngBark', 'ridges', 'roughness', 'scars', 'lichen', 'weathering', 'spots',
  'grooveScale', 'grooveDepth', 'grainLean', 'peelAmount', 'peelLift', 'twigSmooth'];
const SECTIONS = ['Form', 'Leaves', 'Flowers and fruit', 'Bark', 'Detail'];
const section = (key) => (FORM.includes(key) ? 'Form' : FLOWERS.includes(key) ? 'Flowers and fruit' : DETAIL.includes(key) ? 'Detail'
  : BARK.includes(key) ? 'Bark' : 'Leaves');
const LABELS = { curveRes: 'Curve resolution', ringRes: 'Ring resolution', barkResolution: 'Bark resolution', autumnColour: 'Autumn colour',
  organColour: 'Organ colour', leaf: 'Leaf colour', tips: 'Tip colour', underside: 'Underside colour', bark: 'Bark colour', youngBark: 'Young bark colour' };
const label = (key) => LABELS[key] ?? (key[0].toUpperCase() + key.slice(1).replace(/([A-Z])/g, ' $1').toLowerCase());
function step(field) {
  if (field.step != null) return field.step;
  if (field.type === 'integer') return 1;
  const raw = (field.max - field.min) / 200, p = 10 ** Math.floor(Math.log10(raw)), m = raw / p;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
}
const decimals = (s) => Math.max(0, -Math.floor(Math.log10(s) + 1e-9));
function shown(key, field, value) {
  if (value == null) return key === 'bloomStage' ? 'native' : 'auto';
  const text = field.type === 'integer' ? String(value) : Number(value).toFixed(decimals(step(field)));
  return field.unit ? `${text} ${field.unit}` : text;
}
const current = (key, field) => (key in state.overrides ? state.overrides[key]
  : key === 'bloomStage' ? state.settings?.bloomStage ?? null : state.settings?.[key] ?? field.default);
const HEX = /^#[0-9a-fA-F]{6}$/;
const editable = (key, field) => !HIDDEN.includes(key) &&
  (field.type !== 'colour' || HEX.test(String(field.default ?? ''))) && (field.type !== 'choice' || field.choices?.length > 1);
// Read a value from a permalink or a recipe into the field's own type.
function parse(field, raw) {
  if (field == null) return null;
  if (field.type === 'integer' || field.type === 'number') return Number.isFinite(+raw) ? +raw : null;
  if (field.type === 'choice') return field.choices.find((c) => String(c) === String(raw)) ?? null;
  return HEX.test(String(raw)) ? String(raw) : null;
}

// ---- Recipe and permalink ----
const recipe = () => plant.recipe(state.id, state.overrides);
function writeHash() {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(state.overrides)) q.set(k, v);
  const rest = q.toString();
  history.replaceState(null, '', `#${byId.get(state.id).slug}${rest ? '&' + rest : ''}`);
  // In a frame (?embed), the link opens this plant in the full viewer.
  $('#open-full').href = `./${location.hash}`;
  $('#wiki-link').href = `docs/wiki/${byId.get(state.id).slug}.html`;
}
function readHash() {
  const raw = location.hash.slice(1);
  if (!raw) return;
  const [key, ...pairs] = raw.split('&');
  const entry = find(decodeURIComponent(key));
  if (!entry) {
    status(`No preset “${decodeURIComponent(key)}” in this release.`, true);
    writeHash();
    return;
  }
  state.id = entry.id;
  state.fields = describe(entry.id);
  state.overrides = {};
  for (const [k, v] of new URLSearchParams(pairs.join('&'))) {
    const value = parse(state.fields[k], v);
    if (value != null && editable(k, state.fields[k])) state.overrides[k] = value;
  }
}

// ---- Preset picker ----
const groupSelect = $('#group');
groupSelect.append(el('option', { value: '', textContent: `All presets (${presets.length})` }));
for (const g of groups.GROUPS) {
  const n = presets.filter((p) => p.groups.includes(g)).length;
  if (n > 0) groupSelect.append(el('option', { value: g, textContent: `${g[0].toUpperCase() + g.slice(1)} (${n})` }));
}
// Keep thumbnail nodes alive while filtering or switching models. In wiki
// embeds the picker stays hidden and needs no images at all.
const rows = new Map();
if (!document.documentElement.classList.contains('embed')) {
  for (const p of presets) {
    const item = el('li', { tabIndex: 0, role: 'button', title: [p.name, p.latin, ...p.groups].filter(Boolean).join(' · ') },
      el('img', { alt: '', loading: 'lazy', decoding: 'async', width: 54, height: 54, src: `docs/cards/${p.id}.webp` }),
      el('span', { className: 'title', textContent: p.name }),
      el('span', { className: 'latin', textContent: p.latin }));
    item.dataset.id = p.id;
    rows.set(p.id, item);
  }
  $('#presets').append(...rows.values());
}
function highlight() {
  const previous = $('#presets li.active');
  previous?.classList.remove('active');
  previous?.removeAttribute('aria-current');
  const selected = rows.get(state.id);
  selected?.classList.add('active');
  selected?.setAttribute('aria-current', 'true');
}
function renderList() {
  if (!rows.size) return;
  const words = $('#search').value.trim().toLowerCase().split(/\s+/), group = groupSelect.value;
  let count = 0;
  for (const p of presets) {
    const show = (!group || p.groups.includes(group)) && words.every(word => p.search.includes(word));
    rows.get(p.id).hidden = !show;
    if (show) count++;
  }
  $('#count').textContent = `${count} shown`;
  highlight();
}
$('#presets').addEventListener('click', (e) => {
  const li = e.target.closest('li');
  if (li) select(find(li.dataset.id).id);
});
$('#presets').addEventListener('keydown', (e) => {
  const li = e.target.closest('li');
  if (li && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); select(find(li.dataset.id).id); }
});
$('#search').addEventListener('input', renderList);
groupSelect.addEventListener('change', renderList);
function select(id) {
  if (id === state.id) return;
  state.id = id;
  state.overrides = {};
  state.settings = null;
  state.fields = describe(id);
  highlight();
  generate({ frame: true });
}

// ---- Recipe controls ----
const open = new Set(['Form']);
function input(key, field) {
  const value = current(key, field), id = `c-${key}`;
  const changed = key in state.overrides;
  const commit = (v) => { state.overrides[key] = v; generate(); };
  if (field.type === 'colour') {
    const picker = el('input', { id, type: 'color', value: HEX.test(String(value)) ? value : field.default });
    picker.addEventListener('change', () => commit(picker.value));
    return [el('label', { className: `colour${changed ? ' changed' : ''}`, htmlFor: id }, el('span', { textContent: label(key) }), picker)];
  }
  if (field.type === 'choice') {
    const box = el('select', { id });
    field.choices.forEach((c, i) => box.append(el('option', { value: i, textContent: field.labels?.[i] ?? String(c), selected: String(c) === String(value) })));
    box.addEventListener('change', () => commit(field.choices[+box.value]));
    return [el('label', { className: changed ? 'changed' : '', htmlFor: id }, el('span', { textContent: label(key) })), box];
  }
  const s = key === 'bloomStage' ? 5 : step(field);
  const slider = el('input', { id, type: 'range', min: field.min, max: field.max, step: s,
    value: value ?? (typeof field.default === 'number' ? field.default : (field.min + field.max) / 2) });
  const out = el('output', { textContent: shown(key, field, value) });
  slider.addEventListener('input', () => { out.textContent = shown(key, field, +slider.value); });
  slider.addEventListener('change', () => commit(+slider.value));
  return [el('label', { className: changed ? 'changed' : '', htmlFor: id }, el('span', { textContent: label(key) }), out), slider];
}
function renderControls() {
  const p = byId.get(state.id);
  state.fields ??= describe(state.id);
  $('#preset-title').textContent = p.name;
  $('#preset-latin').textContent = p.latin;
  $('#preset-groups').textContent = [`#${p.id}`, ...p.groups].join(' · ');
  const parts = Object.fromEntries(SECTIONS.map((name) => [name, []]));
  // Each section lists its own keys first, in its order, then the rest.
  const ORDER = [...FORM, ...FLOWERS, ...BARK, ...DETAIL];
  const rank = (key) => (ORDER.includes(key) ? ORDER.indexOf(key) : ORDER.length);
  const keys = Object.keys(state.fields).filter((key) => editable(key, state.fields[key])).sort((a, b) => rank(a) - rank(b));
  for (const key of keys) parts[section(key)].push(...input(key, state.fields[key]));
  const box = $('#controls');
  box.replaceChildren();
  for (const name of SECTIONS) {
    if (!parts[name].length) continue;
    const changed = Object.keys(state.overrides).filter((k) => section(k) === name).length;
    const details = el('details', { className: 'section', open: open.has(name) },
      el('summary', { textContent: name }, el('span', { textContent: changed ? ` · ${changed} changed` : '' })), el('div', {}, ...parts[name]));
    details.addEventListener('toggle', () => (details.open ? open.add(name) : open.delete(name)));
    box.append(details);
  }
}
$('#reset').addEventListener('click', () => { state.overrides = {}; generate(); });
$('#randomise').addEventListener('click', () => {
  const [lo, hi] = [state.fields.seed?.min ?? 0, state.fields.seed?.max ?? 999999];
  state.overrides.seed = lo + Math.floor(Math.random() * (hi - lo + 1));
  generate();
});

// ---- Display ----
function displayLevel(level) {
  const available = state.model?.levels.length === 3;
  if (!available) level = 0;
  stage.setLevel(level);
  for (const button of document.querySelectorAll('#levels button')) {
    button.disabled = !available;
    button.setAttribute('aria-pressed', Number(button.dataset.level) === level);
  }
  $('#wireframe').disabled = level === 3;
  if (!state.model) return;
  const triangles = level === 3 ? 2 : stage.root.children.reduce((sum, mesh) => sum + mesh.geometry.index.count / 3 * mesh.count, 0);
  const groups = level === 3 ? 1 : state.model.groups.length;
  const instances = level === 3 ? 1 : stage.root.children.reduce((n, mesh) => n + mesh.count, 0);
  const count = (n, name) => `${n.toLocaleString()} ${name}${n === 1 ? '' : 's'}`;
  $('#stats').textContent = [`L${level}`, count(triangles, 'triangle'), count(groups, 'group'),
    count(instances, 'instance'), `${(state.model.ms / 1000).toFixed(1)} s`].join(' · ');
}
$('#levels').addEventListener('click', (e) => {
  const button = e.target.closest('button');
  if (button && !button.disabled) displayLevel(Number(button.dataset.level));
});
$('#lighting').addEventListener('change', (e) => stage.setLighting(e.target.value));
$('#backdrop').addEventListener('change', (e) => {
  stage.setBackdrop(e.target.value);
  $('#plain-color').hidden = e.target.value !== 'plain';
});
$('#wireframe').addEventListener('change', (e) => stage.setWireframe(e.target.checked));
$('#ground').addEventListener('change', (e) => stage.setGround(e.target.checked));
$('#rotate').addEventListener('change', (e) => { stage.autoRotate = e.target.checked; });
$('#background').addEventListener('input', (e) => stage.setBackground(e.target.value));
$('#frame').addEventListener('click', () => stage.frame());

// ---- Share and download ----
let noticeTimer;
function notify(message) {
  const notice = $('#notice');
  notice.textContent = message;
  notice.hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { notice.hidden = true; }, 2200);
}
$('#share').addEventListener('click', async () => {
  const link = location.href;
  try {
    await navigator.clipboard.writeText(link);
    notify('Plant link copied');
  } catch {
    window.prompt('Copy this plant link', link);
  }
});
const more = $('#more'), downloads = $('#downloads');
function menu(open) {
  downloads.hidden = !open;
  more.setAttribute('aria-expanded', open);
}
more.addEventListener('click', () => menu(downloads.hidden));
document.addEventListener('click', e => {
  if (!downloads.hidden && !more.contains(e.target)) menu(false);
});
document.addEventListener('focusin', e => {
  if (!downloads.hidden && !downloads.contains(e.target) && e.target !== more) menu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !downloads.hidden) { menu(false); more.focus(); }
});
function download(blob, name) {
  const a = el('a', { href: URL.createObjectURL(blob), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const baseName = () => `${byId.get(state.id).slug}-${state.settings?.seed ?? state.overrides.seed ?? 'plant'}`;
let exporting = false;
function enableDownloads(ready) {
  // During generation the canvas may still contain the previous specimen.
  $('#export-glb').disabled = $('#export-baked').disabled = exporting || !ready;
  $('#screenshot').disabled = !ready;
}
async function exportGLB(bake) {
  const name = `${baseName()}${stage.level ? '-L' + stage.level : ''}${bake ? '-baked' : ''}.glb`;
  exporting = true;
  enableDownloads(true);
  status('Exporting GLB…');
  try {
    download(await stage.exportGLB({ bake }), name);
    status('');
  } catch (e) {
    status(`Export failed: ${e.message}`, true);
  } finally {
    exporting = false;
    enableDownloads(!busy && state.shown === state.id && !!state.model?.groups.length);
  }
}
$('#export-glb').addEventListener('click', () => exportGLB(false));
$('#export-baked').addEventListener('click', () => exportGLB(true));
$('#export-recipe').addEventListener('click', () =>
  download(new Blob([JSON.stringify(recipe(), null, 1)], { type: 'application/json' }), `${baseName()}.json`));
$('#screenshot').addEventListener('click', async () => download(await stage.screenshot(), `${baseName()}.png`));
$('#load').addEventListener('click', () => $('#import-recipe').click());
$('#import-recipe').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const req = JSON.parse(await file.text());
    if (!['treegen', 'seedthree'].includes(req.generator ?? 'treegen') || (req.version ?? 1) !== 1) throw new Error('expected a Plant recipe (version 1, generator "treegen" or "seedthree")');
    const plantRecipe = req.plant ?? req;
    const entry = find(plantRecipe.id ?? plantRecipe.species ?? '');
    if (!entry) throw new Error('this release does not grow that preset');
    if (req.generator !== plant.recipe(entry.id).generator && req.generator != null) throw new Error('Preset and generator do not match');
    const fields = describe(entry.id);
    const overrides = {}, skipped = [];
    for (const [k, v] of Object.entries(plantRecipe)) {
      if (['id', 'species'].includes(k) || v == null) continue;
      const value = parse(fields[k], v);
      if (value != null && editable(k, fields[k])) overrides[k] = value; else skipped.push(k);
    }
    state.id = entry.id;
    state.fields = fields;
    state.overrides = overrides;
    state.settings = null;
    renderList();
    generate({ frame: true });
    if (skipped.length) status(`Ignored settings this release does not support: ${skipped.join(', ')}`, true);
  } catch (err) { status(`Could not load recipe: ${err.message}`, true); }
});

// ---- Generation in a worker; a newer request replaces a running one ----
let worker = null, busy = false, seq = 0, timer = null;
function spawn() {
  worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = (e) => receive(e.data);
  worker.onerror = (e) => receive({ id: seq, ok: false, error: e.message ?? 'Worker failed' });
}
function generate({ frame = false } = {}) {
  writeHash();
  renderControls();
  if (busy) { worker.terminate(); worker = null; }
  if (!worker) spawn();
  busy = true;
  enableDownloads(false);
  for (const button of document.querySelectorAll('#levels button')) button.disabled = true;
  const id = ++seq, started = performance.now(), title = byId.get(state.id).name;
  state.frameNext = state.frameNext || frame;
  state.pending = state.id;
  worker.postMessage({ id, recipe: recipe() });
  clearInterval(timer);
  const tick = () => overlay(`Growing ${title}… ${((performance.now() - started) / 1000).toFixed(1)} s`);
  tick();
  timer = setInterval(tick, 100);
}
function receive(data) {
  if (data.id !== seq) return;
  busy = false;
  clearInterval(timer);
  overlay(null);
  if (!data.ok) {
    // Keep the last model on screen only while it is still this preset.
    if (state.shown !== state.pending) { stage.clear(); state.model = null; state.shown = null; $('#stats').textContent = ''; }
    displayLevel(stage.level);
    status(`Generation failed: ${data.error}`, true);
    return;
  }
  status('');
  state.model = data;
  state.shown = state.pending;
  state.settings = data.settings;
  // Presets and imports start in full view. Keep an explicit level on
  // recipe edits so the user can compare the same mesh budget.
  const level = state.frameNext ? 0 : stage.level;
  stage.show(data, { frame: state.frameNext });
  displayLevel(level);
  enableDownloads(data.groups.length > 0);
  state.frameNext = false;
  renderControls();
}
function overlay(text) {
  $('#overlay').hidden = !text;
  if (text) $('#overlay-text').textContent = text;
}
function status(text, warn = false) {
  const s = $('#status');
  s.textContent = text;
  s.classList.toggle('warn', warn);
}

readHash();
renderList();
$('#presets li.active')?.scrollIntoView({ block: 'center' });
generate({ frame: true });
addEventListener('hashchange', () => {
  const before = JSON.stringify([state.id, state.overrides]);
  readHash();
  if (JSON.stringify([state.id, state.overrides]) !== before) {
    renderList();
    $('#presets li.active')?.scrollIntoView({ block: 'center' });
    generate({ frame: true });
  }
});
// Console access for scripting and debugging.
globalThis.polyplant = { stage, state, plant, recipe, generate };
