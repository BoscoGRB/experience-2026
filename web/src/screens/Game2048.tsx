import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { useAuth } from "../lib/AuthContext";
import { useLang } from "../lib/useLang";
import { useTheme } from "../lib/ThemeContext";
import { useWakeLock } from "../lib/useWakeLock";
import ScreenHeader from "../components/ScreenHeader";
import GameSubNav from "../components/GameSubNav";
import { t } from "../i18n";
import {
  hasAnyMoveLeft,
  hasWon,
  initialTiles,
  move,
  resetIdCounter,
  spawnTile,
  type Direction,
  type Tile,
} from "../lib/game2048";
import styles from "./Game2048.module.css";

// Light-blue-to-Persian-Blue ramp matching the ISS brand system, then a
// sand/gold family for the big tiles (1024+) — a calm puzzle palette, not
// arcade colors. Dark mode gets its own ramp (toward Azure Blue) rather
// than an inverted/filtered version of this one.
const TILE_COLORS: Array<{ value: number; bg: string; text: string }> = [
  { value: 2, bg: "#eef2fb", text: "#1c1e2b" },
  { value: 4, bg: "#dbe4f7", text: "#1c1e2b" },
  { value: 8, bg: "#b9caf0", text: "#1c1e2b" },
  { value: 16, bg: "#93abe6", text: "#1c1e2b" },
  { value: 32, bg: "#6f8edb", text: "#ffffff" },
  { value: 64, bg: "#4a70d0", text: "#ffffff" },
  { value: 128, bg: "#2c58c9", text: "#ffffff" },
  { value: 256, bg: "#1a46c4", text: "#ffffff" },
  { value: 512, bg: "#153ac7", text: "#ffffff" },
  { value: 1024, bg: "#decfb9", text: "#1c1e2b" },
  { value: 2048, bg: "#c2a06a", text: "#ffffff" },
  { value: 4096, bg: "#a9854a", text: "#ffffff" },
];

const TILE_COLORS_DARK: Array<{ value: number; bg: string; text: string }> = [
  { value: 2, bg: "#232852", text: "#eceef5" },
  { value: 4, bg: "#262d5e", text: "#eceef5" },
  { value: 8, bg: "#2b3570", text: "#eceef5" },
  { value: 16, bg: "#2f3d85", text: "#eceef5" },
  { value: 32, bg: "#2f4bab", text: "#ffffff" },
  { value: 64, bg: "#2a5cc4", text: "#ffffff" },
  { value: 128, bg: "#1f6fe0", text: "#ffffff" },
  { value: 256, bg: "#0084ff", text: "#ffffff" },
  { value: 512, bg: "#0073df", text: "#ffffff" },
  { value: 1024, bg: "#decfb9", text: "#1c1e2b" },
  { value: 2048, bg: "#c2a06a", text: "#ffffff" },
  { value: 4096, bg: "#a9854a", text: "#ffffff" },
];

function tileVisual(value: number, dark: boolean) {
  const ramp = dark ? TILE_COLORS_DARK : TILE_COLORS;
  let match = ramp[0];
  for (const entry of ramp) {
    if (value >= entry.value) match = entry;
  }
  return match;
}

const GAP = 8;

function highScoreKey(uid: string | undefined) {
  return `issy2048HighScore:${uid ?? "guest"}`;
}

const SWIPE_THRESHOLD = 24;
const MOVE_LOCK_MS = 130;

export default function Game2048() {
  const lang = useLang();
  const { user } = useAuth();
  const { theme } = useTheme();
  useWakeLock();
  const storageKey = highScoreKey(user?.uid);

  const [tiles, setTiles] = useState<Tile[]>(() => initialTiles());
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [wonDismissed, setWonDismissed] = useState(false);
  const [cellSize, setCellSize] = useState(88);

  const layerRef = useRef<HTMLDivElement>(null);
  const busyRef = useRef(false);
  const pointerStart = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const stored = Number(localStorage.getItem(storageKey) ?? 0);
    setBest(Number.isFinite(stored) ? stored : 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  useEffect(() => {
    function measure() {
      if (!layerRef.current) return;
      const width = layerRef.current.clientWidth;
      setCellSize((width - GAP * 3) / 4);
    }
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  const won = hasWon(tiles);
  const lost = !hasAnyMoveLeft(tiles);
  const showWonOverlay = won && !wonDismissed;
  const showLostOverlay = !showWonOverlay && lost;

  function attemptMove(direction: Direction) {
    if (busyRef.current || showWonOverlay || showLostOverlay) return;
    const result = move(tiles, direction);
    if (!result.moved) return;

    busyRef.current = true;
    const spawned = spawnTile(result.tiles);
    setTiles(spawned ? [...result.tiles, spawned] : result.tiles);

    const nextScore = score + result.gained;
    setScore(nextScore);
    if (nextScore > best) {
      setBest(nextScore);
      localStorage.setItem(storageKey, String(nextScore));
    }

    setTimeout(() => {
      busyRef.current = false;
    }, MOVE_LOCK_MS);
  }

  function newGame() {
    resetIdCounter();
    setTiles(initialTiles());
    setScore(0);
    setWonDismissed(false);
  }

  // Re-registered every render so the handler always closes over fresh
  // state — cheap for a turn-based game, no ref-mirroring needed.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const map: Record<string, Direction> = {
        ArrowUp: "up",
        ArrowDown: "down",
        ArrowLeft: "left",
        ArrowRight: "right",
      };
      const dir = map[e.key];
      if (dir) {
        e.preventDefault();
        attemptMove(dir);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function onPointerDown(e: ReactPointerEvent) {
    pointerStart.current = { x: e.clientX, y: e.clientY };
  }

  function onPointerUp(e: ReactPointerEvent) {
    const start = pointerStart.current;
    pointerStart.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    if (Math.max(absX, absY) < SWIPE_THRESHOLD) return;
    if (absX > absY) attemptMove(dx > 0 ? "right" : "left");
    else attemptMove(dy > 0 ? "down" : "up");
  }

  return (
    <ScreenHeader title="2048">
    <div className={styles.wrap}>
      <GameSubNav helpText={t(lang, "game2048Hint")} />

      <div className={styles.headerRow}>
        <div className={styles.scoreCard}>
          <div className={styles.scoreLabel}>{t(lang, "game2048Score")}</div>
          <div className={styles.scoreValue}>{score}</div>
        </div>
        <div className={styles.scoreCard}>
          <div className={styles.scoreLabel}>{t(lang, "game2048Best")}</div>
          <div className={styles.scoreValue}>{best}</div>
        </div>
        <div className={styles.spacer} />
        <button type="button" className={styles.newGameButton} onClick={newGame}>
          {t(lang, "game2048NewGame")}
        </button>
      </div>

      <div className={styles.board} onPointerDown={onPointerDown} onPointerUp={onPointerUp}>
        <div className={styles.cellLayer}>
          {Array.from({ length: 16 }).map((_, i) => (
            <div key={i} className={styles.cell} />
          ))}
        </div>
        <div className={styles.tileLayer} ref={layerRef}>
          {tiles.map((tile) => {
            const visual = tileVisual(tile.value, theme === "dark");
            return (
              <div
                key={tile.id}
                className={`${styles.tile} ${tile.isNew ? styles.tileNew : ""}`}
                style={{
                  width: cellSize,
                  height: cellSize,
                  transform: `translate(${tile.col * (cellSize + GAP)}px, ${tile.row * (cellSize + GAP)}px)`,
                  background: visual.bg,
                  color: visual.text,
                  fontSize: tile.value >= 1000 ? "1.1rem" : "1.4rem",
                }}
              >
                {tile.value}
              </div>
            );
          })}
        </div>

        {showWonOverlay && (
          <div className={styles.overlay}>
            <div className={styles.overlayTitle}>{t(lang, "game2048Won")}</div>
            <p className={styles.overlayText}>{t(lang, "game2048WonBody")}</p>
            <button type="button" className={styles.primaryButton} onClick={() => setWonDismissed(true)}>
              {t(lang, "game2048KeepPlaying")}
            </button>
            <button type="button" className={styles.secondaryButton} onClick={newGame}>
              {t(lang, "game2048NewGame")}
            </button>
          </div>
        )}

        {showLostOverlay && (
          <div className={styles.overlay}>
            <div className={styles.overlayTitle}>{t(lang, "game2048Lost")}</div>
            <p className={styles.overlayText}>
              {t(lang, "game2048Score")}: {score} · {t(lang, "game2048Best")}: {best}
            </p>
            <button type="button" className={styles.primaryButton} onClick={newGame}>
              {t(lang, "game2048NewGame")}
            </button>
          </div>
        )}
      </div>
    </div>
    </ScreenHeader>
  );
}
