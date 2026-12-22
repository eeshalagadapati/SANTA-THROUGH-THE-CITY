import * as THREE from 'three';

/**
 * Shared reusable materials for Santa, the sleigh, and the reindeer.
 * Keeping these as module-level singletons avoids allocating duplicate GPU
 * materials across repeated meshes and stays safe under React StrictMode.
 */
export interface SleighPalette {
  velvetRed: THREE.MeshStandardMaterial;
  sleighDeepRed: THREE.MeshStandardMaterial;
  sleighInnerRed: THREE.MeshStandardMaterial;
  cushionRed: THREE.MeshStandardMaterial;
  goldTrim: THREE.MeshStandardMaterial;
  antiqueBrass: THREE.MeshStandardMaterial;
  furWhite: THREE.MeshStandardMaterial;
  beardWhite: THREE.MeshStandardMaterial;
  santaSkin: THREE.MeshStandardMaterial;
  cheekRose: THREE.MeshStandardMaterial;
  noseRose: THREE.MeshStandardMaterial;
  leatherBlack: THREE.MeshStandardMaterial;
  eyeDark: THREE.MeshStandardMaterial;
  eyeWhite: THREE.MeshStandardMaterial;
  smileWarm: THREE.MeshStandardMaterial;
  lanternGlass: THREE.MeshStandardMaterial;
  sackBurlap: THREE.MeshStandardMaterial;
  sackCord: THREE.MeshStandardMaterial;
  reindeerCoat: THREE.MeshStandardMaterial;
  leadCoat: THREE.MeshStandardMaterial;
  reindeerCream: THREE.MeshStandardMaterial;
  antlerBrown: THREE.MeshStandardMaterial;
  hoofDark: THREE.MeshStandardMaterial;
  harnessRed: THREE.MeshStandardMaterial;
  rudolphNose: THREE.MeshStandardMaterial;
  darkNose: THREE.MeshStandardMaterial;
  reinGold: THREE.MeshStandardMaterial;
}

let cachedPalette: SleighPalette | null = null;

export function getSleighPalette(): SleighPalette {
  if (cachedPalette) return cachedPalette;

  cachedPalette = {
    velvetRed: new THREE.MeshStandardMaterial({
      color: '#a8141c',
      roughness: 0.72,
      metalness: 0.08,
    }),
    sleighDeepRed: new THREE.MeshStandardMaterial({
      color: '#7f0e16',
      roughness: 0.3,
      metalness: 0.24,
    }),
    sleighInnerRed: new THREE.MeshStandardMaterial({
      color: '#5a0c12',
      roughness: 0.58,
      metalness: 0.1,
    }),
    cushionRed: new THREE.MeshStandardMaterial({
      color: '#6d121a',
      roughness: 0.85,
      metalness: 0.04,
    }),
    goldTrim: new THREE.MeshStandardMaterial({
      color: '#e8b94e',
      roughness: 0.22,
      metalness: 0.82,
    }),
    antiqueBrass: new THREE.MeshStandardMaterial({
      color: '#b8862e',
      roughness: 0.36,
      metalness: 0.72,
    }),
    furWhite: new THREE.MeshStandardMaterial({
      color: '#f4f2ee',
      roughness: 0.96,
      metalness: 0.0,
    }),
    beardWhite: new THREE.MeshStandardMaterial({
      color: '#f8f6f2',
      roughness: 0.94,
      metalness: 0.0,
    }),
    santaSkin: new THREE.MeshStandardMaterial({
      color: '#f0b892',
      roughness: 0.66,
      metalness: 0.0,
    }),
    cheekRose: new THREE.MeshStandardMaterial({
      color: '#df7d78',
      roughness: 0.78,
      metalness: 0.0,
    }),
    noseRose: new THREE.MeshStandardMaterial({
      color: '#df8c74',
      roughness: 0.62,
      metalness: 0.0,
    }),
    leatherBlack: new THREE.MeshStandardMaterial({
      color: '#1e1e23',
      roughness: 0.42,
      metalness: 0.16,
    }),
    eyeDark: new THREE.MeshStandardMaterial({
      color: '#1b1411',
      roughness: 0.15,
      metalness: 0.06,
    }),
    eyeWhite: new THREE.MeshStandardMaterial({
      color: '#fcfdff',
      roughness: 0.25,
      metalness: 0.0,
    }),
    smileWarm: new THREE.MeshStandardMaterial({
      color: '#a3463f',
      roughness: 0.58,
      metalness: 0.0,
    }),
    lanternGlass: new THREE.MeshStandardMaterial({
      color: '#fff1b5',
      emissive: '#ffbc47',
      emissiveIntensity: 2.1,
      roughness: 0.18,
      toneMapped: false,
    }),
    sackBurlap: new THREE.MeshStandardMaterial({
      color: '#9c7548',
      roughness: 0.94,
      metalness: 0.0,
    }),
    sackCord: new THREE.MeshStandardMaterial({
      color: '#e0b043',
      roughness: 0.42,
      metalness: 0.5,
    }),
    reindeerCoat: new THREE.MeshStandardMaterial({
      color: '#8c5630',
      roughness: 0.84,
      metalness: 0.0,
    }),
    leadCoat: new THREE.MeshStandardMaterial({
      color: '#734423',
      roughness: 0.82,
      metalness: 0.02,
    }),
    reindeerCream: new THREE.MeshStandardMaterial({
      color: '#dcc5a6',
      roughness: 0.9,
      metalness: 0.0,
    }),
    antlerBrown: new THREE.MeshStandardMaterial({
      color: '#4e311d',
      roughness: 0.88,
      metalness: 0.0,
    }),
    hoofDark: new THREE.MeshStandardMaterial({
      color: '#221812',
      roughness: 0.58,
      metalness: 0.08,
    }),
    harnessRed: new THREE.MeshStandardMaterial({
      color: '#b81f24',
      roughness: 0.45,
      metalness: 0.12,
    }),
    rudolphNose: new THREE.MeshStandardMaterial({
      color: '#ff3434',
      emissive: '#ff1f1f',
      emissiveIntensity: 2.35,
      roughness: 0.25,
      toneMapped: false,
    }),
    darkNose: new THREE.MeshStandardMaterial({
      color: '#201815',
      roughness: 0.35,
      metalness: 0.08,
    }),
    reinGold: new THREE.MeshStandardMaterial({
      color: '#d4a644',
      roughness: 0.36,
      metalness: 0.62,
    }),
  };

  return cachedPalette;
}

/**
 * Helper to create a smooth tapered tube along a 3D curve (used for Santa's
 * draping hat tail, curled moustache, antlers, etc.).
 */
export function createTaperedCurveGeometry(
  curve: THREE.CatmullRomCurve3,
  radiusStart: number,
  radiusEnd: number,
  tubularSegments = 16,
  radialSegments = 10
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const p = new THREE.Vector3();
  const vertex = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, p);
    const radius = THREE.MathUtils.lerp(radiusStart, radiusEnd, t);
    const N = frames.normals[i];
    const B = frames.binormals[i];

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);

      vertex.x = p.x + radius * (cos * N.x + sin * B.x);
      vertex.y = p.y + radius * (cos * N.y + sin * B.y);
      vertex.z = p.z + radius * (cos * N.z + sin * B.z);
      positions.push(vertex.x, vertex.y, vertex.z);
      uvs.push(t, j / radialSegments);
    }
  }

  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = (radialSegments + 1) * i + j;
      const b = (radialSegments + 1) * (i + 1) + j;
      const c = (radialSegments + 1) * (i + 1) + (j + 1);
      const d = (radialSegments + 1) * i + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Shared low-poly sphere/cylinder primitives reused across repeated details
 * (bells, eyes, highlights, buttons).
 */
export interface SharedGeometries {
  unitSphereLow: THREE.SphereGeometry;
  bellSphere: THREE.SphereGeometry;
  eyeSphere: THREE.SphereGeometry;
  catchLight: THREE.SphereGeometry;
  studSphere: THREE.SphereGeometry;
  smallCylinder: THREE.CylinderGeometry;
}

let cachedGeoms: SharedGeometries | null = null;

export function getSharedGeometries(): SharedGeometries {
  if (cachedGeoms) return cachedGeoms;

  cachedGeoms = {
    unitSphereLow: new THREE.SphereGeometry(1, 10, 8),
    bellSphere: new THREE.SphereGeometry(0.055, 8, 8),
    eyeSphere: new THREE.SphereGeometry(0.036, 8, 8),
    catchLight: new THREE.SphereGeometry(0.012, 6, 6),
    studSphere: new THREE.SphereGeometry(0.028, 6, 6),
    smallCylinder: new THREE.CylinderGeometry(1, 1, 1, 8),
  };

  return cachedGeoms;
}
