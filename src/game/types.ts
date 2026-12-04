export type BugCategory = 'html' | 'css' | 'js' | 'link' | 'security';

export type Difficulty = 'easy' | 'normal' | 'hard';

export interface DifficultyConfig {
  id: Difficulty;
  label: string;
  tagline: string;
  speedMultiplier: number;
  paddleWidthDelta: number;
  extraArmoredChance: number;
  ballLabel: string;
  paddleLabel: string;
}

export type GameState =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'LEVEL_COMPLETE'
  | 'GAME_OVER';

export interface BugDefinition {
  id: BugCategory;
  name: string;
  shortTag: string;
  color: string;
  glowColor: string;
  surfaceTint: string;
  borderTint: string;
  textClass: string;
  points: number;
  samples: string[];
  description: string;
  impact: string;
}

export interface Brick {
  id: string;
  row: number;
  col: number;
  x: number;
  y: number;
  width: number;
  height: number;
  category: BugCategory;
  label: string;
  hp: number;
  maxHp: number;
  alive: boolean;
  hitFlash: number;
}

export interface LevelDefinition {
  level: number;
  title: string;
  subtitle: string;
  rows: number;
  cols: number;
  ballSpeed: number;
  paddleWidth: number;
  armoredChance: number;
  description: string;
  pattern: 'standard' | 'checker' | 'fortress' | 'diamond' | 'swarm';
}

export interface HighScoreEntry {
  id: string;
  player: string;
  score: number;
  level: number;
  bugsDestroyed: number;
  difficulty?: Difficulty;
  date: string;
}

export type BossPhase = 'NORMAL' | 'ANGRY' | 'CRITICAL';

export interface BossCodeFragment {
  angle: number;
  radiusX: number;
  radiusY: number;
  speed: number;
  text: string;
  color: string;
  size: number;
}

export interface BossEnergyWave {
  x: number;
  y: number;
  vy: number;
  width: number;
  height: number;
  phase: BossPhase;
  age: number;
}

export interface BossPixelDebris {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  decay: number;
  rot: number;
  vRot: number;
}

export interface MegaGlitchBoss {
  name: string;
  x: number;
  y: number;
  baseY: number;
  vx: number;
  bodyWidth: number;
  bodyHeight: number;
  hp: number;
  maxHp: number;
  displayHp: number;
  phase: BossPhase;
  animTime: number;
  introTimer: number;
  hitFlash: number;
  glitchBurst: number;
  attackWindup: number;
  attackCooldown: number;
  attackFlash: number;
  defeated: boolean;
  defeatTimer: number;
  hitCooldown: number;
  fragments: BossCodeFragment[];
  waves: BossEnergyWave[];
  debris: BossPixelDebris[];
}

export type DarkWebPhase = 'Awakening' | 'Corrupted Core' | 'System Overload';

export type DarkWebAttackType =
  | 'virus_rain'
  | 'portal_attack'
  | 'tentacle_strike'
  | 'screen_corruption';

export interface SecurityNode {
  id: number;
  offsetX: number;
  offsetY: number;
  x: number;
  y: number;
  radius: number;
  hp: number;
  maxHp: number;
  hitFlash: number;
  hitCooldown: number;
  orbitPhase: number;
}

export interface FloatingMonitor {
  offsetX: number;
  offsetY: number;
  width: number;
  height: number;
  tilt: number;
  bobPhase: number;
  label: string;
}

export interface VirusProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  age: number;
}

export interface TempObstacle {
  x: number;
  y: number;
  width: number;
  height: number;
  remaining: number;
  duration: number;
  hp: number;
  hitFlash: number;
}

export interface TempBarrier {
  x: number;
  y: number;
  width: number;
  height: number;
  windup: number;
  remaining: number;
  duration: number;
  hitFlash: number;
}

export interface DarkWebBoss {
  name: string;
  x: number;
  y: number;
  baseY: number;
  vx: number;
  bodyWidth: number;
  bodyHeight: number;
  hp: number;
  maxHp: number;
  displayHp: number;
  phase: DarkWebPhase;
  animTime: number;
  introTimer: number;
  hitFlash: number;
  shieldFlash: number;
  glitchBurst: number;
  tentacleStrikeAnim: number;
  portalFlareAnim: number;
  screenCorruptionTimer: number;
  attackCooldown: number;
  nextAttackIndex: number;
  defeated: boolean;
  defeatTimer: number;
  hitCooldown: number;
  nodes: SecurityNode[];
  monitors: FloatingMonitor[];
  projectiles: VirusProjectile[];
  obstacles: TempObstacle[];
  barriers: TempBarrier[];
  debris: BossPixelDebris[];
}
