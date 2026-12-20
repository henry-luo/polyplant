// Compare two JSON documents numerically. Usage:
//   node tests/compare.mjs expected.json actual.json [tolerance]
// Reports the first structural mismatches and the largest numeric error,
// and one line per specimen when both documents are lists of {id, ...}.
import { readFileSync } from 'node:fs';
import { expand } from './png.mjs';

// PolyWorld names the Flora and Plant owners, and the Plant catalogue key,
// with its own prefixes and version numbers; the ports use the plain names
// ("flora", "plant").
const tag = (x) => (typeof x === 'string' ? x.replace(/^(?:[a-z]+_)?(flora|plant)\d*$/, '$1') : x);
const keyed = (o) => new Map(Object.entries(o).map(([k, v]) => [k.replace(/^plant\d+$/, 'plant'), v]));

export function compare(a, b, tol = 1e-6) {
  const issues = [];
  let worst = 0, where = '';
  let count = 0;
  const walk = (x, y, path) => {
    if (issues.length > 20) return;
    if (typeof x === 'number' && typeof y === 'number') {
      count++;
      const e = Math.abs(x - y) / Math.max(1, Math.abs(x));
      if (e > worst) { worst = e; where = path; }
      if (!(e <= tol)) issues.push(`${path}: ${x} != ${y}`);
      return;
    }
    if (x == null || y == null) {
      if ((x == null) !== (y == null)) issues.push(`${path}: ${JSON.stringify(x)?.slice(0, 80)} != ${JSON.stringify(y)?.slice(0, 80)}`);
      return;
    }
    if (Array.isArray(x) || Array.isArray(y)) {
      if (!Array.isArray(x) || !Array.isArray(y)) return issues.push(`${path}: array vs ${typeof y}`);
      if (x.length !== y.length) issues.push(`${path}: length ${x.length} != ${y.length}`);
      for (let i = 0; i < Math.min(x.length, y.length); i++) walk(x[i], y[i], `${path}[${i}]`);
      return;
    }
    if (typeof x === 'object') {
      if (typeof y !== 'object') return issues.push(`${path}: object vs ${typeof y}`);
      const kx = keyed(x), ky = keyed(y);
      for (const k of new Set([...kx.keys(), ...ky.keys()])) walk(kx.get(k), ky.get(k), `${path}.${k}`);
      return;
    }
    if (tag(x) !== tag(y)) issues.push(`${path}: ${JSON.stringify(x)} != ${JSON.stringify(y)}`);
  };
  walk(a, b, '$');
  return { issues, worst, where, count };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [, , fa, fb, t] = process.argv;
  const r = compare(expand(JSON.parse(readFileSync(fa, 'utf8'))), expand(JSON.parse(readFileSync(fb, 'utf8'))), t ? Number(t) : 1e-6);
  const ea = expand(JSON.parse(readFileSync(fa, 'utf8'))), eb = expand(JSON.parse(readFileSync(fb, 'utf8')));
  if (Array.isArray(ea) && Array.isArray(eb) && ea.length > 1 && ea.every((x) => x?.id != null))
    ea.forEach((x, i) => {
      const q = compare(x, eb[i], t ? Number(t) : 1e-6);
      console.log(`  ${x.id}: numbers ${q.count}, worst ${q.worst.toExponential(2)}${q.issues.length ? `, ${q.issues.length} issues` : ''}`);
    });
  console.log(`numbers ${r.count}, worst relative error ${r.worst.toExponential(2)} at ${r.where}`);
  for (const i of r.issues.slice(0, 20)) console.log('  ' + i);
  process.exit(r.issues.length ? 1 : 0);
}
