// Render the native landscape at its original scale. Only the selected
// scene is fetched. Geometry, materials and instance buffers are shared
// between the direct and reflected views.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { planting } from './instances.js';
import { daylight, material } from './materials.js';

const url = name => new URL('../../assets/scenes/' + name, import.meta.url);
async function fetchFile(name, signal) {
  const response = await fetch(url(name), { signal });
  if (!response.ok) throw Error(name + ' (' + response.status + ')');
  return response;
}
async function unpack(id, signal) {
  const file = await fetchFile(id + '.bin', signal);
  const stream = file.body.pipeThrough(new DecompressionStream('gzip'));
  const buffer = await new Response(stream).arrayBuffer();
  const size = new DataView(buffer).getUint32(0, true);
  const data = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, size)));
  if (data.id !== id) throw Error('Wrong scene in ' + id + '.bin');
  data.array = ({ offset, length }, Type = Float32Array) => new Type(buffer, 4 + size + offset, length);
  return data;
}

// The three azimuths of each Flora flower atlas meet at the root.
function cards({ span, center }) {
  const pos = [], uv = [], faces = [];
  for (let k = 0; k < 3; k++) {
    const a = k * Math.PI / 3;
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      pos.push(center[0] + span * (u - .5) * Math.cos(a), center[1] + span * (v - .5),
        center[2] - span * (u - .5) * Math.sin(a));
      uv.push(((k % 2) + u) * .5, (Math.floor(k / 2) + v) * .5);
    }
    for (const i of [0, 1, 2, 0, 2, 3]) faces.push(k * 4 + i);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(faces);
  return g;
}
function geometry({ attributes, index }, array) {
  const g = new THREE.BufferGeometry();
  for (const [key, a] of Object.entries(attributes)) {
    const normal = key === 'normal';
    g.setAttribute(key, new THREE.BufferAttribute(array(a, normal ? Int8Array : Float32Array), a.width, normal));
  }
  g.setIndex(new THREE.BufferAttribute(array(index, g.attributes.position.count > 65535 ? Uint32Array : Uint16Array), 1));
  return g;
}
async function texture(bytes, key, repeat) {
  const blob = URL.createObjectURL(new Blob([bytes]));
  try {
    const texture = await new THREE.TextureLoader().loadAsync(blob);
    if (key === 'albedo') texture.colorSpace = THREE.SRGBColorSpace;
    if (repeat) texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 4;
    return texture;
  } finally {
    URL.revokeObjectURL(blob);
  }
}

// The ground is a grid with finer spacing near the centre. Find the
// containing cell, then interpolate on the same diagonal as the mesh.
function terrainHeight(geometry) {
  const p = geometry.attributes.position.array;
  const columns = geometry.index.getX(1); // first triangle is [0, columns, 1]
  const stride = 3 * columns;
  function cell(value, axis, step, count) {
    let lo = 0, hi = count - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (p[axis + step * mid] <= value) lo = mid;
      else hi = mid;
    }
    return step * lo;
  }
  return (x, z) => {
    const i = cell(x, 0, 3, columns) + cell(z, 2, stride, p.length / stride);
    const u = THREE.MathUtils.clamp((x - p[i]) / (p[i + 3] - p[i]), 0, 1);
    const v = THREE.MathUtils.clamp((z - p[i + 2]) / (p[i + stride + 2] - p[i + 2]), 0, 1);
    const a = p[i + 1], b = p[i + 4], c = p[i + stride + 1], d = p[i + stride + 4];
    return u + v <= 1 ? a + u * (b - a) + v * (c - a)
      : d + (1 - u) * (c - d) + (1 - v) * (b - d);
  };
}

function dispose(scene) {
  const materials = new Set(), geometries = new Set();
  scene.traverse(obj => {
    if (obj.isInstancedMesh) obj.dispose();
    if (obj.geometry) geometries.add(obj.geometry);
    if (obj.material) materials.add(obj.material);
    obj.skeleton?.dispose();
    obj.shadow?.dispose();
  });
  for (const g of geometries) g.dispose();
  for (const m of materials) m.dispose();
}

// Many leaves cover the same pixel. Resolve depth with the same vertex
// motion and leaf cutouts before evaluating lighting and relief. Layer 2
// excludes the sky, ground, hiker, translucent flower cards and reflections.
function depthPass(scene) {
  const materials = new Map(), draws = [];
  scene.traverse(mesh => {
    const surface = mesh.material;
    if (!mesh.isInstancedMesh || surface.transparent || !mesh.layers.isEnabled(0)) return;
    if (!materials.has(surface)) {
      const depth = new THREE.ShaderMaterial({
        uniforms: surface.uniforms, defines: surface.defines, vertexShader: surface.vertexShader,
        colorWrite: false, side: surface.side,
        fragmentShader: surface.map ? `
          uniform sampler2D albedoMap;
          in vec2 texcoord;
          void main() {
            if (texture(albedoMap, texcoord).a < .43) discard;
            gl_FragColor = vec4(1.);
          }` : 'void main() { gl_FragColor = vec4(1.); }',
      });
      materials.set(surface, depth);
    }
    mesh.layers.enable(2);
    draws.push({ mesh, surface, depth: materials.get(surface) });
  });
  return {
    render(renderer, camera) {
      const mask = camera.layers.mask, sky = scene.background;
      try {
        camera.layers.set(2);
        for (const draw of draws) draw.mesh.material = draw.depth;
        renderer.render(scene, camera);
        camera.layers.mask = mask;
        for (const draw of draws) draw.mesh.material = draw.surface;
        // A solid scene background forces a clear even with autoClear off.
        scene.background = null;
        renderer.autoClear = false;
        renderer.render(scene, camera);
      } finally {
        camera.layers.mask = mask;
        for (const draw of draws) draw.mesh.material = draw.surface;
        scene.background = sky;
        renderer.autoClear = true;
      }
    },
    dispose() {
      for (const mat of materials.values()) mat.dispose();
    },
  };
}

export async function landscape(id, signal) {
  const [data, glsl] = await Promise.all([
    unpack(id, signal), fetchFile('shaders.json', signal).then(r => r.json()),
  ]);
  const { view, site, array, swatches } = data;
  const scene = new THREE.Scene();
  const sky = new THREE.Color(view.background);
  scene.background = sky;
  const sun = new THREE.DirectionalLight(0xfff3d7, view.sunIntensity);
  sun.position.fromArray(site.sun).multiplyScalar(site.radius);
  sun.castShadow = true;
  const radius = id === 'lagoon' ? 17 : id === 'autumn' ? 24 : 34;
  Object.assign(sun.shadow.camera, { left: -radius, right: radius, top: radius, bottom: -radius, near: .1, far: 160 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.autoUpdate = false;
  sun.shadow.needsUpdate = true;
  scene.add(sun, sun.target, new THREE.HemisphereLight(0xe5f5ff, 0xffddbf, view.skyIntensity));

  const mirror = id !== 'autumn' ? new THREE.WebGLRenderTarget(640, 384, {
    generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter,
  }) : null;
  const clock = { value: 0 }, textures = [];
  const shared = daylight(data, sun, clock, mirror);
  const plants = [];
  let mixer, depth, heightAt;
  function destroy() {
    mixer?.stopAllAction();
    depth?.dispose();
    dispose(scene);
    for (const t of textures) t.dispose();
    mirror?.dispose();
  }
  try {
    // Decode before allocating GPU resources so a superseded request
    // cannot leak partially constructed materials.
    const loaded = await Promise.allSettled(data.draws.map(async d => {
      const result = {};
      for (const [key, range] of Object.entries(d.maps ?? {})) {
        signal.throwIfAborted();
        const map = await texture(array(range, Uint8Array), key, d.kind === 'wood');
        textures.push(map);
        result[key === 'rockContacts' ? key : key + 'Map'] = map;
      }
      return result;
    }));
    signal.throwIfAborted();
    const failure = loaded.find(r => r.status === 'rejected');
    if (failure) throw failure.reason;
    const maps = loaded.map(r => r.value);
    if (id === 'lagoon') {
      scene.add(new THREE.Mesh(new THREE.BoxGeometry(390, 390, 390), material(glsl, id, shared, { kind: 'sky' }, {})));
    }
    for (const [i, d] of data.draws.entries()) {
      const g = d.kind === 'card' ? cards(d) : geometry(d.mesh, array);
      if (d.kind === 'ground') heightAt = terrainHeight(g);
      const mat = material(glsl, id, shared, d, maps[i]);
      if (d.instances) plants.push(planting(scene, d, g, mat, array, id));
      else scene.add(new THREE.Mesh(g, mat));
      // Three's depth pass samples the same cutout as the colour pass.
      if (d.kind === 'card' || d.kind === 'foliage') {
        mat.map = maps[i].albedoMap;
        mat.alphaTest = d.cutoff ?? .43;
      }
      mat.onBeforeRender = () => {
        shared.scene_shadow_map.value = sun.shadow.map?.depthTexture;
      };
    }
    if (data.hiker) {
      const { levels, distances, clip } = data.hiker;
      const loader = new GLTFLoader();
      const models = await Promise.all(levels.map(range =>
        loader.parseAsync(array(range, Uint8Array).slice().buffer, '')));
      // Keep one active rig and animation clock across camera distance changes.
      const actor = models[0].scene;
      const lod = new THREE.LOD();
      const body = actor.getObjectByName('LakesideHiker');
      // Both PBR channels use the same embedded texture. Release it on scene changes.
      textures.push(body.material.roughnessMap);
      models.forEach((model, i) => {
        const mesh = model.scene.getObjectByName('LakesideHiker');
        mesh.skeleton = body.skeleton;
        mesh.material = body.material;
        mesh.castShadow = mesh.receiveShadow = true;
        lod.addLevel(mesh, distances[i], .08);
      });
      actor.add(lod);
      actor.rotation.y = 1.35;
      scene.add(actor);
      mixer = new THREE.AnimationMixer(actor);
      mixer.clipAction(THREE.AnimationClip.findByName(models[0].animations, clip)).play();
    }
    signal.throwIfAborted();
  } catch (e) {
    destroy();
    throw e;
  }

  depth = depthPass(scene);
  const reflected = new THREE.PerspectiveCamera();
  const plane = new THREE.Matrix4().makeScale(1, -1, 1);
  plane.elements[13] = id === 'lakeside' ? -.76 : 0;
  const last = new THREE.Matrix4(), clip = new THREE.Matrix4();
  const frustum = new THREE.Frustum();
  let lastTime = -1, height = 0;
  function render(renderer, camera, time) {
    clock.value = time;
    mixer?.setTime(time);
    if (!sun.shadow.map) renderer.render(scene, camera);
    clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const moved = !last.equals(clip) || height !== renderer.domElement.height;
    if (moved) {
      frustum.setFromProjectionMatrix(clip);
      height = renderer.domElement.height;
      const pixels = .5 * height * camera.projectionMatrix.elements[5];
      for (const update of plants) update(frustum, pixels);
      last.copy(clip);
    }
    if (mirror && (moved || time - lastTime > .25)) {
      // Fold the view about the water without moving any instance. The
      // mirror layer omits the ground itself and all distant grass.
      reflected.copy(camera);
      reflected.layers.set(1);
      reflected.projectionMatrix.multiply(camera.matrixWorldInverse).multiply(plane).multiply(camera.matrixWorld);
      scene.background = null;
      renderer.setRenderTarget(mirror);
      renderer.render(scene, reflected);
      renderer.setRenderTarget(null);
      scene.background = sky;
      lastTime = time;
    }
    depth.render(renderer, camera);
  }
  return { scene, render, destroy, heightAt, site, swatches, id };
}
