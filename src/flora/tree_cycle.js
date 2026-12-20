// Port of flora/tree_cycle.ls. Flowering woody plants use the
// original shoot IDs. A crossed pair of cards or a whorl of petals shares
// a single insertion, even after LOD.
import * as seeds from '../botany/seed_profiles.js';
import * as seed_sites from '../plant/seed_sites.js';
import * as heads from './seed_heads.js';
import * as tr from '../lambda/scene/transform.js';
import * as m from '../botany/mesh.js';
import * as life from '../botany/reproduction.js';
import * as p from './petals.js';
import * as g from './geometry.js';
import * as bunch from './palm_bunch.js';
import * as crop from './tree_crop.js';
import * as grape from './amazon_grape.js';
import * as skin from './tropical_skin.js';
import * as tropical from './tropical_fruit.js';
import * as fruit from './fruit.js';
import * as floral from './florist_bloom.js';
import * as orchard from './tree_fruit.js';
import * as orchard_skin from './orchard_skin.js';
import * as common from '../botany/crown.js';
import { add, mul, pow, max, min, idiv, range, cumsum, fill, or } from '../lambda/core.js';

export const active = (sp, s) =>
  s.bloomStage != null && (seeds.conifer(sp.id) ? ['native', 'cone'].includes(s.organ)
    : ['native', 'flower', 'fruit'].includes(s.organ) && life.profile(sp.id) != null) &&
  !(['winter', 'dead', 'charred', 'sapling'].includes(s.habit) || ['winter', 'dead', 'young'].includes(s.variant));

function shoots(sp, model) {
  const q = life.profile(sp.id);
  const s = model.structure, n = model.leaves;
  const native = s.organs ?? [];
  const fruiting = native.flatMap((a, i) => (a.primary === a.slot && (a.role === 'fruit' || i === 0 ||
    native[i - 1].slot + 1 !== a.slot || s.leafLinks[2 * native[i - 1].slot] !== s.leafLinks[2 * a.slot] ||
    s.leafLinks[2 * native[i - 1].slot + 1] !== s.leafLinks[2 * a.slot + 1]) ? [a.slot] : []));
  const palm = ['date', 'palm', 'coconut'].includes(q.form);
  const limit = sp.id === 1331 ? 82 : sp.id === 880 ? 27 : palm ? 18
    : q.diameter > 0.13 ? 31 : sp.id === 323 || crop.count(sp.id) > 5 ? 54 : 104;
  const pool = native.length > 0 ? fruiting : palm
    ? range(0, n - 1).filter((i) => s.leafFrames[i * 11 + 2] > model.settings.height * 0.46)
    : range(0, n - 1).filter((i) => i % 9 === 0);
  const stride = max(1, Math.trunc(Math.ceil(pool.length / limit)));
  if (pool.length > 0 && crop.tree(sp)) return crop.exposed(model, pool, limit);
  return pool.flatMap((i, j) => (j % stride === 0 ? [Math.trunc(s.leafFrames[i * 11])] : []));
}
// Resolve stem insertions before LOD drops wood paths and thins leaflets.
export function plan(sp, model) {
  const seed = seeds.find(sp.id);
  if (seed != null && (model.structure.organs ?? []).length === 0) return { bloomSlots: seed_sites.slots(seed, model), seedSites: true };
  if (bunch.supported(sp.id) || crop.trunk(sp.id)) {
    const anchors = crop.trunk(sp.id) ? crop.supports(model, shoots(sp, model))
      : bunch.supports(model, life.profile(sp.id).form);
    return { bloomSlots: anchors.map((a) => a.slot), bloomSupports: Object.fromEntries(anchors.map((a) => [String(a.slot), a])) };
  }
  return { bloomSlots: shoots(sp, model) };
}
export const sites = (sp, model) => plan(sp, model).bloomSlots;
// Model a representative flowering unit. A spikelet or catkin stands
// for many small staminate flowers, not a single female ovary.
function system(sp, q, s) {
  if (s.sex != null) return { sex: s.sex };
  if ([810, 811, 843].includes(sp.id)) return { sex: 'female', male: 'panicle', count: 3 };
  if ([342, 573, 999].includes(sp.id)) return { sex: 'bisexual', male: 'panicle', count: 4 };
  if (sp.id === 929) return { sex: 'bisexual' };
  if (['acorn', 'nut'].includes(q.form)) return { sex: 'female', male: 'catkin', count: 24 };
  if (q.form === 'coconut') return { sex: 'female', male: 'spikelet', count: 240 };
  if ([658, 877, 878].includes(sp.id)) return { sex: 'female', male: 'club', count: 2 };
  if ([66, 77, 92, 1110, 1111, 1112, 1122, 1123, 1124, 1174, 1202, 1245, 1246, 1247, 1248, 1394, 1395, 1396, 1397, 1398, 1399].includes(sp.id))
    return { sex: 'female', male: 'spikelet', count: 2 };
  if ([133, 880, 881, 882, 892, 1150].includes(sp.id)) return { sex: 'bisexual', male: 'panicle', count: 4 };
  return { sex: 'bisexual' };
}
function male_cluster(biology) {
  const club = biology.male === 'club', panicle = biology.male === 'panicle';
  const n = min(biology.count, 24);
  const col = club ? [0.53, 0.66, 0.21] : [0.94, 0.74, 0.29];
  const end = [29, panicle ? 44 : 91, 0];
  const shaft = g.tube([p.ZERO, end], [2.1, 0.89], 5, p.GREEN);
  return g.merge([shaft, ...range(0, n - 1).map((i) => {
    const t = (i + 1) / n, center = add(mul(end, t), g.radial(i * 2.4, 3.2, 0));
    return floral.oval(center, club ? 9 : 5, club ? 19 : 6, col, 5);
  })]);
}
function flower(sp, q, sex, s) {
  const t = s.bloomStage * 0.01;
  const male = sex === 'male';
  const husk = ['nut', 'acorn', 'coconut', 'palm', 'date', 'fig'].includes(q.form) || [658, 877, 878].includes(sp.id);
  const pink = [996, 6, 514, 517, 833, 1047, 315, 1049].includes(sp.id);
  const c = pink ? [1.0, 0.66, 0.75] : husk ? [0.64, 0.73, 0.29] : [1.0, 0.94, 0.78];
  const center = male ? [0.93, 0.62, 0.13] : [0.46, 0.63, 0.19];
  const sets = male && sp.id === 652 ? 3 : 1;
  const corolla = range(0, sets - 1).flatMap((i) => {
    const base = sets === 1 ? p.ZERO : g.radial(i * g.TAU / 3, 16, 9);
    return [...(sets === 1 ? [] : [g.tube([p.ZERO, base], [1.6, 1.2], 4, p.GREEN)]),
      floral.oval(add(base, [0, 7, 0]), male ? 5 : husk ? 14 : 9, husk ? 16 : 10, center, 6),
      ...range(0, 4).map((j) => {
        const a = j * g.TAU / 5, points = [];
        for (let y = 0; y <= 4; y++)
          for (let x = 0; x <= 3; x++) {
            const u = y / 4, v = x / 1.5 - 1;
            const span = (sets > 1 ? 15 : husk ? 9 : 34) * t;
            const r = 2 + span * u + 7 * Math.sin(Math.PI * u);
            points.push(g.vertex(add(base, g.radial(a + 0.59 * v, r, u * (31 - 23 * t) + 3 * v * v)), p.mix(p.GREEN, c, 0.31 + 0.69 * u)));
          }
        return g.grid(4, 3, false, points);
      })];
  });
  if (q.form === 'fig') return floral.oval([0, 13, 0], 14, 14, [0.48, 0.62, 0.16], 8);
  if (t < 0.35) return floral.oval([0, 12, 0], 8 + 10 * t, 14 + 11 * t, p.mix(p.GREEN, c, 0.22 + t), 8);
  return g.merge(corolla);
}
function template(sp, q, s, sex, biology, coarse, level = 0) {
  const bearing = life.progress(s) > 0 && life.fertile(sex);
  const cfg = { ...s, species: sp.name };
  const calibrated = bearing && q.skin != null;
  const linear = !calibrated && bearing && (orchard.known(sp.name) || [96, 97].includes(sp.id));
  let raw;
  if (calibrated) {
    const tint = sp.diff?.tips != null && s.tips !== sp.diff.tips ? pow(m.linear(s.tips), 1.0 / 2.2) : null;
    raw = orchard_skin.mesh(q.skin, { ...s, fruitTint: tint }, level);
  } else if (linear) {
    const dir = m.UP;
    const item = { ...common.unit_shoot(cfg), dir, size: 1.25 * life.scale(s) };
    // A number of the original trees use green shoot tips or a
    // flower-card size. Neither describes the staged fruit.
    const ripe = [652, 663].includes(sp.id) && s.tips === sp.diff?.tips ? pow(q.color, 2.2) : m.linear(s.tips);
    const col = life.color(s, [0.12, 0.39, 0.033], ripe, [0.115, 0.049, 0.017]);
    raw = orchard.mesh(cfg, item, col, coarse);
  } else if (bearing) {
    const core = skin.textured(sp.id) ? skin.skin(sp.id, q, s, coarse)
      : fruit.mesh({ ...q, treeId: sp.id }, s, coarse || !crop.tree(sp));
    raw = q.form === 'cherry' ? floral.mounted(core, 42, 1.76, p.GREEN) : core;
  } else if (sex === 'male' && biology.male != null) raw = male_cluster(biology);
  else if (sex === 'male' && ['palm', 'date'].includes(q.form)) raw = male_cluster({ male: 'spikelet', count: 18 });
  else raw = flower(sp, q, sex, s);
  const gain = linear || calibrated ? 1.0 : bearing ? 0.5 / q.r : biology.male != null && sex === 'male' ? 0.012
    : q.diameter > 0.08 ? 0.006 : 0.012;
  const colors = linear ? raw.colors : raw.colors.map((c) => max(c, 0.0) ** 2.2);
  const unit = { ...raw, positions: mul(raw.positions, gain), colors };
  const head = sp.id === 1331 ? grape.panicle(s, q, unit, coarse) : crop.tree(sp) ? crop.suspended(unit, sp.id, q) : unit;
  const n = idiv(head.positions.length, 3);
  return { ...head, uvs: range(0, n - 1).flatMap(() => [0.5, 0.9375]) };
}
function instance(item, mesh, s, q) {
  const angle = item.slot * 2.399963;
  const hanging = item.sex === 'male' && item.cluster != null;
  const pitch = q.seedHead != null ? seed_sites.pitch(q.seedHead, item.slot, s.bloomStage)
    : item.angle != null ? (q.form === 'berry' ? -1.65 : -2.48)
    : q.form === 'amazon' ? -2.52 - 0.46 * g.random(item.slot)
    : hanging ? 2.92 : mesh.reach != null ? 2.64 + 0.47 * g.random(item.slot)
    : ['acorn', 'nut', 'samara', 'ash', 'date', 'palm', 'coconut'].includes(q.form) ? 2.78 : 2.13 + 0.79 * g.random(item.slot);
  const scale = q.seedHead != null ? 0.001 * or(s.organSize, 1.0) * (0.96 + 0.08 * g.random(item.slot + 51))
    : (q.diameter * (q.skin != null ? 0.94 + 0.12 * g.random(item.slot + 51) : 0.86 + 0.23 * g.random(item.slot + 51)) *
      or(s.organSize, 1.0)) / or(q.cardSize, 1.0);
  const yaw = q.form === 'amazon' ? Math.atan2(item.base[0], item.base[2]) : item.angle == null ? angle : item.angle;
  const draw = crop.moved(mesh, item.base, yaw, pitch, scale, 1.0);
  if (mesh.reach == null) return draw;
  const center = tr.point(g.pose(item.base, yaw, pitch), [0, scale * (mesh.reach * 0.76 + 0.51), 0]);
  const direction = item.angle != null ? g.radial(yaw, 1.0, 0.08) : [0.47, -0.12, 0.88];
  return { ...draw, focus: [...center, mesh.extent * scale, ...direction] };
}
// Run after card reduction. Old organ cards are hidden, other blades and
// their wind weights are unchanged. The new ranges inherit the same bones.
export function grow(sp, model, skip = [], separate = false) {
  const s = model.settings, st = model.structure, n = model.leaves;
  if (n === 0 || st.leafFrames == null || !active(sp, s)) return model;
  const seed = seeds.find(sp.id);
  const cone = seed?.scales != null;
  const shaped = cone || (seed != null && life.progress(s) > 0);
  const palm = bunch.supported(sp.id);
  const measured = !shaped && life.progress(s) > 0 ? orchard_skin.profile(sp.id) : null;
  const q = shaped ? { form: cone ? 'cone' : life.profile(sp.id).form, seedHead: seed, diameter: seed.width * 0.001 }
    : measured != null && !palm ? { ...life.profile(sp.id), diameter: measured.width, skin: measured, cardSize: sp.diff?.organSize }
    : { ...life.profile(sp.id), cardSize: crop.tree(sp) ? sp.diff?.organSize : null };
  const biology = cone ? { sex: 'female' } : system(sp, q, s);
  const layout = st.bloomSlots != null ? st : plan(sp, model);
  const ids = layout.bloomSlots;
  const frames = st.leafFrames;
  const rows = new Map(range(0, n - 1).map((i) => [String(Math.trunc(frames[11 * i])), i]));
  const types = biology.male != null && s.bloomStage <= 100 ? [biology.sex, 'male']
    : biology.sex === 'male' && s.bloomStage > 100 ? [] : [biology.sex];
  const tropicalFruit = !shaped && tropical.IDS.includes(sp.id) && life.progress(s) > 0 && types.length > 0;
  const lod = or(model.lod, 1.0);
  const level = lod >= 0.5 ? 0 : lod >= 0.09 ? 1 : 2;
  // Keep one full-resolution cluster on the facing shoot. All other
  // shoots share the next coarser template with identical attachment.
  const bases = new Map(types.map((sex) => [sex,
    shaped ? heads.build(seed, s, min(2, level + 1))
    : tropicalFruit ? tropical.cluster(sp.id, s, min(2, level + 1))
    : palm ? bunch.template(s, q.form, sex, lod < 0.5, sp.id, measured == null ? null : min(2, level + 1))
    : template(sp, q, s, sex, biology, lod < 0.5, min(2, level + 1))]));
  const items = [];
  for (const slot of ids)
    for (const sex of types) {
      const i = rows.get(String(slot));
      if (i == null || skip.includes(slot)) continue;
      const male = sex === 'male', j = i * 11, anchor = layout.bloomSupports?.[String(slot)] ?? null;
      const count = male && sp.id === 652 ? 3 : male && biology.male == null && q.form === 'palm' ? 18 : male ? or(biology.count, 1) : 1;
      items.push({ slot, site: String(slot) + (cone ? '-cone' : male ? '-male' : '-ovary'), row: i, base: or(anchor?.base, frames.slice(j + 1, j + 4)),
        ...(anchor != null ? { angle: anchor.angle } : {}), sex, cluster: male ? biology.male : null,
        flowers: cone ? 0 : palm ? bases.get(sex).flowers : count * crop.count(sp.id), role: cone ? 'cone' : life.progress(s) > 0 ? 'fruit' : 'flower' });
    }
  const crown = items.map((a) => (palm ? bunch.draw(a, bases.get(a.sex), s) : instance(a, bases.get(a.sex), s, q)));
  // Pick an exposed cluster facing the initial camera. The index span
  // must follow the same cluster when the viewer isolates that organ.
  let front = 0;
  if (!(crown.length === 0 || crown[0].focus == null)) {
    const depth = crown.map((d, i) => { const c = d.focus; return 0.47 * c[0] + 0.88 * c[2] - (items[i].sex === 'male' ? 1.0 : 0.0); });
    front = depth.indexOf(max(depth));
  }
  let draws = crown;
  if (!(!(shaped || tropicalFruit || measured != null) || level === 2 || items.length === 0)) {
    const fine = shaped ? heads.build(seed, s, level) : tropicalFruit ? tropical.cluster(sp.id, s, level)
      : palm ? bunch.template(s, q.form, items[front].sex, lod < 0.5, sp.id, level)
      : template(sp, q, s, items[front].sex, biology, lod < 0.5, level);
    draws = crown.map((d, i) => (i !== front ? d : palm ? bunch.draw(items[i], fine, s) : instance(items[i], fine, s, q)));
  }
  const layer = model.groups[1], src = layer.mesh;
  const count = or(st.hostIndices, src.indices.length);
  const stride = idiv(count, n);
  const natives = st.organs ?? [];
  const mask = new Set(natives.map((a) => String(a.slot)));
  const keep = natives.length === 0 ? src.indices.slice(0, count)
    : range(0, n - 1).flatMap((i) => (mask.has(String(Math.trunc(frames[i * 11]))) ? [] : src.indices.slice(i * stride, (i + 1) * stride)));
  const base = or(st.hostVertices, idiv(src.positions.length, 3));
  const v = cumsum([base, ...draws.map((d) => idiv(d.positions.length, 3))]);
  const f = cumsum([keep.length, ...draws.map((d) => d.indices.length)]);
  const cut = base * 3;
  const head = { positions: src.positions.slice(0, cut), colors: src.colors.slice(0, cut), normals: src.normals.slice(0, cut),
    uvs: src.uvs.slice(0, base * 2), indices: keep };
  const b = m.merge([head, ...draws]);
  const delta = v[items.length] - base;
  const merged = st.hostVertices == null ? b : { ...b,
    positions: [...b.positions, ...src.positions.slice(cut)],
    colors: [...b.colors, ...src.colors.slice(cut)],
    normals: [...b.normals, ...src.normals.slice(cut)],
    uvs: [...b.uvs, ...src.uvs.slice(base * 2)], indices: [...b.indices, ...add(src.indices.slice(count), delta)] };
  // Lambda slices of a missing wind stream are empty.
  const wind = src.wind ?? [];
  const mesh = { ...merged, wind: [...wind.slice(0, 4 * base), ...fill(delta * 4, 0), ...wind.slice(4 * base)] };
  const organs = items.map((a, i) => ({ ...a, primary: a.slot, origin: a.role === 'fruit' ? 'flower' : null,
    style: q.form, maturity: cone ? min(1.0, s.bloomStage / 200) : life.progress(s),
    ...(shaped ? { anatomy: seed.kind, level: i === front ? level : min(level + 1, 2) } : {}), firstIndex: f[i], indices: f[i + 1] - f[i] }));
  const appendix = st.hostVertices == null ? {} : { hostVertices: base + delta, hostIndices: b.indices.length,
    epiphytes: st.epiphytes.map((e) => ({ ...e, first: e.first + delta,
      produce: e.produce.map((x) => ({ ...x, firstIndex: x.firstIndex + b.indices.length - count })) })) };
  // Fit the entire selected draw, including a pod tip, the peduncle
  // and side sprays. A radius based on one fruit clips long bunches.
  const selected = draws[front] ?? null;
  const cluster = selected?.clusterIndex ?? null;
  let fit = null;
  if (!(items.length === 0 || (measured == null && (palm || (!shaped && !crop.tree(sp)))))) {
    const points = cluster == null ? selected.positions : selected.positions.slice(3 * selected.clusterVertex);
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < points.length; i += 3)
      for (let c = 0; c < 3; c++) { const x = points[i + c]; if (x < lo[c]) lo[c] = x; if (x > hi[c]) hi[c] = x; }
    fit = [...mul(add(lo, hi), 0.5), max([hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]]) * 0.65, ...(selected.focus?.slice(4, 7) ?? [])];
  }
  const detail = { ...(tropicalFruit ? { fruitLevel: level } : {}),
    ...(measured != null ? { rindFinish: measured.rind } : {}),
    ...(cluster != null ? { fruitPreviewRange: [f[front] + cluster, f[front + 1] - f[front] - cluster] } : {}), ...(layout.bloomSupports == null ? {} : { rigAnchors: items.flatMap((a) => layout.bloomSupports[String(a.slot)].rig) }),
    rigDetails: items.flatMap((a, i) => [v[i], a.row]), organCount: items.length,
    ...(items.length === 0 ? {} : { organRange: [f[front], f[front + 1] - f[front]],
      organFocus: or(fit, or(draws[front].focus, [...items[front].base, q.diameter * 1.48, 0.24, 0.38, 1.0])) }) };
  if (separate && items.length > 0 && st.hostVertices == null) {
    // An existing Flora host still uses the full foliage atlas. Keep
    // opaque fruit out of its alpha-tested leaf material.
    const produce = { kind: 'canopy', mesh: m.merge(draws), matrices: layer.matrices, material: { encoding: 'linear', roughness: 0.52 } };
    return { ...model, groups: [model.groups[0], { ...layer, mesh: { ...src, indices: keep } }, produce],
      structure: { ...st, organs: organs.map((a) => ({ ...a, group: 2, firstIndex: a.firstIndex - keep.length })) } };
  }
  return { ...model, groups: [model.groups[0], { ...layer, mesh }], structure: { ...st, ...appendix, detail, organs } };
}
