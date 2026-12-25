export interface RoomObstacle {
  id: string;
  x: number;
  z: number;
  width: number;
  depth: number;
}

export type FurnitureKind =
  | 'sofa'
  | 'coffeeTable'
  | 'bookshelf'
  | 'armchair'
  | 'sideTable'
  | 'ottoman';

export interface FurnitureItem extends RoomObstacle {
  kind: FurnitureKind;
  rotationY: number;
  color: string;
  accentColor: string;
}

export type WallDecorKind = 'wreath' | 'garland' | 'painting' | 'starDecor';

export interface WallDecorItem {
  id: string;
  kind: WallDecorKind;
  x: number;
  y: number;
  z: number;
  rotationY: number;
  color: string;
  accentColor: string;
}

export interface RoomTheme {
  id: string;
  name: string;
  backgroundColor: string;
  wallColor: string;
  sideWallColor: string;
  floorColor: string;
  baseboardColor: string;
  rugOuterColor: string;
  rugInnerColor: string;
  rugX: number;
  rugZ: number;
  rugWidth: number;
  rugDepth: number;
  brickColor: string;
  mantelColor: string;
  treeSkirtColor: string;
  treeTiers: [string, string, string];
  ornamentColors: string[];
  ambientColor: string;
  ambientIntensity: number;
  stockingColors: [string, string, string];
}

export interface RoomLayoutConfig {
  templateId: string;
  seedUsed: number;
  usedFallback: boolean;
  width: number;
  depth: number;
  wallHeight: number;
  playerRadius: number;
  walkSpeed: number;
  spawn: { x: number; z: number; rotationY: number };
  fireplace: RoomObstacle & { interactX: number; interactZ: number; interactRadius: number };
  tree: RoomObstacle & {
    interactRadius: number;
    giftSpot: { x: number; y: number; z: number };
  };
  furniture: FurnitureItem[];
  decor: WallDecorItem[];
  theme: RoomTheme;
  camera: {
    position: [number, number, number];
    lookAt: [number, number, number];
  };
}

export const DEFAULT_ROOM_THEME: RoomTheme = {
  id: 'classic-crimson',
  name: 'Classic Crimson',
  backgroundColor: '#241712',
  wallColor: '#e6d3b8',
  sideWallColor: '#dcc6a8',
  floorColor: '#7a5133',
  baseboardColor: '#4f3320',
  rugOuterColor: '#7d2e2d',
  rugInnerColor: '#a8443e',
  rugX: -0.2,
  rugZ: 0.5,
  rugWidth: 6.4,
  rugDepth: 4.4,
  brickColor: '#8c4438',
  mantelColor: '#52321e',
  treeSkirtColor: '#a81d25',
  treeTiers: ['#1f6339', '#257342', '#2c844c'],
  ornamentColors: ['#ff5252', '#ffd54f', '#5bb8ff', '#fff5dc'],
  ambientColor: '#ffdcb0',
  ambientIntensity: 0.55,
  stockingColors: ['#c6282e', '#297a49', '#c6282e'],
};

/**
 * Guaranteed-reachable safe default room layout (used as fallback if 10
 * random generation attempts fail reachability).
 */
export const ROOM_LAYOUT: RoomLayoutConfig = {
  templateId: DEFAULT_ROOM_THEME.id,
  seedUsed: 0,
  usedFallback: true,
  width: 12.0,
  depth: 9.0,
  wallHeight: 4.5,
  playerRadius: 0.52,
  walkSpeed: 4.6,

  spawn: {
    x: -3.2,
    z: -2.05,
    rotationY: 0,
  },

  fireplace: {
    id: 'fireplace',
    x: -3.2,
    z: -3.75,
    width: 2.9,
    depth: 1.5,
    interactX: -3.2,
    interactZ: -2.35,
    interactRadius: 2.05,
  },

  tree: {
    id: 'christmas-tree',
    x: 3.5,
    z: -2.4,
    width: 2.2,
    depth: 2.2,
    interactRadius: 2.75,
    giftSpot: { x: 2.15, y: 0.25, z: -1.45 },
  },

  furniture: [
    {
      id: 'sofa',
      kind: 'sofa',
      x: -2.4,
      z: 2.75,
      width: 3.1,
      depth: 1.15,
      rotationY: Math.PI,
      color: '#6f2228',
      accentColor: '#e8c48a',
    },
    {
      id: 'coffee-table',
      kind: 'coffeeTable',
      x: -0.2,
      z: 0.95,
      width: 2.1,
      depth: 1.05,
      rotationY: 0,
      color: '#69442a',
      accentColor: '#c9a66b',
    },
    {
      id: 'bookshelf',
      kind: 'bookshelf',
      x: -5.3,
      z: 0.85,
      width: 0.95,
      depth: 2.3,
      rotationY: Math.PI / 2,
      color: '#5a3a24',
      accentColor: '#d9b574',
    },
    {
      id: 'armchair',
      kind: 'armchair',
      x: 4.5,
      z: 1.55,
      width: 1.35,
      depth: 1.35,
      rotationY: -Math.PI * 0.72,
      color: '#2d5742',
      accentColor: '#e8c48a',
    },
  ],

  decor: [
    {
      id: 'main-wreath',
      kind: 'wreath',
      x: 0.25,
      y: 2.95,
      z: -4.3,
      rotationY: 0,
      color: '#256b3c',
      accentColor: '#c9282e',
    },
  ],

  theme: DEFAULT_ROOM_THEME,

  camera: {
    position: [0, 7.2, 10.6],
    lookAt: [0, 1.15, -0.6],
  },
};

/**
 * Resolves circle-vs-AABB collisions against room walls, fireplace, tree, and furniture.
 */
export function resolveRoomCollisions(
  x: number,
  z: number,
  layout: RoomLayoutConfig = ROOM_LAYOUT
): { x: number; z: number } {
  const r = layout.playerRadius;
  const halfW = layout.width * 0.5 - r;
  const halfD = layout.depth * 0.5 - r;

  let px = Math.max(-halfW, Math.min(halfW, x));
  let pz = Math.max(-halfD, Math.min(halfD, z));

  const obstacles: RoomObstacle[] = [layout.fireplace, layout.tree, ...layout.furniture];

  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < obstacles.length; i++) {
      const obs = obstacles[i];
      const oHalfW = obs.width * 0.5;
      const oHalfD = obs.depth * 0.5;

      const closestX = Math.max(obs.x - oHalfW, Math.min(obs.x + oHalfW, px));
      const closestZ = Math.max(obs.z - oHalfD, Math.min(obs.z + oHalfD, pz));

      const dx = px - closestX;
      const dz = pz - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < r * r) {
        if (distSq > 0.000001) {
          const dist = Math.sqrt(distSq);
          const push = r - dist;
          px += (dx / dist) * push;
          pz += (dz / dist) * push;
        } else {
          const penLeft = px - (obs.x - oHalfW);
          const penRight = obs.x + oHalfW - px;
          const penBack = pz - (obs.z - oHalfD);
          const penFront = obs.z + oHalfD - pz;
          const minPen = Math.min(penLeft, penRight, penBack, penFront);
          if (minPen === penLeft) px = obs.x - oHalfW - r;
          else if (minPen === penRight) px = obs.x + oHalfW + r;
          else if (minPen === penBack) pz = obs.z - oHalfD - r;
          else pz = obs.z + oHalfD + r;
        }
      }
    }

    px = Math.max(-halfW, Math.min(halfW, px));
    pz = Math.max(-halfD, Math.min(halfD, pz));
  }

  return { x: px, z: pz };
}
