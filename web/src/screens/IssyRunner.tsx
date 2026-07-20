import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useLang } from "../lib/useLang";
import { t } from "../i18n";
import styles from "./IssyRunner.module.css";

// Mirrors web/src/styles/tokens.css — canvas drawing can't read CSS custom
// properties directly, so the palette is duplicated here as plain hex.
const COLORS = {
  bg: "#ffffff",
  ground: "#e5e2db",
  ink: "#2f3437",
  inkMuted: "#6b7275",
  player: "#5d7b63",
  obstacle: "#b3543f",
  collectible: "#c9a568",
  collectibleAlt: "#4e6b56",
};

const HIGH_SCORE_KEY = "issyRunnerHighScore";

const GRAVITY = 2200;
const JUMP_VELOCITY = -700;
const GROUND_MARGIN = 28;
const PLAYER_X = 46;
const PLAYER_SIZE = 34;
const BASE_SPEED = 260;
const MAX_SPEED = 520;
const SPEED_RAMP_PER_SEC = 6;
const MIN_SPAWN_GAP = 0.95; // seconds — stays above jump air time so every obstacle is dodgeable
const MAX_SPAWN_GAP = 1.9;

type Phase = "ready" | "playing" | "gameover";

type Obstacle = { x: number; width: number; height: number };
type Collectible = { x: number; y: number; r: number; alt: boolean; collected: boolean };

type GameState = {
  playerY: number;
  playerVy: number;
  onGround: boolean;
  groundY: number;
  speed: number;
  elapsed: number;
  distanceScore: number;
  bonusScore: number;
  spawnIn: number;
  obstacles: Obstacle[];
  collectibles: Collectible[];
  width: number;
  height: number;
};

function freshState(width: number, height: number): GameState {
  return {
    playerY: 0,
    playerVy: 0,
    onGround: true,
    groundY: height - GROUND_MARGIN,
    speed: BASE_SPEED,
    elapsed: 0,
    distanceScore: 0,
    bonusScore: 0,
    spawnIn: 1.2,
    obstacles: [],
    collectibles: [],
    width,
    height,
  };
}

// Issy the Runner: a small original endless runner (not modeled on any
// existing branded game). Single control — jump — keeps it playable in a
// few minutes of downtime between sessions.
export default function IssyRunner() {
  const lang = useLang();
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<GameState | null>(null);
  const phaseRef = useRef<Phase>("ready");
  const rafRef = useRef<number | undefined>(undefined);
  const lastTimeRef = useRef<number | undefined>(undefined);

  const [phase, setPhase] = useState<Phase>("ready");
  const [finalScore, setFinalScore] = useState(0);
  const [highScore, setHighScore] = useState(0);

  useEffect(() => {
    const stored = Number(localStorage.getItem(HIGH_SCORE_KEY) ?? 0);
    if (Number.isFinite(stored)) setHighScore(stored);
  }, []);

  function currentScore(g: GameState) {
    return Math.floor(g.distanceScore / 10) + g.bonusScore;
  }

  function jump() {
    const g = gameRef.current;
    if (phaseRef.current !== "playing" || !g) return;
    if (g.onGround) {
      g.playerVy = JUMP_VELOCITY;
      g.onGround = false;
    }
  }

  function startGame() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    gameRef.current = freshState(canvas.width / devicePixelRatioSafe(), canvas.height / devicePixelRatioSafe());
    phaseRef.current = "playing";
    setPhase("playing");
    lastTimeRef.current = undefined;
  }

  function endGame() {
    const g = gameRef.current;
    if (!g) return;
    phaseRef.current = "gameover";
    const score = currentScore(g);
    setFinalScore(score);
    setPhase("gameover");
    setHighScore((prev) => {
      const next = Math.max(prev, score);
      localStorage.setItem(HIGH_SCORE_KEY, String(next));
      return next;
    });
  }

  // --- sizing -------------------------------------------------------------

  function devicePixelRatioSafe() {
    return Math.min(window.devicePixelRatio || 1, 2);
  }

  function resizeCanvas() {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;
    const dpr = devicePixelRatioSafe();
    const cssWidth = stage.clientWidth;
    const cssHeight = Math.round(cssWidth * 0.42);
    canvas.style.height = `${cssHeight}px`;
    canvas.width = Math.round(cssWidth * dpr);
    canvas.height = Math.round(cssHeight * dpr);
    if (gameRef.current) {
      gameRef.current.width = cssWidth;
      gameRef.current.height = cssHeight;
      gameRef.current.groundY = cssHeight - GROUND_MARGIN;
    }
  }

  useEffect(() => {
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);
    return () => window.removeEventListener("resize", resizeCanvas);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- input ----------------------------------------------------------------

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.code === "Space" || e.code === "ArrowUp") {
        e.preventDefault();
        jump();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // --- main loop --------------------------------------------------------

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    function spawnObstacle(g: GameState) {
      const tall = Math.random() < 0.5;
      const height = tall ? 42 : 26;
      const width = tall ? 20 : 30;
      g.obstacles.push({ x: g.width + width, width, height });
    }

    function maybeSpawnCollectible(g: GameState) {
      if (Math.random() < 0.55) {
        g.collectibles.push({
          x: g.width + 20,
          y: g.groundY - PLAYER_SIZE - 30 - Math.random() * 40,
          r: 9,
          alt: Math.random() < 0.5,
          collected: false,
        });
      }
    }

    function step(time: number) {
      rafRef.current = requestAnimationFrame(step);
      const g = gameRef.current;
      if (!g || phaseRef.current !== "playing") {
        lastTimeRef.current = time;
        return;
      }

      const last = lastTimeRef.current ?? time;
      const dt = Math.min((time - last) / 1000, 0.05);
      lastTimeRef.current = time;

      // physics
      g.playerVy += GRAVITY * dt;
      g.playerY += g.playerVy * dt;
      if (g.playerY >= 0) {
        g.playerY = 0;
        g.playerVy = 0;
        g.onGround = true;
      }

      // difficulty ramp
      g.elapsed += dt;
      g.speed = Math.min(MAX_SPEED, BASE_SPEED + g.elapsed * SPEED_RAMP_PER_SEC);
      g.distanceScore += g.speed * dt;

      // spawning
      g.spawnIn -= dt;
      if (g.spawnIn <= 0) {
        spawnObstacle(g);
        maybeSpawnCollectible(g);
        const difficulty = Math.min(1, g.elapsed / 45);
        const gap = MAX_SPAWN_GAP - (MAX_SPAWN_GAP - MIN_SPAWN_GAP) * difficulty;
        g.spawnIn = MIN_SPAWN_GAP + Math.random() * (gap - MIN_SPAWN_GAP);
      }

      // move + cull
      for (const o of g.obstacles) o.x -= g.speed * dt;
      g.obstacles = g.obstacles.filter((o) => o.x + o.width > -10);
      for (const c of g.collectibles) c.x -= g.speed * dt;
      g.collectibles = g.collectibles.filter((c) => !c.collected && c.x + c.r > -10);

      // collision: player hitbox
      const playerTop = g.groundY - PLAYER_SIZE + g.playerY;
      const playerLeft = PLAYER_X;
      const playerRight = PLAYER_X + PLAYER_SIZE;
      const playerBottom = g.groundY + g.playerY;

      for (const o of g.obstacles) {
        const obLeft = o.x;
        const obRight = o.x + o.width;
        const obTop = g.groundY - o.height;
        const overlapX = playerRight > obLeft && playerLeft < obRight;
        const overlapY = playerBottom > obTop;
        if (overlapX && overlapY) {
          endGame();
          return;
        }
      }

      for (const c of g.collectibles) {
        if (c.collected) continue;
        const dx = (playerLeft + playerRight) / 2 - c.x;
        const dy = (playerTop + playerBottom) / 2 - c.y;
        if (Math.sqrt(dx * dx + dy * dy) < c.r + PLAYER_SIZE / 2) {
          c.collected = true;
          g.bonusScore += 15;
        }
      }

      // Narrowed non-null right after getContext() above; TS can't carry
      // that across the deferred rAF closure, so assert it here.
      draw(ctx!, g);
    }

    function draw(ctx: CanvasRenderingContext2D, g: GameState) {
      const dpr = devicePixelRatioSafe();
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, g.width, g.height);

      ctx.fillStyle = COLORS.bg;
      ctx.fillRect(0, 0, g.width, g.height);

      // ground
      ctx.strokeStyle = COLORS.ground;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(0, g.groundY + 2);
      ctx.lineTo(g.width, g.groundY + 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // obstacles
      ctx.fillStyle = COLORS.obstacle;
      for (const o of g.obstacles) {
        roundRect(ctx, o.x, g.groundY - o.height, o.width, o.height, 6);
        ctx.fill();
      }

      // collectibles
      for (const c of g.collectibles) {
        if (c.collected) continue;
        ctx.fillStyle = c.alt ? COLORS.collectibleAlt : COLORS.collectible;
        if (c.alt) {
          drawStar(ctx, c.x, c.y, c.r);
        } else {
          ctx.beginPath();
          ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // player (Issy)
      const px = PLAYER_X;
      const py = g.groundY - PLAYER_SIZE + g.playerY;
      ctx.fillStyle = COLORS.player;
      roundRect(ctx, px, py, PLAYER_SIZE, PLAYER_SIZE, 9);
      ctx.fill();
      ctx.fillStyle = COLORS.bg;
      ctx.beginPath();
      ctx.arc(px + PLAYER_SIZE * 0.35, py + PLAYER_SIZE * 0.4, 3, 0, Math.PI * 2);
      ctx.arc(px + PLAYER_SIZE * 0.68, py + PLAYER_SIZE * 0.4, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = COLORS.player;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px + PLAYER_SIZE / 2, py - 6);
      ctx.lineTo(px + PLAYER_SIZE / 2, py - 1);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(px + PLAYER_SIZE / 2, py - 8, 2, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.player;
      ctx.fill();

      // score
      ctx.fillStyle = COLORS.ink;
      ctx.font = "600 15px system-ui, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(String(currentScore(g)), g.width - 14, 24);

      ctx.restore();
    }

    function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }

    function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const outerAngle = (Math.PI * 2 * i) / 5 - Math.PI / 2;
        const innerAngle = outerAngle + Math.PI / 5;
        const ox = cx + Math.cos(outerAngle) * r;
        const oy = cy + Math.sin(outerAngle) * r;
        const ix = cx + Math.cos(innerAngle) * (r * 0.45);
        const iy = cy + Math.sin(innerAngle) * (r * 0.45);
        if (i === 0) ctx.moveTo(ox, oy);
        else ctx.lineTo(ox, oy);
        ctx.lineTo(ix, iy);
      }
      ctx.closePath();
      ctx.fill();
    }

    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleStagePointer() {
    if (phaseRef.current === "playing") jump();
  }

  return (
    <main className={styles.wrap}>
      <Link to="/games">← {t(lang, "gameBackToGames")}</Link>
      <h1>Issy the Runner</h1>
      <p className={styles.intro}>{t(lang, "runnerIntro")}</p>

      <div className={styles.stage} ref={stageRef} onPointerDown={handleStagePointer}>
        <canvas ref={canvasRef} className={styles.canvas} />

        {phase === "ready" && (
          <div className={styles.overlay}>
            <div className={styles.overlayTitle}>{t(lang, "runnerReadyTitle")}</div>
            <p className={styles.overlayText}>{t(lang, "runnerReadyBody")}</p>
            {highScore > 0 && (
              <p className={styles.overlayText}>
                {t(lang, "runnerHighScore")}: {highScore}
              </p>
            )}
            <button type="button" className={styles.primaryButton} onClick={startGame}>
              {t(lang, "runnerStart")}
            </button>
          </div>
        )}

        {phase === "gameover" && (
          <div className={styles.overlay}>
            <div className={styles.overlayTitle}>{t(lang, "runnerGameOver")}</div>
            <p className={styles.overlayText}>
              {t(lang, "runnerScore")}: {finalScore}
              {finalScore >= highScore && finalScore > 0 ? ` — ${t(lang, "runnerNewBest")}` : ""}
            </p>
            <p className={styles.overlayText}>
              {t(lang, "runnerHighScore")}: {highScore}
            </p>
            <button type="button" className={styles.primaryButton} onClick={startGame}>
              {t(lang, "runnerPlayAgain")}
            </button>
          </div>
        )}
      </div>

      {phase === "playing" && (
        <button type="button" className={styles.jumpButton} onClick={jump}>
          {t(lang, "runnerJump")}
        </button>
      )}
    </main>
  );
}
