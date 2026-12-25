export type BirdKind = 'owl' | 'bluejay' | 'falcon';

export interface BirdTypeConfig {
  kind: BirdKind;
  label: string;
  speedTier: 'slow' | 'medium' | 'fast';
  /** Warning / approach duration in seconds (always >= 1.5s). */
  warningSeconds: number;
  scale: number;
  wingFlapSpeed: number;
  bodyColor: string;
  bodyEmissive: string;
  bellyColor: string;
  wingColor: string;
  wingEmissive: string;
  beakColor: string;
  /** Spawn probability weights per level (L1, L2, L3). Fast birds stay rarer. */
  weightByLevel: Record<1 | 2 | 3, number>;
}

export const BIRD_TYPES: BirdTypeConfig[] = [
  {
    kind: 'owl',
    label: 'Slow Owl',
    speedTier: 'slow',
    warningSeconds: 3.2,
    scale: 1.9,
    wingFlapSpeed: 10,
    bodyColor: '#eee8dc',
    bodyEmissive: '#544a3b',
    bellyColor: '#ffffff',
    wingColor: '#c9ab85',
    wingEmissive: '#52402b',
    beakColor: '#f5a623',
    weightByLevel: { 1: 0.52, 2: 0.42, 3: 0.32 },
  },
  {
    kind: 'bluejay',
    label: 'Blue Jay',
    speedTier: 'medium',
    warningSeconds: 2.3,
    scale: 1.55,
    wingFlapSpeed: 15,
    bodyColor: '#5f86d6',
    bodyEmissive: '#25427a',
    bellyColor: '#fff1cc',
    wingColor: '#7fb2ff',
    wingEmissive: '#3362b8',
    beakColor: '#ffbb33',
    weightByLevel: { 1: 0.38, 2: 0.4, 3: 0.4 },
  },
  {
    kind: 'falcon',
    label: 'Fast Falcon',
    speedTier: 'fast',
    warningSeconds: 1.6, // Strictly >= 1.5s warning guaranteed
    scale: 1.25,
    wingFlapSpeed: 23,
    bodyColor: '#d9483b',
    bodyEmissive: '#7a1f16',
    bellyColor: '#ffe1b5',
    wingColor: '#ffb84d',
    wingEmissive: '#995214',
    beakColor: '#ffe066',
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
