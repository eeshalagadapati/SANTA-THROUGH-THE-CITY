import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getLevelConfig, type LevelConfig } from '../config/levelConfig';
import { createSeededRandom } from '../config/roomGenerator';
import { flightRef } from '../state/flightRef';
import { useGameStore } from '../store/gameStore';

type BuildingKind =
  | 'cottage'
  | 'townhouse'
  | 'bakery'
  | 'cornerShop'
  | 'clockTower'
  | 'gabledHome';

interface PlacedBuilding {
  kind: BuildingKind;
  x: number;
  z: number;
  side: -1 | 1;
  rotY: number;
  width: number;
  depth: number;
  height: number;
  roofHeight: number;
  wallColor: string;
  roofColor: string;
  doorColor: string;
  hasChimney: boolean;
  chimneyOffsetX: number;
  chimneyOffsetZ: number;
}

interface PlacedTree {
  x: number;
  z: number;
  scale: number;
  decorated: boolean;
}

interface PlacedStall {
  x: number;
  z: number;
  rotY: number;
  stripeColor: string;
}

interface PlacedLamp {
  x: number;
  z: number;
  side: -1 | 1;
}

interface PlacedSnowman {
  x: number;
  z: number;
  rotY: number;
  scale: number;
}

interface PlacedFence {
  x: number;
  z: number;
  rotY: number;
  length: number;
}

interface PlacedVillager {
  x: number;
  z: number;
  rotY: number;
  coatColor: string;
  hatColor: string;
  scale: number;
}

interface FairyBulb {
  x: number;
  y: number;
  z: number;
  colorIndex: number;
  group: 0 | 1;
}

interface SmokeOrigin {
  x: number;
  y: number;
  z: number;
  phase: number;
  speed: number;
  driftX: number;
}

interface LightFlake {
  ox: number;
  oy: number;
  oz: number;
  speedY: number;
  phase: number;
  size: number;
}

interface LodBuilding {
  x: number;
  z: number;
  rotY: number;
  width: number;
  depth: number;
  height: number;
  roofHeight: number;
  wallColor: string;
  roofColor: string;
  windows: number;
}

interface NeighbourhoodData {
  row1Buildings: PlacedBuilding[];
  row2Buildings: LodBuilding[];
  row3Buildings: LodBuilding[];
  trees: PlacedTree[];
  farPines: Array<{ x: number; z: number; scale: number }>;
  stalls: PlacedStall[];
  lamps: PlacedLamp[];
  snowmen: PlacedSnowman[];
  fences: PlacedFence[];
  villagers: PlacedVillager[];
  fairyBulbs: FairyBulb[];
  smokeOrigins: SmokeOrigin[];
}

// Warm storybook palette inspired by cosy snowy Christmas villages
const STORYBOOK_WALLS = [
  '#8c5347', // warm brick brown
  '#d9b6b8', // dusty rose townhouse
  '#6e2f36', // deep burgundy
  '#46543d', // dark olive green
  '#c9b399', // warm cream stone
  '#a66a4c', // gingerbread terracotta
  '#4d5f6e', // slate blue-grey
  '#b58d5e', // warm ochre
  '#5d4757', // muted plum
];

const STORYBOOK_ROOFS = [
  '#2c4239', // deep pine
  '#3e4f47', // moss green
  '#363e4d', // midnight slate
  '#573431', // dark shingle brown
  '#493a44', // plum slate
  '#2d3d4a', // winter blue slate
];

const DOOR_COLORS = ['#3b241d', '#6e1d24', '#1d4d3a', '#293d54', '#5c3b21'];
const COAT_COLORS = ['#c43b42', '#2d7a64', '#d49a38', '#46619c', '#8a436d', '#c96534'];
const HAT_COLORS = ['#f5f0e6', '#d93c46', '#2a805d', '#e5b646', '#694b8c'];

const LIGHT_SNOW_COUNT = 260;
const SNOW_BOX_W = 84;
const SNOW_BOX_H = 30;
const SNOW_BOX_D = 76;

function getRouteControlPoints(level: LevelConfig): Array<{ x: number; z: number }> {
  const pts: Array<{ x: number; z: number }> = [
    { x: 0, z: level.startPosition.z + 28 },
    { x: 0, z: level.startPosition.z },
  ];
  for (let i = 0; i < level.houses.length; i++) {
    pts.push({ x: level.houses[i].x, z: level.houses[i].z });
  }
  pts.push({ x: 0, z: level.finishZ });
  pts.push({ x: 0, z: level.finishZ - 64 });
  return pts;
}

function getRouteCenterX(z: number, pts: Array<{ x: number; z: number }>): number {
  if (z >= pts[0].z) return pts[0].x;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    if (z <= a.z && z >= b.z) {
      const span = a.z - b.z;
      if (span <= 0.001) return a.x;
      const t = (a.z - z) / span;
      // Cosine smoothstep follows zig-zag and winding routes naturally
      const s = 0.5 - 0.5 * Math.cos(t * Math.PI);
      return a.x + (b.x - a.x) * s;
    }
  }
  return pts[pts.length - 1].x;
}

function isClearOfPlayArea(
  x: number,
  z: number,
  halfExtent: number,
  routeX: number,
  level: LevelConfig
): boolean {
  // Strictly clear flight bounds [-16, 16], finish pillars (±16.2), and snow curbs (±18.2 ± 1.2)
  if (Math.abs(x) - halfExtent < 20.2) return false;
  // Strictly clear lane centered along routeX for both 3rd- and 1st-person camera sightlines
  if (Math.abs(x - routeX) - halfExtent < 18.8) return false;
  // Keep finish marker sides airy
  if (Math.abs(z - level.finishZ) < 8 + halfExtent && Math.abs(x) < 24.5 + halfExtent) {
    return false;
  }
  // Never overlap any delivery house or its landing zone
  for (let i = 0; i < level.houses.length; i++) {
    const h = level.houses[i];
    const padX = h.width * 0.5 + halfExtent + 4.8;
    const padZ = h.depth * 0.5 + halfExtent + 4.6;
    if (Math.abs(x - h.x) < padX && Math.abs(z - h.z) < padZ) return false;
  }
  return true;
}

function buildNeighbourhoodLayout(level: LevelConfig): NeighbourhoodData {
  // Deterministic seed per level so layout is rich, stable, and reproducible
  const rng = createSeededRandom(20261225 + level.id * 7919);
  const routePts = getRouteControlPoints(level);

  const row1Buildings: PlacedBuilding[] = [];
  const row2Buildings: LodBuilding[] = [];
  const row3Buildings: LodBuilding[] = [];
  const trees: PlacedTree[] = [];
  const farPines: Array<{ x: number; z: number; scale: number }> = [];
  const stalls: PlacedStall[] = [];
  const lamps: PlacedLamp[] = [];
  const snowmen: PlacedSnowman[] = [];
  const fences: PlacedFence[] = [];
  const villagers: PlacedVillager[] = [];
  const fairyBulbs: FairyBulb[] = [];
  const smokeOrigins: SmokeOrigin[] = [];

  const startZ = level.startPosition.z + 18;
  const endZ = level.finishZ - 58;

  const pick = <T,>(arr: T[]): T => arr[Math.floor(rng() * arr.length)];
  const range = (min: number, max: number) => min + rng() * (max - min);

  const buildingPool: BuildingKind[] = [
    'cottage',
    'townhouse',
    'bakery',
    'cornerShop',
    'gabledHome',
    'townhouse',
    'cottage',
    'gabledHome',
  ];

  // Track clock towers per side so they act as charming spaced landmarks
  let lastClockZ: Record<-1 | 1, number> = { [-1]: 9999, [1]: 9999 };
  const sideLamps: Record<-1 | 1, PlacedLamp[]> = { [-1]: [], [1]: [] };

  // === ROW 1: HIGH-DETAIL VILLAGE ALONG BOTH SIDES ===
  for (const side of [-1, 1] as const) {
    let z = startZ - range(0, 5);
    while (z >= endZ) {
      const routeX = getRouteCenterX(z, routePts);
      const isClockDue = lastClockZ[side] - z > range(95, 130) && rng() < 0.45;
      const kind: BuildingKind = isClockDue ? 'clockTower' : pick(buildingPool);

      let width = 5.4;
      let depth = 5.2;
      let height = 4.2;
      let roofHeight = 2.4;
      let wallColor = pick(STORYBOOK_WALLS);
      let roofColor = pick(STORYBOOK_ROOFS);

      if (kind === 'cottage') {
        width = range(5.0, 6.2);
        depth = range(4.6, 5.6);
        height = range(3.0, 3.8);
        roofHeight = range(2.2, 2.8);
      } else if (kind === 'townhouse') {
        width = range(4.0, 5.0);
        depth = range(4.8, 5.6);
        height = range(6.6, 8.6);
        roofHeight = range(2.4, 3.1);
      } else if (kind === 'bakery') {
        width = range(6.2, 7.2);
        depth = range(5.2, 6.0);
        height = range(4.4, 5.2);
        roofHeight = range(2.2, 2.6);
        wallColor = rng() < 0.5 ? '#9c6648' : '#8c5347';
        roofColor = '#4a3531';
      } else if (kind === 'cornerShop') {
        width = range(5.4, 6.6);
        depth = range(5.0, 5.8);
        height = range(4.6, 5.6);
        roofHeight = range(1.9, 2.5);
        wallColor = rng() < 0.5 ? '#c4b898' : '#899474';
      } else if (kind === 'clockTower') {
        width = 4.2;
        depth = 4.2;
        height = range(10.0, 12.2);
        roofHeight = range(4.2, 5.2);
        wallColor = '#b88b5a';
        roofColor = '#34414f';
      } else if (kind === 'gabledHome') {
        width = range(6.6, 7.8);
        depth = range(5.6, 6.4);
        height = range(4.6, 5.8);
        roofHeight = range(2.8, 3.5);
        wallColor = rng() < 0.5 ? '#d4c3aa' : '#ccb89f';
        roofColor = '#3e5245';
      }

      const halfExtent = Math.max(width, depth) * 0.55;
      const offset = range(26.5, 33.0);
      let x = routeX + side * offset;
      // Ensure buildings always sit outside ±20.8 even when route curves toward this side
      if (side === -1 && x > -26.2) x = -range(26.2, 31.0);
      if (side === 1 && x < 26.2) x = range(26.2, 31.0);

      if (isClearOfPlayArea(x, z, halfExtent, routeX, level)) {
        const hasChimney = kind !== 'clockTower' && rng() < 0.78;
        const chimneyOffsetX = (rng() < 0.5 ? -1 : 1) * width * 0.28;
        const chimneyOffsetZ = (rng() < 0.5 ? -1 : 1) * depth * 0.16;
        // Face inward toward Santa's lane (with tiny natural angle variance)
        const rotY = (side === -1 ? Math.PI * 0.5 : -Math.PI * 0.5) + range(-0.08, 0.08);

        row1Buildings.push({
          kind,
          x,
          z,
          side,
          rotY,
          width,
          depth,
          height,
          roofHeight,
          wallColor,
          roofColor,
          doorColor: pick(DOOR_COLORS),
          hasChimney,
          chimneyOffsetX,
          chimneyOffsetZ,
        });

        if (kind === 'clockTower') {
          lastClockZ[side] = z;
        }

        if (hasChimney && smokeOrigins.length < 30) {
          const sinR = Math.sin(rotY);
          const cosR = Math.cos(rotY);
          const sx = x + chimneyOffsetX * cosR + chimneyOffsetZ * sinR;
          const sz = z - chimneyOffsetX * sinR + chimneyOffsetZ * cosR;
          smokeOrigins.push({
            x: sx,
            y: height + roofHeight + 1.05,
            z: sz,
            phase: rng() * 10,
            speed: range(0.28, 0.42),
            driftX: range(0.4, 1.0) * (rng() < 0.5 ? -1 : 1),
          });
        }

        // Front yard extras placed cleanly between the lane edge and the building
        const frontDist = Math.max(width, depth) * 0.5 + 2.4;
        const yardX = x - side * frontDist;

        // Occasional decorated Christmas tree near homes/shops
        if (rng() < 0.58 && isClearOfPlayArea(yardX, z + range(-3, 3), 1.4, routeX, level)) {
          trees.push({
            x: yardX + side * range(-0.8, 0.8),
            z: z + range(-3.2, 3.2),
            scale: range(0.9, 1.45),
            decorated: true,
          });
        }

        // Wooden fence segment bordering cottages and family homes
        if ((kind === 'cottage' || kind === 'gabledHome') && rng() < 0.72) {
          const fx = x - side * (depth * 0.5 + 1.4);
          if (isClearOfPlayArea(fx, z, 1.6, routeX, level)) {
            fences.push({
              x: fx,
              z,
              rotY: Math.PI * 0.5,
              length: range(4.5, 6.2),
            });
          }
        }
      }

      // Street-side pockets between houses: market stalls, snowmen, trees, villagers
      const gapZ = z - range(5.2, 7.2);
      const gapRouteX = getRouteCenterX(gapZ, routePts);
      let laneX = gapRouteX + side * range(22.2, 24.8);
      if (side === -1 && laneX > -22.2) laneX = -range(22.2, 24.5);
      if (side === 1 && laneX < 22.2) laneX = range(22.2, 24.5);

      if (gapZ >= endZ && isClearOfPlayArea(laneX, gapZ, 1.8, gapRouteX, level)) {
        const pocketRoll = rng();
        if (pocketRoll < 0.28) {
          stalls.push({
            x: laneX,
            z: gapZ,
            rotY: side === -1 ? Math.PI * 0.5 : -Math.PI * 0.5,
            stripeColor: rng() < 0.65 ? '#c7363b' : '#2d7a5a',
          });
          // Cozy pair of villagers shopping at the market stall
          const vCount = rng() < 0.55 ? 2 : 1;
          for (let v = 0; v < vCount; v++) {
            villagers.push({
              x: laneX - side * 1.35 + range(-0.25, 0.25),
              z: gapZ + (v === 0 ? -0.65 : 0.7),
              rotY: side === -1 ? -Math.PI * 0.5 : Math.PI * 0.5,
              coatColor: pick(COAT_COLORS),
              hatColor: pick(HAT_COLORS),
              scale: range(0.86, 1.08),
            });
          }
        } else if (pocketRoll < 0.54) {
          snowmen.push({
            x: laneX,
            z: gapZ,
            rotY: side === -1 ? Math.PI * 0.45 : -Math.PI * 0.45,
            scale: range(0.88, 1.15),
          });
          if (rng() < 0.65) {
            villagers.push({
              x: laneX + range(-0.5, 0.5),
              z: gapZ + (rng() < 0.5 ? -1.15 : 1.15),
              rotY: range(0, Math.PI * 2),
              coatColor: pick(COAT_COLORS),
              hatColor: pick(HAT_COLORS),
              scale: range(0.82, 1.05),
            });
          }
        } else if (pocketRoll < 0.86) {
          trees.push({
            x: laneX,
            z: gapZ,
            scale: range(1.0, 1.55),
            decorated: rng() < 0.72,
          });
        } else {
          // Small group of carolers/villagers strolling
          const count = 2 + Math.floor(rng() * 2);
          for (let v = 0; v < count; v++) {
            villagers.push({
              x: laneX + range(-0.7, 0.7),
              z: gapZ + (v - (count - 1) * 0.5) * 0.9,
              rotY: range(0, Math.PI * 2),
              coatColor: pick(COAT_COLORS),
              hatColor: pick(HAT_COLORS),
              scale: range(0.82, 1.06),
            });
          }
        }
      }

      z -= range(10.5, 13.5);
    }

    // Lane-edge lamp posts & strung fairy lights between consecutive lamps
    let lz = startZ - 2;
    while (lz >= endZ + 6) {
      const lRouteX = getRouteCenterX(lz, routePts);
      let lx = lRouteX + side * 20.9;
      if (side === -1 && lx > -20.8) lx = -20.8;
      if (side === 1 && lx < 20.8) lx = 20.8;

      if (isClearOfPlayArea(lx, lz, 0.4, lRouteX, level)) {
        const lamp: PlacedLamp = { x: lx, z: lz, side };
        lamps.push(lamp);
        sideLamps[side].push(lamp);
      }
      lz -= 16;
    }

    // Fairy light festoon strings connecting consecutive lamp posts on the same side
    const list = sideLamps[side];
    for (let i = 0; i < list.length - 1; i++) {
      const a = list[i];
      const b = list[i + 1];
      const dist = Math.hypot(b.x - a.x, b.z - a.z);
      if (dist > 26) continue;
      const bulbCount = 7;
      for (let k = 1; k < bulbCount; k++) {
        const t = k / bulbCount;
        const sag = 4 * t * (1 - t) * 0.95;
        fairyBulbs.push({
          x: a.x + (b.x - a.x) * t,
          y: 3.9 - sag,
          z: a.z + (b.z - a.z) * t,
          colorIndex: (i + k) % 4,
          group: ((i + k) % 2) as 0 | 1,
        });
      }
    }
  }

  // === ROW 2: MEDIUM-DETAIL INSTANCED HOUSES & TREES ===
  for (const side of [-1, 1] as const) {
    let z = startZ + 4;
    while (z >= endZ - 12) {
      const routeX = getRouteCenterX(z, routePts);
      const offset = range(40.5, 53.5);
      let x = routeX + side * offset;
      if (side === -1 && x > -38) x = -range(38, 48);
      if (side === 1 && x < 38) x = range(38, 48);

      const width = range(4.8, 7.6);
      const depth = range(4.8, 6.8);
      const isTall = rng() < 0.34;
      const height = isTall ? range(6.8, 10.2) : range(3.6, 5.6);
      const roofHeight = isTall ? range(2.8, 4.0) : range(2.2, 3.2);

      row2Buildings.push({
        x,
        z,
        rotY: (side === -1 ? Math.PI * 0.5 : -Math.PI * 0.5) + range(-0.18, 0.18),
        width,
        depth,
        height,
        roofHeight,
        wallColor: pick(STORYBOOK_WALLS),
        roofColor: pick(STORYBOOK_ROOFS),
        windows: isTall ? 3 : 2,
      });

      if (rng() < 0.65) {
        trees.push({
          x: x + side * range(-4.5, 4.5),
          z: z + range(-5.5, 5.5),
          scale: range(0.95, 1.5),
          decorated: rng() < 0.25,
        });
      }

      z -= range(10.5, 14.5);
    }
  }

  // === ROW 3: FAR BACKGROUND LOW-DETAIL SILHOUETTES & PINES ===
  for (const side of [-1, 1] as const) {
    let z = startZ + 16;
    while (z >= endZ - 26) {
      const routeX = getRouteCenterX(z, routePts);
      const offset = range(58, 80);
      let x = routeX + side * offset;
      if (side === -1 && x > -56) x = -range(56, 76);
      if (side === 1 && x < 56) x = range(56, 76);

      if (rng() < 0.72) {
        row3Buildings.push({
          x,
          z,
          rotY: (side === -1 ? Math.PI * 0.5 : -Math.PI * 0.5) + range(-0.22, 0.22),
          width: range(5.5, 9.0),
          depth: range(5.5, 8.2),
          height: range(4.0, 9.5),
          roofHeight: range(2.4, 3.8),
          wallColor: pick(STORYBOOK_WALLS),
          roofColor: pick(STORYBOOK_ROOFS),
          windows: 1,
        });
      } else {
        farPines.push({
          x,
          z,
          scale: range(1.3, 2.2),
        });
      }

      // Scatter extra background pines for soft village silhouette depth
      if (rng() < 0.55) {
        farPines.push({
          x: x + side * range(6, 16),
          z: z + range(-7, 7),
          scale: range(1.4, 2.4),
        });
      }

      z -= range(13, 18);
    }
  }

  return {
    row1Buildings,
    row2Buildings,
    row3Buildings,
    trees,
    farPines,
    stalls,
    lamps,
    snowmen,
    fences,
    villagers,
    fairyBulbs,
    smokeOrigins,
  };
}

/**
 * Shared procedural striped canvas texture for bakery & market canopies (zero external assets).
 */
function createStripeTexture(stripeA: string, stripeB: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const stripes = 8;
    const w = canvas.width / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? stripeA : stripeB;
      ctx.fillRect(i * w, 0, w, canvas.height);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/**
 * Shared clock face canvas texture for village clock towers (zero external assets).
 */
function createClockFaceTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fff5d4';
    ctx.beginPath();
    ctx.arc(64, 64, 58, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#3b2e22';
    ctx.lineWidth = 8;
    ctx.stroke();

    // Hour ticks
    ctx.fillStyle = '#2d2219';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const tx = 64 + Math.cos(a) * 44;
      const ty = 64 + Math.sin(a) * 44;
      ctx.beginPath();
      ctx.arc(tx, ty, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Clock hands pointing near midnight (Christmas Eve!)
    ctx.strokeStyle = '#241a12';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(64, 64);
    ctx.lineTo(64, 24);
    ctx.stroke();

    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(64, 64);
    ctx.lineTo(52, 34);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPitchedRoofGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.56, 0);
  shape.lineTo(0.56, 0);
  shape.lineTo(0, 1);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 1.08, bevelEnabled: false });
  geo.translate(0, 0, -0.54);
  return geo;
}

export function Neighbourhood({ visible = true }: { visible?: boolean }) {
  const currentLevelId = useGameStore((s) => s.currentLevelId);
  const level = getLevelConfig(currentLevelId);

  const data = useMemo(() => buildNeighbourhoodLayout(level), [level]);

  // Shared procedural geometries & textures (disposed cleanly on unmount)
  const assets = useMemo(() => {
    const roofGeo = createPitchedRoofGeometry();
    const redStripeTex = createStripeTexture('#c9383e', '#f7f1e3');
    const greenStripeTex = createStripeTexture('#2f7858', '#f2efe4');
    const clockTex = createClockFaceTexture();

    const windowMat = new THREE.MeshStandardMaterial({
      color: '#ffe59c',
      emissive: '#ffb84d',
      emissiveIntensity: 1.25,
      roughness: 0.25,
    });
    const snowMat = new THREE.MeshStandardMaterial({
      color: '#eaf3ff',
      roughness: 0.94,
    });
    const woodMat = new THREE.MeshStandardMaterial({
      color: '#5b3c28',
      roughness: 0.9,
    });
    const ironMat = new THREE.MeshStandardMaterial({
      color: '#232933',
      roughness: 0.55,
      metalness: 0.35,
    });
    const pineMat = new THREE.MeshStandardMaterial({
      color: '#22523f',
      roughness: 0.85,
    });
    const wreathMat = new THREE.MeshStandardMaterial({
      color: '#266b43',
      roughness: 0.78,
    });
    const bowMat = new THREE.MeshStandardMaterial({
      color: '#d9343a',
      emissive: '#6e1014',
      emissiveIntensity: 0.35,
      roughness: 0.45,
    });
    const lampGlobeMat = new THREE.MeshStandardMaterial({
      color: '#fff1bf',
      emissive: '#ffbe4f',
      emissiveIntensity: 1.9,
      roughness: 0.2,
    });
    const redAwningMat = new THREE.MeshStandardMaterial({
      map: redStripeTex,
      roughness: 0.72,
    });
    const greenAwningMat = new THREE.MeshStandardMaterial({
      map: greenStripeTex,
      roughness: 0.72,
    });
    const clockMat = new THREE.MeshStandardMaterial({
      map: clockTex,
      emissive: '#ffde99',
      emissiveMap: clockTex,
      emissiveIntensity: 0.85,
      roughness: 0.3,
    });
    const fairyMatA = new THREE.MeshStandardMaterial({
      color: '#fff2c2',
      emissive: '#ffc957',
      emissiveIntensity: 1.6,
      roughness: 0.2,
    });
    const fairyMatB = new THREE.MeshStandardMaterial({
      color: '#ffd8d8',
      emissive: '#ff6f61',
      emissiveIntensity: 1.35,
      roughness: 0.2,
    });
    const starMat = new THREE.MeshStandardMaterial({
      color: '#fff0a6',
      emissive: '#ffcc44',
      emissiveIntensity: 1.8,
      roughness: 0.25,
    });
    const smokeMat = new THREE.MeshBasicMaterial({
      color: '#d7e3f5',
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
    });
    const lightSnowMat = new THREE.MeshBasicMaterial({
      color: '#eef6ff',
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });

    return {
      roofGeo,
      redStripeTex,
      greenStripeTex,
      clockTex,
      windowMat,
      snowMat,
      woodMat,
      ironMat,
      pineMat,
      wreathMat,
      bowMat,
      lampGlobeMat,
      redAwningMat,
      greenAwningMat,
      clockMat,
      fairyMatA,
      fairyMatB,
      starMat,
      smokeMat,
      lightSnowMat,
    };
  }, []);

  useEffect(() => {
    return () => {
      assets.roofGeo.dispose();
      assets.redStripeTex.dispose();
      assets.greenStripeTex.dispose();
      assets.clockTex.dispose();
      assets.windowMat.dispose();
      assets.snowMat.dispose();
      assets.woodMat.dispose();
      assets.ironMat.dispose();
      assets.pineMat.dispose();
      assets.wreathMat.dispose();
      assets.bowMat.dispose();
      assets.lampGlobeMat.dispose();
      assets.redAwningMat.dispose();
      assets.greenAwningMat.dispose();
      assets.clockMat.dispose();
      assets.fairyMatA.dispose();
      assets.fairyMatB.dispose();
      assets.starMat.dispose();
      assets.smokeMat.dispose();
      assets.lightSnowMat.dispose();
    };
  }, [assets]);

  // Instanced mesh refs
  const r1WallsRef = useRef<THREE.InstancedMesh>(null);
  const r1RoofsRef = useRef<THREE.InstancedMesh>(null);
  const r1SnowCapsRef = useRef<THREE.InstancedMesh>(null);
  const r1ChimneysRef = useRef<THREE.InstancedMesh>(null);
  const r1DoorsRef = useRef<THREE.InstancedMesh>(null);
  const r1WreathsRef = useRef<THREE.InstancedMesh>(null);
  const r1BowsRef = useRef<THREE.InstancedMesh>(null);
  const r1WindowsRef = useRef<THREE.InstancedMesh>(null);
  const r1RedAwningsRef = useRef<THREE.InstancedMesh>(null);
  const r1GreenAwningsRef = useRef<THREE.InstancedMesh>(null);
  const r1ClockFacesRef = useRef<THREE.InstancedMesh>(null);

  const lodWallsRef = useRef<THREE.InstancedMesh>(null);
  const lodRoofsRef = useRef<THREE.InstancedMesh>(null);
  const lodSnowRef = useRef<THREE.InstancedMesh>(null);
  const lodWindowsRef = useRef<THREE.InstancedMesh>(null);

  const treeTrunkRef = useRef<THREE.InstancedMesh>(null);
  const treeTier1Ref = useRef<THREE.InstancedMesh>(null);
  const treeTier2Ref = useRef<THREE.InstancedMesh>(null);
  const treeTier3Ref = useRef<THREE.InstancedMesh>(null);
  const treeStarsRef = useRef<THREE.InstancedMesh>(null);
  const treeBaublesRef = useRef<THREE.InstancedMesh>(null);

  const farPinesRef = useRef<THREE.InstancedMesh>(null);

  const stallBaseRef = useRef<THREE.InstancedMesh>(null);
  const stallRoofRef = useRef<THREE.InstancedMesh>(null);
  const stallGoodsRef = useRef<THREE.InstancedMesh>(null);

  const lampPoleRef = useRef<THREE.InstancedMesh>(null);
  const lampGlobeRef = useRef<THREE.InstancedMesh>(null);

  const snowBodyRef = useRef<THREE.InstancedMesh>(null);
  const snowNoseRef = useRef<THREE.InstancedMesh>(null);
  const snowHatRef = useRef<THREE.InstancedMesh>(null);

  const fenceRef = useRef<THREE.InstancedMesh>(null);

  const villagerBodyRef = useRef<THREE.InstancedMesh>(null);
  const villagerHeadRef = useRef<THREE.InstancedMesh>(null);
  const villagerHatRef = useRef<THREE.InstancedMesh>(null);

  const fairyARef = useRef<THREE.InstancedMesh>(null);
  const fairyBRef = useRef<THREE.InstancedMesh>(null);

  const smokeRef = useRef<THREE.InstancedMesh>(null);
  const lightSnowRef = useRef<THREE.InstancedMesh>(null);

  const dummyRef = useRef(new THREE.Object3D());

  // Precompute instance counts safely
  const counts = useMemo(() => {
    const r1 = data.row1Buildings;
    const lodAll = [...data.row2Buildings, ...data.row3Buildings];
    let r1Chimneys = 0;
    let r1Windows = 0;
    let r1RedAwnings = 0;
    let r1GreenAwnings = 0;
    let r1Clocks = 0;
    for (const b of r1) {
      if (b.hasChimney) r1Chimneys++;
      if (b.kind === 'bakery') r1RedAwnings++;
      if (b.kind === 'cornerShop') r1GreenAwnings++;
      if (b.kind === 'clockTower') r1Clocks += 2;
      r1Windows +=
        b.kind === 'townhouse'
          ? 6
          : b.kind === 'gabledHome'
            ? 4
            : b.kind === 'bakery' || b.kind === 'cornerShop'
              ? 3
              : b.kind === 'clockTower'
                ? 1
                : 2;
    }

    let lodWindows = 0;
    for (const b of lodAll) lodWindows += b.windows;

    const decoratedTrees = data.trees.filter((t) => t.decorated).length;
    const fairyA = data.fairyBulbs.filter((b) => b.group === 0).length;
    const fairyB = data.fairyBulbs.length - fairyA;

    return {
      r1: r1.length,
      r1Chimneys,
      r1Windows,
      r1RedAwnings,
      r1GreenAwnings,
      r1Clocks,
      lodAll: lodAll.length,
      lodWindows,
      trees: data.trees.length,
      decoratedTrees,
      baubles: decoratedTrees * 6,
      farPines: data.farPines.length,
      stalls: data.stalls.length,
      lamps: data.lamps.length,
      snowmen: data.snowmen.length,
      fences: data.fences.length,
      villagers: data.villagers.length,
      fairyA,
      fairyB,
      smokePuffs: data.smokeOrigins.length * 3,
    };
  }, [data]);

  // Seeded light snowfall buffer (zero allocations in useFrame)
  const lightFlakes = useMemo<LightFlake[]>(() => {
    const rng = createSeededRandom(5512 + level.id * 97);
    const arr: LightFlake[] = [];
    for (let i = 0; i < LIGHT_SNOW_COUNT; i++) {
      arr.push({
        ox: (rng() - 0.5) * SNOW_BOX_W,
        oy: (rng() - 0.5) * SNOW_BOX_H,
        oz: -rng() * SNOW_BOX_D + 12,
        speedY: 1.1 + rng() * 1.4,
        phase: rng() * Math.PI * 2,
        size: 0.055 + rng() * 0.07,
      });
    }
    return arr;
  }, [level.id]);

  // Populate all static instanced matrices & colours once per level change
  useEffect(() => {
    const dummy = new THREE.Object3D();
    dummy.rotation.order = 'YXZ';
    const tmpColor = new THREE.Color();
    const frontVec = new THREE.Vector3();

    // --- ROW 1 BUILDINGS ---
    let cIdx = 0;
    let wIdx = 0;
    let raIdx = 0;
    let gaIdx = 0;
    let clIdx = 0;

    data.row1Buildings.forEach((b, i) => {
      const cosR = Math.cos(b.rotY);
      const sinR = Math.sin(b.rotY);
      const toWorld = (lx: number, ly: number, lz: number) => {
        frontVec.set(
          b.x + lx * cosR + lz * sinR,
          ly,
          b.z - lx * sinR + lz * cosR
        );
        return frontVec;
      };

      // Walls
      dummy.position.set(b.x, b.height * 0.5, b.z);
      dummy.rotation.set(0, b.rotY, 0);
      dummy.scale.set(b.width, b.height, b.depth);
      dummy.updateMatrix();
      r1WallsRef.current?.setMatrixAt(i, dummy.matrix);
      tmpColor.set(b.wallColor);
      r1WallsRef.current?.setColorAt(i, tmpColor);

      // Pitched roof
      dummy.position.set(b.x, b.height - 0.04, b.z);
      dummy.rotation.set(0, b.rotY, 0);
      dummy.scale.set(b.width, b.roofHeight, b.depth);
      dummy.updateMatrix();
      r1RoofsRef.current?.setMatrixAt(i, dummy.matrix);
      tmpColor.set(b.roofColor);
      r1RoofsRef.current?.setColorAt(i, tmpColor);

      // Thick puffy snow cap resting on pitched roof
      dummy.position.set(b.x, b.height + 0.14, b.z);
      dummy.rotation.set(0, b.rotY, 0);
      dummy.scale.set(b.width * 1.03, b.roofHeight * 0.94, b.depth * 1.02);
      dummy.updateMatrix();
      r1SnowCapsRef.current?.setMatrixAt(i, dummy.matrix);

      // Door facing Santa's lane
      const doorPos = toWorld(0, 0.95, b.depth * 0.5 + 0.04);
      dummy.position.copy(doorPos);
      dummy.rotation.set(0, b.rotY, 0);
      dummy.scale.set(b.kind === 'bakery' || b.kind === 'cornerShop' ? 1.15 : 0.95, 1.9, 0.1);
      dummy.updateMatrix();
      r1DoorsRef.current?.setMatrixAt(i, dummy.matrix);
      tmpColor.set(b.doorColor);
      r1DoorsRef.current?.setColorAt(i, tmpColor);

      // Festive wreath & red bow above door
      const wreathPos = toWorld(0, 1.38, b.depth * 0.5 + 0.12);
      dummy.position.copy(wreathPos);
      dummy.rotation.set(0, b.rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      r1WreathsRef.current?.setMatrixAt(i, dummy.matrix);

      const bowPos = toWorld(0, 1.62, b.depth * 0.5 + 0.15);
      dummy.position.copy(bowPos);
      dummy.rotation.set(0, b.rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      r1BowsRef.current?.setMatrixAt(i, dummy.matrix);

      // Chimney
      if (b.hasChimney && r1ChimneysRef.current) {
        const cp = toWorld(b.chimneyOffsetX, b.height + b.roofHeight * 0.65, b.chimneyOffsetZ);
        dummy.position.copy(cp);
        dummy.rotation.set(0, b.rotY, 0);
        dummy.scale.set(0.72, 1.6, 0.72);
        dummy.updateMatrix();
        r1ChimneysRef.current.setMatrixAt(cIdx++, dummy.matrix);
      }

      // Striped shop awnings
      if (b.kind === 'bakery' && r1RedAwningsRef.current) {
        const ap = toWorld(0, 2.55, b.depth * 0.5 + 0.68);
        dummy.position.copy(ap);
        dummy.rotation.set(0.32, b.rotY, 0);
        dummy.scale.set(b.width * 0.88, 0.16, 1.45);
        dummy.updateMatrix();
        r1RedAwningsRef.current.setMatrixAt(raIdx++, dummy.matrix);
      } else if (b.kind === 'cornerShop' && r1GreenAwningsRef.current) {
        const ap = toWorld(0, 2.55, b.depth * 0.5 + 0.65);
        dummy.position.copy(ap);
        dummy.rotation.set(0.32, b.rotY, 0);
        dummy.scale.set(b.width * 0.85, 0.16, 1.38);
        dummy.updateMatrix();
        r1GreenAwningsRef.current.setMatrixAt(gaIdx++, dummy.matrix);
      }

      // Clock tower glowing round clock faces (facing lane & side)
      if (b.kind === 'clockTower' && r1ClockFacesRef.current) {
        const fp1 = toWorld(0, b.height - 1.55, b.depth * 0.5 + 0.08);
        dummy.position.copy(fp1);
        dummy.rotation.set(0, b.rotY, 0);
        dummy.scale.set(1.15, 1.15, 1);
        dummy.updateMatrix();
        r1ClockFacesRef.current.setMatrixAt(clIdx++, dummy.matrix);

        const fp2 = toWorld(b.width * 0.5 + 0.08, b.height - 1.55, 0);
        dummy.position.copy(fp2);
        dummy.rotation.set(0, b.rotY + Math.PI * 0.5, 0);
        dummy.scale.set(1.05, 1.05, 1);
        dummy.updateMatrix();
        r1ClockFacesRef.current.setMatrixAt(clIdx++, dummy.matrix);
      }

      // Warm glowing windows tailored per building type
      const addWin = (lx: number, ly: number, sw: number, sh: number) => {
        if (!r1WindowsRef.current) return;
        const wp = toWorld(lx, ly, b.depth * 0.5 + 0.06);
        dummy.position.copy(wp);
        dummy.rotation.set(0, b.rotY, 0);
        dummy.scale.set(sw, sh, 0.08);
        dummy.updateMatrix();
        r1WindowsRef.current.setMatrixAt(wIdx++, dummy.matrix);
      };

      if (b.kind === 'townhouse') {
        for (const rowY of [b.height * 0.34, b.height * 0.6, b.height * 0.84]) {
          addWin(-b.width * 0.25, rowY, 0.92, 1.25);
          addWin(b.width * 0.25, rowY, 0.92, 1.25);
        }
      } else if (b.kind === 'bakery' || b.kind === 'cornerShop') {
        // Wide glowing storefront display window under awning
        addWin(-b.width * 0.23, 1.38, b.width * 0.38, 1.55);
        addWin(b.width * 0.23, 1.38, b.width * 0.38, 1.55);
        // Upper dormer/apartment window
        addWin(0, b.height * 0.74, 1.35, 1.25);
      } else if (b.kind === 'gabledHome') {
        addWin(-b.width * 0.27, 1.65, 1.15, 1.35);
        addWin(b.width * 0.27, 1.65, 1.15, 1.35);
        addWin(-b.width * 0.22, b.height * 0.72, 1.05, 1.18);
        addWin(b.width * 0.22, b.height * 0.72, 1.05, 1.18);
      } else if (b.kind === 'clockTower') {
        addWin(0, b.height * 0.45, 0.95, 1.6);
      } else {
        // Cottage
        addWin(-b.width * 0.27, b.height * 0.52, 1.1, 1.05);
        addWin(b.width * 0.27, b.height * 0.52, 1.1, 1.05);
      }
    });

    [
      r1WallsRef,
      r1RoofsRef,
      r1SnowCapsRef,
      r1ChimneysRef,
      r1DoorsRef,
      r1WreathsRef,
      r1BowsRef,
      r1WindowsRef,
      r1RedAwningsRef,
      r1GreenAwningsRef,
      r1ClockFacesRef,
    ].forEach((ref) => {
      if (ref.current) {
        ref.current.instanceMatrix.needsUpdate = true;
        if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
        ref.current.computeBoundingSphere();
      }
    });

    // --- ROW 2 & ROW 3 LOD BUILDINGS ---
    const lodAll = [...data.row2Buildings, ...data.row3Buildings];
    let lwIdx = 0;
    lodAll.forEach((b, i) => {
      dummy.position.set(b.x, b.height * 0.5, b.z);
      dummy.rotation.set(0, b.rotY, 0);
      dummy.scale.set(b.width, b.height, b.depth);
      dummy.updateMatrix();
      lodWallsRef.current?.setMatrixAt(i, dummy.matrix);
      tmpColor.set(b.wallColor);
      lodWallsRef.current?.setColorAt(i, tmpColor);

      dummy.position.set(b.x, b.height - 0.05, b.z);
      dummy.rotation.set(0, b.rotY, 0);
      dummy.scale.set(b.width, b.roofHeight, b.depth);
      dummy.updateMatrix();
      lodRoofsRef.current?.setMatrixAt(i, dummy.matrix);
      tmpColor.set(b.roofColor);
      lodRoofsRef.current?.setColorAt(i, tmpColor);

      dummy.position.set(b.x, b.height + 0.12, b.z);
      dummy.rotation.set(0, b.rotY, 0);
      dummy.scale.set(b.width * 1.02, b.roofHeight * 0.9, b.depth * 1.02);
      dummy.updateMatrix();
      lodSnowRef.current?.setMatrixAt(i, dummy.matrix);

      const cosR = Math.cos(b.rotY);
      const sinR = Math.sin(b.rotY);
      for (let w = 0; w < b.windows; w++) {
        const wy = ((w + 0.55) / (b.windows + 0.2)) * b.height;
        const wx = b.x + (b.depth * 0.5 + 0.08) * sinR;
        const wz = b.z + (b.depth * 0.5 + 0.08) * cosR;
        dummy.position.set(wx, wy, wz);
        dummy.rotation.set(0, b.rotY, 0);
        dummy.scale.set(b.width * 0.58, 0.92, 0.08);
        dummy.updateMatrix();
        lodWindowsRef.current?.setMatrixAt(lwIdx++, dummy.matrix);
      }
    });
    [lodWallsRef, lodRoofsRef, lodSnowRef, lodWindowsRef].forEach((ref) => {
      if (ref.current) {
        ref.current.instanceMatrix.needsUpdate = true;
        if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
        ref.current.computeBoundingSphere();
      }
    });

    // --- TREES (with decorated baubles & stars) ---
    let starIdx = 0;
    let baubleIdx = 0;
    const baublePalette = [
      new THREE.Color('#ff5e5b'),
      new THREE.Color('#ffd452'),
      new THREE.Color('#70e1f5'),
      new THREE.Color('#fff4cc'),
    ];
    data.trees.forEach((t, i) => {
      const s = t.scale;
      dummy.rotation.set(0, i * 0.8, 0);

      dummy.position.set(t.x, 0.55 * s, t.z);
      dummy.scale.set(0.32 * s, 1.1 * s, 0.32 * s);
      dummy.updateMatrix();
      treeTrunkRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, 1.85 * s, t.z);
      dummy.scale.set(1.55 * s, 2.0 * s, 1.55 * s);
      dummy.updateMatrix();
      treeTier1Ref.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, 3.05 * s, t.z);
      dummy.scale.set(1.18 * s, 1.75 * s, 1.18 * s);
      dummy.updateMatrix();
      treeTier2Ref.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, 4.15 * s, t.z);
      dummy.scale.set(0.78 * s, 1.4 * s, 0.78 * s);
      dummy.updateMatrix();
      treeTier3Ref.current?.setMatrixAt(i, dummy.matrix);

      if (t.decorated) {
        dummy.position.set(t.x, 5.0 * s, t.z);
        dummy.scale.setScalar(0.28 * s);
        dummy.updateMatrix();
        treeStarsRef.current?.setMatrixAt(starIdx++, dummy.matrix);

        for (let b = 0; b < 6; b++) {
          const angle = (b / 6) * Math.PI * 2 + i;
          const tierR = b < 3 ? 0.98 * s : 0.65 * s;
          const by = b < 3 ? 1.85 * s : 3.05 * s;
          dummy.position.set(
            t.x + Math.cos(angle) * tierR,
            by,
            t.z + Math.sin(angle) * tierR
          );
          dummy.scale.setScalar(0.14 * s);
          dummy.updateMatrix();
          treeBaublesRef.current?.setMatrixAt(baubleIdx, dummy.matrix);
          treeBaublesRef.current?.setColorAt(baubleIdx, baublePalette[b % baublePalette.length]);
          baubleIdx++;
        }
      }
    });
    [treeTrunkRef, treeTier1Ref, treeTier2Ref, treeTier3Ref, treeStarsRef, treeBaublesRef].forEach(
      (ref) => {
        if (ref.current) {
          ref.current.instanceMatrix.needsUpdate = true;
          if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
          ref.current.computeBoundingSphere();
        }
      }
    );

    // --- FAR PINES (low detail single cones) ---
    data.farPines.forEach((p, i) => {
      dummy.position.set(p.x, 2.8 * p.scale, p.z);
      dummy.rotation.set(0, i * 0.5, 0);
      dummy.scale.set(1.9 * p.scale, 5.6 * p.scale, 1.9 * p.scale);
      dummy.updateMatrix();
      farPinesRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (farPinesRef.current) {
      farPinesRef.current.instanceMatrix.needsUpdate = true;
      farPinesRef.current.computeBoundingSphere();
    }

    // --- MARKET STALLS ---
    data.stalls.forEach((st, i) => {
      const cosR = Math.cos(st.rotY);
      const sinR = Math.sin(st.rotY);

      dummy.position.set(st.x, 0.85, st.z);
      dummy.rotation.set(0, st.rotY, 0);
      dummy.scale.set(3.2, 1.7, 1.8);
      dummy.updateMatrix();
      stallBaseRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(st.x, 2.35, st.z);
      dummy.rotation.set(0.24, st.rotY, 0);
      dummy.scale.set(3.55, 0.24, 2.35);
      dummy.updateMatrix();
      stallRoofRef.current?.setMatrixAt(i, dummy.matrix);
      tmpColor.set(st.stripeColor);
      stallRoofRef.current?.setColorAt(i, tmpColor);

      // Warm glowing counter wares
      dummy.position.set(st.x + 0.3 * sinR, 1.45, st.z + 0.3 * cosR);
      dummy.rotation.set(0, st.rotY, 0);
      dummy.scale.set(2.45, 0.65, 1.0);
      dummy.updateMatrix();
      stallGoodsRef.current?.setMatrixAt(i, dummy.matrix);
    });
    [stallBaseRef, stallRoofRef, stallGoodsRef].forEach((ref) => {
      if (ref.current) {
        ref.current.instanceMatrix.needsUpdate = true;
        if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
        ref.current.computeBoundingSphere();
      }
    });

    // --- LAMP POSTS ---
    data.lamps.forEach((l, i) => {
      dummy.position.set(l.x, 1.95, l.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(0.14, 3.9, 0.14);
      dummy.updateMatrix();
      lampPoleRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(l.x, 4.02, l.z);
      dummy.scale.setScalar(0.3);
      dummy.updateMatrix();
      lampGlobeRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (lampPoleRef.current) {
      lampPoleRef.current.instanceMatrix.needsUpdate = true;
      lampPoleRef.current.computeBoundingSphere();
    }
    if (lampGlobeRef.current) {
      lampGlobeRef.current.instanceMatrix.needsUpdate = true;
      lampGlobeRef.current.computeBoundingSphere();
    }

    // --- SNOWMEN ---
    let smBodyIdx = 0;
    data.snowmen.forEach((sm) => {
      const s = sm.scale;
      const cosR = Math.cos(sm.rotY);
      const sinR = Math.sin(sm.rotY);

      const spheres: Array<[number, number]> = [
        [0.42 * s, 0.45 * s],
        [1.02 * s, 0.34 * s],
        [1.5 * s, 0.24 * s],
      ];
      for (const [y, r] of spheres) {
        dummy.position.set(sm.x, y, sm.z);
        dummy.rotation.set(0, sm.rotY, 0);
        dummy.scale.setScalar(r);
        dummy.updateMatrix();
        snowBodyRef.current?.setMatrixAt(smBodyIdx++, dummy.matrix);
      }

      dummy.position.set(sm.x + 0.28 * s * sinR, 1.5 * s, sm.z + 0.28 * s * cosR);
      dummy.rotation.set(Math.PI * 0.5, sm.rotY, 0);
      dummy.scale.set(0.055 * s, 0.24 * s, 0.055 * s);
      dummy.updateMatrix();
      snowNoseRef.current?.setMatrixAt(smBodyIdx / 3 - 1, dummy.matrix);

      dummy.position.set(sm.x, 1.84 * s, sm.z);
      dummy.rotation.set(0, sm.rotY, 0);
      dummy.scale.set(0.22 * s, 0.3 * s, 0.22 * s);
      dummy.updateMatrix();
      snowHatRef.current?.setMatrixAt(smBodyIdx / 3 - 1, dummy.matrix);
    });
    [snowBodyRef, snowNoseRef, snowHatRef].forEach((ref) => {
      if (ref.current) {
        ref.current.instanceMatrix.needsUpdate = true;
        ref.current.computeBoundingSphere();
      }
    });

    // --- FENCES ---
    data.fences.forEach((f, i) => {
      dummy.position.set(f.x, 0.48, f.z);
      dummy.rotation.set(0, f.rotY, 0);
      dummy.scale.set(f.length, 0.92, 0.14);
      dummy.updateMatrix();
      fenceRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (fenceRef.current) {
      fenceRef.current.instanceMatrix.needsUpdate = true;
      fenceRef.current.computeBoundingSphere();
    }

    // --- VILLAGERS ---
    data.villagers.forEach((v, i) => {
      const s = v.scale;
      dummy.position.set(v.x, 0.62 * s, v.z);
      dummy.rotation.set(0, v.rotY, 0);
      dummy.scale.set(0.36 * s, 1.24 * s, 0.32 * s);
      dummy.updateMatrix();
      villagerBodyRef.current?.setMatrixAt(i, dummy.matrix);
      tmpColor.set(v.coatColor);
      villagerBodyRef.current?.setColorAt(i, tmpColor);

      dummy.position.set(v.x, 1.38 * s, v.z);
      dummy.scale.setScalar(0.22 * s);
      dummy.updateMatrix();
      villagerHeadRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(v.x, 1.56 * s, v.z);
      dummy.scale.set(0.22 * s, 0.22 * s, 0.22 * s);
      dummy.updateMatrix();
      villagerHatRef.current?.setMatrixAt(i, dummy.matrix);
      tmpColor.set(v.hatColor);
      villagerHatRef.current?.setColorAt(i, tmpColor);
    });
    [villagerBodyRef, villagerHeadRef, villagerHatRef].forEach((ref) => {
      if (ref.current) {
        ref.current.instanceMatrix.needsUpdate = true;
        if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
        ref.current.computeBoundingSphere();
      }
    });

    // --- FAIRY LIGHT BULBS ---
    let faIdx = 0;
    let fbIdx = 0;
    data.fairyBulbs.forEach((b) => {
      dummy.position.set(b.x, b.y, b.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(0.14);
      dummy.updateMatrix();
      if (b.group === 0) {
        fairyARef.current?.setMatrixAt(faIdx++, dummy.matrix);
      } else {
        fairyBRef.current?.setMatrixAt(fbIdx++, dummy.matrix);
      }
    });
    if (fairyARef.current) {
      fairyARef.current.instanceMatrix.needsUpdate = true;
      fairyARef.current.computeBoundingSphere();
    }
    if (fairyBRef.current) {
      fairyBRef.current.instanceMatrix.needsUpdate = true;
      fairyBRef.current.computeBoundingSphere();
    }
  }, [data]);

  // Gentle animated motion: twinkling lights, rising chimney smoke, light snowfall
  useFrame(({ clock }, rawDelta) => {
    if (!visible || useGameStore.getState().isPaused) return;

    const delta = Math.min(rawDelta, 0.05);
    const t = clock.getElapsedTime();
    const dummy = dummyRef.current;

    // 1. Twinkling fairy lights & Christmas tree stars
    assets.fairyMatA.emissiveIntensity = 1.25 + 0.65 * Math.sin(t * 2.8);
    assets.fairyMatB.emissiveIntensity = 1.15 + 0.65 * Math.sin(t * 3.1 + 2.1);
    assets.starMat.emissiveIntensity = 1.55 + 0.45 * Math.sin(t * 2.2);

    // 2. Rising chimney smoke puffs (3 puffs per chimney, drifting & expanding gently)
    const smokeMesh = smokeRef.current;
    if (smokeMesh && data.smokeOrigins.length > 0) {
      let sIdx = 0;
      for (let i = 0; i < data.smokeOrigins.length; i++) {
        const origin = data.smokeOrigins[i];
        for (let p = 0; p < 3; p++) {
          const cycle = (t * origin.speed + origin.phase + p * 0.333) % 1;
          const rise = cycle * 4.4;
          const puffScale = 0.28 + cycle * 0.72;
          dummy.position.set(
            origin.x + origin.driftX * cycle * 2.1 + Math.sin(t * 0.9 + i + p) * 0.2,
            origin.y + rise,
            origin.z + Math.cos(t * 0.7 + i) * 0.18
          );
          dummy.rotation.set(0, 0, 0);
          dummy.scale.setScalar(puffScale);
          dummy.updateMatrix();
          smokeMesh.setMatrixAt(sIdx++, dummy.matrix);
        }
      }
      smokeMesh.instanceMatrix.needsUpdate = true;
    }

    // 3. Light gentle ambient snowfall (yields smoothly during heavy SnowstormHazard)
    const snowMesh = lightSnowRef.current;
    if (snowMesh) {
      const fade = 1 - Math.min(1, flightRef.snowIntensity * 1.1);
      assets.lightSnowMat.opacity = 0.72 * fade;
      snowMesh.visible = fade > 0.05;

      if (snowMesh.visible) {
        const sx = flightRef.position.x;
        const sy = flightRef.position.y;
        const sz = flightRef.position.z;

        for (let i = 0; i < LIGHT_SNOW_COUNT; i++) {
          const f = lightFlakes[i];
          f.oy -= f.speedY * delta;
          f.ox += Math.sin(t * 1.15 + f.phase) * 0.65 * delta;

          if (f.oy < -SNOW_BOX_H * 0.5) f.oy += SNOW_BOX_H;
          if (f.ox < -SNOW_BOX_W * 0.5) f.ox += SNOW_BOX_W;
          else if (f.ox > SNOW_BOX_W * 0.5) f.ox -= SNOW_BOX_W;

          dummy.position.set(sx + f.ox, Math.max(0.2, sy + f.oy), sz + f.oz);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.setScalar(f.size);
          dummy.updateMatrix();
          snowMesh.setMatrixAt(i, dummy.matrix);
        }
        snowMesh.instanceMatrix.needsUpdate = true;
      }
    }
  });

  return (
    <group name="christmas-neighbourhood" visible={visible}>
      {/* === ROW 1: HIGH-DETAIL VILLAGE === */}
      {counts.r1 > 0 && (
        <>
          <instancedMesh
            ref={r1WallsRef}
            args={[undefined, undefined, counts.r1]}
            frustumCulled={false}
            receiveShadow
          >
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color="#ffffff" roughness={0.86} />
          </instancedMesh>
          <instancedMesh
            ref={r1RoofsRef}
            args={[assets.roofGeo, undefined, counts.r1]}
            frustumCulled={false}
          >
            <meshStandardMaterial color="#ffffff" roughness={0.82} />
          </instancedMesh>
          <instancedMesh
            ref={r1SnowCapsRef}
            args={[assets.roofGeo, assets.snowMat, counts.r1]}
            frustumCulled={false}
          />
          <instancedMesh
            ref={r1DoorsRef}
            args={[undefined, undefined, counts.r1]}
            frustumCulled={false}
          >
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color="#ffffff" roughness={0.8} />
          </instancedMesh>
          <instancedMesh
            ref={r1WreathsRef}
            args={[undefined, undefined, counts.r1]}
            material={assets.wreathMat}
            frustumCulled={false}
          >
            <torusGeometry args={[0.24, 0.065, 6, 12]} />
          </instancedMesh>
          <instancedMesh
            ref={r1BowsRef}
            args={[undefined, undefined, counts.r1]}
            material={assets.bowMat}
            frustumCulled={false}
          >
            <boxGeometry args={[0.16, 0.1, 0.08]} />
          </instancedMesh>
        </>
      )}

      {counts.r1Chimneys > 0 && (
        <instancedMesh
          ref={r1ChimneysRef}
          args={[undefined, undefined, counts.r1Chimneys]}
          frustumCulled={false}
        >
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#754138" roughness={0.92} />
        </instancedMesh>
      )}

      {counts.r1Windows > 0 && (
        <instancedMesh
          ref={r1WindowsRef}
          args={[undefined, undefined, counts.r1Windows]}
          material={assets.windowMat}
          frustumCulled={false}
        >
          <boxGeometry args={[1, 1, 1]} />
        </instancedMesh>
      )}

      {counts.r1RedAwnings > 0 && (
        <instancedMesh
          ref={r1RedAwningsRef}
          args={[undefined, undefined, counts.r1RedAwnings]}
          material={assets.redAwningMat}
          frustumCulled={false}
        >
          <boxGeometry args={[1, 1, 1]} />
        </instancedMesh>
      )}

      {counts.r1GreenAwnings > 0 && (
        <instancedMesh
          ref={r1GreenAwningsRef}
          args={[undefined, undefined, counts.r1GreenAwnings]}
          material={assets.greenAwningMat}
          frustumCulled={false}
        >
          <boxGeometry args={[1, 1, 1]} />
        </instancedMesh>
      )}

      {counts.r1Clocks > 0 && (
        <instancedMesh
          ref={r1ClockFacesRef}
          args={[undefined, undefined, counts.r1Clocks]}
          material={assets.clockMat}
          frustumCulled={false}
        >
          <circleGeometry args={[0.72, 16]} />
        </instancedMesh>
      )}

      {/* === ROW 2 & ROW 3: LOD SILHOUETTE VILLAGE === */}
      {counts.lodAll > 0 && (
        <>
          <instancedMesh
            ref={lodWallsRef}
            args={[undefined, undefined, counts.lodAll]}
            frustumCulled={false}
          >
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color="#ffffff" roughness={0.9} />
          </instancedMesh>
          <instancedMesh
            ref={lodRoofsRef}
            args={[assets.roofGeo, undefined, counts.lodAll]}
            frustumCulled={false}
          >
            <meshStandardMaterial color="#ffffff" roughness={0.86} />
          </instancedMesh>
          <instancedMesh
            ref={lodSnowRef}
            args={[assets.roofGeo, assets.snowMat, counts.lodAll]}
            frustumCulled={false}
          />
          {counts.lodWindows > 0 && (
            <instancedMesh
              ref={lodWindowsRef}
              args={[undefined, undefined, counts.lodWindows]}
              material={assets.windowMat}
              frustumCulled={false}
            >
              <boxGeometry args={[1, 1, 1]} />
            </instancedMesh>
          )}
        </>
      )}

      {/* === CHRISTMAS TREES === */}
      {counts.trees > 0 && (
        <>
          <instancedMesh
            ref={treeTrunkRef}
            args={[undefined, undefined, counts.trees]}
            material={assets.woodMat}
            frustumCulled={false}
          >
            <cylinderGeometry args={[0.45, 0.55, 1, 6]} />
          </instancedMesh>
          <instancedMesh
            ref={treeTier1Ref}
            args={[undefined, undefined, counts.trees]}
            material={assets.pineMat}
            frustumCulled={false}
          >
            <coneGeometry args={[1, 1, 7]} />
          </instancedMesh>
          <instancedMesh
            ref={treeTier2Ref}
            args={[undefined, undefined, counts.trees]}
            material={assets.pineMat}
            frustumCulled={false}
          >
            <coneGeometry args={[1, 1, 7]} />
          </instancedMesh>
          <instancedMesh
            ref={treeTier3Ref}
            args={[undefined, undefined, counts.trees]}
            material={assets.pineMat}
            frustumCulled={false}
          >
            <coneGeometry args={[1, 1, 7]} />
          </instancedMesh>
          {counts.decoratedTrees > 0 && (
            <instancedMesh
              ref={treeStarsRef}
              args={[undefined, undefined, counts.decoratedTrees]}
              material={assets.starMat}
              frustumCulled={false}
            >
              <octahedronGeometry args={[1, 0]} />
            </instancedMesh>
          )}
          {counts.baubles > 0 && (
            <instancedMesh
              ref={treeBaublesRef}
              args={[undefined, undefined, counts.baubles]}
              frustumCulled={false}
            >
              <sphereGeometry args={[1, 6, 6]} />
              <meshStandardMaterial
                color="#ffffff"
                emissive="#ffddaa"
                emissiveIntensity={0.65}
                roughness={0.25}
              />
            </instancedMesh>
          )}
        </>
      )}

      {/* === FAR PINES (LOW DETAIL) === */}
      {counts.farPines > 0 && (
        <instancedMesh
          ref={farPinesRef}
          args={[undefined, undefined, counts.farPines]}
          material={assets.pineMat}
          frustumCulled={false}
        >
          <coneGeometry args={[1, 1, 6]} />
        </instancedMesh>
      )}

      {/* === MARKET STALLS === */}
      {counts.stalls > 0 && (
        <>
          <instancedMesh
            ref={stallBaseRef}
            args={[undefined, undefined, counts.stalls]}
            material={assets.woodMat}
            frustumCulled={false}
          >
            <boxGeometry args={[1, 1, 1]} />
          </instancedMesh>
          <instancedMesh
            ref={stallRoofRef}
            args={[undefined, undefined, counts.stalls]}
            frustumCulled={false}
          >
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color="#ffffff" roughness={0.72} />
          </instancedMesh>
          <instancedMesh
            ref={stallGoodsRef}
            args={[undefined, undefined, counts.stalls]}
            material={assets.windowMat}
            frustumCulled={false}
          >
            <boxGeometry args={[1, 1, 1]} />
          </instancedMesh>
        </>
      )}

      {/* === LAMP POSTS & FAIRY LIGHTS === */}
      {counts.lamps > 0 && (
        <>
          <instancedMesh
            ref={lampPoleRef}
            args={[undefined, undefined, counts.lamps]}
            material={assets.ironMat}
            frustumCulled={false}
          >
            <cylinderGeometry args={[1, 1.3, 1, 6]} />
          </instancedMesh>
          <instancedMesh
            ref={lampGlobeRef}
            args={[undefined, undefined, counts.lamps]}
            material={assets.lampGlobeMat}
            frustumCulled={false}
          >
            <sphereGeometry args={[1, 8, 8]} />
          </instancedMesh>
        </>
      )}
      {counts.fairyA > 0 && (
        <instancedMesh
          ref={fairyARef}
          args={[undefined, undefined, counts.fairyA]}
          material={assets.fairyMatA}
          frustumCulled={false}
        >
          <sphereGeometry args={[1, 6, 6]} />
        </instancedMesh>
      )}
      {counts.fairyB > 0 && (
        <instancedMesh
          ref={fairyBRef}
          args={[undefined, undefined, counts.fairyB]}
          material={assets.fairyMatB}
          frustumCulled={false}
        >
          <sphereGeometry args={[1, 6, 6]} />
        </instancedMesh>
      )}

      {/* === SNOWMEN === */}
      {counts.snowmen > 0 && (
        <>
          <instancedMesh
            ref={snowBodyRef}
            args={[undefined, undefined, counts.snowmen * 3]}
            material={assets.snowMat}
            frustumCulled={false}
          >
            <sphereGeometry args={[1, 8, 8]} />
          </instancedMesh>
          <instancedMesh
            ref={snowNoseRef}
            args={[undefined, undefined, counts.snowmen]}
            frustumCulled={false}
          >
            <coneGeometry args={[1, 1, 5]} />
            <meshStandardMaterial color="#eb7b2d" roughness={0.75} />
          </instancedMesh>
          <instancedMesh
            ref={snowHatRef}
            args={[undefined, undefined, counts.snowmen]}
            material={assets.ironMat}
            frustumCulled={false}
          >
            <cylinderGeometry args={[0.9, 1.15, 1, 7]} />
          </instancedMesh>
        </>
      )}

      {/* === WOODEN FENCES === */}
      {counts.fences > 0 && (
        <instancedMesh
          ref={fenceRef}
          args={[undefined, undefined, counts.fences]}
          material={assets.woodMat}
          frustumCulled={false}
        >
          <boxGeometry args={[1, 1, 1]} />
        </instancedMesh>
      )}

      {/* === SMALL VILLAGERS === */}
      {counts.villagers > 0 && (
        <>
          <instancedMesh
            ref={villagerBodyRef}
            args={[undefined, undefined, counts.villagers]}
            frustumCulled={false}
          >
            <coneGeometry args={[0.9, 1, 7]} />
            <meshStandardMaterial color="#ffffff" roughness={0.82} />
          </instancedMesh>
          <instancedMesh
            ref={villagerHeadRef}
            args={[undefined, undefined, counts.villagers]}
            frustumCulled={false}
          >
            <sphereGeometry args={[1, 7, 7]} />
            <meshStandardMaterial color="#f0c8a8" roughness={0.8} />
          </instancedMesh>
          <instancedMesh
            ref={villagerHatRef}
            args={[undefined, undefined, counts.villagers]}
            frustumCulled={false}
          >
            <coneGeometry args={[1, 1, 6]} />
            <meshStandardMaterial color="#ffffff" roughness={0.78} />
          </instancedMesh>
        </>
      )}

      {/* === ANIMATED CHIMNEY SMOKE === */}
      {counts.smokePuffs > 0 && (
        <instancedMesh
          ref={smokeRef}
          args={[undefined, undefined, counts.smokePuffs]}
          material={assets.smokeMat}
          frustumCulled={false}
        >
          <sphereGeometry args={[1, 7, 6]} />
        </instancedMesh>
      )}

      {/* === LIGHT GENTLE AMBIENT SNOWFALL === */}
      <instancedMesh
        ref={lightSnowRef}
        args={[undefined, undefined, LIGHT_SNOW_COUNT]}
        material={assets.lightSnowMat}
        frustumCulled={false}
        name="light-snowfall"
      >
        <octahedronGeometry args={[1, 0]} />
      </instancedMesh>
    </group>
  );
}
