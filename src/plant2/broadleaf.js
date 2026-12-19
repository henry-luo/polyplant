// Port of plant2/broadleaf.ls: species overrides in TreeGen grow.js outside
// the woodland crown table. rise and fork are also draw counts. Preserve
// the first random pitch even when the form replaces it with a new draw.
const FORMS = {
  'Flat-top Acacia': { stem: 0.78, begin: 0.5, rise: 1, fork: 1, arch: 0.11 },
  'African Baobab': { stem: 0.68, begin: 0.5, rise: 1 },
  'Mediterranean Olive': { stem: 0.68, begin: 0.35, rise: 1, fluted: true },
  'Indian Banyan': { stem: 0.68, begin: 0.35, rise: 1, fork: 1 },
  'Kapok': { stem: 0.83, begin: 0.61, rise: 1, fork: 1, low: true, arch: -0.12, buttress: true },
  'American Sycamore': { begin: 0.35 },
  'Cork Oak': { stem: 0.67, rise: 1, fluted: true },
  'Marula': { stem: 0.67, rise: 1 },
  'Grandidier’s Baobab': { stem: 0.804, begin: 0.61, rise: 1, fork: 1, low: true },
  'Fever Tree': { begin: 0.61 },
  'Brazil Nut Tree': { stem: 0.84, begin: 0.61, rise: 1, fork: 1 },
  'Guanacaste': { stem: 0.66, begin: 0.61, rise: 1, fork: 1, low: true },
  'Kauri': { stem: 0.84, begin: 0.61, rise: 1, fork: 1 },
  'Tualang': { stem: 0.84, begin: 0.61, rise: 1, fork: 1, low: true, buttress: true },
  'Sea Grape': { stem: 0.61, rise: 1 },
  'Argan Tree': { stem: 0.61, rise: 1, fluted: true },
  'Ghaf Tree': { stem: 0.68, rise: 1, arch: 0.145 },
  'Outeniqua Yellowwood': { rise: 1 },
};
export const form = (name) => FORMS[name] ?? null;
export function width(p, u, arc, tier) {
  const name = p.species;
  if (name === 'Grandidier’s Baobab') return 1 - 0.57 * u;
  if (['Brazil Nut Tree', 'Tualang'].includes(name)) return 1.07 - 0.76 * u;
  if (name === 'Guanacaste') return 1.18 - 0.77 * u;
  if (name === 'Argan Tree') return 1.1 - 0.71 * u;
  if (['Sea Grape', 'Ghaf Tree'].includes(name)) return 1.16 - 0.76 * u;
  if (name === 'American Tulip Tree') return (1 - u) ** 0.43 * (0.64 + 0.43 * arc);
  if (name === 'Kauri') return 0.91 + 0.23 * arc - 0.56 * u;
  if (name === 'Flat-top Acacia') return 1 - 0.47 * u;
  if (name === 'American Sycamore') return (1 - u) ** 0.31;
  if (name === 'African Baobab') return 0.86 - 0.54 * u;
  if (name === 'Mediterranean Olive') return 0.9 - 0.55 * u;
  if (name === 'Indian Banyan') return 1 - 0.74 * u;
  if (name === 'Sweetgum') return (1 - u) ** 0.75;
  if (['Cork Oak', 'Marula'].includes(name)) return 1.06 - 0.68 * u;
  if (name === 'Rainbow Eucalyptus') return (1 - u) ** 0.39 * (0.89 + 0.28 * arc);
  if (name === 'Kapok') return 1.17 - 0.91 * tier;
  return null;
}
export function rise(p, u, a, tier, y, j) {
  const name = p.species, h = p.height, lift = p.lift, left = h - y;
  let start;
  if (name === 'Grandidier’s Baobab') start = (h * (0.88 + 0.053 * u) - y) * (0.7 + lift + 0.21 * j);
  else if (['Kauri', 'Brazil Nut Tree', 'Tualang'].includes(name)) start = (h * (0.73 + 0.14 * u) - y) * (0.47 + lift) + h * j * 0.05;
  else if (name === 'Guanacaste') start = (h * (0.58 + 0.21 * u) - y) * (0.46 + lift + 0.1 * j);
  else if (['Argan Tree', 'Sea Grape'].includes(name)) start = (h * (0.73 + 0.26 * u) - y) * (0.26 + 0.5 * lift + 0.095 * j);
  else if (name === 'Ghaf Tree') start = (h * 0.9 - y) * (0.63 + lift * 0.53 + 0.09 * j);
  else if (name === 'Outeniqua Yellowwood') start = (h * (0.671 + 0.26 * u) - y) * (lift + 0.31) + 0.037 * h * j;
  else if (name === 'Flat-top Acacia') start = (h * 0.886 - y) * (0.96 + 0.1 * j) * lift * 1.85;
  else if (['African Baobab', 'Mediterranean Olive'].includes(name)) start = left * (lift * (0.51 + u * 0.78) + 0.2 * j);
  else if (name === 'Indian Banyan') start = (h * (0.44 + u * 0.29) - y) * (0.47 + lift + 0.09 * j);
  else if (['Cork Oak', 'Marula'].includes(name)) start = left * (lift * (0.52 + 0.72 * u) + 0.17 * j);
  else start = h * (0.05 + 0.08 * tier + 0.21 * (lift - 0.53) + 0.04 * j);
  return start + (p.treeForm?.fluted ? left * (0.125 * (1 - u) + 0.068 * Math.sin(3 * a)) : 0.0);
}
export function fork(p, u, v, y, j) {
  const name = p.species, h = p.height;
  if (name === 'Grandidier’s Baobab') return h * (0.916 + 0.046 * u + 0.031 * j) - y;
  if (name === 'Guanacaste') return h * (0.7 + 0.19 * u + 0.05 * j) - y;
  if (name === 'Kapok') return h * (0.072 + 0.041 * j);
  if (name === 'Indian Banyan') return h * (0.57 + u * 0.23 + 0.037 * j) - y;
  if (name === 'Flat-top Acacia') return h * (0.93 + 0.026 * j) - y;
  return h * (0.81 + u * 0.115 + 0.05 * j) - y + (name === 'Kauri' ? h * (0.136 * u - 0.119 * v - 0.024) : 0.0);
}
