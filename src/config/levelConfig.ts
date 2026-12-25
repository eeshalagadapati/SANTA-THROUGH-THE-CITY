export interface HousePlacement {
  id: string;
  houseNumber: number;
  residentName: string;
  giftWrapColor: string;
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
  /** Distance before the deck rear edge (+Z) where "Press SPACE to land" activates. */
  zoneStartAheadZ: number;
  /** How far past the deck rear edge the landing prompt stays forgiving. */
  zoneEndOffsetZ: number;
  /** Max horizontal offset from house center to activate the landing prompt. */
  zoneHalfWidth: number;
  /** Sleigh group Y offset above deckY so curved runners rest flush on the roof deck. */
  runnerRestOffsetY: number;
  /** Sleigh group Z offset behind house center so sleigh + reindeer both sit centered on deck. */
  deckRestOffsetZ: number;
  /** Min/max duration (seconds) for auto-assisted landing glide. */
  minLandingDuration: number;
  maxLandingDuration: number;
  /** Takeoff duration (seconds) and forward travel distance. */
  takeoffDuration: number;
  takeoffDistanceZ: number;
  /** Z offset relative to house center where flying past counts as missed. */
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

export interface LevelConfig {
  houseCount: number;
  houseSpacing: number;
  firstHouseZ: number;
  finishBuffer: number;
  startPosition: { x: number; y: number; z: number };
  finishZ: number;
  totalDistance: number;
  bounds: FlightBounds;
  movement: MovementConfig;
  clearance: SleighClearance;
  landing: LandingConfig;
  camera: CameraConfig;
  houses: HousePlacement[];
}

const WALL_PALETTE = ['#d9c7ad', '#c8d2de', '#d2b4a1', '#dcd5c6', '#c1d1be'];
const ROOF_PALETTE = ['#463b3c', '#3b4658', '#4f3d39', '#434b55', '#3c4c47'];
const DOOR_PALETTE = ['#7a3b2e', '#344c63', '#5f432b', '#70292f'];
const RESIDENT_NAMES = ['Maya', 'Leo', 'Chloe', 'Arjun', 'Nora'];
const GIFT_WRAP_COLORS = ['#d9434f', '#2a9d63', '#3b78d4', '#e5a92a', '#8b57c7'];

/**
 * Generates a straight row of uniform delivery houses with flat landing decks.
 * House positions remain plain data so zig-zag or map layouts can be swapped in later.
 */
function buildStraightHouseRow(
  count: number,
  spacing: number,
  firstHouseZ: number,
  deckRestOffsetZ: number
): HousePlacement[] {
  const houses: HousePlacement[] = [];

  // Shared house shape large enough for both sleigh and reindeer to rest squarely on the deck
  const width = 10.4;
  const depth = 13.0;
  const wallHeight = 4.8;
  const roofHeight = 0.5;
  const deckY = wallHeight + roofHeight;

  for (let i = 0; i < count; i++) {
    const z = firstHouseZ - i * spacing;

    houses.push({
      id: `house-${i + 1}`,
      houseNumber: i + 1,
      residentName: RESIDENT_NAMES[i % RESIDENT_NAMES.length],
      giftWrapColor: GIFT_WRAP_COLORS[i % GIFT_WRAP_COLORS.length],
      x: 0,
      z,
      width,
      depth,
      wallHeight,
      roofHeight,
      deckY,
      landingZ: z + deckRestOffsetZ,
      // Chimney sits cleanly to the side and rear so the landing deck stays clear
      chimneyOffsetX: width * 0.36,
      chimneyOffsetZ: depth * 0.28,
      chimneyHeight: 1.55,
      wallColor: WALL_PALETTE[i % WALL_PALETTE.length],
      roofColor: ROOF_PALETTE[i % ROOF_PALETTE.length],
      doorColor: DOOR_PALETTE[i % DOOR_PALETTE.length],
      rotationY: 0,
    });
  }

  return houses;
}

const HOUSE_COUNT = 5;
const FORWARD_SPEED = 12.8;
// 5 seconds of normal flight between houses (12.8 * 5 = 64 units)
const HOUSE_SPACING = FORWARD_SPEED * 5;
const FIRST_HOUSE_Z = -84;
const FINISH_BUFFER = 72;
const START_Z = 0;
const DECK_REST_OFFSET_Z = 2.2;

const houses = buildStraightHouseRow(
  HOUSE_COUNT,
  HOUSE_SPACING,
  FIRST_HOUSE_Z,
  DECK_REST_OFFSET_Z
);
const lastHouseZ = FIRST_HOUSE_Z - (HOUSE_COUNT - 1) * HOUSE_SPACING;
const finishZ = lastHouseZ - FINISH_BUFFER;

export const LEVEL_CONFIG: LevelConfig = {
  houseCount: HOUSE_COUNT,
  houseSpacing: HOUSE_SPACING,
  firstHouseZ: FIRST_HOUSE_Z,
  finishBuffer: FINISH_BUFFER,
  startPosition: { x: 0, y: 12.2, z: START_Z },
  finishZ,
  totalDistance: START_Z - finishZ,
  bounds: {
    minX: -15,
    maxX: 15,
    minY: 4.2,
    maxY: 20,
  },
  movement: {
    forwardSpeed: FORWARD_SPEED,
    maxLateralSpeed: 12,
    maxVerticalSpeed: 9,
    acceleration: 6.5,
    damping: 5.5,
    maxRoll: 0.34,
    maxPitch: 0.22,
    maxYaw: 0.14,
    tiltSmoothing: 7.5,
  },
  clearance: {
    halfWidth: 2.1,
    halfDepth: 6.4,
    roofMargin: 1.85,
    lookAheadZ: 7.0,
  },
  landing: {
    zoneStartAheadZ: 36,
    zoneEndOffsetZ: 4.0,
    zoneHalfWidth: 12.5,
    runnerRestOffsetY: 0.88,
    deckRestOffsetZ: DECK_REST_OFFSET_Z,
    minLandingDuration: 1.8,
    maxLandingDuration: 3.4,
    // With quadratic ease-in s(u)=u^2, exit speed is 2 * distance / duration ~= 12.8 u/s
    takeoffDuration: 2.65,
    takeoffDistanceZ: 17.0,
    missPassOffsetZ: 8.0,
  },
  camera: {
    offsetX: 0,
    offsetY: 4.3,
    offsetZ: 12.5,
    lookAheadZ: 11,
    followSmoothing: 6.0,
    lookSmoothing: 8.0,
  },
  houses,
};

/**
 * Computes the minimum safe sleigh Y coordinate above any house footprint
 * currently overlapped (or shortly ahead of) the sleigh.
 * Only used while in free flight so the sleigh can never descend onto a roof
 * except through the landing sequence.
 */
export function getMinHouseClearanceY(x: number, z: number): number {
  const { halfWidth, halfDepth, roofMargin, lookAheadZ } = LEVEL_CONFIG.clearance;
  let minSafeY = LEVEL_CONFIG.bounds.minY;

  for (let i = 0; i < LEVEL_CONFIG.houses.length; i++) {
    const h = LEVEL_CONFIG.houses[i];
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
      const rampY =
        LEVEL_CONFIG.bounds.minY + (topY - LEVEL_CONFIG.bounds.minY) * smoothT;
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
  house: HousePlacement
): boolean {
  const { zoneStartAheadZ, zoneEndOffsetZ, zoneHalfWidth } = LEVEL_CONFIG.landing;
  const deckRearZ = house.z + house.depth * 0.5;
  const zoneStartZ = deckRearZ + zoneStartAheadZ;
  const zoneEndZ = deckRearZ + zoneEndOffsetZ;

  return (
    Math.abs(x - house.x) <= zoneHalfWidth &&
    z <= zoneStartZ &&
    z >= zoneEndZ
  );
}
