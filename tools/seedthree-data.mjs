// Inputs: exported Plant definitions and the PolyWorld checkout. Bake compact
// linear normal/ORM and sRGB cutout layers. Decode on first use only.
import { createRequire } from 'node:module';
import { deflateSync } from 'node:zlib';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const sharp = createRequire(import.meta.url)('sharp');
const [file, root] = process.argv.slice(2);
const read = f => JSON.parse(readFileSync(f));
const fruit = read(join(root, 'plant/data/fruits.json'));
const maps = {}, fruits = {}, species = read(file);
const size = 256;
for (const sp of species) {
  sp.height = sp.controls.find(c => c.key === 'height')?.value ?? 1.1;
  const layers = ['bark/' + sp.bark, 'leaves/' + sp.leaf];
  if (sp.fruit) {
    fruits[sp.fruit.mesh] = fruit[sp.fruit.mesh];
    layers.push('fruits/' + sp.fruit.mesh.replace('.glb', '_color.png'));
  }
  for (const f of layers) {
    const path = join(root, 'plant/assets', f);
    const stem = path.replace(/_(color|albedo)\.png$/, '');
    const load = path => sharp(path).resize(size, size).flip().ensureAlpha().raw().toBuffer();
    const a = await load(path), n = await load(stem + '_normal.png');
    const r = await sharp(stem + '_roughness.png').resize(size, size).flip().extractChannel(0).raw().toBuffer();
    maps[f.split('/')[1]] = deflateSync(Buffer.concat([a,n,r]),{ level:9 }).toString('base64');
  }
}
for (const [file, data] of Object.entries({species, fruits, textures:{size,maps}}))
  writeFileSync('data/seedthree/' + file + '.json', JSON.stringify(data) + '\n');
