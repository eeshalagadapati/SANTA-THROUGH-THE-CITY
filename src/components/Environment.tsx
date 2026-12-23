import { useEffect, useRef } from 'react';
import { Stars } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { LEVEL_CONFIG } from '../config/levelConfig';
import { flightRef } from '../state/flightRef';

const STRIPE_COUNT = 8;
const PILLAR_X = 16.2;
const PILLAR_HEIGHT = 21.0;

function FinishMarker() {
  const ringRef = useRef<THREE.Mesh>(null);
  const stripesRef = useRef<THREE.InstancedMesh>(null);
  const finishZ = LEVEL_CONFIG.finishZ;
  const stripeHeight = PILLAR_HEIGHT / STRIPE_COUNT;

  // Instance all 16 candy-cane pillar stripes into a single draw call
  useEffect(() => {
    const mesh = stripesRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const red = new THREE.Color('#d93438');
    const white = new THREE.Color('#f4f7ff');
    let i = 0;

    for (const px of [-PILLAR_X, PILLAR_X]) {
      for (let idx = 0; idx < STRIPE_COUNT; idx++) {
        dummy.position.set(px, 0.9 + stripeHeight * (idx + 0.5), 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        mesh.setColorAt(i, idx % 2 === 0 ? red : white);
        i++;
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [stripeHeight]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * 0.65;
    }
  });

  return (
    <group position={[0, 0, finishZ]} name="finish-marker">
      {/* Ground finish line strip */}
      <mesh position={[0, 0.08, 0]} receiveShadow>
        <boxGeometry args={[PILLAR_X * 2 + 1.2, 0.14, 2.2]} />
        <meshStandardMaterial
          color="#ffd873"
          emissive="#ffae34"
          emissiveIntensity={0.65}
          roughness={0.4}
        />
      </mesh>

      {/* Instanced candy-cane pillar stripes (left & right poles, 1 draw call) */}
      <instancedMesh
        ref={stripesRef}
        args={[undefined, undefined, STRIPE_COUNT * 2]}
        castShadow
      >
        <cylinderGeometry args={[0.58, 0.58, stripeHeight, 12]} />
        <meshStandardMaterial color="#ffffff" roughness={0.45} />
      </instancedMesh>

      {/* Left & Right bases and glowing lantern finials */}
      {[-PILLAR_X, PILLAR_X].map((px) => (
        <group key={px} position={[px, 0, 0]}>
          {/* Stone/Snow base */}
          <mesh position={[0, 0.45, 0]} receiveShadow>
            <cylinderGeometry args={[1.35, 1.55, 0.9, 10]} />
            <meshStandardMaterial color="#dce8ff" roughness={0.9} />
          </mesh>

          {/* Glowing lantern finial atop each pillar */}
          <mesh position={[0, PILLAR_HEIGHT + 1.45, 0]}>
            <sphereGeometry args={[0.92, 16, 16]} />
            <meshStandardMaterial
              color="#fff1b8"
              emissive="#ffc94d"
              emissiveIntensity={2.0}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}

      {/* Upper archway beam */}
      <mesh position={[0, PILLAR_HEIGHT + 1.2, 0]}>
        <boxGeometry args={[PILLAR_X * 2 + 0.5, 1.0, 0.9]} />
        <meshStandardMaterial
          color="#d93438"
          emissive="#5c0d10"
          emissiveIntensity={0.35}
          roughness={0.45}
        />
      </mesh>

      {/* Gold trim along arch */}
      <mesh position={[0, PILLAR_HEIGHT + 0.62, 0]}>
        <boxGeometry args={[PILLAR_X * 2 + 0.6, 0.24, 1.0]} />
        <meshStandardMaterial
          color="#ffd86e"
          emissive="#ffae34"
          emissiveIntensity={0.8}
          metalness={0.5}
          roughness={0.25}
        />
      </mesh>

      {/* Glowing rotating portal ring right at flight height */}
      <mesh ref={ringRef} position={[0, 12.2, 0]}>
        <torusGeometry args={[6.4, 0.28, 12, 48]} />
        <meshStandardMaterial
          color="#fff1a8"
          emissive="#ffc847"
          emissiveIntensity={1.6}
          metalness={0.35}
          roughness={0.25}
        />
      </mesh>

      {/* Subtle warm beacon light illuminating the arch */}
      <pointLight
        position={[0, 13, 2.5]}
        color="#ffd479"
        intensity={45}
        distance={38}
        decay={2}
      />
    </group>
  );
}

export function Environment() {
  const groundLength = Math.abs(LEVEL_CONFIG.finishZ) + 280;
  const groundCenterZ = LEVEL_CONFIG.finishZ * 0.5 - 30;
  const moonLightRef = useRef<THREE.DirectionalLight>(null);

  // Keep directional moonlight shadow frustum centered near the sleigh so shadows
  // stay crisp along the entire extended route
  useFrame(() => {
    const light = moonLightRef.current;
    if (!light) return;
    const z = flightRef.position.z;
    light.position.set(48, 72, z - 18);
    light.target.position.set(0, 0, z - 18);
    light.target.updateMatrixWorld();
  });

  return (
    <group name="environment">
      {/* Night sky color and soft horizon fog */}
      <color attach="background" args={['#0b1528']} />
      <fog attach="fog" args={['#0b1528', 75, 320]} />

      {/* Crisp static starfield */}
      <Stars
        radius={160}
        depth={70}
        count={1600}
        factor={3.4}
        saturation={0.2}
        fade
        speed={0}
      />

      {/* Ambient & moonlight illumination */}
      <ambientLight intensity={0.28} color="#8ba8dc" />
      <hemisphereLight args={['#4c6ca6', '#1c2942', 0.85]} />
      <directionalLight
        ref={moonLightRef}
        position={[48, 72, -18]}
        intensity={1.55}
        color="#dce8ff"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={10}
        shadow-camera-far={240}
        shadow-camera-left={-70}
        shadow-camera-right={70}
        shadow-camera-top={85}
        shadow-camera-bottom={-85}
        shadow-bias={-0.0005}
      />
      {/* Gentle cool rim light from behind-left to pop the sleigh silhouette */}
      <directionalLight position={[-25, 22, 40]} intensity={0.45} color="#7ea8ff" />

      {/* Full moon hanging ahead in the night sky (fog disabled so it glows cleanly) */}
      <group position={[52, 62, LEVEL_CONFIG.finishZ - 70]}>
        <mesh>
          <sphereGeometry args={[12, 24, 24]} />
          <meshBasicMaterial color="#fff8de" fog={false} />
        </mesh>
        <mesh>
          <sphereGeometry args={[16.5, 20, 20]} />
          <meshBasicMaterial
            color="#a9c6ff"
            transparent
            opacity={0.14}
            fog={false}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Wide snowy ground plane */}
      <mesh
        position={[0, 0, groundCenterZ]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[280, groundLength]} />
        <meshStandardMaterial color="#cfdcf2" roughness={0.95} metalness={0.0} />
      </mesh>

      {/* Subtle packed-snow lane directly under the row of houses */}
      <mesh
        position={[0, 0.03, groundCenterZ]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[14.5, groundLength]} />
        <meshStandardMaterial color="#aebfda" roughness={0.96} />
      </mesh>

      {/* Side snowbanks framing the flight corridor subtly */}
      {[-22, 22].map((bx) => (
        <mesh
          key={bx}
          position={[bx, 0.55, groundCenterZ]}
          rotation={[0, 0, 0]}
          receiveShadow
        >
          <boxGeometry args={[6.5, 1.1, groundLength]} />
          <meshStandardMaterial color="#bdd0ec" roughness={0.95} />
        </mesh>
      ))}

      {/* Visible finish marker past the final house */}
      <FinishMarker />
    </group>
  );
}
