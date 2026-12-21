import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { landscape } from '../landscape/scene.js';

const studies = [
  ['lagoon', 'Tropical lagoon', 'Coconut palms and hibiscus', '668338 819c30 3d724e a1ba4d 5e9336 85ad62 f92875 ed489c f9bf38 8480fa e691da'],
  ['lakeside', 'Lakeside wildflowers', 'A clearing by the stream', '47704f 3d623b 568975 294833 93ac48 aa7598 bacf73 77ae51 ffa2da d573ad 956ae5 efefed fff9bc'],
  ['autumn', 'Autumn trail', 'A path through the birches', 'e8b82a ffcd37 8ea650 e24f2b 548152 bdcd44 fff5da f3f1de f298cd 956ae5'],
];
const $ = s => document.querySelector(s);
const canvas = $('#view'), overlay = $('#overlay'), key = $('#key'), reset = $('#reset');
const capture = document.documentElement.classList.contains('capture');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: capture, alpha: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const camera = new THREE.PerspectiveCamera(52, 1, .04, 440);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.maxTargetRadius = 14;
let current, request, start;
const still = capture || matchMedia('(prefers-reduced-motion: reduce)').matches;
let dirty = true;
controls.addEventListener('change', () => { dirty = true; });

function resize() {
  const { clientWidth: w, clientHeight: h } = canvas.parentElement;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setSize(w, h, false);
  camera.aspect = Math.max(1, w) / Math.max(1, h);
  const field = current?.site.camera.fov ?? 52;
  camera.fov = Math.min(88, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(field / 2)) / Math.min(1, camera.aspect))));
  camera.updateProjectionMatrix();
  dirty = true;
}
new ResizeObserver(resize).observe(canvas.parentElement);
function frame() {
  const eye = current.site.camera;
  controls.enableDamping = false;
  controls.update();
  controls.target.fromArray(eye.target);
  controls.cursor.copy(controls.target);
  camera.position.fromArray(eye.pos);
  controls.minDistance = 1.5;
  controls.maxDistance = current.id === 'lakeside' ? 60 : current.id === 'autumn' ? 30 : 38;
  controls.maxPolarAngle = Math.PI * .6;
  controls.update();
  controls.enableDamping = true;
  dirty = true;
}
reset.onclick = frame;

function draw(now) {
  if (!current) return;
  const { id } = current;
  const d = controls.getDistance(), target = controls.target;
  const floor = id === 'lakeside' ? .82 + 5.1 * THREE.MathUtils.smoothstep(-camera.position.z, 0, 22) :
    id === 'autumn' ? 1.6 + .04 * d : 1.23 + .93 * THREE.MathUtils.smoothstep(Math.abs(camera.position.x), 3.3, 11.3);
  target.y = Math.max(target.y, floor - .9 * controls.minDistance);
  controls.maxPolarAngle = Math.acos(THREE.MathUtils.clamp((floor - target.y) / d, -.3, .98));
  controls.update();
  if (still && !dirty) return;
  camera.updateMatrixWorld();
  current.render(renderer, camera, still ? 0 : (now - start) / 1000);
  dirty = false;
}

function legend(scene, colors) {
  const dots = colors.split(' ');
  $('#legend').replaceChildren(...scene.swatches.map(([name, count], i) => {
    const li = document.createElement('li'), dot = document.createElement('i'), n = document.createElement('small');
    dot.style.background = '#' + dots[i];
    n.textContent = ' × ' + count.toLocaleString('en');
    li.append(dot, name, n);
    return li;
  }));
  $('summary').textContent = scene.swatches.length + ' planted species';
  key.open = matchMedia('(min-width: 700px) and (min-height: 530px)').matches;
  key.hidden = reset.hidden = false;
}

async function show() {
  const [id, name, site, colors] = studies.find(([k]) => '#' + k === location.hash) ?? studies[0];
  request?.abort();
  request = new AbortController();
  const { signal } = request;
  delete document.documentElement.dataset.ready;
  overlay.hidden = false;
  overlay.textContent = 'Loading ' + name + '…';
  for (const a of document.querySelectorAll('#tabs a')) a.setAttribute('aria-current', a.hash === '#' + id ? 'page' : 'false');
  document.title = name + ' · PolyPlant landscapes';
  $('#site').textContent = site;
  try {
    const next = await landscape(id, signal);
    if (signal.aborted) return next.destroy();
    current?.destroy();
    current = next;
    canvas.setAttribute('aria-label', name + '. Drag to orbit, right-drag to pan and scroll to zoom.');
    start = performance.now();
    resize();
    frame();
    draw(start);
    legend(next, colors);
    overlay.hidden = true;
    document.documentElement.dataset.ready = id;
  } catch (error) {
    if (signal.aborted) return;
    overlay.textContent = 'Could not load ' + name + '. ' + error.message;
    console.error(error);
  }
}
renderer.setAnimationLoop(draw);
window.addEventListener('hashchange', show);
show();
