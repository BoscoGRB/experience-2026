import { useState } from "react";
import { useLang } from "../lib/useLang";
import { useWakeLock } from "../lib/useWakeLock";
import ScreenHeader from "../components/ScreenHeader";
import GameSubNav from "../components/GameSubNav";
import { t, type Language } from "../i18n";
import { generateWordSearch, straightLine, cellsMatch, type Cell, type WordSearchPuzzle } from "../lib/wordSearch";
import styles from "./WordSearch.module.css";

const GRID_ROWS = 18;
const GRID_COLS = 16;

// A big pool (63 words) so a random 20-of-them still feels different round
// to round, rather than cycling through the same handful.
const THEME_WORD_KEYS = [
  "wordSearchWordSpace",
  "wordSearchWordRocket",
  "wordSearchWordPlanet",
  "wordSearchWordMoon",
  "wordSearchWordCrew",
  "wordSearchWordSleep",
  "wordSearchWordStar",
  "wordSearchWordSun",
  "wordSearchWordEarth",
  "wordSearchWordOrbit",
  "wordSearchWordGravity",
  "wordSearchWordSatellite",
  "wordSearchWordAstronaut",
  "wordSearchWordStation",
  "wordSearchWordModule",
  "wordSearchWordLaunch",
  "wordSearchWordLanding",
  "wordSearchWordMission",
  "wordSearchWordCapsule",
  "wordSearchWordEngine",
  "wordSearchWordFuel",
  "wordSearchWordDocking",
  "wordSearchWordCargo",
  "wordSearchWordAntenna",
  "wordSearchWordPanel",
  "wordSearchWordBattery",
  "wordSearchWordPower",
  "wordSearchWordSignal",
  "wordSearchWordRadio",
  "wordSearchWordCamera",
  "wordSearchWordWindow",
  "wordSearchWordHelmet",
  "wordSearchWordSuit",
  "wordSearchWordGlove",
  "wordSearchWordBoot",
  "wordSearchWordOxygen",
  "wordSearchWordWater",
  "wordSearchWordFood",
  "wordSearchWordMeal",
  "wordSearchWordExercise",
  "wordSearchWordMuscle",
  "wordSearchWordHealth",
  "wordSearchWordResearch",
  "wordSearchWordExperiment",
  "wordSearchWordScience",
  "wordSearchWordData",
  "wordSearchWordControl",
  "wordSearchWordTeam",
  "wordSearchWordTraining",
  "wordSearchWordSimulator",
  "wordSearchWordSchedule",
  "wordSearchWordCountdown",
  "wordSearchWordIgnition",
  "wordSearchWordParachute",
  "wordSearchWordRecovery",
  "wordSearchWordWeightless",
  "wordSearchWordFloat",
  "wordSearchWordHorizon",
  "wordSearchWordSunrise",
  "wordSearchWordSunset",
  "wordSearchWordDistance",
  "wordSearchWordSpeed",
  "wordSearchWordCupola",
] as const;

const THEME_WORDS_PER_ROUND = 20;

// Intentionally NOT translated — a small NL-visit cultural touch that stays
// the same regardless of the member's language. Unlike the theme pool,
// every one of these 10 is placed every round.
const FIXED_DUTCH_WORDS = [
  "Stroopwafel",
  "Fiets",
  "Molen",
  "Tulp",
  "Gouda",
  "Klomp",
  "Drop",
  "Bitterbal",
  "Gracht",
  "Oranje",
];

type WordEntry = { word: string; display: string; category: "theme" | "dutch" };

function shuffle<T>(items: T[]): T[] {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

type Game = {
  puzzle: WordSearchPuzzle;
  entries: WordEntry[];
  entryByWord: Map<string, WordEntry>;
  foundWords: Set<string>;
};

function freshGame(lang: Language): Game {
  const themePool: WordEntry[] = THEME_WORD_KEYS.map((key) => {
    const display = t(lang, key);
    return { word: display.toUpperCase(), display, category: "theme" as const };
  });
  const dutch: WordEntry[] = FIXED_DUTCH_WORDS.map((display) => ({
    word: display.toUpperCase(),
    display,
    category: "dutch" as const,
  }));

  const chosenTheme = shuffle(themePool).slice(0, THEME_WORDS_PER_ROUND);

  // Defensive de-dup in case two entries ever translate to the identical
  // string in some language — keeps the word list from showing the same
  // chip twice and keeps every placed word individually findable.
  const seen = new Set<string>();
  const entries = [...chosenTheme, ...dutch].filter((e) => {
    if (seen.has(e.word)) return false;
    seen.add(e.word);
    return true;
  });

  const puzzle = generateWordSearch(
    entries.map((e) => e.word),
    GRID_ROWS,
    GRID_COLS
  );
  const entryByWord = new Map(entries.map((e) => [e.word, e]));
  return { puzzle, entries, entryByWord, foundWords: new Set() };
}

export default function WordSearch() {
  const lang = useLang();
  useWakeLock();
  const [game, setGame] = useState<Game>(() => freshGame(lang));
  const [anchor, setAnchor] = useState<Cell | null>(null);
  const [wrongCells, setWrongCells] = useState<Cell[] | null>(null);

  const placedCount = game.puzzle.words.length;
  const won = placedCount > 0 && game.foundWords.size === placedCount;

  function newGame() {
    setGame(freshGame(lang));
    setAnchor(null);
    setWrongCells(null);
  }

  function handleCellClick(row: number, col: number) {
    if (won) return;
    if (!anchor) {
      setAnchor({ row, col });
      return;
    }
    if (anchor.row === row && anchor.col === col) {
      setAnchor(null);
      return;
    }

    const line = straightLine(anchor, { row, col });
    setAnchor(null);
    if (!line) return;

    for (const placed of game.puzzle.words) {
      if (game.foundWords.has(placed.word)) continue;
      if (cellsMatch(line, placed.cells)) {
        setGame((prev) => ({ ...prev, foundWords: new Set(prev.foundWords).add(placed.word) }));
        return;
      }
    }

    setWrongCells(line);
    setTimeout(() => setWrongCells(null), 400);
  }

  // Cells belonging to an already-found word, so they stay highlighted.
  const foundCellStyle = new Map<string, "theme" | "dutch">();
  for (const placed of game.puzzle.words) {
    if (!game.foundWords.has(placed.word)) continue;
    const category = game.entryByWord.get(placed.word)?.category ?? "theme";
    for (const c of placed.cells) foundCellStyle.set(`${c.row},${c.col}`, category);
  }

  function cellClass(row: number, col: number) {
    const classes = [styles.cell];
    if (anchor && anchor.row === row && anchor.col === col) classes.push(styles.selected);
    const foundStyle = foundCellStyle.get(`${row},${col}`);
    if (foundStyle === "theme") classes.push(styles.foundTheme);
    else if (foundStyle === "dutch") classes.push(styles.foundDutch);
    if (wrongCells?.some((c) => c.row === row && c.col === col)) classes.push(styles.wrong);
    return classes.join(" ");
  }

  const placedWords = new Set(game.puzzle.words.map((w) => w.word));
  const themeEntries = game.entries.filter((e) => e.category === "theme" && placedWords.has(e.word));
  const dutchEntries = game.entries.filter((e) => e.category === "dutch" && placedWords.has(e.word));

  return (
    <ScreenHeader title={t(lang, "gameNameWordSearch")}>
    <div className={styles.wrap}>
      <GameSubNav helpText={t(lang, "wordSearchHint")} />

      <div className={styles.headerRow}>
        <button type="button" className={styles.newGameButton} onClick={newGame}>
          {t(lang, "wordSearchNewPuzzle")}
        </button>
      </div>

      <div className={styles.board}>
        {game.puzzle.grid.map((rowLetters, row) =>
          rowLetters.map((letter, col) => (
            <button
              key={`${row}-${col}`}
              type="button"
              className={cellClass(row, col)}
              onClick={() => handleCellClick(row, col)}
            >
              {letter}
            </button>
          ))
        )}

        {won && (
          <div className={styles.overlay}>
            <div className={styles.overlayTitle}>{t(lang, "wordSearchSolved")}</div>
            <button type="button" className={styles.primaryButton} onClick={newGame}>
              {t(lang, "wordSearchNewPuzzle")}
            </button>
          </div>
        )}
      </div>

      <div className={styles.wordLists}>
        {themeEntries.length > 0 && (
          <div className={styles.wordGroup}>
            <div className={styles.wordGroupTitle}>{t(lang, "wordSearchThemeWords")}</div>
            <div className={styles.wordChips}>
              {themeEntries.map((e) => (
                <span key={e.word} className={`${styles.wordChip} ${game.foundWords.has(e.word) ? styles.wordChipFound : ""}`}>
                  {e.display}
                </span>
              ))}
            </div>
          </div>
        )}
        {dutchEntries.length > 0 && (
          <div className={styles.wordGroup}>
            <div className={styles.wordGroupTitle}>{t(lang, "wordSearchDutchWords")}</div>
            <div className={styles.wordChips}>
              {dutchEntries.map((e) => (
                <span key={e.word} className={`${styles.wordChip} ${game.foundWords.has(e.word) ? styles.wordChipFound : ""}`}>
                  {e.display}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
    </ScreenHeader>
  );
}
