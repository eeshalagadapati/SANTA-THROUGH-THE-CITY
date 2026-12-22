import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  createTaperedCurveGeometry,
  getSharedGeometries,
  getSleighPalette,
} from './sleighMaterials';

interface ReindeerAssets {
  bodyGeo: THREE.LatheGeometry;
  neckGeo: THREE.BufferGeometry;
  antlerMainR: THREE.BufferGeometry;
  antlerMainL: THREE.BufferGeometry;
  antlerBrowR: THREE.BufferGeometry;
  antlerBrowL: THREE.BufferGeometry;
  antlerCrownR: THREE.BufferGeometry;
  antlerCrownL: THREE.BufferGeometry;
}

let cachedReindeerAssets: ReindeerAssets | null = null;

/**
 * Shared sculpted reindeer geometries reused across all reindeer in the team.
 */
function getReindeerAssets(): ReindeerAssets {
  if (cachedReindeerAssets) return cachedReindeerAssets;

  // Sculpted torso profile oriented along Y, then rotated onto Z axis
  const bodyPts = [
    new THREE.Vector2(0.01, -0.62),
    new THREE.Vector2(0.21, -0.58),
    new THREE.Vector2(0.27, -0.40),
    new THREE.Vector2(0.25, -0.10),
    new THREE.Vector2(0.22, 0.18),
    new THREE.Vector2(0.27, 0.42),
    new THREE.Vector2(0.23, 0.57),
    new THREE.Vector2(0.01, 0.62),
  ];
  const bodyGeo = new THREE.LatheGeometry(bodyPts, 12);
  bodyGeo.rotateX(Math.PI / 2);

  // Graceful tapered neck curve
  const neckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.32, -0.40),
    new THREE.Vector3(0, 0.54, -0.52),
    new THREE.Vector3(0, 0.78, -0.64),
  ]);
  const neckGeo = createTaperedCurveGeometry(neckCurve, 0.185, 0.125, 8, 10);

  // Branching sculpted antlers (right & mirrored left)
  const makeAntler = (side: 1 | -1) => {
    const main = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.08, 0.96, -0.62),
      new THREE.Vector3(side * 0.22, 1.15, -0.52),
      new THREE.Vector3(side * 0.34, 1.38, -0.46),
      new THREE.Vector3(side * 0.30, 1.56, -0.54),
    ]);
    const brow = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.16, 1.10, -0.55),
      new THREE.Vector3(side * 0.20, 1.24, -0.74),
      new THREE.Vector3(side * 0.17, 1.34, -0.82),
    ]);
    const crown = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.27, 1.28, -0.49),
      new THREE.Vector3(side * 0.42, 1.42, -0.38),
      new THREE.Vector3(side * 0.44, 1.52, -0.40),
    ]);

    return {
      main: createTaperedCurveGeometry(main, 0.032, 0.012, 10, 6),
      brow: createTaperedCurveGeometry(brow, 0.022, 0.01, 6, 5),
      crown: createTaperedCurveGeometry(crown, 0.022, 0.01, 6, 5),
    };
  };

  const right = makeAntler(1);
  const left = makeAntler(-1);

  cachedReindeerAssets = {
    bodyGeo,
    neckGeo,
    antlerMainR: right.main,
    antlerMainL: left.main,
    antlerBrowR: right.brow,
    antlerBrowL: left.brow,
    antlerCrownR: right.crown,
    antlerCrownL: left.crown,
  };

  return cachedReindeerAssets;
}

export interface ReindeerProps {
  position: [number, number, number];
  phaseOffset: number;
  isLead?: boolean;
  gallopPhaseRef: React.MutableRefObject<number>;
  gallopBlendRef?: React.MutableRefObject<number>;
}

export function Reindeer({
  position,
  phaseOffset,
  isLead = false,
  gallopPhaseRef,
  gallopBlendRef,
}: ReindeerProps) {
  const palette = getSleighPalette();
  const shared = getSharedGeometries();
  const assets = getReindeerAssets();

  const bodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);

  const flUpper = useRef<THREE.Group>(null);
  const flLower = useRef<THREE.Group>(null);
  const frUpper = useRef<THREE.Group>(null);
  const frLower = useRef<THREE.Group>(null);
  const blUpper = useRef<THREE.Group>(null);
  const blLower = useRef<THREE.Group>(null);
  const brUpper = useRef<THREE.Group>(null);
  const brLower = useRef<THREE.Group>(null);

  const coatMat = isLead ? palette.leadCoat : palette.reindeerCoat;

  useFrame(() => {
    const t = gallopPhaseRef.current + phaseOffset;
    const amp = gallopBlendRef ? gallopBlendRef.current : 1;

    if (bodyRef.current) {
      bodyRef.current.position.y = Math.sin(t * 2) * 0.085 * amp;
      bodyRef.current.rotation.x = Math.cos(t * 2) * 0.055 * amp;
    }
    if (headRef.current) {
      headRef.current.rotation.x = Math.sin(t * 2 - 0.6) * 0.05 * amp;
    }

    // Gentle articulated running gait (smoothly settles to standing when landed)
    const fl = Math.sin(t);
    const fr = Math.sin(t + 0.55);
    const bl = Math.sin(t + Math.PI);
    const br = Math.sin(t + Math.PI + 0.55);

    if (flUpper.current) flUpper.current.rotation.x = fl * 0.52 * amp;
    if (flLower.current) flLower.current.rotation.x = -Math.max(0, fl) * 0.58 * amp;

    if (frUpper.current) frUpper.current.rotation.x = fr * 0.52 * amp;
    if (frLower.current) frLower.current.rotation.x = -Math.max(0, fr) * 0.58 * amp;

    if (blUpper.current) blUpper.current.rotation.x = bl * 0.48 * amp;
    if (blLower.current) blLower.current.rotation.x = Math.max(0, -bl) * 0.52 * amp;

    if (brUpper.current) brUpper.current.rotation.x = br * 0.48 * amp;
    if (brLower.current) brLower.current.rotation.x = Math.max(0, -br) * 0.52 * amp;
  });

  const renderLeg = (
    upperRef: React.RefObject<THREE.Group>,
    lowerRef: React.RefObject<THREE.Group>,
    pos: [number, number, number],
    isFront: boolean
  ) => (
    <group ref={upperRef} position={pos}>
      {/* Upper muscular thigh/shoulder segment */}
      <mesh position={[0, -0.14, 0]} material={coatMat} castShadow>
        <cylinderGeometry args={[isFront ? 0.072 : 0.088, 0.055, 0.3, 8]} />
      </mesh>
      {/* Knee/hock joint + lower shin */}
      <group ref={lowerRef} position={[0, -0.28, 0]}>
        <mesh
          geometry={shared.unitSphereLow}
          scale={[0.055, 0.055, 0.055]}
          material={coatMat}
        />
        <mesh position={[0, -0.15, 0]} material={coatMat} castShadow>
          <cylinderGeometry args={[0.048, 0.036, 0.3, 8]} />
        </mesh>
        {/* Dark hoof */}
        <mesh position={[0, -0.31, -0.015]} material={palette.hoofDark}>
          <cylinderGeometry args={[0.042, 0.052, 0.08, 8]} />
        </mesh>
      </group>
    </group>
  );

  return (
    <group position={position} name={isLead ? 'rudolph' : 'reindeer'}>
      <group ref={bodyRef}>
        {/* Sculpted body */}
        <mesh
          geometry={assets.bodyGeo}
          position={[0, 0.25, 0]}
          material={coatMat}
          castShadow
        />

        {/* Soft cream chest ruff & underbelly */}
        <mesh
          geometry={shared.unitSphereLow}
          position={[0, 0.24, -0.52]}
          scale={[0.21, 0.2, 0.16]}
          material={palette.reindeerCream}
        />
        <mesh
          geometry={shared.unitSphereLow}
          position={[0, 0.08, -0.02]}
          scale={[0.21, 0.09, 0.42]}
          material={palette.reindeerCream}
        />

        {/* Tapered neck */}
        <mesh geometry={assets.neckGeo} material={coatMat} castShadow />

        {/* === RED LEATHER HARNESS & GOLD BELLS === */}
        {/* Chest collar */}
        <mesh
          position={[0, 0.30, -0.45]}
          rotation={[0.42, 0, 0]}
          material={palette.harnessRed}
        >
          <torusGeometry args={[0.245, 0.04, 8, 18]} />
        </mesh>
        {/* Gold piping along collar */}
        <mesh
          position={[0, 0.31, -0.46]}
          rotation={[0.42, 0, 0]}
          material={palette.goldTrim}
        >
          <torusGeometry args={[0.252, 0.012, 6, 18]} />
        </mesh>
        {/* 3 gleaming gold sleigh bells */}
        <mesh
          geometry={shared.bellSphere}
          position={[0, 0.08, -0.59]}
          material={palette.goldTrim}
        />
        <mesh
          geometry={shared.bellSphere}
          position={[-0.19, 0.19, -0.54]}
          material={palette.goldTrim}
        />
        <mesh
          geometry={shared.bellSphere}
          position={[0.19, 0.19, -0.54]}
          material={palette.goldTrim}
        />

        {/* Girth belly strap */}
        <mesh
          position={[0, 0.25, -0.06]}
          rotation={[Math.PI / 2, 0, 0]}
          material={palette.harnessRed}
        >
          <torusGeometry args={[0.25, 0.032, 6, 18]} />
        </mesh>
        {/* Red saddle pad & gold rein turret ring */}
        <mesh position={[0, 0.47, -0.06]} material={palette.harnessRed}>
          <boxGeometry args={[0.38, 0.08, 0.28]} />
        </mesh>
        <mesh position={[0, 0.52, -0.06]} material={palette.goldTrim}>
          <boxGeometry args={[0.40, 0.025, 0.30]} />
        </mesh>
        <mesh
          position={[0, 0.58, -0.06]}
          rotation={[0, Math.PI / 2, 0]}
          material={palette.goldTrim}
        >
          <torusGeometry args={[0.055, 0.014, 6, 12]} />
        </mesh>

        {/* === HEAD, EARS, ANTLERS === */}
        <group ref={headRef}>
          {/* Sculpted head cranium */}
          <mesh
            geometry={shared.unitSphereLow}
            position={[0, 0.85, -0.68]}
            scale={[0.165, 0.15, 0.22]}
            material={coatMat}
            castShadow
          />
          {/* Tapered muzzle */}
          <mesh
            geometry={shared.unitSphereLow}
            position={[0, 0.78, -0.92]}
            scale={[0.105, 0.092, 0.18]}
            material={palette.reindeerCream}
          />
          {/* Red leather noseband */}
          <mesh
            position={[0, 0.80, -0.84]}
            rotation={[0.25, 0, 0]}
            material={palette.harnessRed}
          >
            <torusGeometry args={[0.118, 0.018, 6, 14]} />
          </mesh>

          {/* Nose (glowing red for Rudolph!) */}
          <mesh
            geometry={shared.unitSphereLow}
            position={[0, 0.80, -1.09]}
            scale={isLead ? [0.092, 0.085, 0.088] : [0.058, 0.048, 0.052]}
            material={isLead ? palette.rudolphNose : palette.darkNose}
          />

          {/* Expressive dark eyes + highlight */}
          {[-1, 1].map((side) => (
            <group key={side} position={[side * 0.145, 0.89, -0.75]}>
              <mesh
                geometry={shared.eyeSphere}
                scale={[0.82, 0.82, 0.82]}
                material={palette.eyeDark}
              />
              <mesh
                geometry={shared.catchLight}
                position={[side * 0.014, 0.012, -0.022]}
                material={palette.eyeWhite}
              />
            </group>
          ))}

          {/* Alert cupped ears */}
          {[-1, 1].map((side) => (
            <group
              key={side}
              position={[side * 0.16, 0.96, -0.58]}
              rotation={[0.25, -side * 0.25, -side * 0.65]}
            >
              <mesh
                geometry={shared.unitSphereLow}
                scale={[0.048, 0.115, 0.055]}
                material={coatMat}
              />
              <mesh
                geometry={shared.unitSphereLow}
                position={[0, 0, -0.025]}
                scale={[0.028, 0.085, 0.025]}
                material={palette.reindeerCream}
              />
            </group>
          ))}

          {/* Proper branching curved antlers */}
          <mesh geometry={assets.antlerMainR} material={palette.antlerBrown} />
          <mesh geometry={assets.antlerMainL} material={palette.antlerBrown} />
          <mesh geometry={assets.antlerBrowR} material={palette.antlerBrown} />
          <mesh geometry={assets.antlerBrowL} material={palette.antlerBrown} />
          <mesh geometry={assets.antlerCrownR} material={palette.antlerBrown} />
          <mesh geometry={assets.antlerCrownL} material={palette.antlerBrown} />
        </group>

        {/* Fluffy upturned tail */}
        <group position={[0, 0.36, 0.58]} rotation={[0.55, 0, 0]}>
          <mesh
            geometry={shared.unitSphereLow}
            scale={[0.08, 0.12, 0.075]}
            material={coatMat}
          />
          <mesh
            geometry={shared.unitSphereLow}
            position={[0, -0.02, 0.035]}
            scale={[0.075, 0.105, 0.06]}
            material={palette.reindeerCream}
          />
        </group>

        {/* Articulated legs */}
        {renderLeg(flUpper, flLower, [-0.19, 0.12, -0.39], true)}
        {renderLeg(frUpper, frLower, [0.19, 0.12, -0.39], true)}
        {renderLeg(blUpper, blLower, [-0.19, 0.12, 0.39], false)}
        {renderLeg(brUpper, brLower, [0.19, 0.12, 0.39], false)}
      </group>
    </group>
  );
}

/**
 * Gently sagging curved golden-leather rein built with CatmullRomCurve3 + TubeGeometry.
 */
export function Rein({
  from,
  to,
  sag = 0.18,
}: {
  from: [number, number, number];
  to: [number, number, number];
  sag?: number;
}) {
  const palette = getSleighPalette();

  const geo = useMemo(() => {
    const start = new THREE.Vector3(...from);
    const end = new THREE.Vector3(...to);
    const mid = start.clone().add(end).multiplyScalar(0.5);
    mid.y -= sag;
    const curve = new THREE.CatmullRomCurve3([start, mid, end]);
    return new THREE.TubeGeometry(curve, 14, 0.022, 6, false);
  }, [from[0], from[1], from[2], to[0], to[1], to[2], sag]);

  useEffect(() => {
    return () => {
      geo.dispose();
    };
  }, [geo]);

  return <mesh geometry={geo} material={palette.reinGold} />;
}
