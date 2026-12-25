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

/**
 * 4 distinct cozy room templates (data only, separate from rendering).
 */
export const ROOM_TEMPLATES: RoomTemplateData[] = [
  {
    theme: {
      id: 'classic-crimson',
      name: 'Classic Crimson',
      backgroundColor: '#241712',
      wallColor: '#e6d3b8',
      sideWallColor: '#dcc6a8',
      floorColor: '#7a5133',
      baseboardColor: '#4f3320',
      rugOuterColor: '#7d2e2d',
      rugInnerColor: '#a8443e',
      rugX: -0.2,
      rugZ: 0.5,
      rugWidth: 6.4,
      rugDepth: 4.4,
      brickColor: '#8c4438',
      mantelColor: '#52321e',
      treeSkirtColor: '#a81d25',
      treeTiers: ['#1f6339', '#257342', '#2c844c'],
      ornamentColors: ['#ff5252', '#ffd54f', '#5bb8ff', '#fff5dc'],
      ambientColor: '#ffdcb0',
      ambientIntensity: 0.55,
      stockingColors: ['#c6282e', '#297a49', '#c6282e'],
    },
    upholsteryPalette: ['#6f2228', '#2d5742', '#7a3b2e'],
    woodPalette: ['#69442a', '#5a3a24', '#70492e'],
    accentPalette: ['#e8c48a', '#ffd26a', '#d9b574'],
    minOptionalItems: 3,
    maxOptionalItems: 5,
    decorOptions: [
      [
        { id: 'wreath-1', kind: 'wreath', x: 0.25, y: 2.95, z: -4.3, rotationY: 0, color: '#256b3c', accentColor: '#c9282e' },
        { id: 'painting-1', kind: 'painting', x: 5.82, y: 2.65, z: 0.4, rotationY: -Math.PI / 2, color: '#4f3320', accentColor: '#98c1e6' },
      ],
      [
        { id: 'garland-1', kind: 'garland', x: 0.5, y: 3.4, z: -4.32, rotationY: 0, color: '#226337', accentColor: '#ffd452' },
        { id: 'star-1', kind: 'starDecor', x: -5.82, y: 2.8, z: -0.2, rotationY: Math.PI / 2, color: '#ffd452', accentColor: '#fff1b8' },
      ],
    ],
  },
  {
    theme: {
      id: 'nordic-pine',
      name: 'Nordic Pine',
      backgroundColor: '#18212b',
      wallColor: '#cfdce3',
      sideWallColor: '#bcccd6',
      floorColor: '#9c8468',
      baseboardColor: '#e6edf2',
      rugOuterColor: '#2c4461',
      rugInnerColor: '#567294',
      rugX: 0.2,
      rugZ: 0.4,
      rugWidth: 6.0,
      rugDepth: 4.1,
      brickColor: '#6f737a',
      mantelColor: '#7e654b',
      treeSkirtColor: '#eaeff5',
      treeTiers: ['#1c524b', '#22665c', '#297a6e'],
      ornamentColors: ['#ffd873', '#8fd3ff', '#ffffff', '#ff7b7b'],
      ambientColor: '#ffebd1',
      ambientIntensity: 0.58,
      stockingColors: ['#315f94', '#f2f5fa', '#2d7a6c'],
    },
    upholsteryPalette: ['#304a66', '#b88835', '#426b6e'],
    woodPalette: ['#967653', '#826342', '#a88965'],
    accentPalette: ['#f0f4f8', '#ffd873', '#a6c8e8'],
    minOptionalItems: 3,
    maxOptionalItems: 5,
    decorOptions: [
      [
        { id: 'garland-2', kind: 'garland', x: 0.4, y: 3.35, z: -4.32, rotationY: 0, color: '#24665b', accentColor: '#f2f7ff' },
        { id: 'painting-2', kind: 'painting', x: -5.82, y: 2.65, z: -0.6, rotationY: Math.PI / 2, color: '#6b533b', accentColor: '#7ea8d6' },
      ],
      [
        { id: 'star-2', kind: 'starDecor', x: 0.3, y: 2.95, z: -4.3, rotationY: 0, color: '#ffe182', accentColor: '#fff8d6' },
        { id: 'wreath-2', kind: 'wreath', x: 5.82, y: 2.8, z: 0.2, rotationY: -Math.PI / 2, color: '#216156', accentColor: '#e8eff7' },
      ],
    ],
  },
  {
    theme: {
      id: 'hearthside-gold',
      name: 'Hearthside Gold',
      backgroundColor: '#261b10',
      wallColor: '#e8d8b2',
      sideWallColor: '#dcc799',
      floorColor: '#664026',
      baseboardColor: '#402615',
      rugOuterColor: '#23593e',
      rugInnerColor: '#357a57',
      rugX: -0.1,
      rugZ: 0.6,
      rugWidth: 6.2,
      rugDepth: 4.3,
      brickColor: '#915035',
      mantelColor: '#4a2c17',
      treeSkirtColor: '#d99e26',
      treeTiers: ['#1c5e31', '#23753d', '#2b8a49'],
      ornamentColors: ['#ffd84d', '#ff5c4d', '#fff4cf', '#6be09a'],
      ambientColor: '#ffe0a8',
      ambientIntensity: 0.56,
      stockingColors: ['#d99e26', '#9e242a', '#236b43'],
    },
    upholsteryPalette: ['#245c3f', '#82282d', '#9e6b24'],
    woodPalette: ['#5e3820', '#704426', '#4f2f1a'],
    accentPalette: ['#f2c864', '#f7e5b5', '#c99332'],
    minOptionalItems: 3,
    maxOptionalItems: 5,
    decorOptions: [
      [
        { id: 'star-3', kind: 'starDecor', x: 0.3, y: 3.05, z: -4.3, rotationY: 0, color: '#ffd24d', accentColor: '#fff6d1' },
        { id: 'painting-3', kind: 'painting', x: 5.82, y: 2.65, z: -0.3, rotationY: -Math.PI / 2, color: '#472b16', accentColor: '#e8ba6e' },
      ],
      [
        { id: 'wreath-3', kind: 'wreath', x: 0.2, y: 2.95, z: -4.3, rotationY: 0, color: '#216638', accentColor: '#e5a92a' },
        { id: 'garland-3', kind: 'garland', x: -5.82, y: 3.25, z: 0.2, rotationY: Math.PI / 2, color: '#216638', accentColor: '#ffd452' },
      ],
    ],
  },
  {
    theme: {
      id: 'winter-plum',
      name: 'Winter Plum',
      backgroundColor: '#1f1826',
      wallColor: '#ddd2e0',
      sideWallColor: '#cfc0d4',
      floorColor: '#593b32',
      baseboardColor: '#3a2620',
      rugOuterColor: '#583063',
      rugInnerColor: '#824d8f',
      rugX: 0.0,
      rugZ: 0.45,
      rugWidth: 6.1,
      rugDepth: 4.2,
      brickColor: '#754848',
      mantelColor: '#452b27',
      treeSkirtColor: '#693478',
      treeTiers: ['#1c5742', '#236e53', '#2b8262'],
      ornamentColors: ['#e0a6ff', '#ffd86b', '#fff3e6', '#72c9ff'],
      ambientColor: '#ffe0c4',
      ambientIntensity: 0.56,
      stockingColors: ['#7d3c8f', '#d9a441', '#2d7a5e'],
    },
    upholsteryPalette: ['#52325c', '#296361', '#7a3c4a'],
    woodPalette: ['#634237', '#754e41', '#4d332a'],
    accentPalette: ['#e8c682', '#d7b5e3', '#f2e8f5'],
    minOptionalItems: 3,
    maxOptionalItems: 5,
    decorOptions: [
      [
        { id: 'painting-4', kind: 'painting', x: 0.25, y: 2.85, z: -4.32, rotationY: 0, color: '#452b27', accentColor: '#c9a3d9' },
        { id: 'wreath-4', kind: 'wreath', x: -5.82, y: 2.75, z: 0.1, rotationY: Math.PI / 2, color: '#21634c', accentColor: '#d4a348' },
      ],
      [
        { id: 'garland-4', kind: 'garland', x: 0.35, y: 3.35, z: -4.32, rotationY: 0, color: '#21634c', accentColor: '#e5b8ff' },
        { id: 'star-4', kind: 'starDecor', x: 5.82, y: 2.85, z: 0.3, rotationY: -Math.PI / 2, color: '#ffd86b', accentColor: '#fff5cc' },
      ],
    ],
  },
];
