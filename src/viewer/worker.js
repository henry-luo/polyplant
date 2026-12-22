// Generates Plant models off the main thread. Meshes travel back as typed
// arrays: positions and normals in metres, linear vertex colours,
// column-major instance matrices, and each group's raw RGBA maps (row zero
// first).
import * as plant from '../plant.js';
import { meshLevel } from './levels.js';

const linear = (c) => {
  const x = c < 0 ? 0 : c > 1 ? 1 : c;
  return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
};
self.onmessage = (event) => {
  const { id, recipe } = event.data;
  try {
    const t0 = performance.now();
    const model = plant.generate(recipe);
    const transfer = [];
    const groups = model.groups.filter((g) => g.mesh.indices.length > 0 && g.matrices.length > 0).map((g) => {
      const m = g.mesh, mat = g.material ?? {};
      const positions = Float32Array.from(m.positions), normals = Float32Array.from(m.normals);
      const colors = new Float32Array(m.colors.length);
      const srgb = mat.encoding !== 'linear';
      for (let i = 0; i < colors.length; i++) colors[i] = srgb ? linear(m.colors[i]) : m.colors[i];
      // Plant swatches draw from the centre of their maps (plant/scene.ls).
      const uvs = !m.uvs ? null : mat.uvScale != null ? Float32Array.from(m.uvs, (u) => u * mat.uvScale + mat.uvOffset) : Float32Array.from(m.uvs);
      const indices = Uint32Array.from(m.indices);
      const matrices = new Float32Array(16 * g.matrices.length);
      g.matrices.forEach((matrix, i) => matrices.set(matrix, 16 * i));
      transfer.push(positions.buffer, normals.buffer, colors.buffer, indices.buffer, matrices.buffer);
      if (uvs) transfer.push(uvs.buffer);
      let material = mat;
      if (mat.maps != null) {
        const maps = { size: mat.maps.size };
        for (const k of ['albedo', 'normal', 'orm']) if (mat.maps[k] != null) {
          maps[k] = Uint8Array.from(mat.maps[k]);
          // ORM alpha stores relief height. A canvas premultiplies RGB by
          // alpha, erasing occlusion and roughness wherever height is zero.
          // glTF and MeshStandardMaterial only use the three colour channels.
          if (k === 'orm') for (let i = 3; i < maps[k].length; i += 4) maps[k][i] = 255;
          transfer.push(maps[k].buffer);
        }
        material = { ...mat, maps, mipmaps: null };
      }
      return { kind: g.kind, positions, normals, colors, uvs, indices, matrices, material };
    });
    const levels = [groups];
    if (groups.length && model.method !== 'cards') {
      for (const level of [1, 2]) {
        const reduced = meshLevel(model, groups, level);
        for (const g of reduced) for (const buffer of Object.values(g)) transfer.push(buffer.buffer);
        levels.push(reduced);
      }
    }
    const ms = performance.now() - t0;
    self.postMessage({ id, ok: true, ms, groups, levels, bounds: model.bounds, triangles: model.triangles,
      generator: model.generator, settings: model.settings, metres: model.metres_per_unit, method: model.method }, transfer);
  } catch (error) {
    self.postMessage({ id, ok: false, error: String(error?.message ?? error).replace(/^Error: /, '') });
  }
};
