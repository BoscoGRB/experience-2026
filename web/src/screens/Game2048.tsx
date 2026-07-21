import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../lib/AuthContext";
import { useLang } from "../lib/useLang";
import { useWakeLock } from "../lib/useWakeLock";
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

// Same light-to-heading-green ramp the app already uses, then a gold family
// for the big tiles (1024+) — a calm puzzle palette, not arcade colors.
const TILE_COLORS: Array<{ value: number; bg: string; text: string }> = [
  { value: 2, bg: "#eef1ea", text: "#2f3437" },
  { value: 4, bg: "#e2e8db", text: "#2f3437" },
  { value: 8, bg: "#c9d5bd", text: "#2f3437" },
  { value: 16, bg: "#aec49b", text: "#2f3437" },
  { value: 32, bg: "#93b382", text: "#f8f7f4" },
  { value: 64, bg: "#7a9d6c", text: "#f8f7f4" },
  { value: 128, bg: "#668a5a", text: "#f8f7f4" },
  { value: 256, bg: "#557a4c", text: "#f8f7f4" },
  { value: 512, bg: "#46693f", text: "#f8f7f4" },
  { value: 1024, bg: "#c9a568", text: "#2f3437" },
  { value: 2048, bg: "#b98f4a", text: "#f8f7f4" },
  { value: 4096, bg: "#a97d34", text: "#f8f7f4" },
];

function tileVisual(value: number) {
  let match = TILE_COLORS[0];
  for (const entry of TILE_COLORS) {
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
    <main className={styles.wrap}>
      <Link to="/games">← {t(lang, "gameBackToGames")}</Link>
      <h1>2048</h1>
      <p className={styles.intro}>{t(lang, "game2048Hint")}</p>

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
            const visual = tileVisual(tile.value);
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

      <p className={styles.hint}>{t(lang, "game2048Controls")}</p>
    </main>
  );
}
