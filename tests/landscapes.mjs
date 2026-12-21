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
    const before = await image();
    assert(before.length > 40000, 'Expected a detailed landscape');
    await page.mouse.move(600, 340);
    await page.mouse.down();
    await page.mouse.move(755, 376, { steps: 4 });
    await page.mouse.up();
    await page.mouse.wheel({ deltaY: -160 });
    assert(!before.equals(await image()), 'Expected an orbit and zoom');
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
