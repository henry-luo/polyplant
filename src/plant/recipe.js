// Port of plant/recipe.ls: TreeGen rules.js and catalog.js. Defaults and
// control ranges are declarative. tools/sync.mjs derives the full
// preset catalogue in data/plant/species.json.
// Material donors, branch sketches, shader graphs, growth sites, dead
// stubs, epiphytes and root sites are not part of this port.
import SPECIES_DATA from '../../data/plant/species.json' with { type: 'json' };
import RULES_DATA from '../../data/plant/rules.json' with { type: 'json' };
import * as seeds from '../botany/seed_profiles.js';
import * as life from '../botany/reproduction.js';
import { raise, error } from '../lambda/core.js';

import SEEDTHREE from '../../data/seedthree/species.json' with { type: 'json' };
export const SPECIES = [...SPECIES_DATA, ...SEEDTHREE];
export const RULES = RULES_DATA;
const LOOKUP = Object.fromEntries(SPECIES.flatMap((sp, i) => [[String(sp.id).toLowerCase(), i], [sp.name.toLowerCase(), i]]));

export const label = (sp) => (sp.commonNames != null ? sp.commonNames.join(' / ') : sp.name);
const NAMES = Object.fromEntries(SPECIES.flatMap((sp) => (sp.commonNames != null
  ? [...sp.commonNames, ...(sp.localNames ?? []), label(sp)] : []).map((name) => [name.toLowerCase(), sp.name])));
export const canonical = (name) => (typeof name === 'string' ? NAMES[name.toLowerCase()] ?? RULES.aliases[name] ?? name : name);
export function entry(id) {
  const k = LOOKUP[String(canonical(id)).toLowerCase()];
  if (k == null) raise(error('Unknown or excluded Plant preset ' + String(id)));
  return SPECIES[k];
}
// Urban, orchard, kitchen and spice plants use the gridded nature mesh and its material
// controls. Keep their tree/shrub/climber identity in searches and saves.
export const gridded = (sp) => ['urban', 'orchard', 'kitchen-garden', 'spices'].includes(sp.specimen?.collection);
// Three fern aliases tagged as cutouts are already full Flora epiphytes.
export const card_capable = (sp) => (sp.tags ?? []).includes('cutout') && !(sp.tags ?? []).includes('epiphyte');
// Unstaged TreeGen recipes keep their original mixture of organs.
const STAGED = [428, 430, 431, 432, 433, 434, 435, 437, 438, 439, 443, 445, 448, 451, 460, 511, 520, 521, 523, 525, 526, 557, 559,
  1175, 1176, 1178, 1263, 1265, 1266, 1267, 1268, 1269, 1270, 1271, 1272, 1273, 1275, 1276, 1277, 1278, 1283, 1284, 1299, 1301, 1302, 1429, 1430, 1438];
export const flowering = (sp) =>
  gridded(sp) || seeds.conifer(sp.id) || sp.kind === 'berry' || (sp.kind === 'crop' && (sp.id <= 403 || sp.id === 411)) ||
  STAGED.includes(sp.id) || life.profile(sp.id) != null ||
  (sp.kind === 'epiphyte' && sp.id !== 1426 && !(sp.tags ?? []).includes('fern'));
function base_limits(sp) {
  if (gridded(sp) && card_capable(sp)) return { ...RULES.ranges.crop, bloomStage: [0, 300], branches: [1, 18] };
  if (gridded(sp)) return { ...RULES.ranges.climber, bloomStage: [0, 300], branches: [1, 18] };
  if (flowering(sp)) return { ...RULES.ranges[sp.kind], bloomStage: [0, 300] };
  return RULES.ranges[sp.kind];
}
// Ground-hugging cycads and cushion plants can mature below the
// generic minimum. The editor must round-trip those species at true size.
export function limits(sp) {
  const bounds = base_limits(sp);
  if (sp.origin === 'PlantGen' && bounds != null && sp.height < bounds.height[0]) return { ...bounds, height: [sp.height * 0.6, bounds.height[1]] };
  return bounds;
}
const TREE_BASE = Object.fromEntries(Object.entries(RULES.bases.climber).filter(([k]) => k !== 'variant'));
export function defaults(sp) {
  if (sp.generator === 'seedthree') return Object.fromEntries(sp.controls.map(c => [c.key, c.value]));
  if (seeds.NATIVE_CONES.includes(sp.id)) return { ...RULES.bases[sp.kind], ...sp.diff, organ: 'native', organSize: 1.0, bloomStage: 200 };
  if (!gridded(sp)) return { ...RULES.bases[sp.kind], ...sp.diff };
  const base = card_capable(sp) ? RULES.bases.crop : sp.kind === 'tree' ? TREE_BASE : RULES.bases.climber;
  return { ...base, ...sp.diff, ...(life.separate(sp.id) ? { sex: 'female' } : {}), ...(sp.kind === 'tree' ? { habit: 'natural' } : {}) };
}

const HEX = /^#[0-9a-fA-F]{6}$/;
function check(sp, key, value, original) {
  const bounds = limits(sp)?.[key];
  const choices = RULES.options[key];
  if (key === 'variant' || (key === 'habit' && sp.kind === 'tree')) {
    if (sp.variants.includes(value)) return value;
    raise(error('Invalid variant for ' + sp.name));
  }
  if (key === 'detail' && value === 'cards' && card_capable(sp)) return value;
  if (value == null && RULES.profileKeys.includes(key)) return null;
  if (bounds != null && typeof value === 'number') {
    const amount = key === 'bloomStage' || RULES.integers.includes(key) ? Math.trunc(Math.floor(value + 0.5)) : value;
    return Math.max(bounds[0], Math.min(amount, bounds[1]));
  }
  if (choices != null && choices.includes(value)) return value;
  if (typeof original === 'string' && typeof value === 'string' && original.startsWith('#') && HEX.test(value)) return value;
  raise(error('Invalid Plant option ' + key));
}
const UNSUPPORTED = ['barkSource', 'leafSource', 'branchSketch', 'shader', 'growth', 'deadStubs', 'epiphytes', 'rootSite'];
export function resolve(sp, options) {
  const base = defaults(sp);
  for (const name of UNSUPPORTED) {
    const v = options[name];
    if (v != null && v !== false && v !== 'native') raise(error(`Plant option ${name} is not supported in PolyPlant`));
  }
  if (gridded(sp) && ['growth', 'branchSketch', 'epiphytes', 'deadStubs', 'rootSite', 'leafSource', 'barkSource']
    .some((key) => options[key] !== false && options[key] != null)) raise(error('These options require a woody rig'));
  const params = { ...base };
  const woody = ['tree', 'shrub'].includes(sp.kind) && !gridded(sp);
  const keys = Object.keys(params);
  const changes = {};
  for (const [name, v] of Object.entries(options)) {
    const key = name === 'variant' && sp.kind === 'tree' ? 'habit' : name;
    if (['id', 'species', 'rootSite'].includes(name) || (name === 'asset' && base.asset === 'nature')) continue;
    if (UNSUPPORTED.includes(name)) continue;
    if (key === 'sex' && life.separate(sp.id)) { changes[key] = life.plant_sex(sp.id, options); continue; }
    if (!keys.includes(key) && !(key === 'bloomStage' && flowering(sp))) raise(error('Unknown Plant option ' + name));
    changes[key] = check(sp, key, v, params[key]);
  }
  // TreeGen 2.4 stored a single roughness on complete woody recipes.
  const names = Object.keys(options);
  const legacy = woody && !names.includes('leafRoughness') &&
    ['roughness', 'barkType', 'shape', 'resolution', 'spots'].every((k) => names.includes(k));
  const variant_stage = sp.specimen?.collection === 'kitchen-garden' && card_capable(sp) && changes.bloomStage == null
    ? (changes.variant === 'young' ? { bloomStage: 0 } : changes.variant === 'dry' ? { bloomStage: 290 }
      : changes.variant === 'ripe' ? { bloomStage: 200 } : {}) : {};
  return { ...params, ...changes, ...variant_stage,
    ...(changes.sex != null && changes.bloomStage == null && params.bloomStage == null ? { bloomStage: 100 } : {}),
    ...(life.separate(sp.id) && (changes.bloomStage != null || params.bloomStage != null) ? { sex: life.plant_sex(sp.id, options) } : {}),
    ...(legacy ? { leafRoughness: 0.31 + 0.29 * changes.roughness } : {}) };
}
export function lookup(options) {
  const sp = entry(options.id != null ? options.id : options.species != null ? options.species : 'English Oak');
  if (options.id != null && options.species != null && sp.id !== entry(options.species).id) raise(error('Plant preset ID and species disagree'));
  return sp;
}
