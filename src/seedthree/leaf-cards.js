// CPU placement routines from SeedThree (MIT, SkyeShark).
import { Vector3, Quaternion, Matrix4, BufferGeometry, BufferAttribute, InstancedMesh, InstancedBufferAttribute } from './vendor.js';
const WIND_DIR = new Vector3(.85, 0, .53).normalize();
export function addThicknessAttribute(geo, count, rng) {
  const thick = new Float32Array(count);
  for (let i = 0; i < count; i++) thick[i] = 0.4 + rng.next() * 0.6;
  geo.setAttribute('aThickness', new InstancedBufferAttribute(thick, 1));
}

const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);
const UP = new Vector3(0, 1, 0);
const DOWN = new Vector3(0, -1, 0);
const GOLDEN = (137.5 * Math.PI) / 180;

// Base-anchored leaf quad(s): base edge at y=0, tip at y=1, width along x, normal +Z.
// Hanging sprays still extend along local +Y (so flutter grows away from their
// attachment), but reverse V: the authored vine attaches at the IMAGE TOP.
// `quads=2` adds a second quad rotated 90° about the length axis for volume.
// `uvRect` [u0,v0,u1,v1] maps the card onto ONE piece of a leaf ATLAS (leaf +
// fruit skin + flowers in one texture; see scripts/texture/compose-leaf-atlas.mjs).
// null = the whole texture (default).
function makeLeafGeometry(quads = 2, topAnchored = false, uvRect = null) {
  const positions = [], normals = [], uvs = [], indices = [];
  const base = [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]];
  // v = y so the leaf's petiole (image bottom) sits at the quad base (the twig).
  let uv = topAnchored
    ? [[0, 1], [1, 1], [1, 0], [0, 0]]
    : [[0, 0], [1, 0], [1, 1], [0, 1]];
  if (uvRect) {
    const [u0, v0, u1, v1] = uvRect;
    uv = uv.map(([u, v]) => [u0 + u * (u1 - u0), v0 + v * (v1 - v0)]);
  }
  let b = 0;
  for (let q = 0; q < quads; q++) {
    const a = (q * Math.PI) / quads; // 0, 90°, ...
    const ca = Math.cos(a), sa = Math.sin(a);
    for (let i = 0; i < 4; i++) {
      const [x, y] = base[i];
      positions.push(x * ca, y, x * sa);   // rotate quad about its length (Y) axis
      normals.push(-sa, 0, ca);
      uvs.push(uv[i][0], uv[i][1]);
    }
    indices.push(b, b + 1, b + 2, b, b + 2, b + 3);
    b += 4;
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2));
  g.setIndex(indices);
  return g;
}

const DEFAULTS = {
  leavesPerBranch: 14,
  size: 0.55,           // leaf length (m)
  sizeVar: 0.3,
  widthRatio: 0.62,     // leaf width / length
  taper: 0.35,          // shrink toward the branch tip (0..1)
  startFrac: 0.1,       // start foliating this far along the branch
  downAngle: 52,        // leaf pitch off the branch (deg) — always forward of the tangent
  downAngleV: 18,
  droop: 22,            // gravity droop toward the ground (deg) — FloraSynth-style sag
  droopV: 12,
  bend: 0,             // 0..1 bend toward light; >0 can rake leaves back toward the base
  whorlSize: 1,        // >1 groups leaves at one node (opposite leaves use 2)
  rotate: 90,          // degrees advanced between successive whorl planes
  rotateV: 0,
  quads: 2,
  tint: 0x88a24a,
  flutterScale: 1,
  alphaTest: 0.4,
  trunkClearRadius: 0, // >0: cull leaves whose anchor sits within this radius of the
                       // trunk axis — removes the occluded on-trunk leaves that pile
                       // into a "bundle" hugging the lower trunk (per-species opt-in)
  domeStrength: 0.45,   // canopy-volume hint; balances flat-card shadowing vs washout
  lengthScaled: 0,      // 0: every terminal stem carries leavesPerBranch; 1: in proportion to its length, so leaves sit
                        // evenly along every shoot (see leavesPerStem); fractions blend the two
  // SpeedTree-style cluster sprays (far fewer instances than single leaves,
  // placed with the same leaf grammar — see buildFoliage).
  mode: 'leaves',        // 'leaves' | 'clusters' | 'hangingSprays'
  clustersPerBranch: 3,
  clusterSize: 1.3,      // spray card span (m) ≈ a terminal branch's leafy run
  clusterSizeVar: 0.3,
  clusterQuads: 2,       // crossed base-anchored planes per spray
};

const stemLength = (s) => {
  if (Number.isFinite(s.length) && s.length > 0) return s.length;
  let arc = 0;
  for (let j = 1; j < s.points.length; j++) arc += s.points[j].distanceTo(s.points[j - 1]);
  return arc;
};

/** The length lengthScaled foliage measures each stem against: the tree's longest tenth of its terminal stems. */
export function leafLengthRef(stems) {
  const sorted = stems.map(stemLength).sort((a, b) => a - b);
  return Math.max(1e-4, sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.9))] ?? 0);
}

// Leaves on each terminal stem when foliage.lengthScaled > 0: leavesPerBranch on a stem as long as the tree's longest
// tenth (at most 1.5x that on longer ones), fewer on shorter ones, rounded by a low-discrepancy sequence so the total
// stays true. A fixed count per stem crowds the short shoots that gather at a dome's top, or on a stub, into dense
// balls of leaves. Returns null when off (every stem gets leavesPerBranch, the legacy placement).
// c.lengthRef (> 0) is that reference taken from the whole tree, for a caller that grows a few of its stems on their
// own (the LOD card bake grows one exemplar twig at a time; measured against itself, every twig would count as one of
// the tree's longest and carry the full leavesPerBranch).
function leavesPerStem(stems, c) {
  const k = Math.max(0, Math.min(1, Number(c.lengthScaled) || 0));
  if (!(k > 0)) return null;
  const lens = stems.map(stemLength);
  const ref = c.lengthRef > 0 ? c.lengthRef : leafLengthRef(stems);
  const golden = 0.6180339887498949;
  return lens.map((len, i) => {
    const want = c.leavesPerBranch * ((1 - k) + k * Math.min(1.5, len / ref));
    const whole = Math.floor(want);
    return whole + ((((i + 1) * golden) % 1) < want - whole ? 1 : 0);
  });
}

export function buildFoliage(terminalStems, cfg, rng, material, centerUniform) {
  let c = { ...DEFAULTS, ...cfg };
  const hangingSprays = c.mode === 'hangingSprays';
  const willowCurtains = c.mode === 'willowCurtains';
  if (c.mode === 'clusters') {
    // Cluster sprays ride the EXACT same placement grammar as single leaves —
    // same branch-frame anchoring, down-angle, phyllotaxy, droop — just fewer,
    // bigger cards. Placement parity is what keeps LOD1+ matching LOD0's
    // silhouette; the old free-floating rosette clumps read as a different tree.
    c = {
      ...c,
      leavesPerBranch: c.clustersPerBranch,
      size: c.clusterSize,
      sizeVar: c.clusterSizeVar,
      quads: c.clusterQuads,
      // Sprays cover the leafy zone, not the bare branch base — but a species
      // may pull them lower (desert shrubs sleeve foliage down their wands).
      startFrac: cfg.startFrac ?? 0.35,
      taper: 0.25,       // tip sprays only slightly smaller
      widthRatio: 1.0,   // the spray texture is square
    };
  }
  if (!terminalStems.length || c.leavesPerBranch <= 0) return null;

  const center = new Vector3();
  let minY = Infinity, maxY = -Infinity;
  for (const s of terminalStems) {
    center.add(s.points[s.points.length - 1]);
    for (const p of s.points) { minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); }
  }
  const crownSpan = Math.max(0.5, maxY - minY);
  center.divideScalar(terminalStems.length);
  // Dome origin sits at the canopy BOTTOM (billboard-style). At the centroid,
  // every leaf below it gets a downward dome normal that no up-bias can save —
  // the black-underside bug.
  if (centerUniform) centerUniform.value.set(center.x, Math.min(minY - 0.5, center.y - 1), center.z);


  const geo = makeLeafGeometry(c.quads, hangingSprays, c.leafUV ?? null);
  const perStem = hangingSprays ? null : leavesPerStem(terminalStems, c);
  const count = perStem ? perStem.reduce((a, b) => a + b, 0) : terminalStems.length * c.leavesPerBranch;
  const windBase = new Float32Array(count);     // twig wind weight at each leaf's anchor
  const windVec = new Float32Array(count * 3);  // wind heading in instance-local space
  const anchorPos = new Float32Array(count * 3); // anchor point in tree space (sway phase)
  const qInv = new Quaternion();
  const wv = new Vector3();
  const mesh = new InstancedMesh(geo, material, count);
  mesh.name = 'foliage';

  const m = new Matrix4();
  const q = new Quaternion();
  const qFrame = new Quaternion();
  const q1 = new Quaternion();
  const q2 = new Quaternion();
  const qb = new Quaternion();
  const pos = new Vector3();
  const scl = new Vector3();
  const n = new Vector3();
  const guide = new Vector3();
  const droopAxis = new Vector3();

  const leafWhorlSize = Math.max(1, Math.round(c.whorlSize ?? 1));
  const leafWhorlNodes = Math.ceil(c.leavesPerBranch / leafWhorlSize);
  const leafRotate = ((c.rotate ?? 90) * Math.PI) / 180;
  const leafRotateV = (Math.max(0, c.rotateV ?? 0) * Math.PI) / 180;

  let idx = 0;
  let stemIdx = -1;
  for (const stem of terminalStems) {
    stemIdx++;
    const nLeaves = perStem ? perStem[stemIdx] : c.leavesPerBranch;
    const nWhorlNodes = perStem ? Math.ceil(nLeaves / leafWhorlSize) : leafWhorlNodes;
    const pts = stem.points, oris = stem.orients;
    const segN = pts.length - 1;
    let phyllo = rng.range(0, Math.PI * 2);
    let whorlFrac = 0;
    let whorlPlane = phyllo;

    if (hangingSprays) {
      // The terminal stem is an INVISIBLE GUIDE, not renderable wood: its base is
      // the vine attachment and its chord supplies the authored spray's direction
      // while its arc supplies length. The baker straightens that same arc, so
      // live and baked curtains now share an exact scale.
      guide.copy(pts[pts.length - 1]).sub(pts[0]);
      const chordLen = guide.length();
      if (chordLen < 1e-4) continue;
      guide.divideScalar(chordLen);
      const guideLen = Math.max(chordLen, stem.length ?? chordLen);
      q1.setFromUnitVectors(Y, guide);
      const sprays = Math.max(0, Math.round(c.leavesPerBranch));
      for (let i = 0; i < sprays; i++) {
        pos.copy(pts[0]);
        windBase[idx] = stem.winds?.[0] ?? 0.75;

        // Random axial roll varies the two baked faces without changing the guide
        // direction; both planes live in one geometry, so wind cannot tear the X.
        q2.setFromAxisAngle(Y, rng.range(0, Math.PI * 2));
        q.copy(q1).multiply(q2);
        let s = guideLen * c.size * Math.max(0.2, 1 + rng.vary(0, c.sizeVar));
        // Keep the small size variation from pushing curtain tips through ground.
        if (c.hangFloor != null && guide.y < -0.02) {
          s = Math.min(s, Math.max(0, (pos.y - c.hangFloor) / -guide.y));
        }
        if (s < 0.03) continue;
        scl.set(s * c.widthRatio, s, s);

        qInv.copy(q).invert();
        wv.copy(WIND_DIR).applyQuaternion(qInv);
        windVec[idx * 3] = (wv.x / scl.x) * windBase[idx];
        windVec[idx * 3 + 1] = (wv.y / scl.y) * windBase[idx];
        windVec[idx * 3 + 2] = (wv.z / scl.z) * windBase[idx];
        anchorPos[idx * 3] = pos.x;
        anchorPos[idx * 3 + 1] = pos.y;
        anchorPos[idx * 3 + 2] = pos.z;
        m.compose(pos, q, scl);
        mesh.setMatrixAt(idx++, m);
      }
      continue;
    }

    for (let i = 0; i < nLeaves; i++) {
      const whorlSlot = i % leafWhorlSize;
      let frac;
      let leafRoll = phyllo;
      if (leafWhorlSize > 1) {
        const nodeIndex = Math.floor(i / leafWhorlSize);
        if (whorlSlot === 0) {
          whorlFrac = c.startFrac
            + (1 - c.startFrac) * ((nodeIndex + rng.next()) / nWhorlNodes);
          whorlPlane += leafRotate + rng.vary(0, leafRotateV);
        }
        frac = whorlFrac;
        leafRoll = whorlPlane + (Math.PI * 2 * whorlSlot) / leafWhorlSize;
      } else {
        // Keep the legacy path (and its exact RNG sequence) untouched.
        frac = c.startFrac + (1 - c.startFrac) * ((i + rng.next()) / nLeaves);
      }
      const fseg = Math.min(segN - 1, Math.floor(frac * segN));
      const ft = frac * segN - fseg;
      pos.copy(pts[fseg]).lerp(pts[fseg + 1], ft);
      // Drop leaves that anchor inside the bare trunk column — those pile into a
      // visible bundle on the thick LOWER trunk. TAPER the radius to 0 by ~65% up the
      // crown: near the top the "trunk" is just the thin leader and its short twigs sit
      // close to the axis, so a flat cull there strips the crown tip → a bare leader
      // spire poking out. Full clearance low, none high.
      if (c.trunkClearRadius > 0) {
        const hFrac = (pos.y - minY) / crownSpan;
        const effClear = c.trunkClearRadius * Math.max(0, 1 - hFrac / 0.65);
        if (effClear > 0 && Math.hypot(pos.x, pos.z) < effClear) continue;
      }
      qFrame.copy(oris[fseg]).slerp(oris[fseg + 1], ft); // branch frame: local +Y = tangent
      // twig's fork-continuous wind weight at this exact anchor point
      windBase[idx] = stem.winds
        ? stem.winds[fseg] * (1 - ft) + stem.winds[fseg + 1] * ft
        : 0.9;

      // qLeaf = frame · phyllo(about tangent Y) · downAngle(about X)
      if (leafWhorlSize > 1) {
        q2.setFromAxisAngle(Y, leafRoll);
      } else {
        phyllo += GOLDEN + rng.vary(0, 0.3);
        q2.setFromAxisAngle(Y, phyllo);
      }
      const down = (c.downAngle + rng.vary(0, c.downAngleV)) * Math.PI / 180;
      q1.setFromAxisAngle(X, down);
      q.copy(qFrame).multiply(q2).multiply(q1);

      // Gentle bend toward light (Weber-Penn LeafBend, Y-up): lift the leaf normal
      // toward world up so leaves present up-and-outward.
      if (c.bend > 0) {
        n.set(0, 0, 1).applyQuaternion(q);
        const tpos = Math.atan2(pos.z, pos.x);
        const tbend = tpos - Math.atan2(n.z, n.x);
        qb.setFromAxisAngle(UP, c.bend * tbend);
        q.premultiply(qb);
        n.set(0, 0, 1).applyQuaternion(q);
        const fbend = Math.atan2(Math.hypot(n.x, n.z), n.y);
        qb.setFromAxisAngle(X, c.bend * fbend);
        q.multiply(qb);
      }

      // Gravity droop (FloraSynth foliageAngle): sag each leaf toward the ground.
      if (c.droop > 0) {
        n.set(0, 1, 0).applyQuaternion(q);       // current leaf length direction
        droopAxis.crossVectors(n, DOWN);
        if (droopAxis.lengthSq() > 1e-6) {
          droopAxis.normalize();
          qb.setFromAxisAngle(droopAxis, (c.droop + rng.vary(0, c.droopV)) * Math.PI / 180);
          q.premultiply(qb);
        }
      }

      const s = c.size * (1 - c.taper * frac) * (1 + rng.vary(0, c.sizeVar));
      scl.set(s * c.widthRatio, s, s);
      // wind heading into this leaf's local frame (inverse rotation, inverse
      // scale) so the instance transform maps it back to the true world wind
      qInv.copy(q).invert();
      wv.copy(WIND_DIR).applyQuaternion(qInv);
      // weight premultiplied into the vector (WebGPU 8-vertex-buffer budget)
      windVec[idx * 3] = (wv.x / scl.x) * windBase[idx];
      windVec[idx * 3 + 1] = (wv.y / scl.y) * windBase[idx];
      windVec[idx * 3 + 2] = (wv.z / scl.z) * windBase[idx];
      anchorPos[idx * 3] = pos.x;
      anchorPos[idx * 3 + 1] = pos.y;
      anchorPos[idx * 3 + 2] = pos.z;
      m.compose(pos, q, scl);
      mesh.setMatrixAt(idx++, m);
    }
  }
  addThicknessAttribute(geo, count, rng);
  geo.setAttribute('aWindVec', new InstancedBufferAttribute(windVec, 3));
  geo.setAttribute('aAnchorPos', new InstancedBufferAttribute(anchorPos, 3));
  geo.userData.windWeights = windBase; // CPU-side copy (probes/forest tiling)
  mesh.count = idx;
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  return mesh;
}

/**
 * Keep a nested, silhouette-first subset of a foliage InstancedMesh, in place.
 * Reduced LOD rungs build the FULL LOD0 spray set (same seed, same placement)
 * and keep only part of it, so a rung switch never moves a spray — it only
 * removes some — and the instance count (the triangle budget) drops to `keep`.
 * Ranking: the canopy's outer shell first (those sprays draw the silhouette),
 * blended with a low-discrepancy identity score so the interior thins evenly
 * instead of emptying. A lower keep fraction is a strict subset of a higher one.
 * envelope: measure "outer" per direction instead of against the single farthest
 * instance. Each instance's distance from the centroid is divided by the
 * farthest one in its direction (12 azimuths x 6 equal-area elevation bands), so
 * the crown's own outline in every direction ranks first, whatever its shape:
 * against one radius a tall conifer's sides and a broad dome's top would count as
 * interior and thin before the far ends.
 * @param {InstancedMesh} mesh  buildFoliage result
 * @param {number} keep         0..1 fraction of instances kept
 * @param {number} [shell=0.7]  0 = even thinning, 1 = strict outside-in
 * @param {{ envelope?: boolean }} [opts]
 */
export function keepSpraySubset(mesh, keep, shell = 0.7, { envelope = false } = {}) {
  const n = mesh.count;
  const keepN = Math.max(1, Math.min(n, Math.round(n * Math.max(0, Math.min(1, keep)))));
  if (keepN >= n) return mesh;
  const geo = mesh.geometry, mat = mesh.instanceMatrix.array;
  const c = new Vector3(), p = new Vector3();
  for (let i = 0; i < n; i++) c.add(p.set(mat[i * 16 + 12], mat[i * 16 + 13], mat[i * 16 + 14]));
  c.divideScalar(n);
  const r = new Float32Array(n);
  let rMax = 1e-6;
  for (let i = 0; i < n; i++) { r[i] = p.set(mat[i * 16 + 12], mat[i * 16 + 13], mat[i * 16 + 14]).distanceTo(c); rMax = Math.max(rMax, r[i]); }
  // per instance: the farthest distance it is measured against
  const reach = envelope ? new Float64Array(n) : null;
  if (envelope) {
    const AZ = 12, EL = 6;
    const bin = new Int32Array(n);
    const far = new Float32Array(AZ * EL).fill(1e-6);
    for (let i = 0; i < n; i++) {
      const dx = mat[i * 16 + 12] - c.x, dy = mat[i * 16 + 13] - c.y, dz = mat[i * 16 + 14] - c.z;
      const az = Math.min(AZ - 1, Math.floor(((Math.atan2(dz, dx) / (2 * Math.PI)) + 0.5) * AZ));
      const el = Math.min(EL - 1, Math.floor(((r[i] > 1e-6 ? dy / r[i] : 0) * 0.5 + 0.5) * EL));
      bin[i] = el * AZ + az;
      far[bin[i]] = Math.max(far[bin[i]], r[i]);
    }
    for (let i = 0; i < n; i++) reach[i] = far[bin[i]];
  }
  const golden = 0.6180339887498949;
  const order = [...Array(n).keys()].map((i) => ({ i, score: shell * (1 - r[i] / (reach ? reach[i] : rMax)) + (1 - shell) * (((i + 1) * golden) % 1) }))
    .sort((a, b) => a.score - b.score || a.i - b.i).slice(0, keepN).map((e) => e.i).sort((a, b) => a - b);
  const compact = (arr, size) => { for (let k = 0; k < order.length; k++) arr.copyWithin(k * size, order[k] * size, order[k] * size + size); };
  compact(mat, 16);
  for (const name of Object.keys(geo.attributes)) {
    const a = geo.attributes[name];
    if (a.isInstancedBufferAttribute) { compact(a.array, a.itemSize); a.needsUpdate = true; }
  }
  if (geo.userData.windWeights) compact(geo.userData.windWeights, 1);
  mesh.count = keepN;
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  return mesh;
}

// (Cluster placement now shares buildFoliage's leaf grammar — the old
// free-floating rosette builder is gone.)

// Accent cards: extra picture sets that share the species' LEAF material via
// its atlas (pomegranate flowers, tamarisk flower plumes). Each accent
// { uv, chance, perBranch, size, sizeVar, widthRatio, startFrac, downAngle,
// droop, quads, enabled } places `perBranch` base-anchored cards on a `chance`
// fraction of the given twigs with the ordinary leaf grammar, mapped to its own
// atlas rect. Same material → the GLB export merges them into the ONE leaves
// primitive (export-glb.js merges piles by material). Returns InstancedMeshes.
export function buildAccentCards(stems, foliageCfg, rng, material) {
  const out = [];
  for (const [ai, a] of (foliageCfg?.accents ?? []).entries()) {
    if (!a || a.enabled === false || !a.uv) continue;
    const chosen = stems.filter(() => rng.next() < (a.chance ?? 0.3));
    if (!chosen.length) continue;
    const cfg = {
      ...foliageCfg, mode: 'leaves', leafUV: a.uv, trunkClearRadius: 0,
      leavesPerBranch: a.perBranch ?? 1, size: a.size ?? 0.1, sizeVar: a.sizeVar ?? 0.2,
      widthRatio: a.widthRatio ?? 1, startFrac: a.startFrac ?? 0.75, taper: 0,
      downAngle: a.downAngle ?? 40, downAngleV: a.downAngleV ?? 15,
      droop: a.droop ?? 10, droopV: a.droopV ?? 8, bend: 0, whorlSize: 1,
      quads: a.quads ?? 2,
    };
    const mesh = buildFoliage(chosen, cfg, rng, material, null);
    if (mesh) { mesh.name = `accent${ai}`; out.push(mesh); }
  }
  return out;
}
