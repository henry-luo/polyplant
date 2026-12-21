// Run with tools/serve.mjs. --capture also refreshes the three README images.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const puppeteer = createRequire(import.meta.url)('puppeteer');
const base = 'http://127.0.0.1:' + (process.env.PORT ?? 8080);
const capture = process.argv.includes('--capture');
const args = process.platform === 'darwin' ? ['--enable-gpu', '--use-angle=metal'] : ['--enable-unsafe-swiftshader'];
const browser = await puppeteer.launch({ headless: true, args });
const scenes = { lagoon: 11, lakeside: 13, autumn: 10 };
const errors = [];
try {
  const page = await browser.newPage();
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => { if (response.status() >= 400) errors.push(response.url()); });
  page.on('console', m => { if (m.type() === 'error' || /INVALID_OPERATION/.test(m.text())) errors.push(m.text()); });
  // Optional offline mirror of the same pinned CDN modules.
  if (process.env.THREE_ROOT) {
    const prefix = 'https://cdn.jsdelivr.net/npm/three@0.187.0/';
    await page.setRequestInterception(true);
    page.on('request', req => req.url().startsWith(prefix)
      ? req.respond({ body: readFileSync(join(process.env.THREE_ROOT, req.url().slice(prefix.length))),
        contentType: 'text/javascript', headers: { 'Access-Control-Allow-Origin': '*' } })
      : req.continue());
  }
  const ready = async id => {
    await page.waitForSelector('html[data-ready="' + id + '"]', { timeout: 60000 });
    assert.equal(await page.$eval('#tabs [aria-current=page]', a => a.hash), '#' + id);
    assert.equal((await page.$$('#legend li')).length, scenes[id]);
    assert(await page.$eval('#orbit-tip', tip => {
      const r = tip.getBoundingClientRect();
      if (document.documentElement.classList.contains('capture')) return !r.width;
      const key = document.querySelector('#key').getBoundingClientRect();
      return tip.textContent === 'Drag to orbit, scroll to zoom' && r.right === innerWidth - 12 &&
        r.bottom === innerHeight - 12 && (r.left > key.right || r.top > key.bottom) &&
        document.elementFromPoint(r.left + 5, r.top + 5).id === 'view';
    }), 'Orbit tip must be clear of the legend and pass drags through to the canvas');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    assert.deepEqual(errors, []);
  };
  const click = id => page.click('#tabs a[href="#' + id + '"]');
  const image = () => page.screenshot({ type: 'jpeg', quality: 90 });
  await page.setViewport({ width: 1200, height: 720 });
  await page.goto(base + '/');
  for (const width of [1200, 901, 375, 320]) {
    await page.setViewport({ width, height: 720 });
    assert(await page.$eval('header', el => el.scrollWidth <= el.clientWidth), 'Editor header overflow ' + width);
  }
  await page.setViewport({ width: 1200, height: 720 });
  await Promise.all([page.waitForNavigation(), page.click('a[href="landscapes.html"]')]);
  for (const id of Object.keys(scenes)) {
    if (id !== 'lagoon') await click(id);
    await ready(id);
    if (id === 'lakeside') {
      const result = await page.evaluate(async () => {
        const { controls, current } = await import('./src/viewer/landscapes.js');
        const body = current.scene.getObjectByName('LakesideHiker');
        const lod = body.parent;
        const head = body.skeleton.getBoneByName('Head');
        const start = head.quaternion.clone();
        const steps = [];
        for (const distance of [3, 10, 27, 3]) {
          controls.target.set(0, .9, 0);
          controls.object.position.set(0, 1.6, distance);
          controls.update();
          await new Promise(requestAnimationFrame);
          await new Promise(requestAnimationFrame);
          const visible = lod.levels.filter(l => l.object.visible);
          if (visible.length !== 1 || visible[0].object.skeleton !== body.skeleton ||
              visible[0].object.material !== body.material)
            throw Error('Expected one hiker with the same skeleton and material at each distance');
          steps.push(lod.getCurrentLevel());
        }
        return { steps, moving: !start.equals(head.quaternion) };
      });
      assert.deepEqual(result, { steps: [0, 1, 2, 0], moving: true });
      await page.click('#reset');
    }
    const before = await image();
    assert(before.length > 40000, 'Expected a detailed landscape');
    await page.mouse.move(600, 340);
    await page.mouse.down();
    await page.mouse.move(755, 376, { steps: 4 });
    await page.mouse.up();
    await page.mouse.wheel({ deltaY: -160 });
    assert(!before.equals(await image()), 'Expected an orbit and zoom');
    await page.click('#reset');
    // Orbit to the far side at full zoom-out and drag down to the lower stop.
    // Autumn used to put the camera 1.35 m below the hillside here.
    const pose = await page.evaluate(async () => {
      const { controls, current } = await import('./src/viewer/landscapes.js');
      const p = controls.object.position;
      p.copy(controls.target);
      p.z -= controls.maxDistance;
      p.y -= 2;
      controls.update();
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
      return { clearance: p.y - current.heightAt(p.x, p.z), y: p.y,
        zoomError: Math.abs(controls.getDistance() - controls.maxDistance) };
    });
    assert(pose.clearance >= .74 && pose.zoomError < 1e-5, id + ' must clear the terrain without changing zoom');
    if (id === 'autumn') assert(pose.y > 4.14, 'Camera must be above the far hillside');
    await page.click('#reset');
    const elapsed = await page.evaluate(async () => {
      const t = performance.now();
      for (let i = 0; i < 8; i++) await new Promise(requestAnimationFrame);
      return performance.now() - t;
    });
    console.log(id, 'rendered and navigable, eight animation frames in', Math.round(elapsed), 'ms');
  }
  await page.setViewport({ width: 375, height: 760 });
  await click('lagoon');
  await ready('lagoon');
  assert(await page.$eval('.brand span', el => el.clientHeight > 0 || el.offsetHeight > 0));
  await page.click('summary');
  assert(await page.$eval('#key', k => k.open));
  await page.goBack();
  await ready('autumn');
  await click('lakeside');
  await click('lagoon');
  await ready('lagoon');
  await page.setViewport({ width: 1200, height: 720 });
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  for (const id of Object.keys(scenes)) {
    await page.goto(base + '/landscapes.html?capture#' + id);
    await ready(id);
    const view = await image();
    assert(view.length > 40000);
    await page.mouse.move(600, 340);
    await page.mouse.down();
    await page.mouse.move(785, 370, { steps: 4 });
    await page.mouse.up();
    assert(!view.equals(await image()), 'Camera must move even with motion paused');
    if (capture) {
      writeFileSync('docs/images/landscape-' + id + '.jpg', view);
    }
  }
  assert.deepEqual(errors, []);
  console.log('PASS landscape links, tabs, legend, controls, mobile layout and captures');
} finally {
  await browser.close();
}
