// Optional browser check. Run alongside tools/serve.mjs. With --all,
// decode every preview and check for empty images and opaque backgrounds.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const puppeteer = createRequire(import.meta.url)('puppeteer');
const args = process.platform === 'darwin' ? ['--enable-gpu', '--use-angle=metal'] : ['--enable-unsafe-swiftshader'];
const browser = await puppeteer.launch({ headless: true, args });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
  await page.setViewport({ width: 1240, height: 760 });
  // Exercise the real Share and Download handlers without changing the
  // system clipboard or writing into the user's Downloads folder.
  await page.evaluateOnNewDocument(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async text => { window.link = text; } } });
    window.files = {};
    HTMLAnchorElement.prototype.click = async function () {
      window.files[this.download] = await (await fetch(this.href)).blob();
    };
  });
  await page.goto(`http://127.0.0.1:${process.env.PORT || 8080}/#english-oak&habit=pruned`);
  await page.waitForFunction(() => window.polyplant?.state.model && !document.querySelector('#export-glb').disabled);
  assert.equal(await page.evaluate(() => polyplant.stage.level), 0);
  // Check the generated article without loading its photos or embedded model.
  const wiki = await page.$eval('#wiki-link', async link => {
    const html = await (await fetch(link.href)).text();
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const editor = doc.querySelector('.editor-link');
    return [link.textContent.trim(), link.pathname.split('/').pop(),
      editor.textContent.trim(), new URL(editor.getAttribute('href'), link.href).hash];
  });
  assert.deepEqual(wiki, ['Wiki', 'english-oak.html', '3D editor', '#english-oak']);
  await page.click('#share');
  assert.equal(await page.evaluate(() => window.link), page.url());
  assert.match(page.url(), /habit=pruned/);
  await page.click('#more');
  await page.keyboard.press('Escape');
  assert.equal(await page.$eval('#downloads', el => el.hidden), true);

  await page.click('[data-level="3"]');
  await page.click('#ground');
  // A camera-facing card with a stale texture would move the shadow alone.
  await page.evaluate(() => { polyplant.stage.controls.enableDamping = false; });
  async function image() {
    return page.evaluate(async () => {
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const stage = polyplant.stage;
      if (stage.root.visible || stage.billboard.geometry.index.count !== 6) throw Error('Expected a billboard');
      return stage.renderer.domElement.toDataURL();
    });
  }
  const views = [await image()];
  await page.mouse.move(510, 345);
  await page.mouse.down();
  await page.mouse.move(665, 345, { steps: 4 });
  views.push(await image());
  await page.mouse.move(665, 440, { steps: 4 });
  await page.mouse.up();
  views.push(await image());
  assert.equal(new Set(views).size, 3, 'The plant should change from the front, side and above');
  await page.click('#export-glb');
  await page.waitForFunction(() => Object.keys(window.files).some(name => name.endsWith('-L3.glb')));
  assert.deepEqual(await page.evaluate(async () => {
    const bytes = await Object.values(window.files)[0].arrayBuffer();
    const header = new DataView(bytes);
    const json = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 20, header.getUint32(12, true))));
    return [header.getUint32(0, true), json.accessors[json.meshes[0].primitives[0].indices].count, json.images.length];
  }), [0x46546c67, 6, 1]);
  await page.click('#more');
  await page.click('#export-recipe');
  await page.waitForFunction(() => Object.keys(window.files).some(name => name.endsWith('.json')));
  assert.equal(await page.evaluate(async () => JSON.parse(await Object.values(window.files)[1].text()).plant.habit), 'pruned');

  await page.type('#search', '#5117');
  await page.click('#presets li[data-id="5117"] img');
  await page.waitForFunction(() => polyplant.state.shown === 5117);
  assert.equal(await page.evaluate(() => polyplant.stage.level), 0);
  const checked = await page.evaluate(async all => {
    const rows = [...document.querySelectorAll('#presets li')];
    if (rows.length !== polyplant.plant.SPECIES.length) throw Error('Incomplete library');
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 112;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const images = [];
    for (const row of rows) {
      const img = row.querySelector('img');
      if (!img.src.endsWith('/' + row.dataset.id + '.webp') || row.querySelector('.num')) throw Error('Wrong row ' + row.dataset.id);
      if (all || row.classList.contains('active')) images.push(img);
    }
    async function check(img) {
      img.loading = 'eager';
      await img.decode();
      ctx.clearRect(0, 0, 112, 112);
      ctx.drawImage(img, 0, 0);
      const rgba = ctx.getImageData(0, 0, 112, 112).data;
      let visible = 0;
      for (let i = 3; i < rgba.length; i += 4) if (rgba[i] > 24) visible++;
      if (img.naturalWidth !== 112 || img.naturalHeight !== 112 || visible < 20 || rgba[3] !== 0) throw Error(img.src);
    }
    for (let i = 0; i < images.length; i += 12) await Promise.all(images.slice(i, i + 12).map(check));
    return images.length;
  }, process.argv.includes('--all'));
  // Check an edited palm in the actual worker and export the mobile mesh.
  await page.evaluate(() => { location.hash = 'coconut-palm&bloomStage=160'; });
  await page.waitForFunction(() => polyplant.state.shown === 12);
  assert.equal(await page.evaluate(() => polyplant.state.settings.bloomStage), 160);
  await page.click('[data-level="2"]');
  await page.click('#export-glb');
  await page.waitForFunction(() => Object.keys(window.files).some(name => name.endsWith('-L2.glb')));
  const mobile = await page.evaluate(async () => {
    const name = Object.keys(window.files).find(file => file.endsWith('-L2.glb'));
    const bytes = await window.files[name].arrayBuffer();
    const view = new DataView(bytes);
    const gltf = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 20, view.getUint32(12, true))));
    const triangles = gltf.meshes.flatMap(mesh => mesh.primitives).reduce((n, p) => n + gltf.accessors[p.indices].count / 3, 0);
    return [view.getUint32(0, true), triangles];
  });
  assert.deepEqual(mobile, [0x46546c67, 13654]);
  await page.evaluate(() => { location.hash = 'phragmipedium-besseae'; });
  await page.waitForFunction(() => polyplant.state.shown === 1403);
  assert.equal(await page.evaluate(() => polyplant.state.model.triangles), 7588);
  for (const width of [320, 361, 371, 383, 390, 405, 441, 491, 541, 761, 871, 901]) {
    await page.setViewport({ width, height: 844 });
    assert.ok(await page.$eval('#more', el => el.getBoundingClientRect().right <= innerWidth), 'Download menu clipped at ' + width);
  }
  assert.deepEqual(errors, []);
  console.log('PASS L3 orbit, GLB, share, recipe, preset search, staged palm L2, orchid and', checked, 'decoded previews');
} finally { await browser.close(); }
