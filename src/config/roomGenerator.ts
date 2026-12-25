import {
  ROOM_LAYOUT,
  type FurnitureItem,
  type RoomLayoutConfig,
  type RoomObstacle,
} from './roomConfig';
import {
  FURNITURE_SLOTS,
  ROOM_TEMPLATES,
  TREE_SPOTS,
} from './roomTemplates';

/**
 * Deterministic Mulberry32 PRNG seeded from an integer.
 */
export function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function boxesOverlap(a: RoomObstacle, b: RoomObstacle, pad = 0): boolean {
  return (
    Math.abs(a.x - b.x) < (a.width + b.width) * 0.5 + pad &&
    Math.abs(a.z - b.z) < (a.depth + b.depth) * 0.5 + pad
  );
}

function isInsideRoomWalls(obs: RoomObstacle, width: number, depth: number, margin = 0.05): boolean {
  return (
    obs.x - obs.width * 0.5 >= -width * 0.5 + margin &&
    obs.x + obs.width * 0.5 <= width * 0.5 - margin &&
    obs.z - obs.depth * 0.5 >= -depth * 0.5 + margin &&
    obs.z + obs.depth * 0.5 <= depth * 0.5 - margin
  );
}

function isCellBlocked(
  px: number,
  pz: number,
  layout: RoomLayoutConfig,
  clearance: number
): boolean {
  const halfW = layout.width * 0.5 - clearance;
  const halfD = layout.depth * 0.5 - clearance;
  if (px < -halfW || px > halfW || pz < -halfD || pz > halfD) return true;

  const obstacles: RoomObstacle[] = [layout.fireplace, layout.tree, ...layout.furniture];
  for (let i = 0; i < obstacles.length; i++) {
    const obs = obstacles[i];
    const hw = obs.width * 0.5 + clearance;
    const hd = obs.depth * 0.5 + clearance;
    if (px > obs.x - hw && px < obs.x + hw && pz > obs.z - hd && pz < obs.z + hd) {
      return true;
    }
  }
  return false;
}

/**
 * Verifies on a discrete grid (BFS) that a path wide enough for Santa exists
 * from the fireplace spawn point to a walkable spot adjacent to the tree's gift spot.
 */
export function isRoomReachable(layout: RoomLayoutConfig): boolean {
  const cellSize = 0.4;
  const cols = Math.floor(layout.width / cellSize);
  const rows = Math.floor(layout.depth / cellSize);
  const halfW = layout.width * 0.5;
  const halfD = layout.depth * 0.5;
  const clearance = layout.playerRadius;

  const toGrid = (x: number, z: number) => ({
    c: Math.max(0, Math.min(cols - 1, Math.floor((x + halfW) / cellSize))),
    r: Math.max(0, Math.min(rows - 1, Math.floor((z + halfD) / cellSize))),
  });

  const toWorld = (c: number, r: number) => ({
    x: -halfW + (c + 0.5) * cellSize,
    z: -halfD + (r + 0.5) * cellSize,
  });

  const start = toGrid(layout.spawn.x, layout.spawn.z);
  const startWorld = toWorld(start.c, start.r);
  if (isCellBlocked(startWorld.x, startWorld.z, layout, clearance)) {
    return false;
  }

  const blocked = new Uint8Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const w = toWorld(c, r);
      if (isCellBlocked(w.x, w.z, layout, clearance)) {
        blocked[r * cols + c] = 1;
      }
    }
  }

  const visited = new Uint8Array(cols * rows);
  const queue: number[] = [];
  const startIdx = start.r * cols + start.c;
  visited[startIdx] = 1;
  queue.push(startIdx);

  const giftX = layout.tree.giftSpot.x;
  const giftZ = layout.tree.giftSpot.z;
  const treeX = layout.tree.x;
  const treeZ = layout.tree.z;
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  let head = 0;
  while (head < queue.length) {
    const idx = queue[head++];
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    const w = toWorld(c, r);

    // Reachable when Santa can stand right by the gift spot within tree interact radius
    const distGift = Math.hypot(w.x - giftX, w.z - giftZ);
    const distTree = Math.hypot(w.x - treeX, w.z - treeZ);
    if (distGift <= 1.25 && distTree <= layout.tree.interactRadius) {
      return true;
    }

    for (let d = 0; d < 4; d++) {
      const nc = c + dirs[d][0];
      const nr = r + dirs[d][1];
      if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
      const nIdx = nr * cols + nc;
      if (visited[nIdx] || blocked[nIdx]) continue;
      visited[nIdx] = 1;
      queue.push(nIdx);
    }
  }

  return false;
}

const MAX_ATTEMPTS = 10;

/**
 * Generates a deterministic, varied, BFS-verified house interior from
 * (levelSeed, houseNumber). Falls back to the safe default layout after 10 failures.
 */
export function generateRoomLayout(
  levelSeed: number,
  houseNumber: number,
  debugOffset = 0
): RoomLayoutConfig {
  const baseSeed = (levelSeed * 2654435761 + houseNumber * 1013904223 + debugOffset * 97531) >>> 0;
  const rng = createSeededRandom(baseSeed);

  const width = ROOM_LAYOUT.width;
  const depth = ROOM_LAYOUT.depth;
  const fireplace = ROOM_LAYOUT.fireplace;
  const spawn = ROOM_LAYOUT.spawn;

  // Pick one of the 4 templates deterministically (offset ensures consecutive houses vary)
  const templateIndex = (Math.floor(rng() * ROOM_TEMPLATES.length) + houseNumber) % ROOM_TEMPLATES.length;
  const template = ROOM_TEMPLATES[templateIndex];

  // Fireplace clearance zone so furniture never blocks Santa exiting/entering the hearth
  const fireplaceKeepout: RoomObstacle = {
    id: 'fireplace-keepout',
    x: fireplace.x,
    z: fireplace.z + 1.1,
    width: fireplace.width + 1.4,
    depth: fireplace.depth + 2.2,
  };

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const attemptRng = createSeededRandom((baseSeed + attempt * 7919) >>> 0);

    // Choose a valid tree spot well away from the fireplace
    const spot = TREE_SPOTS[Math.floor(attemptRng() * TREE_SPOTS.length)];
    const tree = {
      id: 'christmas-tree',
      x: spot.x,
      z: spot.z,
      width: 2.2,
      depth: 2.2,
      interactRadius: 2.75,
      giftSpot: { ...spot.giftSpot },
    };

    // Keep gift spot clear so Santa can stand right beside the gift
    const giftKeepout: RoomObstacle = {
      id: 'gift-keepout',
      x: spot.giftSpot.x,
      z: spot.giftSpot.z,
      width: 1.4,
      depth: 1.4,
    };

    // Shuffle candidate furniture slots
    const slots = [...FURNITURE_SLOTS];
    for (let i = slots.length - 1; i > 0; i--) {
      const j = Math.floor(attemptRng() * (i + 1));
      [slots[i], slots[j]] = [slots[j], slots[i]];
    }

    const desiredCount =
      template.minOptionalItems +
      Math.floor(
        attemptRng() * (template.maxOptionalItems - template.minOptionalItems + 1)
      );

    const placed: FurnitureItem[] = [];
    const kindCounts: Record<string, number> = {};
    const maxPerKind: Record<string, number> = {
      sofa: 1,
      coffeeTable: 1,
      bookshelf: 1,
      armchair: 1,
      sideTable: 1,
      ottoman: 1,
    };

    for (let i = 0; i < slots.length && placed.length < desiredCount; i++) {
      const slot = slots[i];
      const count = kindCounts[slot.kind] ?? 0;
      if (count >= (maxPerKind[slot.kind] ?? 1)) continue;

      if (!isInsideRoomWalls(slot, width, depth, 0.05)) continue;
      if (boxesOverlap(slot, fireplaceKeepout, 0.15)) continue;
      if (boxesOverlap(slot, tree, 0.55)) continue;
      if (boxesOverlap(slot, giftKeepout, 0.3)) continue;

      // Ensure clear separation between furniture items
      let overlapsOther = false;
      for (let j = 0; j < placed.length; j++) {
        if (boxesOverlap(slot, placed[j], 0.55)) {
          overlapsOther = true;
          break;
        }
      }
      if (overlapsOther) continue;

      const isWood = slot.kind === 'coffeeTable' || slot.kind === 'bookshelf' || slot.kind === 'sideTable';
      const palette = isWood ? template.woodPalette : template.upholsteryPalette;
      const color = palette[Math.floor(attemptRng() * palette.length)];
      const accentColor =
        template.accentPalette[Math.floor(attemptRng() * template.accentPalette.length)];

      placed.push({
        id: slot.id,
        kind: slot.kind,
        x: slot.x,
        z: slot.z,
        width: slot.width,
        depth: slot.depth,
        rotationY: slot.rotationY,
        color,
        accentColor,
      });
      kindCounts[slot.kind] = count + 1;
    }

    const decor =
      template.decorOptions[Math.floor(attemptRng() * template.decorOptions.length)];

    const candidate: RoomLayoutConfig = {
      templateId: template.theme.id,
      seedUsed: baseSeed + attempt * 7919,
      usedFallback: false,
      width,
      depth,
      wallHeight: ROOM_LAYOUT.wallHeight,
      playerRadius: ROOM_LAYOUT.playerRadius,
      walkSpeed: ROOM_LAYOUT.walkSpeed,
      spawn: { ...spawn },
      fireplace: { ...fireplace },
      tree,
      furniture: placed,
      decor,
      theme: { ...template.theme },
      camera: {
        position: [...ROOM_LAYOUT.camera.position],
        lookAt: [...ROOM_LAYOUT.camera.lookAt],
      },
    };

    if (isRoomReachable(candidate)) {
      return candidate;
    }
  }

  // Safe default fallback layout if all 10 attempts fail reachability
  return {
    ...ROOM_LAYOUT,
    templateId: template.theme.id,
    seedUsed: baseSeed,
    usedFallback: true,
    theme: { ...template.theme },
  };
}
