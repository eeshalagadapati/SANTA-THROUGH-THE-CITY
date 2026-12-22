import { create } from 'zustand';
import { resetFlightState } from '../state/flightRef';

export type GamePhase = 'menu' | 'playing' | 'complete';
export type FlightState = 'flying' | 'landing' | 'landed' | 'takingOff';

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

  startGame: () => void;
  completeLevel: () => void;
  replayGame: () => void;

  setFlightState: (flightState: FlightState) => void;
  setApproachHouseNumber: (houseNumber: number | null) => void;
  enterLanded: (houseNumber: number) => void;
  beginTakeoff: () => void;
  finishTakeoff: () => void;
  markHouseMissed: (houseNumber: number) => void;
  clearMissedNotice: (id: number) => void;
}

let missedCounter = 0;

const initialDeliveryState = {
  flightState: 'flying' as FlightState,
  targetHouseIndex: 0,
  approachHouseNumber: null as number | null,
  landedHouseNumber: null as number | null,
  missedNotice: null as MissedNotice | null,
};

export const useGameStore = create<GameStore>((set) => ({
  phase: 'menu',
  runId: 0,
  ...initialDeliveryState,

  startGame: () => {
    resetFlightState();
    set((state) => ({
      phase: 'playing',
      runId: state.runId + 1,
      ...initialDeliveryState,
    }));
  },

  completeLevel: () => {
    set((state) => {
      if (state.phase !== 'playing') return state;
      return {
        phase: 'complete',
        approachHouseNumber: null,
        landedHouseNumber: null,
      };
    });
  },

  replayGame: () => {
    resetFlightState();
    set((state) => ({
      phase: 'playing',
      runId: state.runId + 1,
      ...initialDeliveryState,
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
    }),

  beginTakeoff: () =>
    set({
      flightState: 'takingOff',
      approachHouseNumber: null,
      landedHouseNumber: null,
    }),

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
