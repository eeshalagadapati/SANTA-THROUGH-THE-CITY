export interface HousePlacement {
  id: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  wallHeight: number;
  roofHeight: number;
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
  camera: CameraConfig;
  houses: HousePlacement[];
}

const WALL_PALETTE = ['#d9c7ad', '#b8c4d4', '#c9a997', '#d8d2c5', '#b9cbb8', '#ccb9c9'];
const ROOF_PALETTE = ['#4f3b39', '#394659', '#5a3d36', '#464d56', '#3d4f49'];
const DOOR_PALETTE = ['#7a3b2e', '#344c63', '#5f432b', '#70292f'];

/**
 * Generates a straight row of houses from high-level layout parameters.
 * Keeping positions as plain data makes future zig-zag or map layouts easy to plug in.
 */
function buildStraightHouseRow(
  count: number,
  spacing: number,
  firstHouseZ: number
): HousePlacement[] {
  const houses: HousePlacement[] = [];

  for (let i = 0; i < count; i++) {
    const seed = i + 1;
    const width = 7.4 + ((seed * 17) % 10) * 0.16;
    const depth = 6.6 + ((seed * 13) % 8) * 0.18;
    const wallHeight = 3.6 + ((seed * 7) % 5) * 0.24;
    const roofHeight = 2.4 + ((seed * 11) % 4) * 0.22;
    const chimneySide = i % 2 === 0 ? 1 : -1;

    houses.push({
      id: `house-${i}`,
      x: 0,
      z: firstHouseZ - i * spacing,
      width,
      depth,
      wallHeight,
      roofHeight,
      chimneyOffsetX: chimneySide * (width * 0.24),
      chimneyOffsetZ: (i % 3 === 0 ? 1 : -1) * (depth * 0.16),
      chimneyHeight: 1.5,
      wallColor: WALL_PALETTE[i % WALL_PALETTE.length],
      roofColor: ROOF_PALETTE[i % ROOF_PALETTE.length],
      doorColor: DOOR_PALETTE[i % DOOR_PALETTE.length],
      rotationY: 0,
    });
  }

  return houses;
}

const HOUSE_COUNT = 14;
const HOUSE_SPACING = 15;
const FIRST_HOUSE_Z = -26;
const FINISH_BUFFER = 28;
const START_Z = 0;

const houses = buildStraightHouseRow(HOUSE_COUNT, HOUSE_SPACING, FIRST_HOUSE_Z);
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
    forwardSpeed: 12.8,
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
    roofMargin: 1.65,
    lookAheadZ: 6.0,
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
 */
export function getMinHouseClearanceY(x: number, z: number): number {
  const { halfWidth, halfDepth, roofMargin, lookAheadZ } = LEVEL_CONFIG.clearance;
  let minSafeY = LEVEL_CONFIG.bounds.minY;

  for (let i = 0; i < LEVEL_CONFIG.houses.length; i++) {
    const h = LEVEL_CONFIG.houses[i];
    const houseHalfW = h.width * 0.5 + halfWidth + 0.5;
    const dx = Math.abs(x - h.x);
    if (dx > houseHalfW) continue;

    // House extends along Z from front (h.z + halfD) to back (h.z - halfD).
    const houseFrontZ = h.z + h.depth * 0.5 + halfDepth;
    const houseBackZ = h.z - h.depth * 0.5 - halfDepth;

    // Skip if already past the house.
    if (z < houseBackZ) continue;

    const topY = h.wallHeight + h.roofHeight + h.chimneyHeight + roofMargin;

    if (z <= houseFrontZ) {
      // Directly over the house footprint.
      if (topY > minSafeY) minSafeY = topY;
    } else if (z <= houseFrontZ + lookAheadZ) {
      // Smooth approach ramp so descending directly toward a house skims over it cleanly.
      const t = 1 - (z - houseFrontZ) / lookAheadZ;
      const smoothT = t * t * (3 - 2 * t);
      const rampY =
        LEVEL_CONFIG.bounds.minY + (topY - LEVEL_CONFIG.bounds.minY) * smoothT;
      if (rampY > minSafeY) minSafeY = rampY;
    }
  }

  return minSafeY;
}
