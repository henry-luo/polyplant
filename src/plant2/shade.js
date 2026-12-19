// Port of plant2/shade.ls: TreeGen's 48^3 canopy occlusion field. Deposit
// each blade once at its first vertex, then propagate light loss downwards
// to leaves and wood.
const rounded = Math.fround;
function cell(x, h, offset) {
  const k = Math.trunc(Math.floor(((rounded(x) / h + offset) * 48) / 1.7));
  return k < 0 ? 0 : k > 47 ? 47 : k;
}
const index = (a, k, h) => cell(a[k], h, 0.85) + 48 * cell(a[k + 2], h, 0.85) + 2304 * cell(a[k + 1], h, 0.08);
function shade(mesh, vox, h) {
  const rgb = mesh.colors, pts = mesh.positions;
  const n = rgb.length;
  const colors = new Array(n).fill(0.0);
  for (let k = 0; k < n; k += 3) {
    const f = vox[index(pts, k, h)];
    colors[k] = rounded(rgb[k]) * f;
    colors[k + 1] = rounded(rgb[k + 1]) * f;
    colors[k + 2] = rounded(rgb[k + 2]) * f;
  }
  return { ...mesh, colors };
}
export function field(mesh, leaves, p) {
  const vox = new Float64Array(110592);
  const pts = mesh.positions, height = p.height;
  const area = p.leafSize * p.leafSize * 0.48;
  const stride = p.curved ? (p.close ? 2619 : 882) : p.close ? 27 : 18;
  for (let leaf = 0; leaf <= leaves - 1; leaf++) {
    const i = index(pts, leaf * stride, height);
    vox[i] = rounded(vox[i] + area);
  }
  for (let layer = 1; layer <= 47; layer++)
    for (let z = 1; z <= 46; z++)
      for (let x = 1; x <= 46; x++) {
        const i = x + 48 * z + (47 - layer) * 2304;
        const j = i + 2304;
        vox[i] = rounded(vox[i] + 0.86 * (vox[j] * 0.4 + 0.15 * (vox[j - 1] + vox[j + 1] + vox[j - 48] + vox[j + 48])));
      }
  // Convert density to transmission once per voxel. Both meshes read it.
  return Array.from(vox, (x) => 0.18 + 0.82 * Math.exp(x * -1.28));
}
export const apply_field = (mesh, vox, p) => (vox == null || mesh.positions.length === 0 ? mesh : shade(mesh, vox, p.height));
