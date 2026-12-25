import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { playSnowAlert } from '../audio/soundEffects';
import { HAZARDS_CONFIG } from '../config/hazardsConfig';
import { getLevelConfig } from '../config/levelConfig';
import { flightRef } from '../state/flightRef';
import { isCoarsePointerDevice } from '../state/inputState';
import { useGameStore } from '../store/gameStore';

interface FlakeData {
  ox: number;
  oy: number;
  oz: number;
  speedY: number;
  driftPhase: number;
  size: number;
}

const COUNT = isCoarsePointerDevice()
  ? Math.floor(HAZARDS_CONFIG.snowflakeCount * 0.48)
  : HAZARDS_CONFIG.snowflakeCount;
const BOX_W = 36;
const BOX_H = 22;
const BOX_D = 42;

let snowRunId = -1;
let snowStateInternal: 'clear' | 'warning' | 'active' = 'clear';
let snowTimer = 0;
let cooldownTimer = 9;

/**
 * Heavy snowstorm hazard using a single instanced mesh of swirling snowflakes.
 * Never overlaps with a bird encounter (shared flightRef.activeHazardType mutex).
 */
export function SnowstormHazard() {
  const runId = useGameStore((s) => s.runId);
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummyRef = useRef(new THREE.Object3D());

  const flakes = useMemo<FlakeData[]>(() => {
    const arr: FlakeData[] = [];
    for (let i = 0; i < COUNT; i++) {
      arr.push({
        ox: (Math.random() - 0.5) * BOX_W,
        oy: (Math.random() - 0.5) * BOX_H,
        oz: -Math.random() * BOX_D + 6,
        speedY: 4.5 + Math.random() * 4.5,
        driftPhase: Math.random() * Math.PI * 2,
        size: 0.08 + Math.random() * 0.11,
      });
    }
    return arr;
  }, []);

  useEffect(() => {
    if (snowRunId === runId) return;
    snowRunId = runId;
    const level = getLevelConfig(useGameStore.getState().currentLevelId);
    snowStateInternal = 'clear';
    snowTimer = 0;
    cooldownTimer = level.hazards.minGapBetweenStormsSeconds * 0.55;
    flightRef.snowIntensity = 0;
    if (flightRef.activeHazardType === 'snow') {
      flightRef.activeHazardType = 'none';
    }
    useGameStore.getState().setSnowState('clear');
  }, [runId]);

  useFrame(({ clock }, rawDelta) => {
    const store = useGameStore.getState();
    const mesh = meshRef.current;
    const level = getLevelConfig(store.currentLevelId);

    if (store.phase !== 'playing' || store.isPaused || !level.hazards.snowEnabled) {
      if (mesh) mesh.visible = flightRef.snowIntensity > 0.02;
      return;
    }

    const delta = Math.min(rawDelta, 0.05);

    // Pause storm progression while landing, landed, inside a house, or taking off
    if (store.flightState === 'flying') {
      if (snowStateInternal === 'clear') {
        cooldownTimer -= delta;
        if (
          cooldownTimer <= 0 &&
          flightRef.activeHazardType === 'none' &&
          flightRef.position.z > level.finishZ + 85
        ) {
          if (Math.random() < level.hazards.snowChance) {
            snowStateInternal = 'warning';
            snowTimer = HAZARDS_CONFIG.snowWarningSeconds;
            flightRef.activeHazardType = 'snow';
            store.setSnowState('warning');
            playSnowAlert();
          } else {
            cooldownTimer = level.hazards.minGapBetweenStormsSeconds * 0.65;
          }
        }
      } else if (snowStateInternal === 'warning') {
        snowTimer -= delta;
        if (snowTimer <= 0) {
          snowStateInternal = 'active';
          snowTimer = HAZARDS_CONFIG.snowDurationSeconds;
          store.setSnowState('active');
        }
      } else if (snowStateInternal === 'active') {
        snowTimer -= delta;
        if (snowTimer <= 0) {
          snowStateInternal = 'clear';
          cooldownTimer = level.hazards.minGapBetweenStormsSeconds;
          if (flightRef.activeHazardType === 'snow') {
            flightRef.activeHazardType = 'none';
          }
          store.setSnowState('clear');
        }
      }
    }

    // Smoothly ramp fog/particle intensity
    const targetIntensity = snowStateInternal === 'active' ? 1 : snowStateInternal === 'warning' ? 0.18 : 0;
    flightRef.snowIntensity +=
      (targetIntensity - flightRef.snowIntensity) * (1 - Math.exp(-2.4 * delta));

    if (!mesh) return;
    mesh.visible = flightRef.snowIntensity > 0.02;
    if (!mesh.visible) return;

    const sx = flightRef.position.x;
    const sy = flightRef.position.y;
    const sz = flightRef.position.z;
    const t = clock.getElapsedTime();
    const dummy = dummyRef.current;
    const scaleBoost = 0.4 + flightRef.snowIntensity * 0.8;

    // Snowflakes keep falling smoothly during flying, landing, landed, AND takingOff!
    // (Only pause when the game is paused.)
    const windZ = store.flightState === 'landed' ? 1.2 : 6.5;
    for (let i = 0; i < COUNT; i++) {
      const f = flakes[i];
      f.oy -= f.speedY * delta;
      f.ox += Math.sin(t * 2.2 + f.driftPhase) * 2.4 * delta;
      f.oz += windZ * delta;

      if (f.oy < -BOX_H * 0.5) f.oy += BOX_H;
      if (f.ox < -BOX_W * 0.5) f.ox += BOX_W;
      else if (f.ox > BOX_W * 0.5) f.ox -= BOX_W;
      if (f.oz > 6) f.oz -= BOX_D;

      dummy.position.set(sx + f.ox, sy + f.oy, sz + f.oz);
      dummy.scale.setScalar(f.size * scaleBoost);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }

    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, COUNT]} visible={false} name="heavy-snow">
      <octahedronGeometry args={[1, 0]} />
      <meshBasicMaterial color="#eef6ff" transparent opacity={0.85} />
    </instancedMesh>
  );
}
