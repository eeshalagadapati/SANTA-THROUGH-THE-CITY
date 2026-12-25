import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { LEVEL_CONFIG } from '../config/levelConfig';
import { HAZARDS_CONFIG } from '../config/hazardsConfig';
import { REWARDS_CONFIG } from '../config/rewardsConfig';
import { playBellChime } from '../audio/soundEffects';
import { flightRef, resetFlightState } from '../state/flightRef';

export type GamePhase = 'menu' | 'playing' | 'complete';
export type FlightState = 'flying' | 'landing' | 'landed' | 'takingOff';
export type DeliveryFeedback = 'idle' | 'correct' | 'wrong';
export type CameraMode = 'thirdPerson' | 'firstPerson';
export type DeliveryState =
  | 'none'
  | 'pickingGift'
  | 'readyToEnter'
  | 'enteringChimney'
  | 'insideRoom'
  | 'exitingChimney'
  | 'readyToTakeOff';
export type RoomPrompt = 'placeGift' | 'exitChimney' | null;

export interface GiftItem {
  id: string;
  residentName: string;
  houseNumber: number;
  wrapColor: string;
}

export interface MissedNotice {
  houseNumber: number;
  id: number;
}

export interface RewardPopup {
  id: number;
  score: number;
  coins: number;
}

export interface BirdWarning {
  side: -1 | 1;
}

export interface HazardNotice {
  id: number;
  kind: 'lost' | 'caught';
  text: string;
}

interface PersistedProgress {
  totalCoins: number;
  bestScore: number;
}

function sanitizeNonNegInt(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return 0;
  return Math.floor(value);
}

/**
 * Safe localStorage wrapper that swallows storage errors and discards broken JSON
 * so empty or corrupted saved data always falls back cleanly to defaults.
 */
const safeStorage: StateStorage = {
  getItem: (name: string): string | null => {
    try {
      const raw = window.localStorage.getItem(name);
      if (!raw) return null;
      const parsed: unknown = JSON.parse(raw);
      if (typeof parsed !== 'object' || parsed === null) return null;
      return raw;
    } catch {
      return null;
    }
  },
  setItem: (name: string, value: string): void => {
    try {
      window.localStorage.setItem(name, value);
    } catch {
      // Ignore quota / privacy mode storage errors
    }
  },
  removeItem: (name: string): void => {
    try {
      window.localStorage.removeItem(name);
    } catch {
      // Ignore storage errors
    }
  },
};

interface GameStore {
  phase: GamePhase;
  flightState: FlightState;
  deliveryState: DeliveryState;
  cameraMode: CameraMode;
  runId: number;
  levelSeed: number;
  roomDebugReroll: number;
  targetHouseIndex: number;
  approachHouseNumber: number | null;
  landedHouseNumber: number | null;
  missedNotice: MissedNotice | null;

  gifts: GiftItem[];
  deliveredHouseNumbers: number[];
  rewardedHouseNumbers: number[];
  correctGiftId: string | null;
  wrongGiftId: string | null;
  wrongAttemptCount: number;
  deliveryFeedback: DeliveryFeedback;
  canTakeOff: boolean;

  activeGiftWrapColor: string | null;
  giftPlacedInRoom: boolean;
  roomPrompt: RoomPrompt;
  isScreenFaded: boolean;

  // Phase 6: Scores and coins
  levelScore: number;
  levelCoins: number;
  totalCoins: number;
  bestScore: number;
  isNewBest: boolean;
  perfectBonusAwarded: boolean;
  rewardPopup: RewardPopup | null;

  // Phase 7: Birds & honking hazards
  lostHouseNumbers: number[];
  birdWarning: BirdWarning | null;
  honkEventId: number;
  honkCooldownActive: boolean;
  hohohoNoticeId: number | null;
  hazardNotice: HazardNotice | null;
  showCatchDebug: boolean;

  startGame: () => void;
  completeLevel: () => void;
  replayGame: () => void;
  toggleCameraMode: () => void;
  toggleCatchDebug: () => void;
  rerollCurrentRoom: () => void;

  setFlightState: (flightState: FlightState) => void;
  setApproachHouseNumber: (houseNumber: number | null) => void;
  enterLanded: (houseNumber: number) => void;
  selectGift: (giftId: string) => void;
  beginEnterChimney: () => void;
  enterInteriorRoom: () => void;
  placeGiftUnderTree: () => void;
  beginExitChimney: () => void;
  finishExitChimney: () => void;
  setRoomPrompt: (prompt: RoomPrompt) => void;
  setScreenFaded: (faded: boolean) => void;

  beginTakeoff: () => void;
  finishTakeoff: () => void;
  markHouseMissed: (houseNumber: number) => void;
  clearMissedNotice: (id: number) => void;
  clearRewardPopup: (id: number) => void;

  setBirdWarning: (warning: BirdWarning | null) => void;
  triggerHonk: () => void;
  removeGiftsOnDrop: (giftIds: string[]) => void;
  markDroppedGiftCaught: (gift: GiftItem) => void;
  markDroppedGiftLost: (giftId: string, houseNumber: number) => void;
  skipLostTargetHouses: () => void;
  clearHazardNotice: (id: number) => void;
}

let missedCounter = 0;
let rewardPopupCounter = 0;
let honkCounter = 0;
let hazardNoticeCounter = 0;
let pendingTimers: number[] = [];

function scheduleTimer(callback: () => void, ms: number): void {
  const id = window.setTimeout(() => {
    pendingTimers = pendingTimers.filter((t) => t !== id);
    callback();
  }, ms);
  pendingTimers.push(id);
}

function clearPendingTimers(): void {
  for (const id of pendingTimers) {
    window.clearTimeout(id);
  }
  pendingTimers = [];
}

function buildShuffledGifts(): GiftItem[] {
  const list: GiftItem[] = LEVEL_CONFIG.houses.map((house) => ({
    id: `gift-house-${house.houseNumber}`,
    residentName: house.residentName,
    houseNumber: house.houseNumber,
    wrapColor: house.giftWrapColor,
  }));

  // Fisher-Yates shuffle
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }

  return list;
}

function generateLevelSeed(): number {
  return Math.floor(Math.random() * 1_000_000_000) + 1;
}

function createInitialRunState() {
  return {
    flightState: 'flying' as FlightState,
    deliveryState: 'none' as DeliveryState,
    roomDebugReroll: 0,
    targetHouseIndex: 0,
    approachHouseNumber: null as number | null,
    landedHouseNumber: null as number | null,
    missedNotice: null as MissedNotice | null,
    gifts: buildShuffledGifts(),
    deliveredHouseNumbers: [] as number[],
    rewardedHouseNumbers: [] as number[],
    correctGiftId: null as string | null,
    wrongGiftId: null as string | null,
    wrongAttemptCount: 0,
    deliveryFeedback: 'idle' as DeliveryFeedback,
    canTakeOff: false,
    activeGiftWrapColor: null as string | null,
    giftPlacedInRoom: false,
    roomPrompt: null as RoomPrompt,
    isScreenFaded: false,
    levelScore: 0,
    levelCoins: 0,
    isNewBest: false,
    perfectBonusAwarded: false,
    rewardPopup: null as RewardPopup | null,
    lostHouseNumbers: [] as number[],
    birdWarning: null as BirdWarning | null,
    honkEventId: 0,
    honkCooldownActive: false,
    hohohoNoticeId: null as number | null,
    hazardNotice: null as HazardNotice | null,
  };
}

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => ({
      phase: 'menu',
      cameraMode: 'thirdPerson',
      showCatchDebug: false,
      runId: 0,
      levelSeed: generateLevelSeed(),
      totalCoins: 0,
      bestScore: 0,
      ...createInitialRunState(),

      toggleCameraMode: () =>
        set((state) => ({
          cameraMode: state.cameraMode === 'thirdPerson' ? 'firstPerson' : 'thirdPerson',
        })),

      toggleCatchDebug: () =>
        set((state) => ({
          showCatchDebug: !state.showCatchDebug,
        })),

      rerollCurrentRoom: () =>
        set((state) => {
          if (state.phase !== 'playing' || state.deliveryState !== 'insideRoom') return state;
          return {
            roomDebugReroll: state.roomDebugReroll + 1,
            roomPrompt: null,
          };
        }),

      startGame: () => {
        clearPendingTimers();
        resetFlightState();
        set((state) => ({
          phase: 'playing',
          runId: state.runId + 1,
          levelSeed: generateLevelSeed(),
          ...createInitialRunState(),
        }));
      },

      completeLevel: () => {
        clearPendingTimers();
        flightRef.isSantaOnSleigh = true;
        set((state) => {
          if (state.phase !== 'playing') return state;

          const allDelivered =
            state.deliveredHouseNumbers.length >= LEVEL_CONFIG.houseCount &&
            LEVEL_CONFIG.houseCount > 0;
          const awardPerfect = allDelivered && !state.perfectBonusAwarded;

          const bonusScore = awardPerfect ? REWARDS_CONFIG.perfectBonusScore : 0;
          const bonusCoins = awardPerfect ? REWARDS_CONFIG.perfectBonusCoins : 0;

          const finalLevelScore = state.levelScore + bonusScore;
          const finalLevelCoins = state.levelCoins + bonusCoins;
          const nextTotalCoins = state.totalCoins + bonusCoins;
          const isNewBest = finalLevelScore > state.bestScore;
          const nextBestScore = isNewBest ? finalLevelScore : state.bestScore;

          return {
            phase: 'complete',
            deliveryState: 'none',
            approachHouseNumber: null,
            landedHouseNumber: null,
            correctGiftId: null,
            wrongGiftId: null,
            canTakeOff: false,
            roomPrompt: null,
            isScreenFaded: false,
            rewardPopup: null,
            levelScore: finalLevelScore,
            levelCoins: finalLevelCoins,
            totalCoins: nextTotalCoins,
            bestScore: nextBestScore,
            isNewBest,
            perfectBonusAwarded: state.perfectBonusAwarded || awardPerfect,
            birdWarning: null,
            honkCooldownActive: false,
            hohohoNoticeId: null,
            hazardNotice: null,
          };
        });
      },

      replayGame: () => {
        clearPendingTimers();
        resetFlightState();
        // Reset level score & delivery progress while preserving totalCoins and bestScore
        set((state) => ({
          phase: 'playing',
          runId: state.runId + 1,
          levelSeed: generateLevelSeed(),
          ...createInitialRunState(),
        }));
      },

      setFlightState: (flightState) =>
        set((state) => {
          if (state.flightState === flightState) return state;
          return { flightState };
        }),

      setApproachHouseNumber: (houseNumber) =>
        set((state) => {
          if (state.approachHouseNumber === houseNumber) return state;
          return { approachHouseNumber: houseNumber };
        }),

      enterLanded: (houseNumber) =>
        set({
          flightState: 'landed',
          deliveryState: 'pickingGift',
          roomDebugReroll: 0,
          approachHouseNumber: null,
          landedHouseNumber: houseNumber,
          correctGiftId: null,
          wrongGiftId: null,
          deliveryFeedback: 'idle',
          canTakeOff: false,
          giftPlacedInRoom: false,
          roomPrompt: null,
        }),

      selectGift: (giftId) => {
        const state = get();
        if (
          state.phase !== 'playing' ||
          state.flightState !== 'landed' ||
          state.deliveryState !== 'pickingGift' ||
          state.landedHouseNumber === null ||
          state.deliveryFeedback === 'correct'
        ) {
          return;
        }

        const gift = state.gifts.find((g) => g.id === giftId);
        if (!gift) return;

        if (gift.houseNumber === state.landedHouseNumber) {
          set({
            correctGiftId: gift.id,
            wrongGiftId: null,
            deliveryFeedback: 'correct',
            activeGiftWrapColor: gift.wrapColor,
            canTakeOff: false,
          });

          scheduleTimer(() => {
            set((curr) => {
              if (
                curr.phase !== 'playing' ||
                curr.flightState !== 'landed' ||
                curr.deliveryState !== 'pickingGift'
              ) {
                return curr;
              }
              return {
                gifts: curr.gifts.filter((g) => g.id !== gift.id),
                correctGiftId: null,
                deliveryState: 'readyToEnter',
                giftPlacedInRoom: false,
              };
            });
          }, 600);
        } else {
          set((curr) => ({
            wrongGiftId: gift.id,
            wrongAttemptCount: curr.wrongAttemptCount + 1,
            deliveryFeedback: 'wrong',
          }));
        }
      },

      beginEnterChimney: () => {
        const state = get();
        if (
          state.phase !== 'playing' ||
          state.flightState !== 'landed' ||
          state.deliveryState !== 'readyToEnter'
        ) {
          return;
        }
        flightRef.isSantaOnSleigh = false;
        set({
          deliveryState: 'enteringChimney',
          roomPrompt: null,
        });
      },

      enterInteriorRoom: () => {
        const state = get();
        if (state.phase !== 'playing' || state.deliveryState !== 'enteringChimney') return;
        flightRef.isSantaOnSleigh = false;
        set({
          deliveryState: 'insideRoom',
          roomPrompt: null,
          giftPlacedInRoom: false,
        });
        scheduleTimer(() => {
          set((curr) =>
            curr.deliveryState === 'insideRoom' ? { isScreenFaded: false } : curr
          );
        }, 120);
      },

      placeGiftUnderTree: () => {
        const state = get();
        if (
          state.phase !== 'playing' ||
          state.deliveryState !== 'insideRoom' ||
          state.giftPlacedInRoom ||
          state.landedHouseNumber === null
        ) {
          return;
        }

        const houseNumber = state.landedHouseNumber;
        const alreadyRewarded = state.rewardedHouseNumbers.includes(houseNumber);
        const delivered = state.deliveredHouseNumbers.includes(houseNumber)
          ? state.deliveredHouseNumbers
          : [...state.deliveredHouseNumbers, houseNumber];

        if (alreadyRewarded) {
          set({
            giftPlacedInRoom: true,
            deliveredHouseNumbers: delivered,
            roomPrompt: null,
          });
          return;
        }

        rewardPopupCounter += 1;
        const scoreGain = REWARDS_CONFIG.deliveryScore;
        const coinGain = REWARDS_CONFIG.deliveryCoins;

        set({
          giftPlacedInRoom: true,
          deliveredHouseNumbers: delivered,
          rewardedHouseNumbers: [...state.rewardedHouseNumbers, houseNumber],
          levelScore: state.levelScore + scoreGain,
          levelCoins: state.levelCoins + coinGain,
          totalCoins: state.totalCoins + coinGain,
          rewardPopup: {
            id: rewardPopupCounter,
            score: scoreGain,
            coins: coinGain,
          },
          roomPrompt: null,
        });
      },

      beginExitChimney: () => {
        const state = get();
        if (
          state.phase !== 'playing' ||
          state.deliveryState !== 'insideRoom' ||
          !state.giftPlacedInRoom
        ) {
          return;
        }
        set({
          isScreenFaded: true,
          roomPrompt: null,
        });
        scheduleTimer(() => {
          const curr = get();
          if (curr.phase !== 'playing' || curr.deliveryState !== 'insideRoom') return;
          flightRef.isSantaOnSleigh = false;
          set({
            deliveryState: 'exitingChimney',
            isScreenFaded: false,
          });
        }, 360);
      },

      finishExitChimney: () => {
        const state = get();
        if (state.phase !== 'playing' || state.deliveryState !== 'exitingChimney') return;
        flightRef.isSantaOnSleigh = true;
        set({
          deliveryState: 'readyToTakeOff',
          canTakeOff: true,
          activeGiftWrapColor: null,
          roomPrompt: null,
        });
      },

      setRoomPrompt: (prompt) =>
        set((state) => {
          if (state.roomPrompt === prompt) return state;
          return { roomPrompt: prompt };
        }),

      setScreenFaded: (faded) =>
        set((state) => {
          if (state.isScreenFaded === faded) return state;
          return { isScreenFaded: faded };
        }),

      beginTakeoff: () => {
        clearPendingTimers();
        flightRef.isSantaOnSleigh = true;
        set({
          flightState: 'takingOff',
          deliveryState: 'none',
          approachHouseNumber: null,
          landedHouseNumber: null,
          correctGiftId: null,
          wrongGiftId: null,
          deliveryFeedback: 'idle',
          canTakeOff: false,
          activeGiftWrapColor: null,
          giftPlacedInRoom: false,
          roomPrompt: null,
          isScreenFaded: false,
        });
      },

      finishTakeoff: () =>
        set((state) => ({
          flightState: 'flying',
          targetHouseIndex: state.targetHouseIndex + 1,
        })),

      markHouseMissed: (houseNumber) => {
        missedCounter += 1;
        set((state) => ({
          approachHouseNumber: null,
          targetHouseIndex: state.targetHouseIndex + 1,
          missedNotice: { houseNumber, id: missedCounter },
        }));
      },

      clearMissedNotice: (id) =>
        set((state) => {
          if (!state.missedNotice || state.missedNotice.id !== id) return state;
          return { missedNotice: null };
        }),

      clearRewardPopup: (id) =>
        set((state) => {
          if (!state.rewardPopup || state.rewardPopup.id !== id) return state;
          return { rewardPopup: null };
        }),

      setBirdWarning: (warning) =>
        set((state) => {
          if (state.birdWarning === null && warning === null) return state;
          if (state.birdWarning && warning && state.birdWarning.side === warning.side) {
            return state;
          }
          return { birdWarning: warning };
        }),

      triggerHonk: () => {
        const state = get();
        if (
          state.phase !== 'playing' ||
          state.flightState !== 'flying' ||
          state.honkCooldownActive
        ) {
          return;
        }

        playBellChime();
        honkCounter += 1;
        const noticeId = honkCounter;

        set({
          honkEventId: noticeId,
          honkCooldownActive: true,
          hohohoNoticeId: noticeId,
        });

        scheduleTimer(() => {
          set((curr) => (curr.hohohoNoticeId === noticeId ? { hohohoNoticeId: null } : curr));
        }, 1100);

        scheduleTimer(() => {
          set({ honkCooldownActive: false });
        }, HAZARDS_CONFIG.honkCooldownSeconds * 1000);
      },

      removeGiftsOnDrop: (giftIds) =>
        set((state) => {
          const dropSet = new Set(giftIds);
          return {
            gifts: state.gifts.filter((g) => !dropSet.has(g.id)),
          };
        }),

      markDroppedGiftCaught: (gift) => {
        hazardNoticeCounter += 1;
        set((state) => {
          const exists = state.gifts.some((g) => g.id === gift.id);
          const alreadyDelivered = state.deliveredHouseNumbers.includes(gift.houseNumber);
          const alreadyLost = state.lostHouseNumbers.includes(gift.houseNumber);
          const nextGifts =
            !exists && !alreadyDelivered && !alreadyLost ? [...state.gifts, gift] : state.gifts;

          return {
            gifts: nextGifts,
            hazardNotice: {
              id: hazardNoticeCounter,
              kind: 'caught',
              text: 'Caught!',
            },
          };
        });
      },

      markDroppedGiftLost: (giftId, houseNumber) => {
        hazardNoticeCounter += 1;
        set((state) => {
          const lost = state.lostHouseNumbers.includes(houseNumber)
            ? state.lostHouseNumbers
            : [...state.lostHouseNumbers, houseNumber];

          // Advance targetHouseIndex past any lost house so it is skipped as a delivery target
          let nextTarget = state.targetHouseIndex;
          while (
            nextTarget < LEVEL_CONFIG.houses.length &&
            lost.includes(LEVEL_CONFIG.houses[nextTarget].houseNumber)
          ) {
            nextTarget += 1;
          }

          const clearApproach =
            state.approachHouseNumber === houseNumber ? null : state.approachHouseNumber;

          return {
            gifts: state.gifts.filter((g) => g.id !== giftId),
            lostHouseNumbers: lost,
            targetHouseIndex: nextTarget,
            approachHouseNumber: clearApproach,
            hazardNotice: {
              id: hazardNoticeCounter,
              kind: 'lost',
              text: `Gift lost — House #${houseNumber}`,
            },
          };
        });
      },

      skipLostTargetHouses: () =>
        set((state) => {
          let nextTarget = state.targetHouseIndex;
          while (
            nextTarget < LEVEL_CONFIG.houses.length &&
            state.lostHouseNumbers.includes(LEVEL_CONFIG.houses[nextTarget].houseNumber)
          ) {
            nextTarget += 1;
          }
          if (nextTarget === state.targetHouseIndex) return state;
          return { targetHouseIndex: nextTarget, approachHouseNumber: null };
        }),

      clearHazardNotice: (id) =>
        set((state) => {
          if (!state.hazardNotice || state.hazardNotice.id !== id) return state;
          return { hazardNotice: null };
        }),
    }),
    {
      name: REWARDS_CONFIG.storageKey,
      storage: createJSONStorage<PersistedProgress>(() => safeStorage),
      partialize: (state): PersistedProgress => ({
        totalCoins: sanitizeNonNegInt(state.totalCoins),
        bestScore: sanitizeNonNegInt(state.bestScore),
      }),
      merge: (persistedState, currentState) => {
        if (typeof persistedState !== 'object' || persistedState === null) {
          return currentState;
        }
        const candidate = persistedState as Partial<PersistedProgress>;
        return {
          ...currentState,
          totalCoins: sanitizeNonNegInt(candidate.totalCoins),
          bestScore: sanitizeNonNegInt(candidate.bestScore),
        };
      },
    }
  )
);
