export interface RewardsConfig {
  deliveryScore: number;
  deliveryCoins: number;
  perfectBonusScore: number;
  perfectBonusCoins: number;
  twoStarRatio: number;
  storageKey: string;
}

export const REWARDS_CONFIG: RewardsConfig = {
  deliveryScore: 100,
  deliveryCoins: 10,
  perfectBonusScore: 250,
  perfectBonusCoins: 25,
  twoStarRatio: 0.6,
  storageKey: 'santa-through-the-city-progress-v1',
};

export type StarRating = 0 | 1 | 2 | 3;

/**
 * Calculates 1–3 stars on level finish:
 * - 3 stars: all houses delivered
 * - 2 stars: 60%+ delivered
 * - 1 star: at least 1 delivery
 */
export function calculateStarRating(delivered: number, total: number): StarRating {
  if (total <= 0 || delivered <= 0) return 0;
  if (delivered >= total) return 3;
  if (delivered / total >= REWARDS_CONFIG.twoStarRatio) return 2;
  return 1;
}
