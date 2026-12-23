import { create } from 'zustand';
import { LEVEL_CONFIG } from '../config/levelConfig';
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
  correctGiftId: string | null;
  wrongGiftId: string | null;
  wrongAttemptCount: number;
  deliveryFeedback: DeliveryFeedback;
  canTakeOff: boolean;

  activeGiftWrapColor: string | null;
  giftPlacedInRoom: boolean;
  roomPrompt: RoomPrompt;
  isScreenFaded: boolean;

  startGame: () => void;
  completeLevel: () => void;
  replayGame: () => void;
  toggleCameraMode: () => void;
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
}

let missedCounter = 0;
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

function createInitialDeliveryState() {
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
    correctGiftId: null as string | null,
    wrongGiftId: null as string | null,
    wrongAttemptCount: 0,
    deliveryFeedback: 'idle' as DeliveryFeedback,
    canTakeOff: false,
    activeGiftWrapColor: null as string | null,
    giftPlacedInRoom: false,
    roomPrompt: null as RoomPrompt,
    isScreenFaded: false,
  };
}

export const useGameStore = create<GameStore>((set, get) => ({
  phase: 'menu',
  cameraMode: 'thirdPerson',
  runId: 0,
  levelSeed: generateLevelSeed(),
  ...createInitialDeliveryState(),

  toggleCameraMode: () =>
    set((state) => ({
      cameraMode: state.cameraMode === 'thirdPerson' ? 'firstPerson' : 'thirdPerson',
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
      ...createInitialDeliveryState(),
    }));
  },

  completeLevel: () => {
    clearPendingTimers();
    flightRef.isSantaOnSleigh = true;
    set((state) => {
      if (state.phase !== 'playing') return state;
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
      };
    });
  },

  replayGame: () => {
    clearPendingTimers();
    resetFlightState();
    set((state) => ({
      phase: 'playing',
      runId: state.runId + 1,
      levelSeed: generateLevelSeed(),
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

      // Keep the chosen gift highlighted briefly with "Got it!", then remove it from
      // inventory and prompt Santa to enter the chimney (house counts as delivered only
      // once the gift is placed under the tree).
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
    // Fade back in once the indoor room has mounted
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
    const delivered = state.deliveredHouseNumbers.includes(houseNumber)
      ? state.deliveredHouseNumbers
      : [...state.deliveredHouseNumbers, houseNumber];

    set({
      giftPlacedInRoom: true,
      deliveredHouseNumbers: delivered,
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
}));
