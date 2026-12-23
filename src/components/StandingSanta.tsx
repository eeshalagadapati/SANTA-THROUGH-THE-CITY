import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import { getSharedGeometries, getSleighPalette } from './sleighMaterials';

interface StandingSantaProps {
  walkPhaseRef?: React.MutableRefObject<number>;
  walkAmpRef?: React.MutableRefObject<number>;
  holdingGiftColor?: string | null;
}

/**
 * Reusable standing/walking stylised Santa matching the seated sleigh Santa.
 * Used both on the rooftop chimney sequence and inside the living room.
 * Local feet rest at y = 0, facing +Z.
 */
export function StandingSanta({
  walkPhaseRef,
  walkAmpRef,
  holdingGiftColor = null,
}: StandingSantaProps) {
  const palette = getSleighPalette();
  const shared = getSharedGeometries();

  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const bodyBounceRef = useRef<THREE.Group>(null);
  const pomPomRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const phase = walkPhaseRef ? walkPhaseRef.current : 0;
    const amp = walkAmpRef ? walkAmpRef.current : 0;
    const swing = Math.sin(phase) * 0.55 * amp;

    if (leftLegRef.current) leftLegRef.current.rotation.x = swing;
    if (rightLegRef.current) rightLegRef.current.rotation.x = -swing;

    if (holdingGiftColor) {
      // Arms raised forward cradling the gift
      if (leftArmRef.current) leftArmRef.current.rotation.x = -1.05;
      if (rightArmRef.current) rightArmRef.current.rotation.x = -1.05;
    } else {
      if (leftArmRef.current) leftArmRef.current.rotation.x = -swing * 0.7;
      if (rightArmRef.current) rightArmRef.current.rotation.x = swing * 0.7;
    }

    if (bodyBounceRef.current) {
      bodyBounceRef.current.position.y = Math.abs(Math.sin(phase)) * 0.055 * amp;
    }

    if (pomPomRef.current) {
      const t = clock.getElapsedTime();
      pomPomRef.current.position.x = -0.1 + Math.sin(t * 4.5) * 0.025;
    }
  });

  return (
    <group name="standing-santa">
      {/* Legs & Boots (pivoting at hips, bottom of boots at y = 0) */}
      <group ref={leftLegRef} position={[-0.17, 0.56, 0]}>
        <mesh position={[0, -0.2, 0]} material={palette.velvetRed} castShadow>
          <cylinderGeometry args={[0.115, 0.105, 0.36, 10]} />
        </mesh>
        <mesh position={[0, -0.35, 0]} material={palette.furWhite}>
          <cylinderGeometry args={[0.125, 0.125, 0.08, 10]} />
        </mesh>
        <mesh position={[0, -0.46, 0.03]} material={palette.leatherBlack} castShadow>
          <boxGeometry args={[0.19, 0.18, 0.28]} />
        </mesh>
      </group>

      <group ref={rightLegRef} position={[0.17, 0.56, 0]}>
        <mesh position={[0, -0.2, 0]} material={palette.velvetRed} castShadow>
          <cylinderGeometry args={[0.115, 0.105, 0.36, 10]} />
        </mesh>
        <mesh position={[0, -0.35, 0]} material={palette.furWhite}>
          <cylinderGeometry args={[0.125, 0.125, 0.08, 10]} />
        </mesh>
        <mesh position={[0, -0.46, 0.03]} material={palette.leatherBlack} castShadow>
          <boxGeometry args={[0.19, 0.18, 0.28]} />
        </mesh>
      </group>

      {/* Upper body bounces gently with walk stride */}
      <group ref={bodyBounceRef}>
        {/* Coat torso */}
        <mesh position={[0, 0.92, 0]} material={palette.velvetRed} castShadow>
          <cylinderGeometry args={[0.33, 0.42, 0.78, 12]} />
        </mesh>
        {/* Neat round belly */}
        <mesh
          geometry={shared.unitSphereLow}
          position={[0, 0.84, 0.1]}
          scale={[0.34, 0.3, 0.28]}
          material={palette.velvetRed}
          castShadow
        />
        {/* Lower white fur coat hem */}
        <mesh position={[0, 0.56, 0]} rotation={[Math.PI / 2, 0, 0]} material={palette.furWhite}>
          <torusGeometry args={[0.4, 0.055, 8, 16]} />
        </mesh>
        {/* Front fur placket */}
        <mesh position={[0, 0.92, 0.36]} material={palette.furWhite}>
          <boxGeometry args={[0.12, 0.72, 0.06]} />
        </mesh>
        {/* Shoulder fur collar */}
        <mesh position={[0, 1.28, 0]} rotation={[Math.PI / 2, 0, 0]} material={palette.furWhite}>
          <torusGeometry args={[0.32, 0.075, 8, 16]} />
        </mesh>
        {/* Black leather belt & gold buckle */}
        <mesh position={[0, 0.8, 0.02]} rotation={[Math.PI / 2, 0, 0]} material={palette.leatherBlack}>
          <torusGeometry args={[0.38, 0.048, 8, 18]} />
        </mesh>
        <mesh position={[0, 0.8, 0.4]} material={palette.goldTrim}>
          <boxGeometry args={[0.18, 0.14, 0.05]} />
        </mesh>

        {/* Left & Right Arms */}
        <group ref={leftArmRef} position={[-0.38, 1.18, 0]}>
          <mesh position={[0, -0.18, 0]} material={palette.velvetRed} castShadow>
            <cylinderGeometry args={[0.095, 0.088, 0.36, 8]} />
          </mesh>
          <mesh position={[0, -0.35, 0]} rotation={[Math.PI / 2, 0, 0]} material={palette.furWhite}>
            <torusGeometry args={[0.092, 0.03, 6, 12]} />
          </mesh>
          <mesh
            geometry={shared.unitSphereLow}
            position={[0, -0.43, 0]}
            scale={[0.085, 0.085, 0.085]}
            material={palette.leatherBlack}
          />
        </group>

        <group ref={rightArmRef} position={[0.38, 1.18, 0]}>
          <mesh position={[0, -0.18, 0]} material={palette.velvetRed} castShadow>
            <cylinderGeometry args={[0.095, 0.088, 0.36, 8]} />
          </mesh>
          <mesh position={[0, -0.35, 0]} rotation={[Math.PI / 2, 0, 0]} material={palette.furWhite}>
            <torusGeometry args={[0.092, 0.03, 6, 12]} />
          </mesh>
          <mesh
            geometry={shared.unitSphereLow}
            position={[0, -0.43, 0]}
            scale={[0.085, 0.085, 0.085]}
            material={palette.leatherBlack}
          />
        </group>

        {/* Carried gift box */}
        {holdingGiftColor && (
          <group position={[0, 1.0, 0.44]} name="carried-gift">
            <mesh castShadow>
              <boxGeometry args={[0.42, 0.36, 0.38]} />
              <meshStandardMaterial color={holdingGiftColor} roughness={0.48} />
            </mesh>
            <mesh>
              <boxGeometry args={[0.44, 0.38, 0.08]} />
              <meshStandardMaterial color="#ffd452" metalness={0.55} roughness={0.28} />
            </mesh>
            <mesh>
              <boxGeometry args={[0.08, 0.38, 0.4]} />
              <meshStandardMaterial color="#ffd452" metalness={0.55} roughness={0.28} />
            </mesh>
          </group>
        )}

        {/* Head & Friendly Face (facing +Z) */}
        <group position={[0, 1.54, 0]}>
          <mesh
            geometry={shared.unitSphereLow}
            scale={[0.24, 0.255, 0.23]}
            material={palette.santaSkin}
            castShadow
          />
          {/* Eyes with catchlights */}
          {[-0.085, 0.085].map((ex) => (
            <group key={ex} position={[ex, 0.04, 0.215]}>
              <mesh
                geometry={shared.eyeSphere}
                scale={[0.78, 0.85, 0.65]}
                material={palette.eyeDark}
              />
              <mesh
                geometry={shared.catchLight}
                position={[0.01, 0.012, 0.022]}
                material={palette.eyeWhite}
              />
            </group>
          ))}
          {/* Nose & rosy cheeks */}
          <mesh
            geometry={shared.unitSphereLow}
            position={[0, -0.01, 0.24]}
            scale={[0.048, 0.04, 0.044]}
            material={palette.noseRose}
          />
          {[-0.135, 0.135].map((cx) => (
            <mesh
              key={cx}
              geometry={shared.unitSphereLow}
              position={[cx, -0.03, 0.19]}
              scale={[0.052, 0.034, 0.025]}
              material={palette.cheekRose}
            />
          ))}
          {/* Groomed white beard & moustache */}
          <mesh
            geometry={shared.unitSphereLow}
            position={[0, -0.13, 0.145]}
            scale={[0.19, 0.17, 0.12]}
            material={palette.beardWhite}
          />
          <mesh
            geometry={shared.unitSphereLow}
            position={[0, -0.22, 0.14]}
            scale={[0.12, 0.11, 0.09]}
            material={palette.beardWhite}
          />
          <mesh
            geometry={shared.unitSphereLow}
            position={[-0.07, -0.06, 0.215]}
            scale={[0.08, 0.035, 0.04]}
            material={palette.beardWhite}
          />
          <mesh
            geometry={shared.unitSphereLow}
            position={[0.07, -0.06, 0.215]}
            scale={[0.08, 0.035, 0.04]}
            material={palette.beardWhite}
          />
          {/* Red velvet hat & fur band */}
          <mesh position={[0, 0.17, 0]} rotation={[Math.PI * 0.48, 0, 0]} material={palette.furWhite}>
            <torusGeometry args={[0.235, 0.06, 8, 18]} />
          </mesh>
          <mesh position={[-0.04, 0.38, -0.08]} rotation={[-0.36, 0, 0.15]} material={palette.velvetRed} castShadow>
            <coneGeometry args={[0.22, 0.52, 10]} />
          </mesh>
          <mesh
            ref={pomPomRef}
            geometry={shared.unitSphereLow}
            position={[-0.1, 0.56, -0.22]}
            scale={[0.085, 0.085, 0.085]}
            material={palette.furWhite}
          />
        </group>
      </group>
    </group>
  );
}
