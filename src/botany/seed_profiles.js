// Port of botany/seed_profiles.ls. Cone and nut dimensions in mm. IDs are
// Plant IDs, never catalogue row numbers.
import ALL_DATA from '../../data/flora/seed_profiles.json' with { type: 'json' };

export const ALL = ALL_DATA;
export const key = (q) => (q.scales != null ? 'cone-' : 'nut-') + String(q.id);
const BY_ID = Object.fromEntries(ALL.flatMap((q) => [[String(q.id), q], [key(q), q]]));
export const find = (id) => (id == null ? null : BY_ID[String(id)] ?? null);
export const conifer = (id) => find(id)?.scales != null;
export const section = (q) => ['walnut', 'gevuina', 'brazil', 'stone', 'retained'].includes(q.kind);
export const NATIVE_CONES = ALL.filter((q) => q.scales != null && q.id !== 37).map((q) => q.id);
