import type { GiftShape } from '../config/levelConfig';

interface GiftShapeMeshProps {
  shape: GiftShape;
  wrapColor: string;
  ribbonColor?: string;
  scale?: number;
  emissiveIntensity?: number;
}

/**
 * Shared low-poly gift geometry renderer supporting multiple distinct shapes & sizes.
 * All shapes stay within a compact max width so they fit cleanly down the chimney.
 */
export function GiftShapeMesh({
  shape,
  wrapColor,
  ribbonColor = '#ffd86b',
  scale = 1,
  emissiveIntensity = 0,
}: GiftShapeMeshProps) {
  if (shape === 'cylinder') {
    return (
      <group scale={scale}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.3, 0.3, 0.44, 12]} />
          <meshStandardMaterial
            color={wrapColor}
            emissive={wrapColor}
            emissiveIntensity={emissiveIntensity}
            roughness={0.44}
          />
        </mesh>
        <mesh position={[0, 0.2, 0]}>
          <cylinderGeometry args={[0.32, 0.32, 0.08, 12]} />
          <meshStandardMaterial color={ribbonColor} metalness={0.5} roughness={0.28} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.63, 0.46, 0.09]} />
          <meshStandardMaterial color={ribbonColor} metalness={0.5} roughness={0.28} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.09, 0.46, 0.63]} />
          <meshStandardMaterial color={ribbonColor} metalness={0.5} roughness={0.28} />
        </mesh>
      </group>
    );
  }

  const dims: [number, number, number] =
    shape === 'tall'
      ? [0.42, 0.62, 0.42]
      : shape === 'wide'
        ? [0.64, 0.32, 0.48]
        : [0.5, 0.44, 0.48];
  const [w, h, d] = dims;
  const r = Math.min(w, d) * 0.18;

  return (
    <group scale={scale}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial
          color={wrapColor}
          emissive={wrapColor}
          emissiveIntensity={emissiveIntensity}
          roughness={0.44}
        />
      </mesh>
      <mesh>
        <boxGeometry args={[w + 0.025, h + 0.025, r]} />
        <meshStandardMaterial color={ribbonColor} metalness={0.52} roughness={0.28} />
      </mesh>
      <mesh>
        <boxGeometry args={[r, h + 0.025, d + 0.025]} />
        <meshStandardMaterial color={ribbonColor} metalness={0.52} roughness={0.28} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * r * 0.85, h * 0.5 + 0.045, 0]}
          rotation={[0, 0, side * 0.45]}
        >
          <torusGeometry args={[r * 0.72, r * 0.22, 6, 10]} />
          <meshStandardMaterial color={ribbonColor} metalness={0.52} roughness={0.28} />
        </mesh>
      ))}
    </group>
  );
}
