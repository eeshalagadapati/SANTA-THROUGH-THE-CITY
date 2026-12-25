import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { HAZARDS_CONFIG } from '../config/hazardsConfig';
import { getLevelConfig } from '../config/levelConfig';
import { ROOM_LAYOUT } from '../config/roomConfig';
import { flightRef } from '../state/flightRef';
import { useGameStore } from '../store/gameStore';

const VIEW_BLEND_DURATION = 0.5;
const FP_EYE_LOCAL = new THREE.Vector3(0, 1.44, 0.56);
const FP_LOOK_LOCAL = new THREE.Vector3(0, 0.42, -10.5);

export function Camera() {
  const { camera } = useThree();
  const phase = useGameStore((s) => s.phase);
  const deliveryState = useGameStore((s) => s.deliveryState);
  const runId = useGameStore((s) => s.runId);

  // Pre-allocated scratch objects — zero allocations inside useFrame
  const tpDesiredPosRef = useRef(new THREE.Vector3());
  const tpDesiredLookRef = useRef(new THREE.Vector3());
  const tpPosRef = useRef(new THREE.Vector3());
  const tpLookRef = useRef(new THREE.Vector3());

  const fpPosRef = useRef(new THREE.Vector3());
  const fpLookRef = useRef(new THREE.Vector3());
  const blendedLookRef = useRef(new THREE.Vector3());

  const sleighPosRef = useRef(new THREE.Vector3());
  const fullEulerRef = useRef(new THREE.Euler(0, 0, 0, 'XYZ'));
  const fullQuatRef = useRef(new THREE.Quaternion());
  const subtleEulerRef = useRef(new THREE.Euler(0, 0, 0, 'XYZ'));
  const subtleQuatRef = useRef(new THREE.Quaternion());
  const rawBlendRef = useRef(0);
  const lastRunIdRef = useRef<number | null>(null);

  // Snap camera immediately on mount, replay reset (runId change), or entering/exiting the indoor room.
  // Never snap when deliveryState returns to 'none' during takeoff.
  useEffect(() => {
    if (phase === 'complete') return;

    if (deliveryState === 'insideRoom') {
      camera.position.set(...ROOM_LAYOUT.camera.position);
      camera.up.set(0, 1, 0);
      camera.lookAt(...ROOM_LAYOUT.camera.lookAt);
      return;
    }

    const { startPosition, camera: camCfg } = getLevelConfig(useGameStore.getState().currentLevelId);
    const mode = useGameStore.getState().cameraMode;
    const isNewRun = lastRunIdRef.current !== runId;

    if (phase === 'menu') {
      lastRunIdRef.current = runId;
      tpPosRef.current.set(startPosition.x + 5.8, startPosition.y + 3.4, startPosition.z + 10.2);
      tpLookRef.current.set(startPosition.x, startPosition.y + 0.1, startPosition.z - 5.5);
      rawBlendRef.current = 0;
      flightRef.viewBlend = 0;
      camera.position.copy(tpPosRef.current);
      camera.up.set(0, 1, 0);
      camera.lookAt(tpLookRef.current);
    } else if (deliveryState === 'exitingChimney') {
      // Snap back to rooftop framing under the black fade so exit animation starts cleanly
      const { position } = flightRef;
      tpPosRef.current.set(position.x + 4.8, position.y + 5.4, position.z + 11.4);
      tpLookRef.current.set(position.x + 1.6, position.y + 0.4, position.z + 0.2);
      rawBlendRef.current = 0;
      flightRef.viewBlend = 0;
      camera.position.copy(tpPosRef.current);
      camera.up.set(0, 1, 0);
      camera.lookAt(tpLookRef.current);
    } else if (isNewRun) {
      // Snap to start only on a brand new run (Start / Play Again), never on takeoff
      lastRunIdRef.current = runId;
      tpPosRef.current.set(
        startPosition.x + camCfg.offsetX,
        startPosition.y + camCfg.offsetY,
        startPosition.z + camCfg.offsetZ
      );
      tpLookRef.current.set(
        startPosition.x,
        startPosition.y + 0.4,
        startPosition.z - camCfg.lookAheadZ
      );
      const isFP = mode === 'firstPerson';
      rawBlendRef.current = isFP ? 1 : 0;
      flightRef.viewBlend = rawBlendRef.current;

      if (isFP) {
        camera.position.set(
          startPosition.x + FP_EYE_LOCAL.x,
          startPosition.y + FP_EYE_LOCAL.y,
          startPosition.z + FP_EYE_LOCAL.z
        );
        blendedLookRef.current.set(
          startPosition.x + FP_LOOK_LOCAL.x,
          startPosition.y + FP_LOOK_LOCAL.y,
          startPosition.z + FP_LOOK_LOCAL.z
        );
      } else {
        camera.position.copy(tpPosRef.current);
        blendedLookRef.current.copy(tpLookRef.current);
      }
      camera.up.set(0, 1, 0);
      camera.lookAt(blendedLookRef.current);
    }
  }, [camera, runId, phase, deliveryState]);

  useFrame((_, rawDelta) => {
    const store = useGameStore.getState();
    if (store.isPaused) return;
    const delta = Math.min(rawDelta, 0.05);
    const { camera: camCfg } = getLevelConfig(store.currentLevelId);
    const { position, velocity, rotation, elapsed } = flightRef;
    const cameraMode = store.cameraMode;
    const dState = store.deliveryState;

    // Overview camera showing the entire cozy room clearly
    if (dState === 'insideRoom') {
      camera.position.set(...ROOM_LAYOUT.camera.position);
      camera.up.set(0, 1, 0);
      camera.lookAt(...ROOM_LAYOUT.camera.lookAt);
      return;
    }

    const isChimneyAnim = dState === 'enteringChimney' || dState === 'exitingChimney';

    // 1. Update third-person target with frame-rate independent exponential damping
    if (phase === 'menu') {
      const sway = Math.sin(elapsed * 0.35) * 1.4;
      tpDesiredPosRef.current.set(
        position.x + 5.6 + sway,
        position.y + 3.2,
        position.z + 10.0
      );
      tpDesiredLookRef.current.set(position.x, position.y - 0.1, position.z - 6.0);
    } else if (phase === 'complete') {
      tpDesiredPosRef.current.set(
        position.x + Math.sin(elapsed * 0.5) * 6.5,
        position.y + 4.4,
        position.z + 12.5
      );
      tpDesiredLookRef.current.set(position.x, position.y + 0.3, position.z - 2.0);
    } else if (isChimneyAnim) {
      // Frame both the sleigh and the side-rear chimney during climb/exit animation
      tpDesiredPosRef.current.set(position.x + 4.8, position.y + 5.4, position.z + 11.4);
      tpDesiredLookRef.current.set(position.x + 1.6, position.y + 0.4, position.z + 0.2);
    } else {
      tpDesiredPosRef.current.set(
        position.x * 0.85 + camCfg.offsetX,
        position.y + camCfg.offsetY,
        position.z + camCfg.offsetZ
      );
      tpDesiredLookRef.current.set(
        position.x + velocity.x * 0.12,
        position.y + 0.35 + velocity.y * 0.06,
        position.z - camCfg.lookAheadZ
      );
    }

    const followAlpha = 1 - Math.exp(-camCfg.followSmoothing * delta);
    const lookAlpha = 1 - Math.exp(-camCfg.lookSmoothing * delta);
    tpPosRef.current.lerp(tpDesiredPosRef.current, followAlpha);
    tpLookRef.current.lerp(tpDesiredLookRef.current, lookAlpha);

    // 2. Smooth 0.5s view blend (0 = third-person, 1 = first-person)
    // Pull back to third-person cleanly during chimney animations so you watch Santa climb
    const targetBlend =
      phase === 'playing' && cameraMode === 'firstPerson' && !isChimneyAnim ? 1 : 0;
    const step = delta / VIEW_BLEND_DURATION;
    if (rawBlendRef.current < targetBlend) {
      rawBlendRef.current = Math.min(targetBlend, rawBlendRef.current + step);
    } else if (rawBlendRef.current > targetBlend) {
      rawBlendRef.current = Math.max(targetBlend, rawBlendRef.current - step);
    }
    const raw = rawBlendRef.current;
    const blend = raw * raw * (3 - 2 * raw);
    flightRef.viewBlend = blend;

    // 3. Compute first-person eye & subtle stabilized look target (no allocations)
    if (blend > 0.0001) {
      sleighPosRef.current.set(position.x, position.y, position.z);
      fullEulerRef.current.set(rotation.x, rotation.y, rotation.z);
      fullQuatRef.current.setFromEuler(fullEulerRef.current);

      // Anchor eye right over Santa's shoulders inside the sleigh frame so hands/reins stay centered
      fpPosRef.current.copy(FP_EYE_LOCAL).applyQuaternion(fullQuatRef.current).add(sleighPosRef.current);

      // Keep pitch/yaw/roll very subtle in first-person to avoid motion sickness
      subtleEulerRef.current.set(rotation.x * 0.14, rotation.y * 0.18, rotation.z * 0.12);
      subtleQuatRef.current.setFromEuler(subtleEulerRef.current);
      fpLookRef.current.copy(FP_LOOK_LOCAL).applyQuaternion(subtleQuatRef.current).add(sleighPosRef.current);

      camera.position.lerpVectors(tpPosRef.current, fpPosRef.current, blend);
      blendedLookRef.current.lerpVectors(tpLookRef.current, fpLookRef.current, blend);

      const subtleRoll = -rotation.z * 0.12 * blend;
      camera.up.set(Math.sin(subtleRoll), Math.cos(subtleRoll), 0);
    } else {
      camera.position.copy(tpPosRef.current);
      blendedLookRef.current.copy(tpLookRef.current);
      camera.up.set(0, 1, 0);
    }

    // Subtle decaying camera shake after a bird hit (minimal in first-person)
    if (flightRef.shakeTimer > 0 && phase === 'playing') {
      const ratio = flightRef.shakeTimer / HAZARDS_CONFIG.shakeDurationSeconds;
      const shakeAmp =
        THREE.MathUtils.lerp(
          HAZARDS_CONFIG.shakeIntensityThirdPerson * 0.28,
          HAZARDS_CONFIG.shakeIntensityFirstPerson * 0.65,
          blend
        ) * ratio;
      camera.position.x += Math.sin(elapsed * 42) * shakeAmp;
      camera.position.y += Math.cos(elapsed * 51) * shakeAmp * 0.6;
    }

    camera.lookAt(blendedLookRef.current);
  });

  return null;
}
