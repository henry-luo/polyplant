// Port of botany/random.ls: TreeGen rules.js random(seed).
// A stream cursor counts 32-bit Mulberry draws. Addressing by index keeps
// the wood and leaf streams independent.
import { bxor, bor } from '../lambda/core.js';

export function mul(a, b) {
  const x = a % 65536, y = b % 65536;
  return (x * y + ((x * Math.trunc(b / 65536) + y * Math.trunc(a / 65536)) % 65536) * 65536) % 4294967296;
}
export function draw(seed, i) {
  // The full 100k forest advances beyond four million draws. Split the
  // product before it exceeds the exact double range.
  const step = i < 4000000 ? 1831565813 * (i + 1) : mul(1831565813, (i + 1) % 4294967296);
  const x = (seed + step) % 4294967296;
  const y = mul(bxor(x, Math.trunc(x / 32768)), bor(x, 1));
  const z = bxor(y, (y + mul(bxor(y, Math.trunc(y / 128)), bor(y, 61))) % 4294967296);
  return bxor(z, Math.trunc(z / 16384)) / 4294967296.0;
}
export const signed = (seed, i) => 2.0 * draw(seed, i) - 1.0;
