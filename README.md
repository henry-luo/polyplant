# PolyPlant

Procedural plants, from conifers and palms to crops, mosses and orchids, grown in your browser with [three.js](https://threejs.org). Pick one of **1,549 presets**, edit its recipe, orbit the result and export it as glTF. Every model is generated locally in a Web Worker. There is no build step and nothing to install.

**[Open the live demo](https://henry-luo.github.io/polyplant/)** · [English oak](https://henry-luo.github.io/polyplant/#english-oak) · [Japanese maple](https://henry-luo.github.io/polyplant/#japanese-maple) · [Blue spruce](https://henry-luo.github.io/polyplant/#blue-spruce&leaf=%23275743&tips=%237da95b) · [Pampas grass](https://henry-luo.github.io/polyplant/#pampas-grass) · **[Species wiki](https://henry-luo.github.io/polyplant/docs/wiki/)** · **[Landscapes](https://henry-luo.github.io/polyplant/landscapes.html)**

PolyPlant is part of [PolyWorld](https://github.com/henry-luo/polyworld), an open library that aims to become the largest collection of procedural 3D models: photorealistic, physically and biologically accurate, modular, highly configurable, animated and rich in metadata, and as easy for AI agents to use as for people. PolyPlant releases **Plant**, PolyWorld's vegetation generator. Plant is developed in [Lambda Script](https://github.com/henry-luo/lambda) as a port of [TreeGen 2.15.0](https://github.com/SamG-Coder/ProcThreeTree/tree/591002a62b6807d3876162e8477370ed8c5f1d5d), and ported here, module by module, to plain JavaScript. Its sibling, [PolyFlora](https://github.com/henry-luo/polyflora), does the same for Flora, PolyWorld's generator of flowers, succulents and garden plants.

**[Landscape demos](https://henry-luo.github.io/polyplant/landscapes.html)** bring three Plant scenes to the browser. Click a picture to explore in 3D.

| | | |
|:-:|:-:|:-:|
| [![A path through hibiscus and palms to a turquoise lagoon](docs/images/landscape-lagoon.jpg)](https://henry-luo.github.io/polyplant/landscapes.html#lagoon) | [![A hiker among wildflowers beside a forest stream](docs/images/landscape-lakeside.jpg)](https://henry-luo.github.io/polyplant/landscapes.html#lakeside) | [![A winding path between golden birches and red maples](docs/images/landscape-autumn.jpg)](https://henry-luo.github.io/polyplant/landscapes.html#autumn) |
| [Tropical lagoon](https://henry-luo.github.io/polyplant/landscapes.html#lagoon) · palm grove | [Lakeside wildflowers](https://henry-luo.github.io/polyplant/landscapes.html#lakeside) · forest clearing | [Autumn trail](https://henry-luo.github.io/polyplant/landscapes.html#autumn) · birch woodland |

| | | | | |
|:-:|:-:|:-:|:-:|:-:|
| ![English oak](docs/images/english-oak.jpg) | ![Japanese maple](docs/images/japanese-maple.jpg) | ![Blue spruce](docs/images/blue-spruce.jpg) | ![Jacaranda](docs/images/jacaranda.jpg) | ![Horse chestnut](docs/images/horse-chestnut.jpg) |
| English oak | Japanese maple | Blue spruce | Jacaranda | Horse chestnut |
| ![Blue blossom](docs/images/blue-blossom.jpg) | ![Pampas grass](docs/images/pampas-grass.jpg) | ![Western sword fern](docs/images/western-sword-fern.jpg) | ![Common sunflower](docs/images/common-sunflower.jpg) | ![English ivy](docs/images/english-ivy.jpg) |
| Blue blossom | Pampas grass | Western sword fern | Common sunflower | English ivy |

## What makes PolyPlant different

| | |
|---|---|
| **Photorealistic** | Each specimen paints its own bark and leaf maps (base colour, normal, and occlusion, roughness and metal) from one seeded noise field, so the wood and the foliage agree. Light passes through the leaves in the viewer. |
| **True to life** | 1,549 presets with their English and Latin names, from the English oak to taro and okra. Bark ridges, peeling and lichen, leaf shape, margin and venation, and the flowers, fruit, pods and storage roots of 54 Kitchen Garden crops. |
| **Modular** | Plant builds on PolyWorld's shared botany modules, and its crops use Flora's flower and fruit organs. [PolyFlora](https://github.com/henry-luo/polyflora) in turn grows Flora's flowers on 26 Plant hosts, and the landscapes plant both together. |
| **Highly configurable** | Every preset is a recipe. Change any scalar setting, from the seed and height to the bark ridges and texture resolution, then share the result as a link or as JSON. |
| **Animated** | The landscape demos animate the breeze and the water. |
| **Rich in metadata** | Growth form, regions and habitats, with a wiki page and a live model for every preset. |
| **Human and AI friendly** | ES modules that run in the browser and in Node, with no build step. `plant.controls.describe(id)` lists every setting with its type, default, range and choices, and recipes are plain JSON. |

## What you can do

| | |
|---|---|
| **Browse** | Choose from 1,549 presets across 20 plant types. Filter by growth form, by climate or by Edible Fruit. Search by English or Latin name, preset number, region or habitat. |
| **Edit** | Change any scalar setting of a preset's recipe, grouped as Form, Leaves, Flowers and fruit, Bark and Detail. These include the seed, height, trunk radius, branching, lean and twist; leaf shape, size, margin, venation and colour; flower and fruit organs; bark type, ridges, peeling and lichen; and mesh and texture resolution. |
| **Paint** | Each specimen paints its own bark and leaf maps (base colour, normal, and occlusion, roughness and metal) from one seeded noise field, so the wood and the foliage agree. |
| **Export** | GLB with instanced groups (`EXT_mesh_gpu_instancing`), baked GLB with every instance merged, recipe JSON and PNG screenshots. Models are in metres. |
| **Share** | Click **Share** to copy a link with the preset and your edits, for example `#english-oak&height=14&seed=7`. |
| **Script** | The generator is a set of ES modules. Call `plant.generate(recipe)` in the browser or in Node. |
| **Explore** | Visit the [landscapes](https://henry-luo.github.io/polyplant/landscapes.html). Drag to orbit, right-drag to pan and scroll or pinch to zoom. Open the planting list for species and counts. **Reset view** returns to the opening camera. |
| **Read** | The [species wiki](https://henry-luo.github.io/polyplant/docs/wiki/) has a page for each of the 1,549 presets, with a facts table and the live 3D model. There are species notes on 983 pages and reference photos on 971. |

## Start here

1. Open the [live demo](https://henry-luo.github.io/polyplant/), or [run PolyPlant locally](#run-it-locally).
2. Pick a plant by thumbnail or name on the left. Filter by group, or search for `Quercus`, `maple`, `#412` or `mediterranean`.
3. Move a slider. The plant regrows when you release it. **Randomise** picks a new seed, and **Reset** restores the preset.
4. Click **Download GLB** in the top bar. Open its arrow menu for a baked GLB, recipe JSON or a PNG screenshot. Use **Load** next to **Recipe** to reopen a saved recipe.

### View and export detail

Opening a preset, an embedded wiki model or a recipe frames the whole plant at **L0 Full**. Use the buttons above the recipe to compare levels from the same camera. Editing a slider keeps your chosen level. Zooming never changes it.

| Level | What you see and export |
|---|---|
| **L0 Full** | The original 3D specimen, including the individual leaf surfaces and the wood. |
| **L1 Game** | A lighter mesh sampled from the same branches, foliage and surface grids. |
| **L2 Mobile** | Coarser grids and fewer shoots and leaves on woody plants. |
| **L3 Billboard** | A two-triangle plane with a transparent 512 × 512 image. The viewer refreshes the image from L0 as you orbit or auto-rotate, and reuses it when you pan or zoom. The exported GLB captures the current angle as a static textured plane. Available for nonempty specimens. |

Both GLB buttons export the displayed level. Recipe JSON and shared links keep the editable plant settings and reopen at L0. The viewer uses the solid plant for older `detail=cards` links.

**Open daylight** and the **Studio** background are the defaults. Switch to **Forest light** for less sky fill, or **Plain** for a custom background colour and a flat floor. **Ground** controls the contact and cast shadows in Studio and the floor in Plain. **Frame plant** restores the initial view.

## The plant library

PolyPlant grows all **1,549 presets** across **20 plant types** in Plant’s catalogue, including 234 imported from PlantGen and ProcThreeTree. The [manifest](data/plant/presets.json) and [TreeGen catalogue](data/plant/species.json) cover 1,544 presets. The other five use the [SeedThree catalogue](data/seedthree/species.json).

Search for **SeedThree** or open [Athel Tamarisk](https://henry-luo.github.io/polyplant/#athel-tamarisk), [Common Lime](https://henry-luo.github.io/polyplant/#common-lime), [London Plane](https://henry-luo.github.io/polyplant/#london-plane), [Walnut](https://henry-luo.github.io/polyplant/#walnut) or [Blackbrush](https://henry-luo.github.io/polyplant/#blackbrush). The first four use Weber–Penn branching with editable crown shape, trunk count, branch angles and leaf density. Blackbrush divides its stems at forks and lets you vary their spread, repulsion and foliage sprays. Each uses the bark and foliage maps supplied with its recipe.

A Plant recipe such as `{"version":1,"generator":"seedthree","plant":{"id":"blackbrush","seed":27,"stems":9}}` opens directly in the editor. The other IDs are `tamarisk`, `commonLime`, `londonPlane` and `walnut`. All five support L0, L1 and L2. At seed 27 the triangle totals match PolyWorld's Plant at each level. Blackbrush has small differences in the placement and joining of forks between the two implementations.

| Kind | Presets | Kind | Presets |
|---|---:|---|---:|
| Trees | 773 | Mosses | 15 |
| Shrubs | 298 | Lichens | 14 |
| Grasses | 139 | Bamboos | 9 |
| Crops | 120 | Berries | 8 |
| Herbs | 39 | Carnivorous plants | 6 |
| Tropical plants | 28 | Plantation crops | 6 |
| Ferns | 24 | Scrub | 5 |
| Aquatic plants | 21 | Marine plants | 4 |
| Climbers | 19 | Ornamentals | 2 |
| Marsh plants | 18 | Liverworts | 1 |

Try [Coconut Palm](https://henry-luo.github.io/polyplant/#coconut-palm&bloomStage=160) for a fruiting crown, [Blue Spruce](https://henry-luo.github.io/polyplant/#blue-spruce) for projected needle sprays, [Watermelon](https://henry-luo.github.io/polyplant/#watermelon) for trailing vines or [Cushion Moss](https://henry-luo.github.io/polyplant/#cushion-moss) for dense ground cover. Four collections use gridded meshes for stems, leaves, flowers and produce. Kitchen Garden has 54 presets, Spices & Aromatics has 40, Urban has 27 and Orchard has 18.

## The species wiki

`docs/wiki/` holds one static page per preset, plus an index with a search box. Every page has a facts table and an embedded model (`?embed#slug`). Where available, the page includes species notes and a credited reference photo. Pages awaiting an article show “No description yet.”

- **Text.** `docs/wiki/text/<slug>.md` holds each page's facts as `key: value` lines (`order`, `family`, `native`, `type`, `size`, `leaves`, `flowering`, `fruit`, `hardiness`, `light`, `also`, `photo`), then a `---` line, then the article in light Markdown. `[[slug]]` or `[[slug|words]]` links to another page.
- **Photos.** `node tools/wiki-photos.mjs` finds a photo on Wikimedia Commons for each species that lacks one and records it, with its author and licence, in `docs/wiki/photos.json`. The pages link to the photos on Commons, and each caption credits its author. To choose a different photo, add `photo: File:Name.jpg` to the species' facts and run the tool again with its slug, for example `node tools/wiki-photos.mjs english-oak`. `photo: none` keeps a species without a photo when no correct free one exists. It pauses between requests to stay within Wikimedia's rate limit, so a full `--refresh` takes several minutes.
- **Pages.** `node tools/wiki.mjs` writes the pages, the index and `wiki.css` from the texts, the photos and the preset catalogue. `--check` lists presets without a text or photo.

The wiki's text is under the MIT licence with the rest of PolyPlant. Each photo keeps its own licence, given in its caption.

## Recipes

A recipe names a preset by its number (`id`) or name (`species`), plus any settings you changed. Omitted settings use the preset's defaults, and every number is clamped to its range. Lengths are metres.

```json
{
  "version": 1,
  "generator": "treegen",
  "plant": { "id": 0, "seed": 7, "height": 14, "lean": 0.2 }
}
```

`plant.controls.describe(id)` lists each setting of a preset with its type, default, range and choices. The editor supports version 1 specimen recipes. Try `bloomStage` on a flowering preset to follow its flowers and fruit. The viewer omits material donors, branch sketches, shader graphs, growth simulation, dead stubs, epiphytes and root sites. Woody rigs also omit close-up crowns, maps above 1,024 pixels and some habits such as storm damage and uprooting. Botanical lifecycle recipes (version 2) remain outside this port.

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

Then open <http://localhost:8080> for the editor or <http://localhost:8080/landscapes.html> for the demos. Any static file server works, for example `python3 -m http.server`. Opening `index.html` directly from disk does not, because browsers block module workers on `file://`. Most presets grow in under a second.

```bash
npm test            # checks the catalogue and builds one preset of each kind
npm run test:all    # all 1,549 presets (several minutes)
node tests/levels.mjs  # verify L0–L2 geometry, or add --all for the catalogue
```

The library loads 112 × 112 transparent WebP previews as you scroll. Each file in `docs/cards/` is rendered from the corresponding L0 preset. To check the viewer or regenerate previews, leave the local server running and run the optional browser tools in a second terminal. Set `PORT` if the server uses a port other than 8080.

```bash
npm install --no-save --package-lock=false puppeteer@24
node tests/landscapes.mjs      # switch scenes, orbit, resize and check the renders
node tests/viewer.mjs --all  # orbit, downloads, sharing, search and all previews
node tools/thumbnails.mjs 5117  # rebuild Goldback fern, or omit IDs to rebuild all
```

### How the landscape demos work

The [landscape viewer](https://henry-luo.github.io/polyplant/landscapes.html) loads one compressed scene at a time (about 7–16 MiB). Each contains Plant’s original camera, terrain, plant meshes, materials and placement matrices. The browser draws repeated plants as instances, animates the breeze and water, and reflects the shoreline in a separate render pass. The lake and trail use Flora’s crossed flower cards, which can look flat at close range. The lagoon uses three-dimensional flowers.

The packaged scenes run directly from this repository. To refresh them from a PolyWorld checkout with a built Lambda runtime, run the following from PolyPlant. `export` runs Plant’s native landscape exporter for the three scenes. The packer then uses the mesh simplifier from three.js to prepare lighter index buffers for distant plants. It also copies Plant’s shaders.

```bash
npm install --no-save --package-lock=false three@0.187.0 puppeteer@24
node tools/landscapes.mjs export <checkout> tmp/scenes
node tools/landscapes.mjs <checkout> tmp/scenes
node tests/landscapes.mjs --capture  # refresh the README images with the local server running
```

## Model standards

PolyPlant follows [the standards that every PolyWorld model shares](https://github.com/henry-luo/polyworld#one-standard-for-every-model), with PolyFlora, PolyAqua, PolyAnimal and PolyInterior.

| | |
|---|---|
| **One catalogue** | Each preset has a stable number and slug, and one entry in [PolyWorld's shared catalogue](https://github.com/henry-luo/polyworld#one-catalog). A species that Plant and Flora can both grow resolves to that one entry. `data/plant/species.json` holds the rows of this release. |
| **Levels of detail** | **L0 Full**, **L1 Game** and **L2 Mobile** come from the same branches, foliage and surface grids, and **L3 Billboard** is captured from L0. Every level keeps the plant's silhouette. |
| **Units and axes** | Metres, right-handed, Y up. |
| **Format** | glTF 2.0 with physically based materials. Instanced groups use `EXT_mesh_gpu_instancing`, and the baked GLB merges every instance for tools without it. |
| **Provenance** | [NOTICE.md](NOTICE.md) credits the TreeGen routes, catalogue and rule tables. Each wiki photo credits its author and licence. |

## Quality and testing

PolyPlant goes through [PolyWorld's model QA](https://github.com/henry-luo/polyworld#model-qa-and-testing): automatic checks that measure every preset, then a review by eye against the real plant.

| Check | What it proves |
|---|---|
| **Parity with PolyWorld** | `tests/parity.sh` grows the same presets in PolyWorld and in PolyPlant and compares them numerically, painted textures included. All 54 Kitchen Garden presets match to within 3e-11 at four stages. [More below](#how-polyplant-follows-polyworld). |
| **Grow every preset** | `npm run test:all` grows all 1,549 presets end to end and checks every mesh, instance matrix and painted map. |
| **Levels of detail** | `node tests/levels.mjs --all` checks the L0, L1 and L2 geometry of every preset. |
| **Viewer and landscapes** | `node tests/viewer.mjs --all` checks orbiting, downloads, sharing, search and every preview in a headless browser. `node tests/landscapes.mjs` switches scenes, orbits, resizes and checks the renders. |
| **Wiki** | `node tools/wiki.mjs --check` lists any preset without an article or a photo. |

Tests cannot tell whether a plant looks right, so PolyWorld also compares models with photographs of the real species: the silhouette, proportions, colours and surface detail, at every level. The [species wiki](https://henry-luo.github.io/polyplant/docs/wiki/) includes reference photos where available.

## How PolyPlant follows PolyWorld

Plant is developed in PolyWorld, in Lambda Script. PolyPlant is synchronised and released from there. PolyWorld's sources are not public yet, so the sync tools below are for maintainers with a PolyWorld checkout.

- **One module per source.** `src/plant/wood.js` is `plant/wood.ls`, with the same functions in the same order. The first comment of each module names its source, so a sync ports only the diffs of the files that changed. `src/botany/` holds the shared botany modules, `src/flora/` the Flora organs that Plant uses for flowers and fruit, `src/fit/` the organ fitter, and `src/lambda/` the small part of Lambda's runtime that the ports rely on.
- **Tracking.** `sync.json` records the source commit and a hash of every source and data file as last ported. `node tools/sync.mjs status --source <checkout>` lists the sources that have changed since. `node tools/sync.mjs data` copies and derives the JSON tables, and `node tools/sync.mjs mark` records a finished sync.
- **Coverage.** `node tools/presets.mjs --source <checkout>` grows every Plant preset with the current port and rewrites `data/plant/presets.json`. Run `node tools/sync.mjs data` afterwards to refresh the catalogue rows in `data/plant/species.json`.
- **Parity.** `tests/parity.sh plant <ids>` grows the same presets in PolyWorld, through the Lambda harness in `tests/lambda/`, and in PolyPlant, through its mirror in `tests/harness/`, and compares the two numerically, painted textures included (relative tolerance, default 1e-6). `STAGE` sets the bloom stage. All 54 Kitchen Garden presets match PolyWorld to within 3e-11, at their default stage and when flowering (60), fruiting (160) and dry (250). The other Plant modules were first ported for PolyFlora, where the generated meshes of its 26 Plant-hosted plants match PolyWorld to within 3e-10. For the previous sync, a sample of 8 imported presets (trees, shrubs, grasses and ferns) and 2 earlier ones matched PolyWorld to within 3e-14, including their painted textures. The expansion from 978 to 1,544 presets was checked against PolyWorld on 27 of the new presets at their default settings and 10 of those at stage 160. The largest relative difference was 8.83e-12.

```bash
POLYWORLD_ROOT=<checkout> LAMBDA_ROOT=../Lambda tests/parity.sh plant 12,1403
STAGE=160 POLYWORLD_ROOT=<checkout> LAMBDA_ROOT=../Lambda tests/parity.sh plant 380,402
```

### Known differences

- JavaScript's `Math.sin`, `Math.cos` and `Math.pow` can differ from the C library in the last bit, so a few leaves can sit at slightly different angles than in PolyWorld.
- `plant.generate()` returns the original full-detail specimen. The viewer derives L1 and L2 from its mesh grids in the worker and captures L3 on demand. Multi-angle impostor atlases, automatic distance switching, Plant's foliage mip chains, wind animation, shader graphs, forests and ground tiles are outside the specimen editor. The specimen viewer uses three.js standard materials with leaf transmission and a separate studio backdrop shader.

## Project structure

```
index.html            viewer page (importmap for three.js)
landscapes.html       interactive landscape demos
assets/scenes/        compressed scenes and shared Plant shaders
src/
  plant.js            recipe → specimen, and the preset catalogue
  plant/              Plant generator, one module per plant/*.ls
  botany/             shared organ, patch and brush geometry (botany/*.ls)
  flora/              Flora organs that Plant mounts (flora/*.ls)
  fit/                organ fitter (port of the native mesh_fit helper)
  lambda/             Lambda runtime helpers used by the ports
  landscape/          scene loading, lighting, materials and reflections
  viewer/             three.js scene, page logic and generator worker
data/                 catalogue and rule tables from PolyWorld
tests/                smoke test and PolyWorld parity harness
tools/                local server, sync, coverage and wiki tools
docs/wiki/            species wiki: generated pages, text/ sources and photos.json
docs/images/          gallery renders (tools/gallery.mjs)
```

## The PolyWorld family

| Project | Subjects | Models |
|---|---|---:|
| [PolyPlant](https://github.com/henry-luo/polyplant) | Trees, shrubs, grasses, ferns, crops, climbers, mosses and other plants | 1,549 |
| [PolyFlora](https://github.com/henry-luo/polyflora) | Flowers, succulents, cacti, orchids, wildflowers, mushrooms, cones and nuts | 1,206 |
| [PolyAqua](https://github.com/henry-luo/polyaqua) | Fish, corals, invertebrates, marine mammals, water plants and aquarium scenery | 626 |
| [PolyAnimal](https://github.com/henry-luo/polyanimal) | Insects, arachnids, molluscs, reptiles, amphibians, myriapods and crustaceans, with their life stages | 1,553 |
| [PolyInterior](https://github.com/henry-luo/polyinterior) | Furniture, lighting, kitchenware, tools, office and classroom equipment, musical instruments, clothing, and designs from many periods and cultures | 1,001 |
| **Total** | | **5,935** |

After counting shared models once, the five libraries cover **5,907 of the 8,548 entries** in [PolyWorld's shared catalogue](https://github.com/henry-luo/polyworld#one-catalog). The remaining 2,641 entries await standalone release.

Coming soon are **PolyGarden**, to design gardens and walk through them, and **PolyStudio**, an offline editor for every PolyWorld model, developed in Lambda Script. [Read more on PolyWorld](https://github.com/henry-luo/polyworld#coming-soon).

## Credits

Plant is a port of [TreeGen 2.15.0](https://github.com/SamG-Coder/ProcThreeTree/tree/591002a62b6807d3876162e8477370ed8c5f1d5d) (ProcThreeTree) by SamG-Coder and contributors, including its generation routes, its species catalogue and its rule tables. [NOTICE.md](NOTICE.md) has its MIT licence. The viewer uses [three.js](https://threejs.org).

## Licence

[MIT](LICENSE)
