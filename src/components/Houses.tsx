import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { LEVEL_CONFIG, type HousePlacement } from '../config/levelConfig';

function createGableRoofGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.5, 0);
  shape.lineTo(0.5, 0);
  shape.lineTo(0, 1);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 1,
    bevelEnabled: false,
  });
  geo.translate(0, 0, -0.5);
  geo.computeVertexNormals();
  return geo;
}

interface HouseProps {
  house: HousePlacement;
  roofGeometry: THREE.ExtrudeGeometry;
}

function House({ house, roofGeometry }: HouseProps) {
  const {
    x,
    z,
    width,
    depth,
    wallHeight,
    roofHeight,
    chimneyOffsetX,
    chimneyOffsetZ,
    chimneyHeight,
    wallColor,
    roofColor,
    doorColor,
    rotationY,
  } = house;

  const overhangX = 0.65;
  const overhangZ = 0.65;
  const roofW = width + overhangX * 2;
  const roofD = depth + overhangZ * 2;

  const halfRoofW = roofW * 0.5;
  const slopeLength = Math.hypot(halfRoofW, roofHeight) + 0.14;
  const slopeAngle = Math.atan2(roofHeight, halfRoofW);
  const snowThickness = 0.18;

  // Keep the chimney extending cleanly past the roof slope while staying below clearance max.
  const chimneyTopY = wallHeight + roofHeight + chimneyHeight * 0.55;
  const chimneyBaseY = wallHeight + 0.15;
  const chimneyActualH = Math.max(1.2, chimneyTopY - chimneyBaseY);
  const chimneyCenterY = chimneyBaseY + chimneyActualH * 0.5;

  const windowY = wallHeight * 0.56;
  const frontZ = depth * 0.5 + 0.03;
  const backZ = -depth * 0.5 - 0.03;
  const sideX = width * 0.5 + 0.03;

  return (
    <group position={[x, 0, z]} rotation={[0, rotationY, 0]}>
      {/* Main box body */}
      <mesh position={[0, wallHeight * 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, wallHeight, depth]} />
        <meshStandardMaterial color={wallColor} roughness={0.85} metalness={0.05} />
      </mesh>

      {/* Stone foundation plinth */}
      <mesh position={[0, 0.18, 0]} receiveShadow>
        <boxGeometry args={[width + 0.25, 0.36, depth + 0.25]} />
        <meshStandardMaterial color="#5c626d" roughness={0.95} />
      </mesh>

      {/* Pitched gable roof */}
      <mesh
        geometry={roofGeometry}
        position={[0, wallHeight - 0.02, 0]}
        scale={[roofW, roofHeight, roofD]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={roofColor} roughness={0.8} metalness={0.05} />
      </mesh>

      {/* Left snow cap on roof slope */}
      <mesh
        position={[-halfRoofW * 0.5, wallHeight + roofHeight * 0.5 + 0.06, 0]}
        rotation={[0, 0, slopeAngle]}
        receiveShadow
      >
        <boxGeometry args={[slopeLength, snowThickness, roofD + 0.08]} />
        <meshStandardMaterial color="#e8f1ff" roughness={0.92} />
      </mesh>

      {/* Right snow cap on roof slope */}
      <mesh
        position={[halfRoofW * 0.5, wallHeight + roofHeight * 0.5 + 0.06, 0]}
        rotation={[0, 0, -slopeAngle]}
        receiveShadow
      >
        <boxGeometry args={[slopeLength, snowThickness, roofD + 0.08]} />
        <meshStandardMaterial color="#e8f1ff" roughness={0.92} />
      </mesh>

      {/* Chimney */}
      <mesh position={[chimneyOffsetX, chimneyCenterY, chimneyOffsetZ]} castShadow>
        <boxGeometry args={[1.05, chimneyActualH, 1.05]} />
        <meshStandardMaterial color="#7b453c" roughness={0.92} />
      </mesh>

      {/* Chimney rim */}
      <mesh position={[chimneyOffsetX, chimneyTopY + 0.08, chimneyOffsetZ]}>
        <boxGeometry args={[1.28, 0.18, 1.28]} />
        <meshStandardMaterial color="#5e342d" roughness={0.9} />
      </mesh>

      {/* Tiny snow rim on chimney */}
      <mesh position={[chimneyOffsetX, chimneyTopY + 0.21, chimneyOffsetZ]}>
        <boxGeometry args={[1.22, 0.1, 1.22]} />
        <meshStandardMaterial color="#eef4ff" roughness={0.95} />
      </mesh>

      {/* Door on back face (visible from trailing camera) */}
      <mesh position={[0, 0.95, frontZ]}>
        <boxGeometry args={[1.15, 1.9, 0.08]} />
        <meshStandardMaterial color={doorColor} roughness={0.8} />
      </mesh>

      {/* Glowing warm windows on back face (+Z, facing the approaching player) */}
      <mesh position={[-width * 0.27, windowY, frontZ]}>
        <boxGeometry args={[1.1, 1.0, 0.08]} />
        <meshStandardMaterial
          color="#ffe29a"
          emissive="#ffb84d"
          emissiveIntensity={1.2}
          roughness={0.3}
        />
      </mesh>
      <mesh position={[width * 0.27, windowY, frontZ]}>
        <boxGeometry args={[1.1, 1.0, 0.08]} />
        <meshStandardMaterial
          color="#ffe29a"
          emissive="#ffb84d"
          emissiveIntensity={1.2}
          roughness={0.3}
        />
      </mesh>

      {/* Glowing gable attic window (+Z) */}
      <mesh position={[0, wallHeight + roofHeight * 0.36, frontZ]}>
        <boxGeometry args={[0.78, 0.78, 0.08]} />
        <meshStandardMaterial
          color="#ffe29a"
          emissive="#ffb84d"
          emissiveIntensity={1.1}
          roughness={0.3}
        />
      </mesh>

      {/* Glowing warm windows on front face (-Z) */}
      <mesh position={[-width * 0.25, windowY, backZ]}>
        <boxGeometry args={[1.1, 1.0, 0.08]} />
        <meshStandardMaterial
          color="#ffe29a"
          emissive="#ffb84d"
          emissiveIntensity={1.0}
          roughness={0.3}
        />
      </mesh>
      <mesh position={[width * 0.25, windowY, backZ]}>
        <boxGeometry args={[1.1, 1.0, 0.08]} />
        <meshStandardMaterial
          color="#ffe29a"
          emissive="#ffb84d"
          emissiveIntensity={1.0}
          roughness={0.3}
        />
      </mesh>

      {/* Side windows */}
      <mesh position={[-sideX, windowY, 0]}>
        <boxGeometry args={[0.08, 1.0, 1.2]} />
        <meshStandardMaterial
          color="#ffe29a"
          emissive="#ffb84d"
          emissiveIntensity={1.1}
          roughness={0.3}
        />
      </mesh>
      <mesh position={[sideX, windowY, 0]}>
        <boxGeometry args={[0.08, 1.0, 1.2]} />
        <meshStandardMaterial
          color="#ffe29a"
          emissive="#ffb84d"
          emissiveIntensity={1.1}
          roughness={0.3}
        />
      </mesh>
    </group>
  );
}

export function Houses() {
  const roofGeometry = useMemo(() => createGableRoofGeometry(), []);

  useEffect(() => {
    return () => {
      roofGeometry.dispose();
    };
  }, [roofGeometry]);

  return (
    <group name="houses-row">
      {LEVEL_CONFIG.houses.map((house) => (
        <House key={house.id} house={house} roofGeometry={roofGeometry} />
      ))}
    </group>
  );
}
