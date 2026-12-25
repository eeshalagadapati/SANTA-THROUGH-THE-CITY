import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import { flightRef } from '../state/flightRef';
import { useGameStore } from '../store/gameStore';
import {
  getSantaAssets,
  SantaBoot,
  SantaCoatTorso,
  SantaGlovedHand,
  SantaHead,
} from './santaParts';
import { getSharedGeometries, getSleighPalette } from './sleighMaterials';

interface SantaProps {
  position?: [number, number, number];
}

const LAUGH_DURATION = 1.35;

export function Santa({ position = [0, 0.56, -0.14] }: SantaProps) {
  const phase = useGameStore((s) => s.phase);
  const honkEventId = useGameStore((s) => s.honkEventId);

  const palette = getSleighPalette();
  const shared = getSharedGeometries();
  const assets = getSantaAssets();

  const santaRootRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const hatRef = useRef<THREE.Group>(null);
  const pomPomRef = useRef<THREE.Group>(null);
  const beardRef = useRef<THREE.Group>(null);
  const upperTorsoRef = useRef<THREE.Group>(null);
  const bellyRef = useRef<THREE.Mesh>(null);
  const leftEyelidRef = useRef<THREE.Mesh>(null);
  const rightEyelidRef = useRef<THREE.Mesh>(null);

  const lastHonkIdRef = useRef(honkEventId);
  const laughTimerRef = useRef(0);
  const blinkTimerRef = useRef(2.8);
  const blinkProgressRef = useRef(-1);

  // Trigger belly-shake laugh whenever the player honks
  useEffect(() => {
    if (honkEventId === lastHonkIdRef.current) return;
    lastHonkIdRef.current = honkEventId;
    laughTimerRef.current = LAUGH_DURATION;
  }, [honkEventId]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = flightRef.elapsed;

    // Hide seated Santa cleanly while he's climbing the chimney or inside a house
    if (santaRootRef.current) {
      santaRootRef.current.visible = flightRef.isSantaOnSleigh;
      if (!flightRef.isSantaOnSleigh) return;
    }

    // Update belly-shake laugh timer
    let laughEnv = 0;
    let laughBounce = 0;
    if (laughTimerRef.current > 0) {
      laughTimerRef.current = Math.max(0, laughTimerRef.current - delta);
      const u = 1 - laughTimerRef.current / LAUGH_DURATION;
      laughEnv = Math.sin(u * Math.PI);
      laughBounce = Math.abs(Math.sin(u * Math.PI * 6));
    }

    // Occasional gentle eye blink
    blinkTimerRef.current -= delta;
    if (blinkTimerRef.current <= 0 && blinkProgressRef.current < 0) {
      blinkProgressRef.current = 0;
      blinkTimerRef.current = 3.2 + Math.random() * 2.2;
    }
    let blinkAmount = 0;
    if (blinkProgressRef.current >= 0) {
      blinkProgressRef.current += delta * 6.5;
      if (blinkProgressRef.current >= 1) {
        blinkProgressRef.current = -1;
      } else {
        blinkAmount = Math.sin(blinkProgressRef.current * Math.PI);
      }
    }
    const eyelidScaleY = 0.008 + blinkAmount * 0.044;
    if (leftEyelidRef.current) leftEyelidRef.current.scale.y = eyelidScaleY;
    if (rightEyelidRef.current) rightEyelidRef.current.scale.y = eyelidScaleY;

    // On the start screen, gently turn Santa's head toward the 3/4 rear-right camera
    // so his friendly face is visible. During flight, face forward with subtle turn lean.
    const subtleLook = phase === 'menu' ? Math.sin(t * 0.9) * 0.05 : Math.sin(t * 0.55) * 0.08;
    const targetHeadYaw =
      phase === 'menu'
        ? -1.62 + subtleLook
        : -flightRef.rotation.y * 0.65 + subtleLook;
    const targetHeadPitch =
      phase === 'menu'
        ? 0.08 + Math.sin(t * 1.1) * 0.025
        : Math.sin(t * 1.8) * 0.025 - laughEnv * 0.14;
    const targetTorsoYaw = phase === 'menu' ? -0.18 : 0;

    const blend = 1 - Math.exp(-5.0 * delta);

    if (headRef.current) {
      // Hide Santa's head, beard, and hat cleanly in first-person so nothing blocks the lens
      headRef.current.visible = flightRef.viewBlend < 0.3;
      headRef.current.rotation.y += (targetHeadYaw - headRef.current.rotation.y) * blend;
      headRef.current.rotation.x += (targetHeadPitch - headRef.current.rotation.x) * blend;
      headRef.current.position.y = 0.56 + laughBounce * laughEnv * 0.035;
    }

    if (upperTorsoRef.current) {
      const breath = Math.sin(t * 2.1);
      upperTorsoRef.current.rotation.y +=
        (targetTorsoYaw - upperTorsoRef.current.rotation.y) * blend;
      // Gentle breathing + joyful belly-shake chuckle on honk
      upperTorsoRef.current.scale.set(
        1 + breath * 0.008 + laughBounce * laughEnv * 0.025,
        1 + breath * 0.012 + laughBounce * laughEnv * 0.03,
        1 + breath * 0.008 + laughBounce * laughEnv * 0.025
      );
      upperTorsoRef.current.position.y = laughBounce * laughEnv * 0.045;
      upperTorsoRef.current.rotation.x = -laughEnv * 0.055;
    }

    if (bellyRef.current) {
      const bellyPulse = laughBounce * laughEnv * 0.055;
      bellyRef.current.scale.set(
        0.415 + bellyPulse,
        0.365 - bellyPulse * 0.5,
        0.355 + bellyPulse * 1.15
      );
    }

    // Subtle beard & hat sway from breeze and sideways steering
    const motionSway = -flightRef.velocity.x * 0.012;
    if (beardRef.current) {
      beardRef.current.rotation.z = Math.sin(t * 3.1) * 0.035 + motionSway;
      beardRef.current.rotation.x = 0.02 + Math.abs(flightRef.velocity.z) * 0.004;
    }
    if (hatRef.current) {
      hatRef.current.rotation.z = Math.sin(t * 2.7) * 0.02 + motionSway * 0.65;
    }
    if (pomPomRef.current) {
      const swayX = Math.sin(t * 4.2) * 0.035 - flightRef.velocity.x * 0.009;
      const swayY = Math.cos(t * 5.1) * 0.025;
      pomPomRef.current.position.set(-0.165 + swayX, 0.6 + swayY, 0.52);
    }
  });

  return (
    <group ref={santaRootRef} position={position} name="santa">
      {/* === SEATED LEGS & POLISHED BOOTS (inside sleigh footwell) === */}
      {[-0.2, 0.2].map((lx) => (
        <group key={lx} position={[lx, -0.34, -0.14]}>
          <mesh
            geometry={assets.legThighGeo}
            position={[0, -0.02, -0.24]}
            rotation={[Math.PI * 0.48, 0, 0]}
            material={palette.velvetRed}
            castShadow
          />
          <mesh
            geometry={assets.legCalfGeo}
            position={[0, -0.19, -0.52]}
            rotation={[0.32, 0, 0]}
            material={palette.velvetRed}
          />
          <SantaBoot position={[0, -0.31, -0.58]} rotation={[0.08, 0, 0]} />
        </group>
      ))}

      {/* === UPPER BODY === */}
      <group ref={upperTorsoRef}>
        <SantaCoatTorso bellyRef={bellyRef} />

        {/* Capsule arms, stitched cuffs, and detailed leather gloves with thumbs gripping reins */}
        {[-1, 1].map((side) => (
          <group key={side}>
            {/* Rounded broad shoulder cap */}
            <mesh
              geometry={shared.unitSphereLow}
              position={[side * 0.435, 0.345, -0.01]}
              scale={[0.17, 0.16, 0.17]}
              material={palette.velvetRed}
              castShadow
            />
            {/* Upper arm capsule */}
            <mesh
              geometry={assets.armUpperGeo}
              position={[side * 0.46, 0.18, -0.12]}
              rotation={[0.48, 0, -side * 0.16]}
              material={palette.velvetRed}
              castShadow
            />
            {/* Seamless elbow joint */}
            <mesh
              geometry={shared.unitSphereLow}
              position={[side * 0.48, 0.05, -0.22]}
              scale={[0.108, 0.108, 0.108]}
              material={palette.velvetRed}
            />
            {/* Forearm capsule reaching cleanly to reins */}
            <mesh
              geometry={assets.armForeGeo}
              position={[side * 0.46, 0.072, -0.4]}
              rotation={[1.48, 0, side * 0.1]}
              material={palette.velvetRed}
              castShadow
            />
            {/* Subtle stitched sleeve seam */}
            <mesh
              position={[side * 0.46, 0.16, -0.4]}
              rotation={[1.48, 0, side * 0.1]}
              material={assets.extraMats.stitchRed}
            >
              <boxGeometry args={[0.016, 0.3, 0.016]} />
            </mesh>
            {/* Detailed cuffed glove with thumb (centered cleanly on rein anchor) */}
            <SantaGlovedHand
              side={side as -1 | 1}
              position={[side * 0.44, 0.09, -0.62]}
              rotation={[0.08, 0, 0]}
            />
          </group>
        ))}

        {/* Detailed head (hidden automatically in first-person view so nothing clips camera) */}
        <SantaHead
          ref={headRef}
          position={[0, 0.56, -0.02]}
          leftEyelidRef={leftEyelidRef}
          rightEyelidRef={rightEyelidRef}
          beardRef={beardRef}
          pomPomRef={pomPomRef}
          hatRef={hatRef}
        />
      </group>
    </group>
  );
}
