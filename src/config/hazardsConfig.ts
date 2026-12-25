export type BirdKind = 'owl' | 'bluejay' | 'falcon';

export interface BirdTypeConfig {
  kind: BirdKind;
  label: string;
  speedTier: 'slow' | 'medium' | 'fast';
  /** Warning / approach duration in seconds (always >= 1.5s). */
  warningSeconds: number;
  scale: number;
  /** World-space collision radius matched to the bird's wingspan. */
  hitRadius: number;
  wingFlapSpeed: number;
  bodyColor: string;
  bellyColor: string;
  wingColor: string;
  wingTipColor: string;
  beakColor: string;
  /** Spawn probability weights per level (L1, L2, L3). Fast birds stay rarer. */
  weightByLevel: Record<1 | 2 | 3, number>;
}

// Combined sleigh + reindeer length ≈ 8.28 units (runner tip +1.94 to Rudolph nose -6.34).
// Target wingspan: ~35% of 8.28 ≈ 2.90 units (with slight variation by bird type).
export const BIRD_TYPES: BirdTypeConfig[] = [
  {
    kind: 'owl',
    label: 'Slow Owl',
    speedTier: 'slow',
    warningSeconds: 3.2,
    scale: 0.70, // wingspan ≈ 3.05u (~36.8% of sleigh+reindeer)
    hitRadius: 1.53,
    wingFlapSpeed: 10,
    bodyColor: '#fff6e5', // warm cream
    bellyColor: '#ffffff', // crisp white
    wingColor: '#f0e2c6', // light cream
    wingTipColor: '#4a3728', // dark brown wing tips
    beakColor: '#ff7b1c', // vivid orange
    weightByLevel: { 1: 0.52, 2: 0.42, 3: 0.32 },
  },
  {
    kind: 'bluejay',
    label: 'Blue Jay',
    speedTier: 'medium',
    warningSeconds: 2.3,
    scale: 0.69, // wingspan ≈ 2.90u (~35.0% of sleigh+reindeer)
    hitRadius: 1.45,
    wingFlapSpeed: 15,
    bodyColor: '#3fd8ce', // bright teal
    bellyColor: '#f4fbff', // white
    wingColor: '#66e6dd', // light teal
    wingTipColor: '#1a384a', // dark slate wing tips
    beakColor: '#ff7b1c', // vivid orange
    weightByLevel: { 1: 0.38, 2: 0.4, 3: 0.4 },
  },
  {
    kind: 'falcon',
    label: 'Fast Falcon',
    speedTier: 'fast',
    warningSeconds: 1.6, // Strictly >= 1.5s warning guaranteed
    scale: 0.69, // wingspan ≈ 2.73u (~33.0% of sleigh+reindeer)
    hitRadius: 1.37,
    wingFlapSpeed: 23,
    bodyColor: '#ff7c6e', // coral
    bellyColor: '#fff3e6', // warm cream
    wingColor: '#ffa296', // light coral
    wingTipColor: '#471e24', // dark maroon wing tips
    beakColor: '#ff7b1c', // vivid orange
    weightByLevel: { 1: 0.1, 2: 0.18, 3: 0.28 },
  },
];

export function pickBirdTypeForLevel(levelId: 1 | 2 | 3): BirdTypeConfig {
  const total = BIRD_TYPES.reduce((sum, b) => sum + b.weightByLevel[levelId], 0);
  let roll = Math.random() * total;
  for (const bird of BIRD_TYPES) {
    roll -= bird.weightByLevel[levelId];
    if (roll <= 0) return bird;
  }
  return BIRD_TYPES[0];
}

export interface HazardsConfig {
  /** Probability (0..1) fallback for bird encounters. */
  encounterChance: number;
  /** Default minimum warning time (seconds) before impact. */
  warningSeconds: number;
  /** Seconds between allowed honk rings. */
  honkCooldownSeconds: number;
  /** Duration of sleigh shake after a bird impact. */
  shakeDurationSeconds: number;
  /** Shake amplitude in third-person view. */
  shakeIntensityThirdPerson: number;
  /** Very subtle shake amplitude in first-person view to avoid motion sickness. */
  shakeIntensityFirstPerson: number;
  /** Maximum number of undelivered gifts dropped on a single bird hit. */
  maxDroppedGifts: number;
  /** Time window (seconds) to steer into falling gifts to catch them back. */
  droppedGiftCatchSeconds: number;
  /** Downward fall speed (units/sec) of parachuting gifts. */
  droppedGiftFallSpeed: number;
  /** Initial distance (units) ahead of sleigh where dropped gifts launch. */
  droppedGiftLaunchAheadZ: number;
  /** Initial lateral spread (units) left/right of sleigh center. */
  droppedGiftSpreadX: number;
  /** Generous catch radius around each dropped gift (~2x gift box size). */
  giftCatchRadius: number;
  /** Minimum clear flight time (seconds) before next house deck to spawn a bird. */
  minSecondsBeforeHouse: number;
  /** Speed at which a startled bird flies away after honking. */
  birdScareSpeed: number;

  // Heavy snowstorm config
  snowWarningSeconds: number;
  snowDurationSeconds: number;
  snowFogNearNoLight: number;
  snowFogFarNoLight: number;
  snowFogNearWithLight: number;
  snowFogFarWithLight: number;
  snowflakeCount: number;
}

export const HAZARDS_CONFIG: HazardsConfig = {
  encounterChance: 0.7,
  warningSeconds: 2.5,
  honkCooldownSeconds: 1.0,
  shakeDurationSeconds: 1.0,
  shakeIntensityThirdPerson: 0.36,
  shakeIntensityFirstPerson: 0.05,
  maxDroppedGifts: 2,
  droppedGiftCatchSeconds: 4.0,
  droppedGiftFallSpeed: 1.25,
  droppedGiftLaunchAheadZ: 10.5,
  droppedGiftSpreadX: 3.4,
  giftCatchRadius: 1.85,
  minSecondsBeforeHouse: 3.6,
  birdScareSpeed: 24,

  snowWarningSeconds: 2.0,
  snowDurationSeconds: 6.0,
  snowFogNearNoLight: 12,
  snowFogFarNoLight: 42,
  snowFogNearWithLight: 34,
  snowFogFarWithLight: 112,
  snowflakeCount: 380,
};
