import { forwardRef, useRef } from 'react';
import * as THREE from 'three';
import {
  createTaperedCurveGeometry,
  getSharedGeometries,
  getSleighPalette,
} from './sleighMaterials';

export interface SantaExtraMaterials {
  stitchRed: THREE.MeshStandardMaterial;
  bootSole: THREE.MeshStandardMaterial;
  bootGloss: THREE.MeshStandardMaterial;
  eyelidSkin: THREE.MeshStandardMaterial;
  hairShadow: THREE.MeshStandardMaterial;
}

export interface SantaAssets {
  torsoGeo: THREE.LatheGeometry;
  mantleGeo: THREE.LatheGeometry;
  collarRingGeo: THREE.TorusGeometry;
  hatGeo: THREE.BufferGeometry;
  hatBandGeo: THREE.TorusGeometry;
  rightStacheGeo: THREE.BufferGeometry;
  leftStacheGeo: THREE.BufferGeometry;
  rightBrowGeo: THREE.BufferGeometry;
  leftBrowGeo: THREE.BufferGeometry;
  beardMainGeo: THREE.ExtrudeGeometry;
  beardInnerGeo: THREE.ExtrudeGeometry;
  armUpperGeo: THREE.CapsuleGeometry;
  armForeGeo: THREE.CapsuleGeometry;
  legThighGeo: THREE.CapsuleGeometry;
  legCalfGeo: THREE.CapsuleGeometry;
  beltTorusGeo: THREE.TorusGeometry;
  hemTorusGeo: THREE.TorusGeometry;
  cuffTorusGeo: THREE.TorusGeometry;
  bootUpperGeo: THREE.CapsuleGeometry;
  bootFootGeo: THREE.CapsuleGeometry;
  extraMats: SantaExtraMaterials;
}

let cachedSantaAssets: SantaAssets | null = null;

/**
 * Shared singleton procedural geometries & accent materials matching the
 * sleigh's finish and material quality. Reused across seated Santa (flight),
 * rooftop chimney sequence, and indoor room Santa.
 */
export function getSantaAssets(): SantaAssets {
  if (cachedSantaAssets) return cachedSantaAssets;

  // Smooth broad-shouldered, rounded velvet coat torso (Lathe profile)
  const torsoPts = [
    new THREE.Vector2(0.01, -0.45),
    new THREE.Vector2(0.41, -0.43),
    new THREE.Vector2(0.485, -0.26),
    new THREE.Vector2(0.48, -0.04),
    new THREE.Vector2(0.445, 0.16),
    new THREE.Vector2(0.47, 0.36),
    new THREE.Vector2(0.44, 0.45),
    new THREE.Vector2(0.31, 0.51),
    new THREE.Vector2(0.175, 0.53),
    new THREE.Vector2(0.01, 0.54),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoPts, 20);

  // Draped white fur shoulder mantle/collar
  const mantlePts = [
    new THREE.Vector2(0.17, 0.44),
    new THREE.Vector2(0.39, 0.46),
    new THREE.Vector2(0.515, 0.36),
    new THREE.Vector2(0.49, 0.285),
    new THREE.Vector2(0.35, 0.385),
    new THREE.Vector2(0.17, 0.405),
  ];
  const mantleGeo = new THREE.LatheGeometry(mantlePts, 20);
  const collarRingGeo = new THREE.TorusGeometry(0.195, 0.055, 10, 22);

  // Soft folded drooping velvet Santa hat
  const hatCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.39, 0.0),
    new THREE.Vector3(-0.015, 0.59, 0.05),
    new THREE.Vector3(-0.055, 0.77, 0.19),
    new THREE.Vector3(-0.105, 0.79, 0.35),
    new THREE.Vector3(-0.145, 0.69, 0.47),
    new THREE.Vector3(-0.165, 0.60, 0.52),
  ]);
  const hatGeo = createTaperedCurveGeometry(hatCurve, 0.305, 0.048, 22, 16);
  const hatBandGeo = new THREE.TorusGeometry(0.282, 0.072, 12, 26);

  // Curled sculpted moustache halves (facing -Z)
  const rightStacheCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.008, 0.122, -0.288),
    new THREE.Vector3(0.088, 0.118, -0.278),
    new THREE.Vector3(0.168, 0.098, -0.228),
    new THREE.Vector3(0.222, 0.132, -0.192),
    new THREE.Vector3(0.214, 0.168, -0.186),
  ]);
  const leftStacheCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.008, 0.122, -0.288),
    new THREE.Vector3(-0.088, 0.118, -0.278),
    new THREE.Vector3(-0.168, 0.098, -0.228),
    new THREE.Vector3(-0.222, 0.132, -0.192),
    new THREE.Vector3(-0.214, 0.168, -0.186),
  ]);
  const rightStacheGeo = createTaperedCurveGeometry(rightStacheCurve, 0.046, 0.013, 14, 10);
  const leftStacheGeo = createTaperedCurveGeometry(leftStacheCurve, 0.046, 0.013, 14, 10);

  // Expressive sculpted arched white eyebrows
  const rightBrowCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.042, 0.312, -0.268),
    new THREE.Vector3(0.105, 0.354, -0.258),
    new THREE.Vector3(0.168, 0.324, -0.228),
  ]);
  const leftBrowCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.042, 0.312, -0.268),
    new THREE.Vector3(-0.105, 0.354, -0.258),
    new THREE.Vector3(-0.168, 0.324, -0.228),
  ]);
  const rightBrowGeo = createTaperedCurveGeometry(rightBrowCurve, 0.024, 0.011, 10, 8);
  const leftBrowGeo = createTaperedCurveGeometry(leftBrowCurve, 0.024, 0.011, 10, 8);

  // Outer flowing layered white beard silhouette
  const beardMainShape = new THREE.Shape();
  beardMainShape.moveTo(-0.245, 0.16);
  beardMainShape.quadraticCurveTo(-0.275, -0.02, -0.19, -0.18);
  beardMainShape.quadraticCurveTo(-0.11, -0.29, 0.0, -0.325);
  beardMainShape.quadraticCurveTo(0.11, -0.29, 0.19, -0.18);
  beardMainShape.quadraticCurveTo(0.275, -0.02, 0.245, 0.16);
  beardMainShape.quadraticCurveTo(0.115, 0.085, 0.0, 0.095);
  beardMainShape.quadraticCurveTo(-0.115, 0.085, -0.245, 0.16);

  const beardMainGeo = new THREE.ExtrudeGeometry(beardMainShape, {
    depth: 0.145,
    bevelEnabled: true,
    bevelThickness: 0.072,
    bevelSize: 0.045,
    bevelSegments: 4,
    curveSegments: 14,
  });
  beardMainGeo.translate(0, 0, -0.072);
  beardMainGeo.computeVertexNormals();

  // Inner sculpted front beard wave for layered volume
  const beardInnerShape = new THREE.Shape();
  beardInnerShape.moveTo(-0.165, 0.08);
  beardInnerShape.quadraticCurveTo(-0.185, -0.08, -0.11, -0.2);
  beardInnerShape.quadraticCurveTo(-0.04, -0.27, 0.0, -0.285);
  beardInnerShape.quadraticCurveTo(0.04, -0.27, 0.11, -0.2);
  beardInnerShape.quadraticCurveTo(0.185, -0.08, 0.165, 0.08);
  beardInnerShape.quadraticCurveTo(0.0, 0.03, -0.165, 0.08);

  const beardInnerGeo = new THREE.ExtrudeGeometry(beardInnerShape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.048,
    bevelSize: 0.03,
    bevelSegments: 3,
    curveSegments: 12,
  });
  beardInnerGeo.translate(0, 0, -0.045);
  beardInnerGeo.computeVertexNormals();

  // Smooth capsule limbs for seamless rounded joints
  const armUpperGeo = new THREE.CapsuleGeometry(0.112, 0.22, 6, 12);
  const armForeGeo = new THREE.CapsuleGeometry(0.096, 0.24, 6, 12);
  const legThighGeo = new THREE.CapsuleGeometry(0.125, 0.26, 6, 12);
  const legCalfGeo = new THREE.CapsuleGeometry(0.11, 0.22, 6, 12);

  const beltTorusGeo = new THREE.TorusGeometry(0.452, 0.056, 10, 26);
  const hemTorusGeo = new THREE.TorusGeometry(0.425, 0.068, 10, 24);
  const cuffTorusGeo = new THREE.TorusGeometry(0.104, 0.036, 10, 16);

  // Polished rounded leather boots
  const bootUpperGeo = new THREE.CapsuleGeometry(0.105, 0.14, 6, 12);
  const bootFootGeo = new THREE.CapsuleGeometry(0.095, 0.18, 6, 12);

  cachedSantaAssets = {
    torsoGeo,
    mantleGeo,
    collarRingGeo,
    hatGeo,
    hatBandGeo,
    rightStacheGeo,
    leftStacheGeo,
    rightBrowGeo,
    leftBrowGeo,
    beardMainGeo,
    beardInnerGeo,
    armUpperGeo,
    armForeGeo,
    legThighGeo,
    legCalfGeo,
    beltTorusGeo,
    hemTorusGeo,
    cuffTorusGeo,
    bootUpperGeo,
    bootFootGeo,
    extraMats: {
      stitchRed: new THREE.MeshStandardMaterial({
        color: '#6b0a10',
        roughness: 0.85,
        metalness: 0.05,
      }),
      bootSole: new THREE.MeshStandardMaterial({
        color: '#111115',
        roughness: 0.72,
        metalness: 0.08,
      }),
      bootGloss: new THREE.MeshStandardMaterial({
        color: '#1b1b22',
        roughness: 0.22,
        metalness: 0.26,
      }),
      eyelidSkin: new THREE.MeshStandardMaterial({
        color: '#e5a47d',
        roughness: 0.68,
        metalness: 0.0,
      }),
      hairShadow: new THREE.MeshStandardMaterial({
        color: '#e7e4de',
        roughness: 0.96,
        metalness: 0.0,
      }),
    },
  };

  return cachedSantaAssets;
}

/**
 * Shared detailed cuffed leather glove with thumb and soft finger ridges.
 * Local palm faces forward (-Z), cuff connects toward +Z.
 */
export function SantaGlovedHand({
  side,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
}: {
  side: -1 | 1;
  position?: [number, number, number];
  rotation?: [number, number, number];
}) {
  const palette = getSleighPalette();
  const shared = getSharedGeometries();
  const assets = getSantaAssets();

  return (
    <group position={position} rotation={rotation}>
      {/* Plush fur cuff + tiny overlapping fluff puffs */}
      <mesh
        geometry={assets.cuffTorusGeo}
        position={[0, 0, 0.095]}
        material={palette.furWhite}
        castShadow
      />
      {[0, 1.25, 2.5, 3.75, 5.0].map((a) => (
        <mesh
          key={a}
          geometry={shared.unitSphereLow}
          position={[Math.cos(a) * 0.098, Math.sin(a) * 0.098, 0.095]}
          scale={[0.042, 0.042, 0.042]}
          material={palette.furWhite}
        />
      ))}

      {/* Sculpted palm */}
      <mesh
        geometry={shared.unitSphereLow}
        position={[0, 0, 0]}
        scale={[0.09, 0.072, 0.1]}
        material={palette.leatherBlack}
        castShadow
      />

      {/* Curled gloved finger cushion */}
      <mesh
        geometry={shared.unitSphereLow}
        position={[0, -0.015, -0.078]}
        scale={[0.082, 0.056, 0.052]}
        material={palette.leatherBlack}
      />

      {/* Subtle gold cuff stitching */}
      <mesh position={[0, 0, 0.048]} material={palette.goldTrim}>
        <torusGeometry args={[0.088, 0.008, 6, 14]} />
      </mesh>

      {/* Defined glove thumb curling inward toward rein */}
      <mesh
        geometry={shared.unitSphereLow}
        position={[-side * 0.075, 0.028, -0.01]}
        rotation={[0.25, side * 0.35, -side * 0.5]}
        scale={[0.036, 0.055, 0.042]}
        material={palette.leatherBlack}
      />
      <mesh
        geometry={shared.unitSphereLow}
        position={[-side * 0.084, 0.038, -0.042]}
        scale={[0.028, 0.03, 0.032]}
        material={palette.leatherBlack}
      />
    </group>
  );
}

/**
 * Shared polished black leather boot with fur top, sole, heel, and gold buckle.
 * Facing -Z.
 */
export function SantaBoot({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
}: {
  position?: [number, number, number];
  rotation?: [number, number, number];
}) {
  const palette = getSleighPalette();
  const shared = getSharedGeometries();
  const assets = getSantaAssets();

  return (
    <group position={position} rotation={rotation}>
      {/* Upper polished shaft */}
      <mesh
        geometry={assets.bootUpperGeo}
        position={[0, 0.08, 0]}
        material={assets.extraMats.bootGloss}
        castShadow
      />
      {/* Fluffy white fur boot cuff */}
      <mesh
        position={[0, 0.19, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        material={palette.furWhite}
      >
        <torusGeometry args={[0.105, 0.038, 8, 16]} />
      </mesh>
      {/* Rounded polished boot foot */}
      <mesh
        geometry={assets.bootFootGeo}
        position={[0, -0.03, -0.08]}
        rotation={[Math.PI * 0.5, 0, 0]}
        material={assets.extraMats.bootGloss}
        castShadow
      />
      {/* Thick sole & slight heel */}
      <mesh position={[0, -0.115, -0.075]} material={assets.extraMats.bootSole}>
        <boxGeometry args={[0.18, 0.038, 0.34]} />
      </mesh>
      <mesh position={[0, -0.125, 0.045]} material={assets.extraMats.bootSole}>
        <boxGeometry args={[0.18, 0.05, 0.11]} />
      </mesh>
      {/* Subtle gold side buckle strap */}
      <mesh
        geometry={shared.unitSphereLow}
        position={[0, 0.06, -0.098]}
        scale={[0.04, 0.025, 0.016]}
        material={palette.goldTrim}
      />
    </group>
  );
}

/**
 * Detailed Santa head with layered flowing beard, curled moustache, white hair
 * wrapping under the hat, expressive blinking eyes with double highlights,
 * shaped eyebrows, soft nose, rosy cheeks, warm smile, and swaying folded hat.
 * Canonical forward direction: -Z.
 */
export const SantaHead = forwardRef<
  THREE.Group,
  {
    position?: [number, number, number];
    leftEyelidRef?: React.RefObject<THREE.Mesh>;
    rightEyelidRef?: React.RefObject<THREE.Mesh>;
    beardRef?: React.RefObject<THREE.Group>;
    pomPomRef?: React.RefObject<THREE.Group>;
    hatRef?: React.RefObject<THREE.Group>;
  }
>(function SantaHead(
  { position = [0, 0.56, -0.02], leftEyelidRef, rightEyelidRef, beardRef, pomPomRef, hatRef },
  ref
) {
  const palette = getSleighPalette();
  const shared = getSharedGeometries();
  const assets = getSantaAssets();
  const fallbackPom = useRef<THREE.Group>(null);
  const actualPomRef = pomPomRef ?? fallbackPom;

  return (
    <group ref={ref} position={position} name="santa-head">
      {/* Smooth warm neck */}
      <mesh position={[0, 0.02, 0]} material={palette.santaSkin}>
        <cylinderGeometry args={[0.135, 0.16, 0.16, 14]} />
      </mesh>

      {/* Warm stylised oval head */}
      <mesh
        geometry={shared.unitSphereLow}
        position={[0, 0.245, -0.01]}
        scale={[0.285, 0.308, 0.278]}
        material={palette.santaSkin}
        castShadow
      />

      {/* Rounded ears */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.276, 0.22, -0.01]}>
          <mesh
            geometry={shared.unitSphereLow}
            scale={[0.056, 0.08, 0.062]}
            material={palette.santaSkin}
          />
          <mesh
            geometry={shared.unitSphereLow}
            position={[side * 0.015, 0, -0.012]}
            scale={[0.032, 0.048, 0.036]}
            material={palette.cheekRose}
          />
        </group>
      ))}

      {/* Flowing white hair & sideburns tucked under the hat (looks great from back & sides!) */}
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh
            geometry={shared.unitSphereLow}
            position={[side * 0.245, 0.22, -0.095]}
            scale={[0.072, 0.125, 0.095]}
            material={palette.beardWhite}
          />
          <mesh
            geometry={shared.unitSphereLow}
            position={[side * 0.22, 0.275, 0.1]}
            scale={[0.095, 0.115, 0.12]}
            material={palette.beardWhite}
          />
        </group>
      ))}
      <mesh
        geometry={shared.unitSphereLow}
        position={[0, 0.25, 0.195]}
        scale={[0.265, 0.185, 0.15]}
        material={palette.beardWhite}
      />
      <mesh
        geometry={shared.unitSphereLow}
        position={[0, 0.16, 0.185]}
        scale={[0.22, 0.115, 0.12]}
        material={assets.extraMats.hairShadow}
      />

      {/* Expressive eyes with whites, deep iris, double catchlights, and blink eyelids */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.104, 0.258, -0.254]}>
          <mesh
            geometry={shared.unitSphereLow}
            scale={[0.048, 0.045, 0.03]}
            material={palette.eyeWhite}
          />
          <mesh
            geometry={shared.eyeSphere}
            position={[0, -0.002, -0.015]}
            scale={[0.82, 0.9, 0.7]}
            material={palette.eyeDark}
          />
          {/* Primary & secondary eye highlights */}
          <mesh
            geometry={shared.catchLight}
            position={[0.012, 0.014, -0.04]}
            material={palette.eyeWhite}
          />
          <mesh
            geometry={shared.catchLight}
            position={[-0.012, -0.01, -0.039]}
            scale={[0.55, 0.55, 0.55]}
            material={palette.eyeWhite}
          />
          {/* Animated upper eyelid for gentle blinks */}
          <mesh
            ref={side === -1 ? leftEyelidRef : rightEyelidRef}
            geometry={shared.unitSphereLow}
            position={[0, 0.032, -0.012]}
            scale={[0.052, 0.008, 0.038]}
            material={assets.extraMats.eyelidSkin}
          />
        </group>
      ))}

      {/* Expressive shaped white eyebrows */}
      <mesh geometry={assets.leftBrowGeo} material={palette.beardWhite} />
      <mesh geometry={assets.rightBrowGeo} material={palette.beardWhite} />

      {/* Soft warm rounded nose */}
      <mesh
        geometry={shared.unitSphereLow}
        position={[0, 0.19, -0.296]}
        scale={[0.058, 0.048, 0.056]}
        material={palette.noseRose}
      />

      {/* Rosy cheeks */}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          geometry={shared.unitSphereLow}
          position={[side * 0.168, 0.165, -0.23]}
          scale={[0.068, 0.044, 0.034]}
          material={palette.cheekRose}
        />
      ))}

      {/* Friendly warm smile */}
      <mesh
        position={[0, 0.092, -0.258]}
        rotation={[0.25, 0, Math.PI]}
        material={palette.smileWarm}
      >
        <torusGeometry args={[0.068, 0.016, 8, 16, Math.PI]} />
      </mesh>

      {/* Layered flowing white beard with subtle motion sway */}
      <group ref={beardRef} position={[0, 0.01, -0.17]}>
        <mesh
          geometry={assets.beardMainGeo}
          rotation={[0.13, 0, 0]}
          material={palette.beardWhite}
          castShadow
        />
        <mesh
          geometry={assets.beardInnerGeo}
          position={[0, -0.035, -0.058]}
          rotation={[0.16, 0, 0]}
          material={palette.beardWhite}
        />
        {/* Soft side beard waves framing jaw */}
        {[-1, 1].map((side) => (
          <mesh
            key={side}
            geometry={shared.unitSphereLow}
            position={[side * 0.165, -0.01, -0.02]}
            scale={[0.095, 0.13, 0.088]}
            material={assets.extraMats.hairShadow}
          />
        ))}
        {/* Soft chin tip volume */}
        <mesh
          geometry={shared.unitSphereLow}
          position={[0, -0.22, -0.055]}
          scale={[0.105, 0.125, 0.095]}
          material={palette.beardWhite}
        />
      </group>

      {/* Curled sculpted moustache */}
      <mesh geometry={assets.leftStacheGeo} material={palette.beardWhite} />
      <mesh geometry={assets.rightStacheGeo} material={palette.beardWhite} />

      {/* === SOFT FOLDED RED VELVET SANTA HAT === */}
      <group ref={hatRef} name="santa-hat">
        {/* Fluffy white fur band with sculpted overlapping puffs */}
        <mesh
          geometry={assets.hatBandGeo}
          position={[0, 0.405, 0.0]}
          rotation={[Math.PI * 0.46, 0, 0]}
          material={palette.furWhite}
          castShadow
        />
        {[0, 0.78, 1.57, 2.35, 3.14, 3.92, 4.71, 5.49].map((a) => (
          <mesh
            key={a}
            geometry={shared.unitSphereLow}
            position={[Math.sin(a) * 0.285, 0.405, Math.cos(a) * 0.278]}
            scale={[0.072, 0.068, 0.068]}
            material={palette.furWhite}
          />
        ))}

        {/* Curved folded velvet hat cone */}
        <mesh geometry={assets.hatGeo} material={palette.velvetRed} castShadow />

        {/* Subtle stitched fold ring along hat curve */}
        <mesh
          position={[-0.04, 0.69, 0.11]}
          rotation={[0.72, 0.12, 0]}
          material={assets.extraMats.stitchRed}
        >
          <torusGeometry args={[0.185, 0.012, 6, 18]} />
        </mesh>

        {/* Swaying plush pom-pom */}
        <group ref={actualPomRef} position={[-0.165, 0.6, 0.52]}>
          <mesh
            geometry={shared.unitSphereLow}
            scale={[0.11, 0.11, 0.11]}
            material={palette.furWhite}
            castShadow
          />
        </group>
      </group>
    </group>
  );
});

/**
 * Shared deep red velvet Santa coat torso with stitched seams, fluffy fur trim,
 * shiny gold coat buttons, and black leather belt with detailed hollow gold buckle.
 * Canonical forward direction: -Z.
 */
export function SantaCoatTorso({ bellyRef }: { bellyRef?: React.RefObject<THREE.Mesh> }) {
  const palette = getSleighPalette();
  const shared = getSharedGeometries();
  const assets = getSantaAssets();

  return (
    <group name="santa-coat-torso">
      {/* Main smooth lathe coat body */}
      <mesh geometry={assets.torsoGeo} material={palette.velvetRed} castShadow />

      {/* Neat round jolly belly (bounces softly on honk laugh!) */}
      <mesh
        ref={bellyRef}
        geometry={shared.unitSphereLow}
        position={[0, -0.08, -0.145]}
        scale={[0.415, 0.365, 0.355]}
        material={palette.velvetRed}
        castShadow
      />

      {/* Subtle stitched coat seams (back center & shoulder yoke lines) */}
      <mesh position={[0, 0.02, 0.448]} material={assets.extraMats.stitchRed}>
        <boxGeometry args={[0.022, 0.78, 0.02]} />
      </mesh>
      <mesh position={[0, 0.33, 0.38]} material={assets.extraMats.stitchRed}>
        <boxGeometry args={[0.68, 0.022, 0.02]} />
      </mesh>

      {/* Fluffy lower coat white fur hem */}
      <mesh
        geometry={assets.hemTorusGeo}
        position={[0, -0.42, -0.02]}
        rotation={[Math.PI / 2, 0, 0]}
        material={palette.furWhite}
      />

      {/* Vertical center-front white fur coat placket */}
      <mesh position={[0, 0.02, -0.455]} rotation={[0.08, 0, 0]} material={palette.furWhite}>
        <boxGeometry args={[0.145, 0.84, 0.085]} />
      </mesh>
      {/* Placket stitching edges */}
      {[-0.08, 0.08].map((sx) => (
        <mesh
          key={sx}
          position={[sx, 0.02, -0.455]}
          rotation={[0.08, 0, 0]}
          material={assets.extraMats.stitchRed}
        >
          <boxGeometry args={[0.015, 0.82, 0.068]} />
        </mesh>
      ))}

      {/* Shiny gold coat buttons along the front placket */}
      {[0.28, 0.08, -0.29].map((by) => (
        <mesh
          key={by}
          geometry={shared.studSphere}
          position={[0, by, -0.505]}
          scale={[1.15, 1.15, 0.65]}
          material={palette.goldTrim}
        />
      ))}

      {/* White fur shoulder mantle & plush collar ring */}
      <mesh geometry={assets.mantleGeo} material={palette.furWhite} castShadow />
      <mesh
        geometry={assets.collarRingGeo}
        position={[0, 0.48, -0.01]}
        rotation={[Math.PI / 2, 0, 0]}
        material={palette.furWhite}
      />

      {/* Black leather belt wrapping around waist */}
      <mesh
        geometry={assets.beltTorusGeo}
        position={[0, -0.13, -0.05]}
        rotation={[Math.PI / 2, 0, 0]}
        material={palette.leatherBlack}
      />
      {/* Leather keeper loop */}
      <mesh position={[-0.17, -0.13, -0.49]} material={palette.leatherBlack}>
        <boxGeometry args={[0.045, 0.13, 0.05]} />
      </mesh>
      {/* Detailed hollow gold belt buckle with inner prong & bevel accents */}
      <group position={[0, -0.13, -0.515]}>
        <mesh position={[0, 0.072, 0]} material={palette.goldTrim}>
          <boxGeometry args={[0.23, 0.034, 0.042]} />
        </mesh>
        <mesh position={[0, -0.072, 0]} material={palette.goldTrim}>
          <boxGeometry args={[0.23, 0.034, 0.042]} />
        </mesh>
        <mesh position={[-0.098, 0, 0]} material={palette.goldTrim}>
          <boxGeometry args={[0.034, 0.175, 0.042]} />
        </mesh>
        <mesh position={[0.098, 0, 0]} material={palette.goldTrim}>
          <boxGeometry args={[0.034, 0.175, 0.042]} />
        </mesh>
        {/* Inner prong bar */}
        <mesh position={[-0.015, 0, 0.018]} material={palette.goldTrim}>
          <boxGeometry args={[0.095, 0.024, 0.026]} />
        </mesh>
        {/* Center eyelet pin */}
        <mesh
          geometry={shared.studSphere}
          position={[0.025, 0, 0.024]}
          scale={[0.55, 0.55, 0.55]}
          material={palette.antiqueBrass}
        />
      </group>
    </group>
  );
}
