import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  resolveRoomCollisions,
  type FurnitureItem,
  type RoomLayoutConfig,
  type WallDecorItem,
} from '../config/roomConfig';
import { generateRoomLayout } from '../config/roomGenerator';
import { useGameStore, type RoomPrompt } from '../store/gameStore';
import { getRoomSharedGeometries } from './roomAssets';
import { StandingSanta } from './StandingSanta';

function FurnitureMesh({ item }: { item: FurnitureItem }) {
  const { kind, x, z, width, depth, rotationY, color, accentColor } = item;
  const geoms = getRoomSharedGeometries();

  // Visuals match the AABB dimensions directly: swap local axes for ±90° rotations
  const isSideways = Math.abs(Math.sin(rotationY)) > 0.7;
  const localW = isSideways ? depth : width;
  const localD = isSideways ? width : depth;

  if (kind === 'sofa') {
    return (
      <group position={[x, 0, z]} rotation={[0, rotationY, 0]} name={item.id}>
        <mesh
          geometry={geoms.unitBox}
          position={[0, 0.28, 0]}
          scale={[localW, 0.56, localD]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color={color} roughness={0.85} />
        </mesh>
        <mesh
          geometry={geoms.unitBox}
          position={[0, 0.72, -localD * 0.36]}
          scale={[localW, 0.65, localD * 0.28]}
          castShadow
        >
          <meshStandardMaterial color={color} roughness={0.85} />
        </mesh>
        {[-1, 1].map((side) => (
          <mesh
            key={side}
            geometry={geoms.unitBox}
            position={[side * (localW * 0.5 - 0.16), 0.56, 0]}
            scale={[0.32, 0.45, localD]}
            castShadow
          >
            <meshStandardMaterial color={color} roughness={0.85} />
          </mesh>
        ))}
        <mesh
          geometry={geoms.unitBox}
          position={[-localW * 0.32, 0.68, -0.05]}
          rotation={[0.15, 0.2, 0]}
          scale={[0.5, 0.42, 0.22]}
        >
          <meshStandardMaterial color={accentColor} roughness={0.9} />
        </mesh>
        <mesh
          geometry={geoms.unitBox}
          position={[localW * 0.32, 0.68, -0.05]}
          rotation={[0.15, -0.2, 0]}
          scale={[0.5, 0.42, 0.22]}
        >
          <meshStandardMaterial color={accentColor} roughness={0.9} />
        </mesh>
      </group>
    );
  }

  if (kind === 'coffeeTable') {
    return (
      <group position={[x, 0, z]} rotation={[0, rotationY, 0]} name={item.id}>
        <mesh
          geometry={geoms.unitBox}
          position={[0, 0.5, 0]}
          scale={[localW, 0.12, localD]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color={color} roughness={0.62} />
        </mesh>
        {[-1, 1].map((sx) =>
          [-1, 1].map((sz) => (
            <mesh
              key={`${sx}-${sz}`}
              geometry={geoms.unitBox}
              position={[sx * (localW * 0.5 - 0.14), 0.25, sz * (localD * 0.5 - 0.14)]}
              scale={[0.12, 0.5, 0.12]}
              castShadow
            >
              <meshStandardMaterial color="#422a19" roughness={0.75} />
            </mesh>
          ))
        )}
        <mesh
          geometry={geoms.unitCylinder}
          position={[0, 0.59, 0]}
          scale={[0.24, 0.06, 0.24]}
        >
          <meshStandardMaterial color={accentColor} metalness={0.55} roughness={0.35} />
        </mesh>
        <mesh
          geometry={geoms.unitCylinder}
          position={[0, 0.72, 0]}
          scale={[0.06, 0.22, 0.06]}
        >
          <meshStandardMaterial color="#fff2d2" emissive="#ffb84d" emissiveIntensity={0.9} />
        </mesh>
      </group>
    );
  }

  if (kind === 'bookshelf') {
    return (
      <group position={[x, 0, z]} rotation={[0, rotationY, 0]} name={item.id}>
        <mesh
          geometry={geoms.unitBox}
          position={[0, 1.35, 0]}
          scale={[localW, 2.7, localD]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color={color} roughness={0.78} />
        </mesh>
        {[0.65, 1.25, 1.85, 2.4].map((sy, idx) => (
          <mesh
            key={sy}
            geometry={geoms.unitBox}
            position={[0, sy, localD * 0.5 + 0.02]}
            scale={[localW - 0.24, 0.36, 0.08]}
          >
            <meshStandardMaterial
              color={idx % 2 === 0 ? accentColor : '#8f3038'}
              roughness={0.8}
            />
          </mesh>
        ))}
      </group>
    );
  }

  if (kind === 'sideTable') {
    return (
      <group position={[x, 0, z]} rotation={[0, rotationY, 0]} name={item.id}>
        <mesh
          geometry={geoms.unitBox}
          position={[0, 0.74, 0]}
          scale={[width, 0.1, depth]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color={color} roughness={0.65} />
        </mesh>
        <mesh
          geometry={geoms.unitBox}
          position={[0, 0.36, 0]}
          scale={[width * 0.78, 0.72, depth * 0.78]}
          castShadow
        >
          <meshStandardMaterial color={color} roughness={0.78} />
        </mesh>
        {/* Small glowing table lamp */}
        <mesh
          geometry={geoms.unitCylinder}
          position={[0, 0.9, 0]}
          scale={[0.07, 0.22, 0.07]}
        >
          <meshStandardMaterial color={accentColor} metalness={0.45} roughness={0.35} />
        </mesh>
        <mesh
          geometry={geoms.unitCone}
          position={[0, 1.12, 0]}
          scale={[0.24, 0.28, 0.24]}
        >
          <meshStandardMaterial
            color="#fff0c8"
            emissive="#ffbd59"
            emissiveIntensity={0.85}
            roughness={0.5}
          />
        </mesh>
      </group>
    );
  }

  if (kind === 'ottoman') {
    return (
      <group position={[x, 0, z]} rotation={[0, rotationY, 0]} name={item.id}>
        <mesh
          geometry={geoms.unitBox}
          position={[0, 0.28, 0]}
          scale={[width, 0.44, depth]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color={color} roughness={0.88} />
        </mesh>
        <mesh
          geometry={geoms.unitBox}
          position={[0, 0.52, 0]}
          scale={[width * 0.9, 0.08, depth * 0.9]}
        >
          <meshStandardMaterial color={accentColor} roughness={0.9} />
        </mesh>
      </group>
    );
  }

  // Armchair
  return (
    <group position={[x, 0, z]} rotation={[0, rotationY, 0]} name={item.id}>
      <mesh
        geometry={geoms.unitBox}
        position={[0, 0.3, 0]}
        scale={[width, 0.6, depth]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={color} roughness={0.86} />
      </mesh>
      <mesh
        geometry={geoms.unitBox}
        position={[0, 0.76, -depth * 0.34]}
        scale={[width, 0.72, depth * 0.3]}
        castShadow
      >
        <meshStandardMaterial color={color} roughness={0.86} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          geometry={geoms.unitBox}
          position={[side * (width * 0.5 - 0.14), 0.58, 0]}
          scale={[0.26, 0.44, depth]}
          castShadow
        >
          <meshStandardMaterial color={color} roughness={0.86} />
        </mesh>
      ))}
    </group>
  );
}

function WallDecorMesh({ item }: { item: WallDecorItem }) {
  const geoms = getRoomSharedGeometries();

  if (item.kind === 'wreath') {
    return (
      <group position={[item.x, item.y, item.z]} rotation={[0, item.rotationY, 0]}>
        <mesh geometry={geoms.wreathTorus}>
          <meshStandardMaterial color={item.color} roughness={0.85} />
        </mesh>
        <mesh
          geometry={geoms.unitBox}
          position={[0, 0.55, 0.12]}
          scale={[0.32, 0.18, 0.08]}
        >
          <meshStandardMaterial color={item.accentColor} roughness={0.5} />
        </mesh>
      </group>
    );
  }

  if (item.kind === 'garland') {
    return (
      <group position={[item.x, item.y, item.z]} rotation={[0, item.rotationY, 0]}>
        {[-1.2, -0.6, 0, 0.6, 1.2].map((ox, i) => (
          <group key={ox} position={[ox, -Math.abs(ox) * 0.14, 0]}>
            <mesh geometry={geoms.unitSphere} scale={[0.38, 0.2, 0.14]}>
              <meshStandardMaterial color={item.color} roughness={0.85} />
            </mesh>
            {i % 2 === 1 && (
              <mesh geometry={geoms.unitSphere} position={[0, -0.1, 0.14]} scale={[0.09, 0.09, 0.09]}>
                <meshStandardMaterial
                  color={item.accentColor}
                  emissive={item.accentColor}
                  emissiveIntensity={1.2}
                />
              </mesh>
            )}
          </group>
        ))}
      </group>
    );
  }

  if (item.kind === 'starDecor') {
    return (
      <group position={[item.x, item.y, item.z]} rotation={[0, item.rotationY, 0]}>
        <mesh geometry={geoms.unitOctahedron} scale={[0.42, 0.42, 0.12]}>
          <meshStandardMaterial
            color={item.color}
            emissive={item.accentColor}
            emissiveIntensity={0.8}
            metalness={0.5}
            roughness={0.3}
          />
        </mesh>
      </group>
    );
  }

  // Framed painting
  return (
    <group position={[item.x, item.y, item.z]} rotation={[0, item.rotationY, 0]}>
      <mesh geometry={geoms.unitBox} scale={[1.8, 1.25, 0.08]}>
        <meshStandardMaterial color={item.color} roughness={0.7} />
      </mesh>
      <mesh geometry={geoms.unitBox} position={[0, 0, 0.04]} scale={[1.52, 0.98, 0.05]}>
        <meshStandardMaterial color={item.accentColor} roughness={0.6} />
      </mesh>
      <mesh geometry={geoms.unitSphere} position={[0.38, 0.2, 0.07]} scale={[0.16, 0.16, 0.04]}>
        <meshStandardMaterial color="#fff6d1" emissive="#ffe29a" emissiveIntensity={0.6} />
      </mesh>
    </group>
  );
}

function ChristmasTree({
  layout,
  placedGiftColor,
}: {
  layout: RoomLayoutConfig;
  placedGiftColor: string | null;
}) {
  const { tree, theme } = layout;
  const geoms = getRoomSharedGeometries();
  const ornamentsRef = useRef<THREE.InstancedMesh>(null);

  const ornamentData = useMemo(() => {
    const items: Array<{ pos: [number, number, number]; color: string }> = [];
    const tiers = [
      { y: 1.3, radius: 1.12, count: 8 },
      { y: 2.15, radius: 0.85, count: 7 },
      { y: 2.95, radius: 0.55, count: 5 },
    ];
    let idx = 0;
    for (const tier of tiers) {
      for (let i = 0; i < tier.count; i++) {
        const angle = (i / tier.count) * Math.PI * 2 + tier.y * 0.9;
        items.push({
          pos: [Math.cos(angle) * tier.radius, tier.y, Math.sin(angle) * tier.radius],
          color: theme.ornamentColors[idx % theme.ornamentColors.length],
        });
        idx++;
      }
    }
    return items;
  }, [theme.ornamentColors]);

  useEffect(() => {
    const mesh = ornamentsRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    ornamentData.forEach((o, i) => {
      dummy.position.set(o.pos[0], o.pos[1], o.pos[2]);
      dummy.scale.set(0.095, 0.095, 0.095);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      color.set(o.color);
      mesh.setColorAt(i, color);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [ornamentData]);

  return (
    <group name="christmas-tree">
      <group position={[tree.x, 0, tree.z]}>
        {/* Trunk & tree skirt */}
        <mesh
          geometry={geoms.unitCylinder}
          position={[0, 0.45, 0]}
          scale={[0.3, 0.9, 0.3]}
          castShadow
        >
          <meshStandardMaterial color="#5c3a22" roughness={0.92} />
        </mesh>
        <mesh
          geometry={geoms.treeSkirtCircle}
          position={[0, 0.03, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
        >
          <meshStandardMaterial color={theme.treeSkirtColor} roughness={0.9} />
        </mesh>

        {/* Three lush pine tiers */}
        <mesh
          geometry={geoms.unitCone}
          position={[0, 1.55, 0]}
          scale={[1.45, 1.9, 1.45]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color={theme.treeTiers[0]} roughness={0.85} />
        </mesh>
        <mesh
          geometry={geoms.unitCone}
          position={[0, 2.45, 0]}
          scale={[1.15, 1.7, 1.15]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color={theme.treeTiers[1]} roughness={0.85} />
        </mesh>
        <mesh
          geometry={geoms.unitCone}
          position={[0, 3.25, 0]}
          scale={[0.8, 1.4, 0.8]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color={theme.treeTiers[2]} roughness={0.85} />
        </mesh>

        {/* Instanced glowing baubles / string lights */}
        <instancedMesh
          ref={ornamentsRef}
          args={[geoms.unitSphere, undefined, ornamentData.length]}
        >
          <meshStandardMaterial
            color="#ffffff"
            emissive="#ffdfa0"
            emissiveIntensity={0.85}
            roughness={0.22}
            metalness={0.3}
          />
        </instancedMesh>

        {/* Bright golden star topper so tree is easy to spot */}
        <mesh
          geometry={geoms.unitOctahedron}
          position={[0, 4.05, 0]}
          scale={[0.25, 0.25, 0.25]}
        >
          <meshStandardMaterial
            color="#ffe066"
            emissive="#ffb833"
            emissiveIntensity={1.8}
            toneMapped={false}
          />
        </mesh>

        {/* Warm tree fairy-light glow */}
        <pointLight position={[0, 2.3, 0.8]} color="#ffe1a0" intensity={12} distance={9} decay={2} />
      </group>

      {/* Player's delivered gift appears right under the tree! */}
      {placedGiftColor && (
        <group
          position={[tree.giftSpot.x, tree.giftSpot.y, tree.giftSpot.z]}
          rotation={[0, 0.28, 0]}
          name="delivered-gift"
        >
          <mesh
            geometry={geoms.unitBox}
            scale={[0.62, 0.5, 0.58]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial color={placedGiftColor} roughness={0.42} metalness={0.08} />
          </mesh>
          <mesh geometry={geoms.unitBox} scale={[0.64, 0.52, 0.11]}>
            <meshStandardMaterial color="#ffd452" metalness={0.55} roughness={0.25} />
          </mesh>
          <mesh geometry={geoms.unitBox} scale={[0.11, 0.52, 0.6]}>
            <meshStandardMaterial color="#ffd452" metalness={0.55} roughness={0.25} />
          </mesh>
          {[-0.08, 0.08].map((bx) => (
            <mesh
              key={bx}
              geometry={geoms.giftBowTorus}
              position={[bx, 0.3, 0]}
              rotation={[0, 0, bx * 5]}
            >
              <meshStandardMaterial color="#ffd452" metalness={0.55} roughness={0.25} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}

/**
 * Data-driven cozy indoor living room mounted ONLY while Santa is inside.
 * Layout is deterministically generated from (levelSeed, houseNumber) and verified via BFS.
 */
export function InteriorRoom() {
  const levelSeed = useGameStore((s) => s.levelSeed);
  const landedHouseNumber = useGameStore((s) => s.landedHouseNumber) ?? 1;
  const roomDebugReroll = useGameStore((s) => s.roomDebugReroll);
  const giftPlacedInRoom = useGameStore((s) => s.giftPlacedInRoom);
  const activeGiftWrapColor = useGameStore((s) => s.activeGiftWrapColor);

  const geoms = getRoomSharedGeometries();

  const layout = useMemo(
    () => generateRoomLayout(levelSeed, landedHouseNumber, roomDebugReroll),
    [levelSeed, landedHouseNumber, roomDebugReroll]
  );

  const santaRef = useRef<THREE.Group>(null);
  const posRef = useRef({ x: layout.spawn.x, z: layout.spawn.z });
  const rotYRef = useRef(layout.spawn.rotationY);
  const keysRef = useRef<Record<string, boolean>>({});
  const walkPhaseRef = useRef(0);
  const walkAmpRef = useRef(0);
  const lastPromptRef = useRef<RoomPrompt>(null);
  const fireLightRef = useRef<THREE.PointLight>(null);
  const layoutRef = useRef(layout);
  layoutRef.current = layout;

  // Reset Santa cleanly to spawn whenever room layout regenerates (e.g. dev R key)
  useEffect(() => {
    posRef.current = { x: layout.spawn.x, z: layout.spawn.z };
    rotYRef.current = layout.spawn.rotationY;
    lastPromptRef.current = null;
    if (santaRef.current) {
      santaRef.current.position.set(layout.spawn.x, 0, layout.spawn.z);
      santaRef.current.rotation.y = layout.spawn.rotationY;
    }
  }, [layout]);

  useEffect(() => {
    keysRef.current = {};

    const clearKeys = () => {
      keysRef.current = {};
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight' ||
        e.code === 'Space'
      ) {
        e.preventDefault();
      }

      // Dev-only shortcut: press R inside a house to regenerate the room for testing
      if (import.meta.env.DEV && e.code === 'KeyR') {
        if (e.repeat) return;
        const store = useGameStore.getState();
        if (store.phase === 'playing' && store.deliveryState === 'insideRoom') {
          store.rerollCurrentRoom();
        }
        return;
      }

      if (e.code === 'KeyE') {
        if (e.repeat) return;
        const store = useGameStore.getState();
        if (store.phase !== 'playing' || store.deliveryState !== 'insideRoom') return;
        const currLayout = layoutRef.current;

        if (!store.giftPlacedInRoom) {
          const dx = posRef.current.x - currLayout.tree.x;
          const dz = posRef.current.z - currLayout.tree.z;
          if (Math.hypot(dx, dz) <= currLayout.tree.interactRadius) {
            store.placeGiftUnderTree();
          }
        } else {
          const dx = posRef.current.x - currLayout.fireplace.interactX;
          const dz = posRef.current.z - currLayout.fireplace.interactZ;
          if (Math.hypot(dx, dz) <= currLayout.fireplace.interactRadius) {
            store.beginExitChimney();
          }
        }
        return;
      }

      keysRef.current[e.code] = true;
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', clearKeys);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', clearKeys);
    };
  }, []);

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const store = useGameStore.getState();
    const currLayout = layoutRef.current;
    const keys = keysRef.current;

    if (fireLightRef.current) {
      const t = clock.getElapsedTime();
      fireLightRef.current.intensity = 22 + Math.sin(t * 9.5) * 2.5 + Math.cos(t * 5.3) * 1.8;
    }

    const inputX =
      (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
    const inputZ =
      (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);

    const len = Math.hypot(inputX, inputZ);
    if (len > 0.01) {
      const nx = inputX / len;
      const nz = inputZ / len;
      const rawX = posRef.current.x + nx * currLayout.walkSpeed * delta;
      const rawZ = posRef.current.z + nz * currLayout.walkSpeed * delta;
      const resolved = resolveRoomCollisions(rawX, rawZ, currLayout);
      posRef.current.x = resolved.x;
      posRef.current.z = resolved.z;

      const targetYaw = Math.atan2(nx, nz);
      let diff = targetYaw - rotYRef.current;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      rotYRef.current += diff * (1 - Math.exp(-12 * delta));

      walkPhaseRef.current += delta * 11;
      walkAmpRef.current += (1 - walkAmpRef.current) * (1 - Math.exp(-10 * delta));
    } else {
      walkAmpRef.current += (0 - walkAmpRef.current) * (1 - Math.exp(-10 * delta));
    }

    if (santaRef.current) {
      santaRef.current.position.set(posRef.current.x, 0, posRef.current.z);
      santaRef.current.rotation.y = rotYRef.current;
    }

    let nextPrompt: RoomPrompt = null;
    if (!store.giftPlacedInRoom) {
      const dx = posRef.current.x - currLayout.tree.x;
      const dz = posRef.current.z - currLayout.tree.z;
      if (Math.hypot(dx, dz) <= currLayout.tree.interactRadius) {
        nextPrompt = 'placeGift';
      }
    } else {
      const dx = posRef.current.x - currLayout.fireplace.interactX;
      const dz = posRef.current.z - currLayout.fireplace.interactZ;
      if (Math.hypot(dx, dz) <= currLayout.fireplace.interactRadius) {
        nextPrompt = 'exitChimney';
      }
    }

    if (nextPrompt !== lastPromptRef.current) {
      lastPromptRef.current = nextPrompt;
      store.setRoomPrompt(nextPrompt);
    }
  });

  const { width, depth, wallHeight, fireplace, furniture, decor, theme } = layout;

  return (
    <group name={`interior-room-${layout.templateId}`}>
      <color attach="background" args={[theme.backgroundColor]} />

      {/* Warm cozy indoor lighting */}
      <ambientLight intensity={theme.ambientIntensity} color={theme.ambientColor} />
      <hemisphereLight args={['#ffe4be', '#4a3122', 0.85]} />
      <directionalLight
        position={[4, 10, 8]}
        intensity={0.95}
        color="#ffe8c7"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />

      {/* Floor */}
      <mesh
        geometry={geoms.unitPlane}
        scale={[width, depth, 1]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <meshStandardMaterial color={theme.floorColor} roughness={0.78} />
      </mesh>

      {/* Cozy woven area rug */}
      <mesh
        geometry={geoms.unitPlane}
        position={[theme.rugX, 0.02, theme.rugZ]}
        scale={[theme.rugWidth, theme.rugDepth, 1]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <meshStandardMaterial color={theme.rugOuterColor} roughness={0.95} />
      </mesh>
      <mesh
        geometry={geoms.unitPlane}
        position={[theme.rugX, 0.025, theme.rugZ]}
        scale={[theme.rugWidth - 0.6, theme.rugDepth - 0.6, 1]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <meshStandardMaterial color={theme.rugInnerColor} roughness={0.95} />
      </mesh>

      {/* Back & Side Walls (open front +Z for clear room overview camera) */}
      <mesh
        geometry={geoms.unitBox}
        position={[0, wallHeight * 0.5, -depth * 0.5]}
        scale={[width + 0.3, wallHeight, 0.28]}
        receiveShadow
      >
        <meshStandardMaterial color={theme.wallColor} roughness={0.9} />
      </mesh>
      <mesh
        geometry={geoms.unitBox}
        position={[-width * 0.5, wallHeight * 0.5, 0]}
        scale={[0.28, wallHeight, depth + 0.3]}
        receiveShadow
      >
        <meshStandardMaterial color={theme.sideWallColor} roughness={0.9} />
      </mesh>
      <mesh
        geometry={geoms.unitBox}
        position={[width * 0.5, wallHeight * 0.5, 0]}
        scale={[0.28, wallHeight, depth + 0.3]}
        receiveShadow
      >
        <meshStandardMaterial color={theme.sideWallColor} roughness={0.9} />
      </mesh>

      {/* Baseboard trim */}
      <mesh
        geometry={geoms.unitBox}
        position={[0, 0.2, -depth * 0.5 + 0.16]}
        scale={[width, 0.4, 0.08]}
      >
        <meshStandardMaterial color={theme.baseboardColor} roughness={0.8} />
      </mesh>
      <mesh
        geometry={geoms.unitBox}
        position={[-width * 0.5 + 0.16, 0.2, 0]}
        scale={[0.08, 0.4, depth]}
      >
        <meshStandardMaterial color={theme.baseboardColor} roughness={0.8} />
      </mesh>
      <mesh
        geometry={geoms.unitBox}
        position={[width * 0.5 - 0.16, 0.2, 0]}
        scale={[0.08, 0.4, depth]}
      >
        <meshStandardMaterial color={theme.baseboardColor} roughness={0.8} />
      </mesh>

      {/* Template wall decorations */}
      {decor.map((d) => (
        <WallDecorMesh key={d.id} item={d} />
      ))}

      {/* === BRICK FIREPLACE (fixed entry/exit point) === */}
      <group position={[fireplace.x, 0, fireplace.z]} name="fireplace">
        <mesh
          geometry={geoms.unitBox}
          position={[0, 0.1, 0.35]}
          scale={[fireplace.width + 0.4, 0.2, fireplace.depth + 0.65]}
          receiveShadow
        >
          <meshStandardMaterial color="#6e6964" roughness={0.95} />
        </mesh>
        <mesh
          geometry={geoms.unitBox}
          position={[0, 2.25, -0.05]}
          scale={[fireplace.width, 4.5, fireplace.depth]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color={theme.brickColor} roughness={0.92} />
        </mesh>
        <mesh
          geometry={geoms.unitBox}
          position={[0, 0.85, fireplace.depth * 0.5 - 0.02]}
          scale={[1.65, 1.35, 0.16]}
        >
          <meshStandardMaterial color="#1f1714" roughness={0.95} />
        </mesh>
        <mesh
          geometry={geoms.unitBox}
          position={[0, 0.38, fireplace.depth * 0.5 + 0.06]}
          scale={[1.15, 0.22, 0.22]}
        >
          <meshStandardMaterial color="#3c2618" roughness={0.9} />
        </mesh>
        <mesh
          geometry={geoms.unitCone}
          position={[-0.22, 0.65, fireplace.depth * 0.5 + 0.08]}
          scale={[0.24, 0.55, 0.24]}
        >
          <meshStandardMaterial
            color="#ff9933"
            emissive="#ff6611"
            emissiveIntensity={2.0}
            toneMapped={false}
          />
        </mesh>
        <mesh
          geometry={geoms.unitCone}
          position={[0.2, 0.58, fireplace.depth * 0.5 + 0.08]}
          scale={[0.18, 0.45, 0.18]}
        >
          <meshStandardMaterial
            color="#ffd25a"
            emissive="#ff9922"
            emissiveIntensity={2.2}
            toneMapped={false}
          />
        </mesh>
        <mesh
          geometry={geoms.unitBox}
          position={[0, 1.88, 0.18]}
          scale={[fireplace.width + 0.35, 0.18, fireplace.depth + 0.32]}
          castShadow
        >
          <meshStandardMaterial color={theme.mantelColor} roughness={0.75} />
        </mesh>
        {[-0.8, 0, 0.8].map((sx, idx) => (
          <group key={sx} position={[sx, 1.56, fireplace.depth * 0.5 + 0.22]}>
            <mesh geometry={geoms.unitBox} scale={[0.22, 0.38, 0.08]}>
              <meshStandardMaterial color={theme.stockingColors[idx]} roughness={0.85} />
            </mesh>
            <mesh geometry={geoms.unitBox} position={[0, 0.2, 0]} scale={[0.26, 0.1, 0.1]}>
              <meshStandardMaterial color="#f5f2ec" roughness={0.95} />
            </mesh>
          </group>
        ))}

        <pointLight
          ref={fireLightRef}
          position={[0, 1.1, fireplace.depth * 0.5 + 0.9]}
          color="#ffaa55"
          intensity={22}
          distance={13}
          decay={2}
        />
      </group>

      {/* === DECORATED CHRISTMAS TREE === */}
      <ChristmasTree layout={layout} placedGiftColor={giftPlacedInRoom ? activeGiftWrapColor : null} />

      {/* === FURNITURE === */}
      {furniture.map((item) => (
        <FurnitureMesh key={item.id} item={item} />
      ))}

      {/* === WALKING SANTA === */}
      <group
        ref={santaRef}
        position={[layout.spawn.x, 0, layout.spawn.z]}
        name="interior-santa"
      >
        <StandingSanta
          walkPhaseRef={walkPhaseRef}
          walkAmpRef={walkAmpRef}
          holdingGiftColor={giftPlacedInRoom ? null : activeGiftWrapColor}
        />
      </group>
    </group>
  );
}
