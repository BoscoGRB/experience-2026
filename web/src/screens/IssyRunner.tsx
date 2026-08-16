import { useEffect, useRef, useState } from "react";
import { useAuth } from "../lib/AuthContext";
import { useLang } from "../lib/useLang";
import { useTheme } from "../lib/ThemeContext";
import { useWakeLock } from "../lib/useWakeLock";
import ScreenHeader from "../components/ScreenHeader";
import GameSubNav from "../components/GameSubNav";
import { t } from "../i18n";
import styles from "./IssyRunner.module.css";

// Character + scene palette. Deliberately its own thing (not the app's UI
// tokens) — this is set dressing for a bright ISS office interior, not
// chrome. Two full variants (bright daytime / calm dusk) rather than a
// filter over one palette, selected by the header's dark-mode toggle.
const COLORS_LIGHT = {
  wall: "#fdf5e6",
  wallGlow: "#fffaf0",
  floor: "#f1ead8",
  floorAlt: "#e8dfc8",
  windowFrame: "#bfd8e6",
  windowGlow: "#fff3d6",
  plantPot: "#c07a52",
  plantLeaf: "#5d7b63",
  deskWood: "#c9a568",
  ink: "#2f3437",
  inkMuted: "#6b7275",
  obstacleGround: "#b3543f",
  obstacleOverhead: "#5b6b74",
  obstacleOverheadAccent: "#f4c430",
  outfitDark: "#1f3a5f",
  outfitLight: "#6fa8d8",
  skin: "#e0ab7f",
  hair: "#1c1815",
  capBadge: "#f4c430",
  coin: "#e0b84a",
  coffeeCup: "#6f4e37",
  coffeeCream: "#f3e6d8",
  bulbGlass: "#f4c430",
  bulbBase: "#6b7275",
  hitFlash: "#b3543f",
  streak: "#e0793a",
};

// Dusk/evening variant: the same office, lamps on, sky gone navy —
// calmer for a late-night play session, not just a darkened filter.
const COLORS_DUSK: typeof COLORS_LIGHT = {
  wall: "#262a4d",
  wallGlow: "#33375e",
  floor: "#302a4a",
  floorAlt: "#2a2540",
  windowFrame: "#7d93b8",
  windowGlow: "#ffd98a",
  plantPot: "#a9673f",
  plantLeaf: "#4a6350",
  deskWood: "#a9885a",
  ink: "#f0eef7",
  inkMuted: "#a9adc4",
  obstacleGround: "#d9694f",
  obstacleOverhead: "#8b95b0",
  obstacleOverheadAccent: "#ffd98a",
  outfitDark: "#26456f",
  outfitLight: "#8bc0e8",
  skin: "#e0ab7f",
  hair: "#1c1815",
  capBadge: "#ffd98a",
  coin: "#e8c766",
  coffeeCup: "#8a6144",
  coffeeCream: "#f3e6d8",
  bulbGlass: "#ffd98a",
  bulbBase: "#a9adc4",
  hitFlash: "#d9694f",
  streak: "#f0925a",
};

type Palette = typeof COLORS_LIGHT;

const GRAVITY = 2200;
const JUMP_VELOCITY = -700;
const GROUND_MARGIN = 30;
const PLAYER_X = 50;
const PLAYER_WIDTH = 26;
const STAND_HEIGHT = 40;
const DUCK_HEIGHT = 20;
const OVERHEAD_CLEARANCE = 27; // must sit between DUCK_HEIGHT and STAND_HEIGHT
const BASE_SPEED = 240;
const MAX_SPEED = 520;
const SPEED_RAMP_PER_SEC = 5.5;
const MIN_SPAWN_GAP = 0.95; // seconds — stays above jump air time so every obstacle is dodgeable
const MAX_SPAWN_GAP = 1.85;
const HIT_DURATION = 0.45;

type Phase = "ready" | "playing" | "gameover";

type Obstacle = { x: number; width: number; kind: "ground" | "overhead"; height: number; passed: boolean };
type CollectibleKind = "coin" | "coffee" | "lightbulb";
type Collectible = { x: number; y: number; r: number; kind: CollectibleKind; value: number };
type Particle = { x: number; y: number; vx: number; vy: number; life: number; maxLife: number; color: string; size: number };

const COLLECTIBLE_VALUE: Record<CollectibleKind, number> = { coin: 10, coffee: 15, lightbulb: 25 };

function collectibleColor(kind: CollectibleKind, palette: Palette): string {
  if (kind === "coin") return palette.coin;
  if (kind === "coffee") return palette.coffeeCup;
  return palette.bulbGlass;
}

type GameState = {
  playerY: number;
  playerVy: number;
  onGround: boolean;
  ducking: boolean;
  groundY: number;
  speed: number;
  elapsed: number;
  distanceScore: number;
  bonusScore: number;
  spawnIn: number;
  obstacles: Obstacle[];
  collectibles: Collectible[];
  particles: Particle[];
  streak: number;
  hit: boolean;
  hitTimer: number;
  bgOffset: number;
  width: number;
  height: number;
};

function freshState(width: number, height: number): GameState {
  return {
    playerY: 0,
    playerVy: 0,
    onGround: true,
    ducking: false,
    groundY: height - GROUND_MARGIN,
    speed: BASE_SPEED,
    elapsed: 0,
    distanceScore: 0,
    bonusScore: 0,
    spawnIn: 1.2,
    obstacles: [],
    collectibles: [],
    particles: [],
    streak: 0,
    hit: false,
    hitTimer: 0,
    bgOffset: 0,
    width,
    height,
  };
}

function pickCollectibleKind(): CollectibleKind {
  const r = Math.random();
  if (r < 0.5) return "coin";
  if (r < 0.8) return "coffee";
  return "lightbulb";
}

function highScoreKey(uid: string | undefined) {
  return `issyRunnerHighScore:${uid ?? "guest"}`;
}

// Issy the Runner: a small original endless runner (not modeled on any
// existing branded game). Jump over ground clutter, duck under hanging
// obstacles, and grab data-point coins / coffee / idea bulbs along the way.
export default function IssyRunner() {
  const lang = useLang();
  const { user } = useAuth();
  const { theme } = useTheme();
  useWakeLock();
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<GameState | null>(null);
  const phaseRef = useRef<Phase>("ready");
  const rafRef = useRef<number | undefined>(undefined);
  const lastTimeRef = useRef<number | undefined>(undefined);
  const duckHeldRef = useRef(false);
  const colorsRef = useRef<Palette>(COLORS_LIGHT);

  useEffect(() => {
    colorsRef.current = theme === "dark" ? COLORS_DUSK : COLORS_LIGHT;
  }, [theme]);

  const [phase, setPhase] = useState<Phase>("ready");
  const [finalScore, setFinalScore] = useState(0);
  const [highScore, setHighScore] = useState(0);

  const storageKey = highScoreKey(user?.uid);

  useEffect(() => {
    const stored = Number(localStorage.getItem(storageKey) ?? 0);
    setHighScore(Number.isFinite(stored) ? stored : 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  function currentScore(g: GameState) {
    return Math.floor(g.distanceScore / 10) + g.bonusScore;
  }

  function devicePixelRatioSafe() {
    return Math.min(window.devicePixelRatio || 1, 2);
  }

  function jump() {
    const g = gameRef.current;
    if (phaseRef.current !== "playing" || !g || g.hit) return;
    if (g.onGround && !g.ducking) {
      g.playerVy = JUMP_VELOCITY;
      g.onGround = false;
    }
  }

  function setDuck(held: boolean) {
    duckHeldRef.current = held;
    const g = gameRef.current;
    if (g) g.ducking = held && g.onGround;
  }

  function startGame() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    gameRef.current = freshState(canvas.width / devicePixelRatioSafe(), canvas.height / devicePixelRatioSafe());
    duckHeldRef.current = false;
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
      localStorage.setItem(storageKey, String(next));
      return next;
    });
  }

  // --- sizing ---------------------------------------------------------------

  function resizeCanvas() {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;
    const dpr = devicePixelRatioSafe();
    const cssWidth = stage.clientWidth;
    const cssHeight = Math.round(cssWidth * 0.46);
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

  // --- input ------------------------------------------------------------

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.code === "Space" || e.code === "ArrowUp") {
        e.preventDefault();
        jump();
      } else if (e.code === "ArrowDown") {
        e.preventDefault();
        setDuck(true);
      }
    }
    function onKeyUp(e: KeyboardEvent) {
      if (e.code === "ArrowDown") setDuck(false);
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- main loop --------------------------------------------------------

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    function spawnWave(g: GameState) {
      const isOverhead = Math.random() < 0.4;
      let obstacle: Obstacle;
      if (isOverhead) {
        obstacle = { x: g.width + 30, width: 30, kind: "overhead", height: 0, passed: false };
      } else {
        const height = 22 + Math.random() * 20;
        obstacle = { x: g.width + 26, width: 26, kind: "ground", height, passed: false };
      }
      g.obstacles.push(obstacle);

      if (Math.random() < 0.6) {
        let cx = obstacle.x + obstacle.width / 2;
        let cy: number;
        const style = Math.random();
        if (!isOverhead && style < 0.5) {
          // Sits just above the obstacle's own solid top — reachable by
          // any jump that already clears the obstacle (which the player
          // must make anyway to survive), not a taller/more-precisely-timed
          // one. 24px keeps the pickup radius (r=9 + half player width=13
          // = 22) fully clear of the obstacle's hitbox top at all times,
          // so grabbing it can never coincide with a collision.
          cy = g.groundY - obstacle.height - 24;
        } else if (isOverhead && style < 0.55) {
          // low, in the duck gap — rewards ducking early to grab it
          cy = g.groundY - 12;
        } else {
          // free-floating, independent of this obstacle
          cx = g.width + 70 + Math.random() * 50;
          cy = g.groundY - 26 - Math.random() * 60;
        }
        const kind = pickCollectibleKind();
        g.collectibles.push({ x: cx, y: cy, r: 9, kind, value: COLLECTIBLE_VALUE[kind] });
      }
    }

    function spawnParticles(g: GameState, x: number, y: number, color: string) {
      for (let i = 0; i < 7; i++) {
        const angle = (Math.PI * 2 * i) / 7 + Math.random() * 0.4;
        const speed = 60 + Math.random() * 70;
        g.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 30,
          life: 0.45,
          maxLife: 0.45,
          color,
          size: 2 + Math.random() * 2,
        });
      }
    }

    function step(time: number) {
      rafRef.current = requestAnimationFrame(step);
      const g = gameRef.current;
      const colors = colorsRef.current;
      if (!g || phaseRef.current !== "playing") {
        lastTimeRef.current = time;
        return;
      }

      const last = lastTimeRef.current ?? time;
      const dt = Math.min((time - last) / 1000, 0.05);
      lastTimeRef.current = time;

      // impact pause: freeze the world briefly on a hit, then end the run
      if (g.hit) {
        g.hitTimer -= dt;
        for (const p of g.particles) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.life -= dt;
        }
        g.particles = g.particles.filter((p) => p.life > 0);
        draw(ctx!, g, colors);
        if (g.hitTimer <= 0) endGame();
        return;
      }

      // physics
      g.playerVy += GRAVITY * dt;
      g.playerY += g.playerVy * dt;
      if (g.playerY >= 0) {
        g.playerY = 0;
        g.playerVy = 0;
        g.onGround = true;
        g.ducking = duckHeldRef.current;
      }

      // difficulty ramp
      g.elapsed += dt;
      g.speed = Math.min(MAX_SPEED, BASE_SPEED + g.elapsed * SPEED_RAMP_PER_SEC);
      g.distanceScore += g.speed * dt;
      g.bgOffset += g.speed * dt;

      // spawning
      g.spawnIn -= dt;
      if (g.spawnIn <= 0) {
        spawnWave(g);
        const difficulty = Math.min(1, g.elapsed / 45);
        const gap = MAX_SPAWN_GAP - (MAX_SPAWN_GAP - MIN_SPAWN_GAP) * difficulty;
        g.spawnIn = MIN_SPAWN_GAP + Math.random() * (gap - MIN_SPAWN_GAP);
      }

      // move + cull
      for (const o of g.obstacles) o.x -= g.speed * dt;
      for (const o of g.obstacles) {
        if (!o.passed && o.x + o.width < PLAYER_X) {
          o.passed = true;
          g.streak += 1;
        }
      }
      g.obstacles = g.obstacles.filter((o) => o.x + o.width > -10);
      for (const c of g.collectibles) c.x -= g.speed * dt;
      g.collectibles = g.collectibles.filter((c) => c.x + c.r > -10);

      // particles
      for (const p of g.particles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 260 * dt;
        p.life -= dt;
      }
      g.particles = g.particles.filter((p) => p.life > 0);

      // player hitbox
      const height = g.ducking ? DUCK_HEIGHT : STAND_HEIGHT;
      const playerBottom = g.groundY + g.playerY;
      const playerTop = playerBottom - height;
      const playerLeft = PLAYER_X;
      const playerRight = PLAYER_X + PLAYER_WIDTH;

      for (const o of g.obstacles) {
        const obLeft = o.x;
        const obRight = o.x + o.width;
        const obTop = o.kind === "ground" ? g.groundY - o.height : 0;
        const obBottom = o.kind === "ground" ? g.groundY : g.groundY - OVERHEAD_CLEARANCE;
        const overlapX = playerRight > obLeft && playerLeft < obRight;
        const overlapY = playerTop < obBottom && playerBottom > obTop;
        if (overlapX && overlapY) {
          g.hit = true;
          g.hitTimer = HIT_DURATION;
          g.streak = 0;
          // Deliberately no particle burst here (unlike the collectible
          // pickup case below) -- a burst of small dots radiating from the
          // impact point read as blood spatter to a real tester. The
          // screen-shake + hitFlash tint below are enough on their own to
          // sell "you got hit".
          draw(ctx!, g, colors);
          return;
        }
      }

      for (const c of g.collectibles) {
        const dx = (playerLeft + playerRight) / 2 - c.x;
        const dy = (playerTop + playerBottom) / 2 - c.y;
        if (Math.sqrt(dx * dx + dy * dy) < c.r + PLAYER_WIDTH / 2) {
          g.streak += 1;
          g.bonusScore += c.value + Math.min(g.streak, 10);
          spawnParticles(g, c.x, c.y, collectibleColor(c.kind, colors));
          c.r = 0; // mark for removal below without shifting indices mid-loop
        }
      }
      g.collectibles = g.collectibles.filter((c) => c.r > 0);

      // Narrowed non-null right after getContext() above; TS can't carry
      // that across the deferred rAF closure, so assert it here.
      draw(ctx!, g, colors);
    }

    function draw(ctx: CanvasRenderingContext2D, g: GameState, colors: Palette) {
      const dpr = devicePixelRatioSafe();
      const shake = g.hit ? (g.hitTimer / HIT_DURATION) * 5 : 0;
      const shakeX = shake ? (Math.random() - 0.5) * shake : 0;
      const shakeY = shake ? (Math.random() - 0.5) * shake : 0;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, g.width, g.height);
      ctx.translate(shakeX, shakeY);

      drawBackground(ctx, g, colors);
      drawFloor(ctx, g, colors);

      for (const o of g.obstacles) drawObstacle(ctx, g, o, colors);
      for (const c of g.collectibles) drawCollectible(ctx, c, colors);
      for (const p of g.particles) drawParticle(ctx, p);

      drawPlayer(ctx, g, colors);
      drawHud(ctx, g, colors);

      if (g.hit) {
        // hitTimer is decremented by dt every frame and only checked against
        // <=0 *after* this draw call, so on the frame it crosses zero it's
        // reliably slightly negative — an out-of-[0,1]-range globalAlpha
        // assignment is silently ignored by the Canvas 2D spec, leaving
        // globalAlpha at whatever it was previously (1, fully opaque). That
        // turned this fading flash into a solid opaque fill on its very last
        // frame — and since nothing redraws the canvas once phase leaves
        // "playing", that opaque frame stayed frozen on screen indefinitely.
        ctx.fillStyle = colors.hitFlash;
        ctx.globalAlpha = Math.max(0, g.hitTimer / HIT_DURATION) * 0.35;
        ctx.fillRect(-10, -10, g.width + 20, g.height + 20);
        ctx.globalAlpha = 1;
      }

      ctx.restore();
    }

    function drawBackground(ctx: CanvasRenderingContext2D, g: GameState, colors: Palette) {
      ctx.fillStyle = colors.wall;
      ctx.fillRect(0, 0, g.width, g.groundY);

      // parallax back layer: windows / plants / desks, scrolling slower
      // than the floor for a sense of depth
      const cycle = 210;
      const offset = (g.bgOffset * 0.35) % cycle;
      const skylineY = g.groundY * 0.18;
      for (let x = -offset - cycle; x < g.width + cycle; x += cycle) {
        // window with a soft warm glow
        const wx = x + 20;
        const wy = skylineY;
        const grad = ctx.createRadialGradient(wx + 30, wy + 30, 4, wx + 30, wy + 30, 46);
        grad.addColorStop(0, colors.windowGlow);
        grad.addColorStop(1, "rgba(255,250,240,0)");
        ctx.fillStyle = grad;
        ctx.fillRect(wx - 20, wy - 20, 100, 100);
        ctx.strokeStyle = colors.windowFrame;
        ctx.lineWidth = 3;
        roundRect(ctx, wx, wy, 58, 46, 6);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(wx + 29, wy);
        ctx.lineTo(wx + 29, wy + 46);
        ctx.moveTo(wx, wy + 23);
        ctx.lineTo(wx + 58, wy + 23);
        ctx.stroke();

        // potted plant
        const px = x + 120;
        const py = g.groundY - 6;
        ctx.fillStyle = colors.plantLeaf;
        ctx.beginPath();
        ctx.ellipse(px + 10, py - 46, 14, 18, 0, 0, Math.PI * 2);
        ctx.ellipse(px, py - 34, 11, 15, 0, 0, Math.PI * 2);
        ctx.ellipse(px + 20, py - 34, 11, 15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = colors.plantPot;
        roundRect(ctx, px - 3, py - 20, 26, 20, 3);
        ctx.fill();

        // desk with a small monitor silhouette
        const dx = x + 165;
        const dy = g.groundY - 4;
        ctx.fillStyle = colors.deskWood;
        roundRect(ctx, dx, dy - 22, 40, 8, 2);
        ctx.fill();
        ctx.fillRect(dx + 3, dy - 14, 3, 14);
        ctx.fillRect(dx + 34, dy - 14, 3, 14);
        ctx.fillStyle = colors.inkMuted;
        roundRect(ctx, dx + 12, dy - 34, 16, 12, 2);
        ctx.fill();
      }
    }

    function drawFloor(ctx: CanvasRenderingContext2D, g: GameState, colors: Palette) {
      const floorH = g.height - g.groundY;
      ctx.fillStyle = colors.floor;
      ctx.fillRect(0, g.groundY, g.width, floorH);

      const tile = 42;
      const offset = g.bgOffset % tile;
      ctx.fillStyle = colors.floorAlt;
      for (let x = -offset - tile; x < g.width + tile; x += tile * 2) {
        ctx.fillRect(x, g.groundY, tile, floorH);
      }

      ctx.strokeStyle = colors.inkMuted;
      ctx.globalAlpha = 0.3;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, g.groundY);
      ctx.lineTo(g.width, g.groundY);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    function drawObstacle(ctx: CanvasRenderingContext2D, g: GameState, o: Obstacle, colors: Palette) {
      if (o.kind === "ground") {
        ctx.fillStyle = colors.obstacleGround;
        roundRect(ctx, o.x, g.groundY - o.height, o.width, o.height, 5);
        ctx.fill();
      } else {
        const bottom = g.groundY - OVERHEAD_CLEARANCE;
        ctx.fillStyle = colors.obstacleOverhead;
        ctx.fillRect(o.x + o.width / 2 - 2, 0, 4, bottom - 14);
        roundRect(ctx, o.x, bottom - 14, o.width, 16, 4);
        ctx.fill();
        ctx.fillStyle = colors.obstacleOverheadAccent;
        ctx.beginPath();
        ctx.arc(o.x + o.width / 2, bottom + 2, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function drawCollectible(ctx: CanvasRenderingContext2D, c: Collectible, colors: Palette) {
      const bob = Math.sin(performance.now() / 220 + c.x) * 2;
      const y = c.y + bob;
      if (c.kind === "coin") {
        ctx.fillStyle = colors.coin;
        ctx.beginPath();
        ctx.arc(c.x, y, c.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.6)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(c.x, y, c.r - 3, 0, Math.PI * 2);
        ctx.stroke();
      } else if (c.kind === "coffee") {
        ctx.fillStyle = colors.coffeeCup;
        roundRect(ctx, c.x - 6, y - 6, 12, 11, 2);
        ctx.fill();
        ctx.fillStyle = colors.coffeeCream;
        ctx.beginPath();
        ctx.ellipse(c.x, y - 6, 6, 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = colors.coffeeCup;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(c.x + 8, y - 1, 3, -1, 1.6);
        ctx.stroke();
      } else {
        ctx.fillStyle = colors.bulbGlass;
        ctx.beginPath();
        ctx.arc(c.x, y - 2, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = colors.bulbBase;
        ctx.fillRect(c.x - 3, y + 3, 6, 4);
      }
    }

    function drawParticle(ctx: CanvasRenderingContext2D, p: Particle) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    function drawPlayer(ctx: CanvasRenderingContext2D, g: GameState, colors: Palette) {
      const ducking = g.ducking && g.onGround;
      const airborne = !g.onGround;
      const height = ducking ? DUCK_HEIGHT : STAND_HEIGHT;
      const bottom = g.groundY + g.playerY;
      const top = bottom - height;
      const cx = PLAYER_X + PLAYER_WIDTH / 2;
      const stride = airborne ? 0 : Math.sin(g.elapsed * 16) * 6;

      // legs
      ctx.strokeStyle = colors.outfitDark;
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      if (ducking) {
        ctx.beginPath();
        ctx.moveTo(cx - 8, bottom - 3);
        ctx.lineTo(cx - 8, bottom);
        ctx.moveTo(cx + 8, bottom - 3);
        ctx.lineTo(cx + 8, bottom);
        ctx.stroke();
      } else if (airborne) {
        ctx.beginPath();
        ctx.moveTo(cx - 5, bottom - 10);
        ctx.lineTo(cx - 10, bottom - 2);
        ctx.moveTo(cx + 5, bottom - 10);
        ctx.lineTo(cx + 11, bottom - 4);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(cx - 5, bottom - 12);
        ctx.lineTo(cx - 5 + stride, bottom);
        ctx.moveTo(cx + 5, bottom - 12);
        ctx.lineTo(cx + 5 - stride, bottom);
        ctx.stroke();
      }

      // torso
      const torsoH = ducking ? height - 6 : height - 14;
      const torsoTop = ducking ? top + 2 : top + 9;
      ctx.fillStyle = colors.outfitDark;
      roundRect(ctx, cx - PLAYER_WIDTH / 2, torsoTop, PLAYER_WIDTH, torsoH, 6);
      ctx.fill();
      // light-blue accent stripe
      ctx.fillStyle = colors.outfitLight;
      ctx.fillRect(cx - PLAYER_WIDTH / 2 + 2, torsoTop + torsoH * 0.35, PLAYER_WIDTH - 4, Math.max(3, torsoH * 0.18));

      if (!ducking) {
        // head + hair + cap (skipped in the low duck pose to keep the
        // silhouette compact and readable)
        const headCy = torsoTop - 6;
        ctx.fillStyle = colors.skin;
        ctx.beginPath();
        ctx.arc(cx, headCy, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = colors.hair;
        ctx.beginPath();
        ctx.arc(cx, headCy - 1, 7.2, Math.PI, Math.PI * 2);
        ctx.fill();
        // cap
        ctx.fillStyle = colors.outfitDark;
        ctx.beginPath();
        ctx.arc(cx, headCy - 3, 7.5, Math.PI * 1.05, Math.PI * 1.95);
        ctx.fill();
        ctx.fillRect(cx - 7, headCy - 4, 14, 3);
        ctx.beginPath();
        ctx.moveTo(cx - 7, headCy - 1.5);
        ctx.lineTo(cx - 11, headCy - 0.5);
        ctx.lineTo(cx - 7, headCy + 1);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = colors.capBadge;
        ctx.beginPath();
        ctx.arc(cx, headCy - 5, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function drawHud(ctx: CanvasRenderingContext2D, g: GameState, colors: Palette) {
      ctx.fillStyle = colors.ink;
      ctx.font = "700 16px system-ui, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(String(currentScore(g)), g.width - 14, 26);

      if (g.streak >= 3) {
        ctx.fillStyle = colors.streak;
        ctx.font = "700 12px system-ui, sans-serif";
        ctx.fillText(`x${g.streak} streak`, g.width - 14, 44);
      }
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
    <ScreenHeader title="Issy the Runner">
    <div className={styles.wrap}>
      <GameSubNav helpText={t(lang, "runnerIntro")} />

      <div className={styles.stage} ref={stageRef} onPointerDown={handleStagePointer}>
        <div className={styles.canvasFrame}>
          <canvas ref={canvasRef} className={styles.canvas} />
        </div>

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
        <div className={styles.controls}>
          <button
            type="button"
            className={styles.jumpButton}
            onPointerDown={(e) => {
              e.preventDefault();
              jump();
            }}
          >
            {t(lang, "runnerJump")}
          </button>
          <button
            type="button"
            className={styles.duckButton}
            onPointerDown={(e) => {
              e.preventDefault();
              setDuck(true);
              // Capture so a finger drifting off the button mid-hold still
              // delivers pointerup/pointercancel here instead of silently
              // going nowhere. Best-effort: if the browser refuses (e.g.
              // an untrusted/synthetic pointer), ducking still engaged above.
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                /* no-op */
              }
            }}
            onPointerUp={() => setDuck(false)}
            onPointerCancel={() => setDuck(false)}
          >
            {t(lang, "runnerDuck")}
          </button>
        </div>
      )}
    </div>
    </ScreenHeader>
  );
}
