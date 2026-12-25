import { LEVEL_CONFIG } from '../config/levelConfig';

export interface FlightTelemetry {
  position: { x: number; y: number; z: number };
  velocity: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number };
  progress: number;
  elapsed: number;
  /** 0 = third-person, 1 = first-person (updated smoothly in useFrame with no React re-renders). */
  viewBlend: number;
  /** False while Santa is climbing into/out of the chimney or walking inside the house. */
  isSantaOnSleigh: boolean;
  /** Remaining sleigh/camera shake time (seconds) after a bird hit. */
  shakeTimer: number;
}

/**
 * Mutable shared flight state updated in useFrame without triggering React re-renders.
 * Read by Camera, Santa (head visibility), and the HUD progress bar ref loop.
 */
export const flightRef: FlightTelemetry = {
  position: { ...LEVEL_CONFIG.startPosition },
  velocity: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0 },
  progress: 0,
  elapsed: 0,
  viewBlend: 0,
  isSantaOnSleigh: true,
  shakeTimer: 0,
};

export function resetFlightState(): void {
  flightRef.position.x = LEVEL_CONFIG.startPosition.x;
  flightRef.position.y = LEVEL_CONFIG.startPosition.y;
  flightRef.position.z = LEVEL_CONFIG.startPosition.z;

  flightRef.velocity.x = 0;
  flightRef.velocity.y = 0;
  flightRef.velocity.z = 0;

  flightRef.rotation.x = 0;
  flightRef.rotation.y = 0;
  flightRef.rotation.z = 0;

  flightRef.progress = 0;
  flightRef.elapsed = 0;
  flightRef.isSantaOnSleigh = true;
  flightRef.shakeTimer = 0;
}
