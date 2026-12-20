// JS mirror of tests/lambda/h_plant.ls: Plant presets by number, at full
// detail. Texture maps become {size, rgba} with row zero first, as
// tests/png.mjs decodes PolyWorld's PNGs. STAGE, if set, is the bloom stage.
import * as plant from '../../src/plant.js';

const image = (size, bytes) => ({ size, rgba: Array.from(bytes) });
const maps = (m) => (m == null ? null : Object.fromEntries(['albedo', 'normal', 'orm'].map((k) => [k, image(m.size, m[k])])));
const mesh = (b) => ({ positions: b.positions, normals: b.normals, colors: b.colors, uvs: b.uvs, indices: b.indices });
const slim = (m) => ({
  id: m.id, method: m.method, bounds: m.bounds, leaves: m.leaves,
  structure: {
    detail: m.structure.detail, patchGrids: m.structure.patchGrids, produce: m.structure.produce,
    rigLinks: m.structure.rigLinks, lodGrids: m.structure.lodGrids, tipCaps: m.structure.tipCaps,
    leafFrames: m.structure.leafFrames, leafLinks: m.structure.leafLinks, organs: m.structure.organs,
  },
  groups: m.groups.map((g) => ({
    kind: g.kind, matrices: g.matrices, material: g.material == null ? null : { ...g.material, maps: maps(g.material.maps), mipmaps: null }, mesh: mesh(g.mesh),
  })),
});
const ids = process.argv[2].split(',').map(Number);
const stage = process.env.STAGE == null ? null : Number(process.env.STAGE);
process.stdout.write(JSON.stringify(ids.map((id) => slim(plant.generate(plant.recipe(id, stage == null ? {} : { bloomStage: stage }))))));
