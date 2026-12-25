import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { HAZARDS_CONFIG } from '../config/hazardsConfig';
import {
  getLevelConfig,
  getMinHouseClearanceY,
  type HousePlacement,
} from '../config/levelConfig';
import { flightRef } from '../state/flightRef';
import { touchInputRef } from '../state/inputState';
import { useGameStore, type FlightState } from '../store/gameStore';
import { Reindeer, Rein } from './Reindeer';
import { Santa } from './Santa';
import { getSharedGeometries, getSleighPalette } from './sleighMaterials';

interface TransitionCurve {
  curve: THREE.CubicBezierCurve3;
  curveLength: number;
  elapsed: number;
  duration: number;
  houseNumber: number;
}

interface GiftBoxProps {
  position: [number, number, number];
  size: [number, number, number];
  color: string;
  ribbonColor: string;
  rotationY?: number;
}

function GiftBox({ position, size, color, ribbonColor, rotationY = 0 }: GiftBoxProps) {
  const [w, h, d] = size;
  const ribbonW = Math.min(w, d) * 0.18;

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh castShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial color={color} roughness={0.48} metalness={0.05} />
      </mesh>
      <mesh>
        <boxGeometry args={[w + 0.025, h + 0.025, ribbonW]} />
        <meshStandardMaterial color={ribbonColor} metalness={0.55} roughness={0.28} />
      </mesh>
      <mesh>
        <boxGeometry args={[ribbonW, h + 0.025, d + 0.025]} />
        <meshStandardMaterial color={ribbonColor} metalness={0.55} roughness={0.28} />
      </mesh>
      {/* Top ribbon bow loops */}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * ribbonW * 0.85, h * 0.5 + 0.055, 0]}
          rotation={[0, 0, side * 0.45]}
        >
          <torusGeometry args={[ribbonW * 0.72, ribbonW * 0.22, 6, 10]} />
          <meshStandardMaterial color={ribbonColor} metalness={0.55} roughness={0.28} />
        </mesh>
      ))}
    </group>
  );
}

interface LanternProps {
  position: [number, number, number];
  side: -1 | 1;
}

function Lantern({ position, side }: LanternProps) {
  const palette = getSleighPalette();
  const shared = getSharedGeometries();

  const bracketGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.26, 0.04),
      new THREE.Vector3(side * 0.14, -0.14, -0.02),
      new THREE.Vector3(side * 0.18, 0.14, -0.01),
      new THREE.Vector3(side * 0.14, 0.24, 0),
    ]);
    return new THREE.TubeGeometry(curve, 10, 0.025, 6, false);
  }, [side]);

  useEffect(() => {
    return () => {
      bracketGeo.dispose();
    };
  }, [bracketGeo]);

  return (
    <group position={position} name={side === -1 ? 'lantern-left' : 'lantern-right'}>
      {/* Swan-neck brass bracket */}
      <mesh geometry={bracketGeo} position={[-side * 0.14, 0, 0]} material={palette.antiqueBrass} />

      {/* Hanging ring */}
      <mesh position={[0, 0.22, 0]} material={palette.goldTrim}>
        <torusGeometry args={[0.04, 0.01, 6, 10]} />
      </mesh>
      {/* Domed lantern cap */}
      <mesh position={[0, 0.15, 0]} material={palette.antiqueBrass}>
        <coneGeometry args={[0.13, 0.11, 6]} />
      </mesh>
      <mesh position={[0, 0.095, 0]} material={palette.goldTrim}>
        <cylinderGeometry args={[0.115, 0.115, 0.025, 6]} />
      </mesh>
      {/* Glowing warm glass core */}
      <mesh position={[0, 0, 0]} material={palette.lanternGlass}>
        <cylinderGeometry args={[0.088, 0.078, 0.17, 6]} />
      </mesh>
      {/* 4 slender corner cage bars */}
      {[0, Math.PI / 2, Math.PI, Math.PI * 1.5].map((angle) => (
        <mesh
          key={angle}
          position={[Math.cos(angle) * 0.096, 0, Math.sin(angle) * 0.096]}
          material={palette.antiqueBrass}
        >
          <cylinderGeometry args={[0.011, 0.011, 0.19, 5]} />
        </mesh>
      ))}
      {/* Brass base & finial */}
      <mesh position={[0, -0.1, 0]} material={palette.goldTrim}>
        <cylinderGeometry args={[0.105, 0.075, 0.055, 6]} />
      </mesh>
      <mesh
        geometry={shared.studSphere}
        position={[0, -0.145, 0]}
        material={palette.goldTrim}
      />
    </group>
  );
}

export function Sleigh() {
  const groupRef = useRef<THREE.Group>(null);
  const gallopPhaseRef = useRef(0);
  const gallopBlendRef = useRef(useGameStore.getState().flightState === 'landed' ? 0 : 1);
  const keysRef = useRef<Record<string, boolean>>({});
  const finishTriggeredRef = useRef(false);
  const flightStateRef = useRef<FlightState>(useGameStore.getState().flightState);
  const transitionRef = useRef<TransitionCurve | null>(null);
  const approachHouseRef = useRef<number | null>(null);
  const tempPointRef = useRef(new THREE.Vector3());
  const tempTangentRef = useRef(new THREE.Vector3());

  const phase = useGameStore((s) => s.phase);
  const headlightOn = useGameStore((s) => s.headlightOn);
  const runId = useGameStore((s) => s.runId);
  const completeLevel = useGameStore((s) => s.completeLevel);

  const palette = getSleighPalette();
  const shared = getSharedGeometries();

  // Build curved sleigh hull, gold trims, runners, front scroll, and toy sack once
  const sleighGeoms = useMemo(() => {
    // Side panel silhouette in (x = z_world, y = y_world), then rotated -90° around Y
    const panelShape = new THREE.Shape();
    panelShape.moveTo(-1.46, 0.66);
    panelShape.bezierCurveTo(-1.26, 0.78, -1.06, 0.72, -0.82, 0.42);
    panelShape.bezierCurveTo(-0.58, 0.28, 0.14, 0.28, 0.44, 0.50);
    panelShape.bezierCurveTo(0.76, 0.74, 1.14, 1.00, 1.50, 1.12);
    panelShape.quadraticCurveTo(1.66, 1.10, 1.62, 0.94);
    panelShape.bezierCurveTo(1.58, 0.54, 1.48, 0.04, 1.38, -0.18);
    panelShape.quadraticCurveTo(1.22, -0.44, 0.88, -0.44);
    panelShape.lineTo(-0.62, -0.44);
    panelShape.bezierCurveTo(-1.04, -0.44, -1.36, -0.14, -1.52, 0.32);
    panelShape.quadraticCurveTo(-1.60, 0.56, -1.46, 0.66);

    const sidePanelGeo = new THREE.ExtrudeGeometry(panelShape, {
      depth: 0.11,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.025,
      bevelSegments: 2,
      curveSegments: 14,
    });
    sidePanelGeo.translate(0, 0, -0.055);
    sidePanelGeo.rotateY(-Math.PI / 2);
    sidePanelGeo.computeVertexNormals();

    // Sweeping curved gold top rim trim matching the side panel crest
    const topRimCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.66, -1.46),
      new THREE.Vector3(0, 0.73, -1.16),
      new THREE.Vector3(0, 0.42, -0.82),
      new THREE.Vector3(0, 0.31, -0.22),
      new THREE.Vector3(0, 0.50, 0.44),
      new THREE.Vector3(0, 0.88, 1.08),
      new THREE.Vector3(0, 1.12, 1.50),
      new THREE.Vector3(0, 0.94, 1.62),
    ]);
    const topRimGeo = new THREE.TubeGeometry(topRimCurve, 26, 0.052, 8, false);

    // Ornate exterior gold S-scroll flourish on each sleigh side
    const scrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.04, -0.92),
      new THREE.Vector3(0, -0.16, -0.52),
      new THREE.Vector3(0, 0.02, 0.04),
      new THREE.Vector3(0, 0.24, 0.66),
      new THREE.Vector3(0, 0.62, 1.12),
      new THREE.Vector3(0, 0.82, 1.32),
      new THREE.Vector3(0, 0.70, 1.40),
    ]);
    const scrollGeo = new THREE.TubeGeometry(scrollCurve, 22, 0.026, 6, false);

    // Curved front dashboard shell with classic scrolled lip
    const prowCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.40, -0.82),
      new THREE.Vector3(0, -0.26, -1.16),
      new THREE.Vector3(0, 0.14, -1.42),
      new THREE.Vector3(0, 0.52, -1.48),
      new THREE.Vector3(0, 0.72, -1.36),
      new THREE.Vector3(0, 0.76, -1.18),
    ]);
    const prowGeo = new THREE.TubeGeometry(prowCurve, 18, 0.075, 8, false);

    // Wide solid curved front & rear shells built by extruding along X
    const frontShellShape = new THREE.Shape();
    frontShellShape.moveTo(-0.82, -0.42);
    frontShellShape.bezierCurveTo(-1.14, -0.36, -1.40, -0.06, -1.50, 0.34);
    frontShellShape.quadraticCurveTo(-1.56, 0.62, -1.40, 0.72);
    frontShellShape.quadraticCurveTo(-1.26, 0.78, -1.16, 0.66);
    frontShellShape.quadraticCurveTo(-1.26, 0.58, -1.34, 0.48);
    frontShellShape.bezierCurveTo(-1.38, 0.16, -1.16, -0.18, -0.82, -0.30);
    frontShellShape.closePath();

    const frontShellGeo = new THREE.ExtrudeGeometry(frontShellShape, {
      depth: 1.80,
      bevelEnabled: false,
      curveSegments: 12,
    });
    frontShellGeo.translate(0, 0, -0.90);
    frontShellGeo.rotateY(-Math.PI / 2);
    frontShellGeo.computeVertexNormals();

    // Curved rear backrest shell
    const rearShellShape = new THREE.Shape();
    rearShellShape.moveTo(1.22, -0.38);
    rearShellShape.quadraticCurveTo(1.40, -0.22, 1.48, 0.16);
    rearShellShape.bezierCurveTo(1.56, 0.52, 1.62, 0.88, 1.56, 1.08);
    rearShellShape.lineTo(1.46, 1.12);
    rearShellShape.bezierCurveTo(1.50, 0.88, 1.46, 0.52, 1.38, 0.18);
    rearShellShape.quadraticCurveTo(1.30, -0.16, 1.12, -0.30);
    rearShellShape.closePath();

    const rearShellGeo = new THREE.ExtrudeGeometry(rearShellShape, {
      depth: 1.80,
      bevelEnabled: false,
      curveSegments: 12,
    });
    rearShellGeo.translate(0, 0, -0.90);
    rearShellGeo.rotateY(-Math.PI / 2);
    rearShellGeo.computeVertexNormals();

    // Classic Victorian curved golden sleigh runner
    const runnerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.44, 1.78),
      new THREE.Vector3(0, -0.48, 1.94),
      new THREE.Vector3(0, -0.70, 1.86),
      new THREE.Vector3(0, -0.82, 1.50),
      new THREE.Vector3(0, -0.82, -1.06),
      new THREE.Vector3(0, -0.68, -1.56),
      new THREE.Vector3(0, -0.32, -1.88),
      new THREE.Vector3(0, 0.08, -1.84),
      new THREE.Vector3(0, 0.18, -1.60),
      new THREE.Vector3(0, 0.02, -1.50),
    ]);
    const runnerGeo = new THREE.TubeGeometry(runnerCurve, 34, 0.056, 8, false);

    // Bulging toy sack (LatheGeometry with ruffled gathered neck)
    const sackPts = [
      new THREE.Vector2(0.01, 0.0),
      new THREE.Vector2(0.38, 0.02),
      new THREE.Vector2(0.50, 0.22),
      new THREE.Vector2(0.52, 0.48),
      new THREE.Vector2(0.42, 0.72),
      new THREE.Vector2(0.22, 0.88),
      new THREE.Vector2(0.18, 0.96),
      new THREE.Vector2(0.27, 1.12),
      new THREE.Vector2(0.16, 1.16),
      new THREE.Vector2(0.01, 1.06),
    ];
    const sackGeo = new THREE.LatheGeometry(sackPts, 14);

    return {
      sidePanelGeo,
      topRimGeo,
      scrollGeo,
      prowGeo,
      frontShellGeo,
      rearShellGeo,
      runnerGeo,
      sackGeo,
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(sleighGeoms).forEach((g) => g.dispose());
    };
  }, [sleighGeoms]);

  // Keyboard input listeners (no React state updates per frame)
  useEffect(() => {
    const startTakeoffSequence = () => {
      const store = useGameStore.getState();
      const { landing, startPosition } = getLevelConfig(store.currentLevelId);
      const houseNumber = store.landedHouseNumber ?? 0;

      const p0 = new THREE.Vector3(
        flightRef.position.x,
        flightRef.position.y,
        flightRef.position.z
      );
      const p3 = new THREE.Vector3(
        p0.x,
        startPosition.y,
        p0.z - landing.takeoffDistanceZ
      );
      const p1 = new THREE.Vector3(
        p0.x,
        p0.y + 0.6,
        p0.z - landing.takeoffDistanceZ * 0.28
      );
      const p2 = new THREE.Vector3(
        p0.x,
        startPosition.y - 0.4,
        p0.z - landing.takeoffDistanceZ * 0.72
      );

      const takeoffCurve = new THREE.CubicBezierCurve3(p0, p1, p2, p3);
      transitionRef.current = {
        curve: takeoffCurve,
        curveLength: takeoffCurve.getLength(),
        elapsed: 0,
        duration: landing.takeoffDuration,
        houseNumber,
      };
      flightStateRef.current = 'takingOff';
      keysRef.current = {};
      store.beginTakeoff();
    };

    const clearKeys = () => {
      keysRef.current = {};
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight' ||
        e.code === 'Space'
      ) {
        e.preventDefault();
      }

      if (e.code === 'Escape') {
        if (e.repeat) return;
        const store = useGameStore.getState();
        if (store.phase === 'playing') {
          store.togglePause();
        }
        return;
      }

      if (e.code === 'KeyM') {
        if (e.repeat) return;
        useGameStore.getState().toggleMute();
        return;
      }

      if (e.code === 'KeyL') {
        if (e.repeat) return;
        const store = useGameStore.getState();
        if (store.phase === 'playing' && !store.isPaused) {
          store.toggleHeadlight();
        }
        return;
      }

      if (e.code === 'KeyC') {
        if (e.repeat) return;
        const store = useGameStore.getState();
        if (
          store.phase === 'playing' &&
          !store.isPaused &&
          store.deliveryState !== 'enteringChimney' &&
          store.deliveryState !== 'insideRoom' &&
          store.deliveryState !== 'exitingChimney'
        ) {
          store.toggleCameraMode();
        }
        return;
      }

      if (e.code === 'KeyH') {
        if (e.repeat) return;
        const store = useGameStore.getState();
        if (store.phase === 'playing' && !store.isPaused && flightStateRef.current === 'flying') {
          store.triggerHonk();
        }
        return;
      }

      if (e.code === 'KeyE') {
        if (e.repeat) return;
        const store = useGameStore.getState();
        if (
          store.phase === 'playing' &&
          !store.isPaused &&
          flightStateRef.current === 'landed' &&
          store.deliveryState === 'readyToEnter'
        ) {
          store.beginEnterChimney();
        }
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        return;
      }

      keysRef.current[e.code] = true;
    };

    const handleTakeoffRequest = () => {
      const store = useGameStore.getState();
      if (
        store.phase === 'playing' &&
        !store.isPaused &&
        flightStateRef.current === 'landed' &&
        store.canTakeOff &&
        (store.deliveryState === 'readyToTakeOff' || store.deliveryState === 'noGift')
      ) {
        startTakeoffSequence();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', clearKeys);
    window.addEventListener('santa-takeoff-request', handleTakeoffRequest);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', clearKeys);
      window.removeEventListener('santa-takeoff-request', handleTakeoffRequest);
    };
  }, []);

  // Reset transform and input state cleanly whenever a new run begins
  useEffect(() => {
    const storeState = useGameStore.getState();
    finishTriggeredRef.current = false;
    keysRef.current = {};
    gallopPhaseRef.current = 0;
    gallopBlendRef.current = storeState.flightState === 'landed' ? 0 : 1;
    flightStateRef.current = storeState.flightState;
    transitionRef.current = null;
    approachHouseRef.current = null;

    if (groupRef.current) {
      groupRef.current.position.set(
        flightRef.position.x,
        flightRef.position.y,
        flightRef.position.z
      );
      groupRef.current.rotation.set(
        flightRef.rotation.x,
        flightRef.rotation.y,
        flightRef.rotation.z
      );
    }
  }, [runId]);

  useFrame((_, rawDelta) => {
    const storeTop = useGameStore.getState();
    if (storeTop.isPaused) return;

    const delta = Math.min(rawDelta, 0.05);
    const group = groupRef.current;
    if (!group) return;

    const level = getLevelConfig(storeTop.currentLevelId);
    const { bounds, movement, landing, startPosition, finishZ, totalDistance } = level;
    flightRef.elapsed += delta;

    if (phase === 'menu') {
      gallopPhaseRef.current += delta * 4.5;
      gallopBlendRef.current = 1;
      const bob = Math.sin(flightRef.elapsed * 2.0) * 0.25;
      group.position.set(startPosition.x, startPosition.y + bob, startPosition.z);
      group.rotation.set(Math.sin(flightRef.elapsed * 1.4) * 0.03, 0, Math.cos(flightRef.elapsed * 1.1) * 0.04);

      flightRef.position.x = group.position.x;
      flightRef.position.y = group.position.y;
      flightRef.position.z = group.position.z;
      flightRef.velocity.x = 0;
      flightRef.velocity.y = 0;
      flightRef.velocity.z = 0;
      return;
    }

    if (phase === 'playing') {
      const store = useGameStore.getState();
      const state = flightStateRef.current;

      if (state === 'flying') {
        const keys = keysRef.current;
        const right = keys.KeyD || keys.ArrowRight ? 1 : 0;
        const left = keys.KeyA || keys.ArrowLeft ? 1 : 0;
        const up = keys.KeyW || keys.ArrowUp ? 1 : 0;
        const down = keys.KeyS || keys.ArrowDown ? 1 : 0;

        const keyX = right - left;
        const keyY = up - down;
        const inputX = Math.abs(touchInputRef.x) > 0.01 ? touchInputRef.x : keyX;
        const inputY = Math.abs(touchInputRef.y) > 0.01 ? touchInputRef.y : keyY;
        const holdingDown = down === 1 || touchInputRef.y < -0.35;
        const holdingUpNow = up === 1 || touchInputRef.y > 0.35;

        // Find any house whose wide landing zone the sleigh is currently approaching or over.
        // Santa can land at EVERY house (even delivered or lost-gift houses).
        let activeLandingHouse: HousePlacement | null = null;
        for (let i = 0; i < level.houses.length; i++) {
          const h = level.houses[i];
          const inX = Math.abs(flightRef.position.x - h.x) <= landing.zoneHalfWidth;
          const inZ =
            flightRef.position.z <= h.z + h.depth * 0.5 + landing.zoneStartAheadZ &&
            flightRef.position.z >= h.z - h.depth * 0.5 - 2.0;
          if (inX && inZ) {
            activeLandingHouse = h;
            break;
          }
        }

        const isManuallyDescending = activeLandingHouse !== null && holdingDown && !holdingUpNow;
        const deckRestY = activeLandingHouse
          ? activeLandingHouse.deckY + landing.runnerRestOffsetY
          : bounds.minY;
        const heightAboveDeck = activeLandingHouse
          ? Math.max(0, flightRef.position.y - deckRestY)
          : 99;

        const targetVx = inputX * movement.maxLateralSpeed;
        const targetVy = isManuallyDescending
          ? -Math.min(movement.maxVerticalSpeed * 0.72, 2.2 + heightAboveDeck * 0.85)
          : inputY * movement.maxVerticalSpeed;

        // Ease forward speed smoothly down to stop as Santa descends onto the roof deck.
        // Releasing S immediately stops descent and accelerates forward again.
        let targetVz = movement.forwardSpeed;
        if (isManuallyDescending && activeLandingHouse) {
          const overDeck =
            flightRef.position.z <= activeLandingHouse.z + activeLandingHouse.depth * 0.5 + 3.0;
          const factor = overDeck
            ? THREE.MathUtils.clamp(heightAboveDeck / 5.2, 0.0, 1.0)
            : THREE.MathUtils.clamp(heightAboveDeck / 4.4, 0.42, 1.0);
          targetVz = movement.forwardSpeed * factor;
        }

        const rateX = inputX !== 0 ? movement.acceleration : movement.damping;
        const rateY = inputY !== 0 ? movement.acceleration : movement.damping * 1.65;

        const blendX = 1 - Math.exp(-rateX * delta);
        const blendY = 1 - Math.exp(-rateY * delta);
        const blendZ = 1 - Math.exp(-4.2 * delta);

        flightRef.velocity.x += (targetVx - flightRef.velocity.x) * blendX;
        flightRef.velocity.y += (targetVy - flightRef.velocity.y) * blendY;
        flightRef.velocity.z += (targetVz - flightRef.velocity.z) * blendZ;

        flightRef.position.x += flightRef.velocity.x * delta;
        flightRef.position.y += flightRef.velocity.y * delta;
        flightRef.position.z -= flightRef.velocity.z * delta;

        // Clamp to play area horizontal bounds
        if (flightRef.position.x < bounds.minX) {
          flightRef.position.x = bounds.minX;
          if (flightRef.velocity.x < 0) flightRef.velocity.x = 0;
        } else if (flightRef.position.x > bounds.maxX) {
          flightRef.position.x = bounds.maxX;
          if (flightRef.velocity.x > 0) flightRef.velocity.x = 0;
        }

        // Prevent clipping through roofs: allow lowering to deckRestY ONLY when descending over a deck
        const minSafeY = activeLandingHouse && (isManuallyDescending || flightRef.position.y < activeLandingHouse.deckY + activeLandingHouse.chimneyHeight + level.clearance.roofMargin)
          ? deckRestY
          : getMinHouseClearanceY(flightRef.position.x, flightRef.position.z, level);
        if (flightRef.position.y < minSafeY) {
          flightRef.position.y = minSafeY;
          if (flightRef.velocity.y < 0) flightRef.velocity.y = 0;
        } else if (flightRef.position.y > bounds.maxY) {
          flightRef.position.y = bounds.maxY;
          if (flightRef.velocity.y > 0) flightRef.velocity.y = 0;
        }

        // Complete manual touchdown when runners kiss the flat roof deck while holding S
        if (
          isManuallyDescending &&
          activeLandingHouse &&
          flightRef.position.y <= deckRestY + 0.14 &&
          flightRef.position.z <= activeLandingHouse.z + activeLandingHouse.depth * 0.5 + 3.5 &&
          flightRef.position.z >= activeLandingHouse.z - activeLandingHouse.depth * 0.5 - 2.0
        ) {
          flightRef.position.x = THREE.MathUtils.clamp(
            flightRef.position.x,
            activeLandingHouse.x - 1.8,
            activeLandingHouse.x + 1.8
          );
          flightRef.position.y = deckRestY;
          flightRef.position.z = THREE.MathUtils.clamp(
            flightRef.position.z,
            activeLandingHouse.z - 1.2,
            activeLandingHouse.z + 3.6
          );
          flightRef.velocity.x = 0;
          flightRef.velocity.y = 0;
          flightRef.velocity.z = 0;
          flightRef.rotation.x = 0;
          flightRef.rotation.y = 0;
          flightRef.rotation.z = 0;
          gallopBlendRef.current = 0;
          approachHouseRef.current = null;
          flightStateRef.current = 'landed';
          store.enterLanded(activeLandingHouse.houseNumber);
        } else {
          // Smooth bank/pitch/yaw tilt proportional to velocity
          const normX = flightRef.velocity.x / movement.maxLateralSpeed;
          const normY = flightRef.velocity.y / movement.maxVerticalSpeed;
          const targetRoll = -normX * movement.maxRoll;
          const targetPitch = normY * movement.maxPitch;
          const targetYaw = -normX * movement.maxYaw;
          const tiltBlend = 1 - Math.exp(-movement.tiltSmoothing * delta);

          flightRef.rotation.x += (targetPitch - flightRef.rotation.x) * tiltBlend;
          flightRef.rotation.y += (targetYaw - flightRef.rotation.y) * tiltBlend;
          flightRef.rotation.z += (targetRoll - flightRef.rotation.z) * tiltBlend;

          const speedRatio = THREE.MathUtils.clamp(
            flightRef.velocity.z / movement.forwardSpeed,
            0.15,
            1
          );
          gallopPhaseRef.current += delta * 8.2 * speedRatio;
          gallopBlendRef.current +=
            (speedRatio - gallopBlendRef.current) * (1 - Math.exp(-6.0 * delta));

          // Skip lost houses only for HUD target/missed logic (still landable manually)
          if (store.lostHouseNumbers.length > 0) {
            store.skipLostTargetHouses();
          }

          const updatedStore = useGameStore.getState();
          const hiddenBySnow =
            updatedStore.snowState === 'active' && !updatedStore.headlightOn;
          const nextApproach =
            activeLandingHouse && !hiddenBySnow ? activeLandingHouse.houseNumber : null;
          if (nextApproach !== approachHouseRef.current) {
            approachHouseRef.current = nextApproach;
            store.setApproachHouseNumber(nextApproach);
          }

          const targetHouse = level.houses[updatedStore.targetHouseIndex];
          if (
            targetHouse &&
            !updatedStore.lostHouseNumbers.includes(targetHouse.houseNumber) &&
            !updatedStore.deliveredHouseNumbers.includes(targetHouse.houseNumber) &&
            flightRef.position.z < targetHouse.z - targetHouse.depth * 0.5 - 2.0
          ) {
            approachHouseRef.current = null;
            store.markHouseMissed(targetHouse.houseNumber);
          }
        }
      } else if (state === 'landing') {
        const trans = transitionRef.current;
        if (trans) {
          trans.elapsed += delta;
          const u = Math.min(1, trans.elapsed / trans.duration);
          // Smooth cubic ease-in-out (smoothstep): zero jerk starting and velvet zero-velocity stop
          const s = u * u * (3 - 2 * u);
          const dsDu = 6 * u * (1 - u);
          const curveSpeed = (trans.curveLength / trans.duration) * dsDu;

          trans.curve.getPoint(s, tempPointRef.current);
          trans.curve.getTangent(s, tempTangentRef.current);

          flightRef.position.x = tempPointRef.current.x;
          flightRef.position.y = tempPointRef.current.y;
          flightRef.position.z = tempPointRef.current.z;

          // Exact analytical tangent velocity — eliminates finite-difference delta jitter
          flightRef.velocity.x = tempTangentRef.current.x * curveSpeed;
          flightRef.velocity.y = tempTangentRef.current.y * curveSpeed;
          flightRef.velocity.z = -tempTangentRef.current.z * curveSpeed;

          const remaining = 1 - u;
          const targetPitch = THREE.MathUtils.clamp(
            flightRef.velocity.y * 0.022 * remaining,
            -0.14,
            0.14
          );
          const targetRoll = THREE.MathUtils.clamp(
            -flightRef.velocity.x * 0.02 * remaining,
            -0.18,
            0.18
          );
          const tiltBlend = 1 - Math.exp(-6.5 * delta);
          flightRef.rotation.x += (targetPitch - flightRef.rotation.x) * tiltBlend;
          flightRef.rotation.y += (0 - flightRef.rotation.y) * tiltBlend;
          flightRef.rotation.z += (targetRoll - flightRef.rotation.z) * tiltBlend;

          // Reindeer slow down smoothly and settle hooves onto the snowy deck
          gallopPhaseRef.current += delta * THREE.MathUtils.lerp(8.2, 0, s);
          gallopBlendRef.current = THREE.MathUtils.clamp(1 - s, 0, 1);

          if (u >= 1) {
            flightRef.velocity.x = 0;
            flightRef.velocity.y = 0;
            flightRef.velocity.z = 0;
            flightRef.rotation.x = 0;
            flightRef.rotation.y = 0;
            flightRef.rotation.z = 0;
            gallopBlendRef.current = 0;
            flightStateRef.current = 'landed';
            transitionRef.current = null;
            store.enterLanded(trans.houseNumber);
          }
        }
      } else if (state === 'landed') {
        flightRef.velocity.x = 0;
        flightRef.velocity.y = 0;
        flightRef.velocity.z = 0;
        flightRef.rotation.x = 0;
        flightRef.rotation.y = 0;
        flightRef.rotation.z = 0;
        gallopBlendRef.current = 0;

        // Holding W (ArrowUp) or pushing the touch joystick up takes off smoothly (even during heavy snow!)
        const keys = keysRef.current;
        const holdingUp = keys.KeyW || keys.ArrowUp || touchInputRef.y > 0.35;
        if (
          holdingUp &&
          store.canTakeOff &&
          (store.deliveryState === 'readyToTakeOff' || store.deliveryState === 'noGift')
        ) {
          const p0 = new THREE.Vector3(
            flightRef.position.x,
            flightRef.position.y,
            flightRef.position.z
          );
          const p3 = new THREE.Vector3(
            p0.x,
            startPosition.y,
            p0.z - landing.takeoffDistanceZ
          );
          const p1 = new THREE.Vector3(
            p0.x,
            p0.y + 0.6,
            p0.z - landing.takeoffDistanceZ * 0.28
          );
          const p2 = new THREE.Vector3(
            p0.x,
            startPosition.y - 0.4,
            p0.z - landing.takeoffDistanceZ * 0.72
          );
          const takeoffCurve = new THREE.CubicBezierCurve3(p0, p1, p2, p3);
          transitionRef.current = {
            curve: takeoffCurve,
            curveLength: takeoffCurve.getLength(),
            elapsed: 0,
            duration: landing.takeoffDuration,
            houseNumber: store.landedHouseNumber ?? 0,
          };
          flightStateRef.current = 'takingOff';
          store.beginTakeoff();
        }
      } else if (state === 'takingOff') {
        const trans = transitionRef.current;
        if (trans) {
          trans.elapsed += delta;
          const u = Math.min(1, trans.elapsed / trans.duration);
          // Smooth ease-in-out liftoff curve
          const s = u * u * (3 - 2 * u);
          const dsDu = 6 * u * (1 - u);
          const curveSpeed = (trans.curveLength / trans.duration) * dsDu;

          trans.curve.getPoint(s, tempPointRef.current);
          trans.curve.getTangent(s, tempTangentRef.current);

          flightRef.position.x = tempPointRef.current.x;
          flightRef.position.y = tempPointRef.current.y;
          flightRef.position.z = tempPointRef.current.z;

          // Blend analytical takeoff tangent smoothly into cruise forward speed
          const rawVz = -tempTangentRef.current.z * curveSpeed;
          flightRef.velocity.x = tempTangentRef.current.x * curveSpeed;
          flightRef.velocity.y = tempTangentRef.current.y * curveSpeed;
          flightRef.velocity.z = THREE.MathUtils.lerp(
            rawVz,
            movement.forwardSpeed,
            u * u
          );

          const targetPitch = Math.sin(u * Math.PI) * 0.13;
          const tiltBlend = 1 - Math.exp(-6.0 * delta);
          flightRef.rotation.x += (targetPitch - flightRef.rotation.x) * tiltBlend;
          flightRef.rotation.y += (0 - flightRef.rotation.y) * tiltBlend;
          flightRef.rotation.z += (0 - flightRef.rotation.z) * tiltBlend;

          // Reindeer ramp smoothly back into full gallop
          gallopPhaseRef.current += delta * THREE.MathUtils.lerp(1.5, 8.2, s);
          gallopBlendRef.current = THREE.MathUtils.clamp(s, 0, 1);

          if (u >= 1) {
            flightRef.velocity.x = 0;
            flightRef.velocity.y = 0;
            flightRef.velocity.z = movement.forwardSpeed;
            gallopBlendRef.current = 1;
            flightStateRef.current = 'flying';
            transitionRef.current = null;
            store.finishTakeoff();
          }
        }
      }

      flightRef.progress = THREE.MathUtils.clamp(
        (startPosition.z - flightRef.position.z) / totalDistance,
        0,
        1
      );

      if (
        !finishTriggeredRef.current &&
        flightStateRef.current === 'flying' &&
        flightRef.position.z <= finishZ
      ) {
        finishTriggeredRef.current = true;
        flightRef.progress = 1;
        completeLevel();
      }
    } else if (phase === 'complete') {
      // Gently glide forward and level out past the finish marker
      const slowBlend = 1 - Math.exp(-1.8 * delta);
      flightRef.velocity.x += (0 - flightRef.velocity.x) * slowBlend;
      flightRef.velocity.y += (0 - flightRef.velocity.y) * slowBlend;
      flightRef.velocity.z += (3.5 - flightRef.velocity.z) * slowBlend;

      flightRef.position.x += flightRef.velocity.x * delta;
      flightRef.position.y +=
        flightRef.velocity.y * delta + Math.sin(flightRef.elapsed * 2.1) * 0.008;
      flightRef.position.z -= flightRef.velocity.z * delta;

      const levelBlend = 1 - Math.exp(-4.0 * delta);
      flightRef.rotation.x += (0 - flightRef.rotation.x) * levelBlend;
      flightRef.rotation.y += (0 - flightRef.rotation.y) * levelBlend;
      flightRef.rotation.z += (0 - flightRef.rotation.z) * levelBlend;

      gallopPhaseRef.current += delta * 4.5;
      gallopBlendRef.current += (1 - gallopBlendRef.current) * (1 - Math.exp(-4.0 * delta));
      flightRef.progress = 1;
    }

    // Decaying sleigh shake on bird hit (kept very subtle in first-person view)
    let shakeX = 0;
    let shakeY = 0;
    let shakeRoll = 0;
    if (flightRef.shakeTimer > 0) {
      flightRef.shakeTimer = Math.max(0, flightRef.shakeTimer - delta);
      const ratio = flightRef.shakeTimer / HAZARDS_CONFIG.shakeDurationSeconds;
      const amp =
        THREE.MathUtils.lerp(
          HAZARDS_CONFIG.shakeIntensityThirdPerson,
          HAZARDS_CONFIG.shakeIntensityFirstPerson,
          flightRef.viewBlend
        ) * ratio;
      const tShake = flightRef.elapsed * 38;
      shakeX = Math.sin(tShake) * amp;
      shakeY = Math.cos(tShake * 1.3) * amp * 0.65;
      shakeRoll = Math.sin(tShake * 0.9) * amp * 0.25;
    }

    group.position.set(
      flightRef.position.x + shakeX,
      flightRef.position.y + shakeY,
      flightRef.position.z
    );
    group.rotation.set(
      flightRef.rotation.x,
      flightRef.rotation.y,
      flightRef.rotation.z + shakeRoll
    );
  });

  return (
    <group ref={groupRef} name="santa-sleigh-assembly">
      {/* === SCULPTED SLEIGH === */}
      <group name="sleigh">
        {/* Curved golden runners, crossbars & brass struts */}
        {[-0.92, 0.92].map((rx) => (
          <group key={rx} position={[rx, 0, 0]}>
            <mesh geometry={sleighGeoms.runnerGeo} material={palette.goldTrim} castShadow />
            {/* Front, mid, and rear angled support struts */}
            <mesh
              position={[0, -0.62, -0.78]}
              rotation={[-0.25, 0, 0]}
              material={palette.antiqueBrass}
            >
              <cylinderGeometry args={[0.042, 0.048, 0.44, 8]} />
            </mesh>
            <mesh position={[0, -0.62, 0.14]} material={palette.antiqueBrass}>
              <cylinderGeometry args={[0.042, 0.048, 0.42, 8]} />
            </mesh>
            <mesh
              position={[0, -0.62, 1.02]}
              rotation={[0.28, 0, 0]}
              material={palette.antiqueBrass}
            >
              <cylinderGeometry args={[0.042, 0.048, 0.46, 8]} />
            </mesh>
          </group>
        ))}

        {/* Spreader crossbars between runners */}
        {[-0.78, 0.14, 1.02].map((cz) => (
          <mesh
            key={cz}
            position={[0, -0.78, cz]}
            rotation={[0, 0, Math.PI / 2]}
            material={palette.antiqueBrass}
          >
            <cylinderGeometry args={[0.036, 0.036, 1.84, 8]} />
          </mesh>
        ))}

        {/* Floor deck */}
        <mesh position={[0, -0.36, 0.18]} material={palette.sleighInnerRed} receiveShadow castShadow>
          <boxGeometry args={[1.82, 0.18, 2.26]} />
        </mesh>

        {/* Left & Right curved deep-red body panels with gold trim & S-scrolls */}
        {([-1, 1] as const).map((side) => (
          <group key={side}>
            <mesh
              geometry={sleighGeoms.sidePanelGeo}
              position={[side * 0.92, 0, 0]}
              material={palette.sleighDeepRed}
              castShadow
              receiveShadow
            />
            <mesh
              geometry={sleighGeoms.topRimGeo}
              position={[side * 0.92, 0, 0]}
              material={palette.goldTrim}
            />
            {/* Exterior embossed gold scroll flourish */}
            <mesh
              geometry={sleighGeoms.scrollGeo}
              position={[side * 1.005, 0, 0]}
              material={palette.goldTrim}
            />
            {/* Decorative gold side studs along lower belly */}
            {[-0.5, 0.05, 0.6].map((sz) => (
              <mesh
                key={sz}
                geometry={shared.studSphere}
                position={[side * 1.005, -0.30, sz]}
                material={palette.goldTrim}
              />
            ))}
          </group>
        ))}

        {/* Curved scrolled front dashboard shell & gold crest bar */}
        <mesh
          geometry={sleighGeoms.frontShellGeo}
          material={palette.sleighDeepRed}
          castShadow
        />
        <mesh
          position={[0, 0.69, -1.24]}
          rotation={[0, 0, Math.PI / 2]}
          material={palette.goldTrim}
        >
          <cylinderGeometry args={[0.052, 0.052, 1.98, 10]} />
        </mesh>
        {/* Subtle gold front accent bars wrapping the scrolled prow */}
        {[-0.78, 0.78].map((px) => (
          <mesh
            key={px}
            geometry={sleighGeoms.prowGeo}
            position={[px, 0, 0]}
            material={palette.goldTrim}
          />
        ))}

        {/* Curved rear backrest shell & gold top bar */}
        <mesh
          geometry={sleighGeoms.rearShellGeo}
          material={palette.sleighDeepRed}
          castShadow
        />
        <mesh
          position={[0, 1.11, 1.50]}
          rotation={[0, 0, Math.PI / 2]}
          material={palette.goldTrim}
        >
          <cylinderGeometry args={[0.056, 0.056, 2.02, 10]} />
        </mesh>

        {/* Gold hitch bar across front runners connecting harness visually */}
        <mesh
          position={[0, -0.34, -1.84]}
          rotation={[0, 0, Math.PI / 2]}
          material={palette.goldTrim}
        >
          <cylinderGeometry args={[0.04, 0.04, 1.88, 8]} />
        </mesh>

        {/* Cushioned tufted crimson seat & backrest */}
        <group name="cushioned-seat">
          <mesh position={[0, -0.06, -0.14]} material={palette.cushionRed} receiveShadow>
            <boxGeometry args={[1.68, 0.30, 0.72]} />
          </mesh>
          {/* Rounded front cushion roll */}
          <mesh
            position={[0, -0.02, -0.48]}
            rotation={[0, 0, Math.PI / 2]}
            material={palette.cushionRed}
          >
            <cylinderGeometry args={[0.13, 0.13, 1.66, 10]} />
          </mesh>
          {/* Padded seat backrest */}
          <mesh
            position={[0, 0.30, 0.24]}
            rotation={[0.18, 0, 0]}
            material={palette.cushionRed}
          >
            <boxGeometry args={[1.66, 0.50, 0.18]} />
          </mesh>
          {/* Gold tuft buttons on seat & backrest */}
          {[-0.5, 0, 0.5].map((tx) => (
            <mesh
              key={tx}
              geometry={shared.studSphere}
              position={[tx, 0.32, 0.34]}
              material={palette.goldTrim}
            />
          ))}
        </group>

        {/* Two glowing brass corner lanterns */}
        <Lantern position={[-1.08, 0.80, -1.04]} side={-1} />
        <Lantern position={[1.08, 0.80, -1.04]} side={1} />

        {/* Soft local warm glow from the lanterns illuminating Santa's face and gold trim */}
        <pointLight
          position={[0, 1.25, -0.95]}
          color="#ffd082"
          intensity={6.5}
          distance={6.5}
          decay={2}
        />

        {/* Headlight beam (toggled with L) to cut through heavy snowstorm fog */}
        {headlightOn && (
          <group position={[0, 0.72, -1.52]} name="sleigh-headlight">
            {/* Glowing brass front lamp bulb */}
            <mesh>
              <sphereGeometry args={[0.16, 12, 12]} />
              <meshStandardMaterial
                color="#fff6cc"
                emissive="#ffe080"
                emissiveIntensity={2.8}
                toneMapped={false}
              />
            </mesh>
            {/* Soft volumetric beam cone pointing forward & slightly downward */}
            <mesh position={[0, -1.8, -12.5]} rotation={[Math.PI * 0.44, 0, 0]}>
              <coneGeometry args={[7.2, 26, 20, 1, true]} />
              <meshBasicMaterial
                color="#ffe8a6"
                transparent
                opacity={0.14}
                side={THREE.DoubleSide}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </mesh>
            {/* Warm forward fill light illuminating the next snowy rooftop */}
            <pointLight
              position={[0, -2.5, -18]}
              color="#ffe5a3"
              intensity={65}
              distance={55}
              decay={1.5}
            />
          </group>
        )}
      </group>

      {/* === STYLISED SANTA === */}
      <Santa position={[0, 0.56, -0.14]} />

      {/* === TOY SACK & WRAPPED GIFTS (behind Santa) === */}
      <group position={[0, 0, 0.78]} name="gifts-and-sack">
        {/* Bulging cinched toy sack */}
        <group position={[-0.42, -0.26, 0.18]} rotation={[0.08, 0.25, 0.08]}>
          <mesh geometry={sleighGeoms.sackGeo} material={palette.sackBurlap} castShadow />
          {/* Golden cinched rope cord */}
          <mesh position={[0, 0.90, 0]} rotation={[Math.PI / 2, 0, 0]} material={palette.sackCord}>
            <torusGeometry args={[0.20, 0.036, 8, 16]} />
          </mesh>
        </group>

        {/* Festive wrapped gift boxes with ribbons and bows */}
        <GiftBox
          position={[0.38, 0.08, 0.22]}
          size={[0.72, 0.68, 0.64]}
          color="#228f55"
          ribbonColor="#ffd452"
          rotationY={-0.16}
        />
        <GiftBox
          position={[0.02, -0.02, -0.28]}
          size={[0.50, 0.46, 0.46]}
          color="#2f66c4"
          ribbonColor="#f5f8ff"
          rotationY={0.22}
        />
        <GiftBox
          position={[0.32, 0.62, 0.18]}
          size={[0.52, 0.44, 0.48]}
          color="#d93b4b"
          ribbonColor="#ffe180"
          rotationY={0.32}
        />
        <GiftBox
          position={[-0.08, 0.52, 0.42]}
          size={[0.42, 0.40, 0.40]}
          color="#8f4dc7"
          ribbonColor="#f7f7fb"
          rotationY={-0.28}
        />
        <GiftBox
          position={[0.48, 0.54, -0.18]}
          size={[0.36, 0.34, 0.36]}
          color="#e5972a"
          ribbonColor="#a8141c"
          rotationY={0.18}
        />
      </group>

      {/* === REINDEER TEAM & CURVED GOLDEN REINS === */}
      <group name="reindeer-team">
        <Reindeer
          position={[-0.78, -0.15, -3.1]}
          phaseOffset={0}
          gallopPhaseRef={gallopPhaseRef}
          gallopBlendRef={gallopBlendRef}
        />
        <Reindeer
          position={[0.78, -0.15, -3.1]}
          phaseOffset={1.6}
          gallopPhaseRef={gallopPhaseRef}
          gallopBlendRef={gallopBlendRef}
        />
        <Reindeer
          position={[0, -0.12, -5.25]}
          phaseOffset={3.1}
          isLead
          gallopPhaseRef={gallopPhaseRef}
          gallopBlendRef={gallopBlendRef}
        />

        {/* Curved golden reins from Santa's gloved hands -> wheel reindeer -> Rudolph */}
        <Rein from={[-0.44, 0.65, -0.76]} to={[-0.78, 0.43, -3.16]} sag={0.24} />
        <Rein from={[0.44, 0.65, -0.76]} to={[0.78, 0.43, -3.16]} sag={0.24} />
        <Rein from={[-0.78, 0.43, -3.16]} to={[-0.06, 0.46, -5.31]} sag={0.18} />
        <Rein from={[0.78, 0.43, -3.16]} to={[0.06, 0.46, -5.31]} sag={0.18} />
      </group>
    </group>
  );
}
