import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getLevelConfig, type LevelConfig } from '../config/levelConfig';
import { createSeededRandom } from '../config/roomGenerator';
import { flightRef } from '../state/flightRef';
import { useGameStore } from '../store/gameStore';

type BuildingKind = 'cottage' | 'townhouse' | 'bakery' | 'cornerShop' | 'clockTower';
type RoofStyle = 'gable' | 'hip';

interface PlacedBuilding {
  kind: BuildingKind;
  roofStyle: RoofStyle;
  x: number;
  z: number;
  rotY: number;
  width: number;
  depth: number;
  height: number;
  roofHeight: number;
  wallColor: string;
  roofColor: string;
  doorColor: string;
  hasChimney: boolean;
  hasWreath: boolean;
  hasLights: boolean;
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
  isCranberry: boolean;
}

interface PlacedLamp {
  x: number;
  z: number;
}

interface PlacedBench {
  x: number;
  z: number;
  rotY: number;
}

interface PlacedSnowman {
  x: number;
  z: number;
  rotY: number;
}

interface PlacedFence {
  x: number;
  z: number;
  rotY: number;
  length: number;
}

interface PlacedVillager {
  baseX: number;
  baseZ: number;
  rotY: number;
  coatColor: string;
  hatColor: string;
  walkPhase: number;
  dirX: number;
  dirZ: number;
}

interface FairyBulb {
  x: number;
  y: number;
  z: number;
  colorHex: string;
}

interface SmokeOrigin {
  x: number;
  y: number;
  z: number;
  phase: number;
  speed: number;
}

interface OuterHouse {
  x: number;
  z: number;
  rotY: number;
  width: number;
  depth: number;
  height: number;
  roofHeight: number;
  wallColor: string;
  roofColor: string;
}

interface PlazaPad {
  x: number;
  z: number;
  w: number;
  d: number;
}

interface NeighbourhoodData {
  buildings: PlacedBuilding[];
  outerHouses: OuterHouse[];
  trees: PlacedTree[];
  stalls: PlacedStall[];
  lamps: PlacedLamp[];
  benches: PlacedBench[];
  snowmen: PlacedSnowman[];
  fences: PlacedFence[];
  villagers: PlacedVillager[];
  fairyBulbs: FairyBulb[];
  smokeOrigins: SmokeOrigin[];
  plazas: PlazaPad[];
}

// Strict 5 soft festive colours + snow white (all flat matte, zero glow)
const COL_CRANBERRY = '#9e4752';
const COL_FOREST = '#355e4b';
const COL_MUSTARD = '#c9a24b';
const COL_TEAL = '#3b767d';
const COL_CREAM = '#e8e0cf';
const COL_SNOW = '#f0f3f7';
const COL_WINDOW = '#f2dfa2'; // flat solid warm cream-mustard (no emissive/glow)
const COL_FRAME = '#383a42';
const COL_DARK = '#2c2f36';
const COL_WOOD = '#614a3e';
const COL_PLAZA = '#cad3df';

const FESTIVE_WALLS = [COL_CREAM, COL_CRANBERRY, COL_TEAL, COL_FOREST, COL_MUSTARD];
const FESTIVE_ROOFS = [COL_FOREST, COL_TEAL, COL_CRANBERRY];
const FESTIVE_DOORS = [COL_CRANBERRY, COL_FOREST, COL_TEAL, COL_WOOD];
const FESTIVE_BULBS = [COL_CRANBERRY, COL_MUSTARD, COL_TEAL, COL_CREAM];

function isClearOfDeliveryArea(x: number, z: number, halfExtent: number, level: LevelConfig): boolean {
  // Never encroach on flight bounds [-16, 16], finish pillars (±16.2), or lane curbs
  if (Math.abs(x) - halfExtent < 21.0) return false;
  // Leave clear breathing room on both sides of the finish arch
  if (Math.abs(z - level.finishZ) < 10 + halfExtent && Math.abs(x) < 28 + halfExtent) {
    return false;
  }
  // Never block any delivery house, landing zone, or #N number sign
  for (let i = 0; i < level.houses.length; i++) {
    const h = level.houses[i];
    const padX = h.width * 0.5 + halfExtent + 6.0;
    const padZ = h.depth * 0.5 + halfExtent + 5.5;
    if (Math.abs(x - h.x) < padX && Math.abs(z - h.z) < padZ) return false;
  }
  return true;
}

function buildNeighbourhoodLayout(level: LevelConfig): NeighbourhoodData {
  const rng = createSeededRandom(2026 + level.id * 919);

  const buildings: PlacedBuilding[] = [];
  const outerHouses: OuterHouse[] = [];
  const trees: PlacedTree[] = [];
  const stalls: PlacedStall[] = [];
  const lamps: PlacedLamp[] = [];
  const benches: PlacedBench[] = [];
  const snowmen: PlacedSnowman[] = [];
  const fences: PlacedFence[] = [];
  const villagers: PlacedVillager[] = [];
  const fairyBulbs: FairyBulb[] = [];
  const smokeOrigins: SmokeOrigin[] = [];
  const plazas: PlazaPad[] = [];

  const startZ = level.startPosition.z + 6;
  const endZ = level.finishZ - 36;
  const midZ = (level.startPosition.z + level.finishZ) * 0.5;

  // Aligned straight facade lines on both sides of Santa's lane
  const facadeXLeft = -31.5;
  const facadeXRight = 31.5;
  const stepZ = 14.0; // Even, calm street spacing

  // One clear, tidy Town Square on the right side near the middle of the route
  const sqX = 33.0;
  const sqZ = midZ;
  const sqW = 16.0;
  const sqD = 22.0;
  const inSquare = (x: number, z: number, pad = 2.0) =>
    Math.abs(x - sqX) < sqW * 0.5 + pad && Math.abs(z - sqZ) < sqD * 0.5 + pad;

  plazas.push({ x: sqX, z: sqZ, w: sqW, d: sqD });
  // One big centerpiece tree in the Town Square
  trees.push({ x: sqX, z: sqZ, scale: 2.0, decorated: true });
  // Two neat striped market stalls facing the tree
  stalls.push({ x: sqX + 5.2, z: sqZ - 4.4, rotY: -Math.PI * 0.5, isCranberry: true });
  stalls.push({ x: sqX + 5.2, z: sqZ + 4.4, rotY: -Math.PI * 0.5, isCranberry: false });
  // Two neat benches
  benches.push({ x: sqX - 4.8, z: sqZ - 3.6, rotY: Math.PI * 0.5 });
  benches.push({ x: sqX - 4.8, z: sqZ + 3.6, rotY: Math.PI * 0.5 });
  // Four square lamp posts
  lamps.push({ x: sqX - 6.6, z: sqZ - 9.2 });
  lamps.push({ x: sqX - 6.6, z: sqZ + 9.2 });
  lamps.push({ x: sqX + 6.6, z: sqZ - 9.2 });
  lamps.push({ x: sqX + 6.6, z: sqZ + 9.2 });
  // One snowman & four calm villagers
  snowmen.push({ x: sqX - 3.2, z: sqZ + 7.6, rotY: -Math.PI * 0.5 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.55;
    villagers.push({
      baseX: sqX + Math.cos(a) * 4.2,
      baseZ: sqZ + Math.sin(a) * 4.8,
      rotY: -a,
      coatColor: FESTIVE_WALLS[(i + 1) % FESTIVE_WALLS.length],
      hatColor: i % 2 === 0 ? COL_SNOW : COL_MUSTARD,
      walkPhase: i * 1.4,
      dirX: -Math.sin(a),
      dirZ: Math.cos(a),
    });
  }

  // Straight even rows along both sides — fronts strictly aligned!
  const kindOrder: BuildingKind[] = ['cottage', 'townhouse', 'bakery', 'cornerShop', 'cottage', 'townhouse'];
  let clockPlaced = false;

  for (const side of [-1, 1] as const) {
    const facadeX = side === -1 ? facadeXLeft : facadeXRight;
    const rotY = side === -1 ? Math.PI * 0.5 : -Math.PI * 0.5;
    let slotIdx = 0;

    for (let z = startZ; z >= endZ; z -= stepZ) {
      // Skip Town Square slot on the right side
      if (side === 1 && inSquare(facadeX, z, 3.0)) {
        slotIdx++;
        continue;
      }

      // Place one landmark clock tower on the left side across from the Town Square
      const isClock = side === -1 && !clockPlaced && Math.abs(z - midZ) <= stepZ * 0.6;
      const kind: BuildingKind = isClock
        ? 'clockTower'
        : kindOrder[(slotIdx + (side === 1 ? 2 : 0)) % kindOrder.length];
      if (isClock) clockPlaced = true;

      let width = 5.4;
      let depth = 5.0;
      let height = 3.8;
      let roofHeight = 2.2;
      let roofStyle: RoofStyle = slotIdx % 3 === 0 ? 'hip' : 'gable';
      let wallColor = FESTIVE_WALLS[(slotIdx + (side === 1 ? 1 : 0)) % FESTIVE_WALLS.length];
      let roofColor = FESTIVE_ROOFS[(slotIdx + (side === 1 ? 2 : 0)) % FESTIVE_ROOFS.length];

      if (kind === 'cottage') {
        width = 5.6;
        depth = 4.8;
        height = 3.3;
        roofHeight = 2.2;
      } else if (kind === 'townhouse') {
        width = 4.6;
        depth = 5.0;
        height = 6.2;
        roofHeight = 2.3;
        roofStyle = 'gable';
      } else if (kind === 'bakery') {
        width = 6.0;
        depth = 5.2;
        height = 4.4;
        roofHeight = 2.1;
        wallColor = COL_CREAM;
        roofColor = COL_CRANBERRY;
        roofStyle = 'hip';
      } else if (kind === 'cornerShop') {
        width = 5.6;
        depth = 5.0;
        height = 4.6;
        roofHeight = 2.1;
        wallColor = COL_CREAM;
        roofColor = COL_TEAL;
        roofStyle = 'hip';
      } else if (kind === 'clockTower') {
        width = 4.6;
        depth = 4.6;
        height = 9.4;
        roofHeight = 4.0;
        wallColor = COL_CREAM;
        roofColor = COL_FOREST;
        roofStyle = 'hip';
      }

      // Align front facade cleanly along facadeX (house front is at local +depth/2)
      const x = facadeX + side * (depth * 0.5);

      if (isClearOfDeliveryArea(x, z, Math.max(width, depth) * 0.5, level)) {
        const hasChimney = kind !== 'clockTower' && slotIdx % 2 === 0;
        const hasWreath = kind !== 'clockTower';
        const hasLights = kind !== 'clockTower' && slotIdx % 2 === 1;

        buildings.push({
          kind,
          roofStyle,
          x,
          z,
          rotY,
          width,
          depth,
          height,
          roofHeight,
          wallColor,
          roofColor,
          doorColor: FESTIVE_DOORS[slotIdx % FESTIVE_DOORS.length],
          hasChimney,
          hasWreath,
          hasLights,
        });

        if (hasChimney && smokeOrigins.length < 12) {
          const cosR = Math.cos(rotY);
          const sinR = Math.sin(rotY);
          const cx = width * 0.28;
          smokeOrigins.push({
            x: x + cx * cosR,
            y: height + roofHeight + 0.9,
            z: z - cx * sinR,
            phase: rng() * 10,
            speed: 0.22,
          });
        }

        // At most ONE neat string of solid flat-colour lights along the front eave
        if (hasLights) {
          const cosR = Math.cos(rotY);
          const sinR = Math.sin(rotY);
          const count = 5;
          for (let k = 0; k < count; k++) {
            const lx = -width * 0.36 + (k / (count - 1)) * width * 0.72;
            const lz = depth * 0.5 + 0.14;
            const sag = Math.sin((k / (count - 1)) * Math.PI) * 0.22;
            fairyBulbs.push({
              x: x + lx * cosR + lz * sinR,
              y: height - 0.14 - sag,
              z: z - lx * sinR + lz * cosR,
              colorHex: FESTIVE_BULBS[(k + slotIdx) % FESTIVE_BULBS.length],
            });
          }
        }

        // At most ONE tidy yard item per house, aligned neatly in front of the facade line
        const yardX = facadeX - side * 2.8;
        if (isClearOfDeliveryArea(yardX, z, 1.0, level)) {
          const yardChoice = slotIdx % 4;
          if (yardChoice === 0) {
            trees.push({ x: yardX, z, scale: 1.05, decorated: false });
          } else if (yardChoice === 1) {
            fences.push({ x: yardX + side * 0.8, z, rotY: Math.PI * 0.5, length: 4.8 });
          } else if (yardChoice === 2) {
            snowmen.push({ x: yardX, z, rotY });
          } else {
            lamps.push({ x: yardX + side * 0.4, z });
          }
        }
      }

      slotIdx++;
    }
  }

  // Calm, sparse second row aligned neatly behind the main street (zero clutter)
  for (const side of [-1, 1] as const) {
    let idx = 0;
    for (let z = startZ - 7; z >= endZ + 4; z -= stepZ * 2) {
      const x = side * 52.0;
      if (idx % 3 !== 2) {
        outerHouses.push({
          x,
          z,
          rotY: side === -1 ? Math.PI * 0.5 : -Math.PI * 0.5,
          width: 5.4,
          depth: 4.8,
          height: idx % 2 === 0 ? 3.8 : 5.4,
          roofHeight: 2.3,
          wallColor: FESTIVE_WALLS[(idx + (side === 1 ? 2 : 0)) % FESTIVE_WALLS.length],
          roofColor: FESTIVE_ROOFS[idx % FESTIVE_ROOFS.length],
        });
      } else {
        trees.push({ x, z, scale: 1.15, decorated: false });
      }
      idx++;
    }
  }

  return {
    buildings,
    outerHouses,
    trees,
    stalls,
    lamps,
    benches,
    snowmen,
    fences,
    villagers,
    fairyBulbs,
    smokeOrigins,
    plazas,
  };
}

/**
 * Clean pitched gable roof geometry (extruded along Z, base flush at y = 0).
 */
function createGableRoofGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.56, 0);
  shape.lineTo(0.56, 0);
  shape.lineTo(0, 1);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 1.08, bevelEnabled: false });
  geo.translate(0, 0, -0.54);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Clean pyramid/hip roof geometry (base flush at y = 0).
 */
function createHipRoofGeometry(): THREE.ConeGeometry {
  const geo = new THREE.ConeGeometry(0.8, 1, 4);
  geo.rotateY(Math.PI * 0.25);
  geo.translate(0, 0.5, 0);
  return geo;
}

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

function createClockFaceTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = COL_CREAM;
    ctx.beginPath();
    ctx.arc(64, 64, 58, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = COL_DARK;
    ctx.lineWidth = 8;
    ctx.stroke();

    ctx.fillStyle = COL_DARK;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(64 + Math.cos(a) * 44, 64 + Math.sin(a) * 44, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = COL_DARK;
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

export function Neighbourhood({ visible = true }: { visible?: boolean }) {
  const currentLevelId = useGameStore((s) => s.currentLevelId);
  const level = getLevelConfig(currentLevelId);

  const data = useMemo(() => buildNeighbourhoodLayout(level), [level]);

  // Flat matte materials — zero emissive, zero bloom, zero glow/halos
  const assets = useMemo(() => {
    const gableRoofGeo = createGableRoofGeometry();
    const hipRoofGeo = createHipRoofGeometry();
    const cranberryStripeTex = createStripeTexture(COL_CRANBERRY, COL_CREAM);
    const tealStripeTex = createStripeTexture(COL_TEAL, COL_CREAM);
    const clockTex = createClockFaceTexture();

    const matteWallMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.94,
      metalness: 0.0,
    });
    const snowMat = new THREE.MeshStandardMaterial({
      color: COL_SNOW,
      roughness: 0.96,
      metalness: 0.0,
    });
    const plazaMat = new THREE.MeshStandardMaterial({
      color: COL_PLAZA,
      roughness: 0.95,
      metalness: 0.0,
    });
    const windowMat = new THREE.MeshBasicMaterial({ color: COL_WINDOW });
    const frameMat = new THREE.MeshBasicMaterial({ color: COL_FRAME });
    const darkMat = new THREE.MeshStandardMaterial({ color: COL_DARK, roughness: 0.9 });
    const woodMat = new THREE.MeshStandardMaterial({ color: COL_WOOD, roughness: 0.92 });
    const forestMat = new THREE.MeshStandardMaterial({ color: COL_FOREST, roughness: 0.94 });
    const cranberryMat = new THREE.MeshStandardMaterial({ color: COL_CRANBERRY, roughness: 0.9 });
    const mustardMat = new THREE.MeshBasicMaterial({ color: COL_MUSTARD });
    const bulbMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    const lampCapMat = new THREE.MeshBasicMaterial({ color: COL_CREAM });
    const cranberryAwningMat = new THREE.MeshStandardMaterial({
      map: cranberryStripeTex,
      roughness: 0.92,
    });
    const tealAwningMat = new THREE.MeshStandardMaterial({
      map: tealStripeTex,
      roughness: 0.92,
    });
    const clockMat = new THREE.MeshBasicMaterial({ map: clockTex });
    const smokeMat = new THREE.MeshBasicMaterial({
      color: COL_SNOW,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });

    return {
      gableRoofGeo,
      hipRoofGeo,
      cranberryStripeTex,
      tealStripeTex,
      clockTex,
      matteWallMat,
      snowMat,
      plazaMat,
      windowMat,
      frameMat,
      darkMat,
      woodMat,
      forestMat,
      cranberryMat,
      mustardMat,
      bulbMat,
      lampCapMat,
      cranberryAwningMat,
      tealAwningMat,
      clockMat,
      smokeMat,
    };
  }, []);

  useEffect(() => {
    return () => {
      assets.gableRoofGeo.dispose();
      assets.hipRoofGeo.dispose();
      assets.cranberryStripeTex.dispose();
      assets.tealStripeTex.dispose();
      assets.clockTex.dispose();
      assets.matteWallMat.dispose();
      assets.snowMat.dispose();
      assets.plazaMat.dispose();
      assets.windowMat.dispose();
      assets.frameMat.dispose();
      assets.darkMat.dispose();
      assets.woodMat.dispose();
      assets.forestMat.dispose();
      assets.cranberryMat.dispose();
      assets.mustardMat.dispose();
      assets.bulbMat.dispose();
      assets.lampCapMat.dispose();
      assets.cranberryAwningMat.dispose();
      assets.tealAwningMat.dispose();
      assets.clockMat.dispose();
      assets.smokeMat.dispose();
    };
  }, [assets]);

  const counts = useMemo(() => {
    let gableCount = 0;
    let hipCount = 0;
    let chimneys = 0;
    let wreaths = 0;
    let windows = 0;
    let cranberryAwnings = 0;
    let tealAwnings = 0;
    let clocks = 0;

    for (const b of data.buildings) {
      if (b.roofStyle === 'gable') gableCount++;
      else hipCount++;
      if (b.hasChimney) chimneys++;
      if (b.hasWreath) wreaths++;
      if (b.kind === 'bakery') cranberryAwnings++;
      if (b.kind === 'cornerShop') tealAwnings++;
      if (b.kind === 'clockTower') clocks += 2;
      windows +=
        b.kind === 'townhouse'
          ? 4
          : b.kind === 'bakery' || b.kind === 'cornerShop'
            ? 3
            : b.kind === 'clockTower'
              ? 1
              : 2;
    }

    const decoratedTrees = data.trees.filter((t) => t.decorated).length;
    const cranberryStalls = data.stalls.filter((s) => s.isCranberry).length;
    const tealStalls = data.stalls.length - cranberryStalls;

    return {
      buildings: data.buildings.length,
      gableCount,
      hipCount,
      chimneys,
      wreaths,
      windows,
      cranberryAwnings,
      tealAwnings,
      clocks,
      outer: data.outerHouses.length,
      trees: data.trees.length,
      decoratedTrees,
      baubles: decoratedTrees * 6,
      stalls: data.stalls.length,
      cranberryStalls,
      tealStalls,
      lamps: data.lamps.length,
      benches: data.benches.length,
      snowmen: data.snowmen.length,
      fences: data.fences.length,
      villagers: data.villagers.length,
      bulbs: data.fairyBulbs.length,
      smokePuffs: data.smokeOrigins.length * 2,
      plazas: data.plazas.length,
    };
  }, [data]);

  // Refs
  const plazaRef = useRef<THREE.InstancedMesh>(null);
  const wallRef = useRef<THREE.InstancedMesh>(null);
  const gableRoofRef = useRef<THREE.InstancedMesh>(null);
  const gableSnowRef = useRef<THREE.InstancedMesh>(null);
  const hipRoofRef = useRef<THREE.InstancedMesh>(null);
  const hipSnowRef = useRef<THREE.InstancedMesh>(null);
  const chimneyRef = useRef<THREE.InstancedMesh>(null);
  const doorRef = useRef<THREE.InstancedMesh>(null);
  const wreathRef = useRef<THREE.InstancedMesh>(null);
  const bowRef = useRef<THREE.InstancedMesh>(null);
  const winFrameRef = useRef<THREE.InstancedMesh>(null);
  const winRef = useRef<THREE.InstancedMesh>(null);
  const cranberryAwningRef = useRef<THREE.InstancedMesh>(null);
  const tealAwningRef = useRef<THREE.InstancedMesh>(null);
  const clockRef = useRef<THREE.InstancedMesh>(null);

  const outerWallRef = useRef<THREE.InstancedMesh>(null);
  const outerRoofRef = useRef<THREE.InstancedMesh>(null);
  const outerSnowRef = useRef<THREE.InstancedMesh>(null);
  const outerWinRef = useRef<THREE.InstancedMesh>(null);

  const treeTrunkRef = useRef<THREE.InstancedMesh>(null);
  const treeTier1Ref = useRef<THREE.InstancedMesh>(null);
  const treeTier2Ref = useRef<THREE.InstancedMesh>(null);
  const treeTier3Ref = useRef<THREE.InstancedMesh>(null);
  const treeStarRef = useRef<THREE.InstancedMesh>(null);
  const treeBaubleRef = useRef<THREE.InstancedMesh>(null);

  const stallBaseRef = useRef<THREE.InstancedMesh>(null);
  const stallCranberryRef = useRef<THREE.InstancedMesh>(null);
  const stallTealRef = useRef<THREE.InstancedMesh>(null);

  const lampPoleRef = useRef<THREE.InstancedMesh>(null);
  const lampHeadRef = useRef<THREE.InstancedMesh>(null);

  const benchSeatRef = useRef<THREE.InstancedMesh>(null);
  const benchBackRef = useRef<THREE.InstancedMesh>(null);

  const snowBodyRef = useRef<THREE.InstancedMesh>(null);
  const snowNoseRef = useRef<THREE.InstancedMesh>(null);
  const snowHatRef = useRef<THREE.InstancedMesh>(null);

  const fenceRef = useRef<THREE.InstancedMesh>(null);
  const bulbRef = useRef<THREE.InstancedMesh>(null);

  const villagerBodyRef = useRef<THREE.InstancedMesh>(null);
  const villagerHeadRef = useRef<THREE.InstancedMesh>(null);
  const villagerHatRef = useRef<THREE.InstancedMesh>(null);

  const smokeRef = useRef<THREE.InstancedMesh>(null);
  const dummyRef = useRef(new THREE.Object3D());

  useEffect(() => {
    const dummy = new THREE.Object3D();
    dummy.rotation.order = 'YXZ';
    const tmpColor = new THREE.Color();
    const tmpVec = new THREE.Vector3();

    // Town Square plaza flush at ground
    data.plazas.forEach((p, i) => {
      dummy.position.set(p.x, 0.03, p.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(p.w, 0.06, p.d);
      dummy.updateMatrix();
      plazaRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (plazaRef.current) {
      plazaRef.current.instanceMatrix.needsUpdate = true;
      plazaRef.current.computeBoundingSphere();
    }

    // Main street buildings
    let gIdx = 0;
    let hIdx = 0;
    let chIdx = 0;
    let wrIdx = 0;
    let wIdx = 0;
    let caIdx = 0;
    let taIdx = 0;
    let clIdx = 0;

    data.buildings.forEach((b, i) => {
      const cosR = Math.cos(b.rotY);
      const sinR = Math.sin(b.rotY);
      const toW = (lx: number, ly: number, lz: number) => {
        tmpVec.set(b.x + lx * cosR + lz * sinR, ly, b.z - lx * sinR + lz * cosR);
        return tmpVec;
      };

      // Walls flush at y = 0
      dummy.position.set(b.x, b.height * 0.5, b.z);
      dummy.rotation.set(0, b.rotY, 0);
      dummy.scale.set(b.width, b.height, b.depth);
      dummy.updateMatrix();
      wallRef.current?.setMatrixAt(i, dummy.matrix);
      tmpColor.set(b.wallColor);
      wallRef.current?.setColorAt(i, tmpColor);

      // Roof flush on top of wall
      if (b.roofStyle === 'gable') {
        dummy.position.set(b.x, b.height, b.z);
        dummy.scale.set(b.width, b.roofHeight, b.depth);
        dummy.updateMatrix();
        gableRoofRef.current?.setMatrixAt(gIdx, dummy.matrix);
        tmpColor.set(b.roofColor);
        gableRoofRef.current?.setColorAt(gIdx, tmpColor);

        dummy.position.set(b.x, b.height + 0.14, b.z);
        dummy.scale.set(b.width * 1.02, b.roofHeight * 0.9, b.depth * 1.01);
        dummy.updateMatrix();
        gableSnowRef.current?.setMatrixAt(gIdx, dummy.matrix);
        gIdx++;
      } else {
        dummy.position.set(b.x, b.height, b.z);
        dummy.scale.set(b.width * 1.04, b.roofHeight, b.depth * 1.04);
        dummy.updateMatrix();
        hipRoofRef.current?.setMatrixAt(hIdx, dummy.matrix);
        tmpColor.set(b.roofColor);
        hipRoofRef.current?.setColorAt(hIdx, tmpColor);

        dummy.position.set(b.x, b.height + b.roofHeight * 0.44, b.z);
        dummy.scale.set(b.width * 0.62, b.roofHeight * 0.58, b.depth * 0.62);
        dummy.updateMatrix();
        hipSnowRef.current?.setMatrixAt(hIdx, dummy.matrix);
        hIdx++;
      }

      // Door flush at ground
      dummy.position.copy(toW(0, 0.95, b.depth * 0.5 + 0.04));
      dummy.scale.set(1.0, 1.9, 0.08);
      dummy.updateMatrix();
      doorRef.current?.setMatrixAt(i, dummy.matrix);
      tmpColor.set(b.doorColor);
      doorRef.current?.setColorAt(i, tmpColor);

      if (b.hasWreath) {
        dummy.position.copy(toW(0, 1.38, b.depth * 0.5 + 0.12));
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        wreathRef.current?.setMatrixAt(wrIdx, dummy.matrix);

        dummy.position.copy(toW(0, 1.6, b.depth * 0.5 + 0.14));
        dummy.updateMatrix();
        bowRef.current?.setMatrixAt(wrIdx, dummy.matrix);
        wrIdx++;
      }

      if (b.hasChimney) {
        dummy.position.copy(toW(b.width * 0.28, b.height + b.roofHeight * 0.55, 0));
        dummy.scale.set(0.62, 1.5, 0.62);
        dummy.updateMatrix();
        chimneyRef.current?.setMatrixAt(chIdx++, dummy.matrix);
      }

      if (b.kind === 'bakery') {
        dummy.position.copy(toW(0, 2.35, b.depth * 0.5 + 0.6));
        dummy.rotation.set(0.28, b.rotY, 0);
        dummy.scale.set(b.width * 0.86, 0.12, 1.25);
        dummy.updateMatrix();
        cranberryAwningRef.current?.setMatrixAt(caIdx++, dummy.matrix);
        dummy.rotation.set(0, b.rotY, 0);
      } else if (b.kind === 'cornerShop') {
        dummy.position.copy(toW(0, 2.35, b.depth * 0.5 + 0.6));
        dummy.rotation.set(0.28, b.rotY, 0);
        dummy.scale.set(b.width * 0.84, 0.12, 1.22);
        dummy.updateMatrix();
        tealAwningRef.current?.setMatrixAt(taIdx++, dummy.matrix);
        dummy.rotation.set(0, b.rotY, 0);
      }

      if (b.kind === 'clockTower') {
        dummy.position.copy(toW(0, b.height - 1.5, b.depth * 0.5 + 0.08));
        dummy.rotation.set(0, b.rotY, 0);
        dummy.scale.set(1.12, 1.12, 1);
        dummy.updateMatrix();
        clockRef.current?.setMatrixAt(clIdx++, dummy.matrix);

        dummy.position.copy(toW(b.width * 0.5 + 0.08, b.height - 1.5, 0));
        dummy.rotation.set(0, b.rotY + Math.PI * 0.5, 0);
        dummy.scale.set(1.02, 1.02, 1);
        dummy.updateMatrix();
        clockRef.current?.setMatrixAt(clIdx++, dummy.matrix);
        dummy.rotation.set(0, b.rotY, 0);
      }

      const addWin = (lx: number, ly: number, sw: number, sh: number) => {
        dummy.position.copy(toW(lx, ly, b.depth * 0.5 + 0.04));
        dummy.scale.set(sw + 0.16, sh + 0.16, 0.06);
        dummy.updateMatrix();
        winFrameRef.current?.setMatrixAt(wIdx, dummy.matrix);

        dummy.position.copy(toW(lx, ly, b.depth * 0.5 + 0.075));
        dummy.scale.set(sw, sh, 0.04);
        dummy.updateMatrix();
        winRef.current?.setMatrixAt(wIdx, dummy.matrix);
        wIdx++;
      };

      if (b.kind === 'townhouse') {
        for (const rowY of [b.height * 0.42, b.height * 0.76]) {
          addWin(-b.width * 0.25, rowY, 0.85, 1.1);
          addWin(b.width * 0.25, rowY, 0.85, 1.1);
        }
      } else if (b.kind === 'bakery' || b.kind === 'cornerShop') {
        addWin(-b.width * 0.25, 1.32, b.width * 0.32, 1.3);
        addWin(b.width * 0.25, 1.32, b.width * 0.32, 1.3);
        addWin(0, b.height * 0.74, 1.2, 1.05);
      } else if (b.kind === 'clockTower') {
        addWin(0, b.height * 0.46, 0.88, 1.4);
      } else {
        addWin(-b.width * 0.26, b.height * 0.56, 0.96, 0.92);
        addWin(b.width * 0.26, b.height * 0.56, 0.96, 0.92);
      }
    });

    [
      wallRef,
      gableRoofRef,
      gableSnowRef,
      hipRoofRef,
      hipSnowRef,
      chimneyRef,
      doorRef,
      wreathRef,
      bowRef,
      winFrameRef,
      winRef,
      cranberryAwningRef,
      tealAwningRef,
      clockRef,
    ].forEach((ref) => {
      if (ref.current) {
        ref.current.instanceMatrix.needsUpdate = true;
        if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
        ref.current.computeBoundingSphere();
      }
    });

    // Sparse outer row
    data.outerHouses.forEach((b, i) => {
      dummy.position.set(b.x, b.height * 0.5, b.z);
      dummy.rotation.set(0, b.rotY, 0);
      dummy.scale.set(b.width, b.height, b.depth);
      dummy.updateMatrix();
      outerWallRef.current?.setMatrixAt(i, dummy.matrix);
      tmpColor.set(b.wallColor);
      outerWallRef.current?.setColorAt(i, tmpColor);

      dummy.position.set(b.x, b.height, b.z);
      dummy.scale.set(b.width * 1.02, b.roofHeight, b.depth * 1.02);
      dummy.updateMatrix();
      outerRoofRef.current?.setMatrixAt(i, dummy.matrix);
      tmpColor.set(b.roofColor);
      outerRoofRef.current?.setColorAt(i, tmpColor);

      dummy.position.set(b.x, b.height + b.roofHeight * 0.44, b.z);
      dummy.scale.set(b.width * 0.6, b.roofHeight * 0.58, b.depth * 0.6);
      dummy.updateMatrix();
      outerSnowRef.current?.setMatrixAt(i, dummy.matrix);

      const sinR = Math.sin(b.rotY);
      const cosR = Math.cos(b.rotY);
      dummy.position.set(
        b.x + (b.depth * 0.5 + 0.06) * sinR,
        b.height * 0.58,
        b.z + (b.depth * 0.5 + 0.06) * cosR
      );
      dummy.scale.set(b.width * 0.4, 0.78, 0.06);
      dummy.updateMatrix();
      outerWinRef.current?.setMatrixAt(i, dummy.matrix);
    });
    [outerWallRef, outerRoofRef, outerSnowRef, outerWinRef].forEach((ref) => {
      if (ref.current) {
        ref.current.instanceMatrix.needsUpdate = true;
        if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
        ref.current.computeBoundingSphere();
      }
    });

    // Trees (consistent calm proportions, trunks flush at y = 0)
    let starIdx = 0;
    let baubleIdx = 0;
    const baubleColors = [COL_CRANBERRY, COL_MUSTARD, COL_TEAL, COL_CREAM];
    data.trees.forEach((t, i) => {
      const s = t.scale;
      dummy.rotation.set(0, 0, 0);

      dummy.position.set(t.x, 0.48 * s, t.z);
      dummy.scale.set(0.32 * s, 0.96 * s, 0.32 * s);
      dummy.updateMatrix();
      treeTrunkRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, 1.7 * s, t.z);
      dummy.scale.set(1.45 * s, 1.8 * s, 1.45 * s);
      dummy.updateMatrix();
      treeTier1Ref.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, 2.8 * s, t.z);
      dummy.scale.set(1.1 * s, 1.55 * s, 1.1 * s);
      dummy.updateMatrix();
      treeTier2Ref.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, 3.8 * s, t.z);
      dummy.scale.set(0.74 * s, 1.25 * s, 0.74 * s);
      dummy.updateMatrix();
      treeTier3Ref.current?.setMatrixAt(i, dummy.matrix);

      if (t.decorated) {
        dummy.position.set(t.x, 4.55 * s, t.z);
        dummy.scale.setScalar(0.24 * s);
        dummy.updateMatrix();
        treeStarRef.current?.setMatrixAt(starIdx++, dummy.matrix);

        for (let b = 0; b < 6; b++) {
          const angle = (b / 6) * Math.PI * 2;
          const r = b < 3 ? 0.92 * s : 0.6 * s;
          const by = b < 3 ? 1.7 * s : 2.8 * s;
          dummy.position.set(t.x + Math.cos(angle) * r, by, t.z + Math.sin(angle) * r);
          dummy.scale.setScalar(0.12 * s);
          dummy.updateMatrix();
          treeBaubleRef.current?.setMatrixAt(baubleIdx, dummy.matrix);
          tmpColor.set(baubleColors[b % baubleColors.length]);
          treeBaubleRef.current?.setColorAt(baubleIdx, tmpColor);
          baubleIdx++;
        }
      }
    });
    [treeTrunkRef, treeTier1Ref, treeTier2Ref, treeTier3Ref, treeStarRef, treeBaubleRef].forEach(
      (ref) => {
        if (ref.current) {
          ref.current.instanceMatrix.needsUpdate = true;
          if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
          ref.current.computeBoundingSphere();
        }
      }
    );

    // Market stalls flush at ground
    let csIdx = 0;
    let tsIdx = 0;
    data.stalls.forEach((st, i) => {
      dummy.position.set(st.x, 0.85, st.z);
      dummy.rotation.set(0, st.rotY, 0);
      dummy.scale.set(3.0, 1.7, 1.7);
      dummy.updateMatrix();
      stallBaseRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(st.x, 2.28, st.z);
      dummy.rotation.set(0.22, st.rotY, 0);
      dummy.scale.set(3.4, 0.18, 2.2);
      dummy.updateMatrix();
      if (st.isCranberry) stallCranberryRef.current?.setMatrixAt(csIdx++, dummy.matrix);
      else stallTealRef.current?.setMatrixAt(tsIdx++, dummy.matrix);
    });
    [stallBaseRef, stallCranberryRef, stallTealRef].forEach((ref) => {
      if (ref.current) {
        ref.current.instanceMatrix.needsUpdate = true;
        ref.current.computeBoundingSphere();
      }
    });

    // Lamp posts flush at ground
    data.lamps.forEach((l, i) => {
      dummy.position.set(l.x, 1.85, l.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(0.13, 3.7, 0.13);
      dummy.updateMatrix();
      lampPoleRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(l.x, 3.82, l.z);
      dummy.scale.setScalar(0.24);
      dummy.updateMatrix();
      lampHeadRef.current?.setMatrixAt(i, dummy.matrix);
    });
    [lampPoleRef, lampHeadRef].forEach((ref) => {
      if (ref.current) {
        ref.current.instanceMatrix.needsUpdate = true;
        ref.current.computeBoundingSphere();
      }
    });

    // Benches flush at ground
    data.benches.forEach((bn, i) => {
      const cosR = Math.cos(bn.rotY);
      const sinR = Math.sin(bn.rotY);

      dummy.position.set(bn.x, 0.42, bn.z);
      dummy.rotation.set(0, bn.rotY, 0);
      dummy.scale.set(1.8, 0.14, 0.58);
      dummy.updateMatrix();
      benchSeatRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(bn.x - 0.24 * sinR, 0.78, bn.z - 0.24 * cosR);
      dummy.scale.set(1.8, 0.44, 0.12);
      dummy.updateMatrix();
      benchBackRef.current?.setMatrixAt(i, dummy.matrix);
    });
    [benchSeatRef, benchBackRef].forEach((ref) => {
      if (ref.current) {
        ref.current.instanceMatrix.needsUpdate = true;
        ref.current.computeBoundingSphere();
      }
    });

    // Snowmen flush at ground
    let smIdx = 0;
    data.snowmen.forEach((sm, i) => {
      const cosR = Math.cos(sm.rotY);
      const sinR = Math.sin(sm.rotY);
      const parts: Array<[number, number]> = [
        [0.42, 0.44],
        [0.98, 0.32],
        [1.42, 0.22],
      ];
      for (const [y, r] of parts) {
        dummy.position.set(sm.x, y, sm.z);
        dummy.rotation.set(0, sm.rotY, 0);
        dummy.scale.setScalar(r);
        dummy.updateMatrix();
        snowBodyRef.current?.setMatrixAt(smIdx++, dummy.matrix);
      }

      dummy.position.set(sm.x + 0.26 * sinR, 1.42, sm.z + 0.26 * cosR);
      dummy.rotation.set(Math.PI * 0.5, sm.rotY, 0);
      dummy.scale.set(0.05, 0.22, 0.05);
      dummy.updateMatrix();
      snowNoseRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(sm.x, 1.72, sm.z);
      dummy.rotation.set(0, sm.rotY, 0);
      dummy.scale.set(0.2, 0.28, 0.2);
      dummy.updateMatrix();
      snowHatRef.current?.setMatrixAt(i, dummy.matrix);
    });
    [snowBodyRef, snowNoseRef, snowHatRef].forEach((ref) => {
      if (ref.current) {
        ref.current.instanceMatrix.needsUpdate = true;
        ref.current.computeBoundingSphere();
      }
    });

    // Fences flush at ground
    data.fences.forEach((f, i) => {
      dummy.position.set(f.x, 0.42, f.z);
      dummy.rotation.set(0, f.rotY, 0);
      dummy.scale.set(f.length, 0.84, 0.14);
      dummy.updateMatrix();
      fenceRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (fenceRef.current) {
      fenceRef.current.instanceMatrix.needsUpdate = true;
      fenceRef.current.computeBoundingSphere();
    }

    // Simple solid flat-colour fairy light bulbs (no glow)
    data.fairyBulbs.forEach((b, i) => {
      dummy.position.set(b.x, b.y, b.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(0.11);
      dummy.updateMatrix();
      bulbRef.current?.setMatrixAt(i, dummy.matrix);
      tmpColor.set(b.colorHex);
      bulbRef.current?.setColorAt(i, tmpColor);
    });
    if (bulbRef.current) {
      bulbRef.current.instanceMatrix.needsUpdate = true;
      if (bulbRef.current.instanceColor) bulbRef.current.instanceColor.needsUpdate = true;
      bulbRef.current.computeBoundingSphere();
    }

    // Villager festive matte colours
    data.villagers.forEach((v, i) => {
      tmpColor.set(v.coatColor);
      villagerBodyRef.current?.setColorAt(i, tmpColor);
      tmpColor.set(v.hatColor);
      villagerHatRef.current?.setColorAt(i, tmpColor);
    });
    [villagerBodyRef, villagerHatRef].forEach((ref) => {
      if (ref.current?.instanceColor) ref.current.instanceColor.needsUpdate = true;
    });
  }, [data]);

  // Subtle calm motion only: chimney smoke & gentle villager stroll (zero allocations)
  useFrame(({ clock }) => {
    if (!visible || useGameStore.getState().isPaused) return;
    void flightRef.elapsed;

    const t = clock.getElapsedTime();
    const dummy = dummyRef.current;

    // Gentle villager movement in the Town Square
    if (data.villagers.length > 0 && villagerBodyRef.current) {
      for (let i = 0; i < data.villagers.length; i++) {
        const v = data.villagers[i];
        const step = Math.sin(t * 0.8 + v.walkPhase) * 0.45;
        const vx = v.baseX + v.dirX * step;
        const vz = v.baseZ + v.dirZ * step;

        dummy.position.set(vx, 0.56, vz);
        dummy.rotation.set(0, v.rotY, 0);
        dummy.scale.set(0.32, 1.12, 0.3);
        dummy.updateMatrix();
        villagerBodyRef.current.setMatrixAt(i, dummy.matrix);

        dummy.position.set(vx, 1.24, vz);
        dummy.scale.setScalar(0.2);
        dummy.updateMatrix();
        villagerHeadRef.current?.setMatrixAt(i, dummy.matrix);

        dummy.position.set(vx, 1.42, vz);
        dummy.scale.set(0.2, 0.2, 0.2);
        dummy.updateMatrix();
        villagerHatRef.current?.setMatrixAt(i, dummy.matrix);
      }
      villagerBodyRef.current.instanceMatrix.needsUpdate = true;
      if (villagerHeadRef.current) villagerHeadRef.current.instanceMatrix.needsUpdate = true;
      if (villagerHatRef.current) villagerHatRef.current.instanceMatrix.needsUpdate = true;
    }

    // Soft chimney smoke puffs
    const smokeMesh = smokeRef.current;
    if (smokeMesh && data.smokeOrigins.length > 0) {
      let sIdx = 0;
      for (let i = 0; i < data.smokeOrigins.length; i++) {
        const origin = data.smokeOrigins[i];
        for (let p = 0; p < 2; p++) {
          const cycle = (t * origin.speed + origin.phase + p * 0.5) % 1;
          dummy.position.set(
            origin.x + Math.sin(t * 0.5 + i + p) * 0.22,
            origin.y + cycle * 3.6,
            origin.z
          );
          dummy.rotation.set(0, 0, 0);
          dummy.scale.setScalar(0.25 + cycle * 0.55);
          dummy.updateMatrix();
          smokeMesh.setMatrixAt(sIdx++, dummy.matrix);
        }
      }
      smokeMesh.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group name="christmas-neighbourhood" visible={visible}>
      {/* === TOWN SQUARE PLAZA === */}
      {counts.plazas > 0 && (
        <instancedMesh
          ref={plazaRef}
          args={[undefined, undefined, counts.plazas]}
          material={assets.plazaMat}
          frustumCulled={false}
          receiveShadow
        >
          <boxGeometry args={[1, 1, 1]} />
        </instancedMesh>
      )}

      {/* === ALIGNED MAIN STREET BUILDINGS === */}
      {counts.buildings > 0 && (
        <>
          <instancedMesh
            ref={wallRef}
            args={[undefined, undefined, counts.buildings]}
            material={assets.matteWallMat}
            frustumCulled={false}
            receiveShadow
          >
            <boxGeometry args={[1, 1, 1]} />
          </instancedMesh>
          <instancedMesh
            ref={doorRef}
            args={[undefined, undefined, counts.buildings]}
            material={assets.matteWallMat}
            frustumCulled={false}
          >
            <boxGeometry args={[1, 1, 1]} />
          </instancedMesh>
        </>
      )}

      {counts.gableCount > 0 && (
        <>
          <instancedMesh
            ref={gableRoofRef}
            args={[assets.gableRoofGeo, assets.matteWallMat, counts.gableCount]}
            frustumCulled={false}
          />
          <instancedMesh
            ref={gableSnowRef}
            args={[assets.gableRoofGeo, assets.snowMat, counts.gableCount]}
            frustumCulled={false}
          />
        </>
      )}

      {counts.hipCount > 0 && (
        <>
          <instancedMesh
            ref={hipRoofRef}
            args={[assets.hipRoofGeo, assets.matteWallMat, counts.hipCount]}
            frustumCulled={false}
          />
          <instancedMesh
            ref={hipSnowRef}
            args={[assets.hipRoofGeo, assets.snowMat, counts.hipCount]}
            frustumCulled={false}
          />
        </>
      )}

      {counts.chimneys > 0 && (
        <instancedMesh
          ref={chimneyRef}
          args={[undefined, undefined, counts.chimneys]}
          material={assets.cranberryMat}
          frustumCulled={false}
        >
          <boxGeometry args={[1, 1, 1]} />
        </instancedMesh>
      )}

      {counts.wreaths > 0 && (
        <>
          <instancedMesh
            ref={wreathRef}
            args={[undefined, undefined, counts.wreaths]}
            material={assets.forestMat}
            frustumCulled={false}
          >
            <torusGeometry args={[0.24, 0.06, 6, 12]} />
          </instancedMesh>
          <instancedMesh
            ref={bowRef}
            args={[undefined, undefined, counts.wreaths]}
            material={assets.cranberryMat}
            frustumCulled={false}
          >
            <boxGeometry args={[0.16, 0.1, 0.07]} />
          </instancedMesh>
        </>
      )}

      {counts.windows > 0 && (
        <>
          <instancedMesh
            ref={winFrameRef}
            args={[undefined, undefined, counts.windows]}
            material={assets.frameMat}
            frustumCulled={false}
          >
            <boxGeometry args={[1, 1, 1]} />
          </instancedMesh>
          <instancedMesh
            ref={winRef}
            args={[undefined, undefined, counts.windows]}
            material={assets.windowMat}
            frustumCulled={false}
          >
            <boxGeometry args={[1, 1, 1]} />
          </instancedMesh>
        </>
      )}

      {counts.cranberryAwnings > 0 && (
        <instancedMesh
          ref={cranberryAwningRef}
          args={[undefined, undefined, counts.cranberryAwnings]}
          material={assets.cranberryAwningMat}
          frustumCulled={false}
        >
          <boxGeometry args={[1, 1, 1]} />
        </instancedMesh>
      )}

      {counts.tealAwnings > 0 && (
        <instancedMesh
          ref={tealAwningRef}
          args={[undefined, undefined, counts.tealAwnings]}
          material={assets.tealAwningMat}
          frustumCulled={false}
        >
          <boxGeometry args={[1, 1, 1]} />
        </instancedMesh>
      )}

      {counts.clocks > 0 && (
        <instancedMesh
          ref={clockRef}
          args={[undefined, undefined, counts.clocks]}
          material={assets.clockMat}
          frustumCulled={false}
        >
          <circleGeometry args={[0.7, 16]} />
        </instancedMesh>
      )}

      {/* === SPARSE OUTER ROW === */}
      {counts.outer > 0 && (
        <>
          <instancedMesh
            ref={outerWallRef}
            args={[undefined, undefined, counts.outer]}
            material={assets.matteWallMat}
            frustumCulled={false}
          >
            <boxGeometry args={[1, 1, 1]} />
          </instancedMesh>
          <instancedMesh
            ref={outerRoofRef}
            args={[assets.hipRoofGeo, assets.matteWallMat, counts.outer]}
            frustumCulled={false}
          />
          <instancedMesh
            ref={outerSnowRef}
            args={[assets.hipRoofGeo, assets.snowMat, counts.outer]}
            frustumCulled={false}
          />
          <instancedMesh
            ref={outerWinRef}
            args={[undefined, undefined, counts.outer]}
            material={assets.windowMat}
            frustumCulled={false}
          >
            <boxGeometry args={[1, 1, 1]} />
          </instancedMesh>
        </>
      )}

      {/* === TREES === */}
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
            material={assets.forestMat}
            frustumCulled={false}
          >
            <coneGeometry args={[1, 1, 7]} />
          </instancedMesh>
          <instancedMesh
            ref={treeTier2Ref}
            args={[undefined, undefined, counts.trees]}
            material={assets.forestMat}
            frustumCulled={false}
          >
            <coneGeometry args={[1, 1, 7]} />
          </instancedMesh>
          <instancedMesh
            ref={treeTier3Ref}
            args={[undefined, undefined, counts.trees]}
            material={assets.forestMat}
            frustumCulled={false}
          >
            <coneGeometry args={[1, 1, 7]} />
          </instancedMesh>
          {counts.decoratedTrees > 0 && (
            <>
              <instancedMesh
                ref={treeStarRef}
                args={[undefined, undefined, counts.decoratedTrees]}
                material={assets.mustardMat}
                frustumCulled={false}
              >
                <octahedronGeometry args={[1, 0]} />
              </instancedMesh>
              <instancedMesh
                ref={treeBaubleRef}
                args={[undefined, undefined, counts.baubles]}
                material={assets.bulbMat}
                frustumCulled={false}
              >
                <sphereGeometry args={[1, 6, 6]} />
              </instancedMesh>
            </>
          )}
        </>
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
          {counts.cranberryStalls > 0 && (
            <instancedMesh
              ref={stallCranberryRef}
              args={[undefined, undefined, counts.cranberryStalls]}
              material={assets.cranberryAwningMat}
              frustumCulled={false}
            >
              <boxGeometry args={[1, 1, 1]} />
            </instancedMesh>
          )}
          {counts.tealStalls > 0 && (
            <instancedMesh
              ref={stallTealRef}
              args={[undefined, undefined, counts.tealStalls]}
              material={assets.tealAwningMat}
              frustumCulled={false}
            >
              <boxGeometry args={[1, 1, 1]} />
            </instancedMesh>
          )}
        </>
      )}

      {/* === LAMP POSTS === */}
      {counts.lamps > 0 && (
        <>
          <instancedMesh
            ref={lampPoleRef}
            args={[undefined, undefined, counts.lamps]}
            material={assets.darkMat}
            frustumCulled={false}
          >
            <cylinderGeometry args={[1, 1.3, 1, 6]} />
          </instancedMesh>
          <instancedMesh
            ref={lampHeadRef}
            args={[undefined, undefined, counts.lamps]}
            material={assets.lampCapMat}
            frustumCulled={false}
          >
            <sphereGeometry args={[1, 8, 8]} />
          </instancedMesh>
        </>
      )}

      {/* === SOLID FLAT-COLOUR FAIRY LIGHTS === */}
      {counts.bulbs > 0 && (
        <instancedMesh
          ref={bulbRef}
          args={[undefined, undefined, counts.bulbs]}
          material={assets.bulbMat}
          frustumCulled={false}
        >
          <sphereGeometry args={[1, 6, 6]} />
        </instancedMesh>
      )}

      {/* === BENCHES === */}
      {counts.benches > 0 && (
        <>
          <instancedMesh
            ref={benchSeatRef}
            args={[undefined, undefined, counts.benches]}
            material={assets.woodMat}
            frustumCulled={false}
          >
            <boxGeometry args={[1, 1, 1]} />
          </instancedMesh>
          <instancedMesh
            ref={benchBackRef}
            args={[undefined, undefined, counts.benches]}
            material={assets.woodMat}
            frustumCulled={false}
          >
            <boxGeometry args={[1, 1, 1]} />
          </instancedMesh>
        </>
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
            material={assets.mustardMat}
            frustumCulled={false}
          >
            <coneGeometry args={[1, 1, 5]} />
          </instancedMesh>
          <instancedMesh
            ref={snowHatRef}
            args={[undefined, undefined, counts.snowmen]}
            material={assets.darkMat}
            frustumCulled={false}
          >
            <cylinderGeometry args={[0.9, 1.15, 1, 7]} />
          </instancedMesh>
        </>
      )}

      {/* === FENCES === */}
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

      {/* === VILLAGERS === */}
      {counts.villagers > 0 && (
        <>
          <instancedMesh
            ref={villagerBodyRef}
            args={[undefined, undefined, counts.villagers]}
            material={assets.matteWallMat}
            frustumCulled={false}
          >
            <coneGeometry args={[0.9, 1, 7]} />
          </instancedMesh>
          <instancedMesh
            ref={villagerHeadRef}
            args={[undefined, undefined, counts.villagers]}
            frustumCulled={false}
          >
            <sphereGeometry args={[1, 7, 7]} />
            <meshStandardMaterial color="#e8c2a4" roughness={0.9} />
          </instancedMesh>
          <instancedMesh
            ref={villagerHatRef}
            args={[undefined, undefined, counts.villagers]}
            material={assets.matteWallMat}
            frustumCulled={false}
          >
            <coneGeometry args={[1, 1, 6]} />
          </instancedMesh>
        </>
      )}

      {/* === CHIMNEY SMOKE === */}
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
    </group>
  );
}
