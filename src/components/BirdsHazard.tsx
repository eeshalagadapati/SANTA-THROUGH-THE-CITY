import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { playBirdChirp, playGiftCatch, playHitThud } from '../audio/soundEffects';
import { HAZARDS_CONFIG } from '../config/hazardsConfig';
import { isInLandingZone, LEVEL_CONFIG } from '../config/levelConfig';
import { flightRef } from '../state/flightRef';
import { useGameStore, type GiftItem } from '../store/gameStore';

interface ActiveBird {
  status: 'incoming' | 'fleeing';
  side: -1 | 1;
  timeRemaining: number;
  x: number;
  y: number;
  z: number;
  startX: number;
  startY: number;
  wingPhase: number;
}

interface DroppedGift {
  item: GiftItem;
  x: number;
  y: number;
  z: number;
  fallSpeed: number;
  timeLeft: number;
  swayPhase: number;
  resolved: boolean;
}

// Local catch-zone spheres covering the whole sleigh, Santa, and all 3 reindeer
const CATCH_SPHERES: Array<{ local: THREE.Vector3; radius: number }> = [
  { local: new THREE.Vector3(0, 0.35, 0.25), radius: 2.3 }, // Sleigh & Santa
  { local: new THREE.Vector3(0, 0.05, -3.1), radius: 2.1 }, // Wheel reindeer
  { local: new THREE.Vector3(0, 0.05, -5.25), radius: 1.9 }, // Lead Rudolph
];

// Module-level hazard persistence across indoor room mounts within the same run.
// Reset strictly when runId changes (Start / Play Again).
let hazardRunId = -1;
let savedEncounterGaps: boolean[] = [];
let savedTriggeredGaps: boolean[] = [];
let savedActiveBird: ActiveBird | null = null;
let savedDroppedGifts: DroppedGift[] = [];
let savedPrevSleighZ: number | null = null;

/**
 * Generates which house gaps have a bird encounter for a run:
 * at most 1 per gap, never every pair, at least 1 encounter per run.
 */
function generateEncounterGaps(): boolean[] {
  const gapCount = LEVEL_CONFIG.houses.length;
  const gaps: boolean[] = [];
  let count = 0;

  for (let i = 0; i < gapCount; i++) {
    const spawn = Math.random() < HAZARDS_CONFIG.encounterChance;
    gaps.push(spawn);
    if (spawn) count++;
  }

  if (count === 0) {
    gaps[0] = true;
  } else if (count === gapCount && gapCount > 1) {
    gaps[gapCount - 1] = false;
  }

  return gaps;
}

function LowPolyBird({
  birdRef,
  leftWingRef,
  rightWingRef,
}: {
  birdRef: React.RefObject<THREE.Group>;
  leftWingRef: React.RefObject<THREE.Group>;
  rightWingRef: React.RefObject<THREE.Group>;
}) {
  return (
    <group ref={birdRef} visible={false} name="hazard-bird">
      <mesh castShadow>
        <boxGeometry args={[0.72, 0.56, 1.1]} />
        <meshStandardMaterial color="#304369" roughness={0.75} />
      </mesh>
      <mesh position={[0, -0.18, 0.08]}>
        <boxGeometry args={[0.56, 0.24, 0.85]} />
        <meshStandardMaterial color="#87a2cf" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.24, 0.54]}>
        <sphereGeometry args={[0.32, 10, 10]} />
        <meshStandardMaterial color="#273757" roughness={0.72} />
      </mesh>
      <mesh position={[0, 0.2, 0.92]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.14, 0.42, 6]} />
        <meshStandardMaterial color="#f5a938" roughness={0.45} />
      </mesh>
      <mesh position={[-0.17, 0.3, 0.72]}>
        <sphereGeometry args={[0.055, 6, 6]} />
        <meshBasicMaterial color="#ffe49c" />
      </mesh>
      <mesh position={[0.17, 0.3, 0.72]}>
        <sphereGeometry args={[0.055, 6, 6]} />
        <meshBasicMaterial color="#ffe49c" />
      </mesh>
      <mesh position={[0, 0.06, -0.78]} rotation={[-0.2, 0, 0]}>
        <boxGeometry args={[0.58, 0.12, 0.58]} />
        <meshStandardMaterial color="#1f2d47" roughness={0.8} />
      </mesh>
      <group ref={leftWingRef} position={[-0.36, 0.12, 0]}>
        <mesh position={[-0.78, 0, 0]} rotation={[0, 0.15, 0]}>
          <boxGeometry args={[1.55, 0.1, 0.72]} />
          <meshStandardMaterial color="#405887" roughness={0.75} />
        </mesh>
      </group>
      <group ref={rightWingRef} position={[0.36, 0.12, 0]}>
        <mesh position={[0.78, 0, 0]} rotation={[0, -0.15, 0]}>
          <boxGeometry args={[1.55, 0.1, 0.72]} />
          <meshStandardMaterial color="#405887" roughness={0.75} />
        </mesh>
      </group>
    </group>
  );
}

function ParachuteGiftMesh({
  gift,
  showDebug,
  registerRef,
}: {
  gift: DroppedGift;
  showDebug: boolean;
  registerRef: (id: string, el: THREE.Group | null) => void;
}) {
  return (
    <group
      ref={(el) => registerRef(gift.item.id, el)}
      position={[gift.x, gift.y, gift.z]}
      name={`dropped-gift-${gift.item.houseNumber}`}
    >
      {/* Wrapped gift box */}
      <mesh castShadow>
        <boxGeometry args={[0.92, 0.8, 0.88]} />
        <meshStandardMaterial
          color={gift.item.wrapColor}
          emissive={gift.item.wrapColor}
          emissiveIntensity={0.35}
          roughness={0.45}
        />
      </mesh>
      <mesh>
        <boxGeometry args={[0.96, 0.84, 0.16]} />
        <meshStandardMaterial color="#ffd86b" metalness={0.5} roughness={0.28} />
      </mesh>
      <mesh>
        <boxGeometry args={[0.16, 0.84, 0.92]} />
        <meshStandardMaterial color="#ffd86b" metalness={0.5} roughness={0.28} />
      </mesh>

      {/* Soft glowing catch aura ring so falling gifts pop at night */}
      <mesh position={[0, 0, 0]}>
        <torusGeometry args={[1.05, 0.045, 6, 20]} />
        <meshBasicMaterial color="#ffe58f" transparent opacity={0.65} />
      </mesh>

      {/* Dev-only gift catch-radius debug sphere */}
      {showDebug && (
        <mesh>
          <sphereGeometry args={[HAZARDS_CONFIG.giftCatchRadius, 12, 10]} />
          <meshBasicMaterial color="#ffd85c" wireframe transparent opacity={0.6} />
        </mesh>
      )}

      {/* Parachute cords */}
      {[
        [-0.36, -0.36],
        [0.36, -0.36],
        [-0.36, 0.36],
        [0.36, 0.36],
      ].map(([cx, cz]) => (
        <mesh
          key={`${cx}-${cz}`}
          position={[cx * 1.15, 0.98, cz * 1.15]}
          rotation={[cz * 0.65, 0, -cx * 0.65]}
        >
          <cylinderGeometry args={[0.018, 0.018, 1.35, 5]} />
          <meshBasicMaterial color="#eef4ff" />
        </mesh>
      ))}

      {/* Small domed parachute canopy */}
      <mesh position={[0, 1.52, 0]}>
        <sphereGeometry args={[1.02, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
        <meshStandardMaterial
          color="#fff6e0"
          emissive="#ffdfa0"
          emissiveIntensity={0.25}
          side={THREE.DoubleSide}
          roughness={0.75}
        />
      </mesh>
    </group>
  );
}

/**
 * Phase 7 hazard controller: spawns low-poly flapping birds between houses,
 * handles honk scare-away, bird hit + parachute gift drops that travel forward
 * with the sleigh, generous world-space sphere catching covering sleigh/Santa/reindeer,
 * and clean inventory round-trip (remove on drop, return on catch, mark lost once).
 */
export function BirdsHazard() {
  const runId = useGameStore((s) => s.runId);
  const honkEventId = useGameStore((s) => s.honkEventId);
  const showCatchDebug = useGameStore((s) => s.showCatchDebug);

  const birdGroupRef = useRef<THREE.Group>(null);
  const leftWingRef = useRef<THREE.Group>(null);
  const rightWingRef = useRef<THREE.Group>(null);
  const giftMeshRefs = useRef<Record<string, THREE.Group | null>>({});
  const debugSphereRefs = useRef<Array<THREE.Mesh | null>>([]);

  // Pre-allocated scratch math objects — zero allocations in useFrame
  const sleighPosRef = useRef(new THREE.Vector3());
  const sleighEulerRef = useRef(new THREE.Euler(0, 0, 0, 'XYZ'));
  const sleighQuatRef = useRef(new THREE.Quaternion());
  const sphereWorldRef = useRef(new THREE.Vector3());
  const giftWorldRef = useRef(new THREE.Vector3());

  const lastHonkIdRef = useRef(honkEventId);

  // React state updates ONLY when a gift drops, is caught, or is lost (never per-frame)
  const [renderedDrops, setRenderedDrops] = useState<DroppedGift[]>(() =>
    hazardRunId === runId ? [...savedDroppedGifts] : []
  );

  // Reset all hazards strictly when a new run begins (Start / Play Again)
  useEffect(() => {
    if (hazardRunId === runId) {
      setRenderedDrops([...savedDroppedGifts]);
      return;
    }
    hazardRunId = runId;
    savedEncounterGaps = generateEncounterGaps();
    savedTriggeredGaps = new Array(LEVEL_CONFIG.houses.length).fill(false);
    savedActiveBird = null;
    savedDroppedGifts = [];
    savedPrevSleighZ = null;
    giftMeshRefs.current = {};
    lastHonkIdRef.current = useGameStore.getState().honkEventId;
    setRenderedDrops([]);
    if (birdGroupRef.current) birdGroupRef.current.visible = false;
    useGameStore.getState().setBirdWarning(null);
  }, [runId]);

  // React to honk event (from H key or on-screen button)
  useEffect(() => {
    if (honkEventId === lastHonkIdRef.current) return;
    lastHonkIdRef.current = honkEventId;

    const bird = savedActiveBird;
    if (bird && bird.status === 'incoming') {
      bird.status = 'fleeing';
      useGameStore.getState().setBirdWarning(null);
    }
  }, [honkEventId]);

  useFrame((_, rawDelta) => {
    const store = useGameStore.getState();
    const sleighX = flightRef.position.x;
    const sleighY = flightRef.position.y;
    const sleighZ = flightRef.position.z;

    // Update dev catch-sphere visuals whenever enabled
    sleighPosRef.current.set(sleighX, sleighY, sleighZ);
    sleighEulerRef.current.set(
      flightRef.rotation.x,
      flightRef.rotation.y,
      flightRef.rotation.z
    );
    sleighQuatRef.current.setFromEuler(sleighEulerRef.current);

    if (import.meta.env.DEV && store.showCatchDebug) {
      for (let s = 0; s < CATCH_SPHERES.length; s++) {
        const mesh = debugSphereRefs.current[s];
        if (!mesh) continue;
        sphereWorldRef.current
          .copy(CATCH_SPHERES[s].local)
          .applyQuaternion(sleighQuatRef.current)
          .add(sleighPosRef.current);
        mesh.position.copy(sphereWorldRef.current);
      }
    }

    // Pause all hazards unless actively flying
    if (store.phase !== 'playing' || store.flightState !== 'flying') {
      savedPrevSleighZ = sleighZ;
      return;
    }

    const delta = Math.min(rawDelta, 0.05);
    const sleighDeltaZ = savedPrevSleighZ !== null ? sleighZ - savedPrevSleighZ : 0;
    savedPrevSleighZ = sleighZ;

    const { houses, bounds, movement } = LEVEL_CONFIG;

    // 1. Check if entering a valid mid-gap spawn point with safe distance before next house
    if (!savedActiveBird && savedDroppedGifts.length === 0) {
      const minClearDist = movement.forwardSpeed * HAZARDS_CONFIG.minSecondsBeforeHouse;

      for (let gapIdx = 0; gapIdx < houses.length; gapIdx++) {
        if (!savedEncounterGaps[gapIdx] || savedTriggeredGaps[gapIdx]) continue;

        const nextHouse = houses[gapIdx];
        if (!nextHouse) continue;
        if (store.lostHouseNumbers.includes(nextHouse.houseNumber)) continue;

        const prevZ = gapIdx === 0 ? LEVEL_CONFIG.startPosition.z : houses[gapIdx - 1].z;
        const triggerZ = gapIdx === 0 ? prevZ - 8 : prevZ - 9.0;
        const nextDeckRearZ = nextHouse.z + nextHouse.depth * 0.5;
        const distToHouse = sleighZ - nextDeckRearZ;

        if (sleighZ <= triggerZ && distToHouse >= minClearDist) {
          if (isInLandingZone(sleighX, sleighZ, nextHouse)) continue;

          savedTriggeredGaps[gapIdx] = true;
          const side: -1 | 1 = Math.random() < 0.5 ? -1 : 1;
          const startX = sleighX + side * 22;
          const startY = THREE.MathUtils.clamp(sleighY + 1.5, bounds.minY + 2, bounds.maxY);

          savedActiveBird = {
            status: 'incoming',
            side,
            timeRemaining: HAZARDS_CONFIG.warningSeconds,
            x: startX,
            y: startY,
            z: sleighZ - 26,
            startX,
            startY,
            wingPhase: 0,
          };

          store.setBirdWarning({ side });
          playBirdChirp();
          break;
        }
      }
    }

    // 2. Update active bird (incoming or fleeing)
    const bird = savedActiveBird;
    const birdGroup = birdGroupRef.current;

    if (bird && birdGroup) {
      birdGroup.visible = true;

      if (bird.status === 'incoming') {
        bird.timeRemaining -= delta;
        const progress = THREE.MathUtils.clamp(
          1 - bird.timeRemaining / HAZARDS_CONFIG.warningSeconds,
          0,
          1
        );
        bird.x = THREE.MathUtils.lerp(bird.startX, sleighX, progress);
        bird.y = THREE.MathUtils.lerp(bird.startY, sleighY + 0.4, progress);
        bird.z = sleighZ - THREE.MathUtils.lerp(24, 1.5, progress);
        bird.wingPhase += delta * 15;

        birdGroup.position.set(bird.x, bird.y, bird.z);
        birdGroup.rotation.set(0.08, Math.atan2(-bird.side, 0.45), bird.side * 0.15);

        if (bird.timeRemaining <= 0) {
          playHitThud();
          flightRef.shakeTimer = HAZARDS_CONFIG.shakeDurationSeconds;
          store.setBirdWarning(null);
          savedActiveBird = null;
          birdGroup.visible = false;

          // Remove up to maxDroppedGifts undelivered gifts from inventory and launch them ahead
          const candidates = store.gifts.slice(0, HAZARDS_CONFIG.maxDroppedGifts);
          if (candidates.length > 0) {
            const dropIds = candidates.map((g) => g.id);
            store.removeGiftsOnDrop(dropIds);

            const minReachableY = bounds.minY + 0.4;
            const newDrops: DroppedGift[] = candidates.map((gift, i) => {
              const lateral =
                candidates.length === 1
                  ? (Math.random() < 0.5 ? -1 : 1) * HAZARDS_CONFIG.droppedGiftSpreadX
                  : (i === 0 ? -1 : 1) * HAZARDS_CONFIG.droppedGiftSpreadX;

              const dropX = THREE.MathUtils.clamp(
                sleighX + lateral,
                bounds.minX + 1.8,
                bounds.maxX - 1.8
              );
              const dropY = THREE.MathUtils.clamp(
                sleighY + 2.5 + i * 0.45,
                bounds.minY + 2.6,
                bounds.maxY - 0.6
              );
              const dropZ = sleighZ - HAZARDS_CONFIG.droppedGiftLaunchAheadZ - i * 2.2;
              const desiredFallSpeed =
                (dropY - (minReachableY - 0.2)) / HAZARDS_CONFIG.droppedGiftCatchSeconds;

              return {
                item: { ...gift },
                x: dropX,
                y: dropY,
                z: dropZ,
                fallSpeed: THREE.MathUtils.clamp(desiredFallSpeed, 0.9, HAZARDS_CONFIG.droppedGiftFallSpeed + 0.35),
                timeLeft: HAZARDS_CONFIG.droppedGiftCatchSeconds,
                swayPhase: i * 1.9,
                resolved: false,
              };
            });

            savedDroppedGifts = [...savedDroppedGifts, ...newDrops];
            setRenderedDrops([...savedDroppedGifts]);
          }
        }
      } else {
        bird.x += bird.side * HAZARDS_CONFIG.birdScareSpeed * delta;
        bird.y += 11 * delta;
        bird.z -= 8 * delta;
        bird.wingPhase += delta * 24;

        birdGroup.position.set(bird.x, bird.y, bird.z);
        birdGroup.rotation.set(-0.35, Math.atan2(bird.side, -0.3), -bird.side * 0.35);

        if (Math.abs(bird.x - sleighX) > 36 || bird.y > bounds.maxY + 18) {
          savedActiveBird = null;
          birdGroup.visible = false;
        }
      }

      const flap = Math.sin(bird.wingPhase) * 0.72;
      if (leftWingRef.current) leftWingRef.current.rotation.z = flap;
      if (rightWingRef.current) rightWingRef.current.rotation.z = -flap;
    } else if (birdGroup) {
      birdGroup.visible = false;
    }

    // 3. Update falling parachute gifts & perform world-space catch checks via refs
    const drops = savedDroppedGifts;
    if (drops.length > 0) {
      const remaining: DroppedGift[] = [];
      let listChanged = false;
      const minReachableY = bounds.minY - 0.2;

      for (let i = 0; i < drops.length; i++) {
        const drop = drops[i];
        if (drop.resolved) continue;

        drop.timeLeft -= delta;
        drop.swayPhase += delta * 2.2;

        // Match sleigh's exact forward travel while floating gently downward within reachable limits
        drop.z += sleighDeltaZ;
        // Slowly drift closer from launch distance toward the reindeer/sleigh sweet spot
        const sweetSpotZ = sleighZ - 5.0;
        if (drop.z < sweetSpotZ) {
          drop.z = Math.min(sweetSpotZ, drop.z + 1.8 * delta);
        }

        drop.x = THREE.MathUtils.clamp(
          drop.x + Math.sin(drop.swayPhase) * 0.7 * delta,
          bounds.minX + 1.4,
          bounds.maxX - 1.4
        );
        drop.y -= drop.fallSpeed * delta;

        // Sync live mesh transform directly via ref
        const mesh = giftMeshRefs.current[drop.item.id];
        if (mesh) {
          mesh.position.set(drop.x, drop.y, drop.z);
          mesh.rotation.z = Math.sin(drop.swayPhase) * 0.14;
          giftWorldRef.current.copy(mesh.position);
        } else {
          giftWorldRef.current.set(drop.x, drop.y, drop.z);
        }

        // World-space sphere check against sleigh, Santa, wheel reindeer, and lead Rudolph
        let caught = false;
        for (let s = 0; s < CATCH_SPHERES.length; s++) {
          sphereWorldRef.current
            .copy(CATCH_SPHERES[s].local)
            .applyQuaternion(sleighQuatRef.current)
            .add(sleighPosRef.current);

          const maxDist = CATCH_SPHERES[s].radius + HAZARDS_CONFIG.giftCatchRadius;
          if (giftWorldRef.current.distanceToSquared(sphereWorldRef.current) <= maxDist * maxDist) {
            caught = true;
            break;
          }
        }

        if (caught) {
          drop.resolved = true;
          playGiftCatch();
          store.markDroppedGiftCaught(drop.item);
          delete giftMeshRefs.current[drop.item.id];
          listChanged = true;
          continue;
        }

        if (drop.timeLeft <= 0 || drop.y < minReachableY) {
          drop.resolved = true;
          store.markDroppedGiftLost(drop.item.id, drop.item.houseNumber);
          delete giftMeshRefs.current[drop.item.id];
          listChanged = true;
          continue;
        }

        remaining.push(drop);
      }

      if (listChanged) {
        savedDroppedGifts = remaining;
        setRenderedDrops([...remaining]);
      }
    }
  });

  return (
    <group name="birds-hazard-system">
      <LowPolyBird
        birdRef={birdGroupRef}
        leftWingRef={leftWingRef}
        rightWingRef={rightWingRef}
      />

      {renderedDrops.map((gift) => (
        <ParachuteGiftMesh
          key={gift.item.id}
          gift={gift}
          showDebug={Boolean(import.meta.env.DEV && showCatchDebug)}
          registerRef={(id, el) => {
            giftMeshRefs.current[id] = el;
          }}
        />
      ))}

      {/* Dev-only catch-radius debug spheres covering sleigh, Santa, and all reindeer */}
      {import.meta.env.DEV && showCatchDebug && (
        <group name="catch-debug-spheres">
          {CATCH_SPHERES.map((s, idx) => (
            <mesh
              key={idx}
              ref={(el) => {
                debugSphereRefs.current[idx] = el;
              }}
            >
              <sphereGeometry args={[s.radius, 14, 12]} />
              <meshBasicMaterial color="#5eff9a" wireframe transparent opacity={0.5} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}
