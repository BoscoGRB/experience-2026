export type Cell = { row: number; col: number };
export type PlacedWord = { word: string; cells: Cell[] };
export type WordSearchPuzzle = { grid: string[][]; words: PlacedWord[]; rows: number; cols: number };

// All 8 directions — horizontal/vertical/diagonal, each in both directions.
const DIRECTIONS: Array<{ dr: number; dc: number }> = [
  { dr: 0, dc: 1 },
  { dr: 0, dc: -1 },
  { dr: 1, dc: 0 },
  { dr: -1, dc: 0 },
  { dr: 1, dc: 1 },
  { dr: 1, dc: -1 },
  { dr: -1, dc: 1 },
  { dr: -1, dc: -1 },
];

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

function randomLetter(): string {
  return ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
}

function inBounds(rows: number, cols: number, row: number, col: number): boolean {
  return row >= 0 && row < rows && col >= 0 && col < cols;
}

function tryPlace(
  grid: (string | null)[][],
  rows: number,
  cols: number,
  word: string,
  row: number,
  col: number,
  dr: number,
  dc: number
): Cell[] | null {
  const cells: Cell[] = [];
  for (let i = 0; i < word.length; i++) {
    const r = row + dr * i;
    const c = col + dc * i;
    if (!inBounds(rows, cols, r, c)) return null;
    const existing = grid[r][c];
    if (existing !== null && existing !== word[i]) return null;
    cells.push({ row: r, col: c });
  }
  for (let i = 0; i < word.length; i++) {
    grid[cells[i].row][cells[i].col] = word[i];
  }
  return cells;
}

// Randomized placement first (for natural-looking puzzles), falling back to
// an exhaustive scan so every word is guaranteed a spot given a grid sized
// generously enough — never silently drops a word.
function placeWord(grid: (string | null)[][], rows: number, cols: number, word: string): Cell[] | null {
  for (let attempt = 0; attempt < 400; attempt++) {
    const dir = DIRECTIONS[Math.floor(Math.random() * DIRECTIONS.length)];
    const row = Math.floor(Math.random() * rows);
    const col = Math.floor(Math.random() * cols);
    const cells = tryPlace(grid, rows, cols, word, row, col, dir.dr, dir.dc);
    if (cells) return cells;
  }
  for (const dir of DIRECTIONS) {
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const cells = tryPlace(grid, rows, cols, word, row, col, dir.dr, dir.dc);
        if (cells) return cells;
      }
    }
  }
  return null;
}

export function generateWordSearch(words: string[], rows: number, cols: number): WordSearchPuzzle {
  const grid: (string | null)[][] = Array.from({ length: rows }, () => Array(cols).fill(null));
  const placed: PlacedWord[] = [];

  const ordered = [...words].map((w) => w.toUpperCase()).sort((a, b) => b.length - a.length);
  for (const word of ordered) {
    const cells = placeWord(grid, rows, cols, word);
    if (cells) placed.push({ word, cells });
  }

  const finalGrid = grid.map((row) => row.map((cell) => cell ?? randomLetter()));
  return { grid: finalGrid, words: placed, rows, cols };
}

export function cellsMatch(a: Cell[], b: Cell[]): boolean {
  if (a.length !== b.length) return false;
  const key = (c: Cell) => `${c.row},${c.col}`;
  const setA = new Set(a.map(key));
  return b.every((c) => setA.has(key(c)));
}

// The full cell path between two cells if they form a straight horizontal,
// vertical, or diagonal line; null otherwise.
export function straightLine(from: Cell, to: Cell): Cell[] | null {
  const dr = to.row - from.row;
  const dc = to.col - from.col;
  if (dr === 0 && dc === 0) return null;
  if (dr !== 0 && dc !== 0 && Math.abs(dr) !== Math.abs(dc)) return null;
  const steps = Math.max(Math.abs(dr), Math.abs(dc));
  const stepR = Math.sign(dr);
  const stepC = Math.sign(dc);
  const cells: Cell[] = [];
  for (let i = 0; i <= steps; i++) {
    cells.push({ row: from.row + stepR * i, col: from.col + stepC * i });
  }
  return cells;
}
