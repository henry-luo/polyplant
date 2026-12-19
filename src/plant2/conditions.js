// Port of plant2/conditions.ls: weathered habits. PolyPlant ports the
// natural habit; dead, charred, storm and lightning fractures, pollards,
// root plates and deposits are not part of this port.
import { raise, error } from '../lambda/core.js';

export function material(p) {
  if (p.habit === 'dead') return { ...p, bark: '#897b66', weathering: 0.97, scars: 1.0, lichen: 0.66, roughness: 0.95 };
  if (p.habit === 'charred') return { ...p, bark: '#342e2b', weathering: 0.09, lichen: 0.0, scars: 0.81, ridges: 1.88, barkType: 'plate', roughness: 0.97 };
  if (p.habit === 'moss') return { ...p, lichen: 1.0, weathering: 1.0, roughness: 0.91 };
  if (p.habit === 'snow') return { ...p, leaf: '#e7edf3', tips: '#f7fcff', bark: '#c9c9c2', roughness: 0.93 };
  return p;
}
export function fracture(p, u, a, rank) {
  if (p.habit === 'dead') return rank < 0.51;
  if (p.habit === 'charred') return rank < 0.75;
  if (p.habit === 'lightning') return u > 0.74 || Math.sin(a) > 0.51;
  if (p.habit === 'storm') return Math.cos(a) > 0.22 || u > 0.91;
  return false;
}
export function broken() {
  raise(error('Plant2 broken limbs are not ported'));
}
export function pollard() {
  raise(error('Plant2 pollarded trees are not ported'));
}
export function plate() {
  raise(error('Plant2 uprooted trees are not ported'));
}
export function apply_condition(p, b) {
  if (['uprooted', 'moss', 'snow'].includes(p.habit)) raise(error(`Plant2 ${p.habit} habits are not ported`));
  return b;
}
