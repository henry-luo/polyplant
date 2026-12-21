// Port of flora/flower_stalk.ls. Brush patches use the same cubic
// handles and curvature limit as Flora's instanced stalks. A single sweep
// carries the final free span into the head.
import * as b from '../botany/brush.js';
import * as m from '../botany/mesh.js';
import * as g from './geometry.js';
import { sub, min, or } from '../lambda/core.js';

export function terminal(p, path, stop, end, axis, width, r, c, opts) {
  const root = path(stop);
  const incoming = m.unit(sub(root, path(stop - 0.002)));
  const curve = g.terminal_curve(root, incoming, end, axis);
  const bend = (t) => g.cubic(root, curve.first, curve.last, end, t);
  const steps = or(opts.steps, 14);
  const samples = [];
  for (let i = 0; i <= steps; i++) samples.push(bend(i / steps));
  const limit = g.bend_radius(samples);
  const rows = opts.rows + steps;
  const split = opts.rows / rows;
  const center = (t) => (t < split ? path(stop * t / split) : bend((t - split) / (1 - split)));
  const start = min(limit, width(stop));
  const radius = (t) => {
    if (t < split) return width(stop * t / split);
    const u = (t - split) / (1 - split);
    return b.mix(start, min(r, limit), u * u * (3 - 2 * u));
  };
  const grid = b.sweep(p, center, radius, c, { cols: 6, ...opts, rows });
  return { ...grid, mount: 'terminal', axis, anchor: end, support: true };
}

export function lateral(p, root, end, axis, r, s, c, opts = {}) {
  const curve = g.branch_curve(root, end, axis, or(opts.lift, 0.0));
  // Sample the approach more closely for flowers that face back toward the shoot.
  const ease = or(opts.ease, 0.0);
  const path = (t) => g.cubic(root, curve.first, curve.last, end, t * (1 + ease * (1 - t)));
  const rows = or(opts.rows, 5);
  const samples = [];
  for (let i = 0; i <= rows; i++) samples.push(path(i / rows));
  const limit = g.bend_radius(samples);
  const grid = b.sweep(p, path, (t) => min(limit, b.mix(r, s, t)), c, { rows, cols: 6, minRows: 1, ...opts });
  return { ...grid, mount: 'lateral', axis, anchor: end, support: true };
}
