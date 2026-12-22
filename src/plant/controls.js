// Port of plant/controls.ls: scalar recipe controls. Complex inputs
// (sketch, site, epiphytes and shader graph) have independent schemas.
// Read the resolved species keys so e.g. a cypress wind angle cannot
// appear on unrelated trees.
import * as life from '../botany/reproduction.js';
import * as owners from '../botany/ownership.js';
import * as recipe from './recipe.js';

function field(sp, k, x) {
  const r = recipe.RULES, limits = recipe.limits(sp)?.[k];
  const choices = k === 'variant' || (k === 'habit' && sp.kind === 'tree') ? sp.variants
    : k === 'detail' && recipe.card_capable(sp) ? [...r.options.detail, 'cards'] : r.options[k];
  const kind = limits != null ? (k === 'bloomStage' || r.integers.includes(k) ? 'integer' : 'number')
    : choices != null ? 'choice' : 'colour';
  const unit = ['height', 'radius'].includes(k) ? 'm' : k === 'windAngle' ? 'deg'
    : ['resolution', 'barkResolution'].includes(k) ? 'px' : null;
  return { type: kind, default: x, ...(unit != null ? { unit } : {}),
    ...(limits != null ? { min: limits[0], max: limits[1] } : {}),
    ...(choices != null ? { choices } : {}),
    ...(r.profileKeys.includes(k) ? { nullable: true } : {}) };
}
export function describe(id) {
  const sp = recipe.entry(id), p = recipe.defaults(sp);
  if (sp.generator === 'seedthree') return { id: sp.id, species: sp.name, latin: sp.latin, kind: sp.kind,
    owner: 'plant', aliases: [], fields: Object.fromEntries(sp.controls.filter(c => c.key !== 'level').map(c => [c.key,
      { type: c.dropdown ? 'choice' : c.step === 1 ? 'integer' : 'number', default: c.value,
        step: c.step, min: Math.min(c.min, c.value), max: Math.max(c.max, c.value),
        ...(c.dropdown ? { choices: Object.values(c.dropdown), labels: Object.keys(c.dropdown) } : {}) }])) };
  const names = Object.entries(recipe.RULES.aliases).filter(([, name]) => name === sp.name).map(([alias]) => alias);
  return { id: sp.id, species: sp.name, latin: sp.latin,
    aliases: [...names, ...(sp.commonNames ?? []).filter((q) => q !== sp.name), ...(sp.localNames ?? [])], kind: sp.kind,
    owner: owners.delegated(sp) ? 'flora' : 'plant',
    fields: { ...(recipe.flowering(sp) ? { bloomStage: field(sp, 'bloomStage', 100) } : {}),
      ...(life.separate(sp.id) ? { sex: { type: 'choice', default: 'female', choices: ['female', 'male'] } } : {}),
      ...Object.fromEntries(Object.entries(p).filter(([k]) => !['species', 'asset', 'sex'].includes(k)).map(([k, x]) => [k, field(sp, k, x)])) } };
}
