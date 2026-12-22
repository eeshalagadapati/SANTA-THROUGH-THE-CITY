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

    // Rounded dark badge with warm gold rim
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

    // Crisp house number text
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

function TargetBeacon({ deckY, deckWidth, deckDepth }: { deckY: number; deckWidth: number; deckDepth: number }) {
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
      mat.opacity = 0.09 + pulse * 0.07;
    }
  });

  return (
    <group position={[0, deckY, 0]} name="target-house-marker">
      {/* Soft glowing pad border framing the flat landing deck */}
      <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[3.4, 3.85, 36]} />
        <meshBasicMaterial
          color="#ffe082"
          transparent
          opacity={0.7}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Outer pulsing golden ring */}
      <mesh ref={ringRef} position={[0, 0.065, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[4.1, 4.55, 36]} />
        <meshBasicMaterial
          color="#ffca4d"
          transparent
          opacity={0.75}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Soft translucent deck highlight strip */}
      <mesh position={[0, 0.035, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[deckWidth - 1.2, deckDepth - 1.2]} />
        <meshBasicMaterial
          color="#ffd873"
          transparent
          opacity={0.14}
          depthWrite={false}
        />
      </mesh>

      {/* Gentle rising beacon light column so next house stands out through fog */}
      <mesh ref={beamRef} position={[0, 8.5, 0]}>
        <cylinderGeometry args={[3.2, 4.4, 17, 24, 1, true]} />
        <meshBasicMaterial
          color="#ffe08a"
          transparent
          opacity={0.11}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Warm local glow across the landing deck */}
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

interface HouseProps {
  house: HousePlacement;
  isTarget: boolean;
  isDelivered: boolean;
}

function House({ house, isTarget, isDelivered }: HouseProps) {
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
  const windowY = wallHeight * 0.56;
  const frontZ = depth * 0.5 + 0.03;
  const backZ = -depth * 0.5 - 0.03;
  const sideX = width * 0.5 + 0.03;

  const chimneyCenterY = deckY + chimneyHeight * 0.5;
  const chimneyTopY = deckY + chimneyHeight;

  return (
    <group position={[x, 0, z]} rotation={[0, rotationY, 0]} name={`house-${houseNumber}`}>
      {/* Stone foundation plinth */}
      <mesh position={[0, 0.2, 0]} receiveShadow>
        <boxGeometry args={[width + 0.35, 0.4, depth + 0.35]} />
        <meshStandardMaterial color="#58606d" roughness={0.95} />
      </mesh>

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

      {/* Subtle corner snow-trim posts along deck edges */}
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <mesh
            key={`${sx}-${sz}`}
            position={[sx * (deckW * 0.5 - 0.22), deckY + 0.24, sz * (deckD * 0.5 - 0.22)]}
          >
            <boxGeometry args={[0.28, 0.48, 0.28]} />
            <meshStandardMaterial
              color={isDelivered ? '#5cd68d' : isTarget ? '#ffd46e' : '#b7c7de'}
              emissive={isDelivered ? '#2aa85e' : isTarget ? '#ffb238' : '#000000'}
              emissiveIntensity={isDelivered ? 0.7 : isTarget ? 0.9 : 0}
              roughness={0.5}
            />
          </mesh>
        ))
      )}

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

      {/* Warm lit windows on approaching (+Z) wall */}
      {[-width * 0.29, width * 0.29].map((wx) => (
        <mesh key={wx} position={[wx, windowY, frontZ]}>
          <boxGeometry args={[1.35, 1.2, 0.08]} />
          <meshStandardMaterial
            color="#ffe29a"
            emissive="#ffb84d"
            emissiveIntensity={1.25}
            roughness={0.3}
          />
        </mesh>
      ))}

      {/* Warm lit windows on far (-Z) wall */}
      {[-width * 0.27, width * 0.27].map((wx) => (
        <mesh key={wx} position={[wx, windowY, backZ]}>
          <boxGeometry args={[1.35, 1.2, 0.08]} />
          <meshStandardMaterial
            color="#ffe29a"
            emissive="#ffb84d"
            emissiveIntensity={1.0}
            roughness={0.3}
          />
        </mesh>
      ))}

      {/* Warm lit side windows */}
      {[-depth * 0.22, depth * 0.22].map((wz) => (
        <group key={wz}>
          <mesh position={[-sideX, windowY, wz]}>
            <boxGeometry args={[0.08, 1.15, 1.35]} />
            <meshStandardMaterial
              color="#ffe29a"
              emissive="#ffb84d"
              emissiveIntensity={1.15}
              roughness={0.3}
            />
          </mesh>
          <mesh position={[sideX, windowY, wz]}>
            <boxGeometry args={[0.08, 1.15, 1.35]} />
            <meshStandardMaterial
              color="#ffe29a"
              emissive="#ffb84d"
              emissiveIntensity={1.15}
              roughness={0.3}
            />
          </mesh>
        </group>
      ))}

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
  const deliveredHouseNumbers = useGameStore((s) => s.deliveredHouseNumbers);

  return (
    <group name="houses-row">
      {LEVEL_CONFIG.houses.map((house, index) => (
        <House
          key={house.id}
          house={house}
          isTarget={phase === 'playing' && index === targetHouseIndex}
          isDelivered={deliveredHouseNumbers.includes(house.houseNumber)}
        />
      ))}
    </group>
  );
}
