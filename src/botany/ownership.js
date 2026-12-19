// Port of botany/ownership.ls. Shared whole-plant identity. A cut stem or a
// mounted organ can still use the Flora preset even when Plant2 owns the
// mature specimen.
import SHARED_DATA from '../../data/botany/shared.json' with { type: 'json' };
import { inn } from '../lambda/core.js';

export const SHARED = SHARED_DATA;
const BY_ID = Object.fromEntries(SHARED.map((q) => [String(q.plant2), q]));
const BY_KEY = Object.fromEntries(SHARED.map((q) => [q.flora, q]));
export const plant = (id) => BY_ID[String(id)];
export const preset = (key) => BY_KEY[key];
const IDS = SHARED.filter((q) => q.owner === 'homer_flora').map((q) => q.plant2);
export const epiphyte = (sp) => sp.kind === 'epiphyte' || inn('epiphyte', sp.tags);
export const delegated = (sp) => epiphyte(sp) || ['succulent', 'cactus'].includes(sp.kind) || IDS.includes(sp.id);
