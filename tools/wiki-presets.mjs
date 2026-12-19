// The presets the wiki covers: every species this release grows, sorted by
// name, with the slug the viewer uses in its address (#english-oak).
import * as plant from '../src/plant.js';

export const presets = () => plant.SPECIES.map((sp) => ({
  id: sp.id, slug: plant.slug(sp.name), name: sp.name, latin: sp.latin ?? '', kind: sp.kind,
  groups: plant.groups.tags(sp), height: sp.height,
})).sort((a, b) => a.name.localeCompare(b.name, 'en'));
