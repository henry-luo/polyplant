// Port of the shared types in home_flora/tools/mesh_fit.cpp: Vec, Box,
// Frame and the numeric Input reader. The C++ helper is compiled with
// floating-point contraction off, so plain JavaScript arithmetic in the same
// order reproduces it (up to the platform's sin/cos/exp/pow).
export class Vec {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  add(b) { return new Vec(this.x + b.x, this.y + b.y, this.z + b.z); }
  sub(b) { return new Vec(this.x - b.x, this.y - b.y, this.z - b.z); }
  mul(f) { return new Vec(this.x * f, this.y * f, this.z * f); }
  dot(b) { return this.x * b.x + this.y * b.y + this.z * b.z; }
  cross(b) { return new Vec(this.y * b.z - this.z * b.y, this.z * b.x - this.x * b.z, this.x * b.y - this.y * b.x); }
  length() { return Math.sqrt(this.dot(this)); }
  at(k) { return k === 0 ? this.x : k === 1 ? this.y : this.z; }
}
export const absolute = (a) => new Vec(Math.abs(a.x), Math.abs(a.y), Math.abs(a.z));
// std::min(a, b) keeps a unless b < a; std::max(a, b) keeps a unless a < b.
const lesser = (a, b) => (b < a ? b : a);
const greater = (a, b) => (a < b ? b : a);
export class Box {
  constructor(lo = new Vec(1e20, 1e20, 1e20), hi = new Vec(-1e20, -1e20, -1e20)) { this.lo = lo; this.hi = hi; }
  size2() { const extent = this.hi.sub(this.lo); return extent.dot(extent); }
  add(a) {
    this.lo = new Vec(lesser(this.lo.x, a.x), lesser(this.lo.y, a.y), lesser(this.lo.z, a.z));
    this.hi = new Vec(greater(this.hi.x, a.x), greater(this.hi.y, a.y), greater(this.hi.z, a.z));
  }
  meets(b) {
    return this.lo.x <= b.hi.x && this.hi.x >= b.lo.x && this.lo.y <= b.hi.y && this.hi.y >= b.lo.y && this.lo.z <= b.hi.z && this.hi.z >= b.lo.z;
  }
}
const PAD = new Vec(0.0002, 0.0002, 0.0002);
export class Frame {
  constructor(x = new Vec(), y = new Vec(), z = new Vec(), o = new Vec()) { this.x = x; this.y = y; this.z = z; this.o = o; }
  apply(p) {
    const { x, y, z, o } = this;
    return new Vec(x.x * p.x + y.x * p.y + z.x * p.z + o.x, x.y * p.x + y.y * p.y + z.y * p.z + o.y, x.z * p.x + y.z * p.y + z.z * p.z + o.z);
  }
  bounds(b) {
    const w = b.hi.sub(b.lo).mul(0.5), c = this.apply(b.lo.add(b.hi).mul(0.5));
    const e = absolute(this.x).mul(w.x).add(absolute(this.y).mul(w.y)).add(absolute(this.z).mul(w.z)).add(PAD);
    return new Box(c.sub(e), c.add(e));
  }
  adjust(r) {
    const a = this.x.mul(1 / this.x.length()), b = this.y.mul(1 / this.y.length()), c = this.z.mul(1 / this.z.length());
    const turn = (p) => a.mul(p.x).add(b.mul(p.y)).add(c.mul(p.z));
    return new Frame(turn(r.x).mul(this.x.length()), turn(r.y).mul(this.y.length()), turn(r.z).mul(this.z.length()), this.o);
  }
}
// The C++ helper parses the JSON text that Lambda writes. Lambda prints
// the shortest round-trip form, so reading the same nested array number by
// number gives identical doubles; only -0 is printed as 0.
export class Input {
  constructor(args) {
    const flat = [];
    const walk = (v) => {
      if (Array.isArray(v) || ArrayBuffer.isView(v)) { for (const x of v) walk(x); return; }
      if (typeof v === 'boolean') { flat.push(v ? 1 : 0); return; }
      if (typeof v !== 'number') throw new Error('invalid number');
      flat.push(v === 0 ? 0 : v);
    };
    walk(args);
    this.data = flat;
    this.cur = 0;
  }
  // A query another Input already flattened (shared with fitter lanes).
  static from(data, cur = 0) {
    const input = Object.create(Input.prototype);
    input.data = data; input.cur = cur;
    return input;
  }
  number() {
    if (this.cur >= this.data.length) throw new Error('invalid number');
    const x = this.data[this.cur++];
    if (!Number.isFinite(x)) throw new Error('invalid number');
    return x;
  }
  count(limit = 10000000) {
    const v = this.number();
    if (v < 0 || v > limit || v !== Math.floor(v)) throw new Error('invalid count');
    return v;
  }
  point() { const x = this.number(), y = this.number(), z = this.number(); return new Vec(x, y, z); }
  frame() { const x = this.point(), y = this.point(), z = this.point(); return new Frame(x, y, z, new Vec()); }
  pose() {
    const x = this.point(); this.number();
    const y = this.point(); this.number();
    const z = this.point(); this.number();
    const o = this.point(); this.number();
    return new Frame(x, y, z, o);
  }
}
