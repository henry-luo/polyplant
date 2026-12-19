# PolyPlant

Procedural trees, shrubs, grasses, ferns, crops and climbers, grown in your browser with [three.js](https://threejs.org). Pick one of **736 presets**, edit its recipe, orbit the result and export it as glTF. Every model is generated locally in a Web Worker, including its painted bark and leaf textures. There is no build step and nothing to install.

**[Open the live demo](https://henry-luo.github.io/polyplant/)** · [English oak](https://henry-luo.github.io/polyplant/#english-oak) · [Japanese maple](https://henry-luo.github.io/polyplant/#japanese-maple) · [Weeping willow](https://henry-luo.github.io/polyplant/#weeping-willow) · [Pampas grass](https://henry-luo.github.io/polyplant/#pampas-grass)

PolyPlant is the public release of **Plant2**, the vegetation generator in [PolyWorld](https://github.com/henry-luo/polyworld). Plant2 is developed in [Lambda Script](https://github.com/henry-luo/lambda) as a port of [TreeGen 2.15.0](https://github.com/SamG-Coder/ProcThreeTree/tree/591002a62b6807d3876162e8477370ed8c5f1d5d), and ported here, module by module, to plain JavaScript. Its sibling, [PolyFlora](https://github.com/henry-luo/polyflora), does the same for Flora, PolyWorld's generator of flowers, succulents and garden plants.

| | | | | |
|:-:|:-:|:-:|:-:|:-:|
| ![English oak](docs/images/english-oak.jpg) | ![Japanese maple](docs/images/japanese-maple.jpg) | ![Weeping willow](docs/images/weeping-willow.jpg) | ![Jacaranda](docs/images/jacaranda.jpg) | ![Horse chestnut](docs/images/horse-chestnut.jpg) |
| English oak | Japanese maple | Weeping willow | Jacaranda | Horse chestnut |
| ![Blue blossom](docs/images/blue-blossom.jpg) | ![Pampas grass](docs/images/pampas-grass.jpg) | ![Western sword fern](docs/images/western-sword-fern.jpg) | ![Common sunflower](docs/images/common-sunflower.jpg) | ![English ivy](docs/images/english-ivy.jpg) |
| Blue blossom | Pampas grass | Western sword fern | Common sunflower | English ivy |

## What you can do

| | |
|---|---|
| **Browse** | 736 presets: 441 trees, 176 shrubs, 92 grasses, 13 ferns, 8 crops and 6 climbers. Filter by growth form, by climate or by Edible Fruit. Search by English or Latin name, preset number, region or habitat. |
| **Edit** | Change any scalar setting of a preset's recipe, grouped as Form, Leaves, Flowers and fruit, Bark and Detail. These include the seed, height, trunk radius, branching, lean and twist; leaf shape, size, margin, venation and colour; flower and fruit organs; bark type, ridges, peeling and lichen; and mesh and texture resolution. |
| **Paint** | Each specimen paints its own bark and leaf maps (base colour, normal, and occlusion, roughness and metal) from one seeded noise field, so the wood and the foliage agree. |
| **Export** | GLB with instanced groups (`EXT_mesh_gpu_instancing`), baked GLB with every instance merged, recipe JSON and PNG screenshots. Models are in metres. |
| **Share** | The address bar always holds the preset and the settings you changed, for example `#english-oak&height=14&seed=7`. |
| **Script** | The generator is a set of ES modules. Call `plant.generate(recipe)` in the browser or in Node. |

## Start here

1. Open the [live demo](https://henry-luo.github.io/polyplant/), or [run PolyPlant locally](#run-it-locally).
2. Pick a plant on the left. Filter by group, or search for `Quercus`, `maple`, `#412` or `mediterranean`.
3. Move a slider. The plant regrows when you release it. **Randomise** picks a new seed, and **Reset** restores the preset.
4. Export a GLB, or save the recipe JSON and load it again later.

## The plant library

Plant2's catalogue has 1,309 presets. This release grows the 736 whose generation routes are ported so far.

| Kind | In PolyPlant | In Plant2 |
|---|---:|---:|
| Trees | 441 | 707 |
| Shrubs | 176 | 201 |
| Grasses | 92 | 93 |
| Ferns | 13 | 13 |
| Crops | 8 | 111 |
| Climbers | 6 | 19 |
| Herbs, tropical foliage, aquatic and marsh plants, bamboos, mosses, lichens and others | 0 | 165 |
| **Total** | **736** | **1,309** |

The remaining presets wait for these routes:

- the gridded nature meshes of the urban, orchard, Kitchen Garden and Spices & Aromatics collections (136 presets)
- the herb, tropical, aquatic, marsh, bamboo, moss, lichen and other forms (152)
- conifer shoots and needle masks (108)
- Australian scaffolds, such as the eucalypts (67)
- palms, and palm and yucca crowns (47)
- the other crop forms, such as cereals, legumes and fruiting vegetables (30)
- special bark patterns, such as paper, mottled and rainbow bark (19)
- other climber canopies (10), and mangrove and hanging roots (6)

`data/plant2/presets.json` lists every preset in this release and, for the others, the route each one needs.

## Recipes

A recipe names a preset by its number (`id`) or name (`species`), plus any settings you changed. Omitted settings use the preset's defaults, and every number is clamped to its range. Lengths are metres.

```json
{
  "version": 1,
  "generator": "treegen",
  "plant": { "id": 0, "seed": 7, "height": 14, "lean": 0.2 }
}
```

`plant.controls.describe(id)` lists each setting of a preset with its type, default, range and choices. Settings that need routes not yet ported, such as material donors, branch sketches, shader graphs, growth simulation, dead stubs, epiphytes and root sites, are rejected with an error. On trees and shrubs, so are bloom stages, autumn colour, close-up detail, 2048- and 4096-pixel maps, and some habits, bark types and leaf shapes, such as storm-broken limbs, paper bark and needles. The viewer leaves these out.

## Use the models

**GLB.** Each draw group (the wood, the foliage, or a grass or fern's blades) becomes one mesh with vertex colours (`COLOR_0`) and its own painted textures. Leaf cards use an alpha cutout, and the bark repeats along the limbs. The instanced export keeps one copy of each group and its placements. If your tool does not read `EXT_mesh_gpu_instancing`, use **GLB (baked)**.

```js
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const gltf = await new GLTFLoader().loadAsync('english-oak-334.glb');
scene.add(gltf.scene);
```

**In code.** The same modules run in the browser and in Node 22 or later:

```js
import * as plant from './src/plant.js';

const model = plant.generate(plant.recipe(0, { seed: 7 }));   // English oak
for (const group of model.groups) {
  // group.mesh: positions, normals, colours, uvs, indices (metres)
  // group.matrices: column-major 4×4 instance poses
  // group.material.maps: { size, albedo, normal, orm } as RGBA bytes, row 0 first
  console.log(group.kind, group.mesh.indices.length / 3, group.matrices.length);
}
```

In the viewer, `window.polyplant` exposes the scene, the current state and the generator for scripting from the console.

## Run it locally

You need a browser with WebGL 2, module workers and JSON import attributes, such as Chrome or Edge 123+, Safari 17.2+ or Firefox 138+. The tools and tests need Node.js 22 or later.

```bash
git clone https://github.com/henry-luo/polyplant.git
cd polyplant
node tools/serve.mjs
```

Then open <http://localhost:8080>. Any static file server works, for example `python3 -m http.server`. Opening `index.html` directly from disk does not, because browsers block module workers on `file://`. Most presets grow in under a second.

```bash
npm test            # builds one preset of each kind and checks the meshes and maps
npm run test:all    # all 736 presets (several minutes)
```

## How PolyPlant follows PolyWorld

Plant2 is developed in PolyWorld, in Lambda Script. PolyPlant is synchronised and released from there. PolyWorld's sources are not public yet, so the sync tools below are for maintainers with a PolyWorld checkout.

- **One module per source.** `src/plant2/wood.js` is `plant2/wood.ls`, with the same functions in the same order. The first comment of each module names its source, so a sync ports only the diffs of the files that changed. `src/botany/` holds the shared botany modules, `src/flora/` the Flora organs that Plant2 uses for flowers and fruit, `src/fit/` the organ fitter, and `src/lambda/` the small part of Lambda's runtime that the ports rely on.
- **Tracking.** `sync.json` records the source commit and a hash of every source and data file as last ported. `node tools/sync.mjs status --source <checkout>` lists the sources that have changed since. `node tools/sync.mjs data` copies and derives the JSON tables, and `node tools/sync.mjs mark` records a finished sync.
- **Coverage.** `node tools/presets.mjs --source <checkout>` grows every Plant2 preset with the current port and rewrites `data/plant2/presets.json`. Run `node tools/sync.mjs data` afterwards to refresh the catalogue rows in `data/plant2/species.json`.
- **Parity.** These Plant2 modules were first ported for PolyFlora, where the generated meshes of its 26 Plant2-hosted plants match PolyWorld to within 3e-10. This first release has not yet been compared with PolyWorld preset by preset.

### Known differences

- JavaScript's `Math.sin`, `Math.cos` and `Math.pow` can differ from the C library in the last bit, so a few leaves can sit at slightly different angles than in PolyWorld.
- This release builds the full-detail level only. Plant2's reduced distance meshes, card atlases, impostors, foliage mip chains, wind animation, shader graphs, forests and ground tiles are not included. The viewer draws bark and leaves with three.js's standard material rather than Plant2's own shaders.

## Project structure

```
index.html            viewer page (importmap for three.js)
src/
  plant.js            recipe → specimen, and the preset catalogue
  plant2/             Plant2 generator, one module per plant2/*.ls
  botany/             shared organ, patch and brush geometry (botany/*.ls)
  flora/              Flora organs that Plant2 mounts (home_flora/*.ls)
  fit/                organ fitter (port of the native mesh_fit helper)
  lambda/             Lambda runtime helpers used by the ports
  viewer/             three.js scene, page logic and generator worker
data/                 catalogue and rule tables from PolyWorld
tests/                smoke test
tools/                local server, sync and coverage tools
docs/images/          gallery renders
```

## Credits

Plant2 is a port of [TreeGen 2.15.0](https://github.com/SamG-Coder/ProcThreeTree/tree/591002a62b6807d3876162e8477370ed8c5f1d5d) (ProcThreeTree) by SamG-Coder and contributors, including its generation routes, its species catalogue and its rule tables. [NOTICE.md](NOTICE.md) has its MIT licence. The viewer uses [three.js](https://threejs.org).

## Licence

[MIT](LICENSE)
