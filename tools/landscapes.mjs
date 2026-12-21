// Pack Plant2's forest exports for static hosting. No dependencies in the viewer
// beyond three.js. See README for the native exporter and source directories.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js';

await MeshoptSimplifier.ready;

const [home, input] = process.argv.slice(2);
if (!home || !input) throw Error('Usage: node tools/landscapes.mjs HOMER_DIRECTORY EXPORT_DIRECTORY');
const out = fileURLToPath(new URL('../assets/scenes/', import.meta.url));
mkdirSync(out, { recursive: true });
const read = path => readFileSync(resolve(home, path));
const json = path => JSON.parse(read(path));
const flora = 'asset/models/homer-flora';
const labels = {
  cosmos: 'Cosmos', coneflower: 'Purple coneflower', 'botany-lupin': 'Lupin',
  'botany-queen-annes-lace': 'Queen Anne’s lace', 'botany-leucanthemum-vulgare': 'Oxeye daisy',
  hibiscus: 'Hibiscus', bougainvillea: 'Bougainvillea', lantana: 'Lantana',
  agapanthus: 'African lily', periwinkle: 'Periwinkle',
};
const glsl = ['display', 'light', 'leaf.frag', 'bark.frag', 'grass.vert', 'ground.frag', 'rind.frag',
  'lakeside_bloom.vert', 'lakeside_bloom.frag', 'lakeside_rock.frag', 'lakeside.frag',
  'lagoon_noise', 'lagoon_sky.frag', 'lagoon_flower.vert', 'lagoon_flower.frag', 'lagoon.frag', 'autumn.frag'];
const shaders = Object.fromEntries(glsl.map(k => [k, read('plant2/' + k + '.glsl').toString()]));
writeFileSync(join(out, 'shaders.json'), JSON.stringify(shaders, null, 2) + '\n');

// A length-prefixed JSON directory followed by four-byte aligned array views.
// The body is streamed through gzip once, including all texture and model data.
function pack(data) {
  const { plan, view, models, terrain } = data;
  const id = plan.config.layout;
  const blocks = [];
  let size = 0;
  function add(array) {
    assert(array.length);
    const bytes = Buffer.from(array.buffer, array.byteOffset, array.byteLength);
    const offset = size;
    blocks.push(bytes, Buffer.alloc((-bytes.length) & 3));
    size += (bytes.length + 3) & ~3;
    return { offset, length: array.length };
  }
  const png = uri => add(Buffer.from(uri.split(',')[1], 'base64'));
  const poses = a => add(Float32Array.from(a.flat()));
  const swatches = [], draws = [];
  function geometry(g, reduce = false) {
    const n = g.positions.length / 3;
    assert.equal(g.normals.length, 3 * n);
    assert(g.indices.every(i => i >= 0 && i < n));
    const index = n > 65535 ? Uint32Array : Uint16Array;
    const attributes = { position: g.positions, normal: g.normals, uv: g.uvs,
      plantTint: g.tint ?? g.colors, joint: g.joint, youngSkin: g.youngSkin };
    const indices = index.from(g.indices);
    const mesh = { index: add(indices), attributes: {} };
    // Keep the same vertices, normals and texture coordinates. The far
    // index buffer is used only below a screen-space error threshold.
    if (reduce && indices.length > 180) {
      const vertices = Float32Array.from(g.positions);
      const [far, error] = MeshoptSimplifier.simplify(indices, vertices, 3,
        3 * Math.floor(indices.length / 30), .009, ['Permissive']);
      if (far.length > 0 && far.length < .7 * indices.length) {
        mesh.far = add(far);
        mesh.error = error * MeshoptSimplifier.getScale(vertices, 3);
      }
    }
    for (const [key, a] of Object.entries(attributes)) {
      if (!a?.length) continue;
      const width = a.length / n;
      assert([1, 2, 3].includes(width) && a.every(Number.isFinite), key);
      const array = key === 'normal' ? Int8Array.from(a, x => Math.round(x * 127)) : Float32Array.from(a);
      mesh.attributes[key] = { ...add(array), width };
    }
    return mesh;
  }
  // Preserve Plant2's instance transforms, including tilted palms. Index each
  // shared mesh once even when the forest has many culling cells.
  for (const [i, model] of models.entries()) {
    const name = plan.models[i].species;
    const instances = poses(data.batches.filter(b => b.model === i).map(b => b.matrices));
    swatches.push([name, instances.length / 16]);
    for (const { kind, mesh, material, matrices } of model.groups) {
      assert.deepEqual(matrices, [[1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]]);
      assert.equal(material.encoding, 'linear');
      const maps = {};
      for (const [k, uri] of Object.entries(material.maps ?? {})) if (uri) maps[k] = png(uri);
      draws.push({ kind, name, mesh: geometry(mesh, true), instances, maps,
        transmission: material.transmission ?? 1, roughness: material.roughness ?? .82,
        mirror: id === 'lagoon' ? i < 4 : id === 'lakeside' && i < 5 });
    }
  }
  for (const [i, b] of plan.flowers.entries()) {
    const name = labels[b.id ?? b.slug];
    assert(name);
    swatches.push([name, b.poses.length]);
    if (b.slug) {
      const { projection: p, revision, profile } = json(flora + '/' + b.slug + '.json');
      const albedo = add(read([flora, revision, p.albedo].join('/')));
      draws.push({ name, kind: 'card', maps: { albedo }, center: p.center, span: p.span,
        cutoff: profile ? .12 : .24, instances: poses(b.poses) });
    } else {
      assert.equal(data.blooms[i].id, b.id);
      draws.push({ name, kind: 'flower', species: i, mesh: geometry(data.blooms[i], true),
        instances: poses(b.poses), mirror: true });
    }
  }
  if (data.fruit) draws.push({ kind: 'fruit', mesh: geometry(data.fruit), rind: data.fruit.rind,
    instances: poses(plan.coconuts), mirror: true });
  for (const g of [...data.grasses, ...data.waterPlants ?? []]) {
    draws.push({ kind: 'grass', name: g.kind, mesh: geometry(g.mesh, true), instances: poses(g.poses) });
  }
  for (const g of data.rocks ?? []) {
    const maps = {};
    for (const k of ['albedo', 'normal', 'orm']) maps[k] = add(read('rock/assets/' + g.number + '-' + k + '.webp'));
    draws.push({ kind: 'rock', name: g.kind, mesh: geometry(g.mesh, true), maps, instances: poses(g.poses) });
  }
  draws.push({ kind: 'ground', mesh: geometry(terrain), maps: data.contacts ? { rockContacts: png(data.contacts) } : {} });
  let hiker = null;
  if (id === 'lakeside') {
    const { model, clip, distances } = json('plant2/characters.json')['lakeside-hiker'];
    const levels = distances.map((_, i) => add(read(`asset/models/${model}.lod${i}.glb`)));
    hiker = { levels, clip, distances };
  }
  const header = Buffer.from(JSON.stringify({ id, site: plan.site, view, swatches, draws, hiker }));
  const prefix = Buffer.alloc(4);
  prefix.writeUInt32LE((header.length + 3) & ~3);
  const bytes = gzipSync(Buffer.concat([prefix, header, Buffer.alloc((-header.length) & 3, 32), ...blocks]));
  writeFileSync(join(out, id + '.bin'), bytes);
  console.log(id, draws.length, 'draw groups,', bytes.length, 'bytes');
}
for (const key of ['lagoon', 'lakeside', 'autumn_trail']) pack(JSON.parse(readFileSync(join(input, key + '.json'))));
