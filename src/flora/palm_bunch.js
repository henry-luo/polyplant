// Port of flora/palm_bunch.ls. Inflorescences are carried by the crown.
// A leaflet supplies a stable shoot ID. The stalk and its rig link start at
// the base of the frond. All distances here are metres, with +Z pointing away
// from the stem.
import * as tr from '../lambda/scene/transform.js';
import * as g from './geometry.js';
import * as crop from './tree_crop.js';
import * as orchard_skin from './orchard_skin.js';
import * as m from '../botany/mesh.js';
import * as life from '../botany/reproduction.js';
import { add, sub, mul, pow, min, range, unique, or, idiv } from '../lambda/core.js';

const sin = Math.sin, cos = Math.cos, PI = Math.PI;
export const supported = (id) => [12, 42, 73, 77, 82, 92, 1109, 1111, 1122, 1123, 1174, 1202, 1249, 1394].includes(id);
// Semi-axes in metres. Larger fruits need fewer, more widely spaced
// strands. Leave the existing açaí, date and coconut layouts intact.
function variety(id) {
  if (id === 73) return { r: 0.037, h: 0.046, rows: 7, count: 6, c: [0.55, 0.26, 0.093] };
  if (id === 92) return { r: 0.021, h: 0.023, rows: 14, count: 10, c: [0.97, 0.64, 0.062] };
  if (id === 1109) return { r: 0.025, h: 0.032, rows: 16, count: 9, c: [0.56, 0.18, 0.064], scales: true };
  if (id === 1111) return { r: 0.022, h: 0.028, rows: 14, count: 8, c: [0.97, 0.27, 0.032] };
  if (id === 1123) return { r: 0.012, h: 0.015, rows: 23, count: 15, c: [1.0, 0.49, 0.045] };
  if (id === 1174) return { r: 0.014, h: 0.019, rows: 20, count: 14, c: [0.92, 0.58, 0.044] };
  if (id === 1202) return { r: 0.013, h: 0.014, rows: 21, count: 15, c: [1.0, 0.61, 0.043] };
  return null;
}
export function supports(model, form) {
  const st = model.structure, p = model.settings;
  const links = st.leafLinks;
  const fronds = range(0, model.leaves - 1).filter((i) => i === 0 || links[2 * i] !== links[2 * i - 2]).map((i) => {
    const id = Math.trunc(links[2 * i]);
    return { id, slot: Math.trunc(st.leafFrames[i * 11]), stem: st.rigLinks[3 * id] };
  });
  const limit = form === 'date' ? 9 : form === 'coconut' ? 5 : 3;
  return unique(fronds.map((f) => f.stem)).flatMap((stem) => {
    const crown = fronds.filter((f) => f.stem === stem);
    const n = min(limit, crown.length);
    const start = g.TAU * g.random(p.seed + stem);
    return range(0, n - 1).map((i) => {
      const f = crown[i], a = start + g.TAU * (i + 0.19 * g.random(f.slot)) / n;
      return { slot: f.slot, base: st.axes[f.id].line[0], angle: a, rig: [stem, st.rigLinks[3 * f.id + 1]] };
    });
  });
}

// Model one drupe once per template. A dark cap sits against the strand.
// Dates have blunt ends, açaí berries are spherical, coconut husks ridged.
function drupe(s, form, bloom, male, low, v) {
  const dates = form === 'date', nut = form === 'coconut';
  const r = bloom ? (nut && !male ? 0.023 : 0.008) : nut ? 0.135 : dates ? 0.019 : v?.r || 0.012;
  const h = bloom ? 1.16 * r : dates ? 1.61 * r : nut ? 1.27 * r : v?.h || r;
  const size = bloom ? 0.52 + 0.0048 * s.bloomStage : life.scale(s);
  const dark = life.dry(s);
  const green = [0.51, 0.73, 0.16];
  const early = add(green, mul(sub([0.96, 0.81, 0.095], green), min(1.0, life.progress(s) * 2)));
  const c = bloom ? mul(male ? [1.0, 0.89, 0.57] : [0.88, 0.87, 0.56], 0.58 + 0.0042 * s.bloomStage)
    : dates ? life.color(s, early, [0.79, 0.295, 0.041], [0.32, 0.128, 0.047])
    : nut ? life.color(s, [0.5, 0.75, 0.09], [0.72, 0.45, 0.17], [0.34, 0.19, 0.08])
    : life.color(s, [0.57, 0.71, 0.19], v?.c || [0.245, 0.158, 0.355], [0.13, 0.07, 0.095]);
  const scales = v?.scales === true && !bloom && !low;
  const rows = nut && !male ? 12 : low || male ? 3 : scales ? 18 : s.detail === 'closeup' || v != null ? 7 : 4;
  const cols = nut && !male ? 18 : low || male ? 4 : scales ? 24 : s.detail === 'closeup' || v != null ? 9 : 6;
  const points = [];
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= cols - 1; j++) {
      const t = 3.137 * (i / rows - 0.5), z = sin(t), a = -g.TAU * j / cols;
      const rib = nut ? 0.065 * cos(a * 3) - 0.095 * z : scales ? 0.052 * cos(a * 12 + i * 1.57) : 0.018 * cos(a * 5);
      const rad = r * cos(t) ** (dates ? 0.69 : 1.0) * (1 + rib + 0.09 * dark * sin(a * 7 + z * 3));
      const tint = i === 0 ? mul(c, 0.38) : i === 1 && !low && !bloom ? mul(c, [0.81, 0.87, 0.54]) : mul(c, 0.91 + 0.1 * z + 0.043 * cos(a));
      points.push(g.vertex(g.radial(a, rad * size, h * (1 + z) * size), tint));
    }
  return g.grid(rows, cols, true, points);
}
function strand(spec, i) {
  const a = i * m.TURN, spread = Math.sqrt((i + 0.8) / spec.rows);
  const n = spec.count;
  const d = spec.depth * (1.0 - 0.29 * spread + 0.23 * g.random(i + 67));
  const path = range(0, n).map((j) => {
    const t = j / n;
    return add(spec.tip, g.radial(a + 0.34 * t, spec.width * spread * (1.0 - (1 - t) ** 5) * (1 - 0.16 * t * t), -d * t));
  });
  const axis = g.tube(path, range(0, n).map((j) => 0.0045 - 0.0023 * j / n), 4, spec.stem);
  const beads = range(1, n).flatMap((j) => {
    const k = i * n + j, turn = a + 2.4 * j;
    const b = spec.paired ? 0.46 : 0.0;
    const pitch = spec.male ? 1.82 : 2.31 + 0.37 * g.random(k + 9);
    const shade = 0.78 + 0.33 * g.random(k);
    const unit = spec.amber != null && g.random(k + 12) < 0.4 ? spec.amber : spec.unit;
    return (spec.paired ? [-1, 1] : [0]).map((side) => crop.moved(unit, path[j], turn + side * b, pitch, 0.88 + 0.21 * g.random(3 * k), shade));
  });
  return m.merge([axis, ...beads]);
}
function coconuts(unit, tip, stem, ripe) {
  const stems = range(0, 4).flatMap((i) => {
    const a = i * m.TURN;
    const reach = i === 0 ? 0.0 : ripe ? 0.24 + 0.022 * i : 0.155;
    const end = add(tip, g.radial(a, reach, ripe ? -0.31 + 0.052 * i : -0.25 + 0.052 * i));
    return [g.tube([tip, end], ripe ? [0.014, 0.011] : [0.022, 0.018], 7, stem),
      crop.moved(unit, end, a, i === 0 ? PI : 2.41 + 0.19 * g.random(i), 1 - 0.024 * i, 0.87 + 0.05 * i)];
  });
  return m.merge(stems);
}
export function template(s, form, sex, low, id, level = null) {
  const bloom = life.progress(s) === 0, male = sex === 'male';
  const nut = form === 'coconut', dates = form === 'date';
  const paired = male && form === 'palm';
  const v = variety(id);
  const rows = nut ? 5 : dates ? 24 : v?.rows || 26;
  const count = nut ? 1 : dates ? 13 : v?.count || 18;
  const width = nut ? 0.22 : dates ? 0.18 : v != null ? 0.14 + v.r * 2 : 0.14;
  const depth = nut ? 0.47 : dates ? 0.70 : 0.64;
  const reach = s.radius + (nut ? 0.39 : dates ? 0.63 : 0.55);
  const drop = nut ? 0.57 : dates ? 0.77 : 0.68;
  const path = range(0, 10).map((j) => {
    const t = j * 0.1;
    return [0.09 * sin(t * PI), -drop * t * t, reach * (1 - (1 - t) ** 2)];
  });
  const tip = path[10];
  const stem = bloom ? [0.57, 0.66, 0.19] : dates ? [0.92, 0.53, 0.066] : nut ? [0.55, 0.43, 0.17] : [0.41, 0.31, 0.15];
  const stalk = g.tube(path, range(0, 10).map((j) => (0.041 - 0.002 * j) * (form === 'palm' ? 0.68 : 1.0)), 8, stem);
  const skin = stalk.colors.map((x, i) => {
    const j = idiv(i, 3);
    return x * (0.71 + 0.023 * idiv(j, 9) + 0.13 * cos((j % 9) * PI * 0.25));
  });
  const husk = nut && !bloom && !male ? orchard_skin.profile(id) : null;
  const source = husk == null ? null : orchard_skin.mesh(husk, s, or(level, low ? 1 : 0));
  const unit = source == null ? drupe(s, form, bloom, male, low, v)
    : { ...source, positions: mul(source.positions, husk.width) };
  const amber = dates && !bloom ? { ...unit, colors: unit.colors.map((x, j) => x * (j % 3 === 1 ? 1.33 : 1.0)) } : null;
  const spec = { tip, stem, amber, rows, count: nut ? 21 : count, unit, paired, male,
    depth: depth * (male ? 0.81 : 1.0), width: width * (male ? 1.34 : 1.0) };
  const core = nut && !male ? coconuts(unit, tip, stem, husk != null) : m.merge(range(0, rows - 1).map((i) => strand(spec, i)));
  const b = male && !dates ? core : m.merge([{ ...stalk, colors: skin }, core]);
  const total = rows * count;
  return { ...b, ...(husk == null ? {} : { clusterIndex: stalk.indices.length, clusterVertex: idiv(stalk.positions.length, 3) }),
    flowers: male && nut ? 240 * total : paired ? 2 * total : total,
    center: sub(tip, [0, depth * 0.48, 0]), radius: depth * 0.66,
    colors: pow(b.colors, 2.2), uvs: range(1, idiv(b.positions.length, 3)).flatMap(() => [0.5, 0.9375]) };
}
export function draw(a, b, s) {
  const size = or(s.organSize, 1.0) * (0.86 + 0.29 * g.random(a.slot + 51));
  const rot = g.pose(a.base, a.angle);
  const center = tr.points(rot, mul(b.center, size));
  return { ...crop.moved(b, a.base, a.angle, 0.0, size, 0.9 + 0.16 * g.random(a.slot + 27)),
    focus: [...center, b.radius * size, ...g.radial(a.angle, 1.0, 0.08)] };
}
