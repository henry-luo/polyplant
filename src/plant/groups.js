// Port of plant/groups.ls. Browse groups are independent of the generator's
// single kind. Keep source tags intact and add only documented growth forms
// missing from that catalog.
// Sinningia: https://indiaflora-ces.iisc.ac.in/herbsheet.php?cat=13&id=10917
// Musa: https://plants.ces.ncsu.edu/plants/musa-acuminata/common-name/banana-plant/
// Codiaeum: https://powo.science.kew.org/taxon/77513364-1
// Cordyline: https://powo.science.kew.org/taxon/533580-1
// Pandanus: https://profiles.ala.org.au/opus/foa/profile/Pandanus%20tectorius
export const GROUPS = ['SeedThree', 'tree', 'shrub', 'herb', 'grass', 'fern', 'climber', 'bamboo', 'cactus', 'succulent', 'epiphyte', 'moss', 'lichen', 'liverwort',
  'aquatic', 'marine', 'marsh', 'crop', 'berry', 'carnivorous', 'ornamental', 'plantation', 'scrub', 'tropical', 'subtropical', 'temperate', 'Edible Fruit', 'Kitchen Garden', 'Spices & Aromatics'];
const EXTRA = new Map([['Florist Gloxinia', ['herb']], ['Banana', ['herb']],
  ['Croton', ['shrub', 'tree']], ['Red Ti Plant', ['shrub', 'tree']], ['Screw Pine', ['shrub', 'tree']]]);
// Culinary fruit presets span multiple families and growth forms. Older
// entries inconsistently tag grapes, bananas and orchard trees as edible.
const EDIBLE = [
  12, 19, 77, 82, 94, 96, 97, 133, 232, 242, 294, 314, 323, 362, 375, 401, 402, 460, 511,
  513, 514, 515, 516, 518, 519, 559, 576, 577, 578, 579, 580, 581, 582, 583, 652, 658, 663,
  835, 836, 877, 878, 879, 880, 881, 882, 883, 884, 885, 886, 887, 888, 889, 890, 891, 893,
  894, 895, 896, 897, 898, 899, 900, 906, 969, 977, 995, 996, 1014, 1022, 1055, 1064, 1070,
  1106, 1126, 1331, 1334, 1363, 1394];
export const edible = (sp) => sp.specimen?.collection === 'orchard' || EDIBLE.includes(sp.id);
// A wider set for modelling and checking crops. Includes untagged nuts,
// tropical palms, plantation and wild species outside the picker category.
const FOOD = [42, 73, 92, 236, 284, 374, 432, 435, 469, 520, 521, 522, 524, 810, 811, 816, 818, 819, 820, 833, 834, 843, 874,
  909, 910, 929, 967, 1062, 1073, 1102, 1109, 1111, 1114, 1122, 1123, 1125, 1144, 1150, 1165, 1174, 1187, 1202, 1203, 1249, 1330, 1361, 1519];
export const food_model = (sp) => edible(sp) || (sp.tags ?? []).includes('edible') ||
  ['spices', 'kitchen-garden'].includes(sp.specimen?.collection) || FOOD.includes(sp.id);
export const tags = (sp) => GROUPS.filter((tag) => (tag === 'Spices & Aromatics' && sp.specimen?.collection === 'spices') ||
  (tag === 'Kitchen Garden' && sp.specimen?.collection === 'kitchen-garden') ||
  (tag === 'Edible Fruit' && edible(sp)) || tag === sp.kind || (sp.tags ?? []).includes(tag) || (EXTRA.get(sp.name) ?? []).includes(tag));
export const includes = (tags, chosen) => chosen.every((tag) => tags.includes(tag));
