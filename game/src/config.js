// Embergrid Tactics — board geometry, terrain rules and unit classes.
// One job: every number the rest of the game tunes by lives here.

export const VIEW = { w: 1280, h: 720 };
export const BOARD = { cols: 12, rows: 9, tile: 64, x: 24, y: 108 };
export const PANEL = { x: 812, y: 108, w: 444, h: 576 };
export const TOPBAR = { h: 96 };

export const COLS = 'ABCDEFGHIJKL';

// Terrain: move cost to enter, defence bonus, hit penalty for a defender
// standing in it. Infinity cost means nobody may enter.
export const TERRAIN = {
  '.': { name: 'Plain', cost: 1, defence: 0, cover: 0, fill: '#7fa653', edge: '#6b8f44', note: 'Open ground. No bonus.' },
  F: { name: 'Forest', cost: 2, defence: 2, cover: 20, fill: '#3e6b34', edge: '#2f5527', note: 'Cover: attackers -20% hit, +2 defence. Move cost 2.' },
  H: { name: 'Hill', cost: 2, defence: 1, cover: 0, fill: '#b09a5e', edge: '#947e49', note: 'High ground: +10% hit, ranged +1 range. Move cost 2.' },
  R: { name: 'Ruins', cost: 2, defence: 1, cover: 15, fill: '#9a8f7a', edge: '#7d7260', note: 'Broken walls: attackers -15% hit, +1 defence.' },
  '~': { name: 'River', cost: Infinity, defence: 0, cover: 0, fill: '#3d7ea6', edge: '#2f6484', note: 'Deep water. Impassable — use a bridge.' },
  '=': { name: 'Bridge', cost: 1, defence: 0, cover: 0, fill: '#a67c52', edge: '#85603c', note: 'A plank bridge over the river.' },
  '#': { name: 'Wall', cost: Infinity, defence: 0, cover: 0, fill: '#5d5d66', edge: '#45454d', note: 'Stone wall. Impassable and blocks ranged shots.' },
};

export const CLASSES = {
  knight: {
    label: 'Knight', letter: 'K', hp: 22, move: 5, rangeMin: 1, rangeMax: 1, damage: 8, speed: 6, ranged: false,
    ability: 'Charge', abilityText: 'Charge: +3 damage after moving 3+ tiles.',
  },
  spear: {
    label: 'Spear', letter: 'S', hp: 18, move: 4, rangeMin: 1, rangeMax: 1, damage: 7, speed: 7, ranged: false,
    ability: 'Guard', abilityText: 'Guard: adjacent allies take 2 less damage.',
  },
  archer: {
    label: 'Archer', letter: 'A', hp: 14, move: 4, rangeMin: 2, rangeMax: 3, damage: 7, speed: 8, ranged: true,
    ability: 'High Ground', abilityText: 'High Ground: +1 range and +10% hit from a hill.',
  },
  mage: {
    label: 'Mage', letter: 'M', hp: 13, move: 4, rangeMin: 1, rangeMax: 2, damage: 6, speed: 5, ranged: true,
    ability: 'Mark', abilityText: 'Mark: hits mark the target; marked foes take +4 damage.',
  },
  cleric: {
    label: 'Cleric', letter: 'C', hp: 15, move: 4, rangeMin: 1, rangeMax: 2, damage: 4, speed: 6, ranged: true, heal: 7,
    ability: 'Mend', abilityText: 'Mend: heal an ally for 7 instead of attacking.',
  },
};

export const TEAM = {
  player: { name: 'Azure Company', main: '#2f7fd0', dark: '#1c4f83', light: '#8fc3f2', chip: '#dceeff' },
  enemy: { name: 'Crimson Host', main: '#c73e3a', dark: '#7e2421', light: '#f2a19c', chip: '#ffe0dd' },
};

export const NAMES = {
  player: ['Bryn', 'Tomas', 'Wren', 'Sable', 'Mira'],
  enemy: ['Varg', 'Hessa', 'Koll', 'Ilsa', 'Rurik'],
};
