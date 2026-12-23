// Rebuild the README specimen gallery in the viewer's studio presentation
// (Studio background, open daylight). Each plant's bounding box is fitted to
// the same share of the frame, from the viewer's camera direction.
// Start tools/serve.mjs first, then: PORT=8080 node tools/gallery.mjs [entry...]
// An entry is a viewer permalink without its #: a slug, then any settings.
// Puppeteer is required only for this tool (PUPPETEER_MODULE can point to it).
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const puppeteer = require(process.env.PUPPETEER_MODULE || 'puppeteer');
// The blue spruce takes the needle colours of the lakeside landscape's framing spruce.
const gallery = ['english-oak', 'japanese-maple', 'blue-spruce&leaf=%23275743&tips=%237da95b', 'jacaranda', 'horse-chestnut',
  'blue-blossom', 'pampas-grass', 'western-sword-fern', 'common-sunflower', 'english-ivy'];
const names = process.argv.length > 2 ? process.argv.slice(2) : gallery;
const SIZE = 900, FILL = 1.12;
const args = process.platform === 'darwin' ? ['--enable-gpu', '--use-angle=metal'] : ['--enable-unsafe-swiftshader'];
const browser = await puppeteer.launch({ headless: true, args, protocolTimeout: 120000, ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) });
try {
  const page = await browser.newPage();
  page.on('pageerror', error => console.error(error));
  await page.setViewport({ width: SIZE, height: SIZE, deviceScaleFactor: 1 });
  for (const entry of names) {
    const name = entry.split('&')[0];
    await page.goto(`http://127.0.0.1:${process.env.PORT || 8080}/?embed#${entry}`, { waitUntil: 'networkidle0', timeout: 120000 });
    await page.waitForFunction(slug => window.polyplant?.state.model && window.polyplant.plant.slug(window.polyplant.plant.SPECIES.find(s => s.id === window.polyplant.state.shown).name) === slug, { timeout: 120000 }, name);
    const image = await page.evaluate(async (fill) => {
      const { stage } = window.polyplant;
      stage.setLighting('open'); stage.setBackdrop('studio'); stage.setGround(true); stage.frame();
      const { camera, controls: { target } } = stage;
      const box = stage.box(), corner = box.min.clone();
      for (let i = 0; i < 8; i++) {
        camera.updateMatrixWorld();
        let extent = 0;
        for (let k = 0; k < 8; k++) {
          corner.set(k & 1 ? box.max.x : box.min.x, k & 2 ? box.max.y : box.min.y, k & 4 ? box.max.z : box.min.z).project(camera);
          extent = Math.max(extent, Math.abs(corner.x), Math.abs(corner.y));
        }
        camera.position.sub(target).multiplyScalar(extent / fill).add(target);
      }
      camera.near = camera.position.distanceTo(target) / 200;
      camera.updateProjectionMatrix();
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      stage.renderer.render(stage.scene, stage.camera);
      return stage.renderer.domElement.toDataURL('image/jpeg', 0.9);
    }, FILL);
    writeFileSync(new URL(`../docs/images/${name}.jpg`, import.meta.url), Buffer.from(image.split(',')[1], 'base64'));
    console.log(name);
  }
} finally { await browser.close(); }
