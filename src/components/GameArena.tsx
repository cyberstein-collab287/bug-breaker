import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  Home,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { arcadeAudio } from '../game/audio';
import { BUG_CATEGORIES, DIFFICULTY_CONFIGS, getLevelConfig, LEVEL_DEFINITIONS } from '../game/bugs';
import { ARENA_HEIGHT, ARENA_WIDTH, buildLevelBricks } from '../game/levelBuilder';
import {
  createDarkWebBoss,
  DARK_WEB_CORE_DAMAGE,
  drawDarkWebBoss,
  getDarkWebCoreBox,
  getDarkWebPhase,
  getDarkWebShieldActive,
  spawnDarkWebDefeatDebris,
} from '../game/darkWebBoss';
import {
  createMegaGlitchBoss,
  drawMegaGlitchBoss,
  getBossHitboxes,
  getBossPhaseForHp,
  spawnBossDefeatDebris,
} from '../game/megaGlitch';
import {
  Brick,
  BugCategory,
  DarkWebAttackType,
  DarkWebBoss,
  Difficulty,
  GameState,
  HighScoreEntry,
  MegaGlitchBoss,
} from '../game/types';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
  decay: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  alpha: number;
}

interface TrailPoint {
  x: number;
  y: number;
}

interface Ball {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  speed: number;
  attached: boolean;
  trail: TrailPoint[];
}

interface TeleportBeam {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  alpha: number;
}

interface DomExplosion {
  x: number;
  y: number;
  rx: number;
  ry: number;
  stepX: number;
  stepY: number;
  remaining: number;
  duration: number;
  pulseTimer: number;
}

interface GameArenaProps {
  bestScore: number;
  difficulty: Difficulty;
  selectedStartLevel: number;
  onSelectStartLevel: (lvl: number) => void;
  onSaveHighScore: (entry: Omit<HighScoreEntry, 'id' | 'date'>) => void;
  onReturnToMainPage: () => void;
  startTrigger: number;
}

const INITIAL_LIVES = 3;
const STAGE_5_BONUS_LIVES = 2;
const POINTS_PER_BRICK = 10;
const BALL_RADIUS = 8;
const PADDLE_HEIGHT = 14;
const PADDLE_BOTTOM_MARGIN = 26;
const LEAK_EXPAND_DURATION = 15;
const DOM_EXPLOSION_DURATION = 7;
const MAX_AIM_ANGLE = (65 * Math.PI) / 180;
const AIM_ROTATE_SPEED = 1.85;

export const GameArena: React.FC<GameArenaProps> = ({
  bestScore,
  difficulty,
  selectedStartLevel,
  onSelectStartLevel,
  onSaveHighScore,
  onReturnToMainPage,
  startTrigger,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const touchDraggedRef = useRef(false);
  const [gameState, setGameState] = useState<GameState>('PLAYING');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(INITIAL_LIVES);
  const [maxLives, setMaxLives] = useState(INITIAL_LIVES);
  const [level, setLevel] = useState(selectedStartLevel);
  const [bugsRemaining, setBugsRemaining] = useState(0);
  const [bugsDestroyed, setBugsDestroyed] = useState(0);
  const [activeBalls, setActiveBalls] = useState(1);
  const [expandTimeLeft, setExpandTimeLeft] = useState(0);
  const [explosionTimeLeft, setExplosionTimeLeft] = useState(0);
  const [bossActive, setBossActive] = useState(false);
  const [bossName, setBossName] = useState('');
  const [bossHp, setBossHp] = useState(0);
  const [bossMaxHp, setBossMaxHp] = useState(16);
  const [bossPhaseLabel, setBossPhaseLabel] = useState('');
  const [bossTone, setBossTone] = useState<'cyan' | 'orange' | 'rose' | 'purple'>('cyan');
  const [bossShieldNodes, setBossShieldNodes] = useState<number | null>(null);
  const [bossBannerVisible, setBossBannerVisible] = useState(false);
  const [heartLostAiming, setHeartLostAiming] = useState(false);
  const [ballWaitingLaunch, setBallWaitingLaunch] = useState(true);
  const [muted, setMuted] = useState(false);
  const [playerName, setPlayerName] = useState('DEV');
  const [scoreSaved, setScoreSaved] = useState(false);
  const [categoryCounts, setCategoryCounts] = useState<Record<BugCategory, number>>({
    html: 0,
    css: 0,
    js: 0,
    link: 0,
    security: 0,
  });

  const simRef = useRef({
    state: 'PLAYING' as GameState,
    difficulty: difficulty as Difficulty,
    level: selectedStartLevel,
    score: 0,
    lives: INITIAL_LIVES,
    maxLives: INITIAL_LIVES,
    bugsDestroyed: 0,
    combo: 0,
    paddleX: ARENA_WIDTH / 2 - 66,
    paddleWidth: 132,
    basePaddleWidth: 132,
    paddleExpandTimer: 0,
    paddleSpeed: 640,
    baseBallSpeed: 370,
    nextBallId: 2,
    balls: [
      {
        id: 1,
        x: ARENA_WIDTH / 2,
        y: ARENA_HEIGHT - PADDLE_BOTTOM_MARGIN - PADDLE_HEIGHT - BALL_RADIUS - 1,
        vx: 0,
        vy: 0,
        speed: 370,
        attached: true,
        trail: [],
      },
    ] as Ball[],
    bricks: [] as Brick[],
    particles: [] as Particle[],
    floatingTexts: [] as FloatingText[],
    teleportBeams: [] as TeleportBeam[],
    domExplosions: [] as DomExplosion[],
    boss: null as MegaGlitchBoss | null,
    stage3BossSpawned: false,
    stage3BossBannerTimer: 0,
    darkWebBoss: null as DarkWebBoss | null,
    stage5BossSpawned: false,
    stage5BossBannerTimer: 0,
    initialBrickCount: 0,
    aimAngle: 0,
    heartLostAiming: false,
    shakeTime: 0,
    shakeMagnitude: 0,
    keys: {
      left: false,
      right: false,
      aimLeft: false,
      aimRight: false,
    },
    touchMoveDir: 0 as -1 | 0 | 1,
    touchAimDir: 0 as -1 | 0 | 1,
    categoryCounts: {
      html: 0,
      css: 0,
      js: 0,
      link: 0,
      security: 0,
    } as Record<BugCategory, number>,
  });

  const prefersReducedMotion = useRef(false);

  useEffect(() => {
    prefersReducedMotion.current =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  const syncHudFromSim = useCallback(() => {
    const sim = simRef.current;
    setScore(sim.score);
    setLives(sim.lives);
    setMaxLives(sim.maxLives);
    setLevel(sim.level);
    setBugsDestroyed(sim.bugsDestroyed);
    setActiveBalls(sim.balls.length);
    setExpandTimeLeft(Math.ceil(sim.paddleExpandTimer));
    const maxExp = sim.domExplosions.reduce((m, e) => Math.max(m, e.remaining), 0);
    setExplosionTimeLeft(Math.ceil(maxExp));
    setBallWaitingLaunch(sim.balls.some((b) => b.attached));
    setBugsRemaining(sim.bricks.filter((b) => b.alive).length);
    setCategoryCounts({ ...sim.categoryCounts });
    if (sim.darkWebBoss) {
      const dw = sim.darkWebBoss;
      const aliveNodes = dw.nodes.filter((n) => n.hp > 0).length;
      setBossActive(true);
      setBossName(dw.name);
      setBossHp(dw.hp);
      setBossMaxHp(dw.maxHp);
      setBossPhaseLabel(dw.phase);
      setBossTone(
        dw.phase === 'System Overload'
          ? 'rose'
          : dw.phase === 'Corrupted Core'
          ? 'orange'
          : 'purple'
      );
      setBossShieldNodes(aliveNodes);
    } else if (sim.boss) {
      setBossActive(true);
      setBossName(sim.boss.name);
      setBossHp(sim.boss.hp);
      setBossMaxHp(sim.boss.maxHp);
      setBossPhaseLabel(`${sim.boss.phase} PHASE`);
      setBossTone(
        sim.boss.phase === 'CRITICAL'
          ? 'rose'
          : sim.boss.phase === 'ANGRY'
          ? 'orange'
          : 'cyan'
      );
      setBossShieldNodes(null);
    } else {
      setBossActive(false);
      setBossName('');
      setBossHp(0);
      setBossShieldNodes(null);
    }
  }, []);

  const setupLevel = useCallback(
    (targetLevel: number, keepScoreAndLives: boolean) => {
      const sim = simRef.current;
      const cfg = getLevelConfig(targetLevel);
      const diffCfg = DIFFICULTY_CONFIGS[difficulty];
      const scaledPaddle = Math.max(76, cfg.paddleWidth + diffCfg.paddleWidthDelta);
      const scaledSpeed = Math.round(cfg.ballSpeed * diffCfg.speedMultiplier);

      sim.difficulty = difficulty;
      sim.level = targetLevel;
      sim.basePaddleWidth = scaledPaddle;
      sim.paddleWidth = scaledPaddle;
      sim.paddleExpandTimer = 0;
      sim.paddleX = (ARENA_WIDTH - scaledPaddle) / 2;
      sim.baseBallSpeed = scaledSpeed;
      sim.bricks = buildLevelBricks(targetLevel, diffCfg.extraArmoredChance);
      sim.initialBrickCount = sim.bricks.length;
      sim.particles = [];
      sim.floatingTexts = [];
      sim.teleportBeams = [];
      sim.domExplosions = [];
      sim.boss = null;
      sim.stage3BossSpawned = false;
      sim.stage3BossBannerTimer = 0;
      sim.darkWebBoss = null;
      sim.stage5BossSpawned = false;
      sim.stage5BossBannerTimer = 0;
      setBossActive(false);
      setBossName('');
      setBossShieldNodes(null);
      setBossBannerVisible(false);
      sim.aimAngle = 0;
      sim.heartLostAiming = false;
      setHeartLostAiming(false);
      sim.combo = 0;

      if (!keepScoreAndLives) {
        sim.score = 0;
        sim.maxLives =
          targetLevel === 5 ? INITIAL_LIVES + STAGE_5_BONUS_LIVES : INITIAL_LIVES;
        sim.lives = sim.maxLives;
        sim.bugsDestroyed = 0;
        sim.categoryCounts = { html: 0, css: 0, js: 0, link: 0, security: 0 };
        setScoreSaved(false);
      } else if (targetLevel === 5) {
        sim.maxLives = INITIAL_LIVES + STAGE_5_BONUS_LIVES;
        sim.lives = Math.min(sim.maxLives, sim.lives + STAGE_5_BONUS_LIVES);
      } else {
        sim.maxLives = Math.max(INITIAL_LIVES, sim.lives);
      }

      if (targetLevel === 5) {
        sim.floatingTexts.push({
          x: ARENA_WIDTH / 2,
          y: ARENA_HEIGHT - 96,
          text: '+2 BONUS LIVES FOR STAGE 5!',
          color: '#FB7185',
          alpha: 1,
        });
      }

      sim.balls = [
        {
          id: sim.nextBallId++,
          x: sim.paddleX + sim.paddleWidth / 2,
          y: ARENA_HEIGHT - PADDLE_BOTTOM_MARGIN - PADDLE_HEIGHT - BALL_RADIUS - 1,
          vx: 0,
          vy: 0,
          speed: scaledSpeed,
          attached: true,
          trail: [],
        },
      ];

      syncHudFromSim();
    },
    [difficulty, syncHudFromSim]
  );

  
  useEffect(() => {
    setupLevel(selectedStartLevel, false);
    simRef.current.state = 'PLAYING';
    setGameState('PLAYING');
  }, [selectedStartLevel, difficulty, setupLevel]);

  const startNewGame = useCallback(
    (startLvl = selectedStartLevel) => {
      setupLevel(startLvl, false);
      simRef.current.state = 'PLAYING';
      setGameState('PLAYING');
    },
    [selectedStartLevel, setupLevel]
  );

  const firstMountRef = useRef(true);
  useEffect(() => {
    if (firstMountRef.current) {
      firstMountRef.current = false;
      return;
    }
    startNewGame(selectedStartLevel);
  }, [startTrigger, selectedStartLevel, startNewGame]);

  const launchBall = useCallback(() => {
    const sim = simRef.current;
    if (sim.state !== 'PLAYING') return;
    let launchedAny = false;
    for (const ball of sim.balls) {
      if (!ball.attached) continue;
      const angle = sim.aimAngle;
      ball.vx = Math.sin(angle) * ball.speed;
      ball.vy = -Math.cos(angle) * ball.speed;
      ball.attached = false;
      launchedAny = true;
    }
    if (launchedAny) {
      sim.heartLostAiming = false;
      setHeartLostAiming(false);
      setBallWaitingLaunch(false);
      arcadeAudio.playLaunch();
    }
  }, []);

  const togglePause = useCallback(() => {
    const sim = simRef.current;
    if (sim.state === 'PLAYING') {
      sim.state = 'PAUSED';
      setGameState('PAUSED');
    } else if (sim.state === 'PAUSED') {
      sim.state = 'PLAYING';
      setGameState('PLAYING');
    }
  }, []);

  const advanceNextLevel = useCallback(() => {
    const nextLvl = simRef.current.level + 1;
    setupLevel(nextLvl, true);
    simRef.current.state = 'PLAYING';
    setGameState('PLAYING');
  }, [setupLevel]);

  const toggleMute = useCallback(() => {
    const next = !arcadeAudio.isMuted();
    arcadeAudio.setMuted(next);
    setMuted(next);
  }, []);

  const returnToMainPage = useCallback(() => {
    onReturnToMainPage();
  }, [onReturnToMainPage]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      const sim = simRef.current;
      const hasAttached = sim.balls.some((b) => b.attached);
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        sim.keys.left = true;
        if (sim.state === 'PLAYING') e.preventDefault();
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        sim.keys.right = true;
        if (sim.state === 'PLAYING') e.preventDefault();
      } else if (e.key === 'q' || e.key === 'Q' || e.key === 'ArrowUp') {
        sim.keys.aimLeft = true;
        if (sim.state === 'PLAYING' && hasAttached) e.preventDefault();
      } else if (e.key === 'e' || e.key === 'E' || e.key === 'ArrowDown') {
        sim.keys.aimRight = true;
        if (sim.state === 'PLAYING' && hasAttached) e.preventDefault();
      } else if (e.key === ' ' || e.key === 'Enter') {
        if (sim.state === 'PLAYING') {
          e.preventDefault();
          if (hasAttached) {
            launchBall();
          }
        } else if (sim.state === 'LEVEL_COMPLETE') {
          e.preventDefault();
          advanceNextLevel();
        }
      } else if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        if (sim.state === 'PLAYING' || sim.state === 'PAUSED') {
          e.preventDefault();
          togglePause();
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const sim = simRef.current;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        sim.keys.left = false;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        sim.keys.right = false;
      } else if (e.key === 'q' || e.key === 'Q' || e.key === 'ArrowUp') {
        sim.keys.aimLeft = false;
      } else if (e.key === 'e' || e.key === 'E' || e.key === 'ArrowDown') {
        sim.keys.aimRight = false;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [advanceNextLevel, launchBall, togglePause]);

  const handleCanvasPointerMove = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const sim = simRef.current;
    if (sim.state !== 'PLAYING') return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = ARENA_WIDTH / rect.width;
    const scaleY = ARENA_HEIGHT / rect.height;
    const localX = (clientX - rect.left) * scaleX;
    const localY = (clientY - rect.top) * scaleY;

    const paddleTopY = ARENA_HEIGHT - PADDLE_BOTTOM_MARGIN - PADDLE_HEIGHT;
    const attachedBall = sim.balls.find((b) => b.attached);

    if (attachedBall && (sim.heartLostAiming || localY < paddleTopY - 24)) {
      if (localY < paddleTopY - 10) {
        const rawAngle = Math.atan2(localX - attachedBall.x, attachedBall.y - localY);
        sim.aimAngle = Math.max(-MAX_AIM_ANGLE, Math.min(MAX_AIM_ANGLE, rawAngle));
      }
      if (!sim.heartLostAiming || localY >= paddleTopY - 10) {
        sim.paddleX = Math.max(
          8,
          Math.min(ARENA_WIDTH - sim.paddleWidth - 8, localX - sim.paddleWidth / 2)
        );
        attachedBall.x = sim.paddleX + sim.paddleWidth / 2;
      }
      return;
    }

    sim.paddleX = Math.max(
      8,
      Math.min(ARENA_WIDTH - sim.paddleWidth - 8, localX - sim.paddleWidth / 2)
    );
    for (const ball of sim.balls) {
      if (ball.attached) {
        ball.x = sim.paddleX + sim.paddleWidth / 2;
      }
    }
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const spawnBurst = (brick: Brick, color: string) => {
      const sim = simRef.current;
      const cx = brick.x + brick.width / 2;
      const cy = brick.y + brick.height / 2;
      const count = prefersReducedMotion.current ? 4 : 14;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const speed = 70 + Math.random() * 190;
        sim.particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: 2 + Math.random() * 2.5,
          color,
          alpha: 1,
          decay: 1.8 + Math.random() * 1.1,
        });
      }
      sim.floatingTexts.push({
        x: cx,
        y: cy,
        text: `+${POINTS_PER_BRICK}`,
        color,
        alpha: 1,
      });
    };

    const triggerStage5DarkWebIfReady = (): boolean => {
      const sim = simRef.current;
      if (sim.level !== 5 || sim.stage5BossSpawned || sim.darkWebBoss) {
        return false;
      }
      const aliveBricks = sim.bricks.filter((b) => b.alive);
      if (aliveBricks.length > Math.floor(sim.initialBrickCount / 2)) {
        return false;
      }

      sim.stage5BossSpawned = true;
      sim.darkWebBoss = createDarkWebBoss(ARENA_WIDTH, sim.difficulty);
      sim.stage5BossBannerTimer = 3.0;
      sim.domExplosions = [];
      setExplosionTimeLeft(0);

      for (const brick of aliveBricks) {
        brick.alive = false;
        const cx = brick.x + brick.width / 2;
        const cy = brick.y + brick.height / 2;
        const sparkCount = prefersReducedMotion.current ? 2 : 6;
        for (let i = 0; i < sparkCount; i++) {
          const ang = (Math.PI * 2 * i) / sparkCount + Math.random() * 0.5;
          const spd = 60 + Math.random() * 140;
          sim.particles.push({
            x: cx,
            y: cy,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            radius: 2.2,
            color: i % 2 === 0 ? '#A855F7' : '#F43F5E',
            alpha: 1,
            decay: 1.9,
          });
        }
      }

      for (const ball of sim.balls) {
        if (!ball.attached && ball.y < 276) {
          ball.y = 282;
          ball.vy = Math.abs(ball.vy) || ball.speed * 0.72;
        }
      }

      if (!prefersReducedMotion.current) {
        sim.shakeTime = 0.4;
        sim.shakeMagnitude = 7.5;
      }

      setBossBannerVisible(true);
      arcadeAudio.playBossSpawn();
      syncHudFromSim();
      return true;
    };

    const triggerStageClearOrBoss = () => {
      const sim = simRef.current;
      if (sim.level === 3 && !sim.stage3BossSpawned && !sim.boss) {
        sim.stage3BossSpawned = true;
        sim.boss = createMegaGlitchBoss(ARENA_WIDTH, sim.difficulty);
        sim.stage3BossBannerTimer = 2.4;
        sim.domExplosions = [];
        setExplosionTimeLeft(0);
        setBossBannerVisible(true);
        arcadeAudio.playBossSpawn();
        syncHudFromSim();

        for (const ball of sim.balls) {
          if (!ball.attached && ball.y < 215) {
            ball.y = 220;
            ball.vy = Math.abs(ball.vy) || ball.speed * 0.7;
          }
        }
        return;
      }

      if (sim.level === 5 && sim.darkWebBoss) {
        return;
      }

      sim.state = 'LEVEL_COMPLETE';
      setGameState('LEVEL_COMPLETE');
      arcadeAudio.playLevelComplete();
    };

    const stepSimulation = (dt: number) => {
      const sim = simRef.current;

      sim.particles = sim.particles.filter((p) => {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 240 * dt;
        p.alpha -= p.decay * dt;
        return p.alpha > 0;
      });

      sim.floatingTexts = sim.floatingTexts.filter((ft) => {
        ft.y -= 36 * dt;
        ft.alpha -= 1.45 * dt;
        return ft.alpha > 0;
      });

      sim.teleportBeams = sim.teleportBeams.filter((tb) => {
        tb.alpha -= 2.4 * dt;
        return tb.alpha > 0;
      });

      for (const b of sim.bricks) {
        if (b.hitFlash > 0) {
          b.hitFlash = Math.max(0, b.hitFlash - dt * 5);
        }
      }

      if (sim.shakeTime > 0) {
        sim.shakeTime = Math.max(0, sim.shakeTime - dt);
      }

      if (sim.stage3BossBannerTimer > 0) {
        sim.stage3BossBannerTimer = Math.max(0, sim.stage3BossBannerTimer - dt);
        if (sim.stage3BossBannerTimer === 0 && sim.stage5BossBannerTimer === 0) {
          setBossBannerVisible(false);
        }
      }

      if (sim.stage5BossBannerTimer > 0) {
        sim.stage5BossBannerTimer = Math.max(0, sim.stage5BossBannerTimer - dt);
        if (sim.stage5BossBannerTimer === 0 && sim.stage3BossBannerTimer === 0) {
          setBossBannerVisible(false);
        }
      }

      if (sim.state !== 'PLAYING') return;

      if (sim.darkWebBoss) {
        const dw = sim.darkWebBoss;
        dw.displayHp += (dw.hp - dw.displayHp) * Math.min(1, dt * 8);
        dw.debris = dw.debris.filter((d) => {
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          d.vy += 320 * dt;
          d.rot += d.vRot * dt;
          d.alpha -= d.decay * dt;
          return d.alpha > 0;
        });

        if (dw.defeated) {
          dw.defeatTimer -= dt;
          if (dw.defeatTimer <= 0) {
            sim.darkWebBoss = null;
            setBossActive(false);
            setBossName('');
            setBossShieldNodes(null);
            setBossBannerVisible(false);
            sim.state = 'LEVEL_COMPLETE';
            setGameState('LEVEL_COMPLETE');
            arcadeAudio.playLevelComplete();
          }
          return;
        }

        dw.animTime += dt;
        if (dw.introTimer > 0) dw.introTimer = Math.max(0, dw.introTimer - dt);
        if (dw.hitFlash > 0) dw.hitFlash = Math.max(0, dw.hitFlash - dt * 4.5);
        if (dw.shieldFlash > 0) dw.shieldFlash = Math.max(0, dw.shieldFlash - dt * 4.5);
        if (dw.glitchBurst > 0) dw.glitchBurst = Math.max(0, dw.glitchBurst - dt * 3.2);
        if (dw.tentacleStrikeAnim > 0) dw.tentacleStrikeAnim = Math.max(0, dw.tentacleStrikeAnim - dt * 2.2);
        if (dw.portalFlareAnim > 0) dw.portalFlareAnim = Math.max(0, dw.portalFlareAnim - dt * 1.8);
        if (dw.screenCorruptionTimer > 0) dw.screenCorruptionTimer = Math.max(0, dw.screenCorruptionTimer - dt);
        if (dw.hitCooldown > 0) dw.hitCooldown = Math.max(0, dw.hitCooldown - dt);

        const speedMult =
          dw.phase === 'System Overload' ? 1.55 : dw.phase === 'Corrupted Core' ? 1.25 : 1;
        dw.x += dw.vx * speedMult * dt;
        if (dw.x < 175) {
          dw.x = 175;
          dw.vx = Math.abs(dw.vx);
        } else if (dw.x > ARENA_WIDTH - 175) {
          dw.x = ARENA_WIDTH - 175;
          dw.vx = -Math.abs(dw.vx);
        }
        dw.y =
          dw.baseY +
          Math.sin(dw.animTime * (dw.phase === 'System Overload' ? 3.2 : 1.9)) * 6;

        for (const node of dw.nodes) {
          if (node.hitFlash > 0) node.hitFlash = Math.max(0, node.hitFlash - dt * 4.5);
          if (node.hitCooldown > 0) node.hitCooldown = Math.max(0, node.hitCooldown - dt);
          node.x = dw.x + node.offsetX + Math.cos(dw.animTime * 1.5 + node.orbitPhase) * 8;
          node.y = dw.y + node.offsetY + Math.sin(dw.animTime * 1.9 + node.orbitPhase) * 6;
        }

        const hasLiveBall = sim.balls.some((b) => !b.attached);
        if (dw.introTimer <= 0 && hasLiveBall) {
          dw.attackCooldown -= dt;
          if (dw.attackCooldown <= 0) {
            const attackCycle: DarkWebAttackType[] = [
              'virus_rain',
              'portal_attack',
              'tentacle_strike',
              'screen_corruption',
            ];
            const attack = attackCycle[dw.nextAttackIndex % attackCycle.length];
            dw.nextAttackIndex += 1;

            if (attack === 'virus_rain') {
              const count =
                dw.phase === 'System Overload' ? 5 : dw.phase === 'Corrupted Core' ? 4 : 3;
              for (let i = 0; i < count; i++) {
                const span = ARENA_WIDTH - 240;
                const px = 120 + (span * i) / (count - 1);
                dw.projectiles.push({
                  x: px,
                  y: dw.y + 42,
                  vx: (Math.random() - 0.5) * 28,
                  vy: dw.phase === 'System Overload' ? 142 : 122,
                  radius: 9,
                  age: 0,
                });
              }
              sim.floatingTexts.push({
                x: dw.x,
                y: dw.y - 68,
                text: 'VIRUS RAIN!',
                color: '#FF1E42',
                alpha: 1,
              });
              arcadeAudio.playDarkWebAttack();
            } else if (attack === 'portal_attack') {
              dw.portalFlareAnim = 1;
              dw.obstacles = [
                {
                  x: 185,
                  y: 298,
                  width: 82,
                  height: 18,
                  remaining: 6.5,
                  duration: 6.5,
                  hp: 2,
                  hitFlash: 0,
                },
                {
                  x: ARENA_WIDTH - 267,
                  y: 298,
                  width: 82,
                  height: 18,
                  remaining: 6.5,
                  duration: 6.5,
                  hp: 2,
                  hitFlash: 0,
                },
              ];
              sim.floatingTexts.push({
                x: dw.x,
                y: dw.y - 68,
                text: 'PORTAL ATTACK!',
                color: '#C084FC',
                alpha: 1,
              });
              arcadeAudio.playBossAttack();
            } else if (attack === 'tentacle_strike') {
              dw.tentacleStrikeAnim = 1;
              if (dw.phase === 'Awakening') {
                const targetX = Math.max(
                  140,
                  Math.min(ARENA_WIDTH - 258, sim.paddleX + sim.paddleWidth / 2 - 59)
                );
                dw.barriers = [
                  {
                    x: targetX,
                    y: 358,
                    width: 118,
                    height: 14,
                    windup: 0.65,
                    remaining: 5.5,
                    duration: 5.5,
                    hitFlash: 0,
                  },
                ];
              } else {
                dw.barriers = [
                  {
                    x: 155,
                    y: 358,
                    width: 118,
                    height: 14,
                    windup: 0.65,
                    remaining: 5.5,
                    duration: 5.5,
                    hitFlash: 0,
                  },
                  {
                    x: ARENA_WIDTH - 273,
                    y: 358,
                    width: 118,
                    height: 14,
                    windup: 0.65,
                    remaining: 5.5,
                    duration: 5.5,
                    hitFlash: 0,
                  },
                ];
              }
              sim.floatingTexts.push({
                x: dw.x,
                y: dw.y - 68,
                text: 'TENTACLE STRIKE!',
                color: '#F43F5E',
                alpha: 1,
              });
              arcadeAudio.playDarkWebAttack();
            } else {
              dw.screenCorruptionTimer = dw.phase === 'System Overload' ? 4.2 : 3.4;
              sim.floatingTexts.push({
                x: dw.x,
                y: dw.y - 68,
                text: 'SCREEN CORRUPTION!',
                color: '#A855F7',
                alpha: 1,
              });
              arcadeAudio.playScreenGlitch();
            }

            dw.attackCooldown =
              dw.phase === 'System Overload'
                ? 2.8
                : dw.phase === 'Corrupted Core'
                ? 3.5
                : 4.2;
          }
        }

        dw.obstacles = dw.obstacles.filter((obs) => {
          obs.remaining -= dt;
          if (obs.hitFlash > 0) obs.hitFlash = Math.max(0, obs.hitFlash - dt * 5);
          return obs.remaining > 0 && obs.hp > 0;
        });

        dw.barriers = dw.barriers.filter((bar) => {
          if (bar.windup > 0) {
            bar.windup = Math.max(0, bar.windup - dt);
          } else {
            bar.remaining -= dt;
          }
          if (bar.hitFlash > 0) bar.hitFlash = Math.max(0, bar.hitFlash - dt * 5);
          return bar.remaining > 0;
        });

        const dwPaddleTopY = ARENA_HEIGHT - PADDLE_BOTTOM_MARGIN - PADDLE_HEIGHT;
        for (let pi = dw.projectiles.length - 1; pi >= 0; pi--) {
          const proj = dw.projectiles[pi];
          proj.x += proj.vx * dt;
          proj.y += proj.vy * dt;
          proj.age += dt;
          if (proj.x < proj.radius) {
            proj.x = proj.radius;
            proj.vx = Math.abs(proj.vx);
          } else if (proj.x > ARENA_WIDTH - proj.radius) {
            proj.x = ARENA_WIDTH - proj.radius;
            proj.vx = -Math.abs(proj.vx);
          }

          const hitsPaddle =
            proj.y + proj.radius >= dwPaddleTopY &&
            proj.y - proj.radius <= dwPaddleTopY + PADDLE_HEIGHT &&
            proj.x + proj.radius >= sim.paddleX &&
            proj.x - proj.radius <= sim.paddleX + sim.paddleWidth;

          if (hitsPaddle) {
            dw.projectiles.splice(pi, 1);
            sim.lives -= 1;
            sim.combo = 0;
            if (!prefersReducedMotion.current) {
              sim.shakeTime = 0.24;
              sim.shakeMagnitude = 6.5;
            }
            sim.floatingTexts.push({
              x: sim.paddleX + sim.paddleWidth / 2,
              y: dwPaddleTopY - 14,
              text: 'VIRUS HIT! -1 LIFE',
              color: '#F43F5E',
              alpha: 1,
            });
            if (sim.lives <= 0) {
              sim.lives = 0;
              sim.state = 'GAME_OVER';
              setGameState('GAME_OVER');
              arcadeAudio.playGameOver();
              syncHudFromSim();
              return;
            }
            arcadeAudio.playLifeLost();
            syncHudFromSim();
          } else if (proj.y - proj.radius > ARENA_HEIGHT) {
            dw.projectiles.splice(pi, 1);
          }
        }
      }

      if (sim.boss) {
        const boss = sim.boss;
        boss.displayHp += (boss.hp - boss.displayHp) * Math.min(1, dt * 8);
        boss.debris = boss.debris.filter((d) => {
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          d.vy += 320 * dt;
          d.rot += d.vRot * dt;
          d.alpha -= d.decay * dt;
          return d.alpha > 0;
        });

        if (boss.defeated) {
          boss.defeatTimer -= dt;
          if (boss.defeatTimer <= 0) {
            sim.boss = null;
            setBossActive(false);
            setBossBannerVisible(false);
            sim.state = 'LEVEL_COMPLETE';
            setGameState('LEVEL_COMPLETE');
            arcadeAudio.playLevelComplete();
          }
          return;
        }

        boss.animTime += dt;
        if (boss.introTimer > 0) {
          boss.introTimer = Math.max(0, boss.introTimer - dt);
        }
        if (boss.hitFlash > 0) {
          boss.hitFlash = Math.max(0, boss.hitFlash - dt * 4.5);
        }
        if (boss.glitchBurst > 0) {
          boss.glitchBurst = Math.max(0, boss.glitchBurst - dt * 3.5);
        }
        if (boss.attackFlash > 0) {
          boss.attackFlash = Math.max(0, boss.attackFlash - dt * 2.5);
        }
        if (boss.hitCooldown > 0) {
          boss.hitCooldown = Math.max(0, boss.hitCooldown - dt);
        }

        const corruption = 1 - boss.hp / boss.maxHp;
        for (const frag of boss.fragments) {
          frag.angle += frag.speed * (1 + corruption * 0.9) * dt;
        }

        const speedMult =
          boss.phase === 'CRITICAL' ? 1.85 : boss.phase === 'ANGRY' ? 1.4 : 1;
        boss.x += boss.vx * speedMult * dt;
        if (boss.x < 138) {
          boss.x = 138;
          boss.vx = Math.abs(boss.vx);
        } else if (boss.x > ARENA_WIDTH - 138) {
          boss.x = ARENA_WIDTH - 138;
          boss.vx = -Math.abs(boss.vx);
        }
        boss.y =
          boss.baseY +
          Math.sin(boss.animTime * (boss.phase === 'CRITICAL' ? 4.2 : 2.6)) * 7;

        const hasLiveBall = sim.balls.some((b) => !b.attached);
        if (boss.introTimer <= 0 && hasLiveBall) {
          if (boss.attackWindup > 0) {
            boss.attackWindup -= dt;
            if (boss.attackWindup <= 0) {
              const waveWidth =
                boss.phase === 'CRITICAL' ? 132 : boss.phase === 'ANGRY' ? 120 : 108;
              const waveSpeed =
                boss.phase === 'CRITICAL' ? 330 : boss.phase === 'ANGRY' ? 285 : 240;
              boss.waves.push({
                x: boss.x,
                y: boss.y + boss.bodyHeight / 2 + 10,
                vy: waveSpeed,
                width: waveWidth,
                height: 14,
                phase: boss.phase,
                age: 0,
              });
              boss.attackFlash = 0.45;
              boss.attackCooldown =
                boss.phase === 'CRITICAL' ? 2.1 : boss.phase === 'ANGRY' ? 2.7 : 3.4;
              arcadeAudio.playBossAttack();
            }
          } else {
            boss.attackCooldown -= dt;
            if (boss.attackCooldown <= 0) {
              boss.attackWindup = 0.6;
            }
          }
        }

        const wavePaddleTopY = ARENA_HEIGHT - PADDLE_BOTTOM_MARGIN - PADDLE_HEIGHT;
        for (let wi = boss.waves.length - 1; wi >= 0; wi--) {
          const wave = boss.waves[wi];
          wave.y += wave.vy * dt;
          wave.age += dt;

          const hitsPaddle =
            wave.y + wave.height / 2 >= wavePaddleTopY &&
            wave.y - wave.height / 2 <= wavePaddleTopY + PADDLE_HEIGHT &&
            wave.x + wave.width / 2 >= sim.paddleX &&
            wave.x - wave.width / 2 <= sim.paddleX + sim.paddleWidth;

          if (hitsPaddle) {
            boss.waves.splice(wi, 1);
            sim.lives -= 1;
            sim.combo = 0;
            if (!prefersReducedMotion.current) {
              sim.shakeTime = 0.24;
              sim.shakeMagnitude = 6.5;
            }
            sim.floatingTexts.push({
              x: sim.paddleX + sim.paddleWidth / 2,
              y: wavePaddleTopY - 14,
              text: 'ENERGY WAVE HIT! -1 LIFE',
              color: '#F43F5E',
              alpha: 1,
            });
            if (sim.lives <= 0) {
              sim.lives = 0;
              sim.state = 'GAME_OVER';
              setGameState('GAME_OVER');
              arcadeAudio.playGameOver();
              syncHudFromSim();
              return;
            }
            arcadeAudio.playLifeLost();
            syncHudFromSim();
          } else if (wave.y - wave.height / 2 > ARENA_HEIGHT) {
            boss.waves.splice(wi, 1);
          }
        }
      }

      if (sim.balls.some((b) => b.attached)) {
        const aimDir =
          (sim.keys.aimRight ? 1 : 0) -
          (sim.keys.aimLeft ? 1 : 0) +
          sim.touchAimDir;
        if (aimDir !== 0) {
          const clampedAimDir = Math.max(-1, Math.min(1, aimDir));
          sim.aimAngle = Math.max(
            -MAX_AIM_ANGLE,
            Math.min(MAX_AIM_ANGLE, sim.aimAngle + clampedAimDir * AIM_ROTATE_SPEED * dt)
          );
        }
      }

      if (sim.domExplosions.length > 0) {
        const prevMaxCeil = Math.ceil(
          sim.domExplosions.reduce((m, e) => Math.max(m, e.remaining), 0)
        );
        let explosionDamagedAny = false;

        for (let ei = sim.domExplosions.length - 1; ei >= 0; ei--) {
          const exp = sim.domExplosions[ei];
          exp.remaining -= dt;
          exp.pulseTimer -= dt;

          if (!prefersReducedMotion.current && Math.random() < dt * 16) {
            const ang = Math.random() * Math.PI * 2;
            const rad = Math.random() * 0.9;
            sim.particles.push({
              x: exp.x + Math.cos(ang) * exp.rx * rad,
              y: exp.y + Math.sin(ang) * exp.ry * rad,
              vx: (Math.random() - 0.5) * 40,
              vy: -35 - Math.random() * 55,
              radius: 1.8 + Math.random() * 1.8,
              color: Math.random() < 0.5 ? '#F97316' : '#FACC15',
              alpha: 0.9,
              decay: 1.9,
            });
          }

          if (exp.pulseTimer <= 0) {
            exp.pulseTimer = 0.85;
            for (const other of sim.bricks) {
              if (!other.alive) continue;
              const ocx = other.x + other.width / 2;
              const ocy = other.y + other.height / 2;
              const dCol = (ocx - exp.x) / exp.stepX;
              const dRow = (ocy - exp.y) / exp.stepY;
              if (Math.hypot(dCol, dRow) <= 2.15) {
                other.hp -= 1;
                other.hitFlash = 1;
                explosionDamagedAny = true;
                if (other.hp <= 0) {
                  other.alive = false;
                  sim.score += POINTS_PER_BRICK;
                  sim.bugsDestroyed += 1;
                  sim.combo += 1;
                  sim.categoryCounts[other.category] += 1;
                  spawnBurst(other, BUG_CATEGORIES[other.category].color);
                }
              }
            }
          }

          if (exp.remaining <= 0) {
            sim.domExplosions.splice(ei, 1);
          }
        }

        const nextMaxCeil = Math.ceil(
          sim.domExplosions.reduce((m, e) => Math.max(m, e.remaining), 0)
        );
        if (prevMaxCeil !== nextMaxCeil) {
          setExplosionTimeLeft(nextMaxCeil);
        }

        if (explosionDamagedAny) {
          syncHudFromSim();
          if (triggerStage5DarkWebIfReady()) {
            return;
          }
          if (sim.bricks.filter((b) => b.alive).length === 0) {
            triggerStageClearOrBoss();
            if (sim.state !== 'PLAYING') return;
          }
        }
      }

      if (sim.paddleExpandTimer > 0) {
        const prevCeil = Math.ceil(sim.paddleExpandTimer);
        sim.paddleExpandTimer = Math.max(0, sim.paddleExpandTimer - dt);
        const nextCeil = Math.ceil(sim.paddleExpandTimer);
        if (prevCeil !== nextCeil) {
          setExpandTimeLeft(nextCeil);
        }
      }

      const targetPaddleWidth =
        sim.paddleExpandTimer > 0
          ? Math.min(ARENA_WIDTH - 24, sim.basePaddleWidth * 2)
          : sim.basePaddleWidth;

      if (Math.abs(sim.paddleWidth - targetPaddleWidth) > 0.5) {
        const prevCenter = sim.paddleX + sim.paddleWidth / 2;
        const widthStep = 960 * dt;
        if (sim.paddleWidth < targetPaddleWidth) {
          sim.paddleWidth = Math.min(targetPaddleWidth, sim.paddleWidth + widthStep);
        } else {
          sim.paddleWidth = Math.max(targetPaddleWidth, sim.paddleWidth - widthStep);
        }
        sim.paddleX = Math.max(
          8,
          Math.min(
            ARENA_WIDTH - sim.paddleWidth - 8,
            prevCenter - sim.paddleWidth / 2
          )
        );
      } else if (sim.paddleWidth !== targetPaddleWidth) {
        sim.paddleWidth = targetPaddleWidth;
      }

      const dir =
        (sim.keys.right ? 1 : 0) -
        (sim.keys.left ? 1 : 0) +
        sim.touchMoveDir;

      if (dir !== 0) {
        const clampedDir = Math.max(-1, Math.min(1, dir));
        sim.paddleX = Math.max(
          8,
          Math.min(
            ARENA_WIDTH - sim.paddleWidth - 8,
            sim.paddleX + clampedDir * sim.paddleSpeed * dt
          )
        );
      }

      const paddleTopY = ARENA_HEIGHT - PADDLE_BOTTOM_MARGIN - PADDLE_HEIGHT;

      for (const ball of sim.balls) {
        if (ball.attached) {
          ball.x = sim.paddleX + sim.paddleWidth / 2;
          ball.y = paddleTopY - BALL_RADIUS - 1;
          ball.trail = [];
        } else {
          ball.trail.push({ x: ball.x, y: ball.y });
          if (ball.trail.length > 9) ball.trail.shift();
        }
      }

      if (sim.balls.every((b) => b.attached)) {
        return;
      }

      const subSteps = 3;
      const subDt = dt / subSteps;

      for (let s = 0; s < subSteps; s++) {
        if (sim.state !== 'PLAYING') break;

        for (let bi = sim.balls.length - 1; bi >= 0; bi--) {
          const ball = sim.balls[bi];
          if (!ball || ball.attached) continue;

          ball.x += ball.vx * subDt;
          ball.y += ball.vy * subDt;

          if (ball.x - BALL_RADIUS <= 0) {
            ball.x = BALL_RADIUS;
            ball.vx = Math.abs(ball.vx);
            arcadeAudio.playWallHit();
          } else if (ball.x + BALL_RADIUS >= ARENA_WIDTH) {
            ball.x = ARENA_WIDTH - BALL_RADIUS;
            ball.vx = -Math.abs(ball.vx);
            arcadeAudio.playWallHit();
          }

          if (ball.y - BALL_RADIUS <= 0) {
            ball.y = BALL_RADIUS;
            ball.vy = Math.abs(ball.vy);
            arcadeAudio.playWallHit();
          }

          if (
            ball.vy > 0 &&
            ball.y + BALL_RADIUS >= paddleTopY &&
            ball.y - BALL_RADIUS <= paddleTopY + PADDLE_HEIGHT &&
            ball.x + BALL_RADIUS >= sim.paddleX &&
            ball.x - BALL_RADIUS <= sim.paddleX + sim.paddleWidth
          ) {
            const hitRatio =
              (ball.x - (sim.paddleX + sim.paddleWidth / 2)) /
              (sim.paddleWidth / 2);
            const clampedRatio = Math.max(-0.95, Math.min(0.95, hitRatio));
            const maxBounceAngle = (62 * Math.PI) / 180;
            const bounceAngle = clampedRatio * maxBounceAngle;

            ball.speed = Math.min(720, ball.speed + 2);
            ball.vx = Math.sin(bounceAngle) * ball.speed;
            ball.vy = -Math.cos(bounceAngle) * ball.speed;
            ball.y = paddleTopY - BALL_RADIUS - 0.5;
            sim.combo = 0;
            arcadeAudio.playPaddleHit();
          }

          for (const brick of sim.bricks) {
            if (!brick.alive) continue;

            const closestX = Math.max(
              brick.x,
              Math.min(ball.x, brick.x + brick.width)
            );
            const closestY = Math.max(
              brick.y,
              Math.min(ball.y, brick.y + brick.height)
            );
            const dx = ball.x - closestX;
            const dy = ball.y - closestY;

            if (dx * dx + dy * dy <= BALL_RADIUS * BALL_RADIUS) {
              const overlapLeft = ball.x + BALL_RADIUS - brick.x;
              const overlapRight = brick.x + brick.width - (ball.x - BALL_RADIUS);
              const overlapTop = ball.y + BALL_RADIUS - brick.y;
              const overlapBottom = brick.y + brick.height - (ball.y - BALL_RADIUS);
              const minOverlapX = Math.min(overlapLeft, overlapRight);
              const minOverlapY = Math.min(overlapTop, overlapBottom);

              if (minOverlapX < minOverlapY) {
                ball.vx = -ball.vx;
              } else {
                ball.vy = -ball.vy;
              }

              const minVy = ball.speed * 0.22;
              if (Math.abs(ball.vy) < minVy) {
                ball.vy = (ball.vy >= 0 ? 1 : -1) * minVy;
                const norm = Math.hypot(ball.vx, ball.vy);
                ball.vx = (ball.vx / norm) * ball.speed;
                ball.vy = (ball.vy / norm) * ball.speed;
              }

              brick.hp -= 1;
              brick.hitFlash = 1;
              const bugDef = BUG_CATEGORIES[brick.category];
              const isLeakHit = brick.label === 'leak';

              if (isLeakHit) {
                sim.paddleExpandTimer = LEAK_EXPAND_DURATION;
                setExpandTimeLeft(LEAK_EXPAND_DURATION);
                sim.floatingTexts.push({
                  x: brick.x + brick.width / 2,
                  y: brick.y + brick.height / 2 - 14,
                  text: 'LEAK 2X PADDLE (15s)',
                  color: '#C084FC',
                  alpha: 1,
                });
                arcadeAudio.playPaddleExpand();
              }

              if (brick.hp <= 0) {
                brick.alive = false;
                sim.score += POINTS_PER_BRICK;
                sim.bugsDestroyed += 1;
                sim.combo += 1;
                sim.categoryCounts[brick.category] += 1;
                spawnBurst(brick, bugDef.color);

                if (brick.category === 'link') {
                  const fromX = ball.x;
                  const fromY = ball.y;
                  const targetX = Math.max(
                    BALL_RADIUS + 8,
                    Math.min(ARENA_WIDTH - BALL_RADIUS - 8, ball.x)
                  );
                  const targetY = BALL_RADIUS + 2;

                  ball.x = targetX;
                  ball.y = targetY;
                  ball.vy = Math.abs(ball.vy);
                  ball.trail = [];

                  sim.teleportBeams.push({
                    fromX,
                    fromY,
                    toX: targetX,
                    toY: targetY,
                    alpha: 1,
                  });

                  const arrivalCount = prefersReducedMotion.current ? 4 : 12;
                  for (let i = 0; i < arrivalCount; i++) {
                    const angle = (Math.PI * 2 * i) / arrivalCount;
                    const spd = 65 + Math.random() * 120;
                    sim.particles.push({
                      x: targetX,
                      y: targetY,
                      vx: Math.cos(angle) * spd,
                      vy: Math.sin(angle) * spd,
                      radius: 2.5,
                      color: '#22D3EE',
                      alpha: 1,
                      decay: 2.2,
                    });
                  }

                  sim.floatingTexts.push({
                    x: targetX,
                    y: targetY + 22,
                    text: '404 WARP!',
                    color: '#F43F5E',
                    alpha: 1,
                  });

                  arcadeAudio.playTeleport();
                } else if (brick.label === 'overflow' && sim.balls.length < 12) {
                  const currentAngle = Math.atan2(ball.vx, -ball.vy);
                  const splitAngle = currentAngle + (currentAngle >= 0 ? -0.52 : 0.52);
                  let cloneVx = Math.sin(splitAngle) * ball.speed;
                  let cloneVy = -Math.cos(splitAngle) * ball.speed;
                  const minCloneVy = ball.speed * 0.28;
                  if (Math.abs(cloneVy) < minCloneVy) {
                    cloneVy = (cloneVy >= 0 ? 1 : -1) * minCloneVy;
                    const norm = Math.hypot(cloneVx, cloneVy);
                    cloneVx = (cloneVx / norm) * ball.speed;
                    cloneVy = (cloneVy / norm) * ball.speed;
                  }

                  sim.balls.push({
                    id: sim.nextBallId++,
                    x: ball.x,
                    y: ball.y,
                    vx: cloneVx,
                    vy: cloneVy,
                    speed: ball.speed,
                    attached: false,
                    trail: [],
                  });

                  sim.floatingTexts.push({
                    x: brick.x + brick.width / 2,
                    y: brick.y + brick.height / 2 - 14,
                    text: 'OVERFLOW +1 BALL!',
                    color: '#22D3EE',
                    alpha: 1,
                  });

                  arcadeAudio.playMultiBall();
                } else if (brick.label === 'bad DOM') {
                  const cx = brick.x + brick.width / 2;
                  const cy = brick.y + brick.height / 2;
                  const stepX = brick.width + 8;
                  const stepY = brick.height + 8;
                  sim.domExplosions.push({
                    x: cx,
                    y: cy,
                    rx: stepX * 2.15,
                    ry: stepY * 2.15,
                    stepX,
                    stepY,
                    remaining: DOM_EXPLOSION_DURATION,
                    duration: DOM_EXPLOSION_DURATION,
                    pulseTimer: 0,
                  });
                  setExplosionTimeLeft(DOM_EXPLOSION_DURATION);
                  sim.floatingTexts.push({
                    x: cx,
                    y: cy - 16,
                    text: 'DOM BLAST (7s)',
                    color: '#F97316',
                    alpha: 1,
                  });
                  arcadeAudio.playExplosion();
                  if (!prefersReducedMotion.current) {
                    sim.shakeTime = 0.22;
                    sim.shakeMagnitude = 5.5;
                  }
                } else if (!isLeakHit) {
                  arcadeAudio.playBrickDestroy(sim.combo);
                }

                if (!prefersReducedMotion.current) {
                  sim.shakeTime = Math.max(sim.shakeTime, 0.08);
                  sim.shakeMagnitude = Math.max(sim.shakeMagnitude, 3);
                }
              } else {
                if (!isLeakHit) {
                  arcadeAudio.playBrickCrack();
                }
                if (!prefersReducedMotion.current) {
                  sim.shakeTime = 0.05;
                  sim.shakeMagnitude = 1.8;
                }
              }

              syncHudFromSim();

              if (triggerStage5DarkWebIfReady()) {
                break;
              }

              const aliveCount = sim.bricks.filter((b) => b.alive).length;
              if (aliveCount === 0) {
                triggerStageClearOrBoss();
              }
              break;
            }
          }

          if (sim.state !== 'PLAYING') break;

          if (sim.boss && !sim.boss.defeated && sim.boss.introTimer <= 0.35) {
            const boss = sim.boss;
            for (const box of getBossHitboxes(boss)) {
              const closestX = Math.max(box.x, Math.min(ball.x, box.x + box.width));
              const closestY = Math.max(box.y, Math.min(ball.y, box.y + box.height));
              const dx = ball.x - closestX;
              const dy = ball.y - closestY;

              if (dx * dx + dy * dy <= BALL_RADIUS * BALL_RADIUS) {
                const overlapLeft = ball.x + BALL_RADIUS - box.x;
                const overlapRight = box.x + box.width - (ball.x - BALL_RADIUS);
                const overlapTop = ball.y + BALL_RADIUS - box.y;
                const overlapBottom = box.y + box.height - (ball.y - BALL_RADIUS);
                const minOverlapX = Math.min(overlapLeft, overlapRight);
                const minOverlapY = Math.min(overlapTop, overlapBottom);

                if (minOverlapX < minOverlapY) {
                  ball.vx = -ball.vx;
                  ball.x =
                    overlapLeft < overlapRight
                      ? box.x - BALL_RADIUS - 1
                      : box.x + box.width + BALL_RADIUS + 1;
                } else {
                  ball.vy = -ball.vy;
                  ball.y =
                    overlapTop < overlapBottom
                      ? box.y - BALL_RADIUS - 1
                      : box.y + box.height + BALL_RADIUS + 1;
                }

                const minVy = ball.speed * 0.28;
                if (Math.abs(ball.vy) < minVy) {
                  ball.vy = (ball.vy >= 0 ? 1 : -1) * minVy;
                  const norm = Math.hypot(ball.vx, ball.vy);
                  ball.vx = (ball.vx / norm) * ball.speed;
                  ball.vy = (ball.vy / norm) * ball.speed;
                }

                if (boss.hitCooldown <= 0) {
                  boss.hp = Math.max(0, boss.hp - 1);
                  boss.hitFlash = 1;
                  boss.glitchBurst = 1;
                  boss.hitCooldown = 0.08;
                  sim.score += 25;
                  sim.combo += 1;

                  const sparkCount = prefersReducedMotion.current ? 4 : 12;
                  for (let pi = 0; pi < sparkCount; pi++) {
                    const ang = (Math.PI * 2 * pi) / sparkCount + Math.random() * 0.4;
                    const spd = 80 + Math.random() * 170;
                    sim.particles.push({
                      x: closestX,
                      y: closestY,
                      vx: Math.cos(ang) * spd,
                      vy: Math.sin(ang) * spd,
                      radius: 2.2,
                      color: pi % 2 === 0 ? '#22D3EE' : '#F43F5E',
                      alpha: 1,
                      decay: 2.1,
                    });
                  }

                  sim.floatingTexts.push({
                    x: closestX,
                    y: closestY - 10,
                    text: '+25',
                    color: '#22D3EE',
                    alpha: 1,
                  });

                  const nextPhase = getBossPhaseForHp(boss.hp, boss.maxHp);
                  if (boss.hp > 0 && nextPhase !== boss.phase) {
                    boss.phase = nextPhase;
                    sim.floatingTexts.push({
                      x: boss.x,
                      y: boss.y - boss.bodyHeight / 2 - 48,
                      text: `${nextPhase} PHASE!`,
                      color: nextPhase === 'CRITICAL' ? '#F43F5E' : '#F97316',
                      alpha: 1,
                    });
                    arcadeAudio.playBossPhaseChange();
                  }

                  if (boss.hp <= 0) {
                    boss.defeated = true;
                    boss.defeatTimer = 1.65;
                    boss.waves = [];
                    boss.debris = spawnBossDefeatDebris(
                      boss,
                      prefersReducedMotion.current
                    );
                    sim.score += 300;
                    sim.bugsDestroyed += 1;
                    sim.floatingTexts.push({
                      x: boss.x,
                      y: boss.y,
                      text: 'MEGA GLITCH DEFEATED! +300',
                      color: '#22D3EE',
                      alpha: 1,
                    });
                    if (!prefersReducedMotion.current) {
                      sim.shakeTime = 0.35;
                      sim.shakeMagnitude = 7;
                    }
                    arcadeAudio.playBossDefeat();
                  } else {
                    if (!prefersReducedMotion.current) {
                      sim.shakeTime = Math.max(sim.shakeTime, 0.08);
                      sim.shakeMagnitude = Math.max(sim.shakeMagnitude, 3.2);
                    }
                    arcadeAudio.playBossHit();
                  }

                  syncHudFromSim();
                }
                break;
              }
            }
          }

          if (sim.darkWebBoss && !sim.darkWebBoss.defeated && sim.darkWebBoss.introTimer <= 0.35) {
            const dw = sim.darkWebBoss;

            for (const node of dw.nodes) {
              if (node.hp <= 0) continue;
              const dx = ball.x - node.x;
              const dy = ball.y - node.y;
              const minDist = BALL_RADIUS + node.radius;
              const distSq = dx * dx + dy * dy;
              if (distSq <= minDist * minDist) {
                const dist = Math.max(0.001, Math.hypot(dx, dy));
                const nx = dx / dist;
                const ny = dy / dist;
                const dot = ball.vx * nx + ball.vy * ny;
                if (dot < 0) {
                  ball.vx -= 2 * dot * nx;
                  ball.vy -= 2 * dot * ny;
                } else {
                  ball.vy = -ball.vy;
                }
                ball.x = node.x + nx * (minDist + 1);
                ball.y = node.y + ny * (minDist + 1);

                const minVy = ball.speed * 0.25;
                if (Math.abs(ball.vy) < minVy) {
                  ball.vy = (ball.vy >= 0 ? 1 : -1) * minVy;
                  const norm = Math.hypot(ball.vx, ball.vy);
                  ball.vx = (ball.vx / norm) * ball.speed;
                  ball.vy = (ball.vy / norm) * ball.speed;
                }

                if (node.hitCooldown <= 0) {
                  node.hp -= 1;
                  node.hitFlash = 1;
                  node.hitCooldown = 0.08;
                  sim.score += 50;
                  sim.combo += 1;

                  const sparkCount = prefersReducedMotion.current ? 4 : 12;
                  for (let pi = 0; pi < sparkCount; pi++) {
                    const ang = (Math.PI * 2 * pi) / sparkCount + Math.random() * 0.4;
                    const spd = 75 + Math.random() * 160;
                    sim.particles.push({
                      x: node.x,
                      y: node.y,
                      vx: Math.cos(ang) * spd,
                      vy: Math.sin(ang) * spd,
                      radius: 2.4,
                      color: pi % 2 === 0 ? '#C084FC' : '#F43F5E',
                      alpha: 1,
                      decay: 2,
                    });
                  }

                  if (node.hp <= 0) {
                    arcadeAudio.playNodeDestroy();
                    if (!getDarkWebShieldActive(dw)) {
                      dw.glitchBurst = 1;
                      sim.floatingTexts.push({
                        x: dw.x,
                        y: dw.y - 74,
                        text: 'SHIELD DOWN! CORE VULNERABLE!',
                        color: '#22D3EE',
                        alpha: 1,
                      });
                    } else {
                      sim.floatingTexts.push({
                        x: node.x,
                        y: node.y - 12,
                        text: 'NODE DESTROYED! +50',
                        color: '#C084FC',
                        alpha: 1,
                      });
                    }
                  } else {
                    arcadeAudio.playBossHit();
                    sim.floatingTexts.push({
                      x: node.x,
                      y: node.y - 12,
                      text: 'NODE HIT! +50',
                      color: '#F43F5E',
                      alpha: 1,
                    });
                  }

                  if (!prefersReducedMotion.current) {
                    sim.shakeTime = Math.max(sim.shakeTime, 0.09);
                    sim.shakeMagnitude = Math.max(sim.shakeMagnitude, 3.5);
                  }
                  syncHudFromSim();
                }
                break;
              }
            }

            for (const obs of dw.obstacles) {
              if (obs.hp <= 0) continue;
              const closestX = Math.max(obs.x, Math.min(ball.x, obs.x + obs.width));
              const closestY = Math.max(obs.y, Math.min(ball.y, obs.y + obs.height));
              const dx = ball.x - closestX;
              const dy = ball.y - closestY;
              if (dx * dx + dy * dy <= BALL_RADIUS * BALL_RADIUS) {
                const overlapLeft = ball.x + BALL_RADIUS - obs.x;
                const overlapRight = obs.x + obs.width - (ball.x - BALL_RADIUS);
                const overlapTop = ball.y + BALL_RADIUS - obs.y;
                const overlapBottom = obs.y + obs.height - (ball.y - BALL_RADIUS);
                if (Math.min(overlapLeft, overlapRight) < Math.min(overlapTop, overlapBottom)) {
                  ball.vx = -ball.vx;
                  ball.x =
                    overlapLeft < overlapRight
                      ? obs.x - BALL_RADIUS - 1
                      : obs.x + obs.width + BALL_RADIUS + 1;
                } else {
                  ball.vy = -ball.vy;
                  ball.y =
                    overlapTop < overlapBottom
                      ? obs.y - BALL_RADIUS - 1
                      : obs.y + obs.height + BALL_RADIUS + 1;
                }
                obs.hitFlash = 1;
                obs.hp -= 1;
                if (obs.hp <= 0) {
                  sim.score += 20;
                  arcadeAudio.playBrickDestroy(sim.combo);
                  syncHudFromSim();
                } else {
                  arcadeAudio.playWallHit();
                }
                break;
              }
            }

            for (const bar of dw.barriers) {
              if (bar.windup > 0) continue;
              const closestX = Math.max(bar.x, Math.min(ball.x, bar.x + bar.width));
              const closestY = Math.max(bar.y, Math.min(ball.y, bar.y + bar.height));
              const dx = ball.x - closestX;
              const dy = ball.y - closestY;
              if (dx * dx + dy * dy <= BALL_RADIUS * BALL_RADIUS) {
                const overlapLeft = ball.x + BALL_RADIUS - bar.x;
                const overlapRight = bar.x + bar.width - (ball.x - BALL_RADIUS);
                const overlapTop = ball.y + BALL_RADIUS - bar.y;
                const overlapBottom = bar.y + bar.height - (ball.y - BALL_RADIUS);
                if (Math.min(overlapLeft, overlapRight) < Math.min(overlapTop, overlapBottom)) {
                  ball.vx = -ball.vx;
                  ball.x =
                    overlapLeft < overlapRight
                      ? bar.x - BALL_RADIUS - 1
                      : bar.x + bar.width + BALL_RADIUS + 1;
                } else {
                  ball.vy = -ball.vy;
                  ball.y =
                    overlapTop < overlapBottom
                      ? bar.y - BALL_RADIUS - 1
                      : bar.y + bar.height + BALL_RADIUS + 1;
                }
                bar.hitFlash = 1;
                arcadeAudio.playWallHit();
                break;
              }
            }

            const coreBox = getDarkWebCoreBox(dw);
            const closestX = Math.max(coreBox.x, Math.min(ball.x, coreBox.x + coreBox.width));
            const closestY = Math.max(coreBox.y, Math.min(ball.y, coreBox.y + coreBox.height));
            const dx = ball.x - closestX;
            const dy = ball.y - closestY;

            if (dx * dx + dy * dy <= BALL_RADIUS * BALL_RADIUS) {
              const overlapLeft = ball.x + BALL_RADIUS - coreBox.x;
              const overlapRight = coreBox.x + coreBox.width - (ball.x - BALL_RADIUS);
              const overlapTop = ball.y + BALL_RADIUS - coreBox.y;
              const overlapBottom = coreBox.y + coreBox.height - (ball.y - BALL_RADIUS);
              const minOverlapX = Math.min(overlapLeft, overlapRight);
              const minOverlapY = Math.min(overlapTop, overlapBottom);

              if (minOverlapX < minOverlapY) {
                ball.vx = -ball.vx;
                ball.x =
                  overlapLeft < overlapRight
                    ? coreBox.x - BALL_RADIUS - 1
                    : coreBox.x + coreBox.width + BALL_RADIUS + 1;
              } else {
                ball.vy = -ball.vy;
                ball.y =
                  overlapTop < overlapBottom
                    ? coreBox.y - BALL_RADIUS - 1
                    : coreBox.y + coreBox.height + BALL_RADIUS + 1;
              }

              const minVy = ball.speed * 0.28;
              if (Math.abs(ball.vy) < minVy) {
                ball.vy = (ball.vy >= 0 ? 1 : -1) * minVy;
                const norm = Math.hypot(ball.vx, ball.vy);
                ball.vx = (ball.vx / norm) * ball.speed;
                ball.vy = (ball.vy / norm) * ball.speed;
              }

              if (dw.hitCooldown <= 0) {
                dw.hitCooldown = 0.09;
                if (getDarkWebShieldActive(dw)) {
                  dw.shieldFlash = 1;
                  arcadeAudio.playShieldDeflect();
                  sim.floatingTexts.push({
                    x: closestX,
                    y: closestY - 12,
                    text: 'SHIELDED! DESTROY NODES',
                    color: '#C084FC',
                    alpha: 1,
                  });
                } else {
                  dw.hp = Math.max(0, dw.hp - DARK_WEB_CORE_DAMAGE);
                  dw.hitFlash = 1;
                  dw.glitchBurst = 1;
                  sim.score += 50;
                  sim.combo += 1;

                  const sparkCount = prefersReducedMotion.current ? 4 : 14;
                  for (let pi = 0; pi < sparkCount; pi++) {
                    const ang = (Math.PI * 2 * pi) / sparkCount + Math.random() * 0.4;
                    const spd = 90 + Math.random() * 190;
                    sim.particles.push({
                      x: closestX,
                      y: closestY,
                      vx: Math.cos(ang) * spd,
                      vy: Math.sin(ang) * spd,
                      radius: 2.5,
                      color: pi % 2 === 0 ? '#FF1E42' : '#A855F7',
                      alpha: 1,
                      decay: 2,
                    });
                  }

                  sim.floatingTexts.push({
                    x: closestX,
                    y: closestY - 10,
                    text: `-${DARK_WEB_CORE_DAMAGE} HP`,
                    color: '#FF1E42',
                    alpha: 1,
                  });

                  const nextPhase = getDarkWebPhase(dw.hp, dw.maxHp);
                  if (dw.hp > 0 && nextPhase !== dw.phase) {
                    dw.phase = nextPhase;
                    sim.floatingTexts.push({
                      x: dw.x,
                      y: dw.y - dw.bodyHeight / 2 - 48,
                      text: `${nextPhase.toUpperCase()}!`,
                      color: nextPhase === 'System Overload' ? '#FF1E42' : '#F97316',
                      alpha: 1,
                    });
                    arcadeAudio.playBossPhaseChange();
                  }

                  if (dw.hp <= 0) {
                    dw.defeated = true;
                    dw.defeatTimer = 1.85;
                    dw.projectiles = [];
                    dw.obstacles = [];
                    dw.barriers = [];
                    dw.screenCorruptionTimer = 0;
                    dw.debris = spawnDarkWebDefeatDebris(
                      dw,
                      prefersReducedMotion.current
                    );
                    sim.score += 1000;
                    sim.bugsDestroyed += 1;
                    sim.floatingTexts.push({
                      x: dw.x,
                      y: dw.y,
                      text: 'DARK WEB DEFEATED! +1000',
                      color: '#FACC15',
                      alpha: 1,
                    });
                    if (!prefersReducedMotion.current) {
                      sim.shakeTime = 0.45;
                      sim.shakeMagnitude = 8;
                    }
                    arcadeAudio.playBossDefeat();
                  } else {
                    if (!prefersReducedMotion.current) {
                      sim.shakeTime = Math.max(sim.shakeTime, 0.1);
                      sim.shakeMagnitude = Math.max(sim.shakeMagnitude, 4);
                    }
                    arcadeAudio.playBossHit();
                  }

                  syncHudFromSim();
                }
              }
            }
          }

          if (ball.y - BALL_RADIUS > ARENA_HEIGHT) {
            sim.balls.splice(bi, 1);

            if (sim.balls.length === 0) {
              sim.lives -= 1;
              sim.combo = 0;
              if (!prefersReducedMotion.current) {
                sim.shakeTime = 0.22;
                sim.shakeMagnitude = 6;
              }

              if (sim.lives <= 0) {
                sim.lives = 0;
                sim.state = 'GAME_OVER';
                setGameState('GAME_OVER');
                arcadeAudio.playGameOver();
              } else {
                if (sim.boss) {
                  sim.boss.waves = [];
                  sim.boss.attackWindup = 0;
                }
                if (sim.darkWebBoss) {
                  sim.darkWebBoss.projectiles = [];
                  sim.darkWebBoss.barriers = [];
                }
                const respawnPaddleTopY = ARENA_HEIGHT - PADDLE_BOTTOM_MARGIN - PADDLE_HEIGHT;
                sim.aimAngle = 0;
                sim.heartLostAiming = true;
                setHeartLostAiming(true);
                sim.balls = [
                  {
                    id: sim.nextBallId++,
                    x: sim.paddleX + sim.paddleWidth / 2,
                    y: respawnPaddleTopY - BALL_RADIUS - 1,
                    vx: 0,
                    vy: 0,
                    speed: sim.baseBallSpeed,
                    attached: true,
                    trail: [],
                  },
                ];
                arcadeAudio.playLifeLost();
              }
            } else {
              arcadeAudio.playCloneLost();
            }

            syncHudFromSim();
          }
        }
      }
    };

    const drawArena = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = ARENA_WIDTH * dpr;
      const targetH = ARENA_HEIGHT * dpr;
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      const sim = simRef.current;

      if (sim.shakeTime > 0 && !prefersReducedMotion.current) {
        const sx = (Math.random() - 0.5) * sim.shakeMagnitude * 2;
        const sy = (Math.random() - 0.5) * sim.shakeMagnitude * 2;
        ctx.translate(sx, sy);
      }

      const bgGrad = ctx.createLinearGradient(0, 0, 0, ARENA_HEIGHT);
      bgGrad.addColorStop(0, '#09101E');
      bgGrad.addColorStop(1, '#060A13');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.05)';
      ctx.lineWidth = 1;
      for (let x = 45; x < ARENA_WIDTH; x += 45) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, ARENA_HEIGHT);
        ctx.stroke();
      }
      for (let y = 45; y < ARENA_HEIGHT; y += 45) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(ARENA_WIDTH, y);
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(244, 63, 94, 0.22)';
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(16, ARENA_HEIGHT - 12);
      ctx.lineTo(ARENA_WIDTH - 16, ARENA_HEIGHT - 12);
      ctx.stroke();
      ctx.setLineDash([]);

      for (const brick of sim.bricks) {
        if (!brick.alive) continue;
        const bug = BUG_CATEGORIES[brick.category];
        const r = 6;

        ctx.save();
        ctx.shadowColor = bug.glowColor;
        ctx.shadowBlur = brick.hitFlash > 0 ? 16 : 8;

        ctx.fillStyle = brick.hitFlash > 0 ? 'rgba(255,255,255,0.28)' : bug.surfaceTint;
        ctx.beginPath();
        ctx.roundRect(brick.x, brick.y, brick.width, brick.height, r);
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.strokeStyle = brick.hp > 1 ? '#E2E8F0' : bug.color;
        ctx.lineWidth = brick.hp > 1 ? 1.8 : 1.2;
        ctx.stroke();

        ctx.fillStyle = bug.color;
        ctx.beginPath();
        ctx.roundRect(brick.x + 2, brick.y + 2, brick.width - 4, 3, 2);
        ctx.fill();

        if (brick.maxHp === 2 && brick.hp === 1) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(brick.x + brick.width * 0.35, brick.y + 4);
          ctx.lineTo(brick.x + brick.width * 0.48, brick.y + brick.height * 0.55);
          ctx.lineTo(brick.x + brick.width * 0.41, brick.y + brick.height - 3);
          ctx.stroke();
        }

        ctx.fillStyle = '#F8FAFC';
        ctx.font = '700 10.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const displayLabel = brick.hp > 1 ? `${brick.label} 2x` : brick.label;
        ctx.fillText(
          displayLabel,
          brick.x + brick.width / 2,
          brick.y + brick.height / 2 + 1.5,
          brick.width - 8
        );

        ctx.restore();
      }

      for (const exp of sim.domExplosions) {
        const lifeRatio = Math.max(0, Math.min(1, exp.remaining / exp.duration));
        const pulse = 0.94 + Math.sin((exp.duration - exp.remaining) * 9) * 0.06;
        ctx.save();
        const blastGrad = ctx.createRadialGradient(
          exp.x,
          exp.y,
          8,
          exp.x,
          exp.y,
          exp.rx * pulse
        );
        blastGrad.addColorStop(0, `rgba(250, 204, 21, ${0.32 * lifeRatio})`);
        blastGrad.addColorStop(0.55, `rgba(249, 115, 22, ${0.22 * lifeRatio})`);
        blastGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');

        ctx.fillStyle = blastGrad;
        ctx.beginPath();
        ctx.ellipse(exp.x, exp.y, exp.rx * pulse, exp.ry * pulse, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = `rgba(249, 115, 22, ${0.55 * lifeRatio})`;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.ellipse(exp.x, exp.y, exp.rx, exp.ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(
          exp.x,
          exp.y,
          14,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * lifeRatio
        );
        ctx.stroke();

        ctx.fillStyle = '#FEF08A';
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${Math.ceil(exp.remaining)}s`, exp.x, exp.y + 0.5);
        ctx.restore();
      }

      for (const tb of sim.teleportBeams) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, tb.alpha);
        const beamGrad = ctx.createLinearGradient(tb.fromX, tb.fromY, tb.toX, tb.toY);
        beamGrad.addColorStop(0, '#F43F5E');
        beamGrad.addColorStop(1, '#22D3EE');
        ctx.strokeStyle = beamGrad;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(tb.fromX, tb.fromY);
        ctx.lineTo(tb.toX, tb.toY);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.strokeStyle = '#22D3EE';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(tb.toX, tb.toY, BALL_RADIUS + (1 - tb.alpha) * 18, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (sim.boss) {
        drawMegaGlitchBoss(ctx, sim.boss, ARENA_WIDTH, prefersReducedMotion.current);
      }

      if (sim.darkWebBoss) {
        drawDarkWebBoss(
          ctx,
          sim.darkWebBoss,
          ARENA_WIDTH,
          ARENA_HEIGHT,
          prefersReducedMotion.current
        );
      }

      for (const p of sim.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (!prefersReducedMotion.current) {
        for (const ball of sim.balls) {
          for (let i = 0; i < ball.trail.length; i++) {
            const pt = ball.trail[i];
            const progress = (i + 1) / ball.trail.length;
            ctx.save();
            ctx.globalAlpha = progress * 0.28;
            ctx.fillStyle = '#22D3EE';
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, BALL_RADIUS * progress * 0.85, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      }

      const paddleTopY = ARENA_HEIGHT - PADDLE_BOTTOM_MARGIN - PADDLE_HEIGHT;
      const isExpanded = sim.paddleExpandTimer > 0;
      ctx.save();
      ctx.shadowColor = isExpanded
        ? 'rgba(168, 85, 247, 0.7)'
        : 'rgba(6, 182, 212, 0.55)';
      ctx.shadowBlur = isExpanded ? 18 : 14;
      const paddleGrad = ctx.createLinearGradient(
        sim.paddleX,
        paddleTopY,
        sim.paddleX + sim.paddleWidth,
        paddleTopY
      );
      if (isExpanded) {
        paddleGrad.addColorStop(0, '#9333EA');
        paddleGrad.addColorStop(0.5, '#22D3EE');
        paddleGrad.addColorStop(1, '#9333EA');
      } else {
        paddleGrad.addColorStop(0, '#0891B2');
        paddleGrad.addColorStop(0.5, '#22D3EE');
        paddleGrad.addColorStop(1, '#0891B2');
      }
      ctx.fillStyle = paddleGrad;
      ctx.beginPath();
      ctx.roundRect(sim.paddleX, paddleTopY, sim.paddleWidth, PADDLE_HEIGHT, 7);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ECFEFF';
      ctx.fillRect(sim.paddleX + sim.paddleWidth / 2 - 10, paddleTopY + 3, 20, 3);

      if (isExpanded) {
        const ratio = Math.max(0, Math.min(1, sim.paddleExpandTimer / LEAK_EXPAND_DURATION));
        ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
        ctx.fillRect(sim.paddleX + 6, paddleTopY + PADDLE_HEIGHT + 4, sim.paddleWidth - 12, 3);
        ctx.fillStyle = '#C084FC';
        ctx.fillRect(
          sim.paddleX + 6,
          paddleTopY + PADDLE_HEIGHT + 4,
          (sim.paddleWidth - 12) * ratio,
          3
        );
      }
      ctx.restore();

      for (const ball of sim.balls) {
        ctx.save();
        ctx.shadowColor = '#22D3EE';
        ctx.shadowBlur = 14;
        ctx.fillStyle = '#ECFEFF';
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, BALL_RADIUS, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (sim.state === 'PLAYING' && ball.attached) {
          const dirX = Math.sin(sim.aimAngle);
          const dirY = -Math.cos(sim.aimAngle);
          const arrowLen = sim.heartLostAiming ? 112 : 84;
          const startDist = BALL_RADIUS + 5;
          const startX = ball.x + dirX * startDist;
          const startY = ball.y + dirY * startDist;
          const tipX = ball.x + dirX * arrowLen;
          const tipY = ball.y + dirY * arrowLen;
          const shaftEndX = tipX - dirX * 11;
          const shaftEndY = tipY - dirY * 11;
          const previewEndX = ball.x + dirX * (arrowLen + 56);
          const previewEndY = ball.y + dirY * (arrowLen + 56);
          const arrowColor = sim.heartLostAiming ? '#FB7185' : '#22D3EE';
          const arrowGlow = sim.heartLostAiming ? '#F43F5E' : '#06B6D4';

          ctx.save();

          if (sim.heartLostAiming) {
            ctx.strokeStyle = 'rgba(251, 113, 133, 0.7)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(ball.x, ball.y, BALL_RADIUS + 5, 0, Math.PI * 2);
            ctx.stroke();
          }

          ctx.strokeStyle = sim.heartLostAiming
            ? 'rgba(251, 113, 133, 0.38)'
            : 'rgba(34, 211, 238, 0.34)';
          ctx.lineWidth = 1.6;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.moveTo(tipX, tipY);
          ctx.lineTo(previewEndX, previewEndY);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.shadowColor = arrowGlow;
          ctx.shadowBlur = 10;
          ctx.strokeStyle = arrowColor;
          ctx.lineWidth = 3.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(startX, startY);
          ctx.lineTo(shaftEndX, shaftEndY);
          ctx.stroke();

          ctx.translate(tipX, tipY);
          ctx.rotate(Math.atan2(dirY, dirX));
          ctx.fillStyle = arrowColor;
          ctx.beginPath();
          ctx.moveTo(2, 0);
          ctx.lineTo(-13, -7);
          ctx.lineTo(-10, 0);
          ctx.lineTo(-13, 7);
          ctx.closePath();
          ctx.fill();
          ctx.restore();

          const deg = Math.round((sim.aimAngle * 180) / Math.PI);
          const labelX = ball.x + dirX * (arrowLen * 0.56) + (deg >= 0 ? 22 : -22);
          const labelY = ball.y + dirY * (arrowLen * 0.56);
          ctx.save();
          ctx.fillStyle = sim.heartLostAiming ? '#FDA4AF' : '#A5F3FC';
          ctx.font = '700 11px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`${deg > 0 ? '+' : ''}${deg}°`, labelX, labelY);
          ctx.restore();
        }
      }

      for (const ft of sim.floatingTexts) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, ft.alpha);
        ctx.fillStyle = ft.color;
        ctx.font = '700 13px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }

      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.03, (now - lastTime) / 1000);
      lastTime = now;
      stepSimulation(dt);
      drawArena();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [syncHudFromSim]);

  const currentLevelCfg = getLevelConfig(level);
  const currentDiffCfg = DIFFICULTY_CONFIGS[difficulty];

  const handleSaveScoreSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (scoreSaved) return;
    onSaveHighScore({
      player: playerName.trim().toUpperCase() || 'DEV',
      score,
      level,
      bugsDestroyed,
      difficulty,
    });
    setScoreSaved(true);
  };

  return (
    <section id="arena" className="mx-auto max-w-[1200px] px-4 pt-6 pb-12 sm:px-6 lg:pt-8">
      <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-medium text-cyan-400">
            {currentDiffCfg.label} Mode · Stage {level} of {LEVEL_DEFINITIONS.length}+
            {bossActive ? ` · Boss: ${bossName}` : ''}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            {bossActive ? bossName : currentLevelCfg.title}
          </h1>
        </div>
        <button
          type="button"
          onClick={returnToMainPage}
          className="inline-flex h-10 items-center gap-2 self-start rounded-lg border border-slate-700 bg-slate-900 px-4 text-xs font-semibold text-slate-200 transition-colors hover:border-cyan-500/50 hover:text-cyan-300 md:self-auto whitespace-nowrap shrink-0"
        >
          <Home className="h-4 w-4" />
          <span>Back to Main Page</span>
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0D1424] shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 bg-[#0B1120] px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-6 sm:gap-8">
            <div>
              <span className="block text-xs text-slate-400">Score</span>
              <span className="font-mono text-xl font-bold text-white tabular-nums">
                {score.toLocaleString()}
              </span>
            </div>

            <div>
              <span className="block text-xs text-slate-400">Level</span>
              <span className="font-mono text-xl font-bold text-cyan-400 tabular-nums">
                {String(level).padStart(2, '0')}
                <span className="ml-1.5 font-sans text-xs font-medium text-slate-400">
                  · {currentLevelCfg.title}
                </span>
              </span>
            </div>

            <div>
              <span className="block text-xs text-slate-400">Lives</span>
              <div className="mt-0.5 flex items-center gap-1.5">
                {Array.from({ length: Math.max(maxLives, lives) }).map((_, idx) => (
                  <Heart
                    key={idx}
                    className={`h-4 w-4 transition-colors ${
                      idx < lives
                        ? 'fill-rose-500 text-rose-500'
                        : 'fill-slate-800 text-slate-700'
                    }`}
                  />
                ))}
                <span className="ml-1 font-mono text-sm font-semibold text-slate-200 tabular-nums">
                  {lives}/{Math.max(maxLives, lives)}
                </span>
              </div>
            </div>

            <div className="hidden sm:block">
              <span className="block text-xs text-slate-400">Balls</span>
              <span className="font-mono text-xl font-bold text-cyan-300 tabular-nums">
                {activeBalls}
              </span>
            </div>

            {expandTimeLeft > 0 && (
              <div>
                <span className="block text-xs text-slate-400">2x Paddle</span>
                <span className="font-mono text-xl font-bold text-purple-400 tabular-nums">
                  {expandTimeLeft}s
                </span>
              </div>
            )}

            {explosionTimeLeft > 0 && (
              <div>
                <span className="block text-xs text-slate-400">DOM Blast</span>
                <span className="font-mono text-xl font-bold text-orange-400 tabular-nums">
                  {explosionTimeLeft}s
                </span>
              </div>
            )}

            <div className="hidden sm:block">
              <span className="block text-xs text-slate-400">Bugs Left</span>
              <span className="font-mono text-xl font-bold text-amber-300 tabular-nums">
                {bugsRemaining}
              </span>
            </div>

            <div className="hidden md:block">
              <span className="block text-xs text-slate-400">Best</span>
              <span className="font-mono text-xl font-bold text-slate-300 tabular-nums">
                {Math.max(bestScore, score).toLocaleString()}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-cyan-400 whitespace-nowrap shrink-0"
            >
              {muted ? <VolumeX className="h-4 w-4 text-slate-400" /> : <Volume2 className="h-4 w-4 text-cyan-400" />}
              <span className="hidden sm:inline">{muted ? 'Muted' : 'Sound'}</span>
            </button>

            {(gameState === 'PLAYING' || gameState === 'PAUSED') && (
              <button
                type="button"
                onClick={togglePause}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-cyan-400 whitespace-nowrap shrink-0"
              >
                {gameState === 'PAUSED' ? (
                  <>
                    <Play className="h-4 w-4 text-cyan-400" />
                    <span>Resume</span>
                  </>
                ) : (
                  <>
                    <Pause className="h-4 w-4 text-slate-300" />
                    <span>Pause</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => startNewGame(selectedStartLevel)}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-cyan-400 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-4 w-4 text-slate-300" />
              <span>Restart</span>
            </button>

            {gameState !== 'TITLE_MENU' && (
              <button
                type="button"
                onClick={returnToMainPage}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3.5 text-xs font-medium text-slate-200 transition-colors hover:border-cyan-500/50 hover:text-cyan-300 focus-visible:outline-2 focus-visible:outline-cyan-400 whitespace-nowrap shrink-0"
              >
                <Home className="h-4 w-4 text-slate-300" />
                <span>Main Page</span>
              </button>
            )}
          </div>
        </div>

        {bossActive && (
          <div className="border-b border-slate-800 bg-[#090F1D] px-4 py-2.5 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-display font-bold tracking-wide text-white">
                  {bossName}
                </span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span
                  className={`font-mono font-semibold ${
                    bossTone === 'rose'
                      ? 'text-rose-400'
                      : bossTone === 'orange'
                      ? 'text-orange-400'
                      : bossTone === 'purple'
                      ? 'text-purple-400'
                      : 'text-cyan-400'
                  }`}
                >
                  {bossPhaseLabel}
                </span>
                {bossShieldNodes !== null && (
                  <>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span
                      className={`font-mono font-semibold ${
                        bossShieldNodes > 0 ? 'text-purple-300' : 'text-cyan-300'
                      }`}
                    >
                      {bossShieldNodes > 0
                        ? `SHIELDED · ${bossShieldNodes}/4 NODES`
                        : 'CORE VULNERABLE'}
                    </span>
                  </>
                )}
              </div>
              <span className="font-mono font-bold text-slate-100 tabular-nums">
                HP {bossHp} / {bossMaxHp}
              </span>
            </div>
            <div className="mt-1.5 h-3 w-full overflow-hidden rounded-md bg-slate-900 ring-1 ring-slate-800">
              <div
                className={`h-full transition-all duration-150 ${
                  bossShieldNodes && bossShieldNodes > 0
                    ? 'bg-purple-600'
                    : bossTone === 'rose'
                    ? 'bg-rose-500'
                    : bossTone === 'orange'
                    ? 'bg-orange-500'
                    : bossTone === 'purple'
                    ? 'bg-purple-500'
                    : 'bg-cyan-400'
                }`}
                style={{
                  width: `${Math.max(0, Math.min(100, (bossHp / Math.max(1, bossMaxHp)) * 100))}%`,
                }}
              />
            </div>
          </div>
        )}

        <div className="relative w-full bg-[#060A13]">
          <canvas
            ref={canvasRef}
            onPointerMove={(e) => {
              if (e.pointerType === 'mouse' || e.buttons > 0) {
                handleCanvasPointerMove(e.clientX, e.clientY);
              }
            }}
            onClick={() => {
              if (gameState !== 'PLAYING') return;
              if (touchDraggedRef.current) {
                touchDraggedRef.current = false;
                return;
              }
              if (ballWaitingLaunch) {
                launchBall();
              }
            }}
            onTouchStart={(e) => {
              touchDraggedRef.current = false;
              if (e.touches[0]) {
                handleCanvasPointerMove(e.touches[0].clientX, e.touches[0].clientY);
              }
            }}
            onTouchMove={(e) => {
              touchDraggedRef.current = true;
              if (e.touches[0]) {
                handleCanvasPointerMove(e.touches[0].clientX, e.touches[0].clientY);
              }
            }}
            style={{ touchAction: 'none' }}
            className="block aspect-[5/3] w-full cursor-crosshair select-none"
          />

          {gameState === 'PLAYING' && bossBannerVisible && (
            <div className="pointer-events-none absolute inset-x-0 bottom-28 flex justify-center px-3">
              <div className="rounded-lg border border-purple-500/50 bg-slate-950/92 px-5 py-2.5 text-center text-xs font-bold text-cyan-200 backdrop-blur-sm">
                {bossName === 'DARK WEB – THE CORRUPTED CORE'
                  ? 'DARK WEB – THE CORRUPTED CORE Awakens! Destroy all 4 Security Nodes to shatter its shield!'
                  : 'Secret Phase Unlocked — Defeat MEGA GLITCH and dodge its red energy waves!'}
              </div>
            </div>
          )}

          {gameState === 'PLAYING' && heartLostAiming && ballWaitingLaunch && (
            <div className="pointer-events-none absolute inset-x-0 bottom-16 flex justify-center px-3">
              <div className="rounded-lg border border-rose-500/40 bg-slate-950/90 px-4 py-2 text-center text-xs font-medium text-rose-200 backdrop-blur-sm">
                Ball fell! Aim the arrow with Mouse, Drag, or Q/E (↑/↓), then Click, Tap, or press Space to launch
              </div>
            </div>
          )}

          {gameState === 'PLAYING' && !heartLostAiming && ballWaitingLaunch && (
            <div className="pointer-events-none absolute inset-x-0 bottom-16 flex justify-center px-3">
              <div className="rounded-lg border border-cyan-500/30 bg-slate-950/85 px-4 py-2 text-center text-xs font-medium text-cyan-200 backdrop-blur-sm">
                Aim the arrow with Q/E or Mouse above paddle, then press Space, Click, or Tap to launch
              </div>
            </div>
          )}

          {gameState === 'TITLE_MENU' && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
              <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-[#0D1424]/95 p-6 text-center shadow-2xl sm:p-8">
                <p className="text-xs font-medium text-cyan-400">
                  3 Lives · 10 Points Per Brick · Multi-Input Controls
                </p>
                <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
                  Ready to Break Some Bugs?
                </h2>
                <p className="mt-2 text-sm text-slate-300">
                  Move your paddle with Arrow keys, A/D, mouse pointer, or touch drag. Clear all bricks to advance to faster, denser stages.
                </p>

                <div className="mt-5">
                  <span className="block text-xs font-medium text-slate-400">
                    Starting Stage
                  </span>
                  <div className="mt-2 flex flex-wrap justify-center gap-1.5">
                    {LEVEL_DEFINITIONS.map((lvl) => (
                      <button
                        key={lvl.level}
                        type="button"
                        onClick={() => onSelectStartLevel(lvl.level)}
                        className={`h-9 rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          selectedStartLevel === lvl.level
                            ? 'bg-cyan-500 text-slate-950'
                            : 'border border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500 hover:text-white'
                        }`}
                      >
                        Level {lvl.level}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => startNewGame(selectedStartLevel)}
                    className="inline-flex h-11 items-center gap-2 rounded-xl bg-cyan-500 px-6 text-sm font-bold text-slate-950 transition-colors hover:bg-cyan-400 focus-visible:outline-2 focus-visible:outline-cyan-300 whitespace-nowrap shrink-0"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>Start Game</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {gameState === 'PAUSED' && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
              <div className="w-full max-w-sm rounded-2xl border border-slate-800 bg-[#0D1424] p-6 text-center shadow-2xl">
                <h2 className="text-2xl font-bold text-white">Game Paused</h2>
                <p className="mt-2 text-sm text-slate-400">
                  Level {level} · {bugsRemaining} bugs remaining
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={togglePause}
                    className="inline-flex h-11 items-center gap-2 rounded-xl bg-cyan-500 px-5 text-sm font-bold text-slate-950 transition-colors hover:bg-cyan-400 whitespace-nowrap shrink-0"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>Resume</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => startNewGame(selectedStartLevel)}
                    className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 text-sm font-semibold text-slate-200 transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
                  >
                    <span>Restart</span>
                  </button>
                  <button
                    type="button"
                    onClick={returnToMainPage}
                    className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 text-sm font-semibold text-slate-200 transition-colors hover:border-cyan-500/50 hover:text-cyan-300 whitespace-nowrap shrink-0"
                  >
                    <Home className="h-4 w-4" />
                    <span>Main Page</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {gameState === 'LEVEL_COMPLETE' && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
              <div className="w-full max-w-md rounded-2xl border border-cyan-500/30 bg-[#0D1424] p-6 text-center shadow-2xl sm:p-8">
                <p className="text-xs font-semibold text-emerald-400">
                  {level === 5
                    ? 'Stage 5 + DARK WEB – THE CORRUPTED CORE Cleared'
                    : level === 3
                    ? 'Stage 3 + Secret Boss MEGA GLITCH Cleared'
                    : 'Stage Cleared · Zero Remaining Bugs'}
                </p>
                <h2 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
                  Level {level} Complete
                </h2>
                <p className="mt-2 text-sm text-slate-300">
                  Current Score: <span className="font-mono font-bold text-white tabular-nums">{score}</span> · Next up: {getLevelConfig(level + 1).title}
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={advanceNextLevel}
                    className="inline-flex h-11 items-center gap-2 rounded-xl bg-cyan-500 px-6 text-sm font-bold text-slate-950 transition-colors hover:bg-cyan-400 whitespace-nowrap shrink-0"
                  >
                    <Zap className="h-4 w-4" />
                    <span>Start Level {level + 1}</span>
                  </button>
                  <button
                    type="button"
                    onClick={returnToMainPage}
                    className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 text-sm font-semibold text-slate-200 transition-colors hover:border-cyan-500/50 hover:text-cyan-300 whitespace-nowrap shrink-0"
                  >
                    <Home className="h-4 w-4" />
                    <span>Main Page</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {gameState === 'GAME_OVER' && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm">
              <div className="w-full max-w-md rounded-2xl border border-rose-500/30 bg-[#0D1424] p-6 text-center shadow-2xl sm:p-7">
                <p className="text-xs font-semibold text-rose-400">
                  Out of Lives · Production Alert
                </p>
                <h2 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
                  Game Over
                </h2>
                <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-center">
                  <div>
                    <span className="block text-xs text-slate-400">Score</span>
                    <span className="font-mono text-lg font-bold text-white tabular-nums">
                      {score}
                    </span>
                  </div>
                  <div>
                    <span className="block text-xs text-slate-400">Level</span>
                    <span className="font-mono text-lg font-bold text-cyan-400 tabular-nums">
                      {level}
                    </span>
                  </div>
                  <div>
                    <span className="block text-xs text-slate-400">Bugs Fixed</span>
                    <span className="font-mono text-lg font-bold text-amber-300 tabular-nums">
                      {bugsDestroyed}
                    </span>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-slate-400">
                  {(Object.keys(BUG_CATEGORIES) as BugCategory[]).map((cat) => (
                    <span key={cat} className="tabular-nums">
                      <span className={BUG_CATEGORIES[cat].textClass}>
                        {BUG_CATEGORIES[cat].shortTag}
                      </span>{' '}
                      {categoryCounts[cat]}
                    </span>
                  ))}
                </div>

                {score > 0 && !scoreSaved ? (
                  <form onSubmit={handleSaveScoreSubmit} className="mt-4 flex items-center gap-2">
                    <input
                      type="text"
                      maxLength={10}
                      value={playerName}
                      onChange={(e) => setPlayerName(e.target.value)}
                      placeholder="Tag (e.g. DEV)"
                      aria-label="Player name for high score board"
                      className="h-10 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 font-mono text-sm uppercase text-white focus:border-cyan-400 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="h-10 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-4 text-xs font-semibold text-cyan-300 transition-colors hover:bg-cyan-500/25 whitespace-nowrap shrink-0"
                    >
                      Save Score
                    </button>
                  </form>
                ) : scoreSaved ? (
                  <p className="mt-4 text-xs font-medium text-emerald-400">
                    Score recorded on the local arcade leaderboard.
                  </p>
                ) : null}

                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => startNewGame(selectedStartLevel)}
                    className="inline-flex h-11 items-center gap-2 rounded-xl bg-cyan-500 px-6 text-sm font-bold text-slate-950 transition-colors hover:bg-cyan-400 whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>Play Again</span>
                  </button>
                  <button
                    type="button"
                    onClick={returnToMainPage}
                    className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-5 text-sm font-semibold text-slate-200 transition-colors hover:border-cyan-500/50 hover:text-cyan-300 whitespace-nowrap shrink-0"
                  >
                    <Home className="h-4 w-4" />
                    <span>Main Page</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 bg-[#0B1120] px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
            <span>Move: Arrows / A-D</span>
            <span aria-hidden="true">·</span>
            <span>Aim Arrow: Q-E / ↑-↓ / Mouse</span>
            <span aria-hidden="true">·</span>
            <span>Touch Drag</span>
          </div>

          <div className="flex items-center gap-2">
            {gameState === 'PLAYING' && ballWaitingLaunch && (
              <button
                type="button"
                aria-label="Aim arrow left"
                onPointerDown={() => {
                  simRef.current.touchAimDir = -1;
                }}
                onPointerUp={() => {
                  simRef.current.touchAimDir = 0;
                }}
                onPointerLeave={() => {
                  simRef.current.touchAimDir = 0;
                }}
                onPointerCancel={() => {
                  simRef.current.touchAimDir = 0;
                }}
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-200 active:bg-rose-500 active:text-slate-950"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              aria-label="Move paddle left"
              onPointerDown={() => {
                simRef.current.touchMoveDir = -1;
              }}
              onPointerUp={() => {
                simRef.current.touchMoveDir = 0;
              }}
              onPointerLeave={() => {
                simRef.current.touchMoveDir = 0;
              }}
              onPointerCancel={() => {
                simRef.current.touchMoveDir = 0;
              }}
              className="inline-flex h-11 w-12 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200 active:bg-cyan-500 active:text-slate-950"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => {
                if (gameState === 'TITLE_MENU') {
                  startNewGame(selectedStartLevel);
                } else if (gameState === 'LEVEL_COMPLETE') {
                  advanceNextLevel();
                } else {
                  launchBall();
                }
              }}
              className="inline-flex h-11 items-center justify-center rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-4 text-xs font-semibold text-cyan-300 active:bg-cyan-500 active:text-slate-950 whitespace-nowrap shrink-0"
            >
              {gameState === 'TITLE_MENU'
                ? 'Start'
                : gameState === 'LEVEL_COMPLETE'
                ? 'Next Stage'
                : 'Launch Ball'}
            </button>

            <button
              type="button"
              aria-label="Move paddle right"
              onPointerDown={() => {
                simRef.current.touchMoveDir = 1;
              }}
              onPointerUp={() => {
                simRef.current.touchMoveDir = 0;
              }}
              onPointerLeave={() => {
                simRef.current.touchMoveDir = 0;
              }}
              onPointerCancel={() => {
                simRef.current.touchMoveDir = 0;
              }}
              className="inline-flex h-11 w-12 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200 active:bg-cyan-500 active:text-slate-950"
            >
              <ChevronRight className="h-5 w-5" />
            </button>

            {gameState === 'PLAYING' && ballWaitingLaunch && (
              <button
                type="button"
                aria-label="Aim arrow right"
                onPointerDown={() => {
                  simRef.current.touchAimDir = 1;
                }}
                onPointerUp={() => {
                  simRef.current.touchAimDir = 0;
                }}
                onPointerLeave={() => {
                  simRef.current.touchAimDir = 0;
                }}
                onPointerCancel={() => {
                  simRef.current.touchAimDir = 0;
                }}
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-200 active:bg-rose-500 active:text-slate-950"
              >
                <RotateCw className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
