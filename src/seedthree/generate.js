// Mirrors PolyWorld's plant/seedthree.ls. Lengths in metres. The seed includes the
// source species name and independent streams for every placement pass.
import { defaultParams, generateSkeleton } from './weber-penn.js';
import { buildBranchGeometry } from './branch-mesh.js';
import { generateDichotomous, stemFoliageView } from './dichotomous.js';
import { buildFoliage, buildAccentCards, keepSpraySubset } from './leaf-cards.js';
import { buildFruits } from './fruit.js';
import { Rng } from './rng.js';
import { BufferGeometry, BufferAttribute, unzlibSync } from './vendor.js';
import { placed_bounds } from '../plant/specimen.js';
import fruit from '../../data/seedthree/fruits.json' with { type: 'json' };
import textures from '../../data/seedthree/textures.json' with { type: 'json' };

const cache = new Map();
function maps(file) {
  if (cache.has(file)) return cache.get(file);
  const size = textures.size, n = 4 * size * size;
  const data = unzlibSync(Uint8Array.from(atob(textures.maps[file]), c => c.charCodeAt(0)));
  const orm = new Uint8Array(n);
  for (let i = 0; i < n; i += 4) {
    orm[i] = orm[i + 3] = 255;
    orm[i + 1] = data[2 * n + i / 4];
  }
  const result = { size, albedo: data.subarray(0, n), normal: data.subarray(n, n * 2), orm };
  cache.set(file, result);
  return result;
}
const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function group(kind, geo, matrices, file, mask = false) {
  const { position, normal, uv } = geo.attributes;
  return { kind, matrices, material: { maps: maps(file), mask, cutoff: .43, encoding: 'linear', transmission: mask ? .28 : 0, roughness: .8 },
    mesh: { positions: position.array, normals: normal.array, colors: new Float32Array(position.array.length).fill(1),
      uvs: uv.array, indices: geo.index.array } };
}
function poses(mesh, stride = 1) {
  const data = mesh.instanceMatrix.array;
  return Array.from({ length: Math.ceil(mesh.count / stride) }, (_, i) => {
    const j = i * stride * 16;
    return Array.from(data.subarray(j, j + 16));
  });
}
function controls(sp, plant) {
  const p = {};
  for (const c of sp.controls) {
    const v = plant[c.key] ?? c.value;
    if (v !== c.value && (!Number.isFinite(v) || v < c.min || v > c.max || (c.step === 1 && !Number.isInteger(v))))
      throw Error('Invalid SeedThree setting ' + c.key);
    p[c.key] = v;
  }
  if (sp.id === 'blackbrush') p.forkGenerations = Math.min(p.forkGenerations, p.stems > 8 ? 5 : 6);
  return p;
}
function broadleaf(sp, p, seed, level) {
  const cfg = { ...defaultParams(), ...sp.params };
  const set = (key, value) => { cfg[key] = [...cfg[key]]; cfg[key][1] = value; };
  set('branches', p.branchDensity);
  set('downAngle', p.branchAngle);
  set('curveV', p.gnarliness);
  Object.assign(cfg, { scale: p.height, levels: p.levels, shape: p.crownShape, baseSplits: p.trunks - 1, ratio: cfg.ratio * p.trunkThickness });
  const { stems } = generateSkeleton(cfg, new Rng(seed));
  const tips = stems.filter(s => s.level === cfg.levels - 1);
  // Keep the crown's highest tips when dropping slender terminal twigs.
  let wood = stems;
  if (level === 2 && !sp.preserveLod2Tips && cfg.levels > 1) {
    const heights = tips.map(s => s.points[0].y).sort((a, b) => a - b);
    const cap = heights[Math.floor(heights.length * .8)];
    const drop = new Set(tips.filter(s => s.points[0].y <= cap).sort((a, b) => a.radii[0] - b.radii[0]).slice(0, Math.floor(tips.length * .35)));
    wood = stems.filter(s => !drop.has(s));
  }
  const geometry = buildBranchGeometry(wood, { tileWorldSize: sp.tileWorldSize ?? 1.5, radialScale: [1, .75, .5][level], ringStride: level + 1 });
  const cfgLeaf = { downAngle: 52, startFrac: .1, sizeVar: .3, ...sp.foliage, leavesPerBranch: p.leavesPerBranch, size: p.leafSize };
  const leaves = buildFoliage(tips, cfgLeaf, new Rng(seed + ':foliage0'));
  const groups = [group('wood', geometry, [identity], sp.bark)];
  if (leaves) groups.push(group('foliage', leaves.geometry, poses(leaves, 2 ** level), sp.leaf, true));
  if (p.flowers) {
    const cfg = { ...sp.foliage, accents: sp.foliage.accents.map(a => ({ ...a, enabled: true })) };
    for (const g of buildAccentCards(tips, cfg, new Rng(seed + ':accents' + (level ? 1 : 0))))
      groups.push(group('foliage', g.geometry, poses(g), sp.leaf, true));
  }
  if (sp.fruit) {
    const q = fruit[sp.fruit.mesh], geo = new BufferGeometry();
    for (const [name, source, dim] of [['position', q.positions, 3], ['normal', q.normals, 3], ['uv', q.uvs, 2]])
      geo.setAttribute(name, new BufferAttribute(Float32Array.from(source), dim));
    geo.setIndex(q.indices);
    geo.computeBoundingBox();
    const g = buildFruits(tips, sp.fruit, new Rng(seed + ':fruit0'), geo, undefined, stems);
    if (g) groups.push(group('fruit', geo, poses(g), sp.fruit.mesh.replace('.glb', '_color.png')));
  }
  return groups;
}
function shrub(sp, p, seed, level) {
  const cfg = { ...sp.params, ...p, trunks: p.stems, trunkSplayDeg: p.stemSplay, tileWorldSize: sp.tileWorldSize,
    tipClearance: p.spraySize * .9, radialSegs: [sp.params.radialSegs, 4, 3][level],
    ringMaxSpacing: [0, .5, .9][level], ringKeepAngle: [0, 18, 26][level] };
  const { stems, geometry } = generateDichotomous(cfg, new Rng(seed));
  const tips = stems.filter(s => s.terminal), parents = stems.filter(s => s.children.some(c => c.terminal));
  const cards = [], matrices = [];
  for (const [branches, suffix, count] of [[tips, ':sprays0', p.sprayCount], [parents, ':psprays0', Math.max(1, Math.round(p.sprayCount * sp.foliage.parentSprays))]]) {
    const config = { ...sp.foliage, mode: 'clusters', clusterSize: p.spraySize, clustersPerBranch: count };
    const mesh = buildFoliage(branches.map(stem => stemFoliageView(stem, cfg)), config, new Rng(seed + suffix));
    if (mesh) {
      if (level === 2) keepSpraySubset(mesh, Math.max(1, Math.round(count * .9)) / count);
      matrices.push(...poses(mesh));
      cards.push(mesh.geometry);
    }
  }
  return [group('wood', geometry, [identity], sp.bark), group('foliage', cards[0], matrices, sp.leaf, true)];
}
export function generate(sp, req, level = req.plant.level ?? 0) {
  if (req.version !== 1 || req.generator !== 'seedthree' || sp.generator !== 'seedthree' || ![0, 1, 2].includes(level))
    throw Error('Expected a SeedThree v1 recipe');
  const p = controls(sp, req.plant), seed = sp.name + ':' + p.seed, forked = sp.id === 'blackbrush';
  const groups = (forked ? shrub : broadleaf)(sp, p, seed, level);
  return { generator: 'seedthree', id: sp.id, species: sp.name, latin: sp.latin, kind: sp.kind, level,
    settings: { ...p, level, id: sp.id }, method: forked ? 'dichotomous' : 'weber-penn', metres_per_unit: 1,
    groups, request: req, bounds: placed_bounds(groups), leaves: groups[1]?.matrices.length ?? 0 };
}
