import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { LEVEL_CONFIG, type HousePlacement } from '../config/levelConfig';
import { useGameStore } from '../store/gameStore';

function createHouseNumberTexture(houseNumber: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const pad = 10;
    const r = 24;
    const w = canvas.width - pad * 2;
    const h = canvas.height - pad * 2;
    ctx.beginPath();
    ctx.moveTo(pad + r, pad);
    ctx.lineTo(pad + w - r, pad);
    ctx.quadraticCurveTo(pad + w, pad, pad + w, pad + r);
    ctx.lineTo(pad + w, pad + h - r);
    ctx.quadraticCurveTo(pad + w, pad + h, pad + w - r, pad + h);
    ctx.lineTo(pad + r, pad + h);
    ctx.quadraticCurveTo(pad, pad + h, pad, pad + h - r);
    ctx.lineTo(pad, pad + r);
    ctx.quadraticCurveTo(pad, pad, pad + r, pad);
    ctx.closePath();

    ctx.fillStyle = '#122240';
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#ffd26a';
    ctx.stroke();

    ctx.fillStyle = '#fff6dc';
    ctx.font = 'bold 68px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`#${houseNumber}`, canvas.width / 2, canvas.height / 2 + 2);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function TargetBeacon({
  deckY,
  deckWidth,
  deckDepth,
}: {
  deckY: number;
  deckWidth: number;
  deckDepth: number;
}) {
  const ringRef = useRef<THREE.Mesh>(null);
  const beamRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.8);

    if (ringRef.current) {
      const s = 0.96 + pulse * 0.06;
      ringRef.current.scale.set(s, s, 1);
      const mat = ringRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.55 + pulse * 0.35;
    }

    if (beamRef.current) {
      const mat = beamRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.1 + pulse * 0.08;
    }
  });

  return (
    <group position={[0, deckY, 0]} name="target-house-marker">
      <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[3.4, 3.85, 36]} />
        <meshBasicMaterial
          color="#ffe082"
          transparent
          opacity={0.75}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      <mesh ref={ringRef} position={[0, 0.065, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[4.1, 4.55, 36]} />
        <meshBasicMaterial
          color="#ffca4d"
          transparent
          opacity={0.8}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      <mesh position={[0, 0.035, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[deckWidth - 1.2, deckDepth - 1.2]} />
        <meshBasicMaterial
          color="#ffd873"
          transparent
          opacity={0.14}
          depthWrite={false}
        />
      </mesh>

      {/* Tall gentle rising light column so the next house reads clearly in both 1st and 3rd person */}
      <mesh ref={beamRef} position={[0, 9.5, 0]}>
        <cylinderGeometry args={[3.0, 4.4, 19, 24, 1, true]} />
        <meshBasicMaterial
          color="#ffe08a"
          transparent
          opacity={0.12}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      <pointLight
        position={[0, 4.2, 0]}
        color="#ffd273"
        intensity={18}
        distance={24}
        decay={2}
      />
    </group>
  );
}

/**
 * Instanced repeated house details across all houses (windows, plinths, corner posts)
 * to keep draw calls low and frame times smooth.
 */
function InstancedHouseDetails() {
  const phase = useGameStore((s) => s.phase);
  const targetHouseIndex = useGameStore((s) => s.targetHouseIndex);
  const deliveredHouseNumbers = useGameStore((s) => s.deliveredHouseNumbers);
  const lostHouseNumbers = useGameStore((s) => s.lostHouseNumbers);

  const plinthsRef = useRef<THREE.InstancedMesh>(null);
  const windowsRef = useRef<THREE.InstancedMesh>(null);
  const postsRef = useRef<THREE.InstancedMesh>(null);

  const houses = LEVEL_CONFIG.houses;
  const windowsPerHouse = 8;
  const postsPerHouse = 4;

  // Populate static plinth and glowing window matrices once
  useEffect(() => {
    const dummy = new THREE.Object3D();

    if (plinthsRef.current) {
      houses.forEach((h, i) => {
        dummy.position.set(h.x, 0.2, h.z);
        dummy.rotation.set(0, h.rotationY, 0);
        dummy.scale.set(h.width + 0.35, 0.4, h.depth + 0.35);
        dummy.updateMatrix();
        plinthsRef.current!.setMatrixAt(i, dummy.matrix);
      });
      plinthsRef.current.instanceMatrix.needsUpdate = true;
    }

    if (windowsRef.current) {
      let idx = 0;
      houses.forEach((h) => {
        const wy = h.wallHeight * 0.56;
        const frontZ = h.z + h.depth * 0.5 + 0.03;
        const backZ = h.z - h.depth * 0.5 - 0.03;
        const sideX = h.width * 0.5 + 0.03;

        // 2 front (+Z) windows
        for (const wx of [-h.width * 0.29, h.width * 0.29]) {
          dummy.position.set(h.x + wx, wy, frontZ);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1.35, 1.2, 0.08);
          dummy.updateMatrix();
          windowsRef.current!.setMatrixAt(idx++, dummy.matrix);
        }
        // 2 back (-Z) windows
        for (const wx of [-h.width * 0.27, h.width * 0.27]) {
          dummy.position.set(h.x + wx, wy, backZ);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1.35, 1.2, 0.08);
          dummy.updateMatrix();
          windowsRef.current!.setMatrixAt(idx++, dummy.matrix);
        }
        // 4 side windows
        for (const wz of [-h.depth * 0.22, h.depth * 0.22]) {
          for (const sx of [-sideX, sideX]) {
            dummy.position.set(h.x + sx, wy, h.z + wz);
            dummy.rotation.set(0, 0, 0);
            dummy.scale.set(0.08, 1.15, 1.35);
            dummy.updateMatrix();
            windowsRef.current!.setMatrixAt(idx++, dummy.matrix);
          }
        }
      });
      windowsRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [houses]);

  // Populate deck corner post positions once
  useEffect(() => {
    if (!postsRef.current) return;
    const dummy = new THREE.Object3D();
    let idx = 0;

    houses.forEach((h) => {
      const deckW = h.width + 0.9;
      const deckD = h.depth + 0.9;
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          dummy.position.set(
            h.x + sx * (deckW * 0.5 - 0.22),
            h.deckY + 0.24,
            h.z + sz * (deckD * 0.5 - 0.22)
          );
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          postsRef.current!.setMatrixAt(idx++, dummy.matrix);
        }
      }
    });
    postsRef.current.instanceMatrix.needsUpdate = true;
  }, [houses]);

  // Update corner post instance colors on discrete delivery/target events only
  useEffect(() => {
    const mesh = postsRef.current;
    if (!mesh) return;
    const deliveredColor = new THREE.Color('#5cd68d');
    const lostColor = new THREE.Color('#a85058');
    const targetColor = new THREE.Color('#ffd46e');
    const idleColor = new THREE.Color('#b7c7de');
    let idx = 0;

    houses.forEach((h, houseIndex) => {
      const isDelivered = deliveredHouseNumbers.includes(h.houseNumber);
      const isLost = lostHouseNumbers.includes(h.houseNumber);
      const isTarget = phase === 'playing' && !isLost && houseIndex === targetHouseIndex;
      const color = isDelivered
        ? deliveredColor
        : isLost
          ? lostColor
          : isTarget
            ? targetColor
            : idleColor;
      for (let p = 0; p < postsPerHouse; p++) {
        mesh.setColorAt(idx++, color);
      }
    });
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [houses, phase, targetHouseIndex, deliveredHouseNumbers, lostHouseNumbers]);

  return (
    <>
      <instancedMesh ref={plinthsRef} args={[undefined, undefined, houses.length]} receiveShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#58606d" roughness={0.95} />
      </instancedMesh>

      <instancedMesh
        ref={windowsRef}
        args={[undefined, undefined, houses.length * windowsPerHouse]}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          color="#ffe29a"
          emissive="#ffb84d"
          emissiveIntensity={1.2}
          roughness={0.3}
        />
      </instancedMesh>

      <instancedMesh ref={postsRef} args={[undefined, undefined, houses.length * postsPerHouse]}>
        <boxGeometry args={[0.28, 0.48, 0.28]} />
        <meshStandardMaterial color="#ffffff" roughness={0.5} />
      </instancedMesh>
    </>
  );
}

interface HouseProps {
  house: HousePlacement;
  isTarget: boolean;
}

function House({ house, isTarget }: HouseProps) {
  const {
    houseNumber,
    x,
    z,
    width,
    depth,
    wallHeight,
    roofHeight,
    deckY,
    chimneyOffsetX,
    chimneyOffsetZ,
    chimneyHeight,
    wallColor,
    roofColor,
    doorColor,
    rotationY,
  } = house;

  const numberTexture = useMemo(() => createHouseNumberTexture(houseNumber), [houseNumber]);

  useEffect(() => {
    return () => {
      numberTexture.dispose();
    };
  }, [numberTexture]);

  const deckW = width + 0.9;
  const deckD = depth + 0.9;
  const frontZ = depth * 0.5 + 0.03;

  const chimneyCenterY = deckY + chimneyHeight * 0.5;
  const chimneyTopY = deckY + chimneyHeight;

  return (
    <group position={[x, 0, z]} rotation={[0, rotationY, 0]} name={`house-${houseNumber}`}>
      {/* Main box walls */}
      <mesh position={[0, wallHeight * 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, wallHeight, depth]} />
        <meshStandardMaterial color={wallColor} roughness={0.86} metalness={0.04} />
      </mesh>

      {/* Roof cornice skirt supporting the flat landing deck */}
      <mesh position={[0, wallHeight + roofHeight * 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[deckW, roofHeight, deckD]} />
        <meshStandardMaterial color={roofColor} roughness={0.78} metalness={0.06} />
      </mesh>

      {/* Flat snowy landing deck surface big enough for sleigh + reindeer */}
      <mesh position={[0, deckY - 0.03, 0]} receiveShadow>
        <boxGeometry args={[deckW - 0.16, 0.12, deckD - 0.16]} />
        <meshStandardMaterial color="#eaf2ff" roughness={0.92} />
      </mesh>

      {/* Chimney placed cleanly off to the side-rear so landing deck stays open */}
      <mesh position={[chimneyOffsetX, chimneyCenterY, chimneyOffsetZ]} castShadow>
        <boxGeometry args={[1.15, chimneyHeight, 1.15]} />
        <meshStandardMaterial color="#7b453c" roughness={0.92} />
      </mesh>
      <mesh position={[chimneyOffsetX, chimneyTopY + 0.08, chimneyOffsetZ]}>
        <boxGeometry args={[1.38, 0.18, 1.38]} />
        <meshStandardMaterial color="#5c332c" roughness={0.9} />
      </mesh>
      <mesh position={[chimneyOffsetX, chimneyTopY + 0.2, chimneyOffsetZ]}>
        <boxGeometry args={[1.32, 0.08, 1.32]} />
        <meshStandardMaterial color="#eef4ff" roughness={0.95} />
      </mesh>

      {/* Door on approaching (+Z) wall */}
      <mesh position={[0, 1.05, frontZ]}>
        <boxGeometry args={[1.3, 2.1, 0.08]} />
        <meshStandardMaterial color={doorColor} roughness={0.8} />
      </mesh>

      {/* Crisp House Number Sign facing approaching player (+Z wall) */}
      <mesh position={[0, wallHeight - 0.55, frontZ + 0.08]}>
        <planeGeometry args={[2.6, 1.3]} />
        <meshBasicMaterial map={numberTexture} transparent />
      </mesh>

      {/* Painted House Number Plaque on the rear edge of the flat roof deck */}
      <mesh position={[0, deckY + 0.04, deckD * 0.5 - 1.35]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.5, 1.25]} />
        <meshBasicMaterial map={numberTexture} transparent />
      </mesh>

      {/* Soft glowing marker highlighting the next target house */}
      {isTarget && (
        <TargetBeacon deckY={deckY} deckWidth={deckW} deckDepth={deckD} />
      )}
    </group>
  );
}

export function Houses() {
  const phase = useGameStore((s) => s.phase);
  const targetHouseIndex = useGameStore((s) => s.targetHouseIndex);
  const lostHouseNumbers = useGameStore((s) => s.lostHouseNumbers);

  return (
    <group name="houses-row">
      <InstancedHouseDetails />
      {LEVEL_CONFIG.houses.map((house, index) => (
        <House
          key={house.id}
          house={house}
          isTarget={
            phase === 'playing' &&
            index === targetHouseIndex &&
            !lostHouseNumbers.includes(house.houseNumber)
          }
        />
      ))}
    </group>
  );
}
