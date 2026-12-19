// Port of plant2/surface_grid.ls: the lattice, value noise, bark finishes
// and the bark and leaf painters. PolyWorld packs each painted map top row
// first for its PNG encoder. PolyPlant keeps source row zero first.
// Stroke relief, conifer skins and the paper, ringed and layered barks
// are not part of this port.
import * as rng from '../botany/random.js';
import * as mask from './leaf_mask.js';
import { raise, error } from '../lambda/core.js';

const wrap = (i, n) => ((i % n) + n) % n;
export function sample(data, u, v, w, h) {
  const x = u * w, y = v * h;
  const i = Math.trunc(Math.floor(x)), k = Math.trunc(Math.floor(y));
  const l = wrap(i, w), r = (l + 1) % w, d = wrap(k, h) * 256, t = (d + 256) % (h * 256);
  const dx = x - i, dy = y - k;
  const a = dx * dx * (3.0 - 2.0 * dx), b = dy * dy * (3.0 - 2.0 * dy);
  const left = data[d + l], above = data[t + l];
  const lo = left + (data[d + r] - left) * a;
  const hi = above + (data[t + r] - above) * a;
  return lo + (hi - lo) * b;
}
export function lattice(seed) {
  const out = new Float64Array(65536);
  for (let k = 0; k < 65536; k++) out[k] = Math.fround(rng.draw(seed + 13, k));
  return out;
}
// The two nearest sites determine the crack width. Track both directly
// instead of allocating and sorting nine distances for each sample.
export function distances(data, u, v, w, h) {
  const x = u * w, y = v * h;
  const i = Math.trunc(Math.floor(x)), k = Math.trunc(Math.floor(y));
  // The three rows use the same wrapped columns and fractional position.
  const col = wrap(i, w), left = (col + w - 1) % w, right = (col + 1) % w, fx = x - i, fy = y - k;
  let first = 1e10, second = 1e10;
  for (let dy = -1; dy <= 1; dy++) {
    const row = wrap(k + dy, h) * 256;
    for (let dx = -1; dx <= 1; dx++) {
      const q = row + (dx < 0 ? left : dx > 0 ? right : col);
      const ax = dx + data[q] - fx, ay = dy + data[(q + 8117) % 65536] - fy;
      const d = ax * ax + ay * ay;
      if (d < first) { second = first; first = d; } else if (d < second) second = d;
    }
  }
  return Math.sqrt(second) - Math.sqrt(first);
}
const noise = sample;
const cells = distances;
const sat = (x) => (x < 0.0 ? 0.0 : x > 1.0 ? 1.0 : x);
function smooth(x) {
  const t = sat(x);
  return t * t * (3.0 - 2.0 * t);
}
const band = (x, k) => 1.0 - smooth(Math.abs(x) * k);
// Uint8ClampedArray ties round to the even neighbour, including for normals.
export function byte(x) {
  return channel(x);
}
function channel(x) {
  const t = x > 255.0 ? 255.0 : x < 0.0 ? 0.0 : x;
  const i = Math.trunc(t);
  return t - i === 0.5 ? i + (i % 2) : t - i > 0.5 ? i + 1 : i;
}
const cavity = (center, sum, n, d) => 0.22 * sat(((sum * 0.25 - center) * n * 0.013) / d);
// Height was rounded to float32 when the sample entered the row. Keep full
// wrapped derivatives, including both edges of the atlas. Rows are stored
// with row zero first, so row y of the source is row y of each map.
export function relief_maps(n, h, surface, wood) {
  const normal = new Uint8Array(4 * n * n).fill(255);
  const orm = Uint8Array.from(surface);
  const strength = wood ? 0.008 : 0.009;
  const d1 = Math.max(2, Math.trunc(n / 256)), d2 = Math.max(4, Math.trunc(n / 64));
  for (let y = 0; y < n; y++) {
    const row = y * n;
    const down = ((y + n - 1) % n) * n, up = ((y + 1) % n) * n;
    const lo1 = ((y + n - d1) % n) * n, hi1 = ((y + d1) % n) * n;
    const lo2 = ((y + n - d2) % n) * n, hi2 = ((y + d2) % n) * n;
    for (let x = 0; x < n; x++) {
      const j = 4 * (row + x);
      const l = h[row + ((x + n - 1) % n)], r = h[row + ((x + 1) % n)], b = h[down + x], t = h[up + x];
      const dx = (l - r) * n * strength, dy = (b - t) * n * strength;
      const f = 127.0 / Math.sqrt(dx * dx + dy * dy + 1.0);
      normal[j] = byte(128.0 + dx * f);
      normal[j + 1] = byte(128.0 + dy * f);
      normal[j + 2] = byte(128.0 + f);
      if (wood) {
        // The first occlusion radius reads exactly the four normal samples.
        const center = h[row + x];
        const sum1 = h[row + ((x - d1 + n) % n)] + h[row + ((x + d1) % n)] + h[lo1 + x] + h[hi1 + x];
        const sum2 = h[row + ((x - d2 + n) % n)] + h[row + ((x + d2) % n)] + h[lo2 + x] + h[hi2 + x];
        const amount = cavity(center, l + r + b + t, n, 1) + cavity(center, sum1, n, d1) + cavity(center, sum2, n, d2);
        orm[j] = byte(orm[j] * (1.0 - amount));
      }
    }
  }
  return { normal, orm };
}

// Trunk displacement and texture painting must use the same fissures.
const cut = (x, width) => smooth(1 - Math.abs(x) / width);
function seam_pattern(s, data, x, y, v, chip, grain, grit) {
  const seam = cells(data, x + 0.011 * chip, y, s.w, s.h);
  const hole = noise(data, x, y, s.holeW, s.holeH) + 0.11 * grit;
  const lip = cut(seam - 0.26, 0.23);
  const channelDepth = sat(0.89 * cut(seam, s.shag ? 0.24 : 0.32) + 0.26 * sat((hole - 0.69) * 7));
  let split = 0.0;
  if (s.shag) {
    const a = v * s.along + 0.67 * grain + 0.14 * chip;
    split = cut(2 * Math.abs(a - Math.floor(a + 0.5)), 0.31) * sat(1.18 * hole);
  }
  let groove;
  if (s.gold) {
    const a = x * s.across + 0.73 * grain + y * s.along;
    groove = Math.max(channelDepth, 0.41 * cut(2 * Math.abs(a - Math.floor(a + 0.5)), 0.26));
  } else groove = channelDepth + 0.53 * split;
  return { lift: 0.177 * lip + 0.15 * grain + 0.1 * (hole - 0.5) + 0.16 * split, channel: groove,
    stain: 0.15 * grain + (s.red ? 0.37 * (hole - 0.45) + 0.24 * lip * sat(1.3 * hole) : 0.18 * (hole - 0.45)) };
}
// The trunk and painted maps use identical tile boundaries and relief.
const ridge = (t) => Math.abs(t - Math.floor(t + 0.5)) * 2;
function plates(s, data, x, y, grain, chip, face) {
  const w = s.w, h = s.h, u = x * w, v = y * h;
  if (s.block) {
    const col = u + 0.21 * grain + 0.06 * chip;
    const a = ridge(col), b = ridge(v + 0.54 * noise(data, Math.floor(col) / w, y, w, 3) + 0.075 * chip);
    return { channel: Math.max(cut(a, 0.25), cut(b, 0.21)), lift: 0.18 * Math.min(a, b), stain: 0.0 };
  }
  if (s.diamond) {
    const a = ridge(u + v + 0.49 * noise(data, x, y, w, h)), b = ridge(u - v + 0.45 * grain + 0.36 * noise(data, x, y, w, 4));
    return { channel: Math.max(cut(a, 0.36) * sat(1.1 + 1.14 * grain), cut(b, 0.31) * sat(0.98 - 1.13 * chip)), lift: 0.24 * a * b, stain: 0.0 };
  }
  if (s.scaly) {
    const q = ridge(u + 0.26 * Math.sin(v * 2 * Math.PI)), lip = ridge(v + 0.39 * q ** 2 + 0.22 * chip);
    return { lift: 0.19 * face + 0.17 * cut(lip - 0.32, 0.31), stain: 0.14 * Math.cos(2 * Math.PI * v),
      channel: Math.max(cut(lip, 0.26), 0.62 * cut(q, 0.23)) };
  }
  const a = cells(data, x + 0.012 * chip, y, s.cw, s.ch), b = cells(data, x, y, s.fw, s.fh);
  return { channel: Math.min(1.0, cut(a, 0.31) + 0.54 * cut(b, 0.2)), lift: 0.19 * face + 0.22 * grain + 0.2 * chip,
    stain: 0.0, fleck: 0.38 * cut(b - 0.14, 0.095) };
}
function fibres(s, data, x, y, chip, grit, grain, face) {
  const iron = s.iron, box = s.box, strand = s.strand, shag = s.shag;
  const seam = cells(data, x, y, s.w, s.h);
  const fibre = noise(data, x + 0.002 * grit, y, s.fw, s.fh);
  const t = y * s.along;
  const tear = cut(ridge((shag ? 1 : 3) * t + 0.5 * grain + 0.1 * chip), shag ? 0.29 : 0.18);
  const channel = cut(seam, iron ? 0.38 : box ? 0.24 : 0.2);
  if (iron) return { channel: sat(channel + 0.3 * cut(fibre - 0.41, 0.18) + 0.26 * tear),
    lift: 0.26 * face + 0.12 * chip, stain: -0.16 + 0.2 * grain };
  if (box) return { channel: Math.max(channel, 0.65 * tear), lift: 0.16 * chip + 0.12 * fibre, stain: 0.1 * grain + 0.11 * face };
  if (shag) return { channel: Math.max(channel, tear * (0.65 + grain * 0.66)),
    lift: 0.33 * (t + 0.5 * grain - Math.floor(t + 0.5 * grain)) + 0.19 * face, fleck: 0.64 * tear, stain: 0.0 };
  const loose = cut(fibre - 0.53, strand ? 0.12 : 0.24);
  return { lift: (strand ? 0.49 : 0.29) * (fibre - 0.5) + 0.09 * face,
    channel: sat(channel * (strand ? 0.62 : 0.35) + 0.37 * loose),
    stain: strand ? 0.31 * grain + 0.22 * loose : 0.14 * face };
}
function pores(s, data, x, y, drift, grain, chip, grit) {
  const satin = s.satin;
  const yy = y - 0.048 * grain - 0.012 * chip + 0.01 * drift;
  const lines = noise(data, x, yy, s.w, s.h);
  const pore = sat((lines + 0.08 * grit - 0.7) * 8);
  const strength = s.strength;
  return { lift: strength * (0.1 * cut(lines - 0.7, 0.092) + 0.071 * noise(data, x, yy, 6, s.along)) + 0.065 * grain,
    channel: pore * 0.46 * strength, stain: satin ? 0.23 * noise(data, x, yy, 3, s.dots) - 0.18 * pore : 0.12 * drift - 0.22 * pore * strength };
}
function patches(s, data, x, y, u, v, drift, grain, chip, grit) {
  const plane = s.plane;
  const patch = noise(data, x, y, s.w, s.h) + 0.119 * chip + 0.042 * grit;
  const stage = sat(patch) * 3.99, lip = cut(ridge(stage), 0.22), tone = Math.floor(stage) / 3;
  let ink = 0.0;
  if (!plane) {
    const path = u * s.along + 0.42 * Math.sin(12 * Math.PI * v + 1.4 * drift) + 0.128 * Math.sin(36 * Math.PI * v) + 0.28 * grain;
    ink = cut(ridge(path), 0.095) * sat((noise(data, u, v, s.across, s.freq) - 0.45) * 9);
  }
  return { channel: 0.133 * lip + 0.31 * ink, lift: 0.129 * tone + 0.065 * lip,
    stain: (tone - 0.5) * (plane ? 0.64 : 0.29) + 0.12 * drift - 0.68 * ink, fleck: tone };
}
function curled(s, data, x, y, chip, grit) {
  const layer = noise(data, x, y, s.w, s.h) + 0.17 * chip + 0.074 * grit;
  const phase = layer * 2.92, seam = cut(ridge(phase), 0.26), flap = cut(ridge(phase - 0.105), 0.21);
  return { channel: 0.61 * seam, lift: 0.24 * (phase - Math.floor(phase)) + 0.122 * flap,
    stain: 0.63 * (layer - 0.5) + 0.21 * flap - 0.19 * seam, fleck: sat(1.6 * layer - 0.32) };
}
function shell(s, data, x, y, grain, chip, grit, face) {
  const sheet = s.sheet, long = s.long, pale = s.pale, lace = s.lace;
  const patch = lace ? cells(data, x, y, s.w, s.h) * 0.48 + 0.3 * face + 0.14 * grain
    : noise(data, x, y, s.pw, s.ph) + 0.18 * chip + 0.07 * grit;
  const terrace = patch * (lace ? 6 : sheet ? 3 : 4), r = ridge(terrace);
  const layer = sat((Math.floor(terrace) + 0.5) / 4);
  const path = pale ? cut(ridge(x * s.w + 0.32 * Math.sin(2 * Math.PI * y * s.h) + 0.085 * Math.sin(6 * Math.PI * y * s.h) + 0.4 * grain), 0.1) *
    sat((noise(data, x, y, s.w, 4) - 0.62) * 10) : 0.0;
  return { channel: cut(r, sheet ? 0.37 : 0.2) * (sheet ? 0.54 : long ? 0.39 : 0.115) + 0.24 * path,
    lift: (sheet ? 0.3 : long ? 0.18 : 0.062) * layer + 0.12 * cut(r - 0.27, 0.2),
    stain: (layer - 0.45) * (pale ? 0.32 : long ? 0.87 : 1.12) - 0.73 * path, fleck: 1 - layer };
}
function fine_grain(s, data, x, y, u, v, drift, grain, chip, face) {
  const crack = cells(data, x, y, s.w, s.h);
  const dash = sat((noise(data, u, v + 0.01 * grain, s.w, s.fh) - 0.78) * 8);
  return { channel: 0.39 * cut(crack, 0.16) * sat(0.58 + 0.93 * drift) + 0.19 * dash, lift: 0.09 * grain + 0.051 * chip,
    stain: -0.2 * dash + 0.12 * grain + 0.19 * (face - 0.5) };
}
const seam_band = (t, width) => cut(t - Math.floor(t + 0.5), width);
export function finish_pattern(s, data, x, y, u, v, drift, grain, chip, grit, face) {
  if (s.seam) return seam_pattern(s, data, x, y, v, chip, grain, grit);
  if (s.grain) return fine_grain(s, data, x, y, u, v, drift, grain, chip, face);
  if (s.curled) return curled(s, data, x, y, chip, grit);
  if (s.patches) return patches(s, data, x, y, u, v, drift, grain, chip, grit);
  if (s.shell) return shell(s, data, x, y, grain, chip, grit, face);
  if (s.fibres) return fibres(s, data, x, y, chip, grit, grain, face);
  if (s.pores) return pores(s, data, x, y, drift, grain, chip, grit);
  if (s.net) {
    const net = cells(data, x + 0.021 * Math.sin(y * Math.PI * 4), y, s.w, s.h), fork = cells(data, x, y, s.fw, s.fh);
    return { lift: 0.2 * cut(net - 0.24, 0.26), channel: Math.max(cut(net, 0.27), cut(fork, 0.17) * (0.53 + 0.65 * grain)), stain: 0.0 };
  }
  if (s.plates) return plates(s, data, x, y, grain, chip, face);
  if (s.folds) {
    const folds = s.w * x + 0.43 * drift + 0.083 * chip;
    const split = seam_band(folds, 0.175) * sat(0.93 + 1.15 * grain);
    const rim = seam_band(folds - 0.136, 0.19), fibre = noise(data, x + 0.013 * grain, y, s.fw, s.fh) - 0.5;
    const lines = seam_band(y * s.h + 0.69 * grain + 0.26 * chip, 0.13) * sat(0.59 - 1.27 * drift);
    return { channel: 0.67 * split + (s.cabbage ? 0.62 : 0.34) * lines, lift: 0.17 * rim + 0.22 * fibre + 0.086 * (face - 0.5),
      stain: 0.16 * rim + 0.46 * fibre + 0.21 * drift - 0.21 * lines, fleck: rim };
  }
  if (s.fluted) {
    const flutes = noise(data, x, y, s.w, s.h);
    const wrinkle = noise(data, u, v + 0.012 * drift + 0.004 * grain, s.across, s.wrinkle);
    const line = sat((wrinkle + 0.065 * grit - 0.76) * 7);
    const mottled = noise(data, x, y, s.across, s.spots);
    return { channel: 0.18 * line + (s.horn ? 0.28 : 0.104) * cut(flutes - 0.23, 0.22),
      lift: (s.horn ? 0.39 : 0.14) * (flutes - 0.5) + 0.039 * wrinkle,
      stain: 0.24 * (flutes - 0.5) + 0.153 * (mottled - 0.5) - 0.117 * line +
        (s.green ? 0.12 * cut(mottled - 0.68, 0.19) : 0.0) };
  }
  const yy = v + 0.016 * drift + 0.006 * grain + 0.002 * grit;
  const mark = noise(data, u, yy, s.w, s.h);
  const dash = sat((mark + 0.039 * grit - 0.703) * 9), lip = cut(mark - 0.694, 0.091);
  const stripe = noise(data, u, yy, s.stripeW, s.stripeH);
  const crack = s.red ? cut(cells(data, x, y, s.crackW, s.crackH), 0.25) * sat(0.37 - 1.45 * drift) : 0.0;
  return { channel: 0.38 * dash + crack, lift: 0.13 * lip + 0.12 * (stripe - 0.5) + 0.06 * grain,
    stain: (s.satin ? 0.55 : 0.136) * (stripe - 0.5) + (s.satin ? 0.4 : 0.17) * lip - 0.26 * dash, fleck: lip };
}
// Gum bark ages in patches. Trunk relief and both painters use the same
// boundary and select a single precomputed colour for the patch.
export function shed(s, data, u, v, drift, grain, chip, grit) {
  const nx = s.w, ny = s.h;
  const x = u + 0.049 * drift + 0.014 * grain + 0.005 * chip, y = v + 0.083 * grain + 0.026 * chip;
  const age = noise(data, x, y, nx, ny) * 0.76 + 0.24 * noise(data, x, y, nx * 3, ny * 3) + 0.037 * chip + 0.014 * grit;
  const boundary = Math.min(Math.abs(0.36 - age), Math.min(Math.abs(0.58 - age), Math.abs(0.72 - age)));
  const edge = Math.max(0.0, 1 - 58 * boundary) ** 2;
  const patch = s.layers[age < 0.36 ? 0 : age < 0.58 ? 1 : age < 0.72 ? 2 : 3];
  return { channel: edge * s.contrast * 0.31, lift: 0.047 * drift + 0.016 * grain + s.contrast * (0.133 * patch.age - 0.09 * edge),
    stain: s.contrast * (patch.age - 0.47 - 0.14 * edge), fleck: patch.age, tint: patch.tint };
}
// Conifer skins, birch and larch bark, and the ridged barks of the other
// Plant2 trees are not part of this port.
export function special_pattern(f, x, y, u, v, drift, grain, chip, grit, face, eye, rim) {
  if (f.evergreen || f.aspen || f.birch) raise(error('Plant2 bark ' + f.type + ' of ' + f.species + ' is not ported'));
  if (['plate', 'furrowed', 'fine', 'paper', 'mottled', 'rainbow', 'ringed'].includes(f.type)) return null;
  raise(error('Plant2 bark ' + f.type + ' of ' + f.species + ' is not ported'));
}
export function layer_tint(f, a) {
  if (f.type === 'lace' && f.species === 'Kauri') return [0.975 + 0.041 * a, 1.0, 0.982 + 0.041 * a];
  if (f.type === 'lace' && f.species === 'American Sycamore') return [1.0, 0.96 + 0.071 * a, 0.86 + 0.29 * a];
  if (['lace', 'spotted'].includes(f.type)) return [0.98 + 0.13 * a, 1.0, 0.98 - 0.22 * a];
  if (f.type === 'satin' && f.species === 'Tibetan Cherry') return [1.0, 0.92 + 0.75 * a, 0.89 + 0.93 * a];
  if (f.type === 'scroll' && ['Paperbark Maple', 'Andean Polylepis'].includes(f.species)) return [0.94 + 0.092 * a, 0.81 + 0.36 * a, 0.78 + 0.48 * a];
  if (f.type === 'paper' && f.species === 'River Birch') return [0.95 - 0.09 * a, 1.18 - 0.38 * a, 1.43 - 0.61 * a];
  if (f.type === 'smooth' && f.species === 'Quiver Tree') return [1.02, 0.88 + 0.21 * a, 0.74 + 0.52 * a];
  if (f.type === 'fibrous' && f.species === 'English Yew') return [1.08 - 0.24 * a, 0.96 + 0.14 * a, 0.91 + 0.24 * a];
  return null;
}
// Rows first to stop - 1 of an n-pixel bark map, row zero first.
export function bark_rows(p, f, n, first, stop) {
  const data = f.data, seed = p.seed;
  const tw = f.w, th = f.h, fw = f.fw, fh = f.fh;
  const finish = f.finish, plainFine = f.plainFine && f.finish == null && !f.evergreen;
  const plainPaper = f.type === 'paper' && !f.birch, layeredSkin = ['mottled', 'rainbow'].includes(f.type);
  const plainRing = f.type === 'ringed' && !f.evergreen;
  if (plainPaper || layeredSkin || plainRing) raise(error('Plant2 bark ' + f.type + ' is not ported'));
  const aspen = f.aspen, ringed = f.type === 'ringed', columns = aspen ? 2 : 4;
  const special = f.evergreen || f.aspen || f.birch || ['reticulate', 'fibrous', 'scaly'].includes(f.type);
  const ashScale = f.type === 'ironbark' ? 0.2 : 0.74;
  const gum = f.gum, evergreen = f.evergreen, skinWeight = f.skinWeight;
  const pitMask = f.mask;
  const factor = f.factor, depth = f.depth, lean = f.lean;
  const cw = f.type === 'plate' ? 27 : 44, ch = f.type === 'plate' ? 19 : 11;
  const tint = p.tint, weather = p.weathering, lichen = p.lichen;
  const ridges = p.ridges, roughness = p.roughness, young = p.skinMix;
  const lichenEdge = 0.83 - lichen * 0.39, lichenSpread = Math.min(1.0, lichen * 4);
  const sites = f.sites.flatMap((s) => [s.size, s.x, s.y, s.slant, s.stretch]);
  const total = (stop - first) * n;
  const h = new Float64Array(total);
  const albedo = new Uint8Array(total * 4).fill(255), orm = new Uint8Array(total * 4);
  for (let row = first; row < stop; row++) {
    const v = (row + 0.5) / n, sy = v * 3, fold = (lean * Math.sin(2 * Math.PI * v)) / 6.283185;
    for (let col = 0; col < n; col++) {
      const u = (col + 0.5) / n, index = row * n + col, j = ((row - first) * n + col) * 4;
      const drift = noise(data, u, v, 5, 3) - 0.5, grain = noise(data, u, v, 15, 8) - 0.5;
      const chip = noise(data, u, v, 47, 31) - 0.5, grit = noise(data, u, v, 133, 119) - 0.5;
      const sx = u * columns, k = (Math.trunc(sy) * 4 + Math.trunc(sx)) * 5, size = sites[k];
      let ox = 0.0, oy = 0.0, scar = 0.0, core = 0.0, wound = 0.0, rim = 0.0, ring = 0.0;
      if (size > 0 && !ringed) {
        const dy = (sy - Math.floor(sy) - sites[k + 2]) / size;
        const dx = (sx - Math.floor(sx) - sites[k + 1]) / size + dy * sites[k + 3];
        const d2 = aspen ? (0.94 * Math.abs(dx) + 1.24 * Math.abs(dy + 0.57 * dx * dx)) ** 2 : 1.44 * dx * dx + sites[k + 4] * dy * dy;
        if (d2 < 0.105) {
          const bend = (1 - smooth(d2 / 0.105)) * size;
          const d = Math.max(0.0, Math.sqrt(d2) * 7.6 + chip * 0.29 + grit * 0.17);
          ox = -dx * bend * 0.188;
          oy = dy * bend * 0.054;
          core = 1 - smooth((d - 0.27) * 2.6);
          wound = band(d - 0.53, 6.0);
          rim = band(d - 0.86, 2.75) * (0.91 + grain);
          scar = 0.41 * rim - 0.39 * wound - 0.32 * core;
          ring = Math.sin(d * 30 + 1.9 * grit) * (1 - smooth(d * 0.74));
        }
      }
      const x = u + 0.061 * drift + 0.024 * grain + 0.009 * chip + 0.003 * grit + fold + ox;
      const y = v + 0.058 * grain + 0.016 * chip + 0.005 * grit + oy;
      const face = gum != null ? 0.0 : noise(data, x, y, fw, fh);
      const dust = rng.draw(seed, index) - 0.5;
      const fibre = noise(data, x, y, 98, 18) - 0.5, thread = noise(data, x + 0.002 * grit, y, 237, 48) - 0.5;
      const flake = noise(data, x, y, 86, 93) - 0.5, pore = noise(data, x, y, 213, 237) - 0.5;
      const streak = noise(data, x, y, 42, 7) - 0.5, mottling = noise(data, u, v, 7, 10) - 0.5;
      let shadow = 0.0, base = 0.0, fresh = 0.0, ash = 0.0, tone0 = 0.0;
      let layerTint = null;
      if (gum != null) {
        const q = shed(gum, data, u, v, drift, grain, chip, grit);
        const groove = sat(q.channel), relief = scar + depth * q.lift;
        layerTint = q.tint;
        shadow = groove * 0.57;
        base = 0.48 + relief + 0.016 * fibre + 0.019 * streak + 0.017 * pore;
        fresh = 0.09 + 0.24 * groove;
        tone0 = 0.987 + q.stain + 0.11 * drift + 0.061 * grain + 0.052 * streak + 0.033 * chip;
      } else if (plainFine) {
        const line = band(fibre + 0.05 * thread, 14) * smooth(2 * chip + 0.57);
        const mark = smooth((noise(data, x, y, 14, 92) + 0.12 * grit - 0.77) * 7);
        base = 0.44 + 0.16 * grain + 0.19 * streak + 0.09 * fibre + 0.09 * thread - 0.17 * line - 0.14 * mark + scar;
        shadow = 0.34 * line + 0.23 * mark;
        ash = (0.31 + 0.43 * drift) * (1 - young);
        tone0 = 0.97 + 0.36 * drift + 0.2 * chip + 0.19 * grain + 0.18 * streak + 0.12 * flake;
      } else if (finish != null || special) {
        const q = finish != null ? finish_pattern(finish, data, x, y, u, v, drift, grain, chip, grit, face)
          : special_pattern(f, x, y, u, v, drift, grain, chip, grit, face, sat(core + wound), rim);
        const peeled = q.fleck ?? 0.0;
        if (q.fleck != null) layerTint = layer_tint(f, peeled);
        const channelDepth = q.channel, lift = q.lift, stain = q.stain;
        const relief = scar + depth * (evergreen ? lift - 0.57 * channelDepth : lift - 0.56 * channelDepth + 0.1 * (face - 0.5));
        const groove = sat(channelDepth), line = smooth((groove - 0.36) * 2.4);
        const fibres = (0.21 * fibre + 0.16 * thread + 0.1 * streak) * skinWeight;
        shadow = sat(0.51 * groove + 0.39 * line + 0.1 * skinWeight * flake);
        base = 0.46 + relief + fibres + 0.07 * pore - 0.12 * line;
        fresh = sat(0.48 * groove + 0.72 * peeled + 0.11 * grain);
        ash = sat(0.21 + 0.29 * grain + 0.27 * drift - 0.51 * shadow) * ashScale * (1 - young);
        tone0 = 0.94 + stain + 0.16 * grain + 0.11 * drift + fibres + 0.11 * flake + 0.12 * chip + 0.32 * relief;
      } else {
        const edge = cells(data, x, y, tw, th);
        const groove = 1 - smooth(edge * factor + 0.32 * chip);
        const relief = scar + depth * (0.52 * (face - 0.5) + 0.26 * chip - 0.62 * groove);
        const small = cells(data, x + 0.004 * flake, y + 0.008 * fibre, cw, ch);
        const broken = (1 - smooth((small + 0.028 * thread) * 6.8)) * smooth(0.58 + 1.6 * grain + 0.9 * chip + 0.71 * flake);
        const cleft = 1 - smooth((edge + 0.045 * thread + 0.035 * pore) * 10);
        const splinter = band(fibre + 0.16 * thread + 0.05 * grit, 13.0);
        const cross = noise(data, x, y + 0.019 * thread, 29, 152);
        const cut = smooth((cross + 0.21 * pore + 0.41 * chip - 0.76) * 6);
        const bevel = band(small - 0.146, 12.0);
        const peeling = (0.5 + grain) * (0.43 + 0.71 * flake + 0.37 * thread);
        const chips = (bevel * 0.6 + cut * 0.4) * peeling;
        const striation = 0.25 * fibre + 0.15 * thread + 0.16 * streak + 0.085 * grit;
        shadow = sat(0.46 * groove + 0.46 * cleft + 0.48 * broken + 0.23 * splinter + 0.18 * cut);
        base = 0.62 + relief + striation - 0.16 * cleft - 0.34 * broken - 0.124 * splinter - 0.13 * cut + 0.14 * chips;
        fresh = sat(0.45 * groove + 0.5 * cut + 0.33 * broken + 0.41 * streak - 0.24 * drift);
        ash = smooth(0.34 + 0.86 * drift + 0.58 * mottling + 0.93 * streak + 0.37 * flake) * (1 - shadow) * (1 - young);
        tone0 = 1.02 + 0.38 * (face - 0.5) + 0.2 * grain + 0.2 * chip + striation + 0.13 * flake + 0.33 * chips;
      }
      const fleck = noise(data, x * 2, y * 2, 223, 177) - 0.5;
      const hair = noise(data, (x + 0.0016 * pore) * 3, y, 227, 109) - 0.5;
      const fine = 0.41 * fleck + 0.29 * hair + 0.3 * dust;
      const pit = smooth((pore + 0.63 * fine + 0.22 * grit - 0.33) * 10);
      const crack = band(thread + 0.46 * hair + 0.14 * dust, 10.0) * smooth((grain + fibre + 0.32) * 2);
      const worn = smooth(0.48 + 0.74 * mottling + 1.1 * chip + 0.97 * streak + 0.61 * fine);
      const scuff = smooth((flake + 0.6 * pore + 0.62 * grit + fine * 0.62 - 0.31) * 10) * worn;
      const splinters = 0.36 * hair + 0.28 * fleck + 0.18 * dust - 0.27 * crack - 0.39 * pit + 0.28 * scuff;
      const weathered = pitMask * (0.48 + 0.54 * worn) * (1 - 0.55 * shadow);
      const mature = base + (0.26 * splinters + 0.11 * scuff) * weathered + 0.09 * ring;
      const light = tone0 + (splinters + 0.13 * scuff) * weathered + 0.13 * ring + 0.17 * rim - 0.21 * core;
      const lenticel = young > 0 ? smooth((noise(data, u, v, 24, 180) + 0.08 * grit - 0.73) * 8) : 0.0;
      const height = mature + (0.46 + 0.11 * grain + 0.07 * streak + 0.045 * hair + 0.057 * lenticel - mature) * young;
      const value = light + (0.88 + 0.23 * drift + 0.26 * grain + 0.24 * lenticel - light) * young;
      const dark = sat(shadow + 0.42 * wound + 0.34 * core + 0.18 * pit * pitMask) * (1 - young);
      const exposed = sat(fresh + 0.24 * scuff + 0.46 * core + 0.19 * rim) * (1 - young);
      const island = lichen === 0 ? 0.0 : 0.61 * noise(data, u, v, 11, 13) + 0.24 * noise(data, u, v, 34, 39) + 0.15 * noise(data, u, v, 71, 85);
      const border = island + 0.14 * grit + 0.11 * fine + 0.05 * pore - lichenEdge;
      const spread = lichenSpread * (1 - 0.78 * dark);
      const colony = smooth(border * 28) * spread, margin = band(border - 0.022, 29.0) * spread;
      const chalk = sat(0.41 + 0.9 * flake + 0.42 * pore + 0.6 * mottling + 0.43 * margin + 0.7 * fine);
      const texture = 0.115 * grit + 0.16 * pore + 0.09 * dust + 0.09 * flake;
      const faded = weather * smooth(0.56 + 1.4 * drift + 0.85 * mottling + 0.66 * thread - 0.61 * dark);
      const tone = (value + texture + 0.21 * ash + 0.17 * faded) * (1 - dark * 0.58);
      const warmth = 0.19 * exposed - 0.115 * ash - 0.21 * faded;
      const coat = 0.89 * colony, lightness = tone * (1 - coat), mix = margin * 0.76;
      const mossTint = 0.43 * chalk, crustTint = 0.13 * fine;
      for (let c = 0; c < 3; c++) {
        const color = tint[c] * (c === 0 ? 1 + warmth : c === 2 ? 1 - warmth : 1.0);
        const moss = (c === 0 ? 0.28 : c === 1 ? 0.34 : 0.18) + mossTint;
        const crust = (c === 2 ? 0.625 : 0.71) + crustTint;
        const pigment = (layerTint != null ? color * layerTint[c] : color) * lightness + (moss + texture) * coat;
        albedo[j + c] = channel(255 * (pigment + (crust - pigment) * mix));
      }
      const elevation = height + 0.14 * texture + 0.084 * margin + 0.138 * colony;
      h[index - first * n] = Math.fround(elevation * ridges);
      orm[j] = channel(255 * (0.99 - 0.39 * dark + 0.05 * grit));
      orm[j + 1] = channel(255 * (roughness + 0.16 * dark - 0.19 * exposed + 0.13 * ash + texture + 0.12 * fine - 0.12 * colony));
      orm[j + 3] = channel(255 * (0.23 + 0.61 * elevation));
    }
  }
  return { h, albedo, orm };
}
// The profile is constant across a leaf atlas. Both the projected
// silhouette and the direct texture pass evaluate this same outline.
export const outline = (f, x, side, k, arch, n, depth, red, bur) => oak(f, x, side, k, arch, n, depth, red, bur);
function oak(f, x, side, k, arch, n, depth, red, bur) {
  const phase = (f - (red ? 0.182 : 0.12) * x) * n + 0.17 * side + 0.074 * Math.sin(16 * f + k) + 0.083 * k +
    0.053 * Math.sin(f * 27 + 1.3 * side) + 0.036 * side * Math.sin(f * 11 + k);
  const d = Math.abs(phase - Math.floor(phase + 0.5)) * 2;
  const wave = red ? (1 - d) ** 0.79 + 0.176 * Math.sin(3.9 * Math.PI * d) * Math.sin(Math.PI * d) : Math.max(0.0, 1 - d * d) ** 0.65;
  const w = arch ** 0.43 * (0.73 + 0.32 * f) * (1 - depth + depth * wave) * (1 + 0.057 * Math.sin(11 * f + side + k) + 0.038 * Math.sin(23 * f + side * 2));
  if (red) return w * (1 - 0.28 * f ** 7);
  if (bur) return (w + 0.16 * Math.exp(-((f - 0.732) ** 2) * 63)) * (0.89 + 0.13 * f - 0.59 * Math.exp(-((f - 0.46) ** 2) * 162));
  return w + 0.18 * Math.exp(-((f - 0.064) ** 2) * 490);
}

const truthy = (x) => x != null && x !== false && x !== '';
// Rows first to stop - 1 of an n-pixel leaf atlas, row zero first.
export function leaf_rows(p, b, n, data, first, stop) {
  const seed = p.seed;
  const base = p.base, delta = p.tip.map((x, i) => x - p.base[i]);
  const mixed = p.mixed, custom = p.custom, teeth = b.teeth ?? 0;
  const compound = p.compound, narrow = p.narrow, maple = p.maple, analytic = p.analytic;
  const exotic = ['paddle', 'pleated', 'fern', 'succulent', 'seagrape', 'fan'].includes(p.shape);
  const extra = (['round', 'oak'].includes(p.shape) && b.oak == null) || ['Big Sagebrush', 'Coconut Palm', 'Cuban Royal Palm', 'Chilean Wine Palm'].includes(b.blade) ||
    ['fiddle', 'spoon', 'bilobed', 'mitten', 'mixed', 'lobed', 'rhombic'].includes(b.form);
  const altOak = p.shape === 'oak' && b.oak == null, notched = b.form === 'notched';
  const yellowwood = b.blade === 'Outeniqua Yellowwood';
  const youth = b.youth ?? 0.0, flush = b.flush ?? [0.67, 0.71, 0.13];
  const age = b.flush != null ? youth : youth * 0.56;
  const native = p.margin === 'native', veinPattern = p.venation !== 'native', veinWidth = p.veinWidth;
  const formed = b.form != null, lance = ['lance', 'wattle', 'frond'].includes(p.shape), lobed = b.oak != null;
  const elm = b.form === 'elm', strap = b.form === 'strap' || p.shape === 'frond', tulip = p.shape === 'tulip', raceme = p.shape === 'raceme';
  const heart = b.form === 'cordate' || p.shape === 'redbud';
  const keepStem = !(['compound', 'flame', 'silk'].includes(p.shape) || truthy(b.compound) || b.pinnae > 0 || narrow || analytic || ['succulent', 'fern', 'paddle'].includes(p.shape));
  const red = b.oak === 'pointed', bur = b.oak === 'waist';
  const lobes = b.lobes ?? (red ? 5 : 4);
  const depth = b.depth ?? (bur ? 0.54 : red ? 0.57 : 0.46);
  const bend = b.bend ?? 0.0, ribs = b.ribs ?? 8;
  const petiole = b.petiole ?? 0.069, stem = truthy(b.petiole) ? 0.022 : 0.029;
  const taper = p.taper, asymmetry = p.asymmetry, apex = p.apex;
  const split = b.form === 'bilobed' && p.splitTip === 0 ? 0.27 : p.splitTip, notch = p.basalNotch;
  const spots = p.spots, veins = p.veins, rough = p.leafRoughness;
  const rust = [0.47, 0.25, 0.106];
  const trimmed = notch !== 0 || split !== 0;
  const total = (stop - first) * n;
  const h = new Float64Array(total);
  const color = new Uint8Array(total * 4).fill(255), orm = new Uint8Array(total * 4);
  for (let row = first; row < stop; row++) {
    const c = (row + 0.5) / n, high = row >= Math.trunc(n / 2) ? 1 : 0;
    const v = (2 * c - high - 0.021) / 0.958;
    const f = sat((v - petiole) / (0.999 - petiole));
    const arch = Math.sin(Math.PI * f);
    const contour = formed ? mask.form_width(b.form, f, 1, 0, arch, teeth) : 0.0;
    // The offset at the base of an elm switches sides on alternate tiles.
    const offsetContour = elm ? mask.form_width(b.form, f, -1, 0, arch, teeth) : contour;
    const fixed = b.blade != null && !lobed && !narrow ? mask.blade_width(b, f, arch) : null;
    const sword = narrow ? mask.sword(p, b, f, arch, 0.0) : 0.0;
    const simple = lance ? 0.9 * arch ** 0.63 * (0.99 + 0.18 * Math.sin(f * Math.PI * 2)) : 0.87 * arch ** 0.74 * (1.28 - 0.56 * f);
    // A margin uses the row and the side of the midrib, not the column.
    const phase = f * (teeth > 0 ? teeth : 12);
    const leftEdge = native ? 0.0 : mask.edge(p, phase - 0.19);
    const rightEdge = native ? 0.0 : mask.edge(p, phase + 0.19);
    const organ = mixed && high === 1;
    // Each row spans two atlas tiles. Their bending and vein offsets
    // vary with the tile and row only.
    const tile = 2 * high, curve = Math.sin(v * Math.PI);
    const leftBend = curve * (0.035 * Math.sin(v * 4 + tile * 3) - bend);
    const rightBend = curve * (0.035 * Math.sin(v * 4 + (tile + 1) * 3) + bend);
    const leftVein = 0.034 * Math.sin(8 * f + tile), rightVein = 0.034 * Math.sin(8 * f + (tile + 1));
    const tipScale = apex > 0 ? 1 - 0.91 * sat(((f - 1 + apex) * 2) / apex) : 1.0;
    for (let i = 0; i < n; i++) {
      const a = (i + 0.5) / n, right = i >= Math.trunc(n / 2) ? 1 : 0;
      const k = right + tile, u = 2 * a - right;
      const index = row * n + i, j = ((row - first) * n + i) * 4;
      const grain = rng.draw(seed, index) - 0.5;
      const mottled = noise(data, a, c, 25, 28);
      const speck = noise(data, a, c, 151, 167), mottling = noise(data, a, c, 64, 51);
      const z = 2 * u - 1 + (right === 1 ? rightBend : leftBend);
      const x = Math.abs(z), side = z < 0 ? -1 : 1;
      const serration = narrow || extra || exotic || tulip || (!formed && !lobed) ? 0.016 * Math.sin(163 * v + k) + 0.009 * Math.sin(274 * v + side) + 0.014 * (speck - 0.5) : 0.0;
      let outline;
      if (fixed != null) outline = fixed;
      else if (extra) outline = mask.silhouette(p, b, f, x, side, k, arch, speck, serration);
      else if (narrow) outline = sword + (teeth > 0 ? 0.54 * serration : 0.0);
      else if (!formed && !lobed) outline = simple + (lance ? serration * 0.26 : serration);
      else if (formed) {
        const tooth = native && teeth > 0 ? 0.026 * Math.cos(f * Math.PI * 2 * teeth + 0.44 * side + k) + 0.012 * Math.cos(f * Math.PI * 4 * teeth + k) : 0.0;
        const half = elm && (side < 0) === (right === 0) ? offsetContour : contour;
        outline = Math.min(0.94 - bend * arch, half + tooth + 0.004 * (speck - 0.5));
      } else outline = oak(f, x, side, k, arch, lobes, depth, red, bur);
      const margin = side < 0 ? leftEdge : rightEdge;
      const width = narrow ? outline : Math.min(0.974, (outline + margin) * (1 + taper * (f - 0.5) + side * asymmetry * arch) * tipScale);
      const stalk = x < stem && v >= 0 && v < 0.49;
      const trim = trimmed && !organ ? Math.exp(-x * 5) : 0.0;
      const coords = organ ? { x, f, stem: stalk, signed: z, t: narrow ? 0.18 * f : 0.0 } : null;
      const section = organ ? mask.organ(p, b, coords, v, k, speck, grain)
        : analytic ? mask.needles(b, x, v, side, k)
        : narrow ? { inside: v > 0 && v < 1 && x < width, vein: 0.54 * Math.exp(-x * 66) + 0.27 * Math.exp(-Math.abs(Math.sin(x * 39 + 0.9 * f)) * 5) }
        : compound ? mask.sample(p, b, { f, x, side, signed: z, stem: stalk }, v, k)
        : maple ? mask.maple(p, b, f, z, side, k)
        : exotic ? mask.exotic(p, b, f, z, side, k, v, arch, serration, stalk)
        : tulip ? mask.tulip(b, f, x, k, serration)
        : raceme ? mask.raceme(b, f, z)
        : heart ? mask.cordate(p, b, f, z) : null;
      const inside = organ ? section.inside
        : (section != null ? truthy(section.inside) || (keepStem && stalk) : stalk || (f > 0 && f < 1 && x < width)) &&
          (!notched || f <= 0.965 - 0.093 * Math.exp(-x * 11)) && (stalk || f >= notch * trim) && f <= 1 - split * trim;
      const along = altOak ? f - 0.147 * x + 0.017 * side : formed ? f - x * (0.22 + 0.075 * k) - 0.086 * x * x + 0.012 * side
        : f - (0.29 + 0.037 * k) * x - 0.092 * x * x + (right === 1 ? rightVein : leftVein) * x + 0.012 * side;
      const network = Math.abs(Math.sin(along * 142 - 31 * x + speck * 0.76 + 1.7 * mottling));
      const dist = Math.abs(along * ribs - Math.floor(along * ribs + 0.5));
      const line = organ ? section.vein : veinPattern ? mask.pattern(p, { x, f, signed: z, outline: width }, ribs, speck)
        : maple ? section.vein + 0.17 * Math.exp(-network * 8)
        : heart ? section.vein + 0.2 * Math.exp(-network * 9)
        : yellowwood ? 1.37 * Math.exp(-x * 66) + 0.36 * Math.exp(-Math.abs(x - 0.12) * 36) + 0.16 * Math.exp(-Math.abs(Math.sin(19 * x + 1.2 * f)) * 6)
        : section?.vein != null ? section.vein
        : strap ? Math.exp(-x * 66) + 0.43 * Math.exp(-Math.abs(Math.sin(x * (1 + 0.5 * f) * ribs * Math.PI)) * 7)
        : Math.exp(-x * 66) + 0.73 * Math.exp(-dist * 23) * (1 - 0.78 * x) + 0.23 * Math.exp(-network * 9);
      const vein = (veinPattern || veinWidth === 1 || organ ? line : Math.max(0.0, line) ** (1 / veinWidth)) * veins;
      const freckles = smooth((0.47 * mottled + 0.38 * mottling + 0.15 * speck - 0.69) * 12) * spots;
      const edge = sat((x - width + 0.065) * 14) * 0.08;
      const mottle = 0.136 * (mottled - 0.5) + 0.092 * (mottling - 0.5) + 0.053 * (speck - 0.5) + 0.048 * grain;
      const height = Math.fround(0.093 * (1 - x) + 0.059 * vein + 0.165 * mottle - 0.031 * freckles + 0.01 * Math.sin(45 * x + f * 15));
      const pigment = organ || exotic ? section.t : narrow ? 0.18 * f : 0.0;
      const ratio = sat(pigment + 0.36 * v + 0.24 * vein + 0.07 * k + 0.43 * mottle + edge);
      const t = mixed && !custom ? (organ ? 0.96 + 0.04 * ratio : 0.055 * ratio) : ratio;
      const fruit = organ && section.bulge != null;
      const lightness = 0.82 + 0.18 * f + mottle + 0.226 * vein - 0.25 * freckles;
      const value = fruit ? lightness * (0.42 + 0.58 * section.bulge) : lightness;
      const ink = organ ? mask.dye(p, b, coords, v, k, section, t) : null;
      for (let q = 0; q < 3; q++) {
        const fresh = base[q] + delta[q] * t;
        const dye = organ ? ink[q] : age > 0 ? fresh + (flush[q] - fresh) * age : fresh;
        color[j + q] = channel(255 * ((dye + (rust[q] - dye) * (freckles * 0.84)) * value));
      }
      if (!inside || u < 2 / n || u > 1 - 2 / n || v <= 0 || v >= 1) color[j + 3] = 0;
      const relief = fruit ? Math.fround(height + 0.5 * section.bulge) : height;
      h[index - first * n] = relief;
      orm[j] = channel(255 * (0.81 + 0.18 * f - 0.19 * freckles));
      orm[j + 1] = channel(255 * (fruit ? 0.44 + 0.07 * grain : rough - 0.12 * vein + 0.12 * grain + 0.15 * freckles));
      orm[j + 3] = channel(255 * relief);
    }
  }
  return { h, albedo: color, orm };
}
