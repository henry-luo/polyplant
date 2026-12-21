// Retain one buffer per detail level. The first shadow pass needs all
// casters, including plants behind the eye. Compact subsequent colour draws
// only when the camera changes, leaving the shadow texture intact.
import * as THREE from 'three';

function batch(scene, geometry, material, capacity) {
  const mesh = new THREE.InstancedMesh(geometry, material, capacity);
  mesh.name = material.name;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(mesh);
  return mesh;
}
function upload(mesh) {
  mesh.visible = mesh.count > 0;
  if (!mesh.visible) return;
  mesh.instanceMatrix.clearUpdateRanges();
  mesh.instanceMatrix.addUpdateRange(0, 16 * mesh.count);
  mesh.instanceMatrix.needsUpdate = true;
}

export function planting(scene, group, geometry, material, array, id) {
  const poses = array(group.instances), count = poses.length / 16;
  const near = batch(scene, geometry, material, count);
  near.instanceMatrix.array.set(poses);
  near.castShadow = group.kind !== 'grass';
  let far;
  if (group.mesh?.far) {
    const reduced = new THREE.BufferGeometry();
    for (const [k, attr] of Object.entries(geometry.attributes)) reduced.setAttribute(k, attr);
    const index = array(group.mesh.far, geometry.index.array.constructor);
    reduced.setIndex(new THREE.BufferAttribute(index, 1));
    far = batch(scene, reduced, material, count);
    far.count = 0;
  }
  // Match Plant2's reflection pass. Only shoreline plants contribute.
  if (group.mirror) {
    const shore = batch(scene, geometry, material, count);
    shore.layers.set(1);
    shore.count = 0;
    for (let k = 0; k < poses.length; k += 16) {
      const x = Math.abs(poses[k + 12]), z = poses[k + 14];
      const include = id === 'lakeside' ? x < 23 && z > -9 :
        group.kind === 'flower' ? x < 4.1 && z < 4.2 :
        group.kind === 'fruit' || (x < 10.5 && z > -18 && z < 7);
      if (include) shore.instanceMatrix.array.set(poses.subarray(k, k + 16), shore.count++ * 16);
    }
  }

  geometry.computeBoundingSphere();
  const pose = new THREE.Matrix4(), sphere = new THREE.Sphere();
  const bounds = new Float32Array(count * 5);
  for (let i = 0; i < count; i++) {
    pose.fromArray(poses, i * 16);
    sphere.copy(geometry.boundingSphere).applyMatrix4(pose);
    sphere.center.toArray(bounds, i * 5);
    bounds[i * 5 + 3] = sphere.radius * 1.05 + .06; // wind
    bounds[i * 5 + 4] = (group.mesh?.error ?? 0) * pose.getMaxScaleOnAxis();
  }
  return (frustum, pixels) => {
    near.count = 0;
    if (far) far.count = 0;
    for (let i = 0; i < count; i++) {
      const k = i * 5;
      sphere.center.fromArray(bounds, k);
      sphere.radius = bounds[k + 3];
      if (!frustum.intersectsSphere(sphere)) continue;
      const depth = frustum.planes[5].distanceToPoint(sphere.center) - sphere.radius;
      const mesh = far && bounds[k + 4] * pixels < depth ? far : near;
      const offset = 16 * mesh.count++;
      for (let j = 0; j < 16; j++) mesh.instanceMatrix.array[offset + j] = poses[16 * i + j];
    }
    upload(near);
    if (far) upload(far);
  };
}
