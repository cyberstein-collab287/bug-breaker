import { BUG_CATEGORIES, BUG_ORDER, getLevelConfig } from './bugs';
import { Brick, BugCategory } from './types';

export const ARENA_WIDTH = 900;
export const ARENA_HEIGHT = 540;

function pickCategoryForCell(row: number, col: number, level: number): BugCategory {
  const baseIdx = (row + Math.floor((col + level) / 3)) % BUG_ORDER.length;
  if (row === 0 && level >= 2) {
    return col % 2 === 0 ? 'security' : 'js';
  }
  return BUG_ORDER[baseIdx];
}

function shouldPlaceBrick(
  pattern: string,
  row: number,
  col: number,
  rows: number,
  cols: number
): boolean {
  switch (pattern) {
    case 'checker':
      if (row >= rows - 2 && (row + col) % 4 === 0) return false;
      return true;
    case 'fortress':
      if ((row === 2 || row === 3) && (col === 0 || col === cols - 1)) return false;
      if (row === rows - 1 && col % 3 === 1) return false;
      return true;
    case 'diamond': {
      const centerCol = (cols - 1) / 2;
      const dist = Math.abs(col - centerCol);
      if (row === 0 && dist > 2.5) return false;
      if (row === rows - 1 && dist > 2.5) return false;
      return true;
    }
    case 'swarm':
      if (row === 2 && (col === 2 || col === cols - 3)) return false;
      return true;
    case 'standard':
    default:
      return true;
  }
}

export function buildLevelBricks(
  levelNumber: number,
  extraArmoredChance = 0
): Brick[] {
  const config = getLevelConfig(levelNumber);
  const { rows, cols, pattern, armoredChance } = config;
  const effectiveArmoredChance = Math.min(0.85, armoredChance + extraArmoredChance);

  const horizontalMargin = 36;
  const topOffset = 52;
  const gapX = 8;
  const gapY = 8;
  const usableWidth = ARENA_WIDTH - horizontalMargin * 2 - gapX * (cols - 1);
  const brickWidth = Math.floor(usableWidth / cols);
  const totalGridWidth = brickWidth * cols + gapX * (cols - 1);
  const startX = Math.floor((ARENA_WIDTH - totalGridWidth) / 2);
  const brickHeight = rows >= 7 ? 26 : 30;

  const bricks: Brick[] = [];

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (!shouldPlaceBrick(pattern, row, col, rows, cols)) continue;

      const category = pickCategoryForCell(row, col, levelNumber);
      const bugDef = BUG_CATEGORIES[category];
      const label = bugDef.samples[(row * 3 + col + levelNumber) % bugDef.samples.length];

      const hash = ((row * 17 + col * 31 + levelNumber * 13) % 100) / 100;
      const isArmored =
        effectiveArmoredChance > 0 &&
        (category === 'security' || row <= 1) &&
        hash < effectiveArmoredChance;

      const hp = isArmored ? 2 : 1;

      bricks.push({
        id: `L${levelNumber}-${row}-${col}`,
        row,
        col,
        x: startX + col * (brickWidth + gapX),
        y: topOffset + row * (brickHeight + gapY),
        width: brickWidth,
        height: brickHeight,
        category,
        label,
        hp,
        maxHp: hp,
        alive: true,
        hitFlash: 0,
      });
    }
  }

  return bricks;
}
