import * as THREE from 'three';

/**
 * Shared reusable unit geometries for indoor living rooms.
 * Kept as module-level singletons so switching houses never reallocates GPU buffers.
 */
export interface RoomSharedGeometries {
  unitBox: THREE.BoxGeometry;
  unitCylinder: THREE.CylinderGeometry;
  unitSphere: THREE.SphereGeometry;
  unitCone: THREE.ConeGeometry;
  unitOctahedron: THREE.OctahedronGeometry;
  wreathTorus: THREE.TorusGeometry;
  giftBowTorus: THREE.TorusGeometry;
  treeSkirtCircle: THREE.CircleGeometry;
  unitPlane: THREE.PlaneGeometry;
}

let cachedRoomGeoms: RoomSharedGeometries | null = null;

export function getRoomSharedGeometries(): RoomSharedGeometries {
  if (cachedRoomGeoms) return cachedRoomGeoms;

  cachedRoomGeoms = {
    unitBox: new THREE.BoxGeometry(1, 1, 1),
    unitCylinder: new THREE.CylinderGeometry(1, 1, 1, 10),
    unitSphere: new THREE.SphereGeometry(1, 8, 8),
    unitCone: new THREE.ConeGeometry(1, 1, 10),
    unitOctahedron: new THREE.OctahedronGeometry(1, 0),
    wreathTorus: new THREE.TorusGeometry(0.55, 0.14, 8, 18),
    giftBowTorus: new THREE.TorusGeometry(0.075, 0.022, 6, 10),
    treeSkirtCircle: new THREE.CircleGeometry(1.35, 24),
    unitPlane: new THREE.PlaneGeometry(1, 1),
  };

  return cachedRoomGeoms;
}
