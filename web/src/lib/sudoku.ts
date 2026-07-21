export type Grid = number[][]; // 9x9, 0 = empty

// Easy/medium band — plenty of givens, still needs real solving. A single
// difficulty for now, per the brief.
const TARGET_GIVENS = 38;
// Bounds worst-case generation time: if a uniqueness check needs more nodes
// than this to decide, we conservatively treat it as "not confirmed unique"
// and keep the clue rather than risk an unbounded search.
const SOLVE_NODE_CAP = 60000;

function cloneGrid(grid: Grid): Grid {
  return grid.map((row) => row.slice());
}

function emptyGrid(): Grid {
  return Array.from({ length: 9 }, () => Array(9).fill(0));
}

function shuffle<T>(items: T[]): T[] {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function candidates(grid: Grid, row: number, col: number): number[] {
  const used = new Set<number>();
  for (let i = 0; i < 9; i++) {
    used.add(grid[row][i]);
    used.add(grid[i][col]);
  }
  const boxRow = Math.floor(row / 3) * 3;
  const boxCol = Math.floor(col / 3) * 3;
  for (let r = boxRow; r < boxRow + 3; r++) {
    for (let c = boxCol; c < boxCol + 3; c++) {
      used.add(grid[r][c]);
    }
  }
  const result: number[] = [];
  for (let n = 1; n <= 9; n++) if (!used.has(n)) result.push(n);
  return result;
}

function firstEmptyCell(grid: Grid): [number, number] | null {
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      if (grid[row][col] === 0) return [row, col];
    }
  }
  return null;
}

// Randomized backtracking fill — used to build a complete random solution.
function fillRandom(grid: Grid): boolean {
  const cell = firstEmptyCell(grid);
  if (!cell) return true;
  const [row, col] = cell;
  for (const value of shuffle(candidates(grid, row, col))) {
    grid[row][col] = value;
    if (fillRandom(grid)) return true;
    grid[row][col] = 0;
  }
  return false;
}

export function generateSolution(): Grid {
  const grid = emptyGrid();
  fillRandom(grid);
  return grid;
}

// Counts solutions up to `limit` (we only ever care whether it's exactly 1),
// stopping early once the limit is reached. Operates on a clone so the
// caller's grid is never mutated, and is bounded by a node-count cap so a
// pathological board can't hang the browser.
export function countSolutions(grid: Grid, limit = 2): number {
  const work = cloneGrid(grid);
  let count = 0;
  let nodes = 0;
  let capped = false;

  function backtrack(): void {
    if (count >= limit || capped) return;
    nodes++;
    if (nodes > SOLVE_NODE_CAP) {
      capped = true;
      return;
    }
    const cell = firstEmptyCell(work);
    if (!cell) {
      count++;
      return;
    }
    const [row, col] = cell;
    for (const value of candidates(work, row, col)) {
      work[row][col] = value;
      backtrack();
      work[row][col] = 0;
      if (count >= limit || capped) return;
    }
  }

  backtrack();
  // If we hit the node cap without resolving down to a single solution,
  // report 2 (i.e. "not confirmed unique") so callers stay conservative.
  return capped ? Math.max(count, 2) : count;
}

export function solve(grid: Grid): Grid | null {
  const work = cloneGrid(grid);
  function backtrack(): boolean {
    const cell = firstEmptyCell(work);
    if (!cell) return true;
    const [row, col] = cell;
    for (const value of candidates(work, row, col)) {
      work[row][col] = value;
      if (backtrack()) return true;
      work[row][col] = 0;
    }
    return false;
  }
  return backtrack() ? work : null;
}

// Removes clues one at a time (random order), keeping each removal only if
// the puzzle still has exactly one solution — the standard "dig holes"
// technique for generating a puzzle with a guaranteed-unique solution.
function carve(solution: Grid): Grid {
  const puzzle = cloneGrid(solution);
  const order = shuffle(Array.from({ length: 81 }, (_, i) => i));
  const targetRemoved = 81 - TARGET_GIVENS;
  let removed = 0;

  for (const idx of order) {
    if (removed >= targetRemoved) break;
    const row = Math.floor(idx / 9);
    const col = idx % 9;
    if (puzzle[row][col] === 0) continue;

    const backup = puzzle[row][col];
    puzzle[row][col] = 0;
    if (countSolutions(puzzle, 2) === 1) {
      removed++;
    } else {
      puzzle[row][col] = backup;
    }
  }

  return puzzle;
}

export function generatePuzzle(): { puzzle: Grid; solution: Grid } {
  const solution = generateSolution();
  const puzzle = carve(solution);
  return { puzzle, solution };
}

// Every cell whose value duplicates a peer in its row, column, or box —
// used purely for highlighting; entry is never blocked.
export function findConflicts(grid: Grid): boolean[][] {
  const conflicts = Array.from({ length: 9 }, () => Array(9).fill(false));

  function markDuplicates(cells: Array<[number, number]>) {
    const seen = new Map<number, Array<[number, number]>>();
    for (const [row, col] of cells) {
      const value = grid[row][col];
      if (value === 0) continue;
      const list = seen.get(value) ?? [];
      list.push([row, col]);
      seen.set(value, list);
    }
    for (const list of seen.values()) {
      if (list.length > 1) {
        for (const [row, col] of list) conflicts[row][col] = true;
      }
    }
  }

  for (let row = 0; row < 9; row++) {
    markDuplicates(Array.from({ length: 9 }, (_, col) => [row, col]));
  }
  for (let col = 0; col < 9; col++) {
    markDuplicates(Array.from({ length: 9 }, (_, row) => [row, col]));
  }
  for (let boxRow = 0; boxRow < 9; boxRow += 3) {
    for (let boxCol = 0; boxCol < 9; boxCol += 3) {
      const cells: Array<[number, number]> = [];
      for (let r = boxRow; r < boxRow + 3; r++) {
        for (let c = boxCol; c < boxCol + 3; c++) cells.push([r, c]);
      }
      markDuplicates(cells);
    }
  }

  return conflicts;
}

export function isSolved(grid: Grid): boolean {
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      if (grid[row][col] === 0) return false;
    }
  }
  const conflicts = findConflicts(grid);
  return conflicts.every((row) => row.every((c) => !c));
}
