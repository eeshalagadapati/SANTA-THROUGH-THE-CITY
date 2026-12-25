import { generateRoomLayout, isRoomReachable } from '../src/config/roomGenerator';
import type { RoomObstacle } from '../src/config/roomConfig';

function insideWalls(obs: RoomObstacle, w: number, d: number): boolean {
  return (
    obs.x - obs.width * 0.5 >= -w * 0.5 &&
    obs.x + obs.width * 0.5 <= w * 0.5 &&
    obs.z - obs.depth * 0.5 >= -d * 0.5 &&
    obs.z + obs.depth * 0.5 <= d * 0.5
  );
}

function overlaps(a: RoomObstacle, b: RoomObstacle): boolean {
  return (
    Math.abs(a.x - b.x) < (a.width + b.width) * 0.5 &&
    Math.abs(a.z - b.z) < (a.depth + b.depth) * 0.5
  );
}

const SEED_COUNT = 100;
const HOUSES_PER_RUN = 5;

const templateCounts: Record<string, number> = {};
const treeSpotsSeen = new Set<string>();
let fallbackCount = 0;
let failures = 0;

for (let seed = 1; seed <= SEED_COUNT; seed++) {
  const templatesInRun = new Set<string>();

  for (let houseNum = 1; houseNum <= HOUSES_PER_RUN; houseNum++) {
    const layout = generateRoomLayout(seed * 7919, houseNum);
    const repeat = generateRoomLayout(seed * 7919, houseNum);

    if (layout.seedUsed !== repeat.seedUsed || layout.templateId !== repeat.templateId) {
      console.error(`Determinism failure for seed=${seed}, house=${houseNum}`);
      failures++;
    }

    if (!isRoomReachable(layout)) {
      console.error(`Unreachable tree for seed=${seed}, house=${houseNum}, fallback=${layout.usedFallback}`);
      failures++;
    }

    if (layout.usedFallback) fallbackCount++;

    templateCounts[layout.templateId] = (templateCounts[layout.templateId] ?? 0) + 1;
    templatesInRun.add(layout.templateId);
    treeSpotsSeen.add(`${layout.tree.x.toFixed(2)},${layout.tree.z.toFixed(2)}`);

    // Tree must not be right next to fireplace
    const fpDist = Math.hypot(
      layout.tree.x - layout.fireplace.x,
      layout.tree.z - layout.fireplace.z
    );
    if (fpDist < 4.5) {
      console.error(`Tree too close to fireplace (${fpDist.toFixed(2)}) for seed=${seed}, house=${houseNum}`);
      failures++;
    }

    for (const item of layout.furniture) {
      if (!insideWalls(item, layout.width, layout.depth)) {
        console.error(`Furniture ${item.id} outside walls for seed=${seed}, house=${houseNum}`);
        failures++;
      }
      if (overlaps(item, layout.fireplace)) {
        console.error(`Furniture ${item.id} overlaps fireplace for seed=${seed}, house=${houseNum}`);
        failures++;
      }
      if (overlaps(item, layout.tree)) {
        console.error(`Furniture ${item.id} overlaps tree for seed=${seed}, house=${houseNum}`);
        failures++;
      }
    }
  }

  if (templatesInRun.size < 2) {
    console.error(`No template variety in run seed=${seed}`);
    failures++;
  }
}

console.log(
  JSON.stringify(
    {
      seedsTested: SEED_COUNT,
      roomsGenerated: SEED_COUNT * HOUSES_PER_RUN,
      fallbackCount,
      failures,
      distinctTreeSpots: treeSpotsSeen.size,
      templateCounts,
    },
    null,
    2
  )
);

if (failures > 0) {
  process.exit(1);
}
