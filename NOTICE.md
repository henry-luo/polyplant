# Third-party notices

## ProcThreeTree (TreeGen Studio)

PolyPlant's Plant generator is a JavaScript port of PolyWorld's Lambda
Script port of [TreeGen 2.15.0](https://github.com/SamG-Coder/ProcThreeTree/tree/591002a62b6807d3876162e8477370ed8c5f1d5d).
This covers its generation routes, bark and leaf painters, seeded random
generator and the brushes, patches, strokes and crowns in `src/botany/`. The
species catalogue and rule tables in `data/plant/` are extracted from
TreeGen's catalogue and rules. The header comment of each module names the
source it follows.

```
MIT License

Copyright (c) 2026 SamG-Coder and contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## three.js

The viewer loads [three.js](https://threejs.org) 0.187.0 and its addons from
the jsDelivr CDN at run time. three.js is © 2010–2026 three.js authors and is
distributed under the MIT License. The SeedThree worker includes a subset of
three.js math and geometry classes and the fflate decoder in
`src/seedthree/vendor.js`. See [three.js](THREE-LICENSE.txt) and
[fflate](FFLATE-LICENSE.txt) for the bundled licenses.

## SeedThree

The five presets in `data/seedthree/` follow PolyWorld's Plant recipes. Their CPU
branch, spray, leaf, fruit and random-number routines in `src/seedthree/`
adapt [SeedThree](https://github.com/SkyeShark/SeedThree/tree/27638ed0e13d2f72ce2e4e807db2710020ae2c14)
by SkyeShark under the [MIT license](SEEDTHREE-LICENSE.txt).
The same source supplies the fruit geometry and generated surface maps.
The [source recipes](data/seedthree/recipes/) identify CC0 photographs
used for the lime, plane and walnut maps. The worker uses 256 × 256 layers
for color, normals and roughness.

`tools/build-seedthree.mjs` reads a checkout of that revision and bundles
the worker dependencies with esbuild. `tools/seedthree-data.mjs` reads
PolyWorld's Plant definitions and source assets and resamples the maps with sharp.

## Landscapes

The landscape packages use Plant and Flora vegetation, Flora flower
projections, and Rock meshes and textures generated in PolyWorld. Plant and
Rock use the ProcThreeTree recipes credited above.
