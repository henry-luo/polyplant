// Port of plant/leaves.ls: TreeGen grow.js spray and blade. Plan the
// variable length leaf stream once, then emit indexed grids in original
// slot order, preserving rig links.
import * as yucca from './yucca.js';
import * as palms from './palms.js';
import * as fans from './fans.js';
import * as shoots from './shoots.js';
import * as m from '../botany/mesh.js';
import * as rng from '../botany/random.js';
import * as flora from '../flora/tree_organs.js';
import * as shrub from '../flora/shrub_organs.js';
import * as axis from './axes.js';
import * as v from '../lambda/scene/camera.js';
import * as tr from '../lambda/scene/transform.js';
import * as grid from './blade_grid.js';
import * as autumn from './autumn.js';
import { add, sub, mul, cumsum, raise, error } from '../lambda/core.js';

const truthy = (x) => x != null && x !== false && x !== '';
const unported = (what) => raise(error('Plant ' + what + ' are not ported'));
function spray(p, id, line, site, seed, k) {
  const n = Math.trunc(Math.floor(0.5 + p.rate * site.mult * (1 + rng.signed(seed, k) * 0.25)));
  const site_data = { id, line, tangent: m.unit(sub(line[line.length - 1], line[0])), seed, k: k + 3, n,
    cluster: site.cluster, start: site.start ?? null, phase: rng.draw(seed, k + 1) * 6.28,
    tint: site.tint * (1 + rng.signed(seed, k + 2) * (p.conifer != null ? 0.09 : 0.21)),
    next: k + 3 + p.draws * n };
  if (p.conifer != null) return shoots.start_spray(p, site_data);
  return site_data;
}
function plan(p, axes, acc, id) {
  const site = axes[id].spray;
  const seed = site.brushSeed ?? site.seed ?? p.seed + 893;
  const line = axes[id].axis;
  // grow.js walks a whorl at each fork even when blade discards it for
  // a custom organ. Three draws locate it and three orient each of six blades.
  const skipped = p.custom && !p.bush && !truthy(site.rosette) && axes[id].back === 1
    ? 21 * Math.trunc(Math.floor(p.density * axes[id - 1].axis.length * 1.43 + 0.5)) : 0;
  const first = site.brushSeed != null ? (site.owner === acc.owner ? acc.cursor : 0)
    : site.seed != null ? 0 : acc.cursor + skipped;
  let main;
  if (truthy(site.skip)) main = { next: first, n: 0, id };
  else if (site.fan) main = { ...site, id, seed, line, n: 1, k: first, next: first + (p.curved ? 3 : 5 + p.tileDraws) };
  else if (site.frond) main = { ...site, id, seed, line, k: first, next: first + (6 + p.tileDraws) * site.n };
  else if (site.rosette) main = yucca.plan(p, site, id, line, seed, first);
  else if (truthy(site.scales)) {
    const count = Math.trunc(Math.floor(0.5 + p.density * p.spacing * (line.length - 1) * 8));
    main = { id, line, seed, k: first, n: count, scales: true, tint: site.tint, next: first + (6 + p.tileDraws) * count };
  } else if (truthy(site.gugal))
    main = rng.draw(seed, first) < (p.variant === 'sparse' ? 0.26 : 0.64) ? spray(p, id, line, site, seed, first + 1) : { next: first + 1, n: 0, id };
  else if (p.species === 'Trumpet Tree' && p.shape === 'maple' && p.organ === 'native') {
    const count = Math.trunc(Math.floor(6 * p.density * p.spacing + 0.5));
    main = { id, line, seed, k: first + 1, n: count, cluster: site.cluster, tip: true,
      phase: rng.draw(seed, first) * 2 * Math.PI, tint: site.tint, next: first + 1 + 5 * count };
  } else main = spray(p, id, line, site, seed, first);
  const parent = truthy(site.lateral) ? axes[id - axes[id].back].axis : null;
  const side = truthy(site.lateral) ? spray(p, id - axes[id].back, parent, { ...site, mult: 0.97, cluster: parent[0] }, seed, main.next) : null;
  const k = side != null ? side.next : main.next;
  // Only ordinary terminal shoots run grow.js's fruit and plume loops.
  // A borrowed leaf atlas on a palm or shrub must not consume these draws.
  const apple = p.paired && p.species !== 'Cannonball Tree' && site.heading != null;
  const bloom = p.bush && p.bloom && p.organ === 'native' && site.brushSeed == null;
  const fruit = apple && !p.juvenile && rng.draw(seed, k) < p.density * (p.shape === 'citrus' ? 0.26 : 0.19);
  const flowers = bloom ? shrub.grow(p, line, site, seed, k)
    : site.stalk != null ? flora.cannonball(p, seed, k, line[line.length - 1], site)
    : truthy(site.whorls) ? flora.whorls(p, seed, k, line, truthy(site.skip) ? site : { ...site, tint: site.tint + 0.2 })
    : p.plumes && site.heading != null ? flora.plumes(p, seed, k, line[line.length - 1], site) : null;
  let organs;
  if (fruit) {
    const t = 0.63 + 0.3 * rng.draw(seed, k + 1);
    organs = flora.apple(seed, k + 2, axis.at(line, t), p.scale, site, t);
  } else organs = flowers?.organs ?? [];
  const after = flowers != null ? flowers.next : k + (apple ? 1 : 0) + (fruit ? 11 : 0);
  // Sparse flowering shoots still advance the draw stream. Keep the
  // existing list when no cards were emitted. Sketch budgets count all sites.
  const empty = main.n === 0 && side == null && p.branchSketch == null;
  return { cursor: site.seed != null ? acc.cursor : after, owner: site.owner ?? null,
    plans: empty && organs.length === 0 ? acc.plans
      : [...acc.plans, ...(empty ? [] : [main]), ...(side == null ? [] : [side]),
        ...(organs.length === 0 ? [] : [{ id: site.spike != null ? id + 1 : id, seed, organs, n: organs.length }])] };
}
function leaf(p, s, i) {
  const k = s.k + i * p.draws, seed = s.seed, g = p.whorl;
  const along = g === 1 ? i + rng.draw(seed, k) : ((Math.trunc(i / g) + 0.5) * s.n) / Math.ceil(s.n / g);
  const begin = Math.max(p.profile.gum ? 0.18 : 0.045, s.start ?? 0.0);
  const t = begin + ((1 - begin) * along) / s.n;
  const a = g > 1 ? s.phase + Math.trunc(i / g) * Math.PI * 0.5 + ((i % g) * 2 * Math.PI) / g
    : i * p.advance + s.phase + rng.signed(seed, k + 1) * (p.arrangement === 'native' ? 0.45 : 0.072);
  const z = k + (g === 1 ? 2 : 0);
  const initial = m.unit(add(m.radial(a, 1.0, rng.signed(seed, z) * 0.74 + 0.39 - p.droop), mul(s.tangent, p.willow ? 1.15 : 0.47)));
  const dir = p.profile.gum ? m.unit(sub(initial, mul(m.UP, 0.64 + 0.24 * p.droop - 0.34 * t))) : initial;
  const side = p.profile.gum ? m.rotate(m.unit(v.cross(dir, m.UP)), dir, rng.signed(seed, z + 2) * 1.34)
    : m.rotate([-Math.sin(a), 0.0, Math.cos(a)], dir, rng.signed(seed, z + 1) * 0.97);
  const sizeDraw = z + (p.profile.gum ? 3 : 2);
  return { base: axis.at(s.line, t), dir, side,
    size: p.sprayScale * (p.species === 'Mānuka' ? 2.6 : ['Common Heather', 'Rosemary', 'Aak'].includes(p.species) ? 2.25 : p.bush ? 1.56 : 1.0) * (1 + rng.signed(seed, sizeDraw) * 0.31),
    cluster: s.cluster, tint: s.tint, width: p.profile.width, shade: sizeDraw + 1, t };
}
function frame(b) {
  const cross = v.cross(b.side, b.dir);
  const z = m.unit(v.dot(cross, cross) < 1e-12 ? v.cross(Math.abs(b.dir[0]) < 0.9 ? [1, 0, 0] : [0, 0, 1], b.dir) : cross);
  const x = v.cross(b.dir, z);
  return tr.quaternion_normalize(tr.quaternion_from_matrix([...x, 0, ...b.dir, 0, ...z, 0, 0, 0, 0, 1]));
}
function custom(b, p) {
  const flower = p.organ === 'flower' && !p.gumFlowers;
  const dir = flower ? b.dir : p.gumFlowers ? m.unit(add(mul(b.dir, 0.84), m.UP)) : m.unit(sub(mul(b.dir, 0.31), m.UP));
  const side = flower ? b.side : m.unit(sub(b.side, mul(dir, v.dot(b.side, dir))));
  return { ...b, dir, side, role: p.organ, origin: p.floraFruit ? 'flower' : p.organ === 'fruit' ? 'unknown' : null,
    size: b.size * p.organSize, width: p.organ === 'cone' ? 0.294 : 0.5 };
}

function tip_leaf(p, s, i) {
  const a = s.phase + 2.4 * i, k = s.k + 5 * i;
  const dir = m.unit(m.radial(a, 1.0, 0.73 - 0.24 * i + 0.18 * rng.signed(s.seed, k)));
  return { base: s.line[s.line.length - 1], dir, side: m.radial(a + Math.PI / 2), size: p.scale * (1.69 + 0.28 * rng.signed(s.seed, k + 1)),
    cluster: s.cluster, tint: s.tint, width: p.profile.width, shade: k + 2, t: 1.0 };
}
function blade(p, s, i, slot) {
  const source = s.organs != null ? s.organs[i] : s.tip ? tip_leaf(p, s, i)
    : s.fan ? fans.blade(p, s) : s.frond ? palms.leaflet(p, s, i)
    : s.rosette ? yucca.blade(p, s, i) : s.scales ? grid.scale_leaf(p, s, i)
    : p.conifer != null ? shoots.place(p, s, i) : leaf(p, s, i);
  const chance = p.gumFlowers ? (source.t > 0.58 ? 1.8 : 0.16) : 1.0;
  const extra = p.custom && !p.juvenile && rng.draw(p.seed + 4127, slot) < p.organDensity * chance;
  const youth = p.profile.youth;
  const b = extra ? custom(source, p) : s.organs == null && truthy(p.profile.juvenile) && youth > 0
    ? { ...source, dir: m.unit(sub(source.dir, mul(m.UP, 1.38 * youth))), size: source.size * (1 + 1.18 * youth) } : source;
  const twig = p.conifer != null && s.organs == null && !extra;
  const k = b.shade, seed = s.seed;
  // TreeGen chooses the wider profile before suppressing the flower tile
  // on juvenile trees. Its silhouette and occlusion contribution survive.
  const flower = p.cherry && rng.draw(seed, k + 3) < (p.profile.bloom ?? 0.7);
  const sun = p.sunFlowers && rng.draw(seed, k + 3) < (p.shape === 'magnolia' ? (b.tint > 1.03 ? 0.23 : 0.035)
    : b.tint > 1.02 ? 0.67 : 0.16);
  const role = (flower || sun) && !p.juvenile && p.organ === 'native' ? 'flower' : b.role ?? null;
  const crease = twig ? m.unit(v.cross(b.side, b.dir)) : null;
  const n = twig ? m.unit(add(add(mul(crease, 0.43), mul(m.UP, 0.77)), mul(b.dir, 0.29)))
    : m.unit(add(add(m.unit(sub(add(b.base, mul(b.dir, b.size * 0.58)), b.cluster ?? s.cluster)), mul(m.UP, 0.65)), mul(b.dir, 0.32)));
  const shade = (0.945 + (twig ? 0.074 : 0.22) * rng.signed(seed, k)) * b.tint;
  const ratio = (twig ? 0.25 + 0.23 * rng.draw(seed, k + 1) : 0.63 * rng.draw(seed, k + 1) + 0.06) * p.variation;
  const tint = p.atlas ? mul([1.0, 1.0, 1.0], shade * (1 + (ratio - 0.3) * 0.45))
    : [0, 1, 2].map((j) => Math.min(4.2, (p.green[j] + (p.tip[j] - p.green[j]) * ratio) / p.mix[j]) * shade);
  const roll = rng.draw(seed, k + 2);
  const c = p.palette != null && role == null ? autumn.pigment(p, b.base, roll, tint, shade) : tint;
  return { ...b, id: s.id, role, blossom: s.organs != null || extra, n, c, curl: (2 * roll - 1) * 0.12 + 0.085,
    size: sun ? b.size * (p.shape === 'magnolia' ? 1.23 : 0.83) : b.size,
    crease, roll: twig ? roll : null, width: flower ? 0.52 : b.width };
}
const panel = (p, b, slot) => (b.role != null ? (p.close && !p.bush ? 2 : b.tile != null ? 2 + b.tile : 2 + (slot % 2))
  : p.atlas || p.organ === 'none' ? slot % 2 : p.close && !p.bush ? Math.min(2, slot % 4) : slot % 4);
function vertices(p, b, slot) {
  const tile = panel(p, b, slot);
  const w = b.width;
  const out = [];
  for (let r = 0; r <= p.rows; r++)
    for (let x = -1; x <= 1; x++) {
      const y = r / p.rows, edge = x * x;
      const lift = b.blossom ? 0.0 : w * (p.leafFold * edge + p.leafCup * edge * (0.5 + y) + p.leafTwist * x * y) - p.leafCurl * y * y;
      const dy = edge * w * (0.21 + 0.1 * y) - y * b.curl + Math.sin(Math.PI * y) * (0.087 + b.curl * 0.22);
      const pt = add(add(add(add(b.base, mul(b.dir, b.size * y)), mul(b.side, b.size * w * x)), mul(b.n, lift * b.size)), mul(m.UP, dy * b.size));
      const n = m.unit(add(add(b.n, mul(b.side, x * (0.41 + p.leafFold + p.leafCup * y) + p.leafTwist * y)), mul(b.dir, (y - 0.5) * 0.38)));
      out.push(m.vertex(pt, n, b.dry ? b.c.map((v0, i) => Math.fround(v0) * [2.27, 0.63, 0.44][i]) : b.c,
        ((tile % 2) + 0.5 + x * 0.495) * 0.5, (Math.trunc(tile / 2) + 0.005 + y * 0.99) * 0.5));
    }
  return out;
}
// Upper leaf pairs carry a single axillary flower. Consume an independent
// organ stream in site order so fruiting never moves the leaf pair.
function axils(p, plans, leaves) {
  const candidates = plans.filter((s) => s.n > 0).flatMap((s) =>
    Array.from({ length: s.n }, (_, i) => (i % p.whorl === 0 && s.tangent != null ? s : null)));
  const sites = leaves.flatMap((b, i) => (candidates[i] != null && b.t > 0.46 ? [i] : []));
  const seed = p.seed + 4127;
  const schedule = sites.reduce((acc, i) => (rng.draw(seed, acc.k) < p.organDensity
    ? { k: acc.k + 4, flowers: [...acc.flowers, [i, acc.k + 1]] } : { ...acc, k: acc.k + 1 }), { k: 0, flowers: [] });
  const byLeaf = new Map(schedule.flowers.map((q) => [q[0], q[1]]));
  return leaves.flatMap((b, i) => {
    const shade = byLeaf.get(i);
    if (shade == null) return [b];
    const site = candidates[i];
    const leafCard = b.cluster != null ? b : { ...b, cluster: site.cluster, tint: site.tint };
    const raw = flora.axil(leafCard, site.tangent, p.organSize, shade);
    return [b, blade(p, { id: b.id, seed, organs: [raw] }, 0, i)];
  });
}
function canopy(p, axes, cards) {
  if (p.branchSketch != null) unported('branch sketches');
  const sites = axes.flatMap((b, i) => (b.spray != null ? [i] : []));
  const specs = sites.reduce((acc, id) => plan(p, axes, acc, id), { cursor: 0, plans: [] });
  const balanced = !cards && !p.curved && !p.close;
  const draws = (p.whorl === 1 ? 8 : 6) + p.tileDraws + (p.profile.gum ? 1 : 0);
  const offsets = cumsum([0, ...specs.plans.map((s) => s.n)]);
  const cones = p.conifer != null && p.organ === 'cone' && p.nativeLayout && p.whorl === 1;
  const customCards = p.custom && (p.conifer == null || cones);
  const regularAtlas = !p.atlas || p.paired || p.bloom || p.whorls || p.plumes || p.sunFlowers || customCards;
  if (balanced && regularAtlas && (!p.custom || customCards) &&
    (p.conifer == null || cones || (!p.atlas && (p.nativeLayout ? p.whorl === 1 : p.whorl > 1))) &&
    p.draws === draws && p.palette == null &&
    !(truthy(p.profile.juvenile) && p.profile.youth > 0) &&
    specs.plans.filter((s) => s.n > 0).every((s) => (s.organs != null
      ? p.conifer == null && s.organs.every((b) => !b.dry)
      : truthy(s.scales) ? !p.atlas && p.conifer == null
      : s.tangent != null && !truthy(s.tip) && !truthy(s.fan) && !truthy(s.frond) && !truthy(s.rosette)))) {
    // Keep irregular organs in their original slots. Only their small
    // explicit planes need the general blade builder on the calling thread.
    const plans = specs.plans.flatMap((s, k) => {
      if (!(s.n > 0)) return [];
      if (s.organs != null) return [{ n: s.n, ready: Array.from({ length: s.n }, (_, i) => blade(p, s, i, offsets[k] + i)) }];
      if (cones && !p.juvenile) return [{ ...s, cones: Array.from({ length: s.n }, (_, i) =>
        rng.draw(p.seed + 4127, offsets[k] + i) < p.organDensity ? blade(p, s, i, offsets[k] + i) : null) }];
      if (customCards) return [{ ...s, offset: offsets[k] }];
      return [s];
    });
    // Axillary flowers are interleaved with the leaf that supports them.
    // Resolve their shared draw stream before packing the combined canopy.
    if (p.axillary && !p.juvenile) {
      const raw = plans.flatMap((s) => grid.spray(p, s));
      const paired = axils(p, plans, raw);
      return { parameters: p, plans: [{ n: paired.length, ready: paired }] };
    }
    return { parameters: p, plans };
  }
  const raw = specs.plans.flatMap((s, k) => (s.n > 0 ? Array.from({ length: s.n }, (_, i) =>
    p.curved ? fans.blade(p, s) : blade(p, s, i, offsets[k] + i)) : []));
  const blades = p.axillary && !p.juvenile ? axils(p, specs.plans, raw) : raw;
  const regular = balanced && !p.bush && !p.custom && p.conifer == null &&
    blades.every((b) => !b.blossom && b.crease == null && !b.dry && b.tile == null && b.plane == null);
  if (regular) return grid.build(p, blades);
  const pts = cards ? [] : blades.flatMap((b, slot) => p.curved ? fans.vertices(p, b, slot)
    : b.crease != null ? shoots.vertices(p, b) : vertices(p, b, slot));
  const faces = m.quads(p.rows, p.cols);
  const stride = (p.rows + 1) * (p.cols + 1);
  if (cards) unported('card emitters');
  return { mesh: m.buffer(pts, blades.flatMap((b, slot) => faces.map((f) => f + slot * stride))),
    frames: blades.flatMap((b, slot) => [slot, ...b.base, ...frame(b),
      p.curved ? b.size * (b.fanDry ? 0.98 : 1.52) : b.width * b.size * 2, p.curved ? b.size * 0.87 : b.size, b.role != null ? 2 : b.crease != null ? 1 : 0]),
    links: blades.map((b) => [b.id, b.t]),
    organs: blades.flatMap((b, slot) => (b.role != null ? [{ slot, role: b.role, origin: b.origin ?? null, primary: slot - (b.plane ?? 0) }] : [])) };
}
export function prepare(p, axes, cards = false) {
  const g = p.arrangement === 'opposite' || (p.nativeLayout && p.profile.gum && p.profile.gumPair) ? 2 : p.arrangement === 'whorled' ? p.whorlSize
    : p.arrangement === 'native' && p.ginkgo && p.shape === 'fan' ? 4 : 1;
  const bloom = p.shape === 'bloom' && p.organ === 'native', cherry = bloom && !p.bush && !p.axillary;
  const green = m.linear(p.leaf), tip = m.linear(p.tips);
  const mixed = bloom || p.paired || p.whorls || p.plumes || p.sunFlowers;
  const scale = p.leafSize * p.height * 0.1;
  const tiles = cherry || p.sunFlowers ? 1 : 0;
  if (p.density <= 0) return { mesh: m.EMPTY, frames: [], links: [], organs: [] };
  return canopy({ ...p, rate: (p.density / p.leafSpacing) * p.spacing * (p.nativeBoughs && (p.giant || p.dawn) ? 13
      : p.spire || (p.nativeBoughs && p.shortFork) ? 9 : p.oak ? 19 : 17),
    scale, sprayScale: scale * (p.spire || p.shape === 'pine' ? 1.36 : 1.0), bloom, cherry, whorl: g,
    rows: p.curved ? (p.close ? 8 : 5) : p.close ? 2 : 1, cols: p.curved ? (p.close ? 96 : 48) : 2,
    tileDraws: tiles, draws: (g > 1 ? 6 : 8) + tiles + (p.profile.gum ? 1 : 0), atlas: p.custom || mixed, palette: autumn.palette(p, green, tip, mixed),
    green, tip, mix: [0, 1, 2].map((j) => Math.max(0.012, green[j] * 0.7 + tip[j] * 0.3)),
    advance: p.arrangement === 'alternate' || (p.nativeLayout && (p.willow || p.profile.gum)) ? Math.PI : 2.39996 }, axes, cards);
}

export function grow(p, axes, cards = false) {
  const g = prepare(p, axes, cards);
  if (g.plans == null) return g;
  return grid.build(g.parameters, g.plans.filter((s) => s.n > 0).flatMap((s) => grid.spray(g.parameters, s)));
}
