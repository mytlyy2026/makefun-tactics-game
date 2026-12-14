// The three battle maps and line-of-sight. Terrain changes the plan:
// forests hide, hills extend bows, rivers funnel everyone to the bridges.

export const MAPS = [
  {
    name: 'Ember Ford',
    blurb: 'A river splits the field. Hold the two bridges, shoot from the hills.',
    rows: [
      '....~~......',
      '.FF.~~.HH.F.',
      '.FF.==.HH...',
      '....~~..RR..',
      '.HH.~~.##.F.',
      '....==..##..',
      '..R.~~..FF..',
      '.FF.~~.FF.R.',
      '....~~......',
    ],
  },
  {
    name: 'Ruined Chapel',
    blurb: 'Broken walls everywhere. Ruins cover the centre; walls block bows.',
    rows: [
      '.FF....##...',
      '...RR.##.FF.',
      '.R.RR....R..',
      '....##.RR...',
      '.HH.##..HH..',
      '....##.RR...',
      '..R....RR.R.',
      '.FF.##...FF.',
      '....##......',
    ],
  },
  {
    name: 'Twin Hills',
    blurb: 'Two hills face off over a forest valley. Archers rule the high ground.',
    rows: [
      '..HH....HH..',
      '.HHHH..HHHH.',
      '..HH.FF.HH..',
      '....FFFF....',
      '.R..F..F..R.',
      '....FFFF....',
      '..HH.FF.HH..',
      '.HHHH..HHHH.',
      '..HH....HH..',
    ],
  },
];

export function terrainAt(world, x, y) {
  if (x < 0 || y < 0 || x >= world.cols || y >= world.rows) return '#';
  return world.grid[y][x];
}

export function inBounds(world, x, y) {
  return x >= 0 && y >= 0 && x < world.cols && y < world.rows;
}

export function manhattan(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

// Bresenham line between tile centres; a wall strictly between the two
// tiles blocks a ranged shot.
export function lineBlocked(world, from, to) {
  let x0 = from.x, y0 = from.y;
  const x1 = to.x, y1 = to.y;
  const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  for (let guard = 0; guard < 64; guard += 1) {
    if (x0 === x1 && y0 === y1) return false;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x0 += sx; }
    if (e2 < dx) { err += dx; y0 += sy; }
    if ((x0 !== x1 || y0 !== y1) && terrainAt(world, x0, y0) === '#') return true;
  }
  return false;
}

export function tileLabel(x, y) {
  return `${'ABCDEFGHIJKL'[x]}${y + 1}`;
}
