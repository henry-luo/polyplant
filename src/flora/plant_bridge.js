// Port of home_flora/plant_bridge.ls. Shared grid conversion for Plant urban
// shoots and legacy Flora recipes. Expand Flora instances only at this
// boundary. Plant stores one linear mesh with a grid plan, while the Flora
// viewer keeps repeated organs instanced.
import * as levels from './levels.js';
import * as cuts from './cut_sheet.js';
import * as motion from './motion.js';
import * as life from '../botany/reproduction.js';
import * as m from '../botany/mesh.js';
import * as brush from '../botany/brush.js';
import * as organs from '../botany/organs.js';
import * as tr from '../lambda/scene/transform.js';
import { add, sub, mul, max, min, cumsum, idiv, startsWith } from '../lambda/core.js';

function flatten(part, level, palette, spice) {
  const leaf = startsWith(part.kind, 'leaf') || startsWith(part.kind, 'basal') || part.kind === 'broad';
  const flower = startsWith(part.kind, 'flower') || startsWith(part.kind, 'bud') || startsWith(part.kind, 'bract');
  const fruit = startsWith(part.kind, 'fruit') || part.kind === 'bulbil';
  const tile = fruit ? 3 : palette == null || flower ? 2 : leaf ? 1 : 0;
  const ps = part.mesh.patches;
  const q = ps != null && ps.length === 1 && ps[0][2] === 0 && part.mesh.indices.length < ps[0][4]
    ? cuts.mesh(part.mesh, level, tile)
    : levels.mesh(part.mesh, level, tile, part.kind, part.matrices.length, true);
  // Flutter only a single lamina. Keep compound leaflets attached to
  // their rachis under the shared height-dependent sway.
  const close = part.mesh.closeGrids;
  const g = close != null && level === 0 && q.patchGrids != null
    ? q.patchGrids.map((x, i) => (i % 3 === 2 && Math.floor(i / 3) >= close[0] && Math.floor(i / 3) < close[0] + close[1] ? x + brush.CLOSE_ONLY : x))
    : spice && leaf && q.patchGrids?.length === 3 ? [...q.patchGrids.slice(0, 2), q.patchGrids[2] + 16384] : q.patchGrids;
  if (g == null || g.length === 0) return [];
  const n = idiv(g.length, 3);
  const indices = cumsum([0, ...Array.from({ length: n }, (_, i) => (g[i * 3] + 1) * (g[i * 3 + 1] + 1))]);
  const faces = [];
  for (let i = 0; i <= n - 1; i++) faces.push(...m.quads(g[i * 3], g[i * 3 + 1]).map((x) => x + indices[i]));
  const tint = flower ? palette.tips : leaf ? palette.leaf : null;
  let colors;
  if (tint == null) colors = q.colors.map((x) => max(x, 0.0) ** 2.2);
  else {
    colors = [];
    for (let i = 0; i <= idiv(q.colors.length, 3) - 1; i++) {
      const rgb = q.colors.slice(i * 3, i * 3 + 3);
      colors.push(...mul(add(mul(tint, min(1.0, 1.4 * max(rgb))), mul(rgb.map((x) => x ** 2.2), 0.12)), 0.89));
    }
  }
  // Allow fruit to ripen along a shoot while sharing a single grid.
  return part.matrices.map((pose, j) => {
    const shade = part.tints != null ? part.tints[j] : null;
    return {
      positions: tr.points(pose, q.positions), normals: motion.normals(pose, q.normals),
      indices: faces, colors: shade == null ? colors : colors.map((x, k) => x * shade[k % 3]),
      uvs: q.uvs, patchGrids: g, flower, fruit, organ: part.storageSite,
      storage: startsWith(part.kind, 'storage-') || part.kind === 'stem-stock', bulbil: part.kind === 'bulbil', sex: part.sex, pose,
    };
  });
}
// Pick the fruit nearest the front of the crown. A complete grid span
// includes attached bracts, sepals and scales, even for isolated views.
function subject(parts, faces, frame, base, id, kitchen) {
  const reproductive = parts.map((item, i) => [item, i]).filter(([item]) => item.fruit || (item.flower && id !== 'passionflower'))
    .sort((a, b) => -a[0].pose[14] - -b[0].pose[14]).map(([, i]) => i);
  const chosen = reproductive.length > 0 ? [reproductive[0]] : parts.flatMap((item, i) => (item.storage ? [i] : []));
  if (chosen.length === 0) return {};
  const index = chosen[0], xyz = chosen.flatMap((i) => parts[i].positions);
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < xyz.length; i += 3)
    for (let c = 0; c < 3; c++) { lo[c] = Math.min(lo[c], xyz[i + c]); hi[c] = Math.max(hi[c], xyz[i + c]); }
  const center = tr.point(frame, sub(mul(add(lo, hi), 0.5), [0, base, 0]));
  const span = mul(sub(hi, lo), [frame[0], frame[5], frame[10]]);
  // View a flower obliquely along its own axis, a pod broadside.
  const pose = parts[index].pose;
  const pick = (a, b) => pose.slice(a, b);
  const axis = !kitchen || parts[index].storage ? [0.04, 0.15, 1.0]
    : id === 'dasheen' ? add(add(pick(8, 11), mul(pick(4, 7), 0.19)), mul(pick(0, 3), 0.29))
    : ['pepper', 'longpepper', 'ginger', 'turmeric', 'blackcard', 'sumac', 'clove', 'saffron'].includes(id) ? add(pick(8, 11), mul(pick(4, 7), 0.41))
    : ['nutmeg', 'sichuan'].includes(id) && parts[index].fruit ? add(pick(8, 11), mul(pick(4, 7), 0.26))
    : ['tulsi', 'shiso', 'savory', 'balm', 'marjoram'].includes(id) && parts[index].fruit ? add(pick(4, 7), mul(pick(8, 11), 0.29))
    : ['finger', 'galangal', 'cardamom'].includes(id) && parts[index].flower ? add(pick(4, 7), mul(pick(8, 11), 1.05))
    : parts[index].flower || id === 'star'
    ? add(add(pose.slice(4, 7), mul(pose.slice(8, 11), 0.46)), mul(pose.slice(0, 3), 0.19))
    : ['snow', 'lima', 'fava'].includes(id) ? add(pose.slice(0, 3), mul(pose.slice(8, 11), 0.27))
    : add(add(pose.slice(8, 11), mul(pose.slice(0, 3), 0.41)), mul(pose.slice(4, 7), 0.12));
  const scale = kitchen ? (parts[index].flower ? 0.72 : 0.80) : parts[index].flower ? 0.72 : id === 'papaya' ? 1.55 : id === 'pineapple' ? 0.49 : 0.91;
  return { detail: { organRange: [faces[index], faces[chosen[chosen.length - 1] + 1] - faces[index]], organFocus: [...center, max(span) * scale, ...axis] } };
}
export function geometry(model, recipe, palette = null) {
  // Retain side lobes and veins on large, repeated urban leaves.
  const kitchen = ['kitchen-garden', 'spices'].includes(model.settings.collection);
  const parts = model.groups.flatMap((part) => {
    const detailed = (model.settings.woody === true || model.settings.collection === 'spices') && (startsWith(part.kind, 'leaf') || part.matrices.length < 220);
    const level = (model.settings.orchard || kitchen) && startsWith(part.kind, 'fruit') ? (recipe.detail === 'closeup' ? 0 : 1)
      : recipe.detail === 'closeup' ? (detailed ? 0 : 1) : detailed ? 1 : 2;
    return flatten(part, level, palette, model.settings.collection === 'spices');
  });
  const q = m.merge(parts);
  const x = q.positions;
  const y = [];
  for (let i = 0; i <= idiv(x.length, 3) - 1; i++) y.push(x[3 * i + 1]);
  const base = min(y), h = recipe.height / (max(y) - base);
  const w = h * recipe.spread * (recipe.variant === 'compact' ? 0.67 : recipe.variant === 'spreading' ? 1.42 : 1.0);
  const positions = y.flatMap((t, i) => {
    const z = h * (t - base);
    return [x[i * 3] * w + recipe.lean * z, z, x[i * 3 + 2] * w];
  });
  const frame = [w, 0, 0, 0, h * recipe.lean, h, 0, 0, 0, 0, w, 0, 0, 0, 0, 1];
  const grids = parts.flatMap((p) => p.patchGrids);
  const first = cumsum([0, ...parts.map((p) => idiv(p.patchGrids.length, 3))]);
  const faces = cumsum([0, ...parts.map((p) => p.indices.length)]);
  const produce = [];
  parts.forEach((p, i) => {
    if (!(p.flower || p.fruit || p.organ != null)) return;
    const site = p.organ != null ? { ...p.organ, owner: organs.owner(p.organ) } : {
      role: p.bulbil ? 'bulbil' : p.fruit ? 'fruit' : 'flower', ...(p.bulbil ? { origin: 'inflorescence' } : p.fruit ? { origin: 'flower' } : {}),
      ...(recipe.bloomStage != null ? { sex: p.sex || 'bisexual', maturity: life.progress(recipe) } : {}), owner: 'flora' };
      produce.push({
        ...site, style: model.settings.id, firstGrid: first[i], grids: first[i + 1] - first[i],
        firstIndex: faces[i], indices: faces[i + 1] - faces[i],
      });
  });
  return {
    wood: m.EMPTY, foliage: { ...q, positions, normals: motion.normals(frame, q.normals) }, method: 'nature', leaves: idiv(grids.length, 3),
    structure: { ...(model.settings.orchard || kitchen || model.settings.id === 'passionflower' ? subject(parts, faces, frame, base, model.settings.id, kitchen) : {}),
      patchGrids: grids, produce },
  };
}
