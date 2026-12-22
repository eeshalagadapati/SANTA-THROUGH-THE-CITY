import { create } from 'zustand';
import { resetFlightState } from '../state/flightRef';

export type GamePhase = 'menu' | 'playing' | 'complete';

interface GameStore {
  phase: GamePhase;
  runId: number;
  startGame: () => void;
  completeLevel: () => void;
  replayGame: () => void;
}

export const useGameStore = create<GameStore>((set) => ({
  phase: 'menu',
  runId: 0,

  startGame: () => {
    resetFlightState();
    set((state) => ({
      phase: 'playing',
      runId: state.runId + 1,
    }));
  },

  completeLevel: () => {
    set((state) => {
      if (state.phase !== 'playing') return state;
      return { phase: 'complete' };
    });
  },

  replayGame: () => {
    resetFlightState();
    set((state) => ({
      phase: 'playing',
      runId: state.runId + 1,
    }));
  },
}));
