// Finds a profile photo on Wikimedia Commons for each species in the wiki
// and records it, with its credit, in docs/wiki/photos.json. The pages link
// to the photo on Wikimedia; no image is copied into the repository.
//
//   node tools/wiki-photos.mjs              look up species without a photo
//   node tools/wiki-photos.mjs --refresh    look up every species again
//   node tools/wiki-photos.mjs english-oak,red-maple   look up these again
//
// It tries English Wikipedia articles in turn (the Latin name, the common
// name, the binomial, the genus) and takes the first article's lead image
// that is hosted on Commons, so the image is freely licensed. Maps, plates
// and drawings are passed over while another candidate has a photo. To
// choose a photo by hand, add "photo: File:Name.jpg" to the species'
// facts in docs/wiki/text/<slug>.md; "photo: none" keeps a species without
// one when no free photo of it exists, so a lookup cannot pick a wrong one.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { presets } from './wiki-presets.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const OUT = join(ROOT, 'docs/wiki/photos.json');
const WIDTH = 500;
const HEADERS = { 'User-Agent': 'wiki-photo-lookup/1.0 (static site build script)', 'Api-User-Agent': 'wiki-photo-lookup/1.0' };

const arg = process.argv.slice(2).find((a) => !a.startsWith('--'));
const refresh = process.argv.includes('--refresh');
const photos = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {};

const override = (id) => {
  const file = join(ROOT, 'docs/wiki/text', `${id}.md`);
  if (!existsSync(file)) return null;
  const m = /^photo:\s*(File:.+|none)\s*$/m.exec(readFileSync(file, 'utf8').split('\n---\n')[0]);
  return m ? m[1].trim() : null;
};
const wanted = presets().map((p) => ({ ...p, id: p.slug, title: p.name })).filter((p) => {
  if (arg) return arg.split(',').includes(p.id);
  const o = override(p.id);
  if (o === 'none') return Boolean(photos[p.id]);
  return refresh || !photos[p.id] || (o && photos[p.id].file !== o);
});

const DRAWING = /\.(svg|gif|tiff?)$|map|range|distribution|k(ö|oe)hler|illustrat|plate|botanical|curtis|drawing|herbarium|specimen|sketch|lithograph|engraving|tafel|watercolou?r|flora de/i;

// Wikimedia allows a client that sends no contact details 10 requests a
// minute: one request at a time, at least PACE ms apart, and a 429 waits
// for its Retry-After (or backs off from 5 s).
const PACE = 7000;
const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
let last = 0;
async function api(host, params) {
  const url = `https://${host}/w/api.php?` + new URLSearchParams({ format: 'json', formatversion: '2', ...params });
  for (let attempt = 0; ; attempt++) {
    await sleep(Math.max(0, last + PACE - Date.now()));
    last = Date.now();
    const r = await fetch(url, { headers: HEADERS });
    if (r.ok) return r.json();
    if (r.status !== 429 || attempt >= 5) throw new Error(`${host}: HTTP ${r.status}`);
    const wait = 1000 * (+r.headers.get('retry-after') || 5 * 2 ** attempt);
    console.log(`${host}: busy, waiting ${Math.round(wait / 1000)} s`);
    await sleep(wait);
  }
}
const chunks = (xs, n) => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n));

function candidates(p) {
  // "Citrus × sinensis" is also written "Citrus sinensis"; cultivar names go.
  const clean = p.latin.split(' ').filter((w) => w !== '×' && !/^['‘"]/.test(w));
  return [...new Set([p.latin, clean.join(' '), p.title, clean.slice(0, 2).join(' '), clean[0]])].filter(Boolean);
}

// Wikipedia: lead image of each candidate article.
const titles = [...new Set(wanted.flatMap((p) => (override(p.id) ? [] : candidates(p))))];
const leadImage = new Map();
for (const group of chunks(titles, 50)) {
  const q = (await api('en.wikipedia.org', { action: 'query', prop: 'pageimages', piprop: 'name', redirects: '1', titles: group.join('|') })).query;
  const to = new Map();
  for (const n of q.normalized ?? []) to.set(n.from, n.to);
  for (const r of q.redirects ?? []) to.set(r.from, r.to);
  const image = new Map((q.pages ?? []).filter((pg) => pg.pageimage).map((pg) => [pg.title, pg.pageimage]));
  for (const t of group) {
    let u = t;
    for (let i = 0; i < 3 && to.has(u); i++) u = to.get(u);
    if (image.has(u)) leadImage.set(t, { file: `File:${image.get(u)}`, article: u });
  }
}

// Commons: the files, with their licence and author. A file that is not on
// Commons (a non-free image kept on Wikipedia itself) is not used.
const files = [...new Set([...leadImage.values()].map((v) => v.file).concat(wanted.map((p) => override(p.id)).filter((o) => o && o !== 'none')))];
const info = new Map();
// Commons fills in "No machine-readable author provided. User:X assumed
// (based on copyright claims)." when a file names no author: keep X.
export function cleanArtist(a) {
  const m = /No machine-readable author provided\.\s*(?:User:)?([^\s(]+)/.exec(a);
  if (m) a = m[1];
  a = a.replace(/^User:/, '').replace(/\s*\(talk\)\s*$/i, '').replace(/\s*\(\s*https?:\S+\s*\)/g, '').replace(/\s*https?:\S+/g, '').trim();
  return a.length > 90 ? a.slice(0, 87).replace(/\s+\S*$/, '') + '…' : a;
}
const strip = (html) => String(html ?? '').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
for (const group of chunks(files, 50)) {
  const q = (await api('commons.wikimedia.org', { action: 'query', prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiurlwidth: String(WIDTH), titles: group.join('|') })).query;
  const to = new Map((q.normalized ?? []).map((n) => [n.to, n.from]));
  for (const pg of q.pages ?? []) {
    const ii = pg.imageinfo?.[0];
    if (!ii || pg.missing) continue;
    const m = ii.extmetadata ?? {};
    let artist = cleanArtist(strip(m.Artist?.value));
    info.set(to.get(pg.title) ?? pg.title, {
      file: pg.title, page: ii.descriptionurl, thumb: ii.thumburl ?? ii.url, width: ii.thumbwidth ?? ii.width, height: ii.thumbheight ?? ii.height,
      mime: ii.mime, artist: artist || null, license: strip(m.LicenseShortName?.value) || null, licenseUrl: m.LicenseUrl?.value ?? null,
    });
  }
}

const doubtful = [], none = [], kept = [];
for (const p of wanted) {
  const o = override(p.id);
  if (o === 'none') { kept.push(p.id); delete photos[p.id]; continue; }
  let pick = null;
  if (o) pick = info.get(o) && { ...info.get(o), source: 'chosen by hand' };
  else {
    const found = candidates(p).map((t) => leadImage.get(t) && info.get(leadImage.get(t).file) && { ...info.get(leadImage.get(t).file), source: leadImage.get(t).article }).filter(Boolean);
    pick = found.find((f) => !DRAWING.test(f.file) && f.mime === 'image/jpeg') ?? found.find((f) => !DRAWING.test(f.file)) ?? found[0] ?? null;
    if (pick && (DRAWING.test(pick.file) || pick.mime !== 'image/jpeg')) doubtful.push(`${p.id}: ${pick.file}`);
  }
  if (!pick) { none.push(p.id); delete photos[p.id]; continue; }
  delete pick.mime;
  photos[p.id] = pick;
}
const sorted = Object.fromEntries(Object.keys(photos).sort().map((k) => [k, photos[k]]));
writeFileSync(OUT, JSON.stringify(sorted, null, 1) + '\n');
console.log(`${wanted.length} looked up: ${wanted.length - none.length - kept.length} found, ${none.length + kept.length} without a photo.`);
if (kept.length) console.log(`Kept without a photo (photo: none): ${kept.join(', ')}`);
if (none.length) console.log(`No photo: ${none.join(', ')}`);
if (doubtful.length) console.log(`Check these (drawing, map or not a JPEG):\n  ${doubtful.join('\n  ')}`);
