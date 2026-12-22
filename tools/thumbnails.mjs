// Run alongside tools/serve.mjs. Puppeteer is only required to rebuild cards.
// node tools/thumbnails.mjs [preset IDs...]
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { SPECIES } from '../src/plant.js';

const puppeteer = createRequire(import.meta.url)('puppeteer');
const ids = process.argv.length > 2 ? process.argv.slice(2).map(k => Number.isFinite(+k) ? +k : k) : SPECIES.map(p => p.id);
if (ids.some(id => !SPECIES.some(sp => sp.id === id))) throw Error('Unknown plant ID');
const folder = new URL('../docs/cards/', import.meta.url);
mkdirSync(folder, { recursive: true });
const args = process.platform === 'darwin' ? ['--enable-gpu', '--use-angle=metal'] : ['--enable-unsafe-swiftshader'];
const browser = await puppeteer.launch({ headless: true, args, protocolTimeout: 0 });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 256, height: 256 });
  await page.goto(`http://127.0.0.1:${process.env.PORT || 8080}/?embed#goldback-fern`);
  await page.waitForFunction(() => window.polyplant?.state.model);
  let count = 0;
  await page.exposeFunction('saveCard', (id, url) => {
    if (!ids.includes(id) || !url.startsWith('data:image/webp;base64,')) throw Error('Invalid card');
    writeFileSync(new URL(id + '.webp', folder), Buffer.from(url.split(',')[1], 'base64'));
    if (++count % 25 === 0 || count === ids.length) console.log(count, '/', ids.length);
  });
  await page.evaluate(async (ids) => {
    const { stage, plant } = window.polyplant;
    const { renderer, scene, camera } = stage;
    renderer.setAnimationLoop(null);
    stage.setBackdrop('plain');
    stage.setGround(false);
    scene.background = null;
    renderer.setClearAlpha(0);
    const tile = document.createElement('canvas');
    tile.width = tile.height = 112;
    const ctx = tile.getContext('2d');
    const source = document.createElement('canvas');
    source.width = source.height = 256;
    const read = source.getContext('2d', { willReadFrequently: true });

    // Fit the actual silhouette so a long branch or a narrow plant keeps
    // its proportions and each thumbnail has the same amount of padding.
    function render(data) {
      stage.show(data);
      renderer.render(scene, camera);
      read.clearRect(0, 0, 256, 256);
      read.drawImage(renderer.domElement, 0, 0);
      const rgba = read.getImageData(0, 0, 256, 256).data;
      let left = 256, top = 256, right = -1, bottom = -1;
      for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
        if (rgba[4 * (y * 256 + x) + 3] < 24) continue;
        left = Math.min(x, left); top = Math.min(y, top);
        right = Math.max(x, right); bottom = Math.max(y, bottom);
      }
      const w = right - left + 1, h = bottom - top + 1;
      if (w < 1 || h < 1 || w === 256 || h === 256) throw Error('Empty or clipped plant ' + data.id);
      const scale = 104 / Math.max(w, h);
      ctx.clearRect(0, 0, 112, 112);
      ctx.drawImage(source, left, top, w, h, (112 - w * scale) / 2, (112 - h * scale) / 2, w * scale, h * scale);
      return tile.toDataURL('image/webp', 0.87);
    }

    // Overlap growth in a few workers, sharing a single WebGL canvas.
    async function grow() {
      const worker = new Worker('./src/viewer/worker.js', { type: 'module' });
      try {
        while (ids.length) {
          const id = ids.shift();
          const result = await new Promise((resolve, reject) => {
            worker.onmessage = e => e.data.ok ? resolve(e.data) : reject(Error(id + ' ' + e.data.error));
            worker.onerror = e => reject(Error(e.message));
            worker.postMessage({ id, recipe: plant.recipe(id) });
          });
          await window.saveCard(id, render(result));
        }
      } finally { worker.terminate(); }
    }
    await Promise.all(Array.from({ length: Math.min(3, ids.length) }, grow));
  }, ids);
} finally { await browser.close(); }
