import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { flightRef } from '../state/flightRef';
import { useGameStore } from '../store/gameStore';
import {
  createTaperedCurveGeometry,
  getSharedGeometries,
  getSleighPalette,
} from './sleighMaterials';

interface SantaProps {
  position?: [number, number, number];
}

export function Santa({ position = [0, 0.56, -0.14] }: SantaProps) {
  const phase = useGameStore((s) => s.phase);
  const palette = getSleighPalette();
  const shared = getSharedGeometries();

  const santaRootRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const pomPomRef = useRef<THREE.Group>(null);
  const upperTorsoRef = useRef<THREE.Group>(null);

  const geometries = useMemo(() => {
    // Broad-shouldered, gently rounded velvet coat torso (Lathe profile)
    const torsoPts = [
      new THREE.Vector2(0.01, -0.44),
      new THREE.Vector2(0.42, -0.42),
      new THREE.Vector2(0.48, -0.22),
      new THREE.Vector2(0.46, 0.02),
      new THREE.Vector2(0.43, 0.24),
      new THREE.Vector2(0.46, 0.42),
      new THREE.Vector2(0.32, 0.50),
      new THREE.Vector2(0.18, 0.53),
      new THREE.Vector2(0.01, 0.54),
    ];
    const torsoGeo = new THREE.LatheGeometry(torsoPts, 14);

    // Sculpted white fur shoulder mantle/collar
    const mantlePts = [
      new THREE.Vector2(0.19, 0.44),
      new THREE.Vector2(0.42, 0.45),
      new THREE.Vector2(0.51, 0.34),
      new THREE.Vector2(0.47, 0.28),
      new THREE.Vector2(0.34, 0.38),
      new THREE.Vector2(0.19, 0.40),
    ];
    const mantleGeo = new THREE.LatheGeometry(mantlePts, 14);

    // Curved drooping Santa hat cone
    const hatCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.39, 0.0),
      new THREE.Vector3(-0.02, 0.62, 0.06),
      new THREE.Vector3(-0.06, 0.78, 0.22),
      new THREE.Vector3(-0.11, 0.76, 0.40),
      new THREE.Vector3(-0.14, 0.66, 0.50),
    ]);
    const hatGeo = createTaperedCurveGeometry(hatCurve, 0.30, 0.05, 16, 12);

    // Curled moustache halves (right & left, facing -Z)
    const rightStacheCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.01, 0.12, -0.285),
      new THREE.Vector3(0.09, 0.115, -0.275),
      new THREE.Vector3(0.17, 0.10, -0.225),
      new THREE.Vector3(0.215, 0.135, -0.195),
      new THREE.Vector3(0.205, 0.165, -0.192),
    ]);
    const leftStacheCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.01, 0.12, -0.285),
      new THREE.Vector3(-0.09, 0.115, -0.275),
      new THREE.Vector3(-0.17, 0.10, -0.225),
      new THREE.Vector3(-0.215, 0.135, -0.195),
      new THREE.Vector3(-0.205, 0.165, -0.192),
    ]);
    const rightStacheGeo = createTaperedCurveGeometry(rightStacheCurve, 0.044, 0.014, 12, 8);
    const leftStacheGeo = createTaperedCurveGeometry(leftStacheCurve, 0.044, 0.014, 12, 8);

    // Expressive gently arched eyebrows
    const rightBrowCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.045, 0.315, -0.268),
      new THREE.Vector3(0.105, 0.352, -0.258),
      new THREE.Vector3(0.162, 0.328, -0.232),
    ]);
    const leftBrowCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.045, 0.315, -0.268),
      new THREE.Vector3(-0.105, 0.352, -0.258),
      new THREE.Vector3(-0.162, 0.328, -0.232),
    ]);
    const rightBrowGeo = createTaperedCurveGeometry(rightBrowCurve, 0.022, 0.012, 8, 6);
    const leftBrowGeo = createTaperedCurveGeometry(leftBrowCurve, 0.022, 0.012, 8, 6);

    // Well-groomed sculpted layered beard (extruded heart/shield silhouette tucked beneath jawline)
    const beardShape = new THREE.Shape();
    beardShape.moveTo(-0.23, 0.14);
    beardShape.quadraticCurveTo(-0.25, -0.05, -0.15, -0.17);
    beardShape.quadraticCurveTo(-0.06, -0.25, 0.0, -0.27);
    beardShape.quadraticCurveTo(0.06, -0.25, 0.15, -0.17);
    beardShape.quadraticCurveTo(0.25, -0.05, 0.23, 0.14);
    beardShape.quadraticCurveTo(0.11, 0.08, 0.0, 0.09);
    beardShape.quadraticCurveTo(-0.11, 0.08, -0.23, 0.14);

    const beardGeo = new THREE.ExtrudeGeometry(beardShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.065,
      bevelSize: 0.04,
      bevelSegments: 3,
      curveSegments: 10,
    });
    beardGeo.translate(0, 0, -0.07);
    beardGeo.computeVertexNormals();

    return {
      torsoGeo,
      mantleGeo,
      hatGeo,
      rightStacheGeo,
      leftStacheGeo,
      rightBrowGeo,
      leftBrowGeo,
      beardGeo,
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
    };
  }, [geometries]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = flightRef.elapsed;

    // Hide seated Santa cleanly while he's climbing the chimney or inside a house
    if (santaRootRef.current) {
      santaRootRef.current.visible = flightRef.isSantaOnSleigh;
      if (!flightRef.isSantaOnSleigh) return;
    }

    // On the start screen, gently turn Santa's head toward the 3/4 rear-right camera
    // so his friendly face is visible. During flight, face forward with subtle turn lean.
    const targetHeadYaw =
      phase === 'menu'
        ? -1.62 + Math.sin(t * 0.9) * 0.05
        : -flightRef.rotation.y * 0.65;
    const targetHeadPitch =
      phase === 'menu'
        ? 0.08 + Math.sin(t * 1.1) * 0.025
        : Math.sin(t * 1.8) * 0.025;
    const targetTorsoYaw = phase === 'menu' ? -0.18 : 0;

    const blend = 1 - Math.exp(-5.0 * delta);

    if (headRef.current) {
      // Hide Santa's head and hat cleanly in first-person so nothing blocks the lens
      headRef.current.visible = flightRef.viewBlend < 0.3;
      headRef.current.rotation.y += (targetHeadYaw - headRef.current.rotation.y) * blend;
      headRef.current.rotation.x += (targetHeadPitch - headRef.current.rotation.x) * blend;
    }

    if (upperTorsoRef.current) {
      upperTorsoRef.current.rotation.y +=
        (targetTorsoYaw - upperTorsoRef.current.rotation.y) * blend;
    }

    // Gentle breeze sway on Santa's hat pom-pom
    if (pomPomRef.current) {
      const swayX = Math.sin(t * 4.2) * 0.035 - flightRef.velocity.x * 0.008;
      const swayY = Math.cos(t * 5.1) * 0.025;
      pomPomRef.current.position.set(-0.14 + swayX, 0.65 + swayY, 0.51);
    }
  });

  return (
    <group ref={santaRootRef} position={position} name="santa">
      {/* === SEATED LEGS & BOOTS (inside sleigh footwell) === */}
      {[-0.2, 0.2].map((lx) => (
        <group key={lx} position={[lx, -0.34, -0.14]}>
          {/* Thigh */}
          <mesh
            position={[0, -0.02, -0.24]}
            rotation={[Math.PI * 0.48, 0, 0]}
            material={palette.velvetRed}
            castShadow
          >
            <cylinderGeometry args={[0.14, 0.16, 0.5, 10]} />
          </mesh>
          {/* Lower leg / calf */}
          <mesh
            position={[0, -0.18, -0.52]}
            rotation={[0.35, 0, 0]}
            material={palette.velvetRed}
          >
            <cylinderGeometry args={[0.12, 0.135, 0.34, 10]} />
          </mesh>
          {/* White fur boot cuff */}
          <mesh position={[0, -0.26, -0.56]} rotation={[0.35, 0, 0]} material={palette.furWhite}>
            <cylinderGeometry args={[0.145, 0.145, 0.09, 10]} />
          </mesh>
          {/* Black leather boot */}
          <mesh position={[0, -0.38, -0.62]} material={palette.leatherBlack}>
            <boxGeometry args={[0.22, 0.2, 0.34]} />
          </mesh>
          {/* Rounded boot toe */}
          <mesh
            geometry={shared.unitSphereLow}
            position={[0, -0.4, -0.78]}
            scale={[0.11, 0.09, 0.12]}
            material={palette.leatherBlack}
          />
        </group>
      ))}

      {/* === UPPER BODY === */}
      <group ref={upperTorsoRef}>
        {/* Broad-shouldered velvet coat torso */}
        <mesh geometry={geometries.torsoGeo} material={palette.velvetRed} castShadow />

        {/* Neat round jolly belly */}
        <mesh
          geometry={shared.unitSphereLow}
          position={[0, -0.08, -0.13]}
          scale={[0.41, 0.36, 0.35]}
          material={palette.velvetRed}
          castShadow
        />

        {/* Lower coat white fur hem */}
        <mesh position={[0, -0.42, -0.02]} rotation={[Math.PI / 2, 0, 0]} material={palette.furWhite}>
          <torusGeometry args={[0.42, 0.065, 8, 18]} />
        </mesh>

        {/* Vertical center-front white fur coat placket */}
        <mesh position={[0, 0.02, -0.45]} rotation={[0.08, 0, 0]} material={palette.furWhite}>
          <boxGeometry args={[0.14, 0.82, 0.08]} />
        </mesh>

        {/* White fur shoulder mantle/collar */}
        <mesh geometry={geometries.mantleGeo} material={palette.furWhite} castShadow />

        {/* Black leather belt wrapping around waist */}
        <mesh
          position={[0, -0.13, -0.05]}
          rotation={[Math.PI / 2, 0, 0]}
          material={palette.leatherBlack}
        >
          <torusGeometry args={[0.445, 0.055, 8, 22]} />
        </mesh>

        {/* Ornate hollow gold belt buckle */}
        <group position={[0, -0.13, -0.505]}>
          <mesh position={[0, 0.068, 0]} material={palette.goldTrim}>
            <boxGeometry args={[0.22, 0.032, 0.04]} />
          </mesh>
          <mesh position={[0, -0.068, 0]} material={palette.goldTrim}>
            <boxGeometry args={[0.22, 0.032, 0.04]} />
          </mesh>
          <mesh position={[-0.095, 0, 0]} material={palette.goldTrim}>
            <boxGeometry args={[0.032, 0.165, 0.04]} />
          </mesh>
          <mesh position={[0.095, 0, 0]} material={palette.goldTrim}>
            <boxGeometry args={[0.032, 0.165, 0.04]} />
          </mesh>
          <mesh position={[-0.02, 0, 0.015]} material={palette.goldTrim}>
            <boxGeometry args={[0.08, 0.022, 0.025]} />
          </mesh>
        </group>

        {/* Arms, cuffs, and black leather gloves holding reins */}
        {[-1, 1].map((side) => (
          <group key={side}>
            {/* Rounded broad shoulder cap */}
            <mesh
              geometry={shared.unitSphereLow}
              position={[side * 0.43, 0.34, -0.01]}
              scale={[0.17, 0.16, 0.17]}
              material={palette.velvetRed}
              castShadow
            />
            {/* Upper arm */}
            <mesh
              position={[side * 0.46, 0.18, -0.12]}
              rotation={[0.48, 0, -side * 0.16]}
              material={palette.velvetRed}
              castShadow
            >
              <cylinderGeometry args={[0.115, 0.13, 0.36, 10]} />
            </mesh>
            {/* Elbow */}
            <mesh
              geometry={shared.unitSphereLow}
              position={[side * 0.48, 0.05, -0.22]}
              scale={[0.11, 0.11, 0.11]}
              material={palette.velvetRed}
            />
            {/* Forearm reaching forward to reins */}
            <mesh
              position={[side * 0.46, 0.07, -0.4]}
              rotation={[1.48, 0, side * 0.1]}
              material={palette.velvetRed}
              castShadow
            >
              <cylinderGeometry args={[0.098, 0.112, 0.38, 10]} />
            </mesh>
            {/* Plush white fur wrist cuff */}
            <mesh
              position={[side * 0.445, 0.082, -0.53]}
              rotation={[0.1, 0, 0]}
              material={palette.furWhite}
            >
              <torusGeometry args={[0.102, 0.036, 8, 14]} />
            </mesh>
            {/* Gloved hand */}
            <mesh
              geometry={shared.unitSphereLow}
              position={[side * 0.44, 0.09, -0.62]}
              scale={[0.095, 0.085, 0.11]}
              material={palette.leatherBlack}
            />
            {/* Glove thumb */}
            <mesh
              geometry={shared.unitSphereLow}
              position={[side * 0.36, 0.12, -0.6]}
              scale={[0.04, 0.045, 0.06]}
              material={palette.leatherBlack}
            />
          </group>
        ))}

        {/* === HEAD GROUP (turns gently toward camera on start screen) === */}
        <group ref={headRef} position={[0, 0.56, -0.02]} name="santa-head">
          {/* Neck */}
          <mesh position={[0, 0.02, 0]} material={palette.santaSkin}>
            <cylinderGeometry args={[0.14, 0.16, 0.14, 10]} />
          </mesh>

          {/* Warm stylised oval head */}
          <mesh
            geometry={shared.unitSphereLow}
            position={[0, 0.24, -0.01]}
            scale={[0.285, 0.305, 0.275]}
            material={palette.santaSkin}
            castShadow
          />

          {/* Ears */}
          {[-1, 1].map((side) => (
            <mesh
              key={side}
              geometry={shared.unitSphereLow}
              position={[side * 0.275, 0.22, -0.01]}
              scale={[0.055, 0.078, 0.062]}
              material={palette.santaSkin}
            />
          ))}

          {/* Fluffy white sideburns & hair peeking around the back */}
          {[-1, 1].map((side) => (
            <mesh
              key={side}
              geometry={shared.unitSphereLow}
              position={[side * 0.24, 0.21, -0.11]}
              scale={[0.065, 0.115, 0.09]}
              material={palette.beardWhite}
            />
          ))}
          <mesh
            geometry={shared.unitSphereLow}
            position={[0, 0.24, 0.19]}
            scale={[0.26, 0.19, 0.14]}
            material={palette.beardWhite}
          />

          {/* Expressive eyes with white catchlights */}
          {[-1, 1].map((side) => (
            <group key={side} position={[side * 0.102, 0.255, -0.252]}>
              <mesh
                geometry={shared.unitSphereLow}
                scale={[0.044, 0.042, 0.028]}
                material={palette.eyeWhite}
              />
              <mesh
                geometry={shared.eyeSphere}
                position={[0, 0, -0.012]}
                scale={[0.82, 0.88, 0.72]}
                material={palette.eyeDark}
              />
              <mesh
                geometry={shared.catchLight}
                position={[0.012, 0.014, -0.036]}
                material={palette.eyeWhite}
              />
            </group>
          ))}

          {/* Expressive arched white eyebrows */}
          <mesh geometry={geometries.leftBrowGeo} material={palette.beardWhite} />
          <mesh geometry={geometries.rightBrowGeo} material={palette.beardWhite} />

          {/* Small friendly rounded nose */}
          <mesh
            geometry={shared.unitSphereLow}
            position={[0, 0.188, -0.292]}
            scale={[0.056, 0.046, 0.052]}
            material={palette.noseRose}
          />

          {/* Soft rosy cheeks */}
          {[-1, 1].map((side) => (
            <mesh
              key={side}
              geometry={shared.unitSphereLow}
              position={[side * 0.165, 0.165, -0.228]}
              scale={[0.062, 0.04, 0.032]}
              material={palette.cheekRose}
            />
          ))}

          {/* Gentle warm smile */}
          <mesh
            position={[0, 0.095, -0.255]}
            rotation={[0.25, 0, Math.PI]}
            material={palette.smileWarm}
          >
            <torusGeometry args={[0.065, 0.014, 6, 14, Math.PI]} />
          </mesh>

          {/* Well-groomed layered white beard */}
          <mesh
            geometry={geometries.beardGeo}
            position={[0, 0.01, -0.175]}
            rotation={[0.14, 0, 0]}
            material={palette.beardWhite}
            castShadow
          />
          {/* Subtle lower chin volume layer for richness */}
          <mesh
            geometry={shared.unitSphereLow}
            position={[0, -0.12, -0.18]}
            scale={[0.135, 0.13, 0.1]}
            material={palette.beardWhite}
          />

          {/* Curled white moustache */}
          <mesh geometry={geometries.leftStacheGeo} material={palette.beardWhite} />
          <mesh geometry={geometries.rightStacheGeo} material={palette.beardWhite} />

          {/* === RED VELVET SANTA HAT === */}
          <group name="santa-hat">
            {/* Plush white fur band */}
            <mesh
              position={[0, 0.405, 0.0]}
              rotation={[Math.PI * 0.46, 0, 0]}
              material={palette.furWhite}
              castShadow
            >
              <torusGeometry args={[0.28, 0.072, 10, 22]} />
            </mesh>
            {/* Curved velvet hat cone */}
            <mesh geometry={geometries.hatGeo} material={palette.velvetRed} castShadow />
            {/* Swaying plush pom-pom */}
            <group ref={pomPomRef} position={[-0.14, 0.65, 0.51]}>
              <mesh
                geometry={shared.unitSphereLow}
                scale={[0.105, 0.105, 0.105]}
                material={palette.furWhite}
                castShadow
              />
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}
