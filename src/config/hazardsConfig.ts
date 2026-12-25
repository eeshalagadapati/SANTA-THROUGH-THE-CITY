export interface HazardsConfig {
  /** Probability (0..1) of a bird encounter between any given pair of houses. */
  encounterChance: number;
  /** Seconds before impact that the warning banner, arrow, and chirp appear. */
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
  /** Generous catch radius around each dropped gift (~2x the ~0.92 gift box size). */
  giftCatchRadius: number;
  /** Minimum clear flight time (seconds) before next house deck to spawn a bird. */
  minSecondsBeforeHouse: number;
  /** Speed at which a startled bird flies away after honking. */
  birdScareSpeed: number;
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
};
