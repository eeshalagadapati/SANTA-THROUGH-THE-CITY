import { useEffect, useRef } from 'react';
import { Stars } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { HAZARDS_CONFIG } from '../config/hazardsConfig';
import { getLevelConfig } from '../config/levelConfig';
import { flightRef } from '../state/flightRef';
import { useGameStore } from '../store/gameStore';

const STRIPE_COUNT = 8;
const PILLAR_X = 16.2;
const PILLAR_HEIGHT = 21.0;

function FinishMarker({ finishZ }: { finishZ: number }) {
  const ringRef = useRef<THREE.Mesh>(null);
  const stripesRef = useRef<THREE.InstancedMesh>(null);
  const stripeHeight = PILLAR_HEIGHT / STRIPE_COUNT;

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
    if (useGameStore.getState().isPaused) return;
    const delta = Math.min(rawDelta, 0.05);
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * 0.65;
    }
  });

  return (
    <group position={[0, 0, finishZ]} name="finish-marker">
      <mesh position={[0, 0.08, 0]} receiveShadow>
        <boxGeometry args={[PILLAR_X * 2 + 1.2, 0.14, 2.2]} />
        <meshStandardMaterial
          color="#ffd873"
          emissive="#ffae34"
          emissiveIntensity={0.65}
          roughness={0.4}
        />
      </mesh>

      <instancedMesh
        ref={stripesRef}
        args={[undefined, undefined, STRIPE_COUNT * 2]}
        castShadow
      >
        <cylinderGeometry args={[0.58, 0.58, stripeHeight, 12]} />
        <meshStandardMaterial color="#ffffff" roughness={0.45} />
      </instancedMesh>

      {[-PILLAR_X, PILLAR_X].map((px) => (
        <group key={px} position={[px, 0, 0]}>
          <mesh position={[0, 0.45, 0]} receiveShadow>
            <cylinderGeometry args={[1.35, 1.55, 0.9, 10]} />
            <meshStandardMaterial color="#dce8ff" roughness={0.9} />
          </mesh>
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

      <mesh position={[0, PILLAR_HEIGHT + 1.2, 0]}>
        <boxGeometry args={[PILLAR_X * 2 + 0.5, 1.0, 0.9]} />
        <meshStandardMaterial
          color="#d93438"
          emissive="#5c0d10"
          emissiveIntensity={0.35}
          roughness={0.45}
        />
      </mesh>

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
  const currentLevelId = useGameStore((s) => s.currentLevelId);
  const level = getLevelConfig(currentLevelId);
  const { theme, finishZ } = level;

  const groundLength = Math.abs(finishZ) + 280;
  const groundCenterZ = finishZ * 0.5 - 30;
  const moonLightRef = useRef<THREE.DirectionalLight>(null);
  const fogRef = useRef<THREE.Fog>(null);

  useFrame((_, rawDelta) => {
    const light = moonLightRef.current;
    if (light) {
      const z = flightRef.position.z;
      light.position.set(48, 72, z - 18);
      light.target.position.set(0, 0, z - 18);
      light.target.updateMatrixWorld();
    }

    // Dynamically pull fog closer during heavy snowstorms; headlight opens visibility
    const fog = fogRef.current;
    if (fog) {
      const delta = Math.min(rawDelta, 0.05);
      const intensity = flightRef.snowIntensity;
      const stormNear = flightRef.headlightOn
        ? HAZARDS_CONFIG.snowFogNearWithLight
        : HAZARDS_CONFIG.snowFogNearNoLight;
      const stormFar = flightRef.headlightOn
        ? HAZARDS_CONFIG.snowFogFarWithLight
        : HAZARDS_CONFIG.snowFogFarNoLight;

      const targetNear = THREE.MathUtils.lerp(theme.fogNear, stormNear, intensity);
      const targetFar = THREE.MathUtils.lerp(theme.fogFar, stormFar, intensity);
      const blend = 1 - Math.exp(-3.5 * delta);
      fog.near += (targetNear - fog.near) * blend;
      fog.far += (targetFar - fog.far) * blend;
    }
  });

  return (
    <group name="environment">
      <color attach="background" args={[theme.skyColor]} />
      <fog ref={fogRef} attach="fog" args={[theme.fogColor, theme.fogNear, theme.fogFar]} />

      <Stars
        radius={160}
        depth={70}
        count={1400}
        factor={3.4}
        saturation={0.2}
        fade
        speed={0}
      />

      <ambientLight intensity={theme.ambientIntensity} color={theme.ambientColor} />
      <hemisphereLight args={[theme.hemiSky, theme.hemiGround, theme.hemiIntensity]} />
      <directionalLight
        ref={moonLightRef}
        position={[48, 72, -18]}
        intensity={theme.dirLightIntensity}
        color={theme.dirLightColor}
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
      <directionalLight position={[-25, 22, 40]} intensity={0.45} color={theme.rimLightColor} />

      <group position={[52, 62, finishZ - 70]}>
        <mesh>
          <sphereGeometry args={[12, 24, 24]} />
          <meshBasicMaterial color={theme.moonColor} fog={false} />
        </mesh>
        <mesh>
          <sphereGeometry args={[16.5, 20, 20]} />
          <meshBasicMaterial
            color={theme.moonHaloColor}
            transparent
            opacity={0.14}
            fog={false}
            depthWrite={false}
          />
        </mesh>
      </group>

      <mesh
        position={[0, 0, groundCenterZ]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[280, groundLength]} />
        <meshStandardMaterial color={theme.snowGroundColor} roughness={0.95} metalness={0.0} />
      </mesh>

      <mesh
        position={[0, 0.03, groundCenterZ]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[28, groundLength]} />
        <meshStandardMaterial color={theme.laneColor} roughness={0.96} />
      </mesh>

      {[-23, 23].map((bx) => (
        <mesh key={bx} position={[bx, 0.55, groundCenterZ]} receiveShadow>
          <boxGeometry args={[6.5, 1.1, groundLength]} />
          <meshStandardMaterial color={theme.snowbankColor} roughness={0.95} />
        </mesh>
      ))}

      <FinishMarker finishZ={finishZ} />
    </group>
  );
}
