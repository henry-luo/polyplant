// Lambda Script semantics used by the ported PolyWorld modules.
//
// Keep these helpers small and exact. Ported code calls them wherever the
// Lambda source relied on a rule that plain JavaScript does not share:
//   - Only null, false and "" are falsy. 0 and NaN are truthy.
//   - Arithmetic broadcasts over arrays, element by element.
//   - `div` truncates toward zero. `round` rounds half away from zero.
//   - `a to b` is inclusive and empty when b < a.
//   - `==` is deep structural equality.

export const PI = Math.PI;

export const truthy = (x) => !(x == null || x === false || x === '');
export const not = (x) => !truthy(x);
// `a or b`: Lambda keeps 0 and NaN, unlike JavaScript ||.
export const or = (a, b) => (truthy(a) ? a : b);

// `a to b`, inclusive.
export function range(a, b) {
  const out = [];
  for (let i = a; i <= b; i++) out.push(i);
  return out;
}

export const idiv = (a, b) => Math.trunc(a / b);

function lift2(op) {
  const f = (a, b) => {
    const A = Array.isArray(a);
    const B = Array.isArray(b);
    if (!A && !B) return op(a, b);
    if (A && B) {
      const n = Math.min(a.length, b.length);
      const out = new Array(n);
      for (let i = 0; i < n; i++) out[i] = f(a[i], b[i]);
      return out;
    }
    if (A) {
      const out = new Array(a.length);
      for (let i = 0; i < a.length; i++) out[i] = f(a[i], b);
      return out;
    }
    const out = new Array(b.length);
    for (let i = 0; i < b.length; i++) out[i] = f(a, b[i]);
    return out;
  };
  return f;
}
function lift1(op) {
  const f = (a) => {
    if (!Array.isArray(a)) return op(a);
    const out = new Array(a.length);
    for (let i = 0; i < a.length; i++) out[i] = f(a[i]);
    return out;
  };
  return f;
}

// Broadcasting arithmetic: scalar∘scalar, array∘scalar, array∘array.
export const add = lift2((x, y) => x + y);
export const sub = lift2((x, y) => x - y);
export const mul = lift2((x, y) => x * y);
export const div = lift2((x, y) => x / y);
export const pow = lift2((x, y) => x ** y);
export const neg = lift1((x) => -x);
export const abs = lift1(Math.abs);
export const sqrt = lift1(Math.sqrt);
export const sin = lift1(Math.sin);
export const cos = lift1(Math.cos);
export const floor = lift1(Math.floor);
export const ceil = lift1(Math.ceil);
export const exp = lift1(Math.exp);
const roundScalar = (x) => (x < 0 ? -Math.round(-x) : Math.round(x));
export const round = lift1(roundScalar);
export const sign = lift1((x) => (x > 0 ? 1 : x < 0 ? -1 : 0));
export const int = (x) => Math.trunc(x);
export const float = (x) => x;
export const string = (x) => String(x);

// max(array) or max(a, b). An empty array gives null.
export function max(a, b) {
  if (b === undefined) {
    if (!Array.isArray(a)) return a;
    if (a.length === 0) return null;
    let m = a[0];
    for (let i = 1; i < a.length; i++) if (a[i] > m) m = a[i];
    return m;
  }
  return a > b ? a : b;
}
export function min(a, b) {
  if (b === undefined) {
    if (!Array.isArray(a)) return a;
    if (a.length === 0) return null;
    let m = a[0];
    for (let i = 1; i < a.length; i++) if (a[i] < m) m = a[i];
    return m;
  }
  return a < b ? a : b;
}
export function sum(a) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i];
  return s;
}
export const avg = (a) => (a.length ? sum(a) / a.length : null);
export function cumsum(a) {
  const out = new Array(a.length);
  let s = 0;
  for (let i = 0; i < a.length; i++) out[i] = s += a[i];
  return out;
}
export const len = (x) =>
  x == null ? 0 : Array.isArray(x) || typeof x === 'string' ? x.length : Object.keys(x).length;
export const slice = (v, i, j) => v.slice(i, j);
export const reverse = (v) => v.slice().reverse();
export const take = (v, n) => v.slice(0, n);
export const drop = (v, n) => v.slice(n);
export const fill = (n, x) => new Array(Math.max(0, n)).fill(x);
export const any = (v) => v.some(truthy);
export const all = (v) => v.every(truthy);
export const zip = (a, b) => a.slice(0, Math.min(a.length, b.length)).map((x, i) => [x, b[i]]);
export function argmin(v) {
  let k = 0;
  for (let i = 1; i < v.length; i++) if (v[i] < v[k]) k = i;
  return v.length ? k : null;
}
export function argmax(v) {
  let k = 0;
  for (let i = 1; i < v.length; i++) if (v[i] > v[k]) k = i;
  return v.length ? k : null;
}
export const clip = (x, lo, hi) => (Array.isArray(x) ? x.map((y) => clip(y, lo, hi)) : x < lo ? lo : x > hi ? hi : x);
export function sort(v) {
  return v.slice().sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}
export function unique(v) {
  const out = [];
  for (const x of v) if (!out.some((y) => eq(x, y))) out.push(x);
  return out;
}
export const startsWith = (s, p) => typeof s === 'string' && s.startsWith(p);
export const endsWith = (s, p) => typeof s === 'string' && s.endsWith(p);
// contains(string, part) or contains(array, item).
export const contains = (s, x) =>
  s == null ? false : typeof s === 'string' ? s.includes(x) : s.some((y) => eq(y, x));
export const indexOf = (v, x) => v.findIndex((y) => eq(y, x));

// Deep structural equality with numeric promotion. null == undefined.
export function eq(a, b) {
  if (a == null || b == null) return a == null && b == null;
  if (a === b) return true;
  const A = Array.isArray(a);
  if (A !== Array.isArray(b)) return false;
  if (A) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (!eq(a[i], b[i])) return false;
    return true;
  }
  if (typeof a === 'object' && typeof b === 'object') {
    const ka = Object.keys(a).filter((k) => a[k] != null);
    const kb = Object.keys(b).filter((k) => b[k] != null);
    if (ka.length !== kb.length) return false;
    for (const k of ka) if (!eq(a[k], b[k])) return false;
    return true;
  }
  return false;
}
// `x in collection`: array membership, substring, or map value.
export function inn(x, c) {
  if (c == null) return false;
  if (Array.isArray(c)) {
    if (x == null || typeof x !== 'object') return c.includes(x) || (x == null && c.some((y) => y == null));
    return c.some((y) => eq(x, y));
  }
  if (typeof c === 'string') return typeof x === 'string' && c.includes(x);
  return Object.values(c).some((y) => eq(x, y));
}

// map([(key, value), ...]) builds a map from pairs.
export const map = (pairs) => Object.fromEntries(pairs);

// Bitwise helpers for values in [0, 2^32).
export const bxor = (a, b) => (a ^ b) >>> 0;
export const bor = (a, b) => (a | b) >>> 0;
export const band = (a, b) => (a & b) >>> 0;

export function error(message) {
  return new Error(message);
}
export function raise(message) {
  throw new Error(message);
}

// `[for (...) *xs]` spreads: concatenate an array of arrays.
export function flat(rows) {
  let n = 0;
  for (const r of rows) n += r.length;
  const out = new Array(n);
  let k = 0;
  for (const r of rows) for (let i = 0; i < r.length; i++) out[k++] = r[i];
  return out;
}
// Concatenate number arrays into one flat array (positions, colors...).
export function flatMap(v, f) {
  const out = [];
  for (let i = 0; i < v.length; i++) {
    const r = f(v[i], i);
    for (let j = 0; j < r.length; j++) out.push(r[j]);
  }
  return out;
}

export const math = {
  pi: Math.PI,
  e: Math.E,
  sqrt: Math.sqrt,
  cbrt: Math.cbrt,
  hypot: Math.hypot,
  pow: Math.pow,
  log: Math.log,
  log2: Math.log2,
  log10: Math.log10,
  exp: Math.exp,
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  asin: Math.asin,
  acos: Math.acos,
  atan: Math.atan,
  atan2: Math.atan2,
  sinh: Math.sinh,
  cosh: Math.cosh,
  tanh: Math.tanh,
  trunc: Math.trunc,
  cumsum,
  dot: (a, b) => {
    let s = 0;
    for (let i = 0; i < a.length; i++) s += a[i] * b[i];
    return s;
  },
  norm: (a) => Math.sqrt(a.reduce((s, x) => s + x * x, 0)),
  mean: avg,
  prod: (a) => a.reduce((s, x) => s * x, 1),
};
