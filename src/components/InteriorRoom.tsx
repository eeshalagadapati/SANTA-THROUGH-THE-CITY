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
import { touchInputRef } from '../state/inputState';
import { useGameStore, type RoomPrompt } from '../store/gameStore';
import { GiftShapeMesh } from './GiftShapeMesh';
import {
  createBrickTexture,
  createNightWindowTexture,
  createRugTexture,
  createWallpaperTexture,
  createWoodPlankTexture,
  getRoomSharedGeometries,
} from './roomAssets';
import { StandingSanta } from './StandingSanta';

const BOOK_PALETTE = ['#9e4752', '#355e4b', '#c9a24b', '#3b767d', '#e8e0cf'];

function FurnitureMesh({ item }: { item: FurnitureItem }) {
  const { kind, x, z, width, depth, rotationY, color, accentColor } = item;
  const geoms = getRoomSharedGeometries();

  // Visuals match the AABB dimensions directly: swap local axes for ±90° rotations
  const isSideways = Math.abs(Math.sin(rotationY)) > 0.7;
  const localW = isSideways ? depth : width;
  const localD = isSideways ? width : depth;

  if (kind === 'sofa') {
    const cushionCount = 3;
    const cushionW = (localW - 0.54) / cushionCount;
    return (
      <group position={[x, 0, z]} rotation={[0, rotationY, 0]} name={item.id}>
        {/* Tapered wooden feet */}
        {[-1, 1].map((sx) =>
          [-1, 1].map((sz) => (
            <mesh
              key={`${sx}-${sz}`}
              geometry={geoms.unitCylinder}
              position={[sx * (localW * 0.5 - 0.22), 0.08, sz * (localD * 0.5 - 0.18)]}
              scale={[0.055, 0.16, 0.055]}
            >
              <meshStandardMaterial color="#4a3120" roughness={0.62} />
            </mesh>
          ))
        )}
        {/* Rounded bevelled base frame */}
        <mesh
          geometry={geoms.bevelBox}
          position={[0, 0.26, 0]}
          scale={[localW, 0.28, localD]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color={color} roughness={0.82} />
        </mesh>
        {/* 3 plush seat cushions */}
        {Array.from({ length: cushionCount }).map((_, idx) => {
          const cx = -((cushionCount - 1) * 0.5 - idx) * cushionW;
          return (
            <mesh
              key={idx}
              geometry={geoms.bevelBox}
              position={[cx, 0.44, 0.05]}
              scale={[cushionW - 0.03, 0.18, localD * 0.72]}
              castShadow
              receiveShadow
            >
              <meshStandardMaterial color={color} roughness={0.86} />
            </mesh>
          );
        })}
        {/* Rounded backrest */}
        <mesh
          geometry={geoms.bevelBox}
          position={[0, 0.78, -localD * 0.36]}
          scale={[localW - 0.12, 0.64, localD * 0.28]}
          castShadow
        >
          <meshStandardMaterial color={color} roughness={0.84} />
        </mesh>
        {/* Rolled plush armrests */}
        {[-1, 1].map((side) => (
          <group key={side}>
            <mesh
              geometry={geoms.bevelBox}
              position={[side * (localW * 0.5 - 0.15), 0.56, 0]}
              scale={[0.28, 0.44, localD]}
              castShadow
            >
              <meshStandardMaterial color={color} roughness={0.84} />
            </mesh>
            <mesh
              geometry={geoms.unitCylinder}
              position={[side * (localW * 0.5 - 0.15), 0.76, 0]}
              rotation={[Math.PI / 2, 0, 0]}
              scale={[0.14, localD * 0.96, 0.14]}
            >
              <meshStandardMaterial color={color} roughness={0.82} />
            </mesh>
          </group>
        ))}
        {/* Two cosy throw pillows */}
        <mesh
          geometry={geoms.bevelBox}
          position={[-localW * 0.32, 0.69, -0.06]}
          rotation={[0.18, 0.28, 0.06]}
          scale={[0.48, 0.42, 0.18]}
        >
          <meshStandardMaterial color={accentColor} roughness={0.9} />
        </mesh>
        <mesh
          geometry={geoms.bevelBox}
          position={[localW * 0.32, 0.69, -0.06]}
          rotation={[0.18, -0.28, -0.06]}
          scale={[0.48, 0.42, 0.18]}
        >
          <meshStandardMaterial color={accentColor} roughness={0.9} />
        </mesh>
      </group>
    );
  }

  if (kind === 'coffeeTable') {
    return (
      <group position={[x, 0, z]} rotation={[0, rotationY, 0]} name={item.id}>
        {/* Smooth bevelled tabletop */}
        <mesh
          geometry={geoms.bevelBox}
          position={[0, 0.5, 0]}
          scale={[localW, 0.11, localD]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color={color} roughness={0.48} metalness={0.08} />
        </mesh>
        {/* Lower shelf apron */}
        <mesh
          geometry={geoms.bevelBox}
          position={[0, 0.2, 0]}
          scale={[localW - 0.3, 0.06, localD - 0.28]}
          receiveShadow
        >
          <meshStandardMaterial color={color} roughness={0.6} />
        </mesh>
        {/* Turned tapered wooden legs */}
        {[-1, 1].map((sx) =>
          [-1, 1].map((sz) => (
            <mesh
              key={`${sx}-${sz}`}
              geometry={geoms.unitCylinder}
              position={[sx * (localW * 0.5 - 0.16), 0.25, sz * (localD * 0.5 - 0.15)]}
              scale={[0.055, 0.5, 0.055]}
              castShadow
            >
              <meshStandardMaterial color="#422a19" roughness={0.58} />
            </mesh>
          ))
        )}

        {/* Plate of festive cookies for Santa */}
        <group position={[-0.28, 0.56, 0.05]} name="cookies-plate">
          <mesh geometry={geoms.unitCylinder} scale={[0.26, 0.035, 0.26]}>
            <meshStandardMaterial color="#f2efe9" roughness={0.32} />
          </mesh>
          {[
            [-0.08, 0.03, -0.05],
            [0.09, 0.03, -0.04],
            [0.0, 0.03, 0.09],
            [-0.01, 0.065, 0.0],
          ].map(([cx, cy, cz], idx) => (
            <group key={idx} position={[cx, cy, cz]}>
              <mesh geometry={geoms.unitCylinder} scale={[0.085, 0.032, 0.085]}>
                <meshStandardMaterial color="#c99557" roughness={0.85} />
              </mesh>
              <mesh geometry={geoms.unitSphere} position={[0.025, 0.018, 0.02]} scale={[0.015, 0.012, 0.015]}>
                <meshStandardMaterial color="#3d2416" roughness={0.7} />
              </mesh>
              <mesh geometry={geoms.unitSphere} position={[-0.028, 0.018, -0.015]} scale={[0.014, 0.012, 0.014]}>
                <meshStandardMaterial color="#3d2416" roughness={0.7} />
              </mesh>
            </group>
          ))}
        </group>

        {/* Glass of milk */}
        <group position={[0.26, 0.56, -0.06]} name="milk-glass">
          <mesh geometry={geoms.unitCylinder} position={[0, 0.13, 0]} scale={[0.085, 0.26, 0.085]}>
            <meshStandardMaterial color="#e8eff5" roughness={0.18} transparent opacity={0.48} />
          </mesh>
          <mesh geometry={geoms.unitCylinder} position={[0, 0.1, 0]} scale={[0.072, 0.19, 0.072]}>
            <meshStandardMaterial color="#faf7f0" roughness={0.35} />
          </mesh>
        </group>

        {/* Small matte brass candle holder (warm, no bloom) */}
        <group position={[0.58, 0.56, 0.16]}>
          <mesh geometry={geoms.unitCylinder} position={[0, 0.03, 0]} scale={[0.09, 0.06, 0.09]}>
            <meshStandardMaterial color={accentColor} metalness={0.55} roughness={0.32} />
          </mesh>
          <mesh geometry={geoms.unitCylinder} position={[0, 0.13, 0]} scale={[0.045, 0.18, 0.045]}>
            <meshStandardMaterial color="#f5efe2" roughness={0.75} />
          </mesh>
          <mesh geometry={geoms.unitCone} position={[0, 0.26, 0]} scale={[0.032, 0.09, 0.032]}>
            <meshBasicMaterial color="#ffca61" />
          </mesh>
        </group>
      </group>
    );
  }

  if (kind === 'bookshelf') {
    return (
      <group position={[x, 0, z]} rotation={[0, rotationY, 0]} name={item.id}>
        {/* Rounded bevelled cabinet body */}
        <mesh
          geometry={geoms.bevelBox}
          position={[0, 1.32, 0]}
          scale={[localW, 2.64, localD]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color={color} roughness={0.62} />
        </mesh>
        {/* Top crown moulding */}
        <mesh
          geometry={geoms.bevelBox}
          position={[0, 2.68, 0.02]}
          scale={[localW + 0.12, 0.1, localD + 0.1]}
        >
          <meshStandardMaterial color={color} roughness={0.55} />
        </mesh>
        {/* Rows of neatly grouped colourful books */}
        {[0.65, 1.25, 1.85, 2.38].map((sy, rowIdx) => (
          <group key={sy} position={[0, sy, localD * 0.5 + 0.02]}>
            {[-0.28, -0.1, 0.08, 0.26].map((ox, bIdx) => (
              <mesh
                key={ox}
                geometry={geoms.unitBox}
                position={[ox * (localW - 0.12), -0.02, 0]}
                scale={[0.14, 0.34 + ((rowIdx + bIdx) % 3) * 0.05, 0.14]}
              >
                <meshStandardMaterial
                  color={BOOK_PALETTE[(rowIdx * 2 + bIdx) % BOOK_PALETTE.length]}
                  roughness={0.82}
                />
              </mesh>
            ))}
          </group>
        ))}
      </group>
    );
  }

  if (kind === 'sideTable') {
    return (
      <group position={[x, 0, z]} rotation={[0, rotationY, 0]} name={item.id}>
        {/* Round bevelled tabletop */}
        <mesh
          geometry={geoms.unitCylinder}
          position={[0, 0.72, 0]}
          scale={[width * 0.5, 0.08, depth * 0.5]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color={color} roughness={0.5} metalness={0.06} />
        </mesh>
        {/* Pedestal stem & base */}
        <mesh
          geometry={geoms.unitCylinder}
          position={[0, 0.36, 0]}
          scale={[0.09, 0.68, 0.09]}
          castShadow
        >
          <meshStandardMaterial color={color} roughness={0.62} />
        </mesh>
        <mesh
          geometry={geoms.unitCylinder}
          position={[0, 0.05, 0]}
          scale={[width * 0.34, 0.09, depth * 0.34]}
        >
          <meshStandardMaterial color={color} roughness={0.62} />
        </mesh>
        {/* Sculpted warm table lamp (soft matte fabric shade, zero bloom) */}
        <mesh geometry={geoms.unitCylinder} position={[0, 0.88, 0]} scale={[0.07, 0.24, 0.07]}>
          <meshStandardMaterial color={accentColor} metalness={0.5} roughness={0.32} />
        </mesh>
        <mesh geometry={geoms.unitSphere} position={[0, 0.92, 0]} scale={[0.1, 0.12, 0.1]}>
          <meshStandardMaterial color="#3b767d" roughness={0.45} />
        </mesh>
        <mesh geometry={geoms.unitCone} position={[0, 1.15, 0]} scale={[0.28, 0.3, 0.28]}>
          <meshStandardMaterial color="#f5ecd6" roughness={0.85} />
        </mesh>
        <mesh geometry={geoms.unitCylinder} position={[0, 1.04, 0]} scale={[0.14, 0.08, 0.14]}>
          <meshBasicMaterial color="#ffe4a3" />
        </mesh>
      </group>
    );
  }

  if (kind === 'ottoman') {
    return (
      <group position={[x, 0, z]} rotation={[0, rotationY, 0]} name={item.id}>
        {[-1, 1].map((sx) =>
          [-1, 1].map((sz) => (
            <mesh
              key={`${sx}-${sz}`}
              geometry={geoms.unitCylinder}
              position={[sx * (width * 0.5 - 0.16), 0.07, sz * (depth * 0.5 - 0.16)]}
              scale={[0.05, 0.14, 0.05]}
            >
              <meshStandardMaterial color="#4a3120" roughness={0.6} />
            </mesh>
          ))
        )}
        <mesh
          geometry={geoms.bevelBox}
          position={[0, 0.28, 0]}
          scale={[width, 0.36, depth]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color={color} roughness={0.86} />
        </mesh>
        <mesh
          geometry={geoms.bevelBox}
          position={[0, 0.48, 0]}
          scale={[width * 0.94, 0.12, depth * 0.94]}
        >
          <meshStandardMaterial color={accentColor} roughness={0.9} />
        </mesh>
      </group>
    );
  }

  // Armchair with rounded seat cushion, rolled arms, wooden feet, and pillow
  return (
    <group position={[x, 0, z]} rotation={[0, rotationY, 0]} name={item.id}>
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <mesh
            key={`${sx}-${sz}`}
            geometry={geoms.unitCylinder}
            position={[sx * (width * 0.5 - 0.18), 0.08, sz * (depth * 0.5 - 0.18)]}
            scale={[0.055, 0.16, 0.055]}
          >
            <meshStandardMaterial color="#4a3120" roughness={0.62} />
          </mesh>
        ))
      )}
      <mesh
        geometry={geoms.bevelBox}
        position={[0, 0.28, 0]}
        scale={[width, 0.28, depth]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={color} roughness={0.84} />
      </mesh>
      <mesh
        geometry={geoms.bevelBox}
        position={[0, 0.46, 0.06]}
        scale={[width - 0.38, 0.18, depth * 0.72]}
        castShadow
      >
        <meshStandardMaterial color={color} roughness={0.88} />
      </mesh>
      <mesh
        geometry={geoms.bevelBox}
        position={[0, 0.8, -depth * 0.34]}
        scale={[width - 0.1, 0.68, depth * 0.3]}
        castShadow
      >
        <meshStandardMaterial color={color} roughness={0.84} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh
            geometry={geoms.bevelBox}
            position={[side * (width * 0.5 - 0.14), 0.56, 0]}
            scale={[0.25, 0.44, depth]}
            castShadow
          >
            <meshStandardMaterial color={color} roughness={0.84} />
          </mesh>
          <mesh
            geometry={geoms.unitCylinder}
            position={[side * (width * 0.5 - 0.14), 0.75, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[0.125, depth * 0.96, 0.125]}
          >
            <meshStandardMaterial color={color} roughness={0.82} />
          </mesh>
        </group>
      ))}
      <mesh
        geometry={geoms.bevelBox}
        position={[0, 0.69, -0.05]}
        rotation={[0.22, 0.12, 0]}
        scale={[0.48, 0.42, 0.18]}
      >
        <meshStandardMaterial color={accentColor} roughness={0.9} />
      </mesh>
    </group>
  );
}

/**
 * Framed indoor window showing the snowy winter night sky, with mullions and soft curtains.
 */
function NightWindow({
  position,
  rotationY = 0,
  windowTex,
  curtainColor,
  frameColor,
}: {
  position: [number, number, number];
  rotationY?: number;
  windowTex: THREE.CanvasTexture;
  curtainColor: string;
  frameColor: string;
}) {
  const geoms = getRoomSharedGeometries();
  return (
    <group position={position} rotation={[0, rotationY, 0]} name="night-window">
      {/* Snowy night pane */}
      <mesh geometry={geoms.unitPlane} scale={[1.7, 1.85, 1]}>
        <meshBasicMaterial map={windowTex} />
      </mesh>
      {/* Outer window frame */}
      <mesh geometry={geoms.bevelBox} position={[0, 0.96, 0.04]} scale={[1.9, 0.12, 0.12]}>
        <meshStandardMaterial color={frameColor} roughness={0.7} />
      </mesh>
      <mesh geometry={geoms.bevelBox} position={[0, -0.96, 0.05]} scale={[2.0, 0.14, 0.18]}>
        <meshStandardMaterial color={frameColor} roughness={0.7} />
      </mesh>
      {[-0.88, 0.88].map((fx) => (
        <mesh key={fx} geometry={geoms.bevelBox} position={[fx, 0, 0.04]} scale={[0.12, 1.98, 0.12]}>
          <meshStandardMaterial color={frameColor} roughness={0.7} />
        </mesh>
      ))}
      {/* Cross mullions */}
      <mesh geometry={geoms.unitBox} position={[0, 0, 0.02]} scale={[0.06, 1.86, 0.06]}>
        <meshStandardMaterial color={frameColor} roughness={0.7} />
      </mesh>
      <mesh geometry={geoms.unitBox} position={[0, 0.08, 0.02]} scale={[1.72, 0.06, 0.06]}>
        <meshStandardMaterial color={frameColor} roughness={0.7} />
      </mesh>
      {/* Curtain rod & finials */}
      <mesh
        geometry={geoms.unitCylinder}
        position={[0, 1.12, 0.12]}
        rotation={[0, 0, Math.PI / 2]}
        scale={[0.035, 2.55, 0.035]}
      >
        <meshStandardMaterial color="#c9a24b" metalness={0.55} roughness={0.32} />
      </mesh>
      {[-1.3, 1.3].map((rx) => (
        <mesh key={rx} geometry={geoms.unitSphere} position={[rx, 1.12, 0.12]} scale={[0.06, 0.06, 0.06]}>
          <meshStandardMaterial color="#c9a24b" metalness={0.55} roughness={0.32} />
        </mesh>
      ))}
      {/* Soft draped curtains framing both sides */}
      {[-1.02, 1.02].map((cx) => (
        <mesh
          key={cx}
          geometry={geoms.bevelBox}
          position={[cx, 0.02, 0.12]}
          scale={[0.42, 2.18, 0.14]}
        >
          <meshStandardMaterial color={curtainColor} roughness={0.92} />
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
          <meshStandardMaterial color={item.color} roughness={0.88} />
        </mesh>
        <mesh
          geometry={geoms.bevelBox}
          position={[0, 0.55, 0.12]}
          scale={[0.32, 0.18, 0.09]}
        >
          <meshStandardMaterial color={item.accentColor} roughness={0.62} />
        </mesh>
      </group>
    );
  }

  if (item.kind === 'garland') {
    return (
      <group position={[item.x, item.y, item.z]} rotation={[0, item.rotationY, 0]}>
        {[-1.2, -0.6, 0, 0.6, 1.2].map((ox, i) => (
          <group key={ox} position={[ox, -Math.abs(ox) * 0.12, 0]}>
            <mesh geometry={geoms.unitSphere} scale={[0.38, 0.2, 0.14]}>
              <meshStandardMaterial color={item.color} roughness={0.88} />
            </mesh>
            {i % 2 === 1 && (
              <mesh geometry={geoms.unitSphere} position={[0, -0.1, 0.14]} scale={[0.085, 0.085, 0.085]}>
                <meshStandardMaterial color={item.accentColor} roughness={0.45} />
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
        <mesh geometry={geoms.unitOctahedron} scale={[0.42, 0.42, 0.14]}>
          <meshStandardMaterial color={item.color} metalness={0.5} roughness={0.32} />
        </mesh>
      </group>
    );
  }

  // Framed painting (matte, refined)
  return (
    <group position={[item.x, item.y, item.z]} rotation={[0, item.rotationY, 0]}>
      <mesh geometry={geoms.bevelBox} scale={[1.82, 1.28, 0.1]}>
        <meshStandardMaterial color={item.color} roughness={0.62} />
      </mesh>
      <mesh geometry={geoms.unitBox} position={[0, 0, 0.045]} scale={[1.52, 0.98, 0.04]}>
        <meshStandardMaterial color={item.accentColor} roughness={0.78} />
      </mesh>
      <mesh geometry={geoms.unitSphere} position={[0.36, 0.2, 0.07]} scale={[0.15, 0.15, 0.03]}>
        <meshBasicMaterial color="#f5e9c6" />
      </mesh>
    </group>
  );
}

function ChristmasTree({
  layout,
  placedGiftColor,
  placedGiftRibbonColor,
  placedGiftShape,
}: {
  layout: RoomLayoutConfig;
  placedGiftColor: string | null;
  placedGiftRibbonColor: string | null;
  placedGiftShape: import('../config/levelConfig').GiftShape;
}) {
  const { tree, theme } = layout;
  const geoms = getRoomSharedGeometries();
  const ornamentsRef = useRef<THREE.InstancedMesh>(null);
  const lightsRef = useRef<THREE.InstancedMesh>(null);

  const { ornamentData, lightPositions } = useMemo(() => {
    const items: Array<{ pos: [number, number, number]; color: string }> = [];
    const lights: Array<[number, number, number]> = [];
    const tiers = [
      { y: 1.25, radius: 1.22, count: 8 },
      { y: 2.02, radius: 0.96, count: 7 },
      { y: 2.75, radius: 0.68, count: 5 },
      { y: 3.35, radius: 0.42, count: 4 },
    ];
    let idx = 0;
    for (const tier of tiers) {
      for (let i = 0; i < tier.count; i++) {
        const angle = (i / tier.count) * Math.PI * 2 + tier.y * 0.8;
        items.push({
          pos: [Math.cos(angle) * tier.radius, tier.y, Math.sin(angle) * tier.radius],
          color: theme.ornamentColors[idx % theme.ornamentColors.length],
        });
        const lAngle = angle + Math.PI / tier.count;
        lights.push([
          Math.cos(lAngle) * (tier.radius + 0.02),
          tier.y + 0.14,
          Math.sin(lAngle) * (tier.radius + 0.02),
        ]);
        idx++;
      }
    }
    return { ornamentData: items, lightPositions: lights };
  }, [theme.ornamentColors]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    if (ornamentsRef.current) {
      ornamentData.forEach((o, i) => {
        dummy.position.set(o.pos[0], o.pos[1], o.pos[2]);
        dummy.scale.setScalar(0.095);
        dummy.updateMatrix();
        ornamentsRef.current!.setMatrixAt(i, dummy.matrix);
        color.set(o.color);
        ornamentsRef.current!.setColorAt(i, color);
      });
      ornamentsRef.current.instanceMatrix.needsUpdate = true;
      if (ornamentsRef.current.instanceColor) ornamentsRef.current.instanceColor.needsUpdate = true;
    }
    if (lightsRef.current) {
      lightPositions.forEach((p, i) => {
        dummy.position.set(p[0], p[1], p[2]);
        dummy.scale.setScalar(0.055);
        dummy.updateMatrix();
        lightsRef.current!.setMatrixAt(i, dummy.matrix);
      });
      lightsRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [lightPositions, ornamentData]);

  return (
    <group name="christmas-tree">
      <group position={[tree.x, 0, tree.z]}>
        {/* Trunk & decorative skirt */}
        <mesh
          geometry={geoms.unitCylinder}
          position={[0, 0.45, 0]}
          scale={[0.28, 0.9, 0.28]}
          castShadow
        >
          <meshStandardMaterial color="#5c3a22" roughness={0.9} />
        </mesh>
        <mesh
          geometry={geoms.treeSkirtCircle}
          position={[0, 0.03, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
        >
          <meshStandardMaterial color={theme.treeSkirtColor} roughness={0.92} />
        </mesh>

        {/* 4 layered overlapping spruce branch tiers */}
        <mesh geometry={geoms.unitCone} position={[0, 1.4, 0]} scale={[1.5, 1.65, 1.5]} castShadow receiveShadow>
          <meshStandardMaterial color={theme.treeTiers[0]} roughness={0.88} />
        </mesh>
        <mesh geometry={geoms.unitCone} position={[0, 2.15, 0]} rotation={[0, 0.45, 0]} scale={[1.22, 1.5, 1.22]} castShadow receiveShadow>
          <meshStandardMaterial color={theme.treeTiers[1]} roughness={0.88} />
        </mesh>
        <mesh geometry={geoms.unitCone} position={[0, 2.85, 0]} rotation={[0, 0.9, 0]} scale={[0.92, 1.35, 0.92]} castShadow receiveShadow>
          <meshStandardMaterial color={theme.treeTiers[2]} roughness={0.88} />
        </mesh>
        <mesh geometry={geoms.unitCone} position={[0, 3.45, 0]} rotation={[0, 0.2, 0]} scale={[0.62, 1.15, 0.62]} castShadow receiveShadow>
          <meshStandardMaterial color={theme.treeTiers[2]} roughness={0.88} />
        </mesh>

        {/* Draped golden-cream garland rings */}
        <mesh
          geometry={geoms.garlandTorus}
          position={[0, 1.55, 0]}
          rotation={[Math.PI / 2 + 0.08, 0, 0]}
          scale={[1.05, 1.05, 0.85]}
        >
          <meshStandardMaterial color="#c9a24b" metalness={0.4} roughness={0.4} />
        </mesh>
        <mesh
          geometry={geoms.garlandTorus}
          position={[0, 2.38, 0]}
          rotation={[Math.PI / 2 - 0.07, 0, 0]}
          scale={[0.76, 0.76, 0.75]}
        >
          <meshStandardMaterial color="#e8e0cf" roughness={0.75} />
        </mesh>
        <mesh
          geometry={geoms.garlandTorus}
          position={[0, 3.08, 0]}
          rotation={[Math.PI / 2 + 0.06, 0, 0]}
          scale={[0.48, 0.48, 0.65]}
        >
          <meshStandardMaterial color="#c9a24b" metalness={0.4} roughness={0.4} />
        </mesh>

        {/* Instanced festive ornaments (satin finish, zero bloom) */}
        <instancedMesh
          ref={ornamentsRef}
          args={[geoms.unitSphere, undefined, ornamentData.length]}
        >
          <meshStandardMaterial color="#ffffff" roughness={0.35} metalness={0.28} />
        </instancedMesh>

        {/* Simple solid warm cream tree lights (no glow/bloom) */}
        <instancedMesh
          ref={lightsRef}
          args={[geoms.unitSphere, undefined, lightPositions.length]}
        >
          <meshBasicMaterial color="#fff0c2" />
        </instancedMesh>

        {/* Clean satin gold star topper */}
        <mesh geometry={geoms.unitOctahedron} position={[0, 4.14, 0]} scale={[0.25, 0.25, 0.14]}>
          <meshStandardMaterial color="#e6be5a" metalness={0.62} roughness={0.28} />
        </mesh>
      </group>

      {/* Player's delivered gift appears right under the tree */}
      {placedGiftColor && (
        <group
          position={[tree.giftSpot.x, tree.giftSpot.y, tree.giftSpot.z]}
          rotation={[0, 0.28, 0]}
          name="delivered-gift"
        >
          <GiftShapeMesh
            shape={placedGiftShape}
            wrapColor={placedGiftColor}
            ribbonColor={placedGiftRibbonColor ?? '#c9a24b'}
            scale={1.15}
          />
        </group>
      )}
    </group>
  );
}

/**
 * Data-driven cosy indoor living room mounted ONLY while Santa is inside.
 * Layout is deterministically generated from (levelSeed, houseNumber) and verified via BFS.
 */
export function InteriorRoom() {
  const levelSeed = useGameStore((s) => s.levelSeed);
  const landedHouseNumber = useGameStore((s) => s.landedHouseNumber) ?? 1;
  const giftPlacedInRoom = useGameStore((s) => s.giftPlacedInRoom);
  const activeGiftWrapColor = useGameStore((s) => s.activeGiftWrapColor);
  const activeGiftRibbonColor = useGameStore((s) => s.activeGiftRibbonColor);
  const activeGiftShape = useGameStore((s) => s.activeGiftShape);

  const geoms = getRoomSharedGeometries();

  const layout = useMemo(
    () => generateRoomLayout(levelSeed, landedHouseNumber),
    [levelSeed, landedHouseNumber]
  );

  // Cached procedural textures per active theme (disposed cleanly when theme changes)
  const textures = useMemo(() => {
    const floorTex = createWoodPlankTexture(layout.theme.floorColor);
    const backWallTex = createWallpaperTexture(layout.theme.wallColor, 0.04);
    const sideWallTex = createWallpaperTexture(layout.theme.sideWallColor, 0.035);
    const brickTex = createBrickTexture(layout.theme.brickColor);
    const rugTex = createRugTexture(layout.theme.rugOuterColor, layout.theme.rugInnerColor);
    const windowTex = createNightWindowTexture();
    return { floorTex, backWallTex, sideWallTex, brickTex, rugTex, windowTex };
  }, [layout.theme]);

  useEffect(() => {
    return () => {
      textures.floorTex.dispose();
      textures.backWallTex.dispose();
      textures.sideWallTex.dispose();
      textures.brickTex.dispose();
      textures.rugTex.dispose();
      textures.windowTex.dispose();
    };
  }, [textures]);

  const santaRef = useRef<THREE.Group>(null);
  const posRef = useRef({ x: layout.spawn.x, z: layout.spawn.z });
  const rotYRef = useRef(layout.spawn.rotationY);
  const keysRef = useRef<Record<string, boolean>>({});
  const walkPhaseRef = useRef(0);
  const walkAmpRef = useRef(0);
  const lastPromptRef = useRef<RoomPrompt>(null);
  const fireLightRef = useRef<THREE.PointLight>(null);
  const flameMainRef = useRef<THREE.Mesh>(null);
  const flameLeftRef = useRef<THREE.Mesh>(null);
  const flameRightRef = useRef<THREE.Mesh>(null);
  const layoutRef = useRef(layout);
  layoutRef.current = layout;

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

      if (e.code === 'KeyE') {
        if (e.repeat) return;
        const store = useGameStore.getState();
        if (store.phase !== 'playing' || store.isPaused || store.deliveryState !== 'insideRoom') {
          return;
        }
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
    const store = useGameStore.getState();
    if (store.isPaused) return;
    const delta = Math.min(rawDelta, 0.05);
    const currLayout = layoutRef.current;
    const keys = keysRef.current;
    const t = clock.getElapsedTime();

    // Gentle fireplace warmth & flickering flames (no bloom)
    if (fireLightRef.current) {
      fireLightRef.current.intensity = 10 + Math.sin(t * 7.2) * 1.1 + Math.cos(t * 4.1) * 0.8;
    }
    if (flameMainRef.current) {
      flameMainRef.current.scale.set(
        0.22 + Math.sin(t * 6.5) * 0.02,
        0.52 + Math.sin(t * 8.2) * 0.07,
        0.2
      );
    }
    if (flameLeftRef.current) {
      flameLeftRef.current.scale.set(0.16, 0.38 + Math.cos(t * 7.4) * 0.06, 0.16);
    }
    if (flameRightRef.current) {
      flameRightRef.current.scale.set(0.15, 0.34 + Math.sin(t * 9.0 + 1.2) * 0.05, 0.15);
    }

    const keyX =
      (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
    const keyZ =
      (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
    const inputX = Math.abs(touchInputRef.x) > 0.01 ? touchInputRef.x : keyX;
    // Joystick up (+Y) walks toward the back wall (-Z)
    const inputZ = Math.abs(touchInputRef.y) > 0.01 ? -touchInputRef.y : keyZ;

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

      {/* Warm, even lighting with soft shadows (no bloom/glow) */}
      <ambientLight intensity={theme.ambientIntensity} color={theme.ambientColor} />
      <hemisphereLight args={['#fff0dc', '#594233', 0.85]} />
      <directionalLight
        position={[4, 10, 8]}
        intensity={0.9}
        color="#fff0d8"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-radius={4}
      />

      {/* Wooden plank floor */}
      <mesh
        geometry={geoms.unitPlane}
        scale={[width, depth, 1]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <meshStandardMaterial map={textures.floorTex} roughness={0.68} />
      </mesh>

      {/* Woven festive area rug */}
      <mesh
        geometry={geoms.unitPlane}
        position={[theme.rugX, 0.02, theme.rugZ]}
        scale={[theme.rugWidth, theme.rugDepth, 1]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <meshStandardMaterial map={textures.rugTex} roughness={0.95} />
      </mesh>

      {/* Subtle wallpapered Back & Side Walls */}
      <mesh
        geometry={geoms.unitBox}
        position={[0, wallHeight * 0.5, -depth * 0.5]}
        scale={[width + 0.3, wallHeight, 0.28]}
        receiveShadow
      >
        <meshStandardMaterial map={textures.backWallTex} roughness={0.92} />
      </mesh>
      <mesh
        geometry={geoms.unitBox}
        position={[-width * 0.5, wallHeight * 0.5, 0]}
        scale={[0.28, wallHeight, depth + 0.3]}
        receiveShadow
      >
        <meshStandardMaterial map={textures.sideWallTex} roughness={0.92} />
      </mesh>
      <mesh
        geometry={geoms.unitBox}
        position={[width * 0.5, wallHeight * 0.5, 0]}
        scale={[0.28, wallHeight, depth + 0.3]}
        receiveShadow
      >
        <meshStandardMaterial map={textures.sideWallTex} roughness={0.92} />
      </mesh>

      {/* Skirting boards with subtle top lip */}
      <mesh geometry={geoms.unitBox} position={[0, 0.2, -depth * 0.5 + 0.16]} scale={[width, 0.4, 0.08]}>
        <meshStandardMaterial color={theme.baseboardColor} roughness={0.78} />
      </mesh>
      <mesh geometry={geoms.unitBox} position={[0, 0.42, -depth * 0.5 + 0.18]} scale={[width, 0.05, 0.1]}>
        <meshStandardMaterial color={theme.baseboardColor} roughness={0.7} />
      </mesh>
      <mesh geometry={geoms.unitBox} position={[-width * 0.5 + 0.16, 0.2, 0]} scale={[0.08, 0.4, depth]}>
        <meshStandardMaterial color={theme.baseboardColor} roughness={0.78} />
      </mesh>
      <mesh geometry={geoms.unitBox} position={[width * 0.5 - 0.16, 0.2, 0]} scale={[0.08, 0.4, depth]}>
        <meshStandardMaterial color={theme.baseboardColor} roughness={0.78} />
      </mesh>

      {/* Framed windows with curtains showing the snowy winter night */}
      <NightWindow
        position={[3.0, 2.55, -depth * 0.5 + 0.16]}
        windowTex={textures.windowTex}
        curtainColor={theme.stockingColors[0]}
        frameColor={theme.baseboardColor}
      />
      <NightWindow
        position={[-width * 0.5 + 0.16, 2.55, 1.35]}
        rotationY={Math.PI / 2}
        windowTex={textures.windowTex}
        curtainColor={theme.stockingColors[1]}
        frameColor={theme.baseboardColor}
      />

      {/* Template wall decorations */}
      {decor.map((d) => (
        <WallDecorMesh key={d.id} item={d} />
      ))}

      {/* === BRICK / STONE FIREPLACE (fixed entry/exit point) === */}
      <group position={[fireplace.x, 0, fireplace.z]} name="fireplace">
        {/* Bevelled stone hearth */}
        <mesh
          geometry={geoms.bevelBox}
          position={[0, 0.1, 0.35]}
          scale={[fireplace.width + 0.45, 0.2, fireplace.depth + 0.65]}
          receiveShadow
        >
          <meshStandardMaterial color="#878480" roughness={0.92} />
        </mesh>
        {/* Brick-textured chimney breast */}
        <mesh
          geometry={geoms.bevelBox}
          position={[0, 2.25, -0.05]}
          scale={[fireplace.width, 4.5, fireplace.depth]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial map={textures.brickTex} roughness={0.92} />
        </mesh>
        {/* Dark firebox opening */}
        <mesh
          geometry={geoms.unitBox}
          position={[0, 0.85, fireplace.depth * 0.5 - 0.02]}
          scale={[1.65, 1.35, 0.18]}
        >
          <meshStandardMaterial color="#231c19" roughness={0.96} />
        </mesh>
        {/* Rounded firewood logs */}
        <mesh
          geometry={geoms.unitCylinder}
          position={[-0.12, 0.32, fireplace.depth * 0.5 + 0.08]}
          rotation={[0, 0.2, Math.PI / 2]}
          scale={[0.1, 0.92, 0.1]}
        >
          <meshStandardMaterial color="#472d1c" roughness={0.9} />
        </mesh>
        <mesh
          geometry={geoms.unitCylinder}
          position={[0.14, 0.34, fireplace.depth * 0.5 + 0.06]}
          rotation={[0, -0.3, Math.PI / 2]}
          scale={[0.095, 0.84, 0.095]}
        >
          <meshStandardMaterial color="#3a2315" roughness={0.9} />
        </mesh>

        {/* Gently animated flames (warm flat colours, zero bloom) */}
        <mesh
          ref={flameMainRef}
          geometry={geoms.unitCone}
          position={[0, 0.62, fireplace.depth * 0.5 + 0.08]}
          scale={[0.22, 0.52, 0.2]}
        >
          <meshBasicMaterial color="#ff9d42" />
        </mesh>
        <mesh
          ref={flameLeftRef}
          geometry={geoms.unitCone}
          position={[-0.18, 0.54, fireplace.depth * 0.5 + 0.1]}
          scale={[0.16, 0.38, 0.16]}
        >
          <meshBasicMaterial color="#f57c33" />
        </mesh>
        <mesh
          ref={flameRightRef}
          geometry={geoms.unitCone}
          position={[0.16, 0.53, fireplace.depth * 0.5 + 0.11]}
          scale={[0.15, 0.34, 0.15]}
        >
          <meshBasicMaterial color="#ffd166" />
        </mesh>

        {/* Bevelled wooden mantel shelf + candles */}
        <mesh
          geometry={geoms.bevelBox}
          position={[0, 1.88, 0.18]}
          scale={[fireplace.width + 0.38, 0.2, fireplace.depth + 0.34]}
          castShadow
        >
          <meshStandardMaterial color={theme.mantelColor} roughness={0.62} />
        </mesh>
        {[-0.95, 0.95].map((cx) => (
          <group key={cx} position={[cx, 2.0, fireplace.depth * 0.5 + 0.18]}>
            <mesh geometry={geoms.unitCylinder} position={[0, 0.04, 0]} scale={[0.075, 0.08, 0.075]}>
              <meshStandardMaterial color="#c9a24b" metalness={0.55} roughness={0.32} />
            </mesh>
            <mesh geometry={geoms.unitCylinder} position={[0, 0.18, 0]} scale={[0.042, 0.24, 0.042]}>
              <meshStandardMaterial color="#f5efe2" roughness={0.78} />
            </mesh>
            <mesh geometry={geoms.unitCone} position={[0, 0.34, 0]} scale={[0.028, 0.08, 0.028]}>
              <meshBasicMaterial color="#ffcc66" />
            </mesh>
          </group>
        ))}

        {/* Shaped Christmas stockings with rounded foot & cream fur cuff */}
        {[-0.78, 0, 0.78].map((sx, idx) => (
          <group key={sx} position={[sx, 1.56, fireplace.depth * 0.5 + 0.22]}>
            <mesh geometry={geoms.bevelBox} scale={[0.2, 0.36, 0.09]}>
              <meshStandardMaterial color={theme.stockingColors[idx]} roughness={0.86} />
            </mesh>
            <mesh
              geometry={geoms.bevelBox}
              position={[0.08, -0.14, 0]}
              scale={[0.24, 0.14, 0.09]}
            >
              <meshStandardMaterial color={theme.stockingColors[idx]} roughness={0.86} />
            </mesh>
            <mesh geometry={geoms.bevelBox} position={[0, 0.19, 0.01]} scale={[0.24, 0.1, 0.11]}>
              <meshStandardMaterial color="#f2efe9" roughness={0.95} />
            </mesh>
          </group>
        ))}

        <pointLight
          ref={fireLightRef}
          position={[0, 1.1, fireplace.depth * 0.5 + 1.0]}
          color="#ffba6b"
          intensity={10}
          distance={12}
          decay={2}
        />
      </group>

      {/* === DECORATED CHRISTMAS TREE === */}
      <ChristmasTree
        layout={layout}
        placedGiftColor={giftPlacedInRoom ? activeGiftWrapColor : null}
        placedGiftRibbonColor={activeGiftRibbonColor}
        placedGiftShape={activeGiftShape}
      />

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
          holdingGiftRibbonColor={activeGiftRibbonColor}
          holdingGiftShape={activeGiftShape}
        />
      </group>
    </group>
  );
}
