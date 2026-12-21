// Port of plant/growth.ls: private growth parameters, following grow.js
// specimen and height.js. Keep the caller's resolved adult settings for
// replay. Root sites are not part of this port.
import * as palms from './palms.js';
import * as blade from './leaf_design.js';
import * as broadleaf from './broadleaf.js';
import * as traits from './recipe.js';
import * as fruit from '../flora/tree_fruit.js';
import * as m from '../botany/mesh.js';
import { raise, error } from '../lambda/core.js';

const truthy = (x) => x != null && x !== false && x !== '';
const nearest = (x) => Math.trunc(Math.floor(x + 0.5));
function habit(p) {
  const h = p.habit;
  if (h === 'sapling') return { ...p, height: p.height * 0.63, radius: p.radius * 0.38, bend: p.bend * 0.48,
    spread: p.spread * 0.68, flare: p.flare * 0.4, lift: Math.min(1.0, p.lift + 0.16),
    branches: Math.max(5, nearest(p.branches * 0.58)), forks: Math.max(3, p.forks - 2), leafSize: p.leafSize * 1.15 };
  if (h === 'old') return { ...p, radius: p.radius * 1.43, spread: p.spread * 1.14, bend: p.bend * 1.36, twist: p.twist * 1.22,
    flare: p.flare * 1.35, density: p.density * 0.78, irregularity: Math.max(0.82, p.irregularity) };
  if (h === 'windswept') {
    const bias = p.species === 'Monterey Cypress' ? { coastalExposure: Math.min(1.0, p.coastalExposure * 1.18) } : { lean: p.lean + 0.23 };
    return { ...p, ...bias, lift: p.lift * 0.68, irregularity: p.irregularity * 1.3 };
  }
  if (h === 'winter') return { ...p, density: 0.0 };
  if (h === 'dead') return { ...p, density: 0.0, forks: Math.max(3, p.forks - 3), bend: p.bend * 1.29, twist: p.twist * 1.33 };
  if (h === 'charred') return { ...p, density: 0.0, forks: 3, radius: p.radius * 0.91 };
  if (h === 'lightning') return { ...p, density: p.density * 0.55, lean: p.lean - 0.065 };
  if (h === 'storm') return { ...p, lean: p.lean + 0.19, droop: p.droop + 0.21, density: p.density * 0.62 };
  if (h === 'snow') return { ...p, droop: p.droop + 0.13 };
  if (h === 'moss') return { ...p, flare: p.flare * 1.17 };
  if (h === 'pollarded') return { ...p, start: 0.58, branches: Math.max(5, nearest(p.branches * 0.48)) };
  if (h === 'uprooted') return { ...p, density: p.density * 0.59, flare: p.flare * 1.4 };
  if (h === 'pruned') return { ...p, start: Math.max(0.43, p.start), spread: p.spread * 0.8, irregularity: p.irregularity * 0.19,
    twist: p.twist * 0.75, density: p.density * 1.21 };
  if (h === 'natural') return p;
  raise(error('Unknown tree habit'));
}
export function evaluate(sp, recipe, adult_height = null, noise = null, blade_profile = null) {
  const bush = sp.kind === 'shrub';
  const grounded = recipe.rootSite != null || (!bush && recipe.habit !== 'uprooted' && sp.surfaceRoots !== false);
  const form = traits.defaults(sp).shape;
  const palm = !bush && ['frond', 'paddle', 'pleated', 'fern'].includes(form);
  const wax = sp.name === 'Quindío Wax Palm';
  const oak = ['English Oak', 'Northern Red Oak'].includes(sp.name);
  const willow = ['Weeping Willow', 'Ghaf Tree'].includes(sp.name), apple = sp.name === 'Apple Tree', ginkgo = sp.name === 'Ginkgo';
  const crooked = sp.name === 'Polylepis' || sp.name.startsWith('Polylepis ');
  const spire = sp.woodland?.spire === true || ['Douglas Fir', 'Siberian Fir', 'Black Spruce', 'Blue Spruce', 'Norway Spruce', 'Mexican Weeping Pine'].includes(sp.name);
  const larch = ['Tamarack', 'European Larch', 'Japanese Larch'].includes(sp.name);
  const dawn = sp.name === 'Dawn Redwood', giant = sp.name === 'Giant Sequoia';
  const shoots = dawn || giant ? 6 : spire || larch ? 4 : oak ? 9 : willow ? 5 : 6;
  const ratio = recipe.heightMode === 'natural' ? (adult_height ?? recipe.height) / sp.height : 1.0;
  const lateral = Math.min(1.65, ratio ** (palm ? -0.82 : bush ? -0.25 : -0.49));
  const capacity = Math.max(1.0, Math.min(3.4, 3600.0 / (recipe.branches * recipe.forks * shoots)));
  const spacing = Math.min(Math.sqrt(capacity), Math.min(1.8, Math.max(0.18, ratio ** 0.78)));
  const buds = Math.max(0.0, Math.min(1.0, Math.min(capacity / spacing - 1, ratio ** 0.6 - 1)));
  const p = habit(recipe);
  const coast = sp.name === 'Monterey Cypress' ? m.radial((p.windAngle * Math.PI) / 180) : null;
  const leaf = blade_profile == null ? blade.profile(p, sp) : blade_profile;
  const profile = { ...leaf, fern: p.shape === 'fern', ...(p.shape === 'raceme' && leaf.pairs == null ? { fingers: leaf.fingers ?? 3 } : {}),
    needle: ['needle', 'pine'].includes(p.shape),
    bud: p.shape === 'pine' || sp.name.endsWith('Spruce') || sp.name === 'Douglas Fir',
    flat: ['English Yew', 'Dawn Redwood', 'Bald Cypress', 'Coast Redwood', 'Siberian Fir', 'Douglas Fir'].includes(sp.name) };
  const conifer = profile.spruce ?? profile.pine ?? profile.branchlet ?? null;
  const h = p.height * (p.variant === 'compact' ? 0.79 : p.variant === 'spreading' ? 0.84 : 1.0);
  const leafScale = sp.id === 1331 && recipe.bloomStage != null ? 0.66 : sp.name === 'Bigleaf Hydrangea' ? 1.85 : sp.name === 'King Protea' ? 1.42 : 1.0;
  if (p.rootSite != null) raise(error('Plant root sites are not ported'));
  if (!bush && conifer == null && !truthy(profile.pairs) && !truthy(profile.fingers) && !truthy(profile.scales) && p.detail === 'closeup' && p.density > 0)
    raise(error('Plant close-up crowns are not ported'));
  return { ...p, height: h, radius: p.radius * (p.branchSketch?.trunk?.width ?? 1.0), spread: p.spread * lateral,
    leafSize: p.leafSize * leafScale * Math.min(1.0 / ratio, palm ? 2.5 : 5.0),
    density: palm && lateral !== 1 && (p.shape === 'frond' || sp.feather != null || wax) ? p.density * spacing : p.density,
    isPalm: palm, palmHeight: palm ? sp.caudexRatio ?? palms.height(p, lateral) : null, feather: sp.feather ?? null, wax,
    treeFern: form === 'fern', fanPalm: form === 'pleated', curved: form === 'pleated' && p.shape === 'pleated' && ['none', 'native'].includes(p.organ), traveller: form === 'paddle', acai: sp.name === 'Açaí Palm',
    spacing, buds, shoots, lateral, span: h * lateral, narrow: p.spread < 0.2,
    spire, conifer, pine: profile.pine != null, nativeLayout: p.arrangement === 'native',
    yucca: ['Cabbage Tree', 'Joshua Tree'].includes(sp.name), dragon: sp.name === "Dragon's Blood Tree",
    quiver: sp.name === 'Quiver Tree', cabbage: sp.name === 'Cabbage Tree',
    silk: sp.name === 'Persian Silk Tree', floss: sp.name === 'Silk Floss Tree',
    treeForm: broadleaf.form(sp.name), umbrella: sp.name === 'Flat-top Acacia', kapok: sp.name === 'Kapok',
    maple: sp.name === 'Japanese Maple', high: sp.name === 'Grandidier’s Baobab', ghaf: sp.name === 'Ghaf Tree',
    wide: ['Pōhutukawa', 'Blue Palo Verde', 'Persian Silk Tree', 'Fever Tree'].includes(sp.name),
    redbud: sp.name === 'Eastern Redbud', chain: sp.name === 'Golden Chain Tree',
    whorls: p.organ === 'native' && ['redbud', 'raceme'].includes(p.shape),
    sunFlowers: p.organ === 'native' && ['magnolia', 'floss', 'flame'].includes(p.shape),
    poinciana: ['Royal Poinciana', 'Golden Trumpet Tree'].includes(sp.name),
    stone: sp.name === 'Italian Stone Pine', jack: sp.name === 'Jack Pine', swiss: sp.name === 'Swiss Stone Pine',
    blackPine: sp.name === 'Japanese Black Pine', layered: ['Japanese Black Pine', 'Eastern White Pine', 'Deodar Cedar', 'Atlas Cedar', 'Japanese Maple'].includes(sp.name),
    cedar: sp.name === 'Atlas Cedar', deodar: sp.name === 'Deodar Cedar', cypress: sp.name === 'Italian Cypress',
    coast, parana: sp.name === 'Paraná Pine', norfolk: sp.name === 'Norfolk Island Pine', puzzle: sp.name === 'Monkey Puzzle',
    redwood: sp.name === 'Coast Redwood', bald: sp.name === 'Bald Cypress', yew: sp.name === 'English Yew',
    larch, dawn, giant, shortFork: larch || ['Coast Redwood', 'Bald Cypress'].includes(sp.name),
    patula: sp.name === 'Mexican Weeping Pine', bristle: sp.name === 'Great Basin Bristlecone Pine',
    nativeBoughs: conifer != null && (p.leafSource === 'native' || p.leafSource === p.species),
    paired: p.organ === 'native' && ['apple', 'citrus'].includes(p.shape),
    plumes: p.organ === 'native' && ['brush', 'silk', 'wattle', 'rhododendron', 'firebush'].includes(p.shape),
    axillary: p.organ === 'native' && p.shape === 'bloom' && profile.axillary === 'ulmo',
    floraFruit: p.organ === 'fruit' && fruit.known(p.species), namedFruit: fruit.known(p.species),
    custom: ['flower', 'cone', 'fruit'].includes(p.organ),
    gumFlowers: sp.eucalypt === true && p.organ === 'flower', gumFork: sp.eucalypt === true && sp.form != null && p.habit !== 'pollarded',
    shootLength: conifer != null ? Math.min(0.14 * h, p.leafSize * conifer.scale) : 0.0,
    oak, willow, apple, ginkgo, bush, swept: p.habit === 'windswept', grounded,
    site: null, rootType: sp.rootType ?? null, speciesId: sp.id,
    birch: ['Himalayan Birch', 'Paper Birch', 'River Birch'].includes(sp.name), mountain: sp.name === 'Mountain Birch',
    silver: sp.name === 'Silver Birch', aspen: sp.name === 'Quaking Aspen',
    mangrove: ['Red Mangrove', 'Rhizophora racemosa', 'Loop-root Mangrove'].includes(sp.name),
    babul: sp.name === 'Babul', bladeScale: Math.min(1.0 / ratio, 5.0),
    thorn: ['Ber Tree', 'Hingot'].includes(sp.name), zigzag: ['Ber', 'Gugal'].includes(sp.name),
    crooked, andean: crooked || sp.name === 'Andean Polylepis',
    juvenile: p.development != null && p.development <= 0.16,
    outline: null,
    form: p.habit === 'pollarded' ? null : sp.form ?? null, fig: sp.name === 'Moreton Bay Fig',
    woodland: sp.woodland ?? null, crown: sp.crown ?? null, profile, shrub: sp.shrub ?? null, close: p.detail === 'closeup' };
}
