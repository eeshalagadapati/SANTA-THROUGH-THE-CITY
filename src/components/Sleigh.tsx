import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getMinHouseClearanceY, LEVEL_CONFIG } from '../config/levelConfig';
import { flightRef } from '../state/flightRef';
import { useGameStore } from '../store/gameStore';

interface ReindeerProps {
  position: [number, number, number];
  phaseOffset: number;
  isLead?: boolean;
  gallopPhaseRef: React.MutableRefObject<number>;
}

function Reindeer({ position, phaseOffset, isLead = false, gallopPhaseRef }: ReindeerProps) {
  const bodyRef = useRef<THREE.Group>(null);
  const frontLeftLeg = useRef<THREE.Group>(null);
  const frontRightLeg = useRef<THREE.Group>(null);
  const backLeftLeg = useRef<THREE.Group>(null);
  const backRightLeg = useRef<THREE.Group>(null);

  useFrame(() => {
    const t = gallopPhaseRef.current + phaseOffset;
    if (bodyRef.current) {
      bodyRef.current.position.y = Math.sin(t * 2) * 0.08;
      bodyRef.current.rotation.x = Math.cos(t * 2) * 0.06;
    }
    const swing = Math.sin(t) * 0.55;
    if (frontLeftLeg.current) frontLeftLeg.current.rotation.x = swing;
    if (frontRightLeg.current) frontRightLeg.current.rotation.x = -swing * 0.8;
    if (backLeftLeg.current) backLeftLeg.current.rotation.x = -swing;
    if (backRightLeg.current) backRightLeg.current.rotation.x = swing * 0.8;
  });

  const coat = isLead ? '#7d4d2c' : '#8a5733';
  const darkCoat = '#4d2f1a';

  return (
    <group position={position} name={isLead ? 'rudolph' : 'reindeer'}>
      <group ref={bodyRef}>
        {/* Torso */}
        <mesh position={[0, 0.25, 0]} castShadow>
          <boxGeometry args={[0.56, 0.48, 1.18]} />
          <meshStandardMaterial color={coat} roughness={0.85} />
        </mesh>

        {/* Belly / light chest */}
        <mesh position={[0, 0.16, -0.52]}>
          <boxGeometry args={[0.42, 0.34, 0.24]} />
          <meshStandardMaterial color="#cbb192" roughness={0.9} />
        </mesh>

        {/* Harness collar & gold bell */}
        <mesh position={[0, 0.28, -0.45]} rotation={[0.35, 0, 0]}>
          <boxGeometry args={[0.62, 0.56, 0.12]} />
          <meshStandardMaterial color="#a61e24" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.02, -0.56]}>
          <sphereGeometry args={[0.07, 10, 10]} />
          <meshStandardMaterial color="#ffd452" metalness={0.75} roughness={0.25} />
        </mesh>

        {/* Neck */}
        <mesh position={[0, 0.58, -0.48]} rotation={[-0.38, 0, 0]} castShadow>
          <boxGeometry args={[0.3, 0.58, 0.3]} />
          <meshStandardMaterial color={coat} roughness={0.85} />
        </mesh>

        {/* Head */}
        <mesh position={[0, 0.84, -0.68]} castShadow>
          <boxGeometry args={[0.32, 0.28, 0.46]} />
          <meshStandardMaterial color={coat} roughness={0.85} />
        </mesh>

        {/* Snout */}
        <mesh position={[0, 0.77, -0.96]}>
          <boxGeometry args={[0.2, 0.18, 0.24]} />
          <meshStandardMaterial color="#b48a63" roughness={0.85} />
        </mesh>

        {/* Nose (glowing red for Rudolph!) */}
        <mesh position={[0, 0.8, -1.1]}>
          <sphereGeometry args={[isLead ? 0.1 : 0.065, 12, 12]} />
          {isLead ? (
            <meshStandardMaterial
              color="#ff3b3b"
              emissive="#ff2a2a"
              emissiveIntensity={2.2}
              toneMapped={false}
            />
          ) : (
            <meshStandardMaterial color="#231a16" roughness={0.5} />
          )}
        </mesh>

        {/* Eyes */}
        <mesh position={[-0.14, 0.9, -0.78]}>
          <sphereGeometry args={[0.035, 8, 8]} />
          <meshStandardMaterial color="#171210" roughness={0.2} />
        </mesh>
        <mesh position={[0.14, 0.9, -0.78]}>
          <sphereGeometry args={[0.035, 8, 8]} />
          <meshStandardMaterial color="#171210" roughness={0.2} />
        </mesh>

        {/* Ears */}
        <mesh position={[-0.19, 0.97, -0.58]} rotation={[0.2, 0, 0.5]}>
          <boxGeometry args={[0.16, 0.07, 0.1]} />
          <meshStandardMaterial color={coat} roughness={0.85} />
        </mesh>
        <mesh position={[0.19, 0.97, -0.58]} rotation={[0.2, 0, -0.5]}>
          <boxGeometry args={[0.16, 0.07, 0.1]} />
          <meshStandardMaterial color={coat} roughness={0.85} />
        </mesh>

        {/* Antlers */}
        {[-1, 1].map((side) => (
          <group
            key={side}
            position={[side * 0.11, 1.0, -0.62]}
            rotation={[0.2, 0, -side * 0.36]}
          >
            <mesh position={[0, 0.22, 0]}>
              <boxGeometry args={[0.055, 0.44, 0.055]} />
              <meshStandardMaterial color={darkCoat} roughness={0.9} />
            </mesh>
            <mesh position={[side * 0.11, 0.3, -0.06]} rotation={[0.5, 0, -side * 0.55]}>
              <boxGeometry args={[0.045, 0.24, 0.045]} />
              <meshStandardMaterial color={darkCoat} roughness={0.9} />
            </mesh>
            <mesh position={[-side * 0.08, 0.34, 0.06]} rotation={[-0.4, 0, side * 0.4]}>
              <boxGeometry args={[0.04, 0.2, 0.04]} />
              <meshStandardMaterial color={darkCoat} roughness={0.9} />
            </mesh>
          </group>
        ))}

        {/* Fluffy tail */}
        <mesh position={[0, 0.38, 0.62]} rotation={[0.5, 0, 0]}>
          <boxGeometry args={[0.14, 0.18, 0.16]} />
          <meshStandardMaterial color="#f2ece4" roughness={0.95} />
        </mesh>

        {/* Articulated legs */}
        <group ref={frontLeftLeg} position={[-0.2, 0.06, -0.4]}>
          <mesh position={[0, -0.26, 0]} castShadow>
            <boxGeometry args={[0.13, 0.52, 0.13]} />
            <meshStandardMaterial color={coat} roughness={0.85} />
          </mesh>
          <mesh position={[0, -0.52, 0]}>
            <boxGeometry args={[0.14, 0.1, 0.15]} />
            <meshStandardMaterial color="#2c1d12" roughness={0.8} />
          </mesh>
        </group>
        <group ref={frontRightLeg} position={[0.2, 0.06, -0.4]}>
          <mesh position={[0, -0.26, 0]} castShadow>
            <boxGeometry args={[0.13, 0.52, 0.13]} />
            <meshStandardMaterial color={coat} roughness={0.85} />
          </mesh>
          <mesh position={[0, -0.52, 0]}>
            <boxGeometry args={[0.14, 0.1, 0.15]} />
            <meshStandardMaterial color="#2c1d12" roughness={0.8} />
          </mesh>
        </group>
        <group ref={backLeftLeg} position={[-0.2, 0.06, 0.42]}>
          <mesh position={[0, -0.26, 0]} castShadow>
            <boxGeometry args={[0.13, 0.52, 0.13]} />
            <meshStandardMaterial color={coat} roughness={0.85} />
          </mesh>
          <mesh position={[0, -0.52, 0]}>
            <boxGeometry args={[0.14, 0.1, 0.15]} />
            <meshStandardMaterial color="#2c1d12" roughness={0.8} />
          </mesh>
        </group>
        <group ref={backRightLeg} position={[0.2, 0.06, 0.42]}>
          <mesh position={[0, -0.26, 0]} castShadow>
            <boxGeometry args={[0.13, 0.52, 0.13]} />
            <meshStandardMaterial color={coat} roughness={0.85} />
          </mesh>
          <mesh position={[0, -0.52, 0]}>
            <boxGeometry args={[0.14, 0.1, 0.15]} />
            <meshStandardMaterial color="#2c1d12" roughness={0.8} />
          </mesh>
        </group>
      </group>
    </group>
  );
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
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh castShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial color={color} roughness={0.55} />
      </mesh>
      <mesh>
        <boxGeometry args={[w + 0.03, h + 0.03, Math.min(w, d) * 0.18]} />
        <meshStandardMaterial color={ribbonColor} metalness={0.35} roughness={0.3} />
      </mesh>
      <mesh>
        <boxGeometry args={[Math.min(w, d) * 0.18, h + 0.03, d + 0.03]} />
        <meshStandardMaterial color={ribbonColor} metalness={0.35} roughness={0.3} />
      </mesh>
    </group>
  );
}

function Rein({
  from,
  to,
}: {
  from: [number, number, number];
  to: [number, number, number];
}) {
  const { mid, len, quat } = useMemo(() => {
    const start = new THREE.Vector3(...from);
    const end = new THREE.Vector3(...to);
    const midpoint = start.clone().add(end).multiplyScalar(0.5);
    const dir = end.clone().sub(start);
    const length = dir.length();
    const quaternion = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir.normalize()
    );
    return { mid: midpoint, len: length, quat: quaternion };
  }, [from[0], from[1], from[2], to[0], to[1], to[2]]);

  return (
    <mesh position={mid} quaternion={quat}>
      <cylinderGeometry args={[0.025, 0.025, len, 6]} />
      <meshStandardMaterial color="#d4aa4f" metalness={0.5} roughness={0.35} />
    </mesh>
  );
}

export function Sleigh() {
  const groupRef = useRef<THREE.Group>(null);
  const gallopPhaseRef = useRef(0);
  const keysRef = useRef<Record<string, boolean>>({});
  const finishTriggeredRef = useRef(false);

  const phase = useGameStore((s) => s.phase);
  const runId = useGameStore((s) => s.runId);
  const completeLevel = useGameStore((s) => s.completeLevel);

  // Keyboard input listeners (no React state updates)
  useEffect(() => {
    const clearKeys = () => {
      keysRef.current = {};
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight'
      ) {
        e.preventDefault();
      }
      keysRef.current[e.code] = true;
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', clearKeys);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', clearKeys);
    };
  }, []);

  // Reset transform and input state cleanly whenever a new run begins
  useEffect(() => {
    finishTriggeredRef.current = false;
    keysRef.current = {};
    gallopPhaseRef.current = 0;

    if (groupRef.current) {
      groupRef.current.position.set(
        flightRef.position.x,
        flightRef.position.y,
        flightRef.position.z
      );
      groupRef.current.rotation.set(0, 0, 0);
    }
  }, [runId]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const group = groupRef.current;
    if (!group) return;

    const { bounds, movement, startPosition, finishZ, totalDistance } = LEVEL_CONFIG;
    flightRef.elapsed += delta;

    if (phase === 'menu') {
      gallopPhaseRef.current += delta * 4.5;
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
      const keys = keysRef.current;
      const right = keys.KeyD || keys.ArrowRight ? 1 : 0;
      const left = keys.KeyA || keys.ArrowLeft ? 1 : 0;
      const up = keys.KeyW || keys.ArrowUp ? 1 : 0;
      const down = keys.KeyS || keys.ArrowDown ? 1 : 0;

      const inputX = right - left;
      const inputY = up - down;

      const targetVx = inputX * movement.maxLateralSpeed;
      const targetVy = inputY * movement.maxVerticalSpeed;
      const rateX = inputX !== 0 ? movement.acceleration : movement.damping;
      const rateY = inputY !== 0 ? movement.acceleration : movement.damping;

      const blendX = 1 - Math.exp(-rateX * delta);
      const blendY = 1 - Math.exp(-rateY * delta);
      const blendZ = 1 - Math.exp(-4.0 * delta);

      flightRef.velocity.x += (targetVx - flightRef.velocity.x) * blendX;
      flightRef.velocity.y += (targetVy - flightRef.velocity.y) * blendY;
      flightRef.velocity.z += (movement.forwardSpeed - flightRef.velocity.z) * blendZ;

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

      // Clamp vertically to ceiling and above both ground and any house underneath
      const minSafeY = getMinHouseClearanceY(flightRef.position.x, flightRef.position.z);
      if (flightRef.position.y < minSafeY) {
        flightRef.position.y = minSafeY;
        if (flightRef.velocity.y < 0) flightRef.velocity.y = 0;
      } else if (flightRef.position.y > bounds.maxY) {
        flightRef.position.y = bounds.maxY;
        if (flightRef.velocity.y > 0) flightRef.velocity.y = 0;
      }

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

      gallopPhaseRef.current += delta * 8.2;

      flightRef.progress = THREE.MathUtils.clamp(
        (startPosition.z - flightRef.position.z) / totalDistance,
        0,
        1
      );

      if (!finishTriggeredRef.current && flightRef.position.z <= finishZ) {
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
      flightRef.progress = 1;
    }

    group.position.set(
      flightRef.position.x,
      flightRef.position.y,
      flightRef.position.z
    );
    group.rotation.set(
      flightRef.rotation.x,
      flightRef.rotation.y,
      flightRef.rotation.z
    );
  });

  return (
    <group ref={groupRef} name="santa-sleigh-assembly">
      {/* === SLEIGH === */}
      <group name="sleigh">
        {/* Runners (left and right) */}
        {[-0.92, 0.92].map((rx) => (
          <group key={rx} position={[rx, -0.78, 0.1]}>
            {/* Flat runner blade */}
            <mesh castShadow>
              <boxGeometry args={[0.12, 0.1, 3.2]} />
              <meshStandardMaterial color="#e0b24c" metalness={0.65} roughness={0.28} />
            </mesh>
            {/* Upturned front curve */}
            <mesh position={[0, 0.24, -1.78]} rotation={[-0.75, 0, 0]}>
              <boxGeometry args={[0.12, 0.1, 0.85]} />
              <meshStandardMaterial color="#e0b24c" metalness={0.65} roughness={0.28} />
            </mesh>
            {/* Support struts */}
            <mesh position={[0, 0.28, -0.85]}>
              <boxGeometry args={[0.1, 0.48, 0.12]} />
              <meshStandardMaterial color="#b3842d" metalness={0.5} roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.28, 0.85]}>
              <boxGeometry args={[0.1, 0.48, 0.12]} />
              <meshStandardMaterial color="#b3842d" metalness={0.5} roughness={0.4} />
            </mesh>
          </group>
        ))}

        {/* Sleigh floor deck */}
        <mesh position={[0, -0.34, 0.15]} castShadow receiveShadow>
          <boxGeometry args={[1.95, 0.2, 2.75]} />
          <meshStandardMaterial color="#8f1820" roughness={0.55} />
        </mesh>

        {/* Left & Right red hull walls */}
        {[-0.9, 0.9].map((wx) => (
          <group key={wx} position={[wx, 0.08, 0.2]}>
            <mesh castShadow>
              <boxGeometry args={[0.16, 0.68, 2.65]} />
              <meshStandardMaterial color="#c4242b" roughness={0.45} />
            </mesh>
            {/* Gold top rail trim */}
            <mesh position={[0, 0.36, 0]}>
              <boxGeometry args={[0.2, 0.1, 2.7]} />
              <meshStandardMaterial color="#e8be5a" metalness={0.6} roughness={0.28} />
            </mesh>
          </group>
        ))}

        {/* Rear backrest panel */}
        <mesh position={[0, 0.26, 1.48]} rotation={[0.18, 0, 0]} castShadow>
          <boxGeometry args={[1.96, 1.05, 0.18]} />
          <meshStandardMaterial color="#b31f25" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.8, 1.56]} rotation={[0.18, 0, 0]}>
          <boxGeometry args={[2.02, 0.12, 0.22]} />
          <meshStandardMaterial color="#e8be5a" metalness={0.6} roughness={0.28} />
        </mesh>

        {/* Front curved dashboard */}
        <mesh position={[0, 0.14, -1.16]} rotation={[-0.28, 0, 0]} castShadow>
          <boxGeometry args={[1.96, 0.82, 0.18]} />
          <meshStandardMaterial color="#c4242b" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.56, -1.26]} rotation={[-0.28, 0, 0]}>
          <boxGeometry args={[2.02, 0.11, 0.22]} />
          <meshStandardMaterial color="#e8be5a" metalness={0.6} roughness={0.28} />
        </mesh>

        {/* Seat bench */}
        <mesh position={[0, -0.04, -0.18]}>
          <boxGeometry args={[1.64, 0.32, 0.65]} />
          <meshStandardMaterial color="#59181c" roughness={0.85} />
        </mesh>
      </group>

      {/* === SANTA === */}
      <group position={[0, 0.56, -0.12]} name="santa">
        {/* Coat torso */}
        <mesh position={[0, 0.0, 0]} castShadow>
          <cylinderGeometry args={[0.38, 0.48, 0.92, 12]} />
          <meshStandardMaterial color="#d4262d" roughness={0.65} />
        </mesh>
        {/* Black belt */}
        <mesh position={[0, -0.12, 0]}>
          <cylinderGeometry args={[0.45, 0.46, 0.14, 12]} />
          <meshStandardMaterial color="#1f1f24" roughness={0.55} />
        </mesh>
        {/* Gold buckle */}
        <mesh position={[0, -0.12, -0.45]}>
          <boxGeometry args={[0.18, 0.16, 0.05]} />
          <meshStandardMaterial color="#ffd452" metalness={0.75} roughness={0.25} />
        </mesh>
        {/* White coat hem/collar trim */}
        <mesh position={[0, 0.43, 0]}>
          <cylinderGeometry args={[0.39, 0.41, 0.13, 12]} />
          <meshStandardMaterial color="#f5f6fa" roughness={0.95} />
        </mesh>

        {/* Arms holding reins */}
        <mesh position={[-0.44, 0.12, -0.28]} rotation={[0.75, 0, -0.22]} castShadow>
          <cylinderGeometry args={[0.11, 0.12, 0.62, 10]} />
          <meshStandardMaterial color="#d4262d" roughness={0.65} />
        </mesh>
        <mesh position={[0.44, 0.12, -0.28]} rotation={[0.75, 0, 0.22]} castShadow>
          <cylinderGeometry args={[0.11, 0.12, 0.62, 10]} />
          <meshStandardMaterial color="#d4262d" roughness={0.65} />
        </mesh>
        {/* Mittens */}
        <mesh position={[-0.5, 0.08, -0.58]}>
          <sphereGeometry args={[0.11, 10, 10]} />
          <meshStandardMaterial color="#1e1e22" roughness={0.7} />
        </mesh>
        <mesh position={[0.5, 0.08, -0.58]}>
          <sphereGeometry args={[0.11, 10, 10]} />
          <meshStandardMaterial color="#1e1e22" roughness={0.7} />
        </mesh>

        {/* Head */}
        <mesh position={[0, 0.72, 0]} castShadow>
          <sphereGeometry args={[0.3, 14, 14]} />
          <meshStandardMaterial color="#f6c7a8" roughness={0.7} />
        </mesh>
        {/* Fluffy beard */}
        <mesh position={[0, 0.56, -0.19]}>
          <sphereGeometry args={[0.24, 12, 12]} />
          <meshStandardMaterial color="#f6f7fb" roughness={0.95} />
        </mesh>
        <mesh position={[0, 0.44, -0.22]}>
          <sphereGeometry args={[0.16, 10, 10]} />
          <meshStandardMaterial color="#f6f7fb" roughness={0.95} />
        </mesh>

        {/* Santa Hat */}
        <mesh position={[0, 0.94, 0]}>
          <cylinderGeometry args={[0.31, 0.32, 0.14, 14]} />
          <meshStandardMaterial color="#f6f7fb" roughness={0.95} />
        </mesh>
        <mesh position={[0, 1.24, 0.09]} rotation={[-0.32, 0, 0]} castShadow>
          <coneGeometry args={[0.28, 0.66, 12]} />
          <meshStandardMaterial color="#d4262d" roughness={0.65} />
        </mesh>
        <mesh position={[0, 1.54, 0.24]}>
          <sphereGeometry args={[0.1, 10, 10]} />
          <meshStandardMaterial color="#f6f7fb" roughness={0.95} />
        </mesh>
      </group>

      {/* === PILE OF GIFTS (behind Santa) === */}
      <group position={[0, 0, 0.8]} name="gifts-pile">
        <GiftBox
          position={[-0.4, 0.08, 0.16]}
          size={[0.68, 0.62, 0.68]}
          color="#249456"
          ribbonColor="#ffd452"
          rotationY={0.12}
        />
        <GiftBox
          position={[0.38, 0.12, 0.18]}
          size={[0.72, 0.7, 0.66]}
          color="#2f66c4"
          ribbonColor="#f7f9ff"
          rotationY={-0.16}
        />
        <GiftBox
          position={[-0.08, 0.02, -0.35]}
          size={[0.52, 0.5, 0.48]}
          color="#d49d24"
          ribbonColor="#d4262d"
          rotationY={0.22}
        />
        <GiftBox
          position={[0.02, 0.68, 0.16]}
          size={[0.58, 0.54, 0.54]}
          color="#e04252"
          ribbonColor="#ffe180"
          rotationY={0.38}
        />
        <GiftBox
          position={[-0.42, 0.56, 0.08]}
          size={[0.38, 0.36, 0.38]}
          color="#8f4dc7"
          ribbonColor="#f5f6fa"
          rotationY={-0.25}
        />
        <GiftBox
          position={[0.42, 0.64, 0.12]}
          size={[0.4, 0.36, 0.4]}
          color="#e87a30"
          ribbonColor="#ffffff"
          rotationY={0.2}
        />
      </group>

      {/* === REINDEER TEAM (in front of sleigh) === */}
      <group name="reindeer-team">
        <Reindeer position={[-0.78, -0.15, -3.1]} phaseOffset={0} gallopPhaseRef={gallopPhaseRef} />
        <Reindeer position={[0.78, -0.15, -3.1]} phaseOffset={1.6} gallopPhaseRef={gallopPhaseRef} />
        <Reindeer
          position={[0, -0.12, -5.25]}
          phaseOffset={3.1}
          isLead
          gallopPhaseRef={gallopPhaseRef}
        />

        {/* Reins linking sleigh dashboard -> wheel reindeer -> Rudolph */}
        <Rein from={[-0.5, 0.52, -1.2]} to={[-0.78, 0.16, -3.5]} />
        <Rein from={[0.5, 0.52, -1.2]} to={[0.78, 0.16, -3.5]} />
        <Rein from={[-0.78, 0.16, -3.5]} to={[-0.22, 0.2, -5.65]} />
        <Rein from={[0.78, 0.16, -3.5]} to={[0.22, 0.2, -5.65]} />
      </group>
    </group>
  );
}
