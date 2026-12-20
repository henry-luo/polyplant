// Port of botany/reproduction.ls. A profile describes a fertile specimen.
// Lengths on Flora heads are relative to a 100-unit corolla. Plant uses the
// last column (diameter in metres). Keep identities explicit. A common name
// containing "apple" or "berry" is not a reliable indication of either fruit
// anatomy or sexual system.
import { add, mul, sub, range, error, or } from '../lambda/core.js';
import CULTIVARS_DATA from '../../data/flora/cultivars.json' with { type: 'json' };
import EXOTICS_DATA from '../../data/flora/exotics.json' with { type: 'json' };

export const CULTIVARS = CULTIVARS_DATA;
export const EXOTICS = EXOTICS_DATA;
// Shared fruit morphology is independent of taxonomy and colour inheritance.
const ANALOGUES = new Map(EXOTICS.map((q) => [q.id, q.fruitLike]));
export const PARENTS = new Map(CULTIVARS.map((q) => [q.id, q.parent]));

const TYPES = [
  ['round', 32, 46, [0.75, 0.54, 0.26], 0.084, [1187]],
  ['berry', 32, 31, [0.91, 0.09, 0.13], 0.011, [242, 995]],
  ['berry', 32, 35, [0.82, 0.076, 0.19], 0.018, [375]],
  ['berry', 32, 32, [0.93, 0.16, 0.031], 0.024, [323]],
  ['berry', 32, 34, [0.22, 0.17, 0.31], 0.011, [232]],
  ['berry', 30, 29, [0.23, 0.29, 0.46], 0.013, [969, 1014, 1064, 1363]],
  ['berry', 32, 32, [0.29, 0.36, 0.56], 0.017, [294]],
  ['berry', 32, 42, [0.21, 0.099, 0.28], 0.022, [886]],
  ['berry', 32, 32, [0.22, 0.09, 0.23], 0.033, [899]],
  ['drupe', 32, 43, [0.86, 0.14, 0.052], 0.029, [362]],
  ['drupe', 32, 49, [0.96, 0.63, 0.11], 0.092, [133]],
  ['drupe', 32, 36, [0.89, 0.48, 0.067], 0.043, [977]],
  ['round', 32, 33, [0.67, 0.45, 0.21], 0.027, [882]],
  ['pome', 32, 33, [0.33, 0.12, 0.32], 0.014, [1022]],
  ['pome', 34, 49, [0.95, 0.78, 0.14], 0.101, [1055]],
  ['pome', 35, 33, [0.84, 0.19, 0.07], 0.034, [836]],
  ['pome', 32, 33, [0.77, 0.21, 0.064], 0.014, [1361]],
  ['round', 32, 36, [0.81, 0.15, 0.12], 0.041, [885]],
  ['round', 32, 35, [0.73, 0.82, 0.37], 0.092, [897]],
  ['round', 32, 30, [0.29, 0.45, 0.15], 0.104, [900]],
  ['ribbed', 32, 32, [0.29, 0.08, 0.155], 0.027, [898]],
  ['spiny', 32, 43, [0.61, 0.58, 0.22], 0.18, [879]],
  ['spiny', 32, 49, [0.39, 0.55, 0.205], 0.158, [893]],
  ['spiny', 32, 36, [0.58, 0.71, 0.32], 0.102, [894, 895]],
  ['spiny', 32, 49, [0.64, 0.59, 0.21], 0.286, [877]],
  ['spiny', 32, 64, [0.74, 0.64, 0.256], 0.156, [878]],
  ['spiny', 32, 36, [0.91, 0.14, 0.08], 0.036, [880]],
  ['spiny', 32, 36, [0.91, 0.23, 0.21], 0.034, [881]],
  ['amazon', 33, 36, [0.32, 0.121, 0.35], 0.037, [1331]],
  ['pod', 14, 80, [0.36, 0.18, 0.075], 0.034, [321]],
  ['aggregate', 25, 24, [0.96, 0.43, 0.048], 0.025, [996]],
  ['aggregate', 19, 16, [0.54, 0.39, 0.18], 0.016, ['ranunculus', 'buttercup']],
  ['ash', 8, 32, [0.66, 0.45, 0.19], 0.009, [812, 813, 814, 815]],
  ['berry', 24, 23, [0.17, 0.092, 0.198], 0.014, [94, 132, 810, 811, 824, 843, 928, 1355]],
  ['berry', 20, 20, [0.98, 0.46, 0.08], 0.018, [21, 922, 1243]],
  ['pod', 15, 62, [0.36, 0.22, 0.14], 0.041, [292, 1094, 1148, 1154, 1327]],
  ['capsule', 29, 54, [0.45, 0.27, 0.12], 0.091, [35, 52, 167, 1096, 1097, 1105, 1189, 1375, 1376]],
  ['spiny', 28, 38, [0.86, 0.17, 0.055], 0.042, [1333]],
  ['drupe', 32, 47, [0.96, 0.65, 0.19], 0.112, [1334]],
  ['pome', 35, 38, [0.88, 0.16, 0.07], 0.088, ['apple', 'crabapple', 'japanese-quince', 'firethorn', 'red-tip-photinia', 97, 312, 335, 830, 831, 832, 974]],
  ['cherry', 27, 28, [0.76, 0.038, 0.092], 0.036, ['cherry', 6, 519, 650, 833, 834, 835, 1047, 1126]],
  ['hip', 20, 25, [0.96, 0.22, 0.055], 0.032, ['rose', 'dog-rose', 'china-rose', 'rugosa-rose', 'damask-rose', 'banks-rose', 'cabbage-rose', 315, 532, 562, 1049]],
  ['berry', 34, 35, [0.85, 0.065, 0.075], 0.026, ['winterberry', 'italian-ruscus', 'israeli-ruscus', 'hypericum', 'lily-valley', 'hanging-heliconia', 'lobster-claw', 'parrot-flower', 'daphne', 'heavenly-bamboo', 'honeysuckle', 'orange-jasmine', 'arabian-jasmine', 'ixora', 140, 310, 574, 646, 826, 946, 950, 952, 954, 967, 968, 1021, 1073, 1086, 1106, 1125, 1149, 1203, 1434]],
  ['berry', 32, 34, [0.135, 0.104, 0.23], 0.026, ['lilyturf', 'mondo-grass', 'fuchsia', 'lantana', 'firebush', 'boston-ivy', 'golden-privet', 'sweet-osmanthus', 138, 314, 325, 344, 374, 870, 945, 953, 956, 1013, 1063, 1132, 1209, 1352, 1432]],
  ['berry', 38, 37, [0.22, 0.28, 0.51], 0.024, [284, 334, 955]],
  ['berry', 28, 31, [0.94, 0.9, 0.79], 0.023, ['japanese-spurge', 295, 305, 951]],
  ['berry', 37, 38, [0.99, 0.52, 0.045], 0.035, ['golden-dewdrop', 'tembusu', 'japanese-pittosporum', 'japanese-spindle']],
  ['passion', 32, 39, [1.0, 0.53, 0.055], 0.076, ['passionflower']],
  ['pod', 10, 66, [0.61, 0.45, 0.19], 0.033, ['california-poppy', 'lupin', 'sweet-pea', 'wild-indigo', 'wisteria', 'golden-chain', 'silk-tree', 'peacock-flower', 'butterfly-pea', 'trumpet-vine', 'rain-tree', 'stock', 'bleeding-heart', 'dutchmans-breeches', 10, 23, 27, 34, 60, 62, 64, 68, 76, 78, 98, 183, 187, 191, 198, 199, 207, 265, 324, 355, 363, 500, 558, 647, 821, 822, 823, 851, 861, 872, 873, 891, 901, 904, 907, 909, 923, 975, 1009, 1040, 1042, 1069, 1081, 1095, 1100, 1114, 1117, 1129, 1146, 1170, 1171, 1172, 1179, 1192, 1201, 1205, 1206, 1228, 1229, 1230, 1231, 1324, 1328, 1353, 1379]],
  ['paired', 6, 75, [0.54, 0.4, 0.16], 0.019, ['periwinkle', 'lesser-periwinkle', 'star-jasmine', 'mandevilla', 'frangipani', 'crepe-jasmine', 'water-jasmine', 110]],
  ['beak', 9, 38, [0.59, 0.38, 0.153], 0.021, ['zonal-geranium', 'ivy-geranium', 'hardy-geranium']],
  ['capsule', 11, 19, [0.57, 0.4, 0.21], 0.029, ['petunia', 'pansy', 'million-bells', 'sweet-william', 'phlox', 'creeping-phlox', 'carnation', 'creeping-woodsorrel', 'moss-rose', 'tuberose', 'primrose', 'black-eyed-vine', 'butterfly-bush', 'kangaroo-paw', 'kings-mantle']],
  ['capsule', 15, 29, [0.67, 0.49, 0.21], 0.038, ['mexican-petunia', 'mexican-false-heather', 'purple-heart', 'narcissus', 'daffodil', 'snowdrop', 'summer-snowflake', 'nerine', 'crocus', 'flax', 'morning-glory', 'moonflower', 'flowering-tobacco', 'cape-primrose', 'allium', 'shell-ginger', 'kahili-ginger', 'butterfly-ginger', 'red-spider-lily', 'beach-spider-lily', 'campion', 'tulip', 'iris', 'african-iris', 'siberian-iris', 'yellow-flag', 'lily-raceme', 'madonna-lily', 'daylily', 'rain-lily', 'crown-imperial', 'hippeastrum', 'gladiolus', 'agapanthus', 'hyacinth', 'freesia', 'foxglove', 'snapdragon', 'bluebell', 'grape-hyacinth', 'monkshood', 'delphinium', 'columbine', 'balloon-flower', 'canterbury-bells', 'hibiscus', 'rockrose', 'forsythia', 'mock-orange', 'lilac', 'canna', 'hosta', 'impatiens', 'new-guinea-impatiens', 'penstemon', 'weigela', 'deutzia', 'chinese-fringe-flower', 'crape-myrtle', 'aloe-vera', 'short-aloe', 'seeded-eucalyptus', 'lisianthus', 'alstroemeria', 'bird-of-paradise', 463, 14, 28, 51, 69, 174, 252, 270, 353, 360, 533, 943, 948, 1017, 1059, 1066, 1127, 1128, 1173, 1186, 1329, 1377, 1389]],
  ['poppy', 21, 25, [0.58, 0.46, 0.28], 0.036, ['poppy', 'iceland-poppy', 'blue-poppy', 'love-in-a-mist']],
  ['spike', 18, 42, [0.79, 0.145, 0.09], 0.058, ['magnolia', 'southern-magnolia', 'calla', 'anthurium', 466, 50, 283, 868, 869]],
  ['cone', 32, 31, [0.9, 0.54, 0.14], 0.079, ['ornamental-pineapple']],
  ['lotus', 24, 16, [0.47, 0.36, 0.16], 0.075, ['sacred-lotus', 550]],
  ['disc', 23, 10, [0.26, 0.16, 0.09], 0.11, ['chrysanthemum', 'dahlia', 'gazania', 'cape-daisy', 'strawflower', 'china-aster', 'feverfew', 'cosmos', 'daisy', 'tickseed', 'shasta-daisy', 'singapore-daisy', 'african-marigold', 'zinnia', 'calendula', 'sunflower', 'coneflower', 'black-eyed-susan', 'blanket-flower', 388]],
  ['follicle', 15, 21, [0.49, 0.35, 0.18], 0.042, ['snowball', 'jade', 'silver-jade', 'blue-echeveria', 'ghost-plant', 'moonstones', 'jelly-bean', 'golden-sedum', 'blue-bean', 'peony', 'herbaceous-peony', 'lenten-rose', 'camellia', 535, 949]],
  ['orchid', 8, 44, [0.52, 0.39, 0.18], 0.014, ['orchid', 'dendrobium', 'cymbidium', 'oncidium', 'vanda', 'mokara']],
  ['cactus', 28, 40, [0.91, 0.096, 0.23], 0.052, ['golden-barrel', 'blue-barrel', 'devils-tongue', 'bishops-cap', 'sand-dollar', 'monks-hood', 'easter-lily-cactus', 'domino-cactus', 'ball-cactus', 'golden-tower', 'claret-cup', 'lace-cactus', 'ladyfinger', 'red-headed', 'bunny-ears', 'beavertail']],
  ['olive', 16, 25, [0.21, 0.17, 0.20], 0.026, [19, 849]],
  ['drupe', 31, 36, [0.98, 0.65, 0.18], 0.095, [54, 95, 514, 518, 874, 920, 921, 1145, 1165, 1330]],
  ['pear', 32, 41, [0.76, 0.78, 0.15], 0.088, [515, 837]],
  ['pear', 30, 44, [0.19, 0.34, 0.09], 0.105, [516]],
  ['almond', 23, 33, [0.61, 0.56, 0.31], 0.043, ['almond', 517]],
  ['citrus', 34, 38, [1.0, 0.81, 0.09], 0.084, [513]],
  ['orange', 38, 38, [1.0, 0.41, 0.025], 0.094, [96, 652, 1141]],
  ['ribbed', 32, 32, [0.91, 0.09, 0.035], 0.036, [663]],
  ['guava', 32, 38, [0.66, 0.76, 0.2], 0.078, [884, 1070, 1155]],
  ['bell', 32, 35, [0.9, 0.14, 0.15], 0.076, [887, 888, 889]],
  ['fig', 31, 33, [0.48, 0.18, 0.26], 0.056, [22, 55, 656, 657, 906, 1241, 1326]],
  ['date', 22, 36, [0.77, 0.33, 0.065], 0.039, [42, 82]],
  ['palm', 30, 35, [0.32, 0.16, 0.09], 0.045, [30, 43, 63, 66, 73, 77, 92, 987, 1109, 1110, 1111, 1112, 1122, 1123, 1124, 1174, 1190, 1202, 1245, 1246, 1247, 1248, 1251, 1252, 1254, 1393, 1394, 1395, 1396, 1397, 1398, 1399, 1400]],
  ['coconut', 32, 39, [0.57, 0.4, 0.19], 0.29, [12, 1249]],
  ['acorn', 24, 35, [0.56, 0.31, 0.105], 0.033, [0, 47, 53, 186, 235, 250, 275, 281, 988, 1029, ...range(699, 730)]],
  ['nut', 31, 35, [0.5, 0.44, 0.15], 0.056, [25, 157, 162, 171, 236, 256, 342, 573, 653, 816, 817, 818, 819, 820, 827, 929, 999, 1062]],
  ['samara', 14, 37, [0.76, 0.38, 0.13], 0.027, [2, 11, 45, 246, 303, 311, 648, 659, 799, ...range(731, 748)]],
  ['banksia', 24, 58, [0.39, 0.26, 0.145], 0.066, ['banksia', 102, 194, 939]],
  ['monstera', 26, 114, [0.58, 0.69, 0.25], 0.061, ['monstera', 461]],
  ['plume', 16, 20, [0.84, 0.76, 0.57], 0.041, ['gerbera', 'fleabane', 'pasque-flower', 'clematis', 'japanese-anemone', 'anemone']],
  ['winged', 13, 21, [0.94, 0.56, 0.65], 0.005, ['elephant-bush']],
  ['silicle', 41, 49, [0.61, 0.47, 0.14], 0.009, ['shepherds-purse']],
  ['star', 27, 45, [0.99, 0.73, 0.07], 0.085, [890]],
  ['spiny', 33, 38, [0.49, 0.58, 0.16], 0.187, [658, 1144]],
  ['round', 34, 36, [0.32, 0.16, 0.23], 0.082, [883, 910]],
  ['round', 34, 36, [0.52, 0.33, 0.19], 0.19, [70, 1099]],
  ['round', 34, 36, [0.54, 0.33, 0.14], 0.075, [896, 908, 982]],
  ['gourd', 27, 54, [0.53, 0.42, 0.19], 0.141, [16, 58, 571, 1102, 1113, 1221, 1222, 1223, 1224, 1225]],
  ['cashew', 32, 42, [0.97, 0.39, 0.048], 0.083, [892, 1150]],
  ['ridged', 26, 39, [0.87, 0.39, 0.085], 0.04, ['gardenia', 'angel-trumpet', 'golden-trumpet', 944, 1350, 1351]],
];
const LOOKUP = new Map();
for (const q of TYPES) for (const id of q[5]) LOOKUP.set(String(id), { form: q[0], r: q[1], h: q[2], color: q[3], diameter: q[4] });
export const profile = (id) => LOOKUP.get(or(PARENTS.get(String(id)), or(ANALOGUES.get(String(id)), String(id)))) ?? null;
const SEPARATE = ['campion', 'winterberry', 'israeli-ruscus', 1706, 1710, 1715, 1816, 1840, 1907, 1923, 1925, 1926, 1929, 2, 94, 132, 292, 812, 813, 814, 815, 824, 30, 42, 54, 63, 73, 82, 303, 511, 574, 582, 652, 659, 822, 826, 849, 900, 910, 945, 946, 954, 955, 987, 1109, 1125, 1203, 1251, 1252, 1254, 1331, 1393, 1400];
export const separate = (id) => SEPARATE.includes(id);
export function plant_sex(id, options) {
  if (!separate(id)) return null;
  if (options.sex == null) return 'female';
  if (options.sex === 'female' || options.sex === 'male') return options.sex;
  return error('Expected female or male specimen');
}
export const fertile = (sex) => sex === 'female' || sex === 'bisexual';
export const progress = (s) => (s.bloomStage == null || s.bloomStage <= 100 ? 0.0 : s.bloomStage >= 200 ? 1.0 : (s.bloomStage - 100) * 0.01);
export const dry = (s) => (s.bloomStage == null || s.bloomStage <= 200 ? 0.0 : (s.bloomStage - 200) * 0.01);
export const scale = (s) => (0.17 + 0.83 * Math.sqrt(progress(s))) * (1 - 0.36 * dry(s));
export function color(s, green, ripe, brown) {
  const t = progress(s);
  const blush = t * t * (3 - 2 * t);
  const fresh = add(green, mul(sub(ripe, green), blush));
  return add(fresh, mul(sub(brown, fresh), 0.92 * dry(s)));
}
export const bearing = (s) => progress(s) > 0 && fertile(s.sex || 'bisexual') && profile(s.id) != null;
