// Port of plant/nature.ls.
// TreeGen nature/geometry.js dispatches named forms before families.
// Keep discovery and generation on the same dispatch table.
import * as urban from './urban.js';
import * as orchard from './orchard.js';
import * as kitchen from './kitchen.js';
import * as spices from './spices.js';
import * as banana from './banana.js';
import * as owners from '../botany/ownership.js';
import * as stages from '../flora/brush_stages.js';
import * as brush from '../botany/brush.js';
import * as bamboo from './bamboo.js';
import * as water from './water.js';
import * as orchids from '../flora/andean_orchids.js';
import * as brazil from './brazil.js';
import * as understory from './understory.js';
import * as andes from './andes.js';
import * as edible from './edible.js';
import * as plantation from './plantation.js';
import * as garden from './garden.js';
import * as moss from './moss.js';
import * as lichen from './lichen.js';
import * as bryophytes from './bryophytes.js';
import * as ground from './ground.js';
import * as spurge from './spurge.js';
import * as marsh from './marsh.js';
import * as river from './river.js';
import * as tropical from './tropical.js';
import * as wetland from './wetland.js';
import * as surface from './nature_surface.js';

const collections = { spices, 'kitchen-garden': kitchen, orchard, urban };
// Order matters for forms that appear in more than one family.
const forms = { wetland, tropical, river, marsh, spurge, ground, moss, garden, plantation, edible,
  andes, understory, brazil, ecuador_orchid: orchids, water };
const families = { ...forms, bryophytes, lichen, bamboo };

export function family(sp) {
  if (owners.delegated(sp)) return 'flora';
  if (!sp.specimen) return null;
  const { collection, form } = sp.specimen;
  if (Object.hasOwn(collections, collection)) return collection;
  if (sp.kind === 'moss' && bryophytes.FORMS.includes(form)) return 'bryophytes';
  if (sp.kind === 'lichen') return 'lichen';
  if (form === 'victoria') return 'victoria';
  for (const [name, mod] of Object.entries(forms)) if (mod.FORMS.includes(form)) return name;
  return sp.kind === 'bamboo' ? 'bamboo' : null;
}

export function geometry(recipe, sp) {
  const kind = family(sp);
  if (sp.specimen?.form === 'banana') return banana.geometry(brush.settings(recipe, sp));
  if (Object.hasOwn(collections, kind)) return collections[kind].geometry(recipe, sp);
  const build = kind === 'victoria' ? water.victoria : families[kind]?.grow;
  if (!build) throw new Error('Unknown Plant form ' + sp.specimen?.form);
  const p = brush.settings(recipe, sp);
  const grids = build(p);
  return recipe.bloomStage == null ? brush.finish(p, grids)
    : brush.finish(p, stages.apply_stage(p, grids, recipe), brush.frame(p, grids));
}

export function grow(recipe, sp) {
  const batches = geometry(recipe, sp);
  return { ...batches, leafMaps: surface.maps(recipe, sp) };
}
