// Display meshes from Plant's detail.ls and levels.ls. Work on the packed
// L0 buffers so each level uses the same colours, atlas and placements.
import { layouts } from '../plant/detail.js';
import { budget } from '../plant/grid_distance.js';
import { CLOSE_ONLY, KEEP_WIDTH } from '../botany/brush.js';

// Rows and columns count quads. Keep both edges, including the seam of
// a closed tube. Never sample across a boundary between two organs.
function sample(mesh, plans) {
  let vertices = 0, triangles = 0;
  for (const b of plans) {
    vertices += (b.h + 1) * (b.w + 1);
    triangles += 2 * b.h * b.w + (b.tip ? b.w - 2 : 0);
  }
  const positions = new Float32Array(3 * vertices), normals = new Float32Array(3 * vertices);
  const colors = new Float32Array(3 * vertices), uvs = new Float32Array(2 * vertices);
  const indices = new Uint32Array(3 * triangles);
  let vertex = 0, index = 0;
  for (const b of plans) {
    const { start, rows, cols, h, w } = b;
    for (let y = 0; y <= h; y++) {
      const row = start + Math.round(y * rows / h) * (cols + 1);
      const first = vertex;
      for (let x = 0; x <= w; x++, vertex++) {
        const id = row + Math.round(x * cols / w);
        for (let k = 0; k < 3; k++) {
          let p = mesh.positions[3 * id + k];
          if (b.scale) {
            const pivot = mesh.positions[3 * (start + Math.floor(cols / 2)) + k];
            p = pivot + (p - pivot) * b.scale;
            if (b.anchor) p += (b.anchor[k] - pivot) * (1 - 0.35 * y / h);
          }
          positions[3 * vertex + k] = p;
          normals[3 * vertex + k] = mesh.normals[3 * id + k];
          colors[3 * vertex + k] = mesh.colors[3 * id + k];
        }
        uvs[2 * vertex] = mesh.uvs[2 * id];
        uvs[2 * vertex + 1] = mesh.uvs[2 * id + 1];
        if (x < w && y < h) {
          const a = vertex, next = a + w + 1;
          indices[index++] = a; indices[index++] = b.level === 4 ? next : a + 1; indices[index++] = next + 1;
          indices[index++] = a; indices[index++] = next + 1; indices[index++] = b.level === 4 ? a + 1 : next;
        }
      }
      // Compensate for width lost when curved margins become chords.
      if (b.gain) for (let k = 0; k < 3; k++) {
        let center = 0;
        if (b.tube) {
          for (let j = 0; j < w; j++) center += positions[3 * (first + j) + k] / w;
        } else center = (positions[3 * first + k] + positions[3 * (first + w) + k]) / 2;
        for (let j = 0; j <= w; j++) {
          const i = 3 * (first + j) + k;
          positions[i] = center + (positions[i] - center) * b.gain;
        }
      }
    }
    const rim = vertex - w - 1;
    if (b.tip) for (let i = 1; i < w - 1; i++) {
      indices[index++] = rim; indices[index++] = rim + i; indices[index++] = rim + i + 1;
    }
  }
  return { positions, normals, colors, uvs, indices };
}

function patches(grids, step, far) {
  const plans = [], sampling = far ? 0.7 : 1;
  let offset = 0;
  for (let i = 0; i < grids.length; i += 3) {
    const rows = grids[i], cols = grids[i + 1], flags = grids[i + 2], start = offset;
    offset += (rows + 1) * (cols + 1);
    if (flags & CLOSE_ONLY || (far && flags & 4096)) continue;
    const tube = flags & 8192, ribs = (flags >> 15) & 63;
    const low = Math.max(2, Math.round(((flags >> 6) & 63) * sampling));
    const sides = Math.max(tube ? 3 : 1, Math.floor((flags & 63) * sampling));
    const h = Math.min(rows, Math.max(low, Math.round(rows * step)));
    const w = Math.min(cols, ribs ? ribs * (far ? 1 : 2) : Math.max(sides, Math.round(cols * step)));
    const gain = !(flags & KEEP_WIDTH) ? 0 : tube ? 1 + (far ? 0.16 : 0.064) + 2.25 / (w * w) : 1 + 2.5 / (h * h);
    plans.push({ start, rows, cols, h, w, gain, tube });
  }
  return plans;
}

function branches(model, step, far) {
  const grids = layouts(model.structure).filter((b) => !far || b.level < 3 || b.host);
  for (const b of grids) {
    const low = b.level === 0 ? (far ? 5 : 9) : b.level === 1 ?
      (model.species.startsWith('Polylepis') ? 6 : far ? 2 : 3) : 1;
    const sides = b.level === 0 ? (far ? 5 : 8) : b.level === 1 && !far ? 5 : 3;
    b.h = Math.min(b.rows, Math.max(low, Math.round(b.rows * step)));
    b.w = Math.min(b.cols, Math.max(sides, Math.round(b.cols * step)));
    if (b.root && model.settings.surfaceRoots > 0) {
      b.h = b.level === 1 ? Math.max(6, b.h + b.h % 2) : Math.max(3, b.h);
      b.w = Math.max(4, b.w - b.w % 2);
    }
  }
  return grids;
}

// Sample the centre of the surviving branch at the original shoot station.
// When a twig disappears at L2 its parent takes over the attachment.
function support(points, paths, s, slot) {
  const id = s.leafLinks[2 * slot], branch = paths.get(id);
  const b = branch ?? paths.get(s.rigLinks[3 * id]);
  if (!b) return null;
  const t = (branch ? s.leafLinks[2 * slot + 1] : s.rigLinks[3 * id + 1]) * b.h;
  const point = [0, 0, 0];
  for (let i = Math.floor(t); i <= Math.ceil(t); i++) {
    const row = b.start + Math.round(i * b.rows / b.h) * (b.cols + 1);
    const weight = (1 - Math.abs(t - i)) / b.cols;
    for (let j = 0; j < b.cols; j++) for (let k = 0; k < 3; k++) point[k] += points[3 * (row + j) + k] * weight;
  }
  return point;
}

function canopy(model, wood, grids, factor) {
  const s = model.structure, paths = s.anchorShoots ? new Map(grids.map((b) => [b.id, b])) : null;
  const keep = s.keepBlades || s.curvedFans ? 1 : Math.min(1, s.pairedLeaflets ? factor ** 0.27 * 1.65 :
    s.rosettes ? factor ** 0.34 * 1.12 : factor ** 0.65 * 1.3);
  const scale = Math.min(s.rosettes ? 1.24 : 2.52, keep ** -0.43);
  const close = model.settings.detail === 'closeup';
  const rows = s.curvedFans ? (close ? 8 : 5) : close ? 2 : 1, cols = s.curvedFans ? (close ? 96 : 48) : 2;
  const h = s.curvedFans ? Math.max(2, Math.round(rows * Math.sqrt(factor))) : 1;
  const w = s.curvedFans ? Math.max(6, Math.round(cols * Math.sqrt(factor))) : 1;
  const plans = [];
  for (let i = 0; i < model.leaves; i++) {
    const q = (s.pairedLeaflets ? Math.floor(i / 2) : i) * (s.rosettes ? 0.754877666 : 0.61803398875);
    if (q - Math.floor(q) >= keep) continue;
    const anchor = paths && support(wood.positions, paths, s, i);
    plans.push({ start: i * (rows + 1) * (cols + 1), rows, cols, h, w, anchor, scale });
  }
  return plans;
}

export function meshLevel(model, groups, level) {
  if (level === 0) return groups;
  const s = model.structure, factor = budget(level, false), step = Math.sqrt(factor), far = level === 2;
  const surfaces = s.surfaceGrids ?? s.patchGrids;
  if (surfaces) return [sample(groups[0], patches(surfaces, step, far))];
  const grids = branches(model, step, far);
  return groups.map((g) => sample(g, g.kind === 'wood' ? grids : canopy(model, groups[0], grids, factor)));
}
