import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import type { GiftShape } from '../config/levelConfig';
import { GiftShapeMesh } from './GiftShapeMesh';
import {
  getSantaAssets,
  SantaBoot,
  SantaCoatTorso,
  SantaGlovedHand,
  SantaHead,
} from './santaParts';
import { getSharedGeometries, getSleighPalette } from './sleighMaterials';

interface StandingSantaProps {
  walkPhaseRef?: React.MutableRefObject<number>;
  walkAmpRef?: React.MutableRefObject<number>;
  holdingGiftColor?: string | null;
  holdingGiftRibbonColor?: string | null;
  holdingGiftShape?: GiftShape;
}

/**
 * Standing/walking stylised Santa built from the exact same high-detail shared
 * Santa parts, geometries, and materials as seated Santa in flight.
 * Used on both the rooftop chimney sequence and inside every house.
 * Local feet rest cleanly at y = 0, facing +Z.
 */
export function StandingSanta({
  walkPhaseRef,
  walkAmpRef,
  holdingGiftColor = null,
  holdingGiftRibbonColor = '#ffd86b',
  holdingGiftShape = 'cube',
}: StandingSantaProps) {
  const palette = getSleighPalette();
  const shared = getSharedGeometries();
  const assets = getSantaAssets();

  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const bodyBounceRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const hatRef = useRef<THREE.Group>(null);
  const pomPomRef = useRef<THREE.Group>(null);
  const beardRef = useRef<THREE.Group>(null);
  const leftEyelidRef = useRef<THREE.Mesh>(null);
  const rightEyelidRef = useRef<THREE.Mesh>(null);

  const blinkTimerRef = useRef(2.4);
  const blinkProgressRef = useRef(-1);

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = clock.getElapsedTime();
    const phase = walkPhaseRef ? walkPhaseRef.current : 0;
    const amp = walkAmpRef ? walkAmpRef.current : 0;
    const swing = Math.sin(phase) * 0.55 * amp;

    if (leftLegRef.current) leftLegRef.current.rotation.x = swing;
    if (rightLegRef.current) rightLegRef.current.rotation.x = -swing;

    if (holdingGiftColor) {
      // Arms raised forward (+Z in local StandingSanta space) cradling the gift
      if (leftArmRef.current) leftArmRef.current.rotation.x = -1.05;
      if (rightArmRef.current) rightArmRef.current.rotation.x = -1.05;
    } else {
      if (leftArmRef.current) leftArmRef.current.rotation.x = -swing * 0.65;
      if (rightArmRef.current) rightArmRef.current.rotation.x = swing * 0.65;
    }

    // Gentle breathing + walk stride bob
    const breath = Math.sin(t * 2.2);
    if (bodyBounceRef.current) {
      bodyBounceRef.current.position.y =
        Math.abs(Math.sin(phase)) * 0.055 * amp + breath * 0.008;
      bodyBounceRef.current.scale.set(
        1 + breath * 0.006,
        1 + breath * 0.01,
        1 + breath * 0.006
      );
    }

    // Occasional blink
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

    // Subtle warm head glance & beard/pom-pom sway
    if (headRef.current) {
      headRef.current.rotation.y = Math.sin(t * 0.85) * 0.09;
      headRef.current.rotation.x = Math.sin(t * 1.4) * 0.03;
    }
    if (beardRef.current) {
      beardRef.current.rotation.z = Math.sin(t * 2.9) * 0.03 + swing * 0.06;
    }
    if (hatRef.current) {
      hatRef.current.rotation.z = Math.sin(t * 2.5) * 0.025;
    }
    if (pomPomRef.current) {
      pomPomRef.current.position.set(
        -0.165 + Math.sin(t * 4.2) * 0.032,
        0.6 + Math.cos(t * 4.9) * 0.02,
        0.52
      );
    }
  });

  // Match indoor/rooftop height cleanly (~1.92u tall, boots resting flush at y = 0)
  return (
    <group name="standing-santa" scale={0.9}>
      {/* Legs & polished boots (pivoting at hips, soles touching y = 0) */}
      <group ref={leftLegRef} position={[-0.18, 0.58, 0]}>
        <mesh
          geometry={assets.legThighGeo}
          position={[0, -0.15, 0]}
          material={palette.velvetRed}
          castShadow
        />
        <SantaBoot position={[0, -0.43, 0.02]} rotation={[0, Math.PI, 0]} />
      </group>

      <group ref={rightLegRef} position={[0.18, 0.58, 0]}>
        <mesh
          geometry={assets.legThighGeo}
          position={[0, -0.15, 0]}
          material={palette.velvetRed}
          castShadow
        />
        <SantaBoot position={[0, -0.43, 0.02]} rotation={[0, Math.PI, 0]} />
      </group>

      {/* Upper body bounces gently with walk stride & breathing */}
      <group ref={bodyBounceRef}>
        {/* Rotate canonical -Z-forward Santa coat & head by PI so they face +Z */}
        <group position={[0, 1.0, 0]} rotation={[0, Math.PI, 0]}>
          <SantaCoatTorso />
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

        {/* Capsule arms with rounded shoulders & detailed cuffed gloves with thumbs */}
        <group ref={leftArmRef} position={[-0.44, 1.32, 0]}>
          <mesh
            geometry={shared.unitSphereLow}
            scale={[0.155, 0.15, 0.155]}
            material={palette.velvetRed}
            castShadow
          />
          <mesh
            geometry={assets.armUpperGeo}
            position={[0, -0.2, 0]}
            material={palette.velvetRed}
            castShadow
          />
          <mesh
            geometry={shared.unitSphereLow}
            position={[0, -0.35, 0]}
            scale={[0.095, 0.095, 0.095]}
            material={palette.velvetRed}
          />
          <SantaGlovedHand
            side={-1}
            position={[0, -0.47, 0.03]}
            rotation={[Math.PI * 0.5, Math.PI, 0]}
          />
        </group>

        <group ref={rightArmRef} position={[0.44, 1.32, 0]}>
          <mesh
            geometry={shared.unitSphereLow}
            scale={[0.155, 0.15, 0.155]}
            material={palette.velvetRed}
            castShadow
          />
          <mesh
            geometry={assets.armUpperGeo}
            position={[0, -0.2, 0]}
            material={palette.velvetRed}
            castShadow
          />
          <mesh
            geometry={shared.unitSphereLow}
            position={[0, -0.35, 0]}
            scale={[0.095, 0.095, 0.095]}
            material={palette.velvetRed}
          />
          <SantaGlovedHand
            side={1}
            position={[0, -0.47, 0.03]}
            rotation={[Math.PI * 0.5, Math.PI, 0]}
          />
        </group>

        {/* Carried gift shaped to fit cleanly down the chimney */}
        {holdingGiftColor && (
          <group position={[0, 1.12, 0.52]} name="carried-gift">
            <GiftShapeMesh
              shape={holdingGiftShape}
              wrapColor={holdingGiftColor}
              ribbonColor={holdingGiftRibbonColor ?? '#ffd86b'}
              scale={0.82}
            />
          </group>
        )}
      </group>
    </group>
  );
}
