import type {
  FurnitureKind,
  RoomTheme,
  WallDecorItem,
} from './roomConfig';

export interface TreeSpot {
  x: number;
  z: number;
  giftSpot: { x: number; y: number; z: number };
}

export interface FurnitureSlot {
  id: string;
  kind: FurnitureKind;
  x: number;
  z: number;
  width: number;
  depth: number;
  rotationY: number;
  required?: boolean;
}

export interface RoomTemplateData {
  theme: RoomTheme;
  upholsteryPalette: string[];
  woodPalette: string[];
  accentPalette: string[];
  decorOptions: WallDecorItem[][];
  minOptionalItems: number;
  maxOptionalItems: number;
}

/**
 * Valid Christmas tree positions — all well away from the fireplace at (-3.2, -3.75)
 * and clearly visible from the cutaway room camera.
 */
export const TREE_SPOTS: TreeSpot[] = [
  { x: 3.6, z: -2.4, giftSpot: { x: 2.15, y: 0.25, z: -1.45 } },
  { x: 3.85, z: -0.35, giftSpot: { x: 2.3, y: 0.25, z: -0.1 } },
  { x: 2.0, z: -2.65, giftSpot: { x: 1.8, y: 0.25, z: -1.05 } },
  { x: 3.6, z: 2.05, giftSpot: { x: 2.2, y: 0.25, z: 1.45 } },
  { x: 1.35, z: 2.35, giftSpot: { x: 1.35, y: 0.25, z: 0.85 } },
];

/**
 * Data-driven furniture candidate slots (non-clipping inside [-6..6] x [-4.5..4.5]).
 * Overlapping slots against the fireplace or chosen tree are filtered out at generation time.
 */
export const FURNITURE_SLOTS: FurnitureSlot[] = [
  // Sofas
  { id: 'sofa-front-left', kind: 'sofa', x: -2.4, z: 2.8, width: 3.1, depth: 1.15, rotationY: Math.PI },
  { id: 'sofa-front-center', kind: 'sofa', x: 0.0, z: 2.95, width: 3.1, depth: 1.15, rotationY: Math.PI },
  { id: 'sofa-right-wall', kind: 'sofa', x: 4.95, z: -0.2, width: 1.15, depth: 2.9, rotationY: -Math.PI / 2 },

  // Coffee tables
  { id: 'table-center', kind: 'coffeeTable', x: -0.2, z: 0.9, width: 2.1, depth: 1.05, rotationY: 0 },
  { id: 'table-left', kind: 'coffeeTable', x: -2.25, z: 0.95, width: 1.9, depth: 1.0, rotationY: 0 },
  { id: 'table-right', kind: 'coffeeTable', x: 1.55, z: 0.65, width: 1.8, depth: 0.95, rotationY: 0 },

  // Bookshelves (flush against left / back / right walls)
  { id: 'shelf-left-mid', kind: 'bookshelf', x: -5.3, z: 0.85, width: 0.95, depth: 2.3, rotationY: Math.PI / 2 },
  { id: 'shelf-left-front', kind: 'bookshelf', x: -5.3, z: 2.7, width: 0.95, depth: 2.0, rotationY: Math.PI / 2 },
  { id: 'shelf-back-center', kind: 'bookshelf', x: 0.25, z: -3.85, width: 2.1, depth: 0.9, rotationY: 0 },
  { id: 'shelf-right-back', kind: 'bookshelf', x: 5.3, z: -2.1, width: 0.95, depth: 2.1, rotationY: -Math.PI / 2 },

  // Armchairs
  { id: 'chair-front-right', kind: 'armchair', x: 4.5, z: 1.65, width: 1.35, depth: 1.35, rotationY: -Math.PI * 0.72 },
  { id: 'chair-mid-left', kind: 'armchair', x: -4.2, z: 0.2, width: 1.3, depth: 1.3, rotationY: Math.PI * 0.35 },
  { id: 'chair-back-center', kind: 'armchair', x: 0.7, z: -2.35, width: 1.3, depth: 1.3, rotationY: -Math.PI * 0.15 },

  // Side tables & ottomans
  { id: 'sidetable-left', kind: 'sideTable', x: -4.65, z: 2.85, width: 0.82, depth: 0.82, rotationY: 0 },
  { id: 'sidetable-right', kind: 'sideTable', x: 4.9, z: 3.15, width: 0.82, depth: 0.82, rotationY: 0 },
  { id: 'ottoman-center', kind: 'ottoman', x: -0.6, z: -0.55, width: 1.2, depth: 0.8, rotationY: 0 },
  { id: 'ottoman-right', kind: 'ottoman', x: 2.35, z: 1.75, width: 1.15, depth: 0.8, rotationY: 0 },
];

// Soft festive palette: cranberry (#9e4752), forest green (#355e4b), mustard (#c9a24b), teal (#3b767d), cream (#e8e0cf)
export const ROOM_TEMPLATES: RoomTemplateData[] = [
  {
    theme: {
      id: 'cranberry-cream',
      name: 'Cranberry & Cream',
      backgroundColor: '#26202a',
      wallColor: '#e8e0cf',
      sideWallColor: '#dfd5c3',
      floorColor: '#825b3d',
      baseboardColor: '#5c3f2b',
      rugOuterColor: '#9e4752',
      rugInnerColor: '#833a44',
      rugX: -0.2,
      rugZ: 0.5,
      rugWidth: 6.4,
      rugDepth: 4.4,
      brickColor: '#94524c',
      mantelColor: '#5e3d28',
      treeSkirtColor: '#9e4752',
      treeTiers: ['#2b5241', '#355e4b', '#3f6d57'],
      ornamentColors: ['#9e4752', '#c9a24b', '#3b767d', '#e8e0cf'],
      ambientColor: '#fff0d9',
      ambientIntensity: 0.68,
      stockingColors: ['#9e4752', '#355e4b', '#e8e0cf'],
    },
    upholsteryPalette: ['#9e4752', '#355e4b', '#7d3b44'],
    woodPalette: ['#6f4b32', '#5e3f29', '#7d5639'],
    accentPalette: ['#e8e0cf', '#c9a24b', '#d9ceb9'],
    minOptionalItems: 3,
    maxOptionalItems: 5,
    decorOptions: [
      [
        { id: 'wreath-1', kind: 'wreath', x: 0.25, y: 2.95, z: -4.3, rotationY: 0, color: '#355e4b', accentColor: '#9e4752' },
        { id: 'painting-1', kind: 'painting', x: 5.82, y: 2.65, z: 0.4, rotationY: -Math.PI / 2, color: '#5e3f2b', accentColor: '#3b767d' },
      ],
      [
        { id: 'garland-1', kind: 'garland', x: 0.5, y: 3.4, z: -4.32, rotationY: 0, color: '#355e4b', accentColor: '#c9a24b' },
        { id: 'star-1', kind: 'starDecor', x: -5.82, y: 2.8, z: -0.2, rotationY: Math.PI / 2, color: '#c9a24b', accentColor: '#e8e0cf' },
      ],
    ],
  },
  {
    theme: {
      id: 'teal-birch',
      name: 'Teal & Birch',
      backgroundColor: '#1f2830',
      wallColor: '#d7e2e4',
      sideWallColor: '#cad8db',
      floorColor: '#9f8669',
      baseboardColor: '#e8e0cf',
      rugOuterColor: '#3b767d',
      rugInnerColor: '#2f5f66',
      rugX: 0.2,
      rugZ: 0.4,
      rugWidth: 6.0,
      rugDepth: 4.1,
      brickColor: '#7a7b82',
      mantelColor: '#7d6248',
      treeSkirtColor: '#e8e0cf',
      treeTiers: ['#265352', '#2f6563', '#3b767d'],
      ornamentColors: ['#c9a24b', '#e8e0cf', '#9e4752', '#3b767d'],
      ambientColor: '#fff3e2',
      ambientIntensity: 0.7,
      stockingColors: ['#3b767d', '#e8e0cf', '#c9a24b'],
    },
    upholsteryPalette: ['#3b767d', '#c9a24b', '#355e4b'],
    woodPalette: ['#967653', '#826342', '#a88965'],
    accentPalette: ['#e8e0cf', '#c9a24b', '#b8cfd3'],
    minOptionalItems: 3,
    maxOptionalItems: 5,
    decorOptions: [
      [
        { id: 'garland-2', kind: 'garland', x: 0.4, y: 3.35, z: -4.32, rotationY: 0, color: '#355e4b', accentColor: '#e8e0cf' },
        { id: 'painting-2', kind: 'painting', x: -5.82, y: 2.65, z: -0.6, rotationY: Math.PI / 2, color: '#7d6248', accentColor: '#3b767d' },
      ],
      [
        { id: 'star-2', kind: 'starDecor', x: 0.3, y: 2.95, z: -4.3, rotationY: 0, color: '#c9a24b', accentColor: '#e8e0cf' },
        { id: 'wreath-2', kind: 'wreath', x: 5.82, y: 2.8, z: 0.2, rotationY: -Math.PI / 2, color: '#355e4b', accentColor: '#c9a24b' },
      ],
    ],
  },
  {
    theme: {
      id: 'forest-mustard',
      name: 'Forest & Mustard',
      backgroundColor: '#25211b',
      wallColor: '#ebe1c8',
      sideWallColor: '#dfd3b5',
      floorColor: '#6d4a30',
      baseboardColor: '#4c321f',
      rugOuterColor: '#355e4b',
      rugInnerColor: '#2a4d3d',
      rugX: -0.1,
      rugZ: 0.6,
      rugWidth: 6.2,
      rugDepth: 4.3,
      brickColor: '#915743',
      mantelColor: '#54351f',
      treeSkirtColor: '#c9a24b',
      treeTiers: ['#264b3b', '#355e4b', '#3f6e58'],
      ornamentColors: ['#c9a24b', '#9e4752', '#e8e0cf', '#3b767d'],
      ambientColor: '#ffeed4',
      ambientIntensity: 0.68,
      stockingColors: ['#c9a24b', '#9e4752', '#355e4b'],
    },
    upholsteryPalette: ['#355e4b', '#9e4752', '#b88f3b'],
    woodPalette: ['#633f26', '#744b2e', '#52341f'],
    accentPalette: ['#c9a24b', '#e8e0cf', '#9e4752'],
    minOptionalItems: 3,
    maxOptionalItems: 5,
    decorOptions: [
      [
        { id: 'star-3', kind: 'starDecor', x: 0.3, y: 3.05, z: -4.3, rotationY: 0, color: '#c9a24b', accentColor: '#e8e0cf' },
        { id: 'painting-3', kind: 'painting', x: 5.82, y: 2.65, z: -0.3, rotationY: -Math.PI / 2, color: '#54351f', accentColor: '#c9a24b' },
      ],
      [
        { id: 'wreath-3', kind: 'wreath', x: 0.2, y: 2.95, z: -4.3, rotationY: 0, color: '#355e4b', accentColor: '#c9a24b' },
        { id: 'garland-3', kind: 'garland', x: -5.82, y: 3.25, z: 0.2, rotationY: Math.PI / 2, color: '#355e4b', accentColor: '#c9a24b' },
      ],
    ],
  },
  {
    theme: {
      id: 'cream-spruce',
      name: 'Cream & Spruce',
      backgroundColor: '#23232c',
      wallColor: '#e4ddd6',
      sideWallColor: '#d9d0c7',
      floorColor: '#735342',
      baseboardColor: '#4f382c',
      rugOuterColor: '#9e4752',
      rugInnerColor: '#3b767d',
      rugX: 0.0,
      rugZ: 0.45,
      rugWidth: 6.1,
      rugDepth: 4.2,
      brickColor: '#825f58',
      mantelColor: '#573d30',
      treeSkirtColor: '#3b767d',
      treeTiers: ['#285249', '#355e4b', '#3f6e62'],
      ornamentColors: ['#e8e0cf', '#c9a24b', '#9e4752', '#3b767d'],
      ambientColor: '#fff0dc',
      ambientIntensity: 0.7,
      stockingColors: ['#9e4752', '#c9a24b', '#3b767d'],
    },
    upholsteryPalette: ['#3b767d', '#9e4752', '#355e4b'],
    woodPalette: ['#6a4a38', '#7c5743', '#54392b'],
    accentPalette: ['#e8e0cf', '#c9a24b', '#9e4752'],
    minOptionalItems: 3,
    maxOptionalItems: 5,
    decorOptions: [
      [
        { id: 'painting-4', kind: 'painting', x: 0.25, y: 2.85, z: -4.32, rotationY: 0, color: '#573d30', accentColor: '#9e4752' },
        { id: 'wreath-4', kind: 'wreath', x: -5.82, y: 2.75, z: 0.1, rotationY: Math.PI / 2, color: '#355e4b', accentColor: '#9e4752' },
      ],
      [
        { id: 'garland-4', kind: 'garland', x: 0.35, y: 3.35, z: -4.32, rotationY: 0, color: '#355e4b', accentColor: '#e8e0cf' },
        { id: 'star-4', kind: 'starDecor', x: 5.82, y: 2.85, z: 0.3, rotationY: -Math.PI / 2, color: '#c9a24b', accentColor: '#e8e0cf' },
      ],
    ],
  },
];
