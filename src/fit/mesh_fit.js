// Port of home_flora/tools/mesh_fit.cpp. Batch query for indexed
// triangle meshes. Each instance has an ordered list of admissible local
// rotations/scales, supplied by the caller. Keep the first clear pose and
// insert its transformed triangles into the fixed set.
//
// The C++ helper searches trials in parallel lanes but always reports the
// lowest clear index, so this sequential search returns the same picks.
// The bounding volume hierarchy reproduces libc++'s nth_element so that
// leaf groupings, and hence near-contact decisions, match the native build.
//
// Search speedups. Each keeps every answer identical to the C++;
// tools/bench.mjs (model hashes) and tests/fit_check.mjs (native answers)
// check that after any change here. When porting a mesh_fit.cpp change,
// keep them in step with it. Since PolyWorld 9ee620d4 mesh_fit.cpp has the
// last-hit search, the plane skips and the per-pair plane terms as well;
// the others are JavaScript-only:
// - crosses() takes triangles as offsets into Float64Arrays and runs the two
//   plane axes on locals, so V8 never boxes doubles in the hot path.
// - A trial fails on its first collision, so the fitter looks where the
//   last ones were. The stem or neighbour hit last is tested first, and
//   quick() retries the last colliding triangle pair and the obstacle leaves
//   of recent collisions before any full search from the roots. A leaf pair
//   is compared exactly when the two leaf boxes overlap, whatever the order
//   of the search, so a pair found this way is one the full search finds.
// - leaves() skips each obstacle triangle whose plane has the whole
//   candidate leaf box beyond it by more than the tolerance plus a rounding
//   margin (reach()): crosses() would reject every pair at its second plane
//   test. The planes are cached per obstacle pose, and the test runs only
//   on obstacles where it often rejects (usePlanes()).
// - leaves() reads each candidate triangle's world vertices and first plane
//   terms from a per-pose cache (fill()), computed as crosses() computes
//   them, and skips a whole obstacle leaf when its box lies beyond that
//   plane by more than the tolerance plus a rounding margin.
// - intersect() walks node pairs with an explicit stack in the order of the
//   C++ recursion; leaves() tests one leaf pair.
// - A subtree whose padded box lies inside the joint radius is skipped:
//   leaves() would excuse every triangle in it.
// - Mesh.buildTree renumbers vertices in leaf order for memory locality;
//   Mesh.orig maps back for the wood insertion ranges.
// - With a lane pool (lanes.js), run() hands fit queries to several threads.
//   pass() shares each placement's trials between them and every lane takes
//   the lowest clear trial, as the C++ does with its own threads.
//   intersect() polls lanes.cancel to drop a trial above a clear one.
import { Vec, Box, Frame, Input } from './vec.js';
import * as leaf_fit from './leaf_fit.js';
import * as buffers from './mesh_buffers.js';
import * as lanes from './lanes.js';

const lesser = (a, b) => (b < a ? b : a);
const greater = (a, b) => (a < b ? b : a);

// ---- libc++ std::nth_element (branchy __sort3, selection sort below 8) ----
function sort3(x, y, z, less, swap) {
  if (!less(y, x)) {
    if (!less(z, y)) return false;
    swap(y, z);
    if (less(y, x)) swap(x, y);
    return true;
  }
  if (less(z, y)) { swap(x, z); return true; }
  swap(x, y);
  if (less(z, y)) swap(y, z);
  return true;
}
function selectionSort(first, last, less, swap) {
  for (const lm1 = last - 1; first !== lm1; ++first) {
    let m = first;
    for (let k = first + 1; k < last; k++) if (less(k, m)) m = k;
    if (m !== first) swap(first, m);
  }
}
export function nthElement(first, nth, last, less, swap) {
  for (;;) {
    if (nth === last) return;
    const len = last - first;
    if (len <= 1) return;
    if (len === 2) { if (less(last - 1, first)) swap(first, last - 1); return; }
    if (len === 3) { sort3(first, first + 1, last - 1, less, swap); return; }
    if (len <= 7) { selectionSort(first, last, less, swap); return; }
    let m = first + Math.trunc(len / 2);
    const lm1 = last - 1;
    let swaps = sort3(first, m, lm1, less, swap) ? 1 : 0;
    let i = first, j = lm1;
    if (!less(i, m)) {
      let guard = false;
      for (;;) {
        if (i === --j) break;
        if (less(j, m)) { guard = true; break; }
      }
      if (guard) { swap(i, j); ++swaps; } else {
        ++i; j = last;
        if (!less(first, --j)) {
          for (;;) {
            if (i === j) return;
            if (less(first, i)) { swap(i, j); ++swaps; ++i; break; }
            ++i;
          }
        }
        if (i === j) return;
        for (;;) {
          while (!less(first, i)) ++i;
          do { --j; } while (less(first, j));
          if (i >= j) break;
          swap(i, j); ++swaps; ++i;
        }
        if (nth < i) return;
        first = i;
        continue;
      }
    }
    ++i;
    if (i < j) {
      for (;;) {
        while (less(i, m)) ++i;
        do { --j; } while (!less(j, m));
        if (i >= j) break;
        swap(i, j); ++swaps;
        if (m === i) m = j;
        ++i;
      }
    }
    if (i !== m && less(m, i)) { swap(i, m); ++swaps; }
    if (nth === i) return;
    if (swaps === 0) {
      let sorted = false;
      if (nth < i) {
        j = m = first;
        for (;;) { if (++j === i) { sorted = true; break; } if (less(j, m)) break; m = j; }
      } else {
        j = m = i;
        for (;;) { if (++j === last) { sorted = true; break; } if (less(j, m)) break; m = j; }
      }
      if (sorted) return;
    }
    if (nth < i) last = i; else first = ++i;
  }
}

// ---- Separating axes for triangles including the coplanar case ----
// The same 17 axes and arithmetic as the native helper, in the same order.
// Triangles arrive as offsets into Float64Arrays: passing loose doubles to
// a call V8 does not inline boxes each one, which used to dominate fitting.
// The two plane axes reject most pairs, so they run on locals. The edge
// axes read the relative vectors from W:
//   B 0, C 3, D 6, E 9, F 12, n 15, m 18, e1 21, e2 24, e3 27, g 30.
const W = new Float64Array(33);
// apart(W[o..o+2]): min3/max3/greater written out as in the native helper.
function apartAt(o) {
  const nx = W[o], ny = W[o + 1], nz = W[o + 2];
  const x = nx * W[0] + ny * W[1] + nz * W[2], y = nx * W[3] + ny * W[4] + nz * W[5];
  const u = nx * W[6] + ny * W[7] + nz * W[8], v = nx * W[9] + ny * W[10] + nz * W[11], w = nx * W[12] + ny * W[13] + nz * W[14];
  let lo1 = u; if (v < lo1) lo1 = v; if (w < lo1) lo1 = w;
  let hi0 = 0; if (hi0 < x) hi0 = x; if (hi0 < y) hi0 = y;
  let lo0 = 0; if (x < lo0) lo0 = x; if (y < lo0) lo0 = y;
  let hi1 = u; if (hi1 < v) hi1 = v; if (hi1 < w) hi1 = w;
  const p = lo1 - hi0, q = lo0 - hi1, gap = p < q ? q : p;
  return gap > 0 && gap * gap > 4e-8 * (nx * nx + ny * ny + nz * nz);
}
// apart(W[i] x W[j])
function apartCross(i, j) {
  const ix = W[i], iy = W[i + 1], iz = W[i + 2], jx = W[j], jy = W[j + 1], jz = W[j + 2];
  const nx = iy * jz - iz * jy, ny = iz * jx - ix * jz, nz = ix * jy - iy * jx;
  const x = nx * W[0] + ny * W[1] + nz * W[2], y = nx * W[3] + ny * W[4] + nz * W[5];
  const u = nx * W[6] + ny * W[7] + nz * W[8], v = nx * W[9] + ny * W[10] + nz * W[11], w = nx * W[12] + ny * W[13] + nz * W[14];
  let lo1 = u; if (v < lo1) lo1 = v; if (w < lo1) lo1 = w;
  let hi0 = 0; if (hi0 < x) hi0 = x; if (hi0 < y) hi0 = y;
  let lo0 = 0; if (x < lo0) lo0 = x; if (y < lo0) lo0 = y;
  let hi1 = u; if (hi1 < v) hi1 = v; if (hi1 < w) hi1 = w;
  const p = lo1 - hi0, q = lo0 - hi1, gap = p < q ? q : p;
  return gap > 0 && gap * gap > 4e-8 * (nx * nx + ny * ny + nz * nz);
}
// Triangle (P[a], P[b], P[c]) against (R[d], R[e], R[f]).
function crosses(P, a, b, c, R, d, e, f) {
  const ax = P[a], ay = P[a + 1], az = P[a + 2];
  const Bx = P[b] - ax, By = P[b + 1] - ay, Bz = P[b + 2] - az;
  const Cx = P[c] - ax, Cy = P[c + 1] - ay, Cz = P[c + 2] - az;
  const Dx = R[d] - ax, Dy = R[d + 1] - ay, Dz = R[d + 2] - az;
  const Ex = R[e] - ax, Ey = R[e + 1] - ay, Ez = R[e + 2] - az;
  const Fx = R[f] - ax, Fy = R[f + 1] - ay, Fz = R[f + 2] - az;
  const nx = By * Cz - Bz * Cy, ny = Bz * Cx - Bx * Cz, nz = Bx * Cy - By * Cx;
  {
    const x = nx * Bx + ny * By + nz * Bz, y = nx * Cx + ny * Cy + nz * Cz;
    const u = nx * Dx + ny * Dy + nz * Dz, v = nx * Ex + ny * Ey + nz * Ez, w = nx * Fx + ny * Fy + nz * Fz;
    let lo1 = u; if (v < lo1) lo1 = v; if (w < lo1) lo1 = w;
    let hi0 = 0; if (hi0 < x) hi0 = x; if (hi0 < y) hi0 = y;
    let lo0 = 0; if (x < lo0) lo0 = x; if (y < lo0) lo0 = y;
    let hi1 = u; if (hi1 < v) hi1 = v; if (hi1 < w) hi1 = w;
    const p = lo1 - hi0, q = lo0 - hi1, gap = p < q ? q : p;
    if (gap > 0 && gap * gap > 4e-8 * (nx * nx + ny * ny + nz * nz)) return false;
  }
  const e1x = Ex - Dx, e1y = Ey - Dy, e1z = Ez - Dz, e2x = Fx - Dx, e2y = Fy - Dy, e2z = Fz - Dz;
  const mx = e1y * e2z - e1z * e2y, my = e1z * e2x - e1x * e2z, mz = e1x * e2y - e1y * e2x;
  {
    const x = mx * Bx + my * By + mz * Bz, y = mx * Cx + my * Cy + mz * Cz;
    const u = mx * Dx + my * Dy + mz * Dz, v = mx * Ex + my * Ey + mz * Ez, w = mx * Fx + my * Fy + mz * Fz;
    let lo1 = u; if (v < lo1) lo1 = v; if (w < lo1) lo1 = w;
    let hi0 = 0; if (hi0 < x) hi0 = x; if (hi0 < y) hi0 = y;
    let lo0 = 0; if (x < lo0) lo0 = x; if (y < lo0) lo0 = y;
    let hi1 = u; if (hi1 < v) hi1 = v; if (hi1 < w) hi1 = w;
    const p = lo1 - hi0, q = lo0 - hi1, gap = p < q ? q : p;
    if (gap > 0 && gap * gap > 4e-8 * (mx * mx + my * my + mz * mz)) return false;
  }
  W[0] = Bx; W[1] = By; W[2] = Bz; W[3] = Cx; W[4] = Cy; W[5] = Cz;
  W[6] = Dx; W[7] = Dy; W[8] = Dz; W[9] = Ex; W[10] = Ey; W[11] = Ez; W[12] = Fx; W[13] = Fy; W[14] = Fz;
  W[15] = nx; W[16] = ny; W[17] = nz; W[18] = mx; W[19] = my; W[20] = mz;
  W[21] = e1x; W[22] = e1y; W[23] = e1z; W[24] = e2x; W[25] = e2y; W[26] = e2z;
  W[27] = Fx - Ex; W[28] = Fy - Ey; W[29] = Fz - Ez;
  W[30] = Cx - Bx; W[31] = Cy - By; W[32] = Cz - Bz;
  // i = B, C, g in turn: i x e1, i x e2, i x e3, then n x i.
  for (let i = 0; i <= 30; i = i === 3 ? 30 : i + 3) {
    if (apartCross(i, 21) || apartCross(i, 24) || apartCross(i, 27)) return false;
    if (apartCross(15, i)) return false;
  }
  if (apartCross(18, 21) || apartCross(18, 24) || apartCross(18, 27)) return false;
  return true;
}
const V18 = new Float64Array(18);
function crossesV(a, b, c, d, e, f) {
  let k = 0;
  for (const p of [a, b, c, d, e, f]) { V18[k++] = p.x; V18[k++] = p.y; V18[k++] = p.z; }
  return crosses(V18, 0, 3, 6, V18, 9, 12, 15);
}

// ---- Indexed mesh with a median-split BVH ----
class Mesh {
  constructor() { this.P = new Float64Array(0); this.n = 0; this.F = new Int32Array(0); this.C = new Uint8Array(0); this.nf = 0; this.clearTree(); }
  clearTree() { this.L = []; this.R = []; this.B = []; this.up = null; this.leafOf = null; }
  // P0 keeps the vertices in input order; P is renumbered by buildTree.
  setPoints(list) { this.P = this.P0 = Float64Array.from(list); this.n = list.length / 3; this.orig = null; }
  setFaces(list, connector = null) {
    this.F = Int32Array.from(list); this.nf = list.length / 3;
    this.C = connector ? Uint8Array.from(connector) : new Uint8Array(this.nf);
  }
  point(k) { return new Vec(this.P[3 * k], this.P[3 * k + 1], this.P[3 * k + 2]); }
  root() { return new Box(new Vec(this.B[0], this.B[1], this.B[2]), new Vec(this.B[3], this.B[4], this.B[5])); }
  // F arrives in input vertex numbering (setFaces), indexing P0.
  buildTree() {
    this.P = this.P0;
    this.clearTree();
    this.key = new Float64Array(this.nf);
    this.build(0, this.nf);
    this.key = null;
    this.L = Int32Array.from(this.L); this.R = Int32Array.from(this.R); this.B = Float64Array.from(this.B);
    // Parent of each node and the leaf holding each triangle (witness checks).
    this.up = new Int32Array(this.L.length).fill(-1);
    this.leafOf = new Int32Array(this.nf);
    for (let i = 0; i < this.L.length; i++) {
      if (this.L[i] > 0) { this.up[this.L[i]] = i; this.up[this.R[i]] = i; }
      else for (let t = -this.L[i]; t < this.R[i]; t++) this.leafOf[t] = i;
    }
    // Renumber vertices in leaf order so a leaf's vertices sit together in
    // memory. Unused vertices follow in input order; orig maps back to the
    // input numbering, which wood insertion ranges use.
    const n = this.n, F = this.F, map = new Int32Array(n).fill(-1), orig = new Int32Array(n);
    let next = 0;
    for (let t = 0; t < F.length; t++) { const v = F[t]; if (map[v] < 0) { map[v] = next; orig[next++] = v; } F[t] = map[v]; }
    for (let v = 0; v < n; v++) if (map[v] < 0) { map[v] = next; orig[next++] = v; }
    const P0 = this.P0, P = new Float64Array(3 * n);
    for (let k = 0; k < n; k++) { const o = 3 * orig[k]; P[3 * k] = P0[o]; P[3 * k + 1] = P0[o + 1]; P[3 * k + 2] = P0[o + 2]; }
    this.P = P; this.orig = orig;
  }
  build(first, last) {
    const P = this.P, F = this.F, C = this.C, key = this.key;
    const id = this.L.length;
    this.L.push(0); this.R.push(0); this.B.push(0, 0, 0, 0, 0, 0);
    let lx = 1e20, ly = 1e20, lz = 1e20, hx = -1e20, hy = -1e20, hz = -1e20;
    for (let j = first; j < last; j++) for (let k = 0; k < 3; k++) {
      const v = 3 * F[3 * j + k], x = P[v], y = P[v + 1], z = P[v + 2];
      if (x < lx) lx = x; if (y < ly) ly = y; if (z < lz) lz = z;
      if (hx < x) hx = x; if (hy < y) hy = y; if (hz < z) hz = z;
    }
    const B = this.B, o = 6 * id;
    B[o] = lx; B[o + 1] = ly; B[o + 2] = lz; B[o + 3] = hx; B[o + 4] = hy; B[o + 5] = hz;
    if (last - first <= 4) { this.L[id] = -first; this.R[id] = last; return id; }
    const sx = hx - lx, sy = hy - ly, sz = hz - lz;
    let axis = sx > sy ? 0 : 1;
    if (sz > (axis === 0 ? sx : sy)) axis = 2;
    for (let j = first; j < last; j++) key[j] = P[3 * F[3 * j] + axis] + P[3 * F[3 * j + 1] + axis] + P[3 * F[3 * j + 2] + axis];
    const less = (a, b) => key[a] < key[b];
    const swap = (a, b) => {
      let t = key[a]; key[a] = key[b]; key[b] = t;
      for (let k = 0; k < 3; k++) { t = F[3 * a + k]; F[3 * a + k] = F[3 * b + k]; F[3 * b + k] = t; }
      t = C[a]; C[a] = C[b]; C[b] = t;
    };
    const mid = Math.trunc((first + last) / 2);
    nthElement(first, mid, last, less, swap);
    const left = this.build(first, mid), right = this.build(mid, last);
    this.L[id] = left; this.R[id] = right;
    return id;
  }
  nodes() { return this.L.length; }
}
const packPose = (f) => Float64Array.of(f.x.x, f.x.y, f.x.z, f.y.x, f.y.y, f.y.z, f.z.x, f.z.y, f.z.z, f.o.x, f.o.y, f.o.z);
const size2 = (A, o) => { const x = A[o + 3] - A[o], y = A[o + 4] - A[o + 1], z = A[o + 5] - A[o + 2]; return x * x + y * y + z * z; };
const toBox = (A, o) => new Box(new Vec(A[o], A[o + 1], A[o + 2]), new Vec(A[o + 3], A[o + 4], A[o + 5]));
// Frame.bounds for a packed pose and a packed box.
function boundsInto(T, src, s, dst, d) {
  const wx = (src[s + 3] - src[s]) * 0.5, wy = (src[s + 4] - src[s + 1]) * 0.5, wz = (src[s + 5] - src[s + 2]) * 0.5;
  const px = (src[s] + src[s + 3]) * 0.5, py = (src[s + 1] + src[s + 4]) * 0.5, pz = (src[s + 2] + src[s + 5]) * 0.5;
  for (let k = 0; k < 3; k++) {
    const c = T[k] * px + T[3 + k] * py + T[6 + k] * pz + T[9 + k];
    const e = Math.abs(T[k]) * wx + Math.abs(T[3 + k]) * wy + Math.abs(T[6 + k]) * wz + 0.0002;
    dst[d + k] = c - e; dst[d + 3 + k] = c + e;
  }
}

// A mounted stalk may enter its named parent. Clip its triangles against
// the six faces of the small insertion box and test every exterior piece.
// A long triangle from root to tip still collides outside the joint.
class Joint {
  constructor(first = 0, end = 0, radius = 0) { this.first = first; this.end = end; this.radius = radius; }
  outside(x, y, z, origin, a, b, c) {
    const tri = [x, y, z];
    for (let k = 0; k < 3; k++) for (const sign of [-1, 1]) {
      const out = [];
      for (let i = 0; i < 3; i++) {
        const p = tri[i], q = tri[(i + 1) % 3];
        const u = sign * p.sub(origin).at(k) - this.radius, v = sign * q.sub(origin).at(k) - this.radius;
        if (u > 0) out.push(p);
        if ((u > 0) !== (v > 0)) out.push(p.add(q.sub(p).mul(u / (u - v))));
      }
      for (let i = 2; i < out.length; i++) if (crossesV(out[0], out[i - 1], out[i], a, b, c)) return true;
    }
    return false;
  }
}
const SCRATCH = new Float64Array(6);
// A BVH leaf holds at most four triangles (Mesh.build).
const LEAF = new Float64Array(36);
let STACK_I = new Int32Array(256), STACK_J = new Int32Array(256);
// Root-to-leaf paths for witness checks, and the pair the last hit found.
const PATH_A = new Int32Array(64), PATH_B = new Int32Array(64);
let HIT_P = -1, HIT_Q = -1, TICK = 0, PLANE_M = -1;
// The candidate's triangles at its current pose, filled on first use by
// leaves(): 16 numbers each (three world vertices, the plane terms
// crosses() starts with, the centroid's distance from the pose origin).
// One candidate is tested at a time, so the arrays are shared.
let TRI = new Float64Array(16 * 4096), TRI_STAMP = new Int32Array(4096), TRI_EPOCH = 1;
let TRI_OWNER = null, TRI_MESH = null, TRI_REV = -1;
// Recently hit leaves kept per obstacle for quick().
const HOT_LEAVES = 8;
const inRange = (joint, v) => v >= joint.first && v < joint.end;
const grow = (a) => { const b = new Int32Array(2 * a.length); b.set(a); return b; };
class Instance {
  constructor(mesh, pose, sparse = false) {
    this.insertion = new Joint();
    this.wood = false;
    this.mesh = mesh;
    this.pose = pose; this.T = packPose(pose);
    const nodes = sparse ? 0 : mesh.nodes(), n = sparse ? 0 : mesh.n;
    this.boxes = new Float64Array(6 * nodes);
    for (let i = 0; i < 6 * nodes; i += 6) { this.boxes[i] = this.boxes[i + 1] = this.boxes[i + 2] = 1e20; this.boxes[i + 3] = this.boxes[i + 4] = this.boxes[i + 5] = -1e20; }
    this.points = new Float64Array(3 * n);
    this.seen = new Int32Array(nodes); this.visited = new Int32Array(n);
    this.revision = 0;
    this.full = -1;
    this.sparse = sparse;
    // Last crossing triangle pair against each obstacle: [own mesh, p, other mesh, q].
    this.witness = new Map();
    // Obstacle leaves of recent collisions, newest first: [mesh, leaf, ...].
    this.hot = new Map();
    // Each triangle's plane as an obstacle (see planeOf), and the revision
    // it was computed for. planeTests and planeCuts count how often the
    // plane test in leaves() ran and rejected, so it runs only where it pays.
    this.planes = null; this.planeRev = null;
    this.planeTests = 0; this.planeCuts = 0; this.planeIdle = 0;
  }
  set(f) { this.pose = f; this.T = packPose(f); ++this.revision; }
  // Offset of node i's world box in this.boxes, transforming on demand.
  box(i) {
    const o = 6 * i;
    if (this.seen[i] !== this.revision) { boundsInto(this.T, this.mesh.B, o, this.boxes, o); this.seen[i] = this.revision; }
    return o;
  }
  // Offset of vertex k in this.points.
  pt(k) {
    const o = 3 * k;
    if (this.visited[k] !== this.revision) {
      const T = this.T, P = this.mesh.P, x = P[o], y = P[o + 1], z = P[o + 2], Q = this.points;
      Q[o] = T[0] * x + T[3] * y + T[6] * z + T[9];
      Q[o + 1] = T[1] * x + T[4] * y + T[7] * z + T[10];
      Q[o + 2] = T[2] * x + T[5] * y + T[8] * z + T[11];
      this.visited[k] = this.revision;
    }
    return o;
  }
  // Exact bounds, children before parents. The points are visited in the
  // native helper's order, so a tie between 0 and -0 keeps the same one.
  tighten() {
    const m = this.mesh, B = this.boxes, Q = this.points, ML = m.L, MR = m.R, F = m.F;
    for (let i = m.nodes() - 1; i >= 0; --i) {
      let lx = 1e20, ly = 1e20, lz = 1e20, hx = -1e20, hy = -1e20, hz = -1e20;
      if (ML[i] > 0) {
        for (let c = 0; c < 2; c++) {
          const o = 6 * (c === 0 ? ML[i] : MR[i]);
          for (let h = o; h <= o + 3; h += 3) {
            const x = B[h], y = B[h + 1], z = B[h + 2];
            if (x < lx) lx = x; if (y < ly) ly = y; if (z < lz) lz = z;
            if (hx < x) hx = x; if (hy < y) hy = y; if (hz < z) hz = z;
          }
        }
      } else {
        for (let j = -ML[i]; j < MR[i]; j++) for (let k = 0; k < 3; k++) {
          const o = this.pt(F[3 * j + k]), x = Q[o], y = Q[o + 1], z = Q[o + 2];
          if (x < lx) lx = x; if (y < ly) ly = y; if (z < lz) lz = z;
          if (hx < x) hx = x; if (hy < y) hy = y; if (hz < z) hz = z;
        }
      }
      const o = 6 * i;
      B[o] = lx; B[o + 1] = ly; B[o + 2] = lz; B[o + 3] = hx; B[o + 4] = hy; B[o + 5] = hz;
      this.seen[i] = this.revision;
    }
    this.full = this.revision; // every triangle vertex is transformed
  }
  // Large inflorescences can carry millions of vertices. Keep a pose
  // and a shared local BVH for each, transform only the nodes reached.
  // At a leaf use the same tight bounds as a materialised instance.
  worldInto(i, dst) {
    if (!this.sparse) { for (let k = 0; k < 6; k++) dst[k] = this.boxes[6 * i + k]; return; }
    const m = this.mesh;
    if (m.L[i] > 0) { boundsInto(this.T, m.B, 6 * i, dst, 0); return; }
    const T = this.T, P = m.P;
    let lx = 1e20, ly = 1e20, lz = 1e20, hx = -1e20, hy = -1e20, hz = -1e20;
    for (let j = -m.L[i]; j < m.R[i]; j++) for (let k = 0; k < 3; k++) {
      const o = 3 * m.F[3 * j + k], x0 = P[o], y0 = P[o + 1], z0 = P[o + 2];
      const x = T[0] * x0 + T[3] * y0 + T[6] * z0 + T[9], y = T[1] * x0 + T[4] * y0 + T[7] * z0 + T[10], z = T[2] * x0 + T[5] * y0 + T[8] * z0 + T[11];
      if (x < lx) lx = x; if (y < ly) ly = y; if (z < lz) lz = z;
      if (hx < x) hx = x; if (hy < y) hy = y; if (hz < z) hz = z;
    }
    dst[0] = lx; dst[1] = ly; dst[2] = lz; dst[3] = hx; dst[4] = hy; dst[5] = hz;
  }
  world(i) { const b = new Float64Array(6); this.worldInto(i, b); return toBox(b, 0); }
  // Triangle q's plane at this pose, from its world points: normal (3),
  // offset, normal length, longest edge. Offset k of this.planes.
  planeOf(q) {
    const o = 6 * q;
    const F = this.mesh.F, Q = this.points;
    const d = this.pt(F[3 * q]), e = this.pt(F[3 * q + 1]), f = this.pt(F[3 * q + 2]);
    const e1x = Q[e] - Q[d], e1y = Q[e + 1] - Q[d + 1], e1z = Q[e + 2] - Q[d + 2];
    const e2x = Q[f] - Q[d], e2y = Q[f + 1] - Q[d + 1], e2z = Q[f + 2] - Q[d + 2];
    const e3x = Q[f] - Q[e], e3y = Q[f + 1] - Q[e + 1], e3z = Q[f + 2] - Q[e + 2];
    const mx = e1y * e2z - e1z * e2y, my = e1z * e2x - e1x * e2z, mz = e1x * e2y - e1y * e2x;
    const G = this.planes;
    G[o] = mx; G[o + 1] = my; G[o + 2] = mz;
    G[o + 3] = mx * Q[d] + my * Q[d + 1] + mz * Q[d + 2];
    G[o + 4] = Math.sqrt(mx * mx + my * my + mz * mz);
    G[o + 5] = Math.sqrt(greater(greater(e1x * e1x + e1y * e1y + e1z * e1z, e2x * e2x + e2y * e2y + e2z * e2z), e3x * e3x + e3y * e3y + e3z * e3z));
    this.planeRev[q] = this.revision;
    return o;
  }
  // Should leaves() test this obstacle's planes now? Mostly where they have
  // rejected at least a quarter of the time; elsewhere one leaf pair in 64
  // keeps the count current. Speed only: the answer is the same either way.
  usePlanes() {
    const nf = this.mesh.nf;
    if (this.planes === null || this.planeRev.length < nf) { this.planes = new Float64Array(6 * nf); this.planeRev = new Int32Array(nf).fill(-1); }
    if (this.planeTests > 65536) { this.planeTests >>= 1; this.planeCuts >>= 1; }
    return this.planeTests < 256 || 4 * this.planeCuts >= this.planeTests || (++this.planeIdle & 63) === 0;
  }
  // A collision found for an earlier pose is often still there. quick()
  // tries the triangle pair that last crossed this obstacle, then each of
  // the obstacle's recently hit leaves against this whole mesh. It finds
  // only pairs the full search reaches and does not excuse, so a quick hit
  // is a hit; a miss decides nothing.
  quick(other, joint = 0, support = false) {
    const sparse = other.sparse;
    const w = this.witness.get(other);
    if (w !== undefined && w[0] === this.mesh && w[2] === other.mesh && this.reaches(w[1], other, w[3], sparse) &&
      this.pair(w[1], other, w[3], joint, support, sparse)) return true;
    const hot = this.hot.get(other);
    if (hot !== undefined) for (let k = 0; k < hot.length; k += 2) {
      if (hot[k] !== other.mesh || !this.intersect(0, other, hot[k + 1], joint, support, sparse)) continue;
      if (k) { const leaf = hot[k + 1]; hot[k] = hot[0]; hot[k + 1] = hot[1]; hot[0] = other.mesh; hot[1] = leaf; }
      this.remember(other, false);
      return true;
    }
    return false;
  }
  // The search from both roots, after quick() missed.
  search(other, joint = 0, support = false) {
    if (!this.intersect(0, other, 0, joint, support, other.sparse)) return false;
    this.remember(other, true);
    return true;
  }
  hit(i, other, j, joint = 0, support = false) {
    if (i === 0 && j === 0) return this.quick(other, joint, support) || this.search(other, joint, support);
    return this.intersect(i, other, j, joint, support, other.sparse);
  }
  // Keep the pair just found as the witness, and the obstacle leaf that
  // search() found as the newest hot leaf.
  remember(other, leaf) {
    const w = this.witness.get(other);
    if (w !== undefined) { w[0] = this.mesh; w[1] = HIT_P; w[2] = other.mesh; w[3] = HIT_Q; }
    else this.witness.set(other, [this.mesh, HIT_P, other.mesh, HIT_Q]);
    const mb = other.mesh;
    if (!leaf || !mb.leafOf || HIT_Q >= mb.nf) return;
    let hot = this.hot.get(other);
    if (hot === undefined) this.hot.set(other, hot = []);
    const node = mb.leafOf[HIT_Q];
    for (let k = 0; k < hot.length; k += 2) if (hot[k] === mb && hot[k + 1] === node) { hot.splice(k, 2); break; }
    hot.unshift(mb, node);
    if (hot.length > 2 * HOT_LEAVES) hot.length = 2 * HOT_LEAVES;
  }
  // Would intersect() descend from the two roots to the leaves holding
  // triangles p and q? Same box tests and the same choice of side.
  reaches(p, other, q, sparse) {
    const ma = this.mesh, mb = other.mesh;
    if (!ma.leafOf || !mb.leafOf || p >= ma.nf || q >= mb.nf) return false;
    let na = 0, nb = 0;
    for (let k = ma.leafOf[p]; k >= 0; k = ma.up[k]) { if (na === PATH_A.length) return false; PATH_A[na++] = k; }
    for (let k = mb.leafOf[q]; k >= 0; k = mb.up[k]) { if (nb === PATH_B.length) return false; PATH_B[nb++] = k; }
    const A = this.boxes;
    for (;;) {
      const i = PATH_A[na - 1], j = PATH_B[nb - 1];
      const a = this.box(i);
      let R, b;
      if (sparse) { other.worldInto(j, SCRATCH); R = SCRATCH; b = 0; } else { R = other.boxes; b = other.box(j); }
      if (!(A[a] <= R[b + 3] && A[a + 3] >= R[b] && A[a + 1] <= R[b + 4] && A[a + 4] >= R[b + 1] && A[a + 2] <= R[b + 5] && A[a + 5] >= R[b + 2])) return false;
      const al = ma.L[i], bl = mb.L[j];
      if (al > 0 && (bl <= 0 || size2(A, a) > size2(R, b))) na--;
      else if (bl > 0) nb--;
      else return true;
    }
  }
  // The tests leaves() applies to one triangle pair.
  pair(p, other, q, joint, support, sparse) {
    const ma = this.mesh, mb = other.mesh, AF = ma.F, BF = mb.F;
    const uc = ma.C[p];
    if (support && uc) return false;
    const Q = this.points, T = this.T, OT = other.T;
    const x = this.pt(AF[3 * p]), y = this.pt(AF[3 * p + 1]), z = this.pt(AF[3 * p + 2]);
    if (joint > 0) {
      const third = 1 / 3;
      const cx = (Q[x] + Q[y] + Q[z]) * third - T[9], cy = (Q[x + 1] + Q[y + 1] + Q[z + 1]) * third - T[10], cz = (Q[x + 2] + Q[y + 2] + Q[z + 2]) * third - T[11];
      if (Math.sqrt(cx * cx + cy * cy + cz * cz) <= joint) return false;
    }
    const ox = T[9] - OT[9], oy = T[10] - OT[10], oz = T[11] - OT[11];
    const together = Math.sqrt(ox * ox + oy * oy + oz * oz) < 0.001;
    if (uc && mb.C[q] && together) return false;
    const va = BF[3 * q];
    let R, d, e, f;
    if (sparse) {
      R = LEAF;
      const OP = mb.P;
      for (let k = 0, o = 0; k < 3; k++, o += 3) {
        const v = 3 * BF[3 * q + k], X = OP[v], Y = OP[v + 1], Z = OP[v + 2];
        R[o] = OT[0] * X + OT[3] * Y + OT[6] * Z + OT[9]; R[o + 1] = OT[1] * X + OT[4] * Y + OT[7] * Z + OT[10]; R[o + 2] = OT[2] * X + OT[5] * Y + OT[8] * Z + OT[11];
      }
      d = 0; e = 3; f = 6;
    } else {
      R = other.points; d = other.pt(va); e = other.pt(BF[3 * q + 1]); f = other.pt(BF[3 * q + 2]);
    }
    if (!crosses(Q, x, y, z, R, d, e, f)) return false;
    if (other.wood && inRange(this.insertion, mb.orig === null ? va : mb.orig[va]) &&
      !this.insertion.outside(new Vec(Q[x], Q[x + 1], Q[x + 2]), new Vec(Q[y], Q[y + 1], Q[y + 2]), new Vec(Q[z], Q[z + 1], Q[z + 2]),
        this.pose.o, new Vec(R[d], R[d + 1], R[d + 2]), new Vec(R[e], R[e + 1], R[e + 2]), new Vec(R[f], R[f + 1], R[f + 2]))) return false;
    return true;
  }
  // Depth-first over node pairs with an explicit stack, in the order of the
  // native helper's recursion (left subtree first). Any crossing pair ends
  // the search, so only the boolean matters.
  intersect(i0, other, j0, joint, support, sparse) {
    const A = this.boxes, ma = this.mesh, mb = other.mesh;
    const aL = ma.L, aR = ma.R, bL = mb.L, bR = mb.R;
    const T = this.T, OT = other.T;
    const ox = T[9] - OT[9], oy = T[10] - OT[10], oz = T[11] - OT[11];
    const together = Math.sqrt(ox * ox + oy * oy + oz * oz) < 0.001;
    // For the plane test in leaves(): a bound on every coordinate either
    // mesh can reach here (both root boxes), found when first needed.
    PLANE_M = sparse ? -1 : -2;
    let si = STACK_I, sj = STACK_J, top = 1;
    si[0] = i0; sj[0] = j0;
    while (top > 0) {
      --top;
      // A lane's trial may stop once a lower trial is known to be clear.
      if ((++TICK & 1023) === 0 && lanes.cancel.check !== null && lanes.cancel.check()) throw lanes.CANCELLED;
      const i = si[top], j = sj[top];
      const a = this.box(i);
      let R, b;
      if (sparse) { other.worldInto(j, SCRATCH); R = SCRATCH; b = 0; } else { R = other.boxes; b = other.box(j); }
      if (!(A[a] <= R[b + 3] && A[a + 3] >= R[b] && A[a + 1] <= R[b + 4] && A[a + 4] >= R[b + 1] && A[a + 2] <= R[b + 5] && A[a + 5] >= R[b + 2])) continue;
      // Every triangle of this subtree has its centroid inside the joint
      // radius (its padded box does), so leaves() would excuse them all.
      if (joint > 0) {
        const dx = greater(Math.abs(A[a] - T[9]), Math.abs(A[a + 3] - T[9]));
        const dy = greater(Math.abs(A[a + 1] - T[10]), Math.abs(A[a + 4] - T[10]));
        const dz = greater(Math.abs(A[a + 2] - T[11]), Math.abs(A[a + 5] - T[11]));
        if (Math.sqrt(dx * dx + dy * dy + dz * dz) <= joint * (1 - 1e-9) - 1e-9) continue;
      }
      const al = aL[i], bl = bL[j];
      // Compare world extents. Local millimetre flowers against metre
      // hosts would otherwise descend to individual petals first.
      if (al > 0 && (bl <= 0 || size2(A, a) > size2(R, b))) {
        if (top + 2 > si.length) { si = STACK_I = grow(si); sj = STACK_J = grow(sj); }
        si[top] = aR[i]; sj[top] = j; si[top + 1] = al; sj[top + 1] = j; top += 2;
        continue;
      }
      if (bl > 0) {
        if (top + 2 > si.length) { si = STACK_I = grow(si); sj = STACK_J = grow(sj); }
        si[top] = i; sj[top] = bR[j]; si[top + 1] = i; sj[top + 1] = bl; top += 2;
        continue;
      }
      if (this.leaves(-al, aR[i], other, -bl, bR[j], joint, support, sparse, together, R, b, a)) return true;
    }
    return false;
  }
  // One bit per triangle of the other leaf (at most four) whose plane this
  // leaf's box might reach. crosses() computes that plane from points taken
  // relative to a vertex of ours, so it can differ from planeOf's by
  // rounding: the margin bounds that by the edge lengths, the distance
  // across the two boxes (L) and the largest coordinate (PLANE_M).
  reach(other, q0, q1, RB, rb, ab) {
    const A = this.boxes;
    let L = 0;
    for (let k = 0; k < 3; k++) {
      const lo = A[ab + k] < RB[rb + k] ? A[ab + k] : RB[rb + k], hi = A[ab + 3 + k] > RB[rb + 3 + k] ? A[ab + 3 + k] : RB[rb + 3 + k];
      L += hi - lo;
    }
    const K = 1e-12 * (PLANE_M + L), G = other.planes, stamp = other.planeRev, rev = other.revision;
    let live = 0;
    for (let q = q0; q < q1; q++) {
      const g = stamp[q] === rev ? 6 * q : other.planeOf(q);
      const mx = G[g], my = G[g + 1], mz = G[g + 2], c = G[g + 3], len = G[g + 4], edge = G[g + 5];
      let lo = 0, hi = 0;
      let t1 = mx * A[ab], t2 = mx * A[ab + 3]; if (t1 < t2) { lo += t1; hi += t2; } else { lo += t2; hi += t1; }
      t1 = my * A[ab + 1]; t2 = my * A[ab + 4]; if (t1 < t2) { lo += t1; hi += t2; } else { lo += t2; hi += t1; }
      t1 = mz * A[ab + 2]; t2 = mz * A[ab + 5]; if (t1 < t2) { lo += t1; hi += t2; } else { lo += t2; hi += t1; }
      const need = 2e-4 * len * (1 + 1e-6) + K * (len + (L + edge) * edge);
      if (lo - c > need || c - hi > need) other.planeCuts++;
      else live |= 1 << (q - q0);
    }
    other.planeTests += q1 - q0;
    return live;
  }
  // Triangle p at this pose into G[t..t+15]: its world vertices; the normal
  // n, the extent of the triangle along n (hi0, lo0) and the tolerance as
  // crosses() computes them; the centroid's distance from the pose origin.
  fill(p, G, t) {
    const AF = this.mesh.F, Q = this.points, T = this.T;
    const x = this.pt(AF[3 * p]), y = this.pt(AF[3 * p + 1]), z = this.pt(AF[3 * p + 2]);
    const ax = Q[x], ay = Q[x + 1], az = Q[x + 2];
    G[t] = ax; G[t + 1] = ay; G[t + 2] = az;
    G[t + 3] = Q[y]; G[t + 4] = Q[y + 1]; G[t + 5] = Q[y + 2];
    G[t + 6] = Q[z]; G[t + 7] = Q[z + 1]; G[t + 8] = Q[z + 2];
    const Bx = Q[y] - ax, By = Q[y + 1] - ay, Bz = Q[y + 2] - az;
    const Cx = Q[z] - ax, Cy = Q[z + 1] - ay, Cz = Q[z + 2] - az;
    const nx = By * Cz - Bz * Cy, ny = Bz * Cx - Bx * Cz, nz = Bx * Cy - By * Cx;
    const px = nx * Bx + ny * By + nz * Bz, py = nx * Cx + ny * Cy + nz * Cz;
    let hi0 = 0; if (hi0 < px) hi0 = px; if (hi0 < py) hi0 = py;
    let lo0 = 0; if (px < lo0) lo0 = px; if (py < lo0) lo0 = py;
    G[t + 9] = nx; G[t + 10] = ny; G[t + 11] = nz; G[t + 12] = hi0; G[t + 13] = lo0;
    G[t + 14] = 4e-8 * (nx * nx + ny * ny + nz * nz);
    const third = 1 / 3;
    const cx = (Q[x] + Q[y] + Q[z]) * third - T[9], cy = (Q[x + 1] + Q[y + 1] + Q[z + 1]) * third - T[10], cz = (Q[x + 2] + Q[y + 2] + Q[z + 2]) * third - T[11];
    G[t + 15] = Math.sqrt(cx * cx + cy * cy + cz * cz);
    TRI_STAMP[p] = TRI_EPOCH;
  }
  // Triangles [p0, p1) of this mesh against [q0, q1) of the other's.
  // RB[rb..rb+5] is the other leaf's world box; it holds all its vertices.
  // this.boxes[ab..ab+5] is this leaf's padded world box; it holds all of
  // this leaf's vertices with 0.0002 to spare.
  leaves(p0, p1, other, q0, q1, joint, support, sparse, together, RB, rb, ab) {
    const ma = this.mesh, mb = other.mesh, AC = ma.C, BF = mb.F, BC = mb.C;
    let R = null;
    // The other leaf's triangles whose planes this leaf's box might reach.
    let live = -1, D = -1;
    if (PLANE_M === -2) {
      const A = this.boxes, a = this.box(0), B = other.boxes, b = other.box(0);
      PLANE_M = 0;
      for (let k = 0; k < 6; k++) PLANE_M = greater(PLANE_M, greater(Math.abs(A[a + k]), Math.abs(B[b + k])));
    }
    if (PLANE_M >= 0 && q1 - q0 <= 4 && other.usePlanes()) {
      live = this.reach(other, q0, q1, RB, rb, ab);
      if (live === 0) return false;
    }
    if (TRI_OWNER !== this || TRI_MESH !== ma || TRI_REV !== this.revision) {
      TRI_OWNER = this; TRI_MESH = ma; TRI_REV = this.revision;
      if (TRI_STAMP.length < ma.nf) { TRI = new Float64Array(16 * ma.nf); TRI_STAMP = new Int32Array(ma.nf); TRI_EPOCH = 0; }
      if (++TRI_EPOCH > 0x3fffffff) { TRI_STAMP.fill(0); TRI_EPOCH = 1; }
    }
    const G = TRI;
    for (let p = p0; p < p1; p++) {
      const uc = AC[p];
      // A pedicel has to enter the base. Excuse only triangles at
      // that insertion, never the whole supporting branch.
      if (support && uc) continue;
      const t = 16 * p;
      if (TRI_STAMP[p] !== TRI_EPOCH) this.fill(p, G, t);
      if (joint > 0 && G[t + 15] <= joint) continue;
      // World vertices of the other leaf, once per leaf pair: cached
      // points, or transformed into LEAF for a sparse (pose-only) instance.
      if (R === null) {
        if (sparse) {
          R = LEAF;
          const OT = other.T, OP = mb.P;
          for (let q = q0, o = 0; q < q1; q++) for (let k = 0; k < 3; k++, o += 3) {
            const v = 3 * BF[3 * q + k], X = OP[v], Y = OP[v + 1], Z = OP[v + 2];
            R[o] = OT[0] * X + OT[3] * Y + OT[6] * Z + OT[9]; R[o + 1] = OT[1] * X + OT[4] * Y + OT[7] * Z + OT[10]; R[o + 2] = OT[2] * X + OT[5] * Y + OT[8] * Z + OT[11];
          }
        } else {
          R = other.points;
          if (other.full !== other.revision) for (let q = 3 * q0; q < 3 * q1; q++) other.pt(BF[q]);
        }
      }
      const ax = G[t], ay = G[t + 1], az = G[t + 2];
      const nx = G[t + 9], ny = G[t + 10], nz = G[t + 11], hi0 = G[t + 12], lo0 = G[t + 13], tol = G[t + 14];
      const x = t, y = t + 3, z = t + 6;
      // If the other leaf's box lies beyond this plane by more than the
      // tolerance, the test below rejects every one of its triangles. The
      // extra 1e-12 of the projection scale exceeds any rounding difference
      // between the box bound and the per-vertex projections; |n|1 * D
      // bounds that scale, since this vertex lies in this leaf's box.
      if (tol > 1e-200) {
        if (D < 0) for (let k = 0; k < 3; k++) {
          const A = this.boxes, lo = A[ab + k] < RB[rb + k] ? A[ab + k] : RB[rb + k], hi = A[ab + 3 + k] > RB[rb + 3 + k] ? A[ab + 3 + k] : RB[rb + 3 + k];
          D = greater(D, hi - lo);
        }
        let m = 0, M = 0;
        let t1 = nx * (RB[rb] - ax), t2 = nx * (RB[rb + 3] - ax); if (t1 < t2) { m += t1; M += t2; } else { m += t2; M += t1; }
        t1 = ny * (RB[rb + 1] - ay); t2 = ny * (RB[rb + 4] - ay); if (t1 < t2) { m += t1; M += t2; } else { m += t2; M += t1; }
        t1 = nz * (RB[rb + 2] - az); t2 = nz * (RB[rb + 5] - az); if (t1 < t2) { m += t1; M += t2; } else { m += t2; M += t1; }
        const need = Math.sqrt(tol) * (1 + 1e-6) + 1e-12 * (Math.abs(nx) + Math.abs(ny) + Math.abs(nz)) * D;
        if (m - hi0 > need || lo0 - M > need) continue;
      }
      for (let q = q0; q < q1; q++) {
        if ((live & (1 << (q - q0))) === 0 || (uc && BC[q] && together)) continue;
        const va = BF[3 * q];
        let d, e, f;
        if (sparse) { d = 9 * (q - q0); e = d + 3; f = d + 6; } else { d = 3 * va; e = 3 * BF[3 * q + 1]; f = 3 * BF[3 * q + 2]; }
        const u = nx * (R[d] - ax) + ny * (R[d + 1] - ay) + nz * (R[d + 2] - az);
        const v = nx * (R[e] - ax) + ny * (R[e + 1] - ay) + nz * (R[e + 2] - az);
        const w = nx * (R[f] - ax) + ny * (R[f + 1] - ay) + nz * (R[f + 2] - az);
        let lo1 = u; if (v < lo1) lo1 = v; if (w < lo1) lo1 = w;
        let hi1 = u; if (hi1 < v) hi1 = v; if (hi1 < w) hi1 = w;
        const g1 = lo1 - hi0, g2 = lo0 - hi1, gap = g1 < g2 ? g2 : g1;
        if (gap > 0 && gap * gap > tol) continue;
        if (!crosses(G, x, y, z, R, d, e, f)) continue;
        if (other.wood && inRange(this.insertion, mb.orig === null ? va : mb.orig[va]) &&
          !this.insertion.outside(new Vec(G[x], G[x + 1], G[x + 2]), new Vec(G[y], G[y + 1], G[y + 2]), new Vec(G[z], G[z + 1], G[z + 2]),
            this.pose.o, new Vec(R[d], R[d + 1], R[d + 2]), new Vec(R[e], R[e + 1], R[e + 2]), new Vec(R[f], R[f + 1], R[f + 2]))) continue;
        HIT_P = p; HIT_Q = q;
        return true;
      }
    }
    return false;
  }
}

// ---- Numeric request reader ----
function geometry(input, n) {
  if (!n) throw new Error('empty vertex set');
  const pts = new Array(3 * n);
  for (let i = 0; i < 3 * n; i++) pts[i] = input.number();
  const nf = input.count();
  const faces = new Array(3 * nf);
  for (let i = 0; i < 3 * nf; i++) faces[i] = input.count(n - 1);
  return { pts, faces };
}
// An assembly is a single collision object. Expand the shared local
// buffers here, in group/pose/vertex order, before building its BVH.
function assembly(input) {
  const pts = [], faces = [];
  const parts = input.count(10000);
  for (let k = 0; k < parts; k++) {
    const local = geometry(input, input.count());
    const copies = input.count();
    const ln = local.pts.length / 3, lf = local.faces.length / 3;
    if (ln * copies + pts.length / 3 > 10000000 || lf * copies + faces.length / 3 > 10000000) throw new Error('oversized assembly');
    for (let j = 0; j < copies; j++) {
      const m = input.pose();
      const start = pts.length / 3;
      for (let i = 0; i < ln; i++) {
        const p = m.apply(new Vec(local.pts[3 * i], local.pts[3 * i + 1], local.pts[3 * i + 2]));
        pts.push(p.x, p.y, p.z);
      }
      for (const f of local.faces) faces.push(start + f);
    }
  }
  return { pts, faces };
}

// Same protocol as the native helper: a nested numeric array in, the
// parsed JSON result (or numeric streams) out.
export function run(args) {
  const input = new Input(args);
  const tag = input.count(10009);
  if (tag === 10009) return buffers.velvet(input);
  if (tag === 10007) return buffers.canopy(input);
  if (tag === 10006) return leaf_fit.sites(input);
  if (tag === 10005) return leaf_fit.grow(input);
  if (tag === 10004) return buffers.stalks(input);
  if (tag === 10003) return buffers.surface(input);
  if (tag === 10002) return leaf_fit.solve(input);
  const trials = tag < 10000 ? tag : input.data[input.cur];
  if (lanes.size() && Number.isInteger(trials) && trials >= LANE_TRIALS && trials <= 10000 && input.data.length <= LANE_NUMBERS) return fitInLanes(input, tag, trials);
  return fit(input, tag);
}

// ---- Lanes (JavaScript only, see lanes.js) ----
// Below a few trials the fitter stays on one thread, and so do queries big
// enough that a copy of the scene per thread costs too much memory (the
// largest preset query is about 1.1 million numbers).
const LANE_TRIALS = 4, LANE_NUMBERS = 4000000;
function fitInLanes(input, tag, trials) {
  const sab = new SharedArrayBuffer(8 * input.data.length);
  const shared = new Float64Array(sab);
  shared.set(input.data);
  const ctx = lanes.Lanes.create(lanes.size() + 1, trials);
  lanes.post({ args: sab, ctrl: ctx.sab, W: ctx.W, T: ctx.T, cur: input.cur, tag });
  try {
    const result = fit(Input.from(shared, input.cur), tag, ctx);
    ctx.abort(2);
    return result;
  } catch (e) {
    ctx.abort(1);
    if (e !== lanes.ABORTED) throw e;
    // A helper failed or never started: the same query on this thread gives
    // the same answer. A helper that never started makes later queries
    // single-threaded too.
    if (ctx.missing()) {
      lanes.stop();
      console.warn('PolyPlant: a fitter thread did not respond; fitting on one thread.');
    }
    return fit(Input.from(shared, input.cur), tag);
  }
}
// A helper thread's share of a query posted by fitInLanes. It stops when
// the query is answered.
export function lane({ args, ctrl, W, T, w, cur, tag }) {
  const ctx = new lanes.Lanes(ctrl, W, w, T);
  if (ctx.done()) return;
  ctx.join();
  try {
    fit(Input.from(new Float64Array(args), cur), tag, ctx);
  } catch (e) {
    if (e !== lanes.ABORTED) ctx.abort(1);
  }
}

function fit(input, count, lane = null) {
  const restore = count === 10008;
  const mounted = count === 10001 || restore;
  if (mounted) count = input.count(10000);
  const options = [];
  for (let i = 0; i < count; i++) options.push(input.frame());
  const meshCount = input.count(10000);
  const meshes = Array.from({ length: meshCount }, () => new Mesh());
  // The optional folded pose shares the free mesh's topology. Build a
  // separate BVH because the optimal triangle ordering can differ.
  const folds = Array.from({ length: meshCount }, () => new Mesh());
  const entries = [], supports = [], joints = [];
  if (restore && (meshCount === 0 || !count)) throw new Error('empty attachment query');
  let cards = null, cardConnector = null;
  const hidden = [];
  let cardPose = new Frame();
  for (let k = 0; k < meshCount; k++) {
    const g = meshes[k];
    const n0 = input.count();
    const raw = mounted && !n0 ? assembly(input) : geometry(input, n0);
    g.setPoints(raw.pts); g.setFaces(raw.faces);
    const n = g.n, nf = g.nf;
    const body = input.count(nf);
    if (body) for (let j = body; j < nf; j++) g.C[j] = 1;
    if (nf === 0) throw new Error('empty triangle set');
    const folded = input.count(3);
    if (folded) {
      const fold = folds[k];
      fold.F = g.F.slice(); fold.C = g.C.slice(); fold.nf = nf;
      const pts = [];
      if (folded === 1) {
        for (let j = 0; j < 3 * n; j++) pts.push(input.number());
      } else {
        // variation.folded uses the same rows and indices. Only
        // generate normals and colours if this pose is selected.
        const rows = input.count(n), width = Math.trunc(n / (rows + 1));
        if (rows < 1 || width < 2 || width * (rows + 1) !== n) throw new Error('invalid fold grid');
        for (let j = 0; j < n; j++) {
          const px = g.P[3 * j], py = g.P[3 * j + 1], pz = g.P[3 * j + 2];
          const u = Math.trunc(j / width) / rows, d = (2 * (j % width)) / (width - 1) - 1;
          const rim = u * u * d * d;
          pts.push(px * (1 - 0.25 * rim), py + (folded === 3 ? 0.039 * pz : 0.16) * rim, pz);
        }
      }
      fold.setPoints(pts);
      fold.buildTree();
    }
    if (restore && k + 1 === meshCount) {
      if (input.number() !== -1 || input.count(1) !== 1) throw new Error('missing card support');
      cardPose = input.pose();
      cards = g.F; cardConnector = g.C;
      g.setFaces([]);
      for (let i = 0; i < entries.length; i++) {
        const list = [];
        hidden.push(list);
        const ranges = input.count(10000);
        for (let r = 0; r < ranges; r++) {
          const first = input.count(), length = input.count();
          if (first % 3 || length % 3 || first + length > 3 * nf) throw new Error('invalid card range');
          for (let j = first / 3; j < (first + length) / 3; ++j) list.push(j);
        }
      }
      break;
    }
    g.buildTree();
    // A negative radius marks immovable stem geometry.
    const radius = input.number();
    const nm = input.count();
    for (let i = 0; i < nm; i++) {
      const m = input.pose();
      if (radius < 0) {
        const s = new Instance(g, m);
        s.wood = mounted && radius === -2;
        s.set(m); s.tighten();
        supports.push(s);
      } else {
        if (mounted) { const first = input.count(), end = input.count(), r = input.number(); joints.push(new Joint(first, end, r)); }
        entries.push({ mesh: k, m, rank: m.bounds(g.root()).hi.sub(m.o).length(), joint: radius, pick: 0, folded: false });
      }
    }
  }
  // Restoring a native card only adds obstacles. A trial rejected
  // against the fixed host stays rejected in every later pass.
  const blocked = entries.map(() => (restore ? new Uint8Array(count + 1) : null));
  const passes = [];
  for (;;) {
    const fixed = supports.length;
    if (restore) {
      const g = meshes[meshCount - 1];
      const omit = new Uint8Array(cards.length / 3);
      for (const group of hidden) for (const j of group) omit[j] = 1;
      const faces = [], conn = [];
      for (let j = 0; j < omit.length; j++) if (!omit[j]) { faces.push(cards[3 * j], cards[3 * j + 1], cards[3 * j + 2]); conn.push(cardConnector[j]); }
      g.setFaces(faces, conn); g.clearTree();
      if (g.nf) {
        g.buildTree();
        const s = new Instance(g, cardPose);
        s.set(cardPose); s.tighten();
        supports.push(s);
      }
    }
    const result = pass(entries, meshes, folds, supports, options, joints, mounted, restore, blocked, count, lane);
    if (!restore) return result.codes;
    passes.push(result.codes);
    const { best, bestCount } = result;
    if (!bestCount || bestCount === entries.length) break;
    // Preserve original slot order and rebuild the filtered support from
    // its original indices, just like the next iteration in mount.ls.
    if (supports.length > fixed) supports.pop();
    for (let i = entries.length - 1; i >= 0; i--) if (best[i] < 0) {
      entries.splice(i, 1); joints.splice(i, 1); hidden.splice(i, 1); blocked.splice(i, 1);
    }
  }
  return passes;
}

const byKey = (key, descending = false) => (a, b) => {
  const x = key(a), y = key(b);
  return descending ? (x > y ? -1 : y > x ? 1 : 0) : (x < y ? -1 : y < x ? 1 : 0);
};
function pass(entries, meshes, folds, supports, options, joints, mounted, restore, blocked, count, lane = null) {
  const scale = options.map((o) => o.x.length());
  let order = entries.map((_, i) => i).sort(byKey((i) => entries[i].rank, true));
  // Precompute a conservative neighbourhood valid for every trial. All
  // proposals are rotations with scale <= 1 about the same origin.
  const placed = [], reach = [];
  let vertices = 0;
  for (const e of entries) vertices += meshes[e.mesh].n;
  const sparse = options.length > 0 && vertices > 4000000;
  for (const e of entries) {
    const g = meshes[e.mesh];
    const inst = new Instance(g, e.m, sparse);
    if (mounted) inst.insertion = joints[placed.length];
    placed.push(inst);
    let r = 0;
    for (const mesh of [g, folds[e.mesh]]) for (let k = 0; k < mesh.n; k++) r = greater(r, e.m.apply(mesh.point(k)).sub(e.m.o).length());
    const pad = new Vec(r + 0.001, r + 0.001, r + 0.001);
    reach.push(new Box(e.m.o.sub(pad), e.m.o.add(pad)));
  }
  const neighbours = entries.map(() => []);
  const sweep = order.slice().sort(byKey((i) => reach[i].lo.x));
  for (let k = 0; k < sweep.length; k++) {
    const i = sweep[k];
    for (let l = k + 1; l < sweep.length; l++) {
      const j = sweep[l];
      if (reach[i].hi.x < reach[j].lo.x) break;
      if (reach[i].meets(reach[j])) { neighbours[i].push(j); neighbours[j].push(i); }
    }
  }
  // A validation-only pass must identify BOTH participants. Reporting
  // just the later placement can promote the wrong side of a collision.
  if (options.length === 0) {
    const contact = new Array(entries.length).fill(0);
    for (const item of placed) item.set(item.pose);
    for (const i of order) {
      for (const s of supports) if (placed[i].hit(0, s, 0, entries[i].joint, true)) contact[i] = -1;
      for (const j of neighbours[i]) if (j > i && placed[i].hit(0, placed[j], 0)) contact[i] = contact[j] = -1;
    }
    return { codes: contact, best: contact, bestCount: 0 };
  }
  let work = null;
  // Supports in the order to test them: the one hit last comes first.
  const sup = supports.slice();
  let best = [], bestFold = [];
  const rejected = new Array(entries.length).fill(0), start = new Array(entries.length).fill(0);
  let bestCount = entries.length + 1;
  let active = new Array(entries.length).fill(true);
  for (let round = 0; round < 12; round++) {
    let failed = 0, movableConflict = false;
    const retry = new Array(entries.length).fill(false);
    // A proposal can only encounter previously fixed neighbours. Put
    // disjoint work in the same wave, preserving that partial order.
    const level = new Array(entries.length).fill(-1);
    const waves = [];
    for (const i of order) if (active[i]) {
      let n = 0;
      for (const j of neighbours[i]) n = greater(n, level[j] + 1);
      level[i] = n;
      if (n === waves.length) waves.push([]);
      waves[n].push(i);
    }
    const conflict = new Array(entries.length).fill(false);
    const place = (i) => {
      const item = entries[i];
      const freeMesh = meshes[item.mesh], fold = folds[item.mesh];
      if (sparse) {
        if (!work || work.points.length < 3 * freeMesh.n || work.boxes.length < 6 * freeMesh.nodes()) work = new Instance(freeMesh, item.m);
        work.insertion = placed[i].insertion;
      }
      const obj = sparse ? work : placed[i];
      const near = [];
      for (const j of neighbours[i]) if (!active[j] && reach[i].meets(placed[j].world(0))) near.push(j);
      // A ground rosette can already straddle the soil at its base.
      // Allow a pivot that does not sink any deeper.
      let floorY = 0;
      if (supports.length && item.m.bounds(freeMesh.root()).lo.y < 0) {
        for (let k = 0; k < freeMesh.n; k++) floorY = lesser(floorY, item.m.apply(freeMesh.point(k)).y);
      }
      // Try an elastic response at the original position and at
      // each smaller scale before spending more reach on clearance.
      let touchedOther = false;
      const test = (candidate, close, n) => {
        const pose = n === 0 ? item.m : item.m.adjust(options[n - 1]);
        const clear = (mesh) => {
          candidate.mesh = mesh;
          candidate.set(pose);
          if (restore && blocked[i][n]) return false;
          // Any support collision fails the trial; a neighbour collision
          // fails it and counts as a contact. Only whether one exists
          // matters, so quick checks on every obstacle of a group run before
          // full searches, and the obstacle hit moves to the front.
          let k = -1;
          for (let s = 0; s < sup.length && k < 0; s++) if (candidate.quick(sup[s], item.joint, true)) k = s;
          for (let s = 0; s < sup.length && k < 0; s++) if (candidate.search(sup[s], item.joint, true)) k = s;
          if (k >= 0) {
            const t = sup[k]; sup[k] = sup[0]; sup[0] = t;
            if (restore && fold.n === 0) { if (lane) lane.curBlocked = 1; else blocked[i][n] = 1; }
            return false;
          }
          for (let s = 0; s < close.length && k < 0; s++) if (candidate.quick(placed[close[s]])) k = s;
          for (let s = 0; s < close.length && k < 0; s++) if (candidate.search(placed[close[s]])) k = s;
          if (k >= 0) {
            const t = close[k]; close[k] = close[0]; close[0] = t;
            if (lane) lane.curTouched = 1; else touchedOther = true;
            return false;
          }
          if (n !== 0 && candidate.boxes[candidate.box(0) + 1] < 0) {
            const T = candidate.T, P = mesh.P;
            for (let k = 0; k < mesh.n; k++) {
              const y = T[1] * P[3 * k] + T[4] * P[3 * k + 1] + T[7] * P[3 * k + 2] + T[10];
              if (y < floorY - 1e-9) return false;
            }
          }
          return true;
        };
        if (clear(freeMesh)) return 1;
        const smaller = n >= 2 && scale[n - 1] + 1e-5 < scale[n - 2];
        return (n === 0 || smaller) && fold.n !== 0 && clear(fold) ? 2 : 0;
      };
      let n = start[i];
      item.folded = false;
      if (lane) {
        // The lanes share the trials; every lane then applies what the
        // sequential loop would have seen up to the lowest clear trial.
        const pick = lane.search(n, options.length, (m) => test(obj, near, m));
        if (lane.touched) touchedOther = true;
        for (const m of lane.blocked) blocked[i][m] = 1;
        if (pick < 0) n = options.length + 1;
        else {
          n = pick;
          item.folded = lane.outcome === 2;
          obj.mesh = item.folded ? fold : freeMesh;
          obj.set(pick === 0 ? item.m : item.m.adjust(options[pick - 1]));
        }
      } else {
        for (; n <= options.length; n++) {
          const hit = test(obj, near, n);
          if (hit) { item.folded = hit === 2; break; }
        }
      }
      if (n > options.length) {
        obj.mesh = freeMesh;
        obj.set(item.m);
        n = -1;
        conflict[i] = conflict[i] || touchedOther;
        rejected[i]++;
      }
      item.pick = n;
      if (sparse) { placed[i].mesh = obj.mesh; placed[i].set(obj.pose); } else obj.tighten();
    };
    for (const wave of waves) {
      for (const i of wave) place(i);
      for (const i of wave) {
        active[i] = false;
        if (entries[i].pick < 0) { retry[i] = true; failed++; movableConflict = movableConflict || conflict[i]; }
      }
    }
    if (failed < bestCount) {
      bestCount = failed;
      best = entries.map((e) => e.pick);
      bestFold = entries.map((e) => e.folded);
    }
    // A retry cannot dislodge an immovable support. If every
    // trial in the initial pass failed on fixed geometry alone
    // the same candidates will fail regardless of ordering.
    if (!failed || (round === 0 && !movableConflict)) break;
    // Keep the rest of the specimen fixed. Re-seat trapped instances
    // first and reserve clearance on both sides of repeated conflicts.
    for (const i of order) if (entries[i].pick < 0) {
      let failedPose = placed[i];
      if (sparse) {
        work = new Instance(placed[i].mesh, placed[i].pose);
        work.set(placed[i].pose); work.tighten();
        failedPose = work;
      }
      for (const j of neighbours[i]) if (failedPose.hit(0, placed[j], 0)) {
        retry[j] = true;
        const old = greater(0, entries[j].pick);
        const limit = (old ? scale[old - 1] : 1) * (round < 2 ? 0.91 : 0.8);
        for (let t = old; t < options.length; ++t) if (scale[t] <= limit) { start[j] = t + 1; break; }
      }
    }
    active = retry;
    order = order.slice().sort(byKey((i) => rejected[i], true));
  }
  const codes = entries.map((_, i) => best[i] + (bestFold[i] ? count + 1 : 0));
  return { codes, best, bestCount };
}
