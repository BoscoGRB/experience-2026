export type Direction = "up" | "down" | "left" | "right";

export type Tile = {
  id: number;
  row: number;
  col: number;
  value: number;
  isNew?: boolean;
  merged?: boolean;
};

export type MoveResult = {
  tiles: Tile[];
  moved: boolean;
  gained: number;
};

let nextId = 1;
export function resetIdCounter() {
  nextId = 1;
}

export function emptyCells(tiles: Tile[]): Array<{ row: number; col: number }> {
  const occupied = new Set(tiles.map((t) => `${t.row},${t.col}`));
  const cells: Array<{ row: number; col: number }> = [];
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      if (!occupied.has(`${row},${col}`)) cells.push({ row, col });
    }
  }
  return cells;
}

export function spawnTile(tiles: Tile[]): Tile | null {
  const empties = emptyCells(tiles);
  if (empties.length === 0) return null;
  const cell = empties[Math.floor(Math.random() * empties.length)];
  const value = Math.random() < 0.9 ? 2 : 4;
  return { id: nextId++, row: cell.row, col: cell.col, value, isNew: true };
}

export function initialTiles(): Tile[] {
  const tiles: Tile[] = [];
  const first = spawnTile(tiles);
  if (first) tiles.push(first);
  const second = spawnTile(tiles);
  if (second) tiles.push(second);
  return tiles;
}

// Coordinates of the 4 cells along `index` (row index for horizontal moves,
// column index for vertical moves), ordered target-edge-first — the order
// merges must scan in, per standard 2048 rules (first pair from the target
// edge merges first; no chained triple-merges).
function lineCoords(direction: Direction, index: number): Array<{ row: number; col: number }> {
  switch (direction) {
    case "left":
      return [0, 1, 2, 3].map((col) => ({ row: index, col }));
    case "right":
      return [3, 2, 1, 0].map((col) => ({ row: index, col }));
    case "up":
      return [0, 1, 2, 3].map((row) => ({ row, col: index }));
    case "down":
      return [3, 2, 1, 0].map((row) => ({ row, col: index }));
  }
}

export function move(tiles: Tile[], direction: Direction): MoveResult {
  const grid: (Tile | null)[][] = Array.from({ length: 4 }, () => Array(4).fill(null));
  for (const t of tiles) grid[t.row][t.col] = t;

  let moved = false;
  let gained = 0;
  const resultTiles: Tile[] = [];

  for (let index = 0; index < 4; index++) {
    const coords = lineCoords(direction, index);
    const lineTiles = coords
      .map((c) => grid[c.row][c.col])
      .filter((t): t is Tile => t !== null);

    const compacted: Tile[] = [];
    let skipNext = false;
    for (let i = 0; i < lineTiles.length; i++) {
      if (skipNext) {
        skipNext = false;
        continue;
      }
      const cur = lineTiles[i];
      const next = lineTiles[i + 1];
      if (next && next.value === cur.value) {
        gained += cur.value * 2;
        compacted.push({ id: cur.id, row: cur.row, col: cur.col, value: cur.value * 2, merged: true });
        moved = true;
        skipNext = true;
      } else {
        compacted.push({ ...cur, merged: false, isNew: false });
      }
    }

    for (let i = 0; i < compacted.length; i++) {
      const target = coords[i];
      const tile = compacted[i];
      if (tile.row !== target.row || tile.col !== target.col) moved = true;
      resultTiles.push({ ...tile, row: target.row, col: target.col });
    }
  }

  return { tiles: resultTiles, moved, gained };
}

export function hasWon(tiles: Tile[]): boolean {
  return tiles.some((t) => t.value >= 2048);
}

export function hasAnyMoveLeft(tiles: Tile[]): boolean {
  if (tiles.length < 16) return true;
  const grid: (number | null)[][] = Array.from({ length: 4 }, () => Array(4).fill(null));
  for (const t of tiles) grid[t.row][t.col] = t.value;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const v = grid[row][col];
      if (col < 3 && grid[row][col + 1] === v) return true;
      if (row < 3 && grid[row + 1][col] === v) return true;
    }
  }
  return false;
}
