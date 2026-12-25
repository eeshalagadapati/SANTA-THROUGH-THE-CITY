import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { HAZARDS_CONFIG } from '../config/hazardsConfig';
import { getLevelConfig, type EnvironmentTheme, type LevelConfig } from '../config/levelConfig';
import { createSeededRandom } from '../config/roomGenerator';
import { flightRef } from '../state/flightRef';
import { isCoarsePointerDevice } from '../state/inputState';
import { useGameStore } from '../store/gameStore';

const STRIPE_COUNT = 8;
const PILLAR_X = 16.2;
const PILLAR_HEIGHT = 21.0;

const SKY_RADIUS = 920;
const STAR_COUNT = 420;

// Cool flat winter-night palette inspired by low-poly storybook mountains
const SKY_TOP_INDIGO = '#2b294d';
const SKY_MID_VIOLET = '#4b446c';
const SKY_HORIZON_MAUVE = '#7a6582';
const MOON_CREAM = '#fcf3cd';
const CLOUD_MAUVE = '#5d4e70';
const SNOWFIELD_PALE_BLUE = '#b5c8e8';

interface StarSpec {
  x: number;
  y: number;
  z: number;
  size: number;
}

interface CloudSpec {
  baseX: number;
  y: number;
  relZ: number;
  scale: number;
  speed: number;
}

interface MountainSpec {
  x: number;
  z: number;
  radius: number;
  height: number;
  layer: 0 | 1 | 2;
  rotY: number;
}

interface HillSpec {
  x: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
}

interface TreeSpec {
  x: number;
  z: number;
  scale: number;
}

interface FarHouseSpec {
  x: number;
  z: number;
  w: number;
  h: number;
  d: number;
  rotY: number;
  wallColor: string;
  roofColor: string;
}

const FAR_WALL_PALETTE = ['#6e4b45', '#525f70', '#735f52', '#4a5c53', '#664a5b', '#87725d'];
const FAR_ROOF_PALETTE = ['#2b3947', '#33423d', '#3b3340', '#423332'];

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
    mesh.computeBoundingSphere();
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
        frustumCulled={false}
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

/**
 * Flat-bottomed muted-purple low-poly cloud shape matching a cool storybook night sky.
 */
function createFlatCloudGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-2.4, 0);
  shape.lineTo(2.4, 0);
  shape.quadraticCurveTo(2.55, 0.42, 2.0, 0.55);
  shape.quadraticCurveTo(1.72, 0.95, 1.15, 0.85);
  shape.quadraticCurveTo(0.8, 1.48, 0.05, 1.38);
  shape.quadraticCurveTo(-0.55, 1.48, -0.92, 0.95);
  shape.quadraticCurveTo(-1.45, 1.05, -1.78, 0.6);
  shape.quadraticCurveTo(-2.48, 0.5, -2.4, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.4,
    bevelEnabled: false,
    curveSegments: 8,
  });
  geo.translate(0, 0, -0.2);
  return geo;
}

/**
 * Flat low-poly sky gradient (deep indigo -> muted violet -> dusty mauve),
 * small scattered stars, soft cream full moon (no glow), and flat muted-purple clouds.
 */
function SkyDome({ theme, levelId }: { theme: EnvironmentTheme; levelId: number }) {
  const skyGroupRef = useRef<THREE.Group>(null);
  const starsRef = useRef<THREE.InstancedMesh>(null);
  const cloudsRef = useRef<THREE.InstancedMesh>(null);
  const dummyRef = useRef(new THREE.Object3D());

  const skyMaterial = useMemo(() => {
    void theme;
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uTop: { value: new THREE.Color(SKY_TOP_INDIGO) },
        uMid: { value: new THREE.Color(SKY_MID_VIOLET) },
        uHorizon: { value: new THREE.Color(SKY_HORIZON_MAUVE) },
      },
      vertexShader: `
        varying vec3 vLocalPos;
        void main() {
          vLocalPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uMid;
        uniform vec3 uHorizon;
        varying vec3 vLocalPos;
        void main() {
          float h = clamp(normalize(vLocalPos).y, 0.0, 1.0);
          vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.28, h));
          col = mix(col, uTop, smoothstep(0.24, 0.85, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }, [theme]);

  const cloudGeo = useMemo(() => createFlatCloudGeometry(), []);
  const cloudMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: CLOUD_MAUVE,
        fog: false,
      }),
    []
  );
  const starMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#f5f2ff',
        fog: false,
      }),
    []
  );

  useEffect(() => {
    return () => {
      skyMaterial.dispose();
      cloudGeo.dispose();
      cloudMat.dispose();
      starMat.dispose();
    };
  }, [cloudGeo, cloudMat, skyMaterial, starMat]);

  const { stars, clouds } = useMemo(() => {
    const rng = createSeededRandom(4401 + levelId * 173);
    const st: StarSpec[] = [];
    for (let i = 0; i < STAR_COUNT; i++) {
      const theta = rng() * Math.PI * 2;
      const elev = 0.1 + Math.pow(rng(), 0.72) * 1.3;
      const r = 700 + rng() * 140;
      st.push({
        x: Math.cos(theta) * Math.cos(elev) * r,
        y: Math.sin(elev) * r,
        z: Math.sin(theta) * Math.cos(elev) * r,
        size: 0.75 + rng() * 1.15,
      });
    }

    const cl: CloudSpec[] = [
      { baseX: -195, y: 152, relZ: -440, scale: 18, speed: 0.8 },
      { baseX: -40, y: 178, relZ: -460, scale: 20, speed: 0.65 },
      { baseX: 168, y: 122, relZ: -425, scale: 15, speed: 0.4 }, // Tuck near lower moon edge
      { baseX: -125, y: 108, relZ: -415, scale: 14, speed: 0.75 },
      { baseX: 90, y: 188, relZ: -470, scale: 17, speed: 0.7 },
      { baseX: -240, y: 132, relZ: -120, scale: 19, speed: 0.6 },
      { baseX: 250, y: 140, relZ: -60, scale: 18, speed: 0.7 },
      { baseX: -140, y: 148, relZ: 360, scale: 19, speed: 0.55 },
      { baseX: 130, y: 130, relZ: 390, scale: 17, speed: 0.65 },
    ];

    return { stars: st, clouds: cl };
  }, [levelId]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    if (starsRef.current) {
      stars.forEach((s, i) => {
        dummy.position.set(s.x, s.y, s.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(s.size);
        dummy.updateMatrix();
        starsRef.current!.setMatrixAt(i, dummy.matrix);
      });
      starsRef.current.instanceMatrix.needsUpdate = true;
      starsRef.current.computeBoundingSphere();
    }
  }, [stars]);

  useFrame(({ clock }) => {
    const group = skyGroupRef.current;
    if (group) {
      group.position.set(flightRef.position.x * 0.35, 0, flightRef.position.z);
    }

    if (useGameStore.getState().isPaused) return;
    const t = clock.getElapsedTime();
    const cloudMesh = cloudsRef.current;
    if (cloudMesh) {
      const dummy = dummyRef.current;
      for (let i = 0; i < clouds.length; i++) {
        const c = clouds[i];
        const drift = Math.sin(t * 0.06 + i * 1.3) * 14 * c.speed;
        dummy.position.set(c.baseX + drift, c.y, c.relZ);
        dummy.rotation.set(0, c.relZ > 0 ? Math.PI : 0, 0);
        dummy.scale.setScalar(c.scale);
        dummy.updateMatrix();
        cloudMesh.setMatrixAt(i, dummy.matrix);
      }
      cloudMesh.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group ref={skyGroupRef} name="sky-dome">
      {/* Indigo -> dusty mauve gradient sky sphere */}
      <mesh material={skyMaterial} frustumCulled={false}>
        <sphereGeometry args={[SKY_RADIUS, 32, 20]} />
      </mesh>

      {/* Soft cream full moon (clean flat disc, zero glow/halo) */}
      <mesh position={[155, 134, -445]}>
        <sphereGeometry args={[23, 24, 24]} />
        <meshBasicMaterial color={MOON_CREAM} fog={false} />
      </mesh>

      {/* Small scattered stars */}
      <instancedMesh
        ref={starsRef}
        args={[undefined, undefined, stars.length]}
        material={starMat}
        frustumCulled={false}
      >
        <octahedronGeometry args={[1, 0]} />
      </instancedMesh>

      {/* Flat muted-purple clouds */}
      <instancedMesh
        ref={cloudsRef}
        args={[cloudGeo, cloudMat, clouds.length]}
        frustumCulled={false}
      />
    </group>
  );
}

/**
 * 3 layers of low-poly snowy mountains wrapping around the entire route,
 * plus seamless transition hills, pine clusters, and sparse tiny far-off houses
 * so there is never an empty gap or visible ground edge from any angle.
 */
function HorizonScenery({ level }: { level: LevelConfig }) {
  const { mountains, hills, pines, farHouses } = useMemo(() => {
    const rng = createSeededRandom(31337 + level.id * 2029);
    const mtns: MountainSpec[] = [];
    const hs: HillSpec[] = [];
    const ps: TreeSpec[] = [];
    const fhs: FarHouseSpec[] = [];

    const startZ = level.startPosition.z;
    const endZ = level.finishZ;
    const range = (min: number, max: number) => min + rng() * (max - min);
    const pick = <T,>(arr: T[]): T => arr[Math.floor(rng() * arr.length)];

    // Helper: add a ring of low-poly snowy mountains wrapping all 4 sides around the route
    const buildMountainRing = (
      layer: 0 | 1 | 2,
      minX: number,
      maxX: number,
      endPadMin: number,
      endPadMax: number,
      step: number,
      rMin: number,
      rMax: number,
      hMin: number,
      hMax: number
    ) => {
      // Left & right walls along the full route
      for (const side of [-1, 1] as const) {
        for (let z = startZ + endPadMax; z >= endZ - endPadMax; z -= step * range(0.82, 1.15)) {
          mtns.push({
            x: side * range(minX, maxX),
            z: z + range(-14, 14),
            radius: range(rMin, rMax),
            height: range(hMin, hMax),
            layer,
            rotY: rng() * Math.PI * 2,
          });
        }
      }
      // Ahead (past finish) & behind (behind start)
      for (const endSide of ['front', 'back'] as const) {
        const zBase =
          endSide === 'front'
            ? endZ - range(endPadMin, endPadMax)
            : startZ + range(endPadMin, endPadMax);
        for (let x = -maxX; x <= maxX; x += step * range(0.82, 1.15)) {
          mtns.push({
            x: x + range(-14, 14),
            z: zBase + range(-22, 22),
            radius: range(rMin, rMax),
            height: range(hMin, hMax),
            layer,
            rotY: rng() * Math.PI * 2,
          });
        }
      }
    };

    const isMobile = isCoarsePointerDevice();
    buildMountainRing(0, 148, 188, 148, 192, isMobile ? 74 : 54, 42, 62, 34, 62);
    buildMountainRing(1, 198, 255, 200, 260, isMobile ? 96 : 68, 56, 84, 58, 102);
    if (!isMobile) {
      buildMountainRing(2, 265, 345, 270, 350, 86, 76, 118, 88, 152);
    }

    // Rolling snowy hills filling the entire gap between neighbourhood (±78) and mountains (±155)
    for (const side of [-1, 1] as const) {
      for (let z = startZ + 145; z >= endZ - 165; z -= range(isMobile ? 42 : 26, isMobile ? 56 : 38)) {
        const hillCount = isMobile ? 1 : 2;
        for (let k = 0; k < hillCount; k++) {
          hs.push({
            x: side * range(88, 156),
            z: z + range(-16, 16),
            rx: range(20, 34),
            ry: range(4.5, 11.5),
            rz: range(22, 38),
          });
        }
      }
    }
    // Hills behind start & ahead past finish so ends look full and natural
    for (const zRange of [
      [startZ + 32, startZ + 148],
      [endZ - 155, endZ - 64],
    ] as const) {
      for (let z = zRange[0]; z <= zRange[1]; z += range(28, 40)) {
        for (let x = -145; x <= 145; x += range(34, 48)) {
          hs.push({
            x: x + range(-12, 12),
            z: z + range(-10, 10),
            rx: range(22, 36),
            ry: range(4.0, 9.5),
            rz: range(20, 34),
          });
        }
      }
    }

    // Pine clusters & sparse far-off tiny houses bridging ±82 to ±150 (denser near village, sparser further out)
    for (const side of [-1, 1] as const) {
      for (let z = startZ + 125; z >= endZ - 145; z -= range(15, 23)) {
        const distT = rng();
        const x = side * THREE.MathUtils.lerp(82, 148, distT);
        const clusterSize = distT < 0.55 ? 4 : 2;
        for (let c = 0; c < clusterSize; c++) {
          ps.push({
            x: x + range(-9, 9),
            z: z + range(-9, 9),
            scale: range(1.15, 2.3),
          });
        }
        if (rng() < (distT < 0.5 ? 0.62 : 0.25)) {
          fhs.push({
            x: side * THREE.MathUtils.lerp(84, 134, distT) + range(-6, 6),
            z: z + range(-7, 7),
            w: range(3.8, 5.8),
            h: range(2.8, 5.2),
            d: range(3.8, 5.4),
            rotY: (side === -1 ? Math.PI * 0.5 : -Math.PI * 0.5) + range(-0.4, 0.4),
            wallColor: pick(FAR_WALL_PALETTE),
            roofColor: pick(FAR_ROOF_PALETTE),
          });
        }
      }
    }

    // Pines & sparse houses ahead past finish & behind start
    for (const endZRange of [
      [startZ + 28, startZ + 130],
      [endZ - 135, endZ - 66],
    ] as const) {
      for (let z = endZRange[0]; z <= endZRange[1]; z += range(20, 28)) {
        for (let x = -125; x <= 125; x += range(22, 34)) {
          if (Math.abs(x) < 28 && z > endZ - 85 && z < startZ + 48) continue;
          const cluster = 2 + Math.floor(rng() * 2);
          for (let c = 0; c < cluster; c++) {
            ps.push({
              x: x + range(-8, 8),
              z: z + range(-8, 8),
              scale: range(1.1, 2.2),
            });
          }
          if (rng() < 0.35 && Math.abs(x) > 36) {
            fhs.push({
              x: x + range(-5, 5),
              z: z + range(-5, 5),
              w: range(4.0, 5.6),
              h: range(3.0, 4.8),
              d: range(4.0, 5.2),
              rotY: rng() * Math.PI * 2,
              wallColor: pick(FAR_WALL_PALETTE),
              roofColor: pick(FAR_ROOF_PALETTE),
            });
          }
        }
      }
    }

    return { mountains: mtns, hills: hs, pines: ps, farHouses: fhs };
  }, [level.finishZ, level.id, level.startPosition.z]);

  const mtnBaseRef = useRef<THREE.InstancedMesh>(null);
  const mtnSnowRef = useRef<THREE.InstancedMesh>(null);
  const hillsRef = useRef<THREE.InstancedMesh>(null);
  const pinesRef = useRef<THREE.InstancedMesh>(null);
  const fhWallRef = useRef<THREE.InstancedMesh>(null);
  const fhRoofRef = useRef<THREE.InstancedMesh>(null);
  const fhWinRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const tmpColor = new THREE.Color();
    const layerColors = [
      new THREE.Color('#2c3c5c'),
      new THREE.Color('#243452'),
      new THREE.Color('#1d2b47'),
    ];
    const snowCapColors = [
      new THREE.Color('#dce8fa'),
      new THREE.Color('#b9cde8'),
      new THREE.Color('#8ea9cc'),
    ];

    mountains.forEach((m, i) => {
      dummy.position.set(m.x, m.height * 0.48 - 1.5, m.z);
      dummy.rotation.set(0, m.rotY, 0);
      dummy.scale.set(m.radius, m.height, m.radius);
      dummy.updateMatrix();
      mtnBaseRef.current?.setMatrixAt(i, dummy.matrix);
      mtnBaseRef.current?.setColorAt(i, layerColors[m.layer]);

      const capH = m.height * 0.42;
      const capR = m.radius * 0.44;
      dummy.position.set(m.x, m.height - capH * 0.52 - 1.4, m.z);
      dummy.scale.set(capR, capH, capR);
      dummy.updateMatrix();
      mtnSnowRef.current?.setMatrixAt(i, dummy.matrix);
      mtnSnowRef.current?.setColorAt(i, snowCapColors[m.layer]);
    });
    [mtnBaseRef, mtnSnowRef].forEach((ref) => {
      if (ref.current) {
        ref.current.instanceMatrix.needsUpdate = true;
        if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
        ref.current.computeBoundingSphere();
      }
    });

    hills.forEach((h, i) => {
      dummy.position.set(h.x, -h.ry * 0.25, h.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(h.rx, h.ry, h.rz);
      dummy.updateMatrix();
      hillsRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (hillsRef.current) {
      hillsRef.current.instanceMatrix.needsUpdate = true;
      hillsRef.current.computeBoundingSphere();
    }

    pines.forEach((p, i) => {
      dummy.position.set(p.x, 2.7 * p.scale, p.z);
      dummy.rotation.set(0, i * 0.7, 0);
      dummy.scale.set(1.85 * p.scale, 5.4 * p.scale, 1.85 * p.scale);
      dummy.updateMatrix();
      pinesRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (pinesRef.current) {
      pinesRef.current.instanceMatrix.needsUpdate = true;
      pinesRef.current.computeBoundingSphere();
    }

    farHouses.forEach((fh, i) => {
      dummy.position.set(fh.x, fh.h * 0.5, fh.z);
      dummy.rotation.set(0, fh.rotY, 0);
      dummy.scale.set(fh.w, fh.h, fh.d);
      dummy.updateMatrix();
      fhWallRef.current?.setMatrixAt(i, dummy.matrix);
      tmpColor.set(fh.wallColor);
      fhWallRef.current?.setColorAt(i, tmpColor);

      dummy.position.set(fh.x, fh.h + fh.h * 0.28, fh.z);
      dummy.rotation.set(0, fh.rotY + Math.PI * 0.25, 0);
      dummy.scale.set(fh.w * 0.85, fh.h * 0.65, fh.d * 0.85);
      dummy.updateMatrix();
      fhRoofRef.current?.setMatrixAt(i, dummy.matrix);
      tmpColor.set(fh.roofColor);
      fhRoofRef.current?.setColorAt(i, tmpColor);

      const sinR = Math.sin(fh.rotY);
      const cosR = Math.cos(fh.rotY);
      dummy.position.set(
        fh.x + (fh.d * 0.5 + 0.08) * sinR,
        fh.h * 0.55,
        fh.z + (fh.d * 0.5 + 0.08) * cosR
      );
      dummy.rotation.set(0, fh.rotY, 0);
      dummy.scale.set(fh.w * 0.42, 0.72, 0.08);
      dummy.updateMatrix();
      fhWinRef.current?.setMatrixAt(i, dummy.matrix);
    });
    [fhWallRef, fhRoofRef, fhWinRef].forEach((ref) => {
      if (ref.current) {
        ref.current.instanceMatrix.needsUpdate = true;
        if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
        ref.current.computeBoundingSphere();
      }
    });
  }, [farHouses, hills, mountains, pines]);

  return (
    <group name="horizon-scenery">
      {/* 3 layers of low-poly snowy mountains */}
      <instancedMesh
        ref={mtnBaseRef}
        args={[undefined, undefined, mountains.length]}
        frustumCulled={false}
      >
        <coneGeometry args={[1, 1, 6]} />
        <meshStandardMaterial color="#ffffff" roughness={0.96} flatShading />
      </instancedMesh>
      <instancedMesh
        ref={mtnSnowRef}
        args={[undefined, undefined, mountains.length]}
        frustumCulled={false}
      >
        <coneGeometry args={[1, 1, 6]} />
        <meshStandardMaterial color="#ffffff" roughness={0.92} flatShading />
      </instancedMesh>

      {/* Rolling snowy hills bridging neighbourhood to mountains */}
      <instancedMesh
        ref={hillsRef}
        args={[undefined, undefined, hills.length]}
        frustumCulled={false}
      >
        <sphereGeometry args={[1, 10, 6]} />
        <meshStandardMaterial color={level.theme.snowGroundColor} roughness={0.95} flatShading />
      </instancedMesh>

      {/* Pine clusters across the transition foothills */}
      <instancedMesh
        ref={pinesRef}
        args={[undefined, undefined, pines.length]}
        frustumCulled={false}
      >
        <coneGeometry args={[1, 1, 6]} />
        <meshStandardMaterial color="#1f493b" roughness={0.9} />
      </instancedMesh>

      {/* Small far-off houses with tiny warm lit windows */}
      {farHouses.length > 0 && (
        <>
          <instancedMesh
            ref={fhWallRef}
            args={[undefined, undefined, farHouses.length]}
            frustumCulled={false}
          >
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color="#ffffff" roughness={0.9} />
          </instancedMesh>
          <instancedMesh
            ref={fhRoofRef}
            args={[undefined, undefined, farHouses.length]}
            frustumCulled={false}
          >
            <coneGeometry args={[1, 1, 4]} />
            <meshStandardMaterial color="#ffffff" roughness={0.88} />
          </instancedMesh>
          <instancedMesh
            ref={fhWinRef}
            args={[undefined, undefined, farHouses.length]}
            frustumCulled={false}
          >
            <boxGeometry args={[1, 1, 1]} />
            <meshBasicMaterial color="#ffd98a" />
          </instancedMesh>
        </>
      )}
    </group>
  );
}

export function Environment() {
  const currentLevelId = useGameStore((s) => s.currentLevelId);
  const level = getLevelConfig(currentLevelId);
  const { theme, finishZ } = level;

  // Vast snowfield plane extends well beyond the outer mountain ring with zero visible edges
  const groundWidth = 1200;
  const groundLength = Math.abs(finishZ) + 1120;
  const groundCenterZ = finishZ * 0.5;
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

      const targetNear = THREE.MathUtils.lerp(135, stormNear, intensity);
      const targetFar = THREE.MathUtils.lerp(460, stormFar, intensity);
      const blend = 1 - Math.exp(-3.5 * delta);
      fog.near += (targetNear - fog.near) * blend;
      fog.far += (targetFar - fog.far) * blend;
    }
  });

  return (
    <group name="environment">
      <color attach="background" args={[SKY_HORIZON_MAUVE]} />
      <fog ref={fogRef} attach="fog" args={[SKY_HORIZON_MAUVE, 135, 460]} />

      <SkyDome theme={theme} levelId={level.id} />
      <HorizonScenery level={level} />

      <ambientLight intensity={theme.ambientIntensity} color={theme.ambientColor} />
      <hemisphereLight args={[theme.hemiSky, theme.hemiGround, theme.hemiIntensity]} />
      <directionalLight
        ref={moonLightRef}
        position={[48, 72, -18]}
        intensity={theme.dirLightIntensity}
        color={theme.dirLightColor}
        castShadow
        shadow-mapSize-width={isCoarsePointerDevice() ? 1024 : 2048}
        shadow-mapSize-height={isCoarsePointerDevice() ? 1024 : 2048}
        shadow-camera-near={10}
        shadow-camera-far={240}
        shadow-camera-left={-70}
        shadow-camera-right={70}
        shadow-camera-top={85}
        shadow-camera-bottom={-85}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[-25, 22, 40]} intensity={0.45} color={theme.rimLightColor} />

      {/* Vast smooth pale-blue snowfield horizon base */}
      <mesh
        position={[0, 0, groundCenterZ]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[groundWidth, groundLength]} />
        <meshStandardMaterial color={SNOWFIELD_PALE_BLUE} roughness={0.95} metalness={0.0} />
      </mesh>

      <mesh
        position={[0, 0.03, groundCenterZ]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[28, groundLength]} />
        <meshStandardMaterial color={theme.laneColor} roughness={0.96} />
      </mesh>

      {/* Low snow curbs framing the flight lane without clipping the surrounding village */}
      {[-18.2, 18.2].map((bx) => (
        <mesh key={bx} position={[bx, 0.13, groundCenterZ]} receiveShadow>
          <boxGeometry args={[2.2, 0.26, groundLength]} />
          <meshStandardMaterial color={theme.snowbankColor} roughness={0.95} />
        </mesh>
      ))}

      <FinishMarker finishZ={finishZ} />
    </group>
  );
}
