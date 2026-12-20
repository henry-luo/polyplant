// Port of plant/kitchen.ls. Millimetres in a common frame until the native
// grid conversion. Attach each leaf and pedicel to an existing ring on an
// axis.
import * as g from '../flora/geometry.js';
import * as p from '../flora/petals.js';
import * as flowers from '../flora/kitchen_flowers.js';
import * as bridge from '../flora/plant_bridge.js';
import * as b from '../flora/florist_bloom.js';
import * as life from '../botany/reproduction.js';
import { parseHex } from '../botany/mesh.js';
import * as foliage from './kitchen_leaves.js';
import * as harvest from './kitchen_harvest.js';
import * as food from './harvest.js';
import * as blades from './harvest_leaves.js';
import { add, sub, mul, max, min, sum, or, range } from '../lambda/core.js';

const TURN = 2.39996323;
const UP = [0.0, 1.0, 0.0];
const rgb = (value) => parseHex(value).slice(0, 3);

function stem(s, points, w, tip) {
  const n = points.length - 1;
  return g.stalk(points, range(0, n).map((i) => w + ((tip - w) * i) / n), w > 4 ? 9 : 5, p.mix(s.rib, s.green, 0.39), s.green);
}
function site(s, base, at, a, pitch, axis, sex, k, size = 1.0) {
  const r = max(0.18, min(4.8, s.diameter * 0.036 + s.r * 0.034));
  const bend = axis > 2.0 ? 0.27 : 0.049;
  const h = Math.sqrt(sum(sub(at, base).map((x) => x ** 2)));
  return {
    at, a, pitch, axis, sex, size: size * (0.84 + 0.22 * g.random(k + 12)), key: k,
    stalk: stem(s, range(0, 5).map((j) => {
      const t = j / 5;
      return add(p.mix(base, at, t), mul(UP, h * bend * Math.sin(3.14159 * t)));
    }), r * 1.19, r),
  };
}
function cluster(s, base, a, k) {
  const f = s.flower, globe = f === 'globe', umbel = f === 'umbel';
  const n = globe ? (s.form === 'chives' ? 27 : 71) : umbel ? or(s.umbellets, 11) : f === 'lip' ? 13
    : ['cluster', 'grass'].includes(f) ? 11 : f === 'cross' ? 9 : f === 'button' ? 8 : f === 'cup' ? 8 : 1;
  const rise = globe || umbel || f === 'thistle' || f === 'ray' ? 0 : f === 'lip' ? 22 : f === 'button' ? 67 : 122;
  const width = globe ? 32 : umbel ? 11 : ['button', 'cluster', 'lip', 'grass'].includes(f) ? 7 : f === 'cup' ? 34 : 26;
  const points = range(0, n).map((i) => {
    const u = i / n;
    return add(base, g.radial(a, 0.12 * rise * u * u, rise * u));
  });
  const line = rise > 0 ? [stem(s, points, 1.56, 0.51)] : [];
  const sites = range(0, n - 1).map((i) => {
    const u = (i + 0.5) / n, angle = a + i * TURN;
    const sex = f === 'cup' ? (i < 2 ? 'female' : 'male') : or(s.sex, 'bisexual');
    const radius = globe && s.form !== 'chives' ? 2 * Math.sqrt(u * (1 - u)) : umbel || globe ? Math.sqrt(u) : 1 - 0.53 * u;
    const y = globe && s.form !== 'chives' ? 1.26 - 1.77 * u : globe || umbel ? 1.14 - 0.39 * u : 0.69;
    const pitch = f === 'thistle' ? 0.08 : globe ? (s.form === 'chives' ? u * 0.94 : 2.22 * u) : umbel ? 0.77 * u : 0.75 + 0.53 * (1 - u);
    const pt = add(points[i], g.radial(angle, f === 'thistle' ? 0 : width * radius, width * y));
    return site(s, points[i], pt, angle, pitch, f === 'cross' ? 0.37 + 0.63 * (1 - u) : pitch, sex, k + 19 * i);
  });
  return { sites, stems: line };
}
// Cultivated carrots bolt in their second season. Secondary umbels
// rise from leaf axils. The rays curl inward as the seed head dries.
function carrot_bolt(s, base) {
  const lift = 0.29 + 0.71 * min(1.0, s.bloomStage / 72);
  const curl = life.progress(s) * 0.69 + 0.31 * s.dry;
  const axis = range(0, 12).map((j) => {
    const t = j / 12;
    return add(base, g.radial(s.seed, 57 * t * t + 14 * Math.sin(7 * t), 679 * t * lift));
  });
  const nodes = [4, 6, 8, 10].map((i) => foliage.node(s, axis[i], s.seed + TURN * i, 0.64, 0.74 - i * 0.044, s.seed + 21 * i));
  const shoots = range(0, 2).map((i) => {
    const j = 4 + 2 * i, a = s.seed + TURN * j, root = axis[j];
    const end = i === 0 ? axis[12] : add(root, g.radial(a, 211 - 14 * i, (208 - 38 * i) * lift));
    return {
      tip: end, stems: i === 0 ? [stem(s, axis, 5.1, 2.4)]
        : [stem(s, [root, add(p.mix(root, end, 0.55), g.radial(a, 29, -13)), end], 2.64, 1.51)],
    };
  });
  const rays = [];
  shoots.forEach((shoot, i) => {
    for (let j = 0; j <= (i === 0 ? 20 : 8); j++) {
      const main = i === 0;
      const n = main ? 21 : 9, a = (j + 4 * i) * TURN + s.seed, t = (j + 0.5) / n;
      const w = main ? 54 : 32, radius = w * Math.sqrt(t), k = s.seed + 31 * j + i * 741;
      const rise = w * (0.88 - 0.24 * t + 0.39 * curl * t);
      const end = add(shoot.tip, g.radial(a, radius * (1 - 0.59 * curl), rise));
      const mid = add(shoot.tip, g.radial(a, radius * (0.63 + 0.12 * curl), rise * 0.46));
      const head = cluster({ ...s, umbellets: main ? 16 : 11 }, end, a, k);
      rays.push({ stem: stem(s, [shoot.tip, mid, end], 0.83, 0.59), sites: head.sites });
    }
  });
  const bracts = [];
  shoots.forEach((shoot, i) => {
    for (let j = 0; j <= 10; j++) {
      const a = j * TURN, w = i === 0 ? 32 : 21;
      bracts.push(b.blade(shoot.tip, a, w, 3.1, -0.46 + 0.36 * Math.sin(j), -0.21, s.green, s.rib, 0.74, 0.08, 6));
    }
  });
  return {
    nodes, stems: [...shoots.flatMap((q) => q.stems), ...bracts, ...rays.map((q) => q.stem)],
    sites: rays.flatMap((q) => q.sites),
  };
}
function bolt(s, base) {
  const f = s.flower;
  const length = f === 'thistle' ? 665 : s.shoot === 'bulb' ? 747 : f === 'grass' ? 1320
    : f === 'umbel' ? 810 : s.shoot === 'cane' ? 107 : s.shoot === 'herb' || s.shoot === 'mat' ? 79 : 522;
  const h = f === 'thistle' ? length : length * (0.28 + 0.72 * min(1.0, s.bloomStage / 60));
  const w = f === 'thistle' ? 15 : s.shoot === 'mat' || s.shoot === 'herb' ? 1.74 : f === 'umbel' ? 7 : 4.2;
  const n = ['thistle', 'globe'].includes(f) || ['herb', 'mat'].includes(s.shoot) ? 1 : f === 'umbel' ? 11 : f === 'grass' ? 9 : 4;
  const verts = range(0, 12).map((i) => {
    const t = i / 12;
    return add(base, g.radial(s.seed, 0.083 * h * t * t + 0.022 * h * Math.sin(6 * t), t * h));
  });
  const shoots = range(0, n - 1).map((j) => {
    const a = j * TURN + s.seed, t = (j + 0.12) / n;
    const pt = f === 'umbel' || n === 1 ? verts[12] : verts[12 - Math.trunc(6 * t)];
    const span = f === 'umbel' ? 66 : f === 'grass' ? 148 : 119;
    const tip = n === 1 ? pt : add(pt, g.radial(a, span * Math.sqrt(t), span * (1.23 - 0.67 * t)));
    const head = cluster(s, tip, a, s.seed + 811 * j);
    return {
      stems: [...(n === 1 ? [] : [stem(s, [pt, sub(mul(add(pt, tip), 0.5), mul(UP, 9)), tip], f === 'umbel' ? 0.92 : 1.94, 0.63)]), ...head.stems],
      sites: head.sites,
    };
  });
  return { stems: [stem(s, verts, w, 0.49 * w), ...shoots.flatMap((v) => v.stems)], sites: shoots.flatMap((v) => v.sites) };
}
function leafy(s) {
  const f = s.form, h = s.shoot, n = s.branches;
  const cane = h === 'cane', curd = ['broccoli', 'cauliflower'].includes(f);
  const height = f === 'sprouts' ? 719 : f === 'okra' ? 897 : f === 'cassava' ? 1310 : f === 'kohlrabi' ? 158
    : curd ? 266 : ['kale', 'collards'].includes(f) ? s.nominal * 432 : cane ? s.nominal * 665 : h === 'head' ? 48 : 22;
  const points = range(0, n).map((i) => {
    const t = i / n;
    return g.radial(s.seed, 0.038 * height * Math.sin(t * 3.17), height * (f === 'cassava' ? (i === 0 ? 0 : 0.31 + 0.69 * t) : t));
  });
  const nodes = range(1, n).map((i) => {
    const k = s.seed + 41 * i, a = i * TURN + s.seed * 0.092 + 0.25 * g.random(k);
    const t = i / n;
    const rise = h === 'head' ? 0.36 + 1.09 * t : curd ? 0.26 + 1.04 * t : ['kale', 'collards'].includes(f) ? 0.47 + 0.83 * t
      : ['choy', 'gailan'].includes(f) ? 0.36 + 0.74 * t : cane ? 0.09 + 0.88 * t * t
      : ['celery', 'celeriac', 'fennel', 'bok'].includes(f) ? 0.69 + 0.78 * t : f === 'carrot' ? 0.55 + 0.91 * t : 0.29 + 1.09 * t;
    const scale = (f === 'okra' ? 1.39 : ['kale', 'collards', 'mustard', 'bok', 'choy', 'gailan', 'sprouts'].includes(f) ? 1.22 : f === 'carrot' ? 0.84 + 0.31 * t : 1.0)
      * (0.91 + 0.19 * g.random(k + 1)) * (1 - (h === 'head' ? 0.37 : 0.44) * t ** 3);
    return foliage.node(s, points[i], a, rise + 0.21 * (g.random(k + 19) - 0.5) - 0.24 * s.dry, scale, k);
  });
  const flowering = s.bloomStage > 0 || f === 'artichoke';
  const head = f === 'okra' ? {
    stems: [], sites: range(4, n).map((i) => {
      const a = i * TURN + 0.71, at = add(points[i], g.radial(a, 38, 29));
      return site(s, points[i], at, a, 1.1, 0.44, 'bisexual', s.seed + i, 1.38 - (0.79 * i) / n);
    }),
  }
    : flowering && f === 'carrot' ? carrot_bolt(s, points[n])
    : flowering ? bolt(s, points[n]) : { sites: [], stems: [] };
  const w = f === 'sprouts' ? 18 : cane || curd ? 13 : 7;
  return {
    nodes: [...nodes, ...or(head.nodes, [])], stems: [stem(s, points, w, w * 0.53), ...head.stems], sites: head.sites,
    extra: [...(f === 'carrot' ? [food.carrot(s)] : harvest.storage(s, [p.ZERO])),
      ...(f === 'sprouts' ? [harvest.sprouts(s, points)] : curd && s.bloomStage < 38 ? harvest.curd(s, points[n]) : [])],
  };
}
function clump(s) {
  const f = s.form;
  const count = f === 'garlic' ? 1 : s.shoot === 'tussock' ? s.branches : 5;
  const roots = range(0, count - 1).map((i) =>
    g.radial(i * TURN, (f === 'shallot' ? 26 : f === 'lemongrass' ? 44 : 19) * Math.sqrt(i), 0));
  const nodes = [];
  for (let i = 0; i <= count - 1; i++)
    for (let j = 0; j <= s.branches - 1; j++) {
      const k = s.seed + 391 * i + 11 * j;
      const t = j / s.branches, a = i * TURN + (f === 'garlic' ? j * 3.14 : j * TURN) + 0.22 * Math.sin(k);
      const rise = f === 'lemongrass' ? 0.64 + 0.81 * t : ['scallion', 'shallot'].includes(f) ? 1.09 + 0.44 * t : 0.72 + 0.76 * t;
      const scale = (0.86 + 0.22 * g.random(k)) * (1 - 0.23 * t * t);
      nodes.push(foliage.node(s, roots[i], a, rise, scale, k));
    }
  const head = s.bloomStage > 0 ? bolt(s, p.ZERO) : { stems: [], sites: [] };
  return { nodes, stems: head.stems, sites: head.sites, extra: harvest.storage(s, roots) };
}
function axils(s, path, i) {
  const f = s.form, n = path.length - 1;
  const gourd = s.flower === 'squash', pea = s.flower === 'pea', trailing = s.shoot === 'trail';
  const count = gourd ? 1 : ['yard', 'fava', 'lima'].includes(f) ? 2 : f === 'mung' ? 4 : 1;
  const start = f === 'yard' ? 6 : pea || gourd ? 4 : 2;
  const set = n < 10 ? n - 2 : 6 + Math.trunc(6 * g.random(s.seed + i * 41));
  const out = [];
  for (let j = start; j <= n; j++)
    for (let m = 0; m <= count - 1; m++) {
      if (!((!['chili', 'tomatillo'].includes(f) || (i + j) % 2 === 0) && (!pea || j % 2 === 0) && (f !== 'sweet' || j % 3 === 0))) continue;
      const k = s.seed + i * 971 + j * 47 + m * 17;
      const a = i * TURN + j * 2.41 + 0.31 * m + 0.42 * g.random(k);
      const sex = gourd ? (j === set ? 'female' : 'male') : 'bisexual';
      const offset = gourd ? 127 : pea ? 84 : f === 'sweet' ? 113 : 57;
      const rise = trailing && sex === 'female' ? s.r - path[j][1] + 6 : sex === 'male' || f === 'sweet' ? 75 : 13 + 23 * Math.sin(k) + 23 * m;
      const at = add(path[j], g.radial(a, offset * (1 + 0.21 * m), rise));
      const pitch = f === 'chili' || f === 'tomatillo' ? 2.28 : gourd || f === 'sweet' ? 0.84 : 1.09;
      const axis = trailing && gourd ? 1.57 : f === 'sweet' ? 0.78 : f === 'mung' ? 2.29 : 2.75 + 0.31 * g.random(k) - 0.27 * m;
      out.push(site(s, path[j], at, a, pitch, axis, sex, k, ['chili', 'tomatillo'].includes(f) ? 1.23 - (0.55 * j) / n : 1.0));
    }
  return out;
}
// Short lateral shoots fill the gaps between the main climbing axes.
// Take their direction from the local node, with one leaf per new ring.
function laterals(s, path, k, a) {
  const vine = s.shoot === 'vine', pepper = ['chili', 'tomatillo'].includes(s.form);
  const n = path.length - 1;
  const count = s.form === 'tarragon' ? 6 : pepper || s.form === 'bitter' ? 4 : vine ? 3 : 2;
  return range(0, count - 1).map((i) => {
    const key = k + 69 * i;
    const j = 1 + Math.trunc(((i + 0.41) * (n - 1)) / count), angle = a + j * TURN + 1.4;
    const w = (vine ? 209 : pepper ? 104 : 81) * (0.83 + 0.45 * g.random(key));
    const points = range(0, 3).map((m) => {
      const t = m / 3;
      return add(path[j], g.radial(angle + 0.41 * t, w * t, w * (0.28 * t + 0.64 * t * t)));
    });
    return {
      stem: stem(s, points, 1.54, 0.64), nodes: range(1, 3).map((m) => {
        const r = key + 19 * m;
        return foliage.node(s, points[m], angle + (m === 1 ? -1.02 : m === 2 ? 1.47 : 0.16),
          0.41 + 0.46 * Math.sin(r), (vine ? 1.19 : 1.01) * (1 - 0.103 * m), r);
      }),
    };
  });
}
function shoot(s, i) {
  const vine = s.shoot === 'vine', trail = s.shoot === 'trail', herb = s.shoot === 'herb', mat = s.shoot === 'mat';
  const n = vine ? 12 : trail ? 8 : herb ? 11 : 7;
  const k = s.seed + 101 * i, a = i * TURN + 0.13 * g.random(k);
  const radius = s.span * 1000 * (vine ? 0.24 : trail ? 0.43 : 0.29) * Math.sqrt((i + 0.38) / s.branches);
  const h = s.nominal * 1000 * (0.89 + 0.1 * g.random(k + 2)) * (1 - ((vine || trail ? 0.11 : 0.27) * i) / s.branches);
  const path = range(0, n).map((j) => {
    const t = j / n, bend = Math.sin(3.14 * t);
    const v = trail ? 12 + 19 * Math.sin(t * 6) ** 2 : mat ? 78 * t * t : h * t;
    const swing = vine ? 0.71 * t : trail ? 0.37 * Math.sin(4 * t) : 0.24 * bend;
    return add(g.radial(a + swing, radius * t * (1 + 0.38 * bend), v), g.radial(a + 1.57, (vine ? 36 : 8) * Math.sin(15 * t), 0));
  });
  const sides = s.form === 'oregano' ? [0, 1] : [0];
  const nodes = [];
  for (let j = 1; j <= n; j++)
    for (const m of sides) {
      const t = j / n, key = k + 69 * j + m;
      const angle = a + j * TURN + 3.14 * m + 0.29 * Math.sin(key);
      const size = (vine ? 1.32 : s.form === 'pigeon' ? 1.25 : 1.0) * (0.87 + 0.28 * g.random(key)) * (1 - 0.39 * t ** 4);
      nodes.push(foliage.node(s, path[j], angle, (trail ? 0.65 : vine ? 0.52 : herb ? 0.49 : 0.23) + 0.29 * Math.sin(key + 11) - 0.24 * s.dry, size, key));
    }
  const lateral = vine || herb || ['chili', 'tomatillo', 'pigeon', 'fava'].includes(s.form) ? laterals(s, path, k, a) : [];
  const w = trail ? 5 : herb || mat ? 1.83 : 3.4;
  const head = herb || mat ? bolt({ ...s, seed: k }, path[n]) : { stems: [], sites: axils(s, path, i) };
  return {
    stems: [stem(s, path, w, 0.39 * w), ...head.stems, ...lateral.map((v) => v.stem),
      ...(s.flower === 'squash' || s.form === 'snow' ? range(2, n).map((j) => foliage.tendril(path[j], j * TURN, 106)) : [])],
    nodes: [...nodes, ...lateral.flatMap((v) => v.nodes)], sites: head.sites,
  };
}
function branches(s) {
  const shoots = range(0, s.branches - 1).map((i) => shoot(s, i));
  return {
    stems: shoots.flatMap((x) => x.stems), nodes: shoots.flatMap((x) => x.nodes), sites: shoots.flatMap((x) => x.sites),
    extra: harvest.storage(s, [p.ZERO]),
  };
}
function asparagus(s) {
  const stalks = range(0, s.branches - 1).map((i) => {
    const a = i * TURN;
    return range(0, 11).map((j) => {
      const t = j / 11;
      return g.radial(a, 38 + 197 * t * t, 951 * t * (1 - 0.088 * i));
    });
  });
  const tips = [];
  stalks.forEach((path, i) => {
    for (let j = 3; j <= 11; j++) {
      const a = TURN * (i + j), pt = path[j], r = 208 - 13 * j;
      tips.push(range(0, 8).map((v) => {
        const t = v / 8;
        return add(pt, g.radial(a, r * t, r * t * (1.4 - 0.79 * t)));
      }));
    }
  });
  const sprays = g.merge(range(0, 6).map((j) => b.blade(p.ZERO, TURN * j, 22, 1.31, 0.46 + 0.15 * j, -0.21, s.green, s.rib, 0.71, 0.1, 4)));
  if (s.bloomStage === 0) return { nodes: [], stems: [], sites: [], extra: [harvest.spears(s)] };
  const sites = [];
  tips.forEach((path, i) => {
    const a = i * TURN;
    if (i % 2 === 0) sites.push(site(s, path[4], add(path[4], g.radial(a, 8, -9)), a, 2.63, 2.91, s.sex, s.seed + i));
  });
  const poses = [];
  tips.forEach((path, i) => {
    for (let j = 1; j <= 8; j++) poses.push(p.scaled(path[j], i * TURN, -1.13, 0.79 + 0.52 * g.random(i * 31 + j)));
  });
  return {
    nodes: [], stems: [...stalks.map((path) => stem(s, path, 5, 1.26)), ...tips.map((path) => stem(s, path, 1.43, 0.42))],
    sites, extra: [p.group('leaf-cladodes', sprays, poses)],
  };
}
export function model(recipe, sp) {
  const data = sp.specimen, dry = life.dry(recipe);
  const revised = ['carrot', 'peanut', 'soy', 'dasheen'].includes(data.form);
  const density = recipe.variant === 'sparse' ? 0.56 : recipe.variant === 'young' ? 0.69 : 1.0;
  const count = revised ? max(1, Math.trunc(Math.floor(recipe.branches * density * or(recipe.density, 1) + 0.5))) : recipe.branches;
  const s = {
    ...data, ...recipe, branches: count, id: data.form, nominal: sp.height, woody: true, dry,
    opening: min(1.0, recipe.bloomStage / 100),
    green: p.mix(rgb(recipe.leaf), [0.48, 0.32, 0.12], 0.72 * dry),
    rib: rgb(data.rib), color: rgb(recipe.tips), petal: rgb(data.petal),
  };
  const shape = s.form === 'dasheen' ? food.taro(s) : ['soy', 'peanut'].includes(s.form) ? food.legumes(s)
    : ['rosette', 'head', 'root', 'brassica', 'cane'].includes(s.shoot) ? leafy(s)
    : ['tussock', 'bulb'].includes(s.shoot) ? clump(s) : s.shoot === 'plume' ? asparagus(s) : branches(s);
  const sites = shape.sites.filter(() => s.bloomStage > 0 || s.form === 'artichoke');
  const stems = [...shape.stems, ...shape.nodes.map((node) => node.stem),
    ...sites.filter((u) => s.bloomStage <= 100 || life.fertile(u.sex)).map((u) => u.stalk)];
  const stem_groups = stems.length > 0 ? [p.single('stem', g.merge(stems))] : [];
  // Keep the carrot root at the start of the draw, including after sampling.
  return {
    settings: s, groups: [...(s.form === 'carrot' ? [...shape.extra, ...stem_groups] : [...stem_groups, ...shape.extra]),
      ...(revised ? blades.groups(s, shape.nodes) : foliage.groups(s, shape.nodes)),
      ...flowers.groups(s.form === 'carrot' ? { ...s, color: [0.63, 0.51, 0.28] } : s, sites)],
  };
}
export function geometry(recipe, sp) {
  // Original crop recipes specify spread in metres. The gridded
  // conversion expects a multiplier relative to the species span.
  const settings = sp.profile != null ? { ...recipe, spread: recipe.spread / sp.specimen.span } : recipe;
  return bridge.geometry(model(recipe, sp), settings, {});
}
