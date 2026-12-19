// The Plant catalogue as PolyPlant uses it. PolyWorld's catalogue and
// profile tables are index-aligned and hold every species, including the
// plants that Flora owns (botany/ownership.ls). This merges each row with
// its profile, appends the imported presets (plant/imports.json, paired
// rows that carry an origin) and keeps the Plant presets.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// PolyWorld names shared plants and their owners with its own prefixes and
// version numbers. PolyPlant's copies use the plain names: the key "plant"
// for the Plant catalogue index, and the owners "flora" and "plant".
export const publish = (text) => text
  .replace(/("owner":\s*")[a-z]+_(flora|plant)\d*"/g, '$1$2"')
  .replace(/"plant\d+"(\s*:)/g, '"plant"$1');

// Paths here name PolyWorld's Plant folder plant/. In the checkout the
// folder may carry a version number; the newest one with a catalogue wins.
const folders = new Map();
export function upstream(source, path) {
  if (!folders.has(source)) {
    const found = existsSync(source) ? readdirSync(source).filter((d) => /^plant\d*$/.test(d) && existsSync(join(source, d, 'catalog.ls'))) : [];
    folders.set(source, found.sort((x, y) => Number(x.slice(5) || 1) - Number(y.slice(5) || 1)).at(-1) ?? null);
  }
  const folder = folders.get(source);
  return folder == null ? null : path.replace(/^plant\//, `${folder}/`);
}

export function catalogue(source) {
  const read = (path) => JSON.parse(publish(readFileSync(join(source, upstream(source, path)), 'utf8')));
  const species = read('plant/catalog.json'), profiles = read('plant/profiles.json'), shared = read('botany/shared.json');
  const flora = new Set(shared.filter((q) => q.owner === 'flora').map((q) => q.plant));
  const epiphyte = (sp) => sp.kind === 'epiphyte' || (sp.tags ?? []).includes('epiphyte');
  const delegated = (sp) => epiphyte(sp) || ['succulent', 'cactus'].includes(sp.kind) || flora.has(sp.id);
  const extra = existsSync(join(source, upstream(source, 'plant/imports.json'))) ? read('plant/imports.json') : [];
  return [...species.map((sp, k) => ({ ...sp, ...profiles[k] })), ...extra.map((row) => ({ ...row.item, ...row.model }))]
    .filter((sp) => !delegated(sp));
}
