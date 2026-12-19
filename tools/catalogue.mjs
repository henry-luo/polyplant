// The Plant2 catalogue as PolyPlant uses it. PolyWorld's catalogue and
// profile tables are index-aligned and hold every species, including the
// plants that Flora owns (botany/ownership.ls). This merges each row with
// its profile and keeps the Plant2 presets.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// PolyWorld prefixes the owner tags of shared plants with its project name.
// PolyPlant's copies name the owner alone ("flora" or "plant2").
export const publish = (text) => text.replace(/("owner":\s*")[a-z]+_(flora|plant2)"/g, '$1$2"');

export function catalogue(source) {
  const read = (path) => JSON.parse(publish(readFileSync(join(source, path), 'utf8')));
  const species = read('plant2/catalog.json'), profiles = read('plant2/profiles.json'), shared = read('botany/shared.json');
  const flora = new Set(shared.filter((q) => q.owner === 'flora').map((q) => q.plant2));
  const epiphyte = (sp) => sp.kind === 'epiphyte' || (sp.tags ?? []).includes('epiphyte');
  const delegated = (sp) => epiphyte(sp) || ['succulent', 'cactus'].includes(sp.kind) || flora.has(sp.id);
  return species.map((sp, k) => ({ ...sp, ...profiles[k] })).filter((sp) => !delegated(sp));
}
