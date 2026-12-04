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
