// three.js presentation of a Plant2 specimen, following plant2/scene.ls:
// one instanced mesh per draw group, with vertex colours and the painted
// bark and leaf maps that the generator returns. Lengths are metres.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export class Stage {
  constructor(canvas) {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer = renderer;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xe9ece6);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.45;
    this.scene = scene;
    this.camera = new THREE.PerspectiveCamera(35, 1, 0.005, 200);
    this.camera.position.set(0.9, 0.7, 1.4);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.target.set(0, 0.25, 0);
    this.hemi = new THREE.HemisphereLight(0xe4eeff, 0x5d5140, 0.9);
    scene.add(this.hemi);
    const sun = new THREE.DirectionalLight(0xfff1dc, 2.6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0002;
    sun.shadow.normalBias = 0.01;
    this.sun = sun;
    scene.add(sun, sun.target);
    const ground = new THREE.Mesh(new THREE.CircleGeometry(1, 96), new THREE.MeshStandardMaterial({ color: 0xc9c3b6, roughness: 1 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.ground = ground;
    scene.add(ground);
    this.root = new THREE.Group();
    this.root.name = 'plant';
    scene.add(this.root);
    this.maps = [];
    this.model = null;
    this.wireframe = false;
    this.autoRotate = false;
    const resize = () => {
      const { clientWidth: w, clientHeight: h } = canvas.parentElement;
      renderer.setSize(w, h, false);
      this.camera.aspect = w / Math.max(1, h);
      this.camera.updateProjectionMatrix();
    };
    new ResizeObserver(resize).observe(canvas.parentElement);
    resize();
    renderer.setAnimationLoop(() => {
      this.controls.autoRotate = this.autoRotate;
      this.controls.update();
      renderer.render(scene, this.camera);
    });
  }
  // Replace the specimen. `data` is the worker's message.
  show(data, { frame = true } = {}) {
    this.clear();
    const metres = data.metres ?? 1;
    this.root.scale.setScalar(metres);
    const matrix = new THREE.Matrix4();
    for (const g of data.groups) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(g.positions, 3));
      geometry.setAttribute('normal', new THREE.BufferAttribute(g.normals, 3));
      geometry.setAttribute('color', new THREE.BufferAttribute(g.colors, 3));
      if (g.uvs) geometry.setAttribute('uv', new THREE.BufferAttribute(g.uvs, 2));
      geometry.setIndex(new THREE.BufferAttribute(g.indices, 1));
      const mat = g.material ?? {};
      // Bark repeats around and along the limbs.
      const own = mat.maps != null && g.uvs ? mapTextures(mat.maps, this.renderer, g.kind === 'wood') : null;
      if (own) this.maps.push(own);
      const material = new THREE.MeshStandardMaterial({
        name: g.kind, vertexColors: true, side: THREE.DoubleSide, metalness: 0,
        roughness: own?.normal ? 1.0 : mat.roughness ?? 0.82, wireframe: this.wireframe,
      });
      if (own) {
        // As plant2/scene.ls: sRGB albedo, linear normal and ORM maps, and
        // an alpha cutout on the leaf cards.
        if (own.albedo) material.map = own.albedo;
        if (own.normal) material.normalMap = own.normal;
        if (own.orm) material.roughnessMap = material.metalnessMap = material.aoMap = own.orm;
        if (mat.mask) material.alphaTest = mat.cutoff ?? 0.5;
      }
      const count = g.matrices.length / 16;
      const mesh = new THREE.InstancedMesh(geometry, material, count);
      mesh.name = g.kind;
      for (let i = 0; i < count; i++) mesh.setMatrixAt(i, matrix.fromArray(g.matrices, 16 * i));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.root.add(mesh);
    }
    this.model = data;
    this.fitLights();
    if (frame) this.frame();
  }
  clear() {
    for (const mesh of [...this.root.children]) {
      mesh.geometry.dispose();
      mesh.material.dispose();
      mesh.dispose?.();
      this.root.remove(mesh);
    }
    for (const maps of this.maps) for (const t of Object.values(maps)) t.dispose();
    this.maps = [];
  }
  box() {
    const b = this.model?.bounds, s = this.root.scale.x;
    if (!b) return new THREE.Box3(new THREE.Vector3(-0.2, 0, -0.2), new THREE.Vector3(0.2, 0.4, 0.2));
    return new THREE.Box3(new THREE.Vector3(...b.min).multiplyScalar(s), new THREE.Vector3(...b.max).multiplyScalar(s));
  }
  fitLights() {
    const box = this.box(), size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
    const span = Math.max(size.x, size.y, size.z, 0.05);
    this.ground.scale.setScalar(Math.max(span * 1.6, 0.3));
    this.ground.position.y = Math.min(0, box.min.y) - 0.0005;
    this.sun.position.copy(center).add(new THREE.Vector3(0.55, 1.0, 0.42).multiplyScalar(span * 2));
    this.sun.target.position.copy(center);
    const cam = this.sun.shadow.camera, r = span * 0.9;
    cam.left = -r; cam.right = r; cam.top = r; cam.bottom = -r;
    cam.near = span * 0.2; cam.far = span * 5;
    cam.updateProjectionMatrix();
  }
  // Frame the whole plant.
  frame() {
    const box = this.box();
    const target = box.getCenter(new THREE.Vector3());
    const radius = Math.max(box.getSize(new THREE.Vector3()).length() * 0.5, 0.05);
    const distance = radius / Math.sin((this.camera.fov * Math.PI) / 360) * 1.05;
    const dir = new THREE.Vector3(0.48, 0.36, 0.8).normalize();
    this.controls.target.copy(target);
    this.camera.position.copy(target).addScaledVector(dir, distance);
    this.camera.near = distance / 200;
    this.camera.far = distance * 50;
    this.camera.updateProjectionMatrix();
  }
  setWireframe(on) {
    this.wireframe = on;
    for (const mesh of this.root.children) mesh.material.wireframe = on;
  }
  setGround(on) { this.ground.visible = on; }
  setBackground(hex) { this.scene.background = new THREE.Color(hex); }
  screenshot() {
    return new Promise((resolve) => this.renderer.domElement.toBlob(resolve, 'image/png'));
  }
  // Binary glTF in metres. Instanced organs use EXT_mesh_gpu_instancing
  // unless `bake` merges every instance into one mesh per organ group.
  async exportGLB({ bake = false } = {}) {
    let source = this.root;
    if (bake) {
      source = new THREE.Group();
      source.name = this.root.name;
      source.scale.copy(this.root.scale);
      const m = new THREE.Matrix4();
      for (const mesh of this.root.children) {
        const parts = [];
        for (let i = 0; i < mesh.count; i++) {
          mesh.getMatrixAt(i, m);
          parts.push(mesh.geometry.clone().applyMatrix4(m));
        }
        const merged = parts.length === 1 ? parts[0] : mergeGeometries(parts);
        parts.forEach((p) => p !== merged && p.dispose());
        const out = new THREE.Mesh(merged, mesh.material);
        out.name = mesh.name;
        source.add(out);
      }
    }
    const result = await new GLTFExporter().parseAsync(source, { binary: true });
    if (bake) source.traverse((o) => o.isMesh && o.geometry.dispose());
    return new Blob([result], { type: 'model/gltf-binary' });
  }
}
// Canvas-backed so GLTFExporter can encode them. Map row 0 is v = 0;
// with flipY off it is also the first (top) row of the exported PNG,
// which is where glTF places v = 0.
function mapTextures(maps, renderer, repeat = false) {
  const n = maps.size;
  const make = (data, color) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = n;
    canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(data.buffer, data.byteOffset, data.byteLength), n, n), 0, 0);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    t.flipY = false;
    t.needsUpdate = true;
    return t;
  };
  return Object.fromEntries([['albedo', true], ['normal', false], ['orm', false]]
    .filter(([k]) => maps[k] != null).map(([k, color]) => [k, make(maps[k], color)]));
}
