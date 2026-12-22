import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { LEVEL_CONFIG } from '../config/levelConfig';
import { flightRef } from '../state/flightRef';
import { useGameStore } from '../store/gameStore';

export function Camera() {
  const { camera } = useThree();
  const phase = useGameStore((s) => s.phase);
  const runId = useGameStore((s) => s.runId);

  const desiredPosRef = useRef(new THREE.Vector3());
  const desiredLookRef = useRef(new THREE.Vector3());
  const currentLookRef = useRef(new THREE.Vector3());

  // Snap camera immediately on mount and on every replay reset so there's no fly-back swoosh
  useEffect(() => {
    if (phase === 'complete') return;

    const { startPosition, camera: camCfg } = LEVEL_CONFIG;
    if (phase === 'menu') {
      camera.position.set(startPosition.x + 5.8, startPosition.y + 3.4, startPosition.z + 10.2);
      currentLookRef.current.set(startPosition.x, startPosition.y + 0.1, startPosition.z - 5.5);
    } else {
      camera.position.set(
        startPosition.x + camCfg.offsetX,
        startPosition.y + camCfg.offsetY,
        startPosition.z + camCfg.offsetZ
      );
      currentLookRef.current.set(
        startPosition.x,
        startPosition.y + 0.4,
        startPosition.z - camCfg.lookAheadZ
      );
    }
    camera.lookAt(currentLookRef.current);
  }, [camera, runId, phase]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const { camera: camCfg } = LEVEL_CONFIG;
    const { position, velocity, elapsed } = flightRef;

    if (phase === 'menu') {
      // Gentle cinematic hero angle showcasing sleigh, reindeer, houses, moon, and finish arch
      const sway = Math.sin(elapsed * 0.35) * 1.4;
      desiredPosRef.current.set(
        position.x + 5.6 + sway,
        position.y + 3.2,
        position.z + 10.0
      );
      desiredLookRef.current.set(position.x, position.y - 0.1, position.z - 6.0);
    } else if (phase === 'complete') {
      desiredPosRef.current.set(
        position.x + Math.sin(elapsed * 0.5) * 6.5,
        position.y + 4.4,
        position.z + 12.5
      );
      desiredLookRef.current.set(position.x, position.y + 0.3, position.z - 2.0);
    } else {
      // Third-person chase camera behind and slightly above
      desiredPosRef.current.set(
        position.x * 0.85 + camCfg.offsetX,
        position.y + camCfg.offsetY,
        position.z + camCfg.offsetZ
      );
      desiredLookRef.current.set(
        position.x + velocity.x * 0.12,
        position.y + 0.35 + velocity.y * 0.06,
        position.z - camCfg.lookAheadZ
      );
    }

    const followAlpha = 1 - Math.exp(-camCfg.followSmoothing * delta);
    const lookAlpha = 1 - Math.exp(-camCfg.lookSmoothing * delta);

    camera.position.lerp(desiredPosRef.current, followAlpha);
    currentLookRef.current.lerp(desiredLookRef.current, lookAlpha);
    camera.lookAt(currentLookRef.current);
  });

  return null;
}
