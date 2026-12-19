// Port of botany/organs.ls. Organ meshes stay in their own local frame.
// Only the poses are expanded. Both Flora and Plant2 use column-major
// matrices and a local +Y growth axis.
import * as tr from '../lambda/scene/transform.js';

// Only fruit known to develop from a flower goes to Flora. Plant2 owns
// storage roots and all other fruit, including records with no origin.
export const owner = (site) =>
  ['flower', 'cone'].includes(site.role) || (site.role === 'fruit' && site.origin === 'flower')
    ? 'homer_flora'
    : ['storage_root', 'fruit'].includes(site.role)
      ? 'homer_plant2'
      : null;

export const group = (kind, mesh, matrices) => ({ kind, mesh, matrices });

// Keep sites in the outer loop. Each site's organs occupy a contiguous run
// in every group, in the same order as the original template.
export const place = (groups, poses) =>
  groups.map((part) => ({ ...part, matrices: poses.flatMap((pose) => part.matrices.map((local) => tr.multiply(pose, local))) }));
