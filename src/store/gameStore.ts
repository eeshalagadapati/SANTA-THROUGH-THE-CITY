import { create } from 'zustand';
import { LEVEL_CONFIG } from '../config/levelConfig';
import { resetFlightState } from '../state/flightRef';

export type GamePhase = 'menu' | 'playing' | 'complete';
export type FlightState = 'flying' | 'landing' | 'landed' | 'takingOff';
export type DeliveryFeedback = 'idle' | 'correct' | 'wrong';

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

interface GameStore {
  phase: GamePhase;
  flightState: FlightState;
  runId: number;
  targetHouseIndex: number;
  approachHouseNumber: number | null;
  landedHouseNumber: number | null;
  missedNotice: MissedNotice | null;

  gifts: GiftItem[];
  deliveredHouseNumbers: number[];
  correctGiftId: string | null;
  wrongGiftId: string | null;
  wrongAttemptCount: number;
  deliveryFeedback: DeliveryFeedback;
  canTakeOff: boolean;

  startGame: () => void;
  completeLevel: () => void;
  replayGame: () => void;

  setFlightState: (flightState: FlightState) => void;
  setApproachHouseNumber: (houseNumber: number | null) => void;
  enterLanded: (houseNumber: number) => void;
  selectGift: (giftId: string) => void;
  beginTakeoff: () => void;
  finishTakeoff: () => void;
  markHouseMissed: (houseNumber: number) => void;
  clearMissedNotice: (id: number) => void;
}

let missedCounter = 0;
let removeGiftTimer: number | null = null;

function clearPendingGiftTimer(): void {
  if (removeGiftTimer !== null) {
    window.clearTimeout(removeGiftTimer);
    removeGiftTimer = null;
  }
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

function createInitialDeliveryState() {
  return {
    flightState: 'flying' as FlightState,
    targetHouseIndex: 0,
    approachHouseNumber: null as number | null,
    landedHouseNumber: null as number | null,
    missedNotice: null as MissedNotice | null,
    gifts: buildShuffledGifts(),
    deliveredHouseNumbers: [] as number[],
    correctGiftId: null as string | null,
    wrongGiftId: null as string | null,
    wrongAttemptCount: 0,
    deliveryFeedback: 'idle' as DeliveryFeedback,
    canTakeOff: false,
  };
}

export const useGameStore = create<GameStore>((set, get) => ({
  phase: 'menu',
  runId: 0,
  ...createInitialDeliveryState(),

  startGame: () => {
    clearPendingGiftTimer();
    resetFlightState();
    set((state) => ({
      phase: 'playing',
      runId: state.runId + 1,
      ...createInitialDeliveryState(),
    }));
  },

  completeLevel: () => {
    clearPendingGiftTimer();
    set((state) => {
      if (state.phase !== 'playing') return state;
      return {
        phase: 'complete',
        approachHouseNumber: null,
        landedHouseNumber: null,
        correctGiftId: null,
        wrongGiftId: null,
        canTakeOff: false,
      };
    });
  },

  replayGame: () => {
    clearPendingGiftTimer();
    resetFlightState();
    set((state) => ({
      phase: 'playing',
      runId: state.runId + 1,
      ...createInitialDeliveryState(),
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
      approachHouseNumber: null,
      landedHouseNumber: houseNumber,
      correctGiftId: null,
      wrongGiftId: null,
      deliveryFeedback: 'idle',
      canTakeOff: false,
    }),

  selectGift: (giftId) => {
    const state = get();
    if (
      state.phase !== 'playing' ||
      state.flightState !== 'landed' ||
      state.landedHouseNumber === null ||
      state.deliveryFeedback === 'correct' ||
      state.canTakeOff
    ) {
      return;
    }

    const gift = state.gifts.find((g) => g.id === giftId);
    if (!gift) return;

    if (gift.houseNumber === state.landedHouseNumber) {
      const targetHouseNum = state.landedHouseNumber;
      const delivered = state.deliveredHouseNumbers.includes(targetHouseNum)
        ? state.deliveredHouseNumbers
        : [...state.deliveredHouseNumbers, targetHouseNum];

      set({
        correctGiftId: gift.id,
        wrongGiftId: null,
        deliveryFeedback: 'correct',
        deliveredHouseNumbers: delivered,
        canTakeOff: false,
      });

      // Keep the chosen gift highlighted briefly with "Got it!", then remove it and unlock takeoff
      clearPendingGiftTimer();
      removeGiftTimer = window.setTimeout(() => {
        removeGiftTimer = null;
        set((curr) => {
          if (curr.phase !== 'playing' || curr.flightState !== 'landed') {
            return curr;
          }
          return {
            gifts: curr.gifts.filter((g) => g.id !== gift.id),
            correctGiftId: null,
            canTakeOff: true,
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

  beginTakeoff: () => {
    clearPendingGiftTimer();
    set({
      flightState: 'takingOff',
      approachHouseNumber: null,
      landedHouseNumber: null,
      correctGiftId: null,
      wrongGiftId: null,
      deliveryFeedback: 'idle',
      canTakeOff: false,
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
}));
