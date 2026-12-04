import { BugCategory, BugDefinition, Difficulty, DifficultyConfig, LevelDefinition } from './types';

export const DIFFICULTY_CONFIGS: Record<Difficulty, DifficultyConfig> = {
  easy: {
    id: 'easy',
    label: 'Easy',
    tagline: 'Relaxed ball speed and wider paddle for warm-up runs',
    speedMultiplier: 0.84,
    paddleWidthDelta: 28,
    extraArmoredChance: 0,
    ballLabel: '0.84x Speed',
    paddleLabel: '+28px Paddle',
  },
  normal: {
    id: 'normal',
    label: 'Normal',
    tagline: 'Classic arcade pacing across all five bug types',
    speedMultiplier: 1,
    paddleWidthDelta: 0,
    extraArmoredChance: 0,
    ballLabel: '1.0x Speed',
    paddleLabel: 'Standard Paddle',
  },
  hard: {
    id: 'hard',
    label: 'Hard',
    tagline: 'High-velocity rebounds, narrower paddle, extra armored bugs',
    speedMultiplier: 1.22,
    paddleWidthDelta: -18,
    extraArmoredChance: 0.2,
    ballLabel: '1.22x Speed',
    paddleLabel: '-18px Paddle',
  },
};

export const BUG_CATEGORIES: Record<BugCategory, BugDefinition> = {
  html: {
    id: 'html',
    name: 'HTML Errors',
    shortTag: 'HTML',
    color: '#F97316',
    glowColor: 'rgba(249, 115, 22, 0.45)',
    surfaceTint: 'rgba(249, 115, 22, 0.14)',
    borderTint: 'rgba(249, 115, 22, 0.45)',
    textClass: 'text-orange-400',
    points: 10,
    samples: ['<div>?', 'no alt', 'bad DOM', '</form>'],
    description:
      'Malformed markup, unclosed tags, duplicate IDs, and missing semantic landmarks that break layout trees and screen readers.',
    impact: 'Breaks accessibility and DOM structure',
  },
  css: {
    id: 'css',
    name: 'CSS Problems',
    shortTag: 'CSS',
    color: '#06B6D4',
    glowColor: 'rgba(6, 182, 212, 0.45)',
    surfaceTint: 'rgba(6, 182, 212, 0.14)',
    borderTint: 'rgba(6, 182, 212, 0.45)',
    textClass: 'text-cyan-400',
    points: 10,
    samples: ['z:9999', 'overflow', '!imp', 'clip'],
    description:
      'Runaway z-index layers, collapsed flex containers, horizontal overflow leaks, and unresponsive breakpoints.',
    impact: 'Distorts layout and hides controls',
  },
  js: {
    id: 'js',
    name: 'JavaScript Errors',
    shortTag: 'JS',
    color: '#FACC15',
    glowColor: 'rgba(250, 204, 21, 0.45)',
    surfaceTint: 'rgba(250, 204, 21, 0.13)',
    borderTint: 'rgba(250, 204, 21, 0.45)',
    textClass: 'text-yellow-300',
    points: 10,
    samples: ['NaN', 'null.id', 'loop()', 'async!'],
    description:
      'Uncaught TypeErrors, undefined state references, memory leaks, and unhandled promise rejections halting execution.',
    impact: 'Freezes interactivity and state',
  },
  link: {
    id: 'link',
    name: 'Broken Links',
    shortTag: '404',
    color: '#F43F5E',
    glowColor: 'rgba(244, 63, 94, 0.45)',
    surfaceTint: 'rgba(244, 63, 94, 0.14)',
    borderTint: 'rgba(244, 63, 94, 0.45)',
    textClass: 'text-rose-400',
    points: 10,
    samples: ['404', 'dead URL', '502', 'timeout'],
    description:
      'Dead navigation routes, missing media assets, stale redirects, and unreachable API endpoints interrupting user journeys.',
    impact: 'Strands visitors on dead ends',
  },
  security: {
    id: 'security',
    name: 'Security Issues',
    shortTag: 'SEC',
    color: '#A855F7',
    glowColor: 'rgba(168, 85, 247, 0.5)',
    surfaceTint: 'rgba(168, 85, 247, 0.16)',
    borderTint: 'rgba(168, 85, 247, 0.5)',
    textClass: 'text-purple-400',
    points: 10,
    samples: ['XSS', 'CORS*', 'SQLi', 'leak'],
    description:
      'Unsanitized script inputs, permissive CORS wildcards, exposed tokens, and missing transport headers requiring armored hits.',
    impact: 'Exposes user data and sessions',
  },
};

export const BUG_ORDER: BugCategory[] = ['security', 'js', 'link', 'css', 'html'];

export const LEVEL_DEFINITIONS: LevelDefinition[] = [
  {
    level: 1,
    title: 'Landing Page Audit',
    subtitle: 'Warm-up crawl across static markup and stylesheets',
    rows: 4,
    cols: 8,
    ballSpeed: 370,
    paddleWidth: 132,
    armoredChance: 0,
    description:
      'Clear 32 surface-level HTML, CSS, JS, and 404 bugs at steady arcade speed.',
    pattern: 'standard',
  },
  {
    level: 2,
    title: 'Checkout Flow Crunch',
    subtitle: 'Dense script exceptions and broken payment routes',
    rows: 5,
    cols: 9,
    ballSpeed: 415,
    paddleWidth: 124,
    armoredChance: 0.15,
    description:
      'Introduces armored Security bricks requiring two clean strikes to shatter.',
    pattern: 'checker',
  },
  {
    level: 3,
    title: 'Legacy Portal Fortress',
    subtitle: 'Reinforced security shields guarding tangled DOM layers',
    rows: 6,
    cols: 9,
    ballSpeed: 455,
    paddleWidth: 116,
    armoredChance: 0.28,
    description:
      'Tighter paddle width and faster ball velocity across 50+ stacked bug bricks.',
    pattern: 'fortress',
  },
  {
    level: 4,
    title: 'API Gateway Siege',
    subtitle: 'High-speed diamond formation packed with CORS and 502 traps',
    rows: 6,
    cols: 10,
    ballSpeed: 495,
    paddleWidth: 110,
    armoredChance: 0.36,
    description:
      'Precision bank shots are essential to penetrate the core vulnerability cluster.',
    pattern: 'diamond',
  },
  {
    level: 5,
    title: 'Production Cluster Meltdown',
    subtitle: 'Full-stack swarm of armored exploits and race conditions',
    rows: 7,
    cols: 10,
    ballSpeed: 535,
    paddleWidth: 104,
    armoredChance: 0.45,
    description:
      'Maximum bug density across all five categories. Every cleared brick still pays +10 pts.',
    pattern: 'swarm',
  },
];

export function getLevelConfig(levelNumber: number): LevelDefinition {
  if (levelNumber <= LEVEL_DEFINITIONS.length) {
    return LEVEL_DEFINITIONS[levelNumber - 1];
  }
  const extra = levelNumber - LEVEL_DEFINITIONS.length;
  const patterns: LevelDefinition['pattern'][] = ['swarm', 'fortress', 'diamond', 'checker'];
  return {
    level: levelNumber,
    title: `Overtime Patch Wave ${extra}`,
    subtitle: 'Escalating post-release bug wave with peak ball velocity',
    rows: 7,
    cols: 10,
    ballSpeed: Math.min(680, 540 + extra * 24),
    paddleWidth: Math.max(84, 104 - extra * 4),
    armoredChance: Math.min(0.65, 0.45 + extra * 0.05),
    description:
      'Endless arcade difficulty scaling with faster rebounds and heavily armored security blocks.',
    pattern: patterns[(extra - 1) % patterns.length],
  };
}
