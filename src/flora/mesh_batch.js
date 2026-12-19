// Port of home_flora/mesh_batch.ls. PolyWorld sends numerical queries to the
// native helper in tools/mesh_fit.cpp. PolyPlant runs the same queries in
// the JavaScript port of that helper (../fit/mesh_fit.js).
import { run } from '../fit/mesh_fit.js';

// Numeric protocol tags are above the maximum 10,000 ordinary trials.
export const BLADES = 10002;
export const SURFACE = 10003;
export const STALKS = 10004;
export const JOINTS = 10005;
export const SITES = 10006;
export const CANOPY = 10007;
export const ATTACHED = 10008;
export const VELVET = 10009;

// Tests and tools may observe every query (arguments, result and time).
let observer = null;
export const observe = (f) => { observer = f; };
// `streams` queries return arrays of numeric streams, others plain JSON.
export function query(args, streams = false, suffix = '') {
  if (!observer) return run(args);
  const t0 = performance.now();
  const result = run(args);
  observer(args, streams, result, performance.now() - t0);
  return result;
}

// Organ meshes stay in their own local frame. Only the poses are expanded.
export const mesh = (data, i = 0) => ({
  positions: data[i].map((x) => x * 1.0),
  normals: data[i + 1],
  uvs: data[i + 3],
  colors: data[i + 2],
  indices: data[i + 4],
  patchGrids: data[i + 5],
});
