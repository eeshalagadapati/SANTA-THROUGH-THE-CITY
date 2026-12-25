import { getLevelConfig } from '../config/levelConfig';

export type ActiveHazardType = 'none' | 'bird' | 'snow';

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
  /** Shared mutex ensuring birds and heavy snowstorms never overlap. */
  activeHazardType: ActiveHazardType;
  /** Smoothly ramped snow intensity (0..1) for fog & particle fade. */
  snowIntensity: number;
  /** Mirror of headlight toggle for smooth fog/beam reads inside useFrame. */
  headlightOn: boolean;
}

/**
 * Mutable shared flight state updated in useFrame without triggering React re-renders.
 */
export const flightRef: FlightTelemetry = {
  position: { ...getLevelConfig().startPosition },
  velocity: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0 },
  progress: 0,
  elapsed: 0,
  viewBlend: 0,
  isSantaOnSleigh: true,
  shakeTimer: 0,
  activeHazardType: 'none',
  snowIntensity: 0,
  headlightOn: false,
};

export function resetFlightState(): void {
  const start = getLevelConfig().startPosition;
  flightRef.position.x = start.x;
  flightRef.position.y = start.y;
  flightRef.position.z = start.z;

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
  flightRef.activeHazardType = 'none';
  flightRef.snowIntensity = 0;
  flightRef.headlightOn = false;
}
