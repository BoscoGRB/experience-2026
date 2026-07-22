import { useState } from "react";
import { useLang } from "../lib/useLang";
import { useWakeLock } from "../lib/useWakeLock";
import ScreenHeader from "../components/ScreenHeader";
import GameSubNav from "../components/GameSubNav";
import { t } from "../i18n";
import { generatePuzzle, findConflicts, isSolved, type Grid } from "../lib/sudoku";
import styles from "./Sudoku.module.css";

type Board = { puzzle: Grid; values: Grid };

function freshBoard(): Board {
  const { puzzle } = generatePuzzle();
  return { puzzle, values: puzzle.map((row) => row.slice()) };
}

export default function Sudoku() {
  const lang = useLang();
  useWakeLock();
  const [board, setBoard] = useState<Board>(() => freshBoard());
  const [selected, setSelected] = useState<{ row: number; col: number } | null>(null);

  const conflicts = findConflicts(board.values);
  const solved = isSolved(board.values);

  function isGiven(row: number, col: number) {
    return board.puzzle[row][col] !== 0;
  }

  function selectCell(row: number, col: number) {
    if (solved) return;
    setSelected({ row, col });
  }

  function setDigit(digit: number) {
    if (!selected || solved || isGiven(selected.row, selected.col)) return;
    const nextValues = board.values.map((r) => r.slice());
    nextValues[selected.row][selected.col] = digit;
    setBoard({ puzzle: board.puzzle, values: nextValues });
  }

  function newGame() {
    setBoard(freshBoard());
    setSelected(null);
  }

  function cellClass(row: number, col: number) {
    const classes = [styles.cell];
    if (isGiven(row, col)) classes.push(styles.given);
    else if (board.values[row][col] !== 0) classes.push(styles.filled);
    if (conflicts[row][col]) classes.push(styles.conflict);

    if (selected) {
      const isSelected = selected.row === row && selected.col === col;
      const samePeerGroup =
        selected.row === row ||
        selected.col === col ||
        (Math.floor(selected.row / 3) === Math.floor(row / 3) && Math.floor(selected.col / 3) === Math.floor(col / 3));
      const selectedValue = board.values[selected.row][selected.col];
      const sameValue = selectedValue !== 0 && selectedValue === board.values[row][col];

      if (isSelected) classes.push(styles.selected);
      else if (sameValue) classes.push(styles.sameValue);
      else if (samePeerGroup) classes.push(styles.peer);
    }

    if (col % 3 === 2 && col !== 8) classes.push(styles.thickRight);
    if (row % 3 === 2 && row !== 8) classes.push(styles.thickBottom);
    return classes.join(" ");
  }

  const noSelectionOrLocked = !selected || solved || isGiven(selected.row, selected.col);

  return (
    <ScreenHeader title="Sudoku">
    <div className={styles.wrap}>
      <GameSubNav helpText={t(lang, "sudokuHint")} />

      <div className={styles.headerRow}>
        <button type="button" className={styles.newGameButton} onClick={newGame}>
          {t(lang, "sudokuNewPuzzle")}
        </button>
      </div>

      <div className={styles.board}>
        {board.values.map((rowValues, row) =>
          rowValues.map((value, col) => (
            <button
              key={`${row}-${col}`}
              type="button"
              className={cellClass(row, col)}
              onClick={() => selectCell(row, col)}
            >
              {value !== 0 ? value : ""}
            </button>
          ))
        )}

        {solved && (
          <div className={styles.overlay}>
            <div className={styles.overlayTitle}>{t(lang, "sudokuSolved")}</div>
            <button type="button" className={styles.primaryButton} onClick={newGame}>
              {t(lang, "sudokuNewPuzzle")}
            </button>
          </div>
        )}
      </div>

      <div className={styles.pad}>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
          <button
            key={n}
            type="button"
            className={styles.padButton}
            disabled={noSelectionOrLocked}
            onClick={() => setDigit(n)}
          >
            {n}
          </button>
        ))}
        <button
          type="button"
          className={`${styles.padButton} ${styles.padClear}`}
          disabled={noSelectionOrLocked}
          onClick={() => setDigit(0)}
        >
          {t(lang, "sudokuClear")}
        </button>
      </div>
    </div>
    </ScreenHeader>
  );
}
