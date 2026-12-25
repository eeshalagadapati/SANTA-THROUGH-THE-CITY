import * as THREE from 'three';

/**
 * Shared reusable geometries & procedural canvas texture generators for indoor
 * living rooms. Keeps geometry buffers cached as singletons so switching houses
 * never reallocates GPU memory.
 */
export interface RoomSharedGeometries {
  unitBox: THREE.BoxGeometry;
  bevelBox: THREE.ExtrudeGeometry;
  unitCylinder: THREE.CylinderGeometry;
  unitCapsule: THREE.CapsuleGeometry;
  unitSphere: THREE.SphereGeometry;
  unitCone: THREE.ConeGeometry;
  unitOctahedron: THREE.OctahedronGeometry;
  wreathTorus: THREE.TorusGeometry;
  giftBowTorus: THREE.TorusGeometry;
  garlandTorus: THREE.TorusGeometry;
  treeSkirtCircle: THREE.CircleGeometry;
  unitPlane: THREE.PlaneGeometry;
}

let cachedRoomGeoms: RoomSharedGeometries | null = null;

function createUnitBevelBox(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  const h = 0.43;
  s.moveTo(-h, -h);
  s.lineTo(h, -h);
  s.lineTo(h, h);
  s.lineTo(-h, h);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.86,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.07,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.43);
  geo.computeVertexNormals();
  return geo;
}

export function getRoomSharedGeometries(): RoomSharedGeometries {
  if (cachedRoomGeoms) return cachedRoomGeoms;

  cachedRoomGeoms = {
    unitBox: new THREE.BoxGeometry(1, 1, 1),
    bevelBox: createUnitBevelBox(),
    unitCylinder: new THREE.CylinderGeometry(1, 1, 1, 12),
    unitCapsule: new THREE.CapsuleGeometry(0.5, 0.5, 6, 12),
    unitSphere: new THREE.SphereGeometry(1, 10, 8),
    unitCone: new THREE.ConeGeometry(1, 1, 12),
    unitOctahedron: new THREE.OctahedronGeometry(1, 0),
    wreathTorus: new THREE.TorusGeometry(0.55, 0.14, 8, 18),
    giftBowTorus: new THREE.TorusGeometry(0.075, 0.022, 6, 10),
    garlandTorus: new THREE.TorusGeometry(1, 0.045, 8, 28),
    treeSkirtCircle: new THREE.CircleGeometry(1.35, 28),
    unitPlane: new THREE.PlaneGeometry(1, 1),
  };

  return cachedRoomGeoms;
}

/**
 * Procedural wooden plank floor texture (zero external assets).
 */
export function createWoodPlankTexture(baseHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const base = new THREE.Color(baseHex);
    const rows = 8;
    const rowH = canvas.height / rows;
    ctx.fillStyle = `#${base.getHexString()}`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      const tone = r % 3 === 0 ? 0.05 : r % 3 === 1 ? -0.04 : 0.01;
      const plankCol = base.clone().offsetHSL(0, 0, tone);
      ctx.fillStyle = `#${plankCol.getHexString()}`;
      ctx.fillRect(0, y + 2, canvas.width, rowH - 3);

      // Soft wood grain streaks
      ctx.strokeStyle = 'rgba(40, 22, 10, 0.09)';
      ctx.lineWidth = 2;
      for (let g = 0; g < 3; g++) {
        const gy = y + 12 + g * 18;
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(canvas.width, gy + (g % 2 === 0 ? 3 : -3));
        ctx.stroke();
      }

      // Plank seams (horizontal + staggered vertical joints)
      ctx.fillStyle = 'rgba(30, 18, 10, 0.28)';
      ctx.fillRect(0, y, canvas.width, 2);
      const jointX = ((r * 173 + 90) % canvas.width);
      ctx.fillRect(jointX, y, 2, rowH);
      const jointX2 = ((jointX + 256) % canvas.width);
      ctx.fillRect(jointX2, y, 2, rowH);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1.5);
  return tex;
}

/**
 * Subtle vertical-striped wallpaper texture (refined & uncluttered).
 */
export function createWallpaperTexture(baseHex: string, stripeTint = 0.045): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const base = new THREE.Color(baseHex);
    const stripe = base.clone().offsetHSL(0, 0, -stripeTint);
    ctx.fillStyle = `#${base.getHexString()}`;
    ctx.fillRect(0, 0, 256, 256);

    ctx.fillStyle = `#${stripe.getHexString()}`;
    const stripeW = 16;
    for (let x = 0; x < 256; x += stripeW * 2) {
      ctx.fillRect(x, 0, stripeW, 256);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

/**
 * Clean brick/stone chimney breast texture with soft mortar lines.
 */
export function createBrickTexture(baseHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const base = new THREE.Color(baseHex);
    const mortar = base.clone().offsetHSL(0, -0.15, 0.22);
    ctx.fillStyle = `#${mortar.getHexString()}`;
    ctx.fillRect(0, 0, 256, 256);

    const rows = 8;
    const cols = 4;
    const bh = 256 / rows;
    const bw = 256 / cols;

    for (let r = 0; r < rows; r++) {
      const offset = r % 2 === 0 ? 0 : bw * 0.5;
      for (let c = -1; c <= cols; c++) {
        const tone = ((r * 7 + c * 13) % 5 - 2) * 0.025;
        const col = base.clone().offsetHSL(0, 0, tone);
        ctx.fillStyle = `#${col.getHexString()}`;
        ctx.fillRect(c * bw + offset + 2, r * bh + 2, bw - 4, bh - 4);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.2, 2.0);
  return tex;
}

/**
 * Woven festive rug texture with neat border stripes.
 */
export function createRugTexture(outerHex: string, innerHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = outerHex;
    ctx.fillRect(0, 0, 256, 192);

    ctx.fillStyle = '#e8e0cf';
    ctx.fillRect(14, 14, 228, 164);

    ctx.fillStyle = innerHex;
    ctx.fillRect(22, 22, 212, 148);

    ctx.strokeStyle = 'rgba(232, 224, 207, 0.35)';
    ctx.lineWidth = 4;
    ctx.strokeRect(36, 36, 184, 120);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Snowy night scene visible through framed indoor windows (matches outdoor palette).
 */
export function createNightWindowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#2a284c');
    grad.addColorStop(0.65, '#4b456d');
    grad.addColorStop(1, '#796785');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // Soft cream moon
    ctx.fillStyle = '#fcf3cd';
    ctx.beginPath();
    ctx.arc(190, 62, 20, 0, Math.PI * 2);
    ctx.fill();

    // Gentle snow hills silhouette
    ctx.fillStyle = '#b5c8e8';
    ctx.beginPath();
    ctx.moveTo(0, 205);
    ctx.quadraticCurveTo(75, 175, 145, 200);
    ctx.quadraticCurveTo(210, 180, 256, 202);
    ctx.lineTo(256, 256);
    ctx.lineTo(0, 256);
    ctx.closePath();
    ctx.fill();

    // Tiny falling snow specks & stars
    ctx.fillStyle = '#f0f4ff';
    const dots: Array<[number, number, number]> = [
      [34, 42, 2.5], [88, 28, 2], [132, 66, 2.5], [64, 98, 2.2],
      [158, 122, 2.6], [218, 134, 2], [44, 150, 2.8], [116, 148, 2.2],
      [204, 168, 2.4], [82, 168, 2],
    ];
    for (const [dx, dy, dr] of dots) {
      ctx.beginPath();
      ctx.arc(dx, dy, dr, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
