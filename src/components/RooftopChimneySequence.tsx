import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getLevelConfig } from '../config/levelConfig';
import { useGameStore } from '../store/gameStore';
import { StandingSanta } from './StandingSanta';

const ENTER_DURATION = 2.6;
const EXIT_DURATION = 2.3;

/**
 * Animates Santa stepping off the sleigh, climbing with the gift to the chimney,
 * sliding down (with fade to black), and later climbing back out to the sleigh.
 */
export function RooftopChimneySequence() {
  const currentLevelId = useGameStore((s) => s.currentLevelId);
  const deliveryState = useGameStore((s) => s.deliveryState);
  const landedHouseNumber = useGameStore((s) => s.landedHouseNumber);
  const activeGiftWrapColor = useGameStore((s) => s.activeGiftWrapColor);
  const activeGiftRibbonColor = useGameStore((s) => s.activeGiftRibbonColor);
  const activeGiftShape = useGameStore((s) => s.activeGiftShape);

  const santaRef = useRef<THREE.Group>(null);
  const walkPhaseRef = useRef(0);
  const walkAmpRef = useRef(0);
  const elapsedRef = useRef(0);
  const fadeSentRef = useRef(false);
  const doneSentRef = useRef(false);

  const tempPosRef = useRef(new THREE.Vector3());
  const tempNextRef = useRef(new THREE.Vector3());

  useEffect(() => {
    elapsedRef.current = 0;
    fadeSentRef.current = false;
    doneSentRef.current = false;
    walkPhaseRef.current = 0;
    walkAmpRef.current = 0;
  }, [deliveryState, landedHouseNumber]);

  const level = getLevelConfig(currentLevelId);
  const house =
    landedHouseNumber !== null
      ? level.houses.find((h) => h.houseNumber === landedHouseNumber)
      : undefined;

  useFrame((_, rawDelta) => {
    if (!house || !santaRef.current) return;
    const store = useGameStore.getState();
    if (store.isPaused) return;
    const state = store.deliveryState;
    if (state !== 'enteringChimney' && state !== 'exitingChimney') return;

    const delta = Math.min(rawDelta, 0.05);
    elapsedRef.current += delta;

    const sleighSideX = house.x + 1.45;
    const sleighSideZ = house.landingZ - 0.1;
    const deckY = house.deckY;
    const chimneyX = house.x + house.chimneyOffsetX;
    const chimneyZ = house.z + house.chimneyOffsetZ;
    const chimneyTopY = deckY + house.chimneyHeight + 0.12;
    const chimneyBaseX = chimneyX - 1.1;

    if (state === 'enteringChimney') {
      const u = Math.min(1, elapsedRef.current / ENTER_DURATION);

      if (u < 0.45) {
        // Walk from sleigh side across the snowy deck toward the chimney base
        const t = u / 0.45;
        const s = t * t * (3 - 2 * t);
        tempPosRef.current.set(
          THREE.MathUtils.lerp(sleighSideX, chimneyBaseX, s),
          deckY,
          THREE.MathUtils.lerp(sleighSideZ, chimneyZ, s)
        );
        tempNextRef.current.set(chimneyBaseX, deckY, chimneyZ);
        walkPhaseRef.current += delta * 10;
        walkAmpRef.current = 1;
      } else if (u < 0.7) {
        // Hop up onto the chimney rim
        const t = (u - 0.45) / 0.25;
        const arc = Math.sin(t * Math.PI) * 0.75;
        tempPosRef.current.set(
          THREE.MathUtils.lerp(chimneyBaseX, chimneyX, t),
          THREE.MathUtils.lerp(deckY, chimneyTopY, t) + arc,
          chimneyZ
        );
        tempNextRef.current.set(chimneyX, chimneyTopY, chimneyZ);
        walkAmpRef.current = 0.25;
      } else {
        // Slide down inside the chimney while screen fades to black
        const t = (u - 0.7) / 0.3;
        const s = t * t;
        tempPosRef.current.set(
          chimneyX,
          THREE.MathUtils.lerp(chimneyTopY, deckY - 0.45, s),
          chimneyZ
        );
        tempNextRef.current.set(chimneyX, deckY, chimneyZ + 1);
        walkAmpRef.current = 0;

        if (!fadeSentRef.current && u >= 0.72) {
          fadeSentRef.current = true;
          store.setScreenFaded(true);
        }
      }

      santaRef.current.position.copy(tempPosRef.current);
      const dx = tempNextRef.current.x - tempPosRef.current.x;
      const dz = tempNextRef.current.z - tempPosRef.current.z;
      if (dx * dx + dz * dz > 0.001) {
        santaRef.current.rotation.y = Math.atan2(dx, dz);
      }

      if (!doneSentRef.current && u >= 1) {
        doneSentRef.current = true;
        store.enterInteriorRoom();
      }
    } else if (state === 'exitingChimney') {
      const u = Math.min(1, elapsedRef.current / EXIT_DURATION);

      if (u < 0.3) {
        // Pop up out of the chimney
        const t = u / 0.3;
        const s = 1 - (1 - t) * (1 - t);
        tempPosRef.current.set(
          chimneyX,
          THREE.MathUtils.lerp(deckY - 0.35, chimneyTopY, s),
          chimneyZ
        );
        tempNextRef.current.set(chimneyBaseX, deckY, chimneyZ);
        walkAmpRef.current = 0.15;
      } else if (u < 0.52) {
        // Hop neatly down onto the snowy roof deck
        const t = (u - 0.3) / 0.22;
        const arc = Math.sin(t * Math.PI) * 0.65;
        tempPosRef.current.set(
          THREE.MathUtils.lerp(chimneyX, chimneyBaseX, t),
          THREE.MathUtils.lerp(chimneyTopY, deckY, t) + arc,
          chimneyZ
        );
        tempNextRef.current.set(sleighSideX, deckY, sleighSideZ);
        walkAmpRef.current = 0.3;
      } else {
        // Walk briskly back to the sleigh seat
        const t = (u - 0.52) / 0.48;
        const s = t * t * (3 - 2 * t);
        tempPosRef.current.set(
          THREE.MathUtils.lerp(chimneyBaseX, sleighSideX, s),
          deckY + Math.sin(t * Math.PI) * (t > 0.8 ? 0.35 : 0),
          THREE.MathUtils.lerp(chimneyZ, sleighSideZ, s)
        );
        tempNextRef.current.set(sleighSideX, deckY, sleighSideZ);
        walkPhaseRef.current += delta * 10;
        walkAmpRef.current = t < 0.88 ? 1 : 0.2;
      }

      santaRef.current.position.copy(tempPosRef.current);
      const dx = tempNextRef.current.x - tempPosRef.current.x;
      const dz = tempNextRef.current.z - tempPosRef.current.z;
      if (dx * dx + dz * dz > 0.001) {
        santaRef.current.rotation.y = Math.atan2(dx, dz);
      }

      if (!doneSentRef.current && u >= 1) {
        doneSentRef.current = true;
        store.finishExitChimney();
      }
    }
  });

  if (!house) return null;

  return (
    <group
      ref={santaRef}
      position={[house.x + 1.45, house.deckY, house.landingZ - 0.1]}
      name="rooftop-chimney-santa"
    >
      <StandingSanta
        walkPhaseRef={walkPhaseRef}
        walkAmpRef={walkAmpRef}
        holdingGiftColor={deliveryState === 'enteringChimney' ? activeGiftWrapColor : null}
        holdingGiftRibbonColor={activeGiftRibbonColor}
        holdingGiftShape={activeGiftShape}
      />
    </group>
  );
}
