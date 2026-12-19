// Port of the counts of home_flora/plumes.ls: TreeGen plants/paint.js.
// Distance paintings and solid seed heads share the profile counts.
// PolyPlant builds no distance atlases, so the painters are not ported.
const PANICLES = ['rice', 'millet', 'weeping', 'hakone', 'moor', 'floating'];
export function stalks(p) {
  const f = p.f;
  const count = p.s.spikelets != null ? (['comb', 'spokes', 'needleFan', 'tier', 'oats'].includes(f) ? 5 : f === 'spray' ? 16 : 9)
    : ['millet', 'plume', 'rice', 'weeping', 'floating', 'tumble'].includes(f) ? 6 : f === 'mist' ? 27
    : f === 'cloud' ? 32 : f === 'silk' ? 23 : 11;
  if (f === 'sasa' || (['flameBlade', 'reed', 'basket', 'cascade', 'hummock', 'hakone'].includes(f) && !p.seeded)) return 0;
  return Math.trunc(Math.floor(p.density * count * (p.seeded ? 1.8 : 1.0) * (p.lush ? 0.34 : 1.0) + 0.5));
}
export const count = (f) =>
  f === 'tumble' ? 27 : f === 'turkeyFoot' ? 3 : f === 'paired' ? 2 : f === 'awn' ? 20
  : f === 'rice' ? 8 : f === 'millet' ? 7 : PANICLES.includes(f) ? 10 : f === 'plume' ? 96
  : f === 'mist' ? 19 : ['natal', 'reed'].includes(f) ? 36 : f === 'cloud' ? 32
  : f === 'brush' ? 54 : f === 'spike' ? 25 : 14;
export const draws = (f) => count(f) * (['tumble', 'turkeyFoot', 'paired', 'awn'].includes(f) ? 1
  : PANICLES.includes(f) || ['plume', 'mist', 'natal', 'reed', 'cloud'].includes(f) ? 3 : 2);
