// Rebuild the README specimen gallery in the viewer's studio presentation
// (Studio background, open daylight). Each plant's bounding box is fitted to
// the same share of the frame, from the viewer's camera direction. The sun
// and sky are then raised, by up to 1.8 times, until the plant's own pixels reach
// the same mean brightness, so dark crowns read as clearly as PolyFlora's
// gallery while pale plants keep the viewer's light.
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
// LEVEL is the target mean sRGB luminance (0–255) of the plant's pixels.
const SIZE = 900, FILL = 1.12, LEVEL = +(process.env.LEVEL || 100);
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
    const shot = await page.evaluate(async (fill, level) => {
      const { stage } = window.polyplant;
      const { renderer, scene, camera, studio, controls: { target } } = stage;
      stage.setLighting('open'); stage.setBackdrop('studio'); stage.setGround(true); stage.frame();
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
      // Mean brightness of the plant alone, against a plain magenta background.
      const sun = stage.sun.intensity, sky = stage.hemi.intensity;
      const probe = document.createElement('canvas');
      probe.width = probe.height = 300;
      const g = probe.getContext('2d', { willReadFrequently: true });
      const brightness = (k) => {
        stage.sun.intensity = sun * k; stage.hemi.intensity = sky * k;
        const background = scene.background.clone();
        studio.visible = false; scene.background.setRGB(1, 0, 1);
        renderer.render(scene, camera);
        g.drawImage(renderer.domElement, 0, 0, 300, 300);
        studio.visible = true; scene.background.copy(background);
        const d = g.getImageData(0, 0, 300, 300).data;
        let sum = 0, n = 0;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i] > 215 && d[i + 2] > 215 && d[i + 1] < 40) continue;
          sum += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; n++;
        }
        return sum / Math.max(n, 1);
      };
      let light = 1, measured = brightness(1);
      for (let i = 0; i < 4; i++) {
        light = Math.min(1.8, Math.max(1, light * (level / measured) ** 1.5));
        measured = brightness(light);
      }
      renderer.render(scene, camera);
      return { image: renderer.domElement.toDataURL('image/jpeg', 0.9), light, measured };
    }, FILL, LEVEL);
    writeFileSync(new URL(`../docs/images/${name}.jpg`, import.meta.url), Buffer.from(shot.image.split(',')[1], 'base64'));
    console.log(`${name}: light ×${shot.light.toFixed(2)}, plant brightness ${shot.measured.toFixed(0)}`);
  }
} finally { await browser.close(); }
