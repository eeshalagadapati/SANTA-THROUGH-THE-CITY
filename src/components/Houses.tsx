import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getLevelConfig, type HousePlacement } from '../config/levelConfig';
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

function InstancedHouseDetails({ houses }: { houses: HousePlacement[] }) {
  const phase = useGameStore((s) => s.phase);
  const targetHouseIndex = useGameStore((s) => s.targetHouseIndex);
  const deliveredHouseNumbers = useGameStore((s) => s.deliveredHouseNumbers);
  const lostHouseNumbers = useGameStore((s) => s.lostHouseNumbers);

  const plinthsRef = useRef<THREE.InstancedMesh>(null);
  const windowsRef = useRef<THREE.InstancedMesh>(null);
  const postsRef = useRef<THREE.InstancedMesh>(null);

  const windowsPerHouse = 8;
  const postsPerHouse = 4;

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

        for (const wx of [-h.width * 0.29, h.width * 0.29]) {
          dummy.position.set(h.x + wx, wy, frontZ);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1.35, 1.2, 0.08);
          dummy.updateMatrix();
          windowsRef.current!.setMatrixAt(idx++, dummy.matrix);
        }
        for (const wx of [-h.width * 0.27, h.width * 0.27]) {
          dummy.position.set(h.x + wx, wy, backZ);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1.35, 1.2, 0.08);
          dummy.updateMatrix();
          windowsRef.current!.setMatrixAt(idx++, dummy.matrix);
        }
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

function HouseStyleDetails({ house }: { house: HousePlacement }) {
  const { style, width, depth, wallHeight, roofColor } = house;
  const frontZ = depth * 0.5;

  if (style === 'gable') {
    // Cozy front porch awning & side overhang brackets
    return (
      <group>
        <mesh position={[0, 2.38, frontZ + 0.55]} rotation={[0.22, 0, 0]} castShadow>
          <boxGeometry args={[3.4, 0.16, 1.3]} />
          <meshStandardMaterial color={roofColor} roughness={0.8} />
        </mesh>
        <mesh position={[0, 2.48, frontZ + 0.56]} rotation={[0.22, 0, 0]}>
          <boxGeometry args={[3.5, 0.1, 1.35]} />
          <meshStandardMaterial color="#eef4ff" roughness={0.95} />
        </mesh>
        {[-1.35, 1.35].map((px) => (
          <mesh key={px} position={[px, 1.15, frontZ + 0.92]}>
            <boxGeometry args={[0.18, 2.3, 0.18]} />
            <meshStandardMaterial color="#593a27" roughness={0.85} />
          </mesh>
        ))}
        {/* Decorative warm awning over front window corners */}
        {[-width * 0.29, width * 0.29].map((wx) => (
          <mesh key={wx} position={[wx, wallHeight * 0.56 + 0.72, frontZ + 0.24]}>
            <boxGeometry args={[1.65, 0.14, 0.4]} />
            <meshStandardMaterial color="#593a27" roughness={0.85} />
          </mesh>
        ))}
      </group>
    );
  }

  if (style === 'tudor') {
    // Timber-framed dark oak beams across walls + wooden shutters
    return (
      <group>
        {/* Horizontal mid & upper timber beams */}
        <mesh position={[0, wallHeight * 0.42, frontZ + 0.04]}>
          <boxGeometry args={[width + 0.12, 0.2, 0.08]} />
          <meshStandardMaterial color="#422918" roughness={0.9} />
        </mesh>
        <mesh position={[0, wallHeight - 0.14, frontZ + 0.04]}>
          <boxGeometry args={[width + 0.12, 0.22, 0.08]} />
          <meshStandardMaterial color="#422918" roughness={0.9} />
        </mesh>
        {/* Vertical timber posts on approaching wall */}
        {[-width * 0.48, -width * 0.16, width * 0.16, width * 0.48].map((bx) => (
          <mesh key={bx} position={[bx, wallHeight * 0.5, frontZ + 0.04]}>
            <boxGeometry args={[0.2, wallHeight, 0.08]} />
            <meshStandardMaterial color="#422918" roughness={0.9} />
          </mesh>
        ))}
        {/* Side timber posts */}
        {[-1, 1].map((side) =>
          [-depth * 0.35, 0, depth * 0.35].map((bz) => (
            <mesh
              key={`${side}-${bz}`}
              position={[side * (width * 0.5 + 0.04), wallHeight * 0.5, bz]}
            >
              <boxGeometry args={[0.08, wallHeight, 0.2]} />
              <meshStandardMaterial color="#422918" roughness={0.9} />
            </mesh>
          ))
        )}
      </group>
    );
  }

  // Classic style: subtle snowy window sills
  return (
    <group>
      {[-width * 0.29, width * 0.29].map((wx) => (
        <mesh key={wx} position={[wx, wallHeight * 0.56 - 0.68, frontZ + 0.16]}>
          <boxGeometry args={[1.55, 0.14, 0.28]} />
          <meshStandardMaterial color="#eef4ff" roughness={0.92} />
        </mesh>
      ))}
    </group>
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
      <mesh position={[0, wallHeight * 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, wallHeight, depth]} />
        <meshStandardMaterial color={wallColor} roughness={0.86} metalness={0.04} />
      </mesh>

      <HouseStyleDetails house={house} />

      <mesh position={[0, wallHeight + roofHeight * 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[deckW, roofHeight, deckD]} />
        <meshStandardMaterial color={roofColor} roughness={0.78} metalness={0.06} />
      </mesh>

      <mesh position={[0, deckY - 0.03, 0]} receiveShadow>
        <boxGeometry args={[deckW - 0.16, 0.12, deckD - 0.16]} />
        <meshStandardMaterial color="#eaf2ff" roughness={0.92} />
      </mesh>

      {/* Wide brick chimney with clear dark flue opening so gifts visibly fit inside */}
      <mesh position={[chimneyOffsetX, chimneyCenterY, chimneyOffsetZ]} castShadow>
        <boxGeometry args={[1.24, chimneyHeight, 1.24]} />
        <meshStandardMaterial color="#7b453c" roughness={0.92} />
      </mesh>
      <mesh position={[chimneyOffsetX, chimneyTopY + 0.08, chimneyOffsetZ]}>
        <boxGeometry args={[1.46, 0.18, 1.46]} />
        <meshStandardMaterial color="#5c332c" roughness={0.9} />
      </mesh>
      <mesh position={[chimneyOffsetX, chimneyTopY + 0.18, chimneyOffsetZ]}>
        <boxGeometry args={[0.92, 0.06, 0.92]} />
        <meshStandardMaterial color="#161313" roughness={0.98} />
      </mesh>

      <mesh position={[0, 1.05, frontZ]}>
        <boxGeometry args={[1.3, 2.1, 0.08]} />
        <meshStandardMaterial color={doorColor} roughness={0.8} />
      </mesh>

      <mesh position={[0, wallHeight - 0.55, frontZ + 0.08]}>
        <planeGeometry args={[2.6, 1.3]} />
        <meshBasicMaterial map={numberTexture} transparent />
      </mesh>

      <mesh position={[0, deckY + 0.04, deckD * 0.5 - 1.35]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.5, 1.25]} />
        <meshBasicMaterial map={numberTexture} transparent />
      </mesh>

      {isTarget && <TargetBeacon deckY={deckY} deckWidth={deckW} deckDepth={deckD} />}
    </group>
  );
}

export function Houses() {
  const phase = useGameStore((s) => s.phase);
  const currentLevelId = useGameStore((s) => s.currentLevelId);
  const targetHouseIndex = useGameStore((s) => s.targetHouseIndex);
  const lostHouseNumbers = useGameStore((s) => s.lostHouseNumbers);
  const snowState = useGameStore((s) => s.snowState);
  const headlightOn = useGameStore((s) => s.headlightOn);

  const level = getLevelConfig(currentLevelId);
  const beaconHiddenBySnow = snowState === 'active' && !headlightOn;

  return (
    <group name="houses-row">
      <InstancedHouseDetails key={currentLevelId} houses={level.houses} />
      {level.houses.map((house, index) => (
        <House
          key={house.id}
          house={house}
          isTarget={
            phase === 'playing' &&
            !beaconHiddenBySnow &&
            index === targetHouseIndex &&
            !lostHouseNumbers.includes(house.houseNumber)
          }
        />
      ))}
    </group>
  );
}
