import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { playBirdChirp, playGiftCatch, playHitThud } from '../audio/soundEffects';
import {
  BIRD_TYPES,
  HAZARDS_CONFIG,
  pickBirdTypeForLevel,
  type BirdTypeConfig,
} from '../config/hazardsConfig';
import { getLevelConfig, isInLandingZone } from '../config/levelConfig';
import { flightRef } from '../state/flightRef';
import { useGameStore, type GiftItem } from '../store/gameStore';
import { GiftShapeMesh } from './GiftShapeMesh';

interface ActiveBird {
  status: 'incoming' | 'fleeing';
  config: BirdTypeConfig;
  side: -1 | 1;
  timeRemaining: number;
  totalWarning: number;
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
 * Uses the level's planned 8s bird gaps directly so birds are guaranteed in
 * at least every second gap starting with the first (never random-chance only).
 */
function getPlannedBirdGaps(birdGaps: boolean[], enabled: boolean): boolean[] {
  if (!enabled) return new Array(birdGaps.length).fill(false);
  return [...birdGaps];
}

const OUTLINE_COLOR = '#121824';

function LowPolyBird({
  config,
  birdRef,
  leftWingRef,
  rightWingRef,
  showDebug,
}: {
  config: BirdTypeConfig;
  birdRef: React.RefObject<THREE.Group>;
  leftWingRef: React.RefObject<THREE.Group>;
  rightWingRef: React.RefObject<THREE.Group>;
  showDebug: boolean;
}) {
  const isOwl = config.kind === 'owl';
  const isFalcon = config.kind === 'falcon';
  const wingLen = isOwl ? 1.8 : isFalcon ? 1.6 : 1.72;
  const wingDepth = isOwl ? 0.96 : isFalcon ? 0.56 : 0.76;
  const wingSweep = isFalcon ? -0.45 : isOwl ? 0.08 : 0.16;
  const tipLen = wingLen * 0.34;
  const mainWingLen = wingLen - tipLen;
  const outlinePad = 0.11;

  return (
    <group ref={birdRef} visible={false} name={`hazard-bird-${config.kind}`}>
      {/* Flat-lit high-contrast solid colours (no glow/emissive, fog excluded) + thin dark outline */}
      <group scale={config.scale}>
        {/* Body */}
        <group scale={isOwl ? [1.22, 1.12, 0.98] : isFalcon ? [0.85, 0.78, 1.25] : [1, 1, 1]}>
          <mesh>
            <boxGeometry args={[0.78, 0.58, 1.15]} />
            <meshBasicMaterial color={config.bodyColor} fog={false} />
          </mesh>
          <mesh>
            <boxGeometry args={[0.78 + outlinePad, 0.58 + outlinePad, 1.15 + outlinePad]} />
            <meshBasicMaterial color={OUTLINE_COLOR} side={THREE.BackSide} fog={false} />
          </mesh>
        </group>

        {/* Contrasting belly */}
        <mesh position={[0, -0.18, 0.08]}>
          <boxGeometry args={[0.62, 0.26, 0.92]} />
          <meshBasicMaterial color={config.bellyColor} fog={false} />
        </mesh>

        {/* Head */}
        <group position={[0, 0.28, isOwl ? 0.45 : 0.56]}>
          <mesh>
            <sphereGeometry args={[isOwl ? 0.4 : 0.32, 10, 10]} />
            <meshBasicMaterial color={config.bodyColor} fog={false} />
          </mesh>
          <mesh>
            <sphereGeometry args={[(isOwl ? 0.4 : 0.32) + outlinePad * 0.55, 10, 10]} />
            <meshBasicMaterial color={OUTLINE_COLOR} side={THREE.BackSide} fog={false} />
          </mesh>
        </group>

        {/* Owl ear tufts */}
        {isOwl &&
          [-0.26, 0.26].map((tx) => (
            <group key={tx} position={[tx, 0.64, 0.4]} rotation={[0, 0, tx > 0 ? -0.3 : 0.3]}>
              <mesh>
                <coneGeometry args={[0.1, 0.28, 5]} />
                <meshBasicMaterial color={config.wingTipColor} fog={false} />
              </mesh>
              <mesh scale={1.25}>
                <coneGeometry args={[0.1, 0.28, 5]} />
                <meshBasicMaterial color={OUTLINE_COLOR} side={THREE.BackSide} fog={false} />
              </mesh>
            </group>
          ))}

        {/* Vivid orange beak */}
        <group position={[0, 0.22, isOwl ? 0.84 : 0.98]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh>
            <coneGeometry args={[isFalcon ? 0.14 : 0.16, isFalcon ? 0.52 : 0.42, 6]} />
            <meshBasicMaterial color={config.beakColor} fog={false} />
          </mesh>
          <mesh scale={1.22}>
            <coneGeometry args={[isFalcon ? 0.14 : 0.16, isFalcon ? 0.52 : 0.42, 6]} />
            <meshBasicMaterial color={OUTLINE_COLOR} side={THREE.BackSide} fog={false} />
          </mesh>
        </group>

        {/* High-contrast dark eyes */}
        <mesh position={[-0.18, 0.34, isOwl ? 0.72 : 0.74]}>
          <sphereGeometry args={[isOwl ? 0.085 : 0.068, 6, 6]} />
          <meshBasicMaterial color="#181c24" fog={false} />
        </mesh>
        <mesh position={[0.18, 0.34, isOwl ? 0.72 : 0.74]}>
          <sphereGeometry args={[isOwl ? 0.085 : 0.068, 6, 6]} />
          <meshBasicMaterial color="#181c24" fog={false} />
        </mesh>

        {/* Tail with dark tip contrast & outline */}
        <group position={[0, 0.08, isFalcon ? -1.02 : -0.82]} rotation={[-0.18, 0, 0]}>
          <mesh>
            <boxGeometry args={[isFalcon ? 0.38 : 0.68, 0.12, isFalcon ? 1.05 : 0.62]} />
            <meshBasicMaterial color={config.wingTipColor} fog={false} />
          </mesh>
          <mesh>
            <boxGeometry
              args={[
                (isFalcon ? 0.38 : 0.68) + outlinePad,
                0.12 + outlinePad * 0.9,
                (isFalcon ? 1.05 : 0.62) + outlinePad,
              ]}
            />
            <meshBasicMaterial color={OUTLINE_COLOR} side={THREE.BackSide} fog={false} />
          </mesh>
        </group>

        {/* Left hinged flapping wing + darker wing tip + thin dark outline */}
        <group ref={leftWingRef} position={[-0.38, 0.14, 0]}>
          <group rotation={[0, wingSweep, 0]}>
            <mesh position={[-mainWingLen * 0.5, 0, 0]}>
              <boxGeometry args={[mainWingLen, 0.13, wingDepth]} />
              <meshBasicMaterial color={config.wingColor} fog={false} />
            </mesh>
            <mesh position={[-mainWingLen * 0.5, 0, 0]}>
              <boxGeometry
                args={[mainWingLen + outlinePad, 0.13 + outlinePad * 0.9, wingDepth + outlinePad]}
              />
              <meshBasicMaterial color={OUTLINE_COLOR} side={THREE.BackSide} fog={false} />
            </mesh>
            <mesh position={[-(mainWingLen + tipLen * 0.5), 0, 0]}>
              <boxGeometry args={[tipLen, 0.12, wingDepth * 0.86]} />
              <meshBasicMaterial color={config.wingTipColor} fog={false} />
            </mesh>
            <mesh position={[-(mainWingLen + tipLen * 0.5), 0, 0]}>
              <boxGeometry
                args={[tipLen + outlinePad, 0.12 + outlinePad * 0.9, wingDepth * 0.86 + outlinePad]}
              />
              <meshBasicMaterial color={OUTLINE_COLOR} side={THREE.BackSide} fog={false} />
            </mesh>
          </group>
        </group>

        {/* Right hinged flapping wing + darker wing tip + thin dark outline */}
        <group ref={rightWingRef} position={[0.38, 0.14, 0]}>
          <group rotation={[0, -wingSweep, 0]}>
            <mesh position={[mainWingLen * 0.5, 0, 0]}>
              <boxGeometry args={[mainWingLen, 0.13, wingDepth]} />
              <meshBasicMaterial color={config.wingColor} fog={false} />
            </mesh>
            <mesh position={[mainWingLen * 0.5, 0, 0]}>
              <boxGeometry
                args={[mainWingLen + outlinePad, 0.13 + outlinePad * 0.9, wingDepth + outlinePad]}
              />
              <meshBasicMaterial color={OUTLINE_COLOR} side={THREE.BackSide} fog={false} />
            </mesh>
            <mesh position={[mainWingLen + tipLen * 0.5, 0, 0]}>
              <boxGeometry args={[tipLen, 0.12, wingDepth * 0.86]} />
              <meshBasicMaterial color={config.wingTipColor} fog={false} />
            </mesh>
            <mesh position={[mainWingLen + tipLen * 0.5, 0, 0]}>
              <boxGeometry
                args={[tipLen + outlinePad, 0.12 + outlinePad * 0.9, wingDepth * 0.86 + outlinePad]}
              />
              <meshBasicMaterial color={OUTLINE_COLOR} side={THREE.BackSide} fog={false} />
            </mesh>
          </group>
        </group>
      </group>

      {/* Dev-only bird hit-radius sphere matching wingspan */}
      {showDebug && (
        <mesh>
          <sphereGeometry args={[config.hitRadius, 12, 10]} />
          <meshBasicMaterial color="#ff7366" wireframe transparent opacity={0.65} fog={false} />
        </mesh>
      )}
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
      {/* Wrapped gift shape matching house gift */}
      <GiftShapeMesh
        shape={gift.item.shape}
        wrapColor={gift.item.wrapColor}
        ribbonColor={gift.item.ribbonColor}
        scale={1.65}
        emissiveIntensity={0.35}
      />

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
  const [renderedBirdConfig, setRenderedBirdConfig] = useState<BirdTypeConfig>(
    () => savedActiveBird?.config ?? BIRD_TYPES[1]
  );

  // Reset all hazards strictly when a new run begins (Start / Play Again)
  useEffect(() => {
    if (hazardRunId === runId) {
      setRenderedDrops([...savedDroppedGifts]);
      return;
    }
    const store = useGameStore.getState();
    const level = getLevelConfig(store.currentLevelId);
    hazardRunId = runId;
    savedEncounterGaps = getPlannedBirdGaps(level.birdGaps, level.hazards.birdsEnabled);
    savedTriggeredGaps = new Array(level.houses.length).fill(false);
    savedActiveBird = null;
    savedDroppedGifts = [];
    savedPrevSleighZ = null;
    giftMeshRefs.current = {};
    lastHonkIdRef.current = store.honkEventId;
    setRenderedDrops([]);
    if (birdGroupRef.current) birdGroupRef.current.visible = false;
    if (flightRef.activeHazardType === 'bird') {
      flightRef.activeHazardType = 'none';
    }
    store.setBirdWarning(null);
  }, [runId]);

  // Dev-only shortcut: press B while flying to spawn a bird instantly for testing
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.code !== 'KeyB') return;
      const store = useGameStore.getState();
      if (store.phase !== 'playing' || store.isPaused || store.flightState !== 'flying') return;

      const { bounds } = getLevelConfig(store.currentLevelId);
      const birdConfig = BIRD_TYPES[Math.floor(Math.random() * BIRD_TYPES.length)];
      const warningSec = Math.max(1.5, birdConfig.warningSeconds);
      const side: -1 | 1 = Math.random() < 0.5 ? -1 : 1;
      const startX = THREE.MathUtils.clamp(
        flightRef.position.x + side * 12.5,
        bounds.minX + 1,
        bounds.maxX - 1
      );
      const startY = THREE.MathUtils.clamp(
        flightRef.position.y + 1.1,
        bounds.minY + 2,
        bounds.maxY - 0.5
      );

      flightRef.activeHazardType = 'bird';
      savedActiveBird = {
        status: 'incoming',
        config: birdConfig,
        side,
        timeRemaining: warningSec,
        totalWarning: warningSec,
        x: startX,
        y: startY,
        z: flightRef.position.z - 22,
        startX,
        startY,
        wingPhase: 0,
      };
      setRenderedBirdConfig(birdConfig);
      store.setBirdWarning({ side, label: birdConfig.label, speedTier: birdConfig.speedTier });
      playBirdChirp();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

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

    // Pause all hazards while paused or outside active flight
    if (store.phase !== 'playing' || store.isPaused || store.flightState !== 'flying') {
      savedPrevSleighZ = sleighZ;
      return;
    }

    const level = getLevelConfig(store.currentLevelId);
    if (!level.hazards.birdsEnabled) return;

    const delta = Math.min(rawDelta, 0.05);
    const sleighDeltaZ = savedPrevSleighZ !== null ? sleighZ - savedPrevSleighZ : 0;
    savedPrevSleighZ = sleighZ;

    const { houses, bounds, movement } = level;

    // 1. Check if entering a valid mid-gap spawn point (never overlap with snow or landing zone)
    if (
      !savedActiveBird &&
      savedDroppedGifts.length === 0 &&
      flightRef.activeHazardType === 'none'
    ) {
      const minClearDist = movement.forwardSpeed * HAZARDS_CONFIG.minSecondsBeforeHouse;

      for (let gapIdx = 0; gapIdx < houses.length; gapIdx++) {
        if (!savedEncounterGaps[gapIdx] || savedTriggeredGaps[gapIdx]) continue;

        const nextHouse = houses[gapIdx];
        if (!nextHouse) continue;
        if (store.lostHouseNumbers.includes(nextHouse.houseNumber)) continue;

        const prevZ = gapIdx === 0 ? level.startPosition.z : houses[gapIdx - 1].z;
        const triggerZ = gapIdx === 0 ? prevZ - 8 : prevZ - 16.0;
        const nextDeckRearZ = nextHouse.z + nextHouse.depth * 0.5;
        const distToHouse = sleighZ - nextDeckRearZ;

        // Planned 8s bird gaps give plenty of clear sky for warning + honk/catch before landing zone
        if (sleighZ <= triggerZ && distToHouse >= minClearDist) {
          if (isInLandingZone(sleighX, sleighZ, nextHouse, level)) continue;

          savedTriggeredGaps[gapIdx] = true;
          flightRef.activeHazardType = 'bird';
          const birdConfig = pickBirdTypeForLevel(level.id);
          const warningSec = Math.max(1.5, birdConfig.warningSeconds);
          const side: -1 | 1 = Math.random() < 0.5 ? -1 : 1;
          const startX = THREE.MathUtils.clamp(
            sleighX + side * 12.5,
            bounds.minX + 1,
            bounds.maxX - 1
          );
          const startY = THREE.MathUtils.clamp(sleighY + 1.1, bounds.minY + 2, bounds.maxY - 0.5);

          savedActiveBird = {
            status: 'incoming',
            config: birdConfig,
            side,
            timeRemaining: warningSec,
            totalWarning: warningSec,
            x: startX,
            y: startY,
            z: sleighZ - 22,
            startX,
            startY,
            wingPhase: 0,
          };

          setRenderedBirdConfig(birdConfig);
          store.setBirdWarning({ side, label: birdConfig.label, speedTier: birdConfig.speedTier });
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
          1 - bird.timeRemaining / bird.totalWarning,
          0,
          1
        );
        bird.x = THREE.MathUtils.lerp(bird.startX, sleighX, progress);
        bird.y = THREE.MathUtils.lerp(bird.startY, sleighY + 0.4, progress);
        bird.z = sleighZ - THREE.MathUtils.lerp(22, 1.5, progress);
        bird.wingPhase += delta * bird.config.wingFlapSpeed;

        birdGroup.position.set(bird.x, bird.y, bird.z);
        birdGroup.rotation.set(0.08, Math.atan2(-bird.side, 0.45), bird.side * 0.15);

        // World-space hit check using the bird's shrunk hitRadius matched to its wingspan
        const birdHitDist = bird.config.hitRadius + 1.85;
        const dxHit = bird.x - sleighX;
        const dyHit = bird.y - (sleighY + 0.4);
        const dzHit = bird.z - (sleighZ - 1.5);
        const isWithinHitArea =
          dxHit * dxHit + dyHit * dyHit + dzHit * dzHit <= birdHitDist * birdHitDist;

        if (bird.timeRemaining <= 0) {
          if (isWithinHitArea) {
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
          } else {
            bird.status = 'fleeing';
            store.setBirdWarning(null);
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

      // Larger, eye-catching wing flap arc (±67.6°)
      const flap = Math.sin(bird.wingPhase) * 1.18;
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

    // Release shared hazard mutex once both bird and all falling gifts are gone
    if (
      !savedActiveBird &&
      savedDroppedGifts.length === 0 &&
      flightRef.activeHazardType === 'bird'
    ) {
      flightRef.activeHazardType = 'none';
    }
  });

  return (
    <group name="birds-hazard-system">
      <LowPolyBird
        config={renderedBirdConfig}
        birdRef={birdGroupRef}
        leftWingRef={leftWingRef}
        rightWingRef={rightWingRef}
        showDebug={Boolean(import.meta.env.DEV && showCatchDebug)}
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
