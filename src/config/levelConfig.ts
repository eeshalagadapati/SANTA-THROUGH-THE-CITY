import houseNumberSets from '../data/houseNumbers.json';

export type HouseStyle = 'classic' | 'gable' | 'tudor';
export type GiftShape = 'cube' | 'tall' | 'wide' | 'cylinder';
export type LevelId = 1 | 2 | 3;

export interface EnvironmentTheme {
  id: string;
  name: string;
  skyColor: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  snowGroundColor: string;
  laneColor: string;
  snowbankColor: string;
  moonColor: string;
  moonHaloColor: string;
  ambientColor: string;
  ambientIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  dirLightColor: string;
  dirLightIntensity: number;
  rimLightColor: string;
}

export interface HousePlacement {
  id: string;
  houseNumber: number;
  residentName: string;
  giftWrapColor: string;
  giftRibbonColor: string;
  giftShape: GiftShape;
  style: HouseStyle;
  x: number;
  z: number;
  width: number;
  depth: number;
  wallHeight: number;
  roofHeight: number;
  deckY: number;
  landingZ: number;
  chimneyOffsetX: number;
  chimneyOffsetZ: number;
  chimneyHeight: number;
  wallColor: string;
  roofColor: string;
  doorColor: string;
  rotationY: number;
}

export interface FlightBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface MovementConfig {
  forwardSpeed: number;
  maxLateralSpeed: number;
  maxVerticalSpeed: number;
  acceleration: number;
  damping: number;
  maxRoll: number;
  maxPitch: number;
  maxYaw: number;
  tiltSmoothing: number;
}

export interface SleighClearance {
  halfWidth: number;
  halfDepth: number;
  roofMargin: number;
  lookAheadZ: number;
}

export interface LandingConfig {
  zoneStartAheadZ: number;
  zoneEndOffsetZ: number;
  zoneHalfWidth: number;
  runnerRestOffsetY: number;
  deckRestOffsetZ: number;
  minLandingDuration: number;
  maxLandingDuration: number;
  takeoffDuration: number;
  takeoffDistanceZ: number;
  missPassOffsetZ: number;
}

export interface CameraConfig {
  offsetX: number;
  offsetY: number;
  offsetZ: number;
  lookAheadZ: number;
  followSmoothing: number;
  lookSmoothing: number;
}

export interface LevelHazardSettings {
  birdsEnabled: boolean;
  snowEnabled: boolean;
  birdChance: number;
  snowChance: number;
  minGapBetweenStormsSeconds: number;
}

export interface LevelConfig {
  id: LevelId;
  name: string;
  description: string;
  layoutKind: 'straight' | 'zigzag' | 'winding';
  houseCount: number;
  houseSpacing: number;
  firstHouseZ: number;
  finishBuffer: number;
  /** Which gaps (index i = gap leading into house i) are planned 8s bird gaps. */
  birdGaps: boolean[];
  startPosition: { x: number; y: number; z: number };
  finishZ: number;
  totalDistance: number;
  bounds: FlightBounds;
  movement: MovementConfig;
  clearance: SleighClearance;
  landing: LandingConfig;
  camera: CameraConfig;
  hazards: LevelHazardSettings;
  theme: EnvironmentTheme;
  houses: HousePlacement[];
}

// Keep the exact calm forward flight speed from Phase 1
export const FORWARD_SPEED = 12.8;
// Non-bird gaps: 5 seconds (64 units). Bird gaps: 8 seconds (102.4 units).
const NORMAL_GAP_DISTANCE = FORWARD_SPEED * 5;
const BIRD_GAP_DISTANCE = FORWARD_SPEED * 8;
const HOUSE_SPACING = NORMAL_GAP_DISTANCE;
const DECK_REST_OFFSET_Z = 2.2;
const START_Z = 0;

const RESIDENT_NAMES = ['Maya', 'Leo', 'Chloe', 'Arjun', 'Nora', 'Sam', 'Tessa', 'Owen'];
const GIFT_WRAP_COLORS = [
  '#d9434f',
  '#2a9d63',
  '#3b78d4',
  '#e5a92a',
  '#8b57c7',
  '#e07038',
  '#2d9c9b',
  '#c94d85',
];
const GIFT_RIBBON_COLORS = [
  '#ffd86b',
  '#f5f7ff',
  '#ffe180',
  '#c9282e',
  '#f7f7fb',
  '#fff4d2',
];
const GIFT_SHAPES: GiftShape[] = ['cube', 'tall', 'wide', 'cylinder'];
const HOUSE_STYLES: HouseStyle[] = ['classic', 'gable', 'tudor'];

const WALL_PALETTES: Record<LevelId, string[]> = {
  1: ['#d9c7ad', '#c8d2de', '#d2b4a1', '#dcd5c6'],
  2: ['#c3d6d9', '#d2dce0', '#b8cdd4', '#d8d9ce', '#c7d3c9', '#d4ccd6'],
  3: ['#d4c2d9', '#c9bdd4', '#ded0c1', '#c7c2d6', '#d6c1c8', '#c0ced9', '#d4c9be', '#cbbcd6'],
};

const ROOF_PALETTES: Record<LevelId, string[]> = {
  1: ['#463b3c', '#3b4658', '#4f3d39', '#434b55'],
  2: ['#2e4752', '#354b5e', '#344c47', '#3f4b57'],
  3: ['#4a354d', '#3e334f', '#523b42', '#3c4057'],
};

const DOOR_PALETTE = ['#7a3b2e', '#344c63', '#5f432b', '#70292f'];

const SHARED_MOVEMENT: MovementConfig = {
  forwardSpeed: FORWARD_SPEED,
  maxLateralSpeed: 12.5,
  maxVerticalSpeed: 9,
  acceleration: 6.5,
  damping: 5.5,
  maxRoll: 0.34,
  maxPitch: 0.22,
  maxYaw: 0.14,
  tiltSmoothing: 7.5,
};

const SHARED_BOUNDS: FlightBounds = {
  minX: -16,
  maxX: 16,
  minY: 4.2,
  maxY: 20,
};

const SHARED_CLEARANCE: SleighClearance = {
  halfWidth: 2.1,
  halfDepth: 6.4,
  roofMargin: 1.85,
  lookAheadZ: 7.0,
};

const SHARED_LANDING: LandingConfig = {
  zoneStartAheadZ: 36,
  zoneEndOffsetZ: 4.0,
  zoneHalfWidth: 10.5,
  runnerRestOffsetY: 0.88,
  deckRestOffsetZ: DECK_REST_OFFSET_Z,
  minLandingDuration: 1.8,
  maxLandingDuration: 3.4,
  takeoffDuration: 2.65,
  takeoffDistanceZ: 17.0,
  missPassOffsetZ: 8.0,
};

const SHARED_CAMERA: CameraConfig = {
  offsetX: 0,
  offsetY: 4.3,
  offsetZ: 12.5,
  lookAheadZ: 11,
  followSmoothing: 6.0,
  lookSmoothing: 8.0,
};

function buildHouses(
  levelId: LevelId,
  xPositions: number[],
  birdGaps: boolean[]
): HousePlacement[] {
  const width = 10.4;
  const depth = 13.0;
  const wallHeight = 4.8;
  const roofHeight = 0.5;
  const deckY = wallHeight + roofHeight;
  const walls = WALL_PALETTES[levelId];
  const roofs = ROOF_PALETTES[levelId];

  let currentZ = START_Z;
  return xPositions.map((x, i) => {
    const gapDist = birdGaps[i] ? BIRD_GAP_DISTANCE : NORMAL_GAP_DISTANCE;
    currentZ -= gapDist;
    const z = currentZ;
    return {
      id: `l${levelId}-house-${i + 1}`,
      houseNumber: i + 1,
      residentName: RESIDENT_NAMES[i % RESIDENT_NAMES.length],
      giftWrapColor: GIFT_WRAP_COLORS[i % GIFT_WRAP_COLORS.length],
      giftRibbonColor: GIFT_RIBBON_COLORS[i % GIFT_RIBBON_COLORS.length],
      giftShape: GIFT_SHAPES[(i + levelId - 1) % GIFT_SHAPES.length],
      style: HOUSE_STYLES[(i + levelId - 1) % HOUSE_STYLES.length],
      x,
      z,
      width,
      depth,
      wallHeight,
      roofHeight,
      deckY,
      landingZ: z + DECK_REST_OFFSET_Z,
      // Chimney sits cleanly to the side-rear so landing deck stays clear
      chimneyOffsetX: width * 0.36,
      chimneyOffsetZ: depth * 0.28,
      chimneyHeight: 1.55,
      wallColor: walls[i % walls.length],
      roofColor: roofs[i % roofs.length],
      doorColor: DOOR_PALETTE[i % DOOR_PALETTE.length],
      rotationY: 0,
    };
  });
}

function createLevel(config: {
  id: LevelId;
  name: string;
  description: string;
  layoutKind: 'straight' | 'zigzag' | 'winding';
  xPositions: number[];
  birdGaps: boolean[];
  finishBuffer: number;
  hazards: LevelHazardSettings;
  theme: EnvironmentTheme;
}): LevelConfig {
  const houses = buildHouses(config.id, config.xPositions, config.birdGaps);
  const firstHouseZ = houses[0]?.z ?? -NORMAL_GAP_DISTANCE;
  const lastHouseZ = houses[houses.length - 1]?.z ?? firstHouseZ;
  const finishZ = lastHouseZ - config.finishBuffer;

  return {
    id: config.id,
    name: config.name,
    description: config.description,
    layoutKind: config.layoutKind,
    houseCount: config.xPositions.length,
    houseSpacing: HOUSE_SPACING,
    firstHouseZ,
    finishBuffer: config.finishBuffer,
    birdGaps: config.birdGaps,
    startPosition: { x: 0, y: 12.2, z: START_Z },
    finishZ,
    totalDistance: START_Z - finishZ,
    bounds: SHARED_BOUNDS,
    movement: SHARED_MOVEMENT,
    clearance: SHARED_CLEARANCE,
    landing: SHARED_LANDING,
    camera: SHARED_CAMERA,
    hazards: config.hazards,
    theme: config.theme,
    houses,
  };
}

export const LEVELS: Record<LevelId, LevelConfig> = {
  1: createLevel({
    id: 1,
    name: 'Moonlit Lane',
    description: 'Straight row · 4 houses · Birds only',
    layoutKind: 'straight',
    xPositions: [0, 0, 0, 0],
    // Guaranteed bird in every second gap starting with the first (8s bird gaps, 5s others)
    birdGaps: [true, false, true, false],
    finishBuffer: 64,
    hazards: {
      birdsEnabled: true,
      snowEnabled: false,
      birdChance: 1.0,
      snowChance: 0,
      minGapBetweenStormsSeconds: 18,
    },
    theme: {
      id: 'moonlit-blue',
      name: 'Moonlit Blue',
      skyColor: '#0b1528',
      fogColor: '#0b1528',
      fogNear: 75,
      fogFar: 320,
      snowGroundColor: '#cfdcf2',
      laneColor: '#aebfda',
      snowbankColor: '#bdd0ec',
      moonColor: '#fff8de',
      moonHaloColor: '#a9c6ff',
      ambientColor: '#8ba8dc',
      ambientIntensity: 0.28,
      hemiSky: '#4c6ca6',
      hemiGround: '#1c2942',
      hemiIntensity: 0.85,
      dirLightColor: '#dce8ff',
      dirLightIntensity: 1.55,
      rimLightColor: '#7ea8ff',
    },
  }),

  2: createLevel({
    id: 2,
    name: 'Frosty Zig-Zag',
    description: 'Zig-zag row · 6 houses · Birds & Snow',
    layoutKind: 'zigzag',
    xPositions: [-7, 7, -7, 7, -7, 7],
    birdGaps: [true, false, true, false, true, false],
    finishBuffer: 68,
    hazards: {
      birdsEnabled: true,
      snowEnabled: true,
      birdChance: 1.0,
      snowChance: 0.55,
      minGapBetweenStormsSeconds: 11,
    },
    theme: {
      id: 'aurora-teal',
      name: 'Aurora Teal',
      skyColor: '#091f28',
      fogColor: '#0d2630',
      fogNear: 72,
      fogFar: 310,
      snowGroundColor: '#cbe6e8',
      laneColor: '#9fc5c9',
      snowbankColor: '#b3d9dd',
      moonColor: '#e8fff5',
      moonHaloColor: '#7ee8cf',
      ambientColor: '#7bc4cc',
      ambientIntensity: 0.3,
      hemiSky: '#3b7e8c',
      hemiGround: '#163038',
      hemiIntensity: 0.9,
      dirLightColor: '#d4f5f2',
      dirLightIntensity: 1.5,
      rimLightColor: '#67e0c2',
    },
  }),

  3: createLevel({
    id: 3,
    name: 'Starlight Map',
    description: 'Winding map · 8 houses · Frequent Hazards',
    layoutKind: 'winding',
    xPositions: [0, -8.5, -10.5, -2.5, 7.5, 10.5, 3.5, -6.5],
    // More frequent guaranteed birds in Level 3 (8s bird gaps, 5s others)
    birdGaps: [true, false, true, true, false, true, false, true],
    finishBuffer: 72,
    hazards: {
      birdsEnabled: true,
      snowEnabled: true,
      birdChance: 1.0,
      snowChance: 0.72,
      minGapBetweenStormsSeconds: 8,
    },
    theme: {
      id: 'twilight-plum',
      name: 'Twilight Plum',
      skyColor: '#1b1128',
      fogColor: '#221633',
      fogNear: 68,
      fogFar: 300,
      snowGroundColor: '#dfd4ec',
      laneColor: '#b7a8cc',
      snowbankColor: '#ccbede',
      moonColor: '#ffeed9',
      moonHaloColor: '#d99eff',
      ambientColor: '#b594d9',
      ambientIntensity: 0.32,
      hemiSky: '#69478a',
      hemiGround: '#241836',
      hemiIntensity: 0.9,
      dirLightColor: '#f2deff',
      dirLightIntensity: 1.55,
      rimLightColor: '#e09eff',
    },
  }),
};

export const LEVEL_LIST: LevelConfig[] = [LEVELS[1], LEVELS[2], LEVELS[3]];

// Mutable reference kept in sync with the active level so non-React helpers always match
let activeLevelId: LevelId = 1;

export function setActiveLevelId(levelId: LevelId): void {
  activeLevelId = levelId;
}

/**
 * Picks one pre-generated set of unique 3-digit house numbers from
 * src/data/houseNumbers.json and assigns them to the given level's houses
 * so houses, gifts, and HUD all share the exact same numbers for the run.
 */
export function applyRandomHouseNumberSet(levelId: LevelId = activeLevelId): void {
  const level = LEVELS[levelId];
  if (!Array.isArray(houseNumberSets) || houseNumberSets.length === 0) return;

  const chosenSet =
    houseNumberSets[Math.floor(Math.random() * houseNumberSets.length)];
  if (!Array.isArray(chosenSet)) return;

  for (let i = 0; i < level.houses.length; i++) {
    const num = chosenSet[i];
    if (typeof num === 'number' && Number.isFinite(num)) {
      level.houses[i].houseNumber = Math.floor(num);
    }
  }
}

export function getLevelConfig(levelId: LevelId = activeLevelId): LevelConfig {
  return LEVELS[levelId];
}

// Legacy convenience export pointing to Level 1 defaults (use getLevelConfig(levelId) everywhere active)
export const LEVEL_CONFIG: LevelConfig = LEVELS[1];

/**
 * Computes the minimum safe sleigh Y coordinate above any house footprint
 * currently overlapped (or shortly ahead of) the sleigh.
 */
export function getMinHouseClearanceY(
  x: number,
  z: number,
  level: LevelConfig = getLevelConfig()
): number {
  const { halfWidth, halfDepth, roofMargin, lookAheadZ } = level.clearance;
  let minSafeY = level.bounds.minY;

  for (let i = 0; i < level.houses.length; i++) {
    const h = level.houses[i];
    const houseHalfW = h.width * 0.5 + halfWidth + 0.5;
    const dx = Math.abs(x - h.x);
    if (dx > houseHalfW) continue;

    const houseFrontZ = h.z + h.depth * 0.5 + halfDepth;
    const houseBackZ = h.z - h.depth * 0.5 - halfDepth;

    if (z < houseBackZ) continue;

    const topY = h.deckY + h.chimneyHeight + roofMargin;

    if (z <= houseFrontZ) {
      if (topY > minSafeY) minSafeY = topY;
    } else if (z <= houseFrontZ + lookAheadZ) {
      const t = 1 - (z - houseFrontZ) / lookAheadZ;
      const smoothT = t * t * (3 - 2 * t);
      const rampY = level.bounds.minY + (topY - level.bounds.minY) * smoothT;
      if (rampY > minSafeY) minSafeY = rampY;
    }
  }

  return minSafeY;
}

/**
 * Returns true if the sleigh position lies inside the generous approach/landing
 * zone before the given target house's flat roof deck.
 */
export function isInLandingZone(
  x: number,
  z: number,
  house: HousePlacement,
  level: LevelConfig = getLevelConfig()
): boolean {
  const { zoneStartAheadZ, zoneEndOffsetZ, zoneHalfWidth } = level.landing;
  const deckRearZ = house.z + house.depth * 0.5;
  const zoneStartZ = deckRearZ + zoneStartAheadZ;
  const zoneEndZ = deckRearZ + zoneEndOffsetZ;

  return (
    Math.abs(x - house.x) <= zoneHalfWidth &&
    z <= zoneStartZ &&
    z >= zoneEndZ
  );
}
