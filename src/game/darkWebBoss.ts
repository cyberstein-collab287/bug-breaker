import {
  BossPixelDebris,
  DarkWebBoss,
  DarkWebPhase,
  Difficulty,
  FloatingMonitor,
  SecurityNode,
} from './types';

export const DARK_WEB_MAX_HP = 500;
export const DARK_WEB_CORE_DAMAGE = 25;

export function createDarkWebBoss(
  arenaWidth: number,
  difficulty: Difficulty
): DarkWebBoss {
  const nodes: SecurityNode[] = [
    {
      id: 1,
      offsetX: -168,
      offsetY: -66,
      x: arenaWidth / 2 - 168,
      y: 98,
      radius: 20,
      hp: 2,
      maxHp: 2,
      hitFlash: 0,
      hitCooldown: 0,
      orbitPhase: 0,
    },
    {
      id: 2,
      offsetX: 168,
      offsetY: -66,
      x: arenaWidth / 2 + 168,
      y: 98,
      radius: 20,
      hp: 2,
      maxHp: 2,
      hitFlash: 0,
      hitCooldown: 0,
      orbitPhase: Math.PI * 0.5,
    },
    {
      id: 3,
      offsetX: -178,
      offsetY: 72,
      x: arenaWidth / 2 - 178,
      y: 236,
      radius: 20,
      hp: 2,
      maxHp: 2,
      hitFlash: 0,
      hitCooldown: 0,
      orbitPhase: Math.PI,
    },
    {
      id: 4,
      offsetX: 178,
      offsetY: 72,
      x: arenaWidth / 2 + 178,
      y: 236,
      radius: 20,
      hp: 2,
      maxHp: 2,
      hitFlash: 0,
      hitCooldown: 0,
      orbitPhase: Math.PI * 1.5,
    },
  ];

  const monitors: FloatingMonitor[] = [
    {
      offsetX: -138,
      offsetY: -88,
      width: 48,
      height: 32,
      tilt: -0.14,
      bobPhase: 0.4,
      label: '0xBAD',
    },
    {
      offsetX: 138,
      offsetY: -88,
      width: 48,
      height: 32,
      tilt: 0.14,
      bobPhase: 1.7,
      label: 'ERR!!',
    },
    {
      offsetX: -154,
      offsetY: 4,
      width: 44,
      height: 28,
      tilt: -0.08,
      bobPhase: 2.8,
      label: 'ROOT',
    },
    {
      offsetX: 154,
      offsetY: 4,
      width: 44,
      height: 28,
      tilt: 0.08,
      bobPhase: 3.9,
      label: 'DEAD',
    },
    {
      offsetX: -96,
      offsetY: 88,
      width: 46,
      height: 28,
      tilt: 0.09,
      bobPhase: 4.7,
      label: '403//',
    },
    {
      offsetX: 96,
      offsetY: 88,
      width: 46,
      height: 28,
      tilt: -0.09,
      bobPhase: 5.5,
      label: 'HALT',
    },
  ];

  return {
    name: 'DARK WEB – THE CORRUPTED CORE',
    x: arenaWidth / 2,
    y: 162,
    baseY: 162,
    vx: difficulty === 'hard' ? 74 : difficulty === 'easy' ? 46 : 58,
    bodyWidth: 214,
    bodyHeight: 118,
    hp: DARK_WEB_MAX_HP,
    maxHp: DARK_WEB_MAX_HP,
    displayHp: DARK_WEB_MAX_HP,
    phase: 'Awakening',
    animTime: 0,
    introTimer: 1.5,
    hitFlash: 0,
    shieldFlash: 0,
    glitchBurst: 0,
    tentacleStrikeAnim: 0,
    portalFlareAnim: 0,
    screenCorruptionTimer: 0,
    attackCooldown: 3.2,
    nextAttackIndex: 0,
    defeated: false,
    defeatTimer: 0,
    hitCooldown: 0,
    nodes,
    monitors,
    projectiles: [],
    obstacles: [],
    barriers: [],
    debris: [],
  };
}

export function getDarkWebPhase(hp: number, maxHp: number): DarkWebPhase {
  const ratio = hp / maxHp;
  if (ratio <= 0.34) return 'System Overload';
  if (ratio <= 0.68) return 'Corrupted Core';
  return 'Awakening';
}

export function getDarkWebShieldActive(boss: DarkWebBoss): boolean {
  return boss.nodes.some((n) => n.hp > 0);
}

export function getDarkWebCoreBox(boss: DarkWebBoss): {
  x: number;
  y: number;
  width: number;
  height: number;
} {
  const pad = getDarkWebShieldActive(boss) ? 14 : 0;
  return {
    x: boss.x - boss.bodyWidth / 2 - pad,
    y: boss.y - boss.bodyHeight / 2 - pad,
    width: boss.bodyWidth + pad * 2,
    height: boss.bodyHeight + pad * 2,
  };
}

export function spawnDarkWebDefeatDebris(
  boss: DarkWebBoss,
  reducedMotion: boolean
): BossPixelDebris[] {
  const palette = ['#F43F5E', '#A855F7', '#581C87', '#FACC15', '#0F0720', '#FFFFFF'];
  const debris: BossPixelDebris[] = [];
  const step = reducedMotion ? 18 : 10;

  for (let px = boss.x - 170; px <= boss.x + 170; px += step) {
    for (let py = boss.y - 80; py <= boss.y + 80; py += step) {
      const normDist = Math.hypot((px - boss.x) / 170, (py - boss.y) / 80);
      if (normDist > 1) continue;
      if (Math.random() < 0.18) continue;

      const angle = Math.atan2(py - boss.y, px - boss.x) + (Math.random() - 0.5) * 0.65;
      const speed = 85 + Math.random() * 270;
      debris.push({
        x: px,
        y: py,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 75,
        size: 6 + Math.floor(Math.random() * 7),
        color: palette[Math.floor(Math.random() * palette.length)],
        alpha: 1,
        decay: 0.48 + Math.random() * 0.35,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 11,
      });
    }
  }

  return debris;
}

function drawDigitalPortal(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  t: number,
  flare: number,
  phase: DarkWebPhase
) {
  ctx.save();
  ctx.translate(px, py);

  const rx = 28 + flare * 8;
  const ry = 74 + flare * 12;

  const aura = ctx.createRadialGradient(0, 0, 8, 0, 0, ry + 18);
  aura.addColorStop(0, 'rgba(244, 63, 94, 0.45)');
  aura.addColorStop(0.55, 'rgba(126, 34, 206, 0.32)');
  aura.addColorStop(1, 'rgba(7, 3, 15, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx + 26, ry + 18, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#05020B';
  ctx.strokeStyle = phase === 'System Overload' ? '#FF1E42' : '#A855F7';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#F43F5E';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 6]);
  ctx.lineDashOffset = -t * 48;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx * 0.72, ry * 0.76, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  for (let i = 0; i < 6; i++) {
    const a = t * 2.6 + (Math.PI * 2 * i) / 6;
    const sx = Math.cos(a) * rx * 0.85;
    const sy = Math.sin(a) * ry * 0.85;
    ctx.fillStyle = i % 2 === 0 ? '#F43F5E' : '#C084FC';
    ctx.fillRect(sx - 2.5, sy - 2.5, 5, 5);
  }

  ctx.restore();
}

function drawMechanicalTentacle(
  ctx: CanvasRenderingContext2D,
  side: -1 | 1,
  index: 0 | 1 | 2,
  anchorX: number,
  anchorY: number,
  t: number,
  strikeAnim: number,
  phase: DarkWebPhase,
  isFlashing: boolean
) {
  const baseAngles = [-0.46, 0.04, 0.56];
  const baseLengths = [44, 52, 46];
  const segLen = baseLengths[index];
  const swaySpeed = phase === 'System Overload' ? 4.4 : phase === 'Corrupted Core' ? 3.2 : 2.3;
  const strikeBoost = index === 2 ? strikeAnim * 0.48 : strikeAnim * 0.22;

  const angle1 =
    baseAngles[index] +
    Math.sin(t * swaySpeed + index * 1.4) * 0.14 +
    strikeBoost;
  const angle2 =
    angle1 +
    Math.cos(t * swaySpeed * 1.15 + index) * 0.24 +
    (index === 2 ? strikeAnim * 0.55 : 0.18);

  const j1x = anchorX + Math.cos(angle1) * segLen * side;
  const j1y = anchorY + Math.sin(angle1) * segLen;
  const j2x = j1x + Math.cos(angle2) * (segLen * 0.92) * side;
  const j2y = j1y + Math.sin(angle2) * (segLen * 0.92);

  ctx.save();

  ctx.strokeStyle = isFlashing ? '#FFFFFF' : '#1A0B2E';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(anchorX, anchorY);
  ctx.lineTo(j1x, j1y);
  ctx.lineTo(j2x, j2y);
  ctx.stroke();

  ctx.strokeStyle = isFlashing ? '#FFFFFF' : '#7E22CE';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(anchorX, anchorY);
  ctx.lineTo(j1x, j1y);
  ctx.lineTo(j2x, j2y);
  ctx.stroke();

  ctx.strokeStyle = isFlashing ? '#FFFFFF' : '#F43F5E';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(anchorX, anchorY - 2);
  ctx.lineTo(j1x, j1y - 2);
  ctx.lineTo(j2x, j2y - 2);
  ctx.stroke();

  for (const [jx, jy] of [
    [j1x, j1y],
    [anchorX, anchorY],
  ]) {
    ctx.fillStyle = isFlashing ? '#FFFFFF' : '#090414';
    ctx.strokeStyle = isFlashing ? '#FFFFFF' : '#C084FC';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(jx, jy, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.translate(j2x, j2y);
  ctx.rotate(side === 1 ? angle2 : Math.PI - angle2);
  ctx.shadowColor = '#FF1E42';
  ctx.shadowBlur = 12;
  ctx.fillStyle = isFlashing ? '#FFFFFF' : '#FF1E42';
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.lineTo(24, -10);
  ctx.lineTo(14, -2);
  ctx.lineTo(22, 0);
  ctx.lineTo(14, 2);
  ctx.lineTo(24, 10);
  ctx.lineTo(0, 6);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawCorruptedScreen(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  tilt: number,
  label: string,
  t: number,
  isFlashing: boolean
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);

  ctx.fillStyle = isFlashing ? '#FFFFFF' : '#090314';
  ctx.strokeStyle = isFlashing ? '#FFFFFF' : '#A855F7';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 4);
  ctx.fill();
  ctx.stroke();

  if (!isFlashing) {
    ctx.fillStyle = 'rgba(244, 63, 94, 0.22)';
    const scanY = -h / 2 + 4 + ((Math.floor(t * 14) % 5) * (h - 10)) / 5;
    ctx.fillRect(-w / 2 + 3, scanY, w - 6, 3);

    ctx.fillStyle = '#F43F5E';
    ctx.font = '700 8.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, 1);
  }

  ctx.restore();
}

export function drawDarkWebBoss(
  ctx: CanvasRenderingContext2D,
  boss: DarkWebBoss,
  arenaWidth: number,
  arenaHeight: number,
  reducedMotion: boolean
) {
  const t = boss.animTime;

  for (const bar of boss.barriers) {
    ctx.save();
    if (bar.windup > 0) {
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.8)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(bar.x, bar.y, bar.width, bar.height);
      ctx.setLineDash([]);
    } else {
      const ratio = Math.max(0, Math.min(1, bar.remaining / bar.duration));
      ctx.shadowColor = '#FF1E42';
      ctx.shadowBlur = 12;
      ctx.fillStyle = bar.hitFlash > 0 ? '#FFFFFF' : 'rgba(127, 29, 29, 0.85)';
      ctx.strokeStyle = '#F43F5E';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(bar.x, bar.y, bar.width, bar.height, 4);
      ctx.fill();
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.fillStyle = '#FDA4AF';
      ctx.fillRect(bar.x + 4, bar.y + bar.height - 4, (bar.width - 8) * ratio, 2);
    }
    ctx.restore();
  }

  for (const obs of boss.obstacles) {
    const ratio = Math.max(0, Math.min(1, obs.remaining / obs.duration));
    ctx.save();
    ctx.shadowColor = '#A855F7';
    ctx.shadowBlur = 10;
    ctx.fillStyle = obs.hitFlash > 0 ? '#FFFFFF' : '#2E1065';
    ctx.strokeStyle = '#F43F5E';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(obs.x, obs.y, obs.width, obs.height, 5);
    ctx.fill();
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 9px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PORTAL LOCK', obs.x + obs.width / 2, obs.y + obs.height / 2);

    ctx.fillStyle = '#A855F7';
    ctx.fillRect(obs.x + 4, obs.y + obs.height - 3, (obs.width - 8) * ratio, 2);
    ctx.restore();
  }

  for (const proj of boss.projectiles) {
    ctx.save();
    ctx.translate(proj.x, proj.y);
    ctx.rotate(proj.age * 4);
    ctx.shadowColor = '#FF1E42';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#2E1065';
    ctx.strokeStyle = '#FF1E42';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, proj.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F43F5E';
    ctx.fillRect(-proj.radius - 2, -2, proj.radius * 2 + 4, 4);
    ctx.fillRect(-2, -proj.radius - 2, 4, proj.radius * 2 + 4);
    ctx.restore();
  }

  for (const d of boss.debris) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, d.alpha);
    ctx.translate(d.x, d.y);
    ctx.rotate(d.rot);
    ctx.fillStyle = d.color;
    ctx.shadowColor = d.color;
    ctx.shadowBlur = 7;
    ctx.fillRect(-d.size / 2, -d.size / 2, d.size, d.size);
    ctx.restore();
  }

  if (boss.defeated) {
    return;
  }

  const shieldActive = getDarkWebShieldActive(boss);
  const isFlashing = boss.hitFlash > 0.25;
  const introScale =
    boss.introTimer > 0 ? Math.max(0.25, 1 - boss.introTimer / 1.5) : 1;

  drawDigitalPortal(ctx, 64, 174, t, boss.portalFlareAnim, boss.phase);
  drawDigitalPortal(ctx, arenaWidth - 64, 174, t + 1.5, boss.portalFlareAnim, boss.phase);

  const jitter =
    !reducedMotion && (boss.glitchBurst > 0 || boss.phase === 'System Overload')
      ? (Math.random() - 0.5) * (boss.glitchBurst > 0 ? 7 : 2.8)
      : 0;

  const drawX = boss.x + jitter;
  const drawY = boss.y;
  const halfW = boss.bodyWidth / 2;
  const halfH = boss.bodyHeight / 2;

  ctx.save();
  ctx.translate(drawX, drawY);
  if (introScale < 1) {
    ctx.scale(introScale, introScale);
    ctx.globalAlpha = Math.min(1, introScale + 0.15);
  }

  const backdrop = ctx.createRadialGradient(0, 0, 40, 0, 0, 210);
  backdrop.addColorStop(
    0,
    boss.phase === 'System Overload'
      ? 'rgba(244, 63, 94, 0.34)'
      : 'rgba(126, 34, 206, 0.28)'
  );
  backdrop.addColorStop(0.6, 'rgba(15, 7, 32, 0.78)');
  backdrop.addColorStop(1, 'rgba(6, 10, 19, 0)');
  ctx.fillStyle = backdrop;
  ctx.beginPath();
  ctx.ellipse(0, 0, 215, 130, 0, 0, Math.PI * 2);
  ctx.fill();

  for (const side of [-1, 1] as const) {
    for (const idx of [0, 1, 2] as const) {
      drawMechanicalTentacle(
        ctx,
        side,
        idx,
        side * (halfW - 10),
        -22 + idx * 24,
        t,
        boss.tentacleStrikeAnim,
        boss.phase,
        isFlashing
      );
    }
  }

  for (const mon of boss.monitors) {
    const mx = mon.offsetX;
    const my = mon.offsetY + Math.sin(t * 2.4 + mon.bobPhase) * 5;
    drawCorruptedScreen(
      ctx,
      mx,
      my,
      mon.width,
      mon.height,
      mon.tilt,
      mon.label,
      t,
      isFlashing
    );
  }

  ctx.save();
  ctx.shadowColor = isFlashing ? '#FFFFFF' : '#F43F5E';
  ctx.shadowBlur = isFlashing ? 26 : 18;
  ctx.fillStyle = isFlashing ? '#FFFFFF' : '#080312';
  ctx.strokeStyle = isFlashing
    ? '#FFFFFF'
    : boss.phase === 'System Overload'
    ? '#FF1E42'
    : '#A855F7';
  ctx.lineWidth = 3;

  ctx.beginPath();
  ctx.moveTo(-halfW + 22, -halfH);
  ctx.lineTo(-42, -halfH - 18);
  ctx.lineTo(0, -halfH - 8);
  ctx.lineTo(42, -halfH - 18);
  ctx.lineTo(halfW - 22, -halfH);
  ctx.lineTo(halfW, -halfH + 22);
  ctx.lineTo(halfW - 8, halfH - 16);
  ctx.lineTo(halfW - 30, halfH + 8);
  ctx.lineTo(0, halfH + 14);
  ctx.lineTo(-halfW + 30, halfH + 8);
  ctx.lineTo(-halfW + 8, halfH - 16);
  ctx.lineTo(-halfW, -halfH + 22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  if (!isFlashing) {
    ctx.fillStyle = '#3B0764';
    ctx.fillRect(-halfW + 12, -halfH + 12, boss.bodyWidth - 24, boss.bodyHeight - 24);

    ctx.fillStyle = '#16062B';
    ctx.fillRect(-halfW + 22, -halfH + 20, boss.bodyWidth - 44, boss.bodyHeight - 40);

    ctx.strokeStyle = '#F43F5E';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-halfW + 16, -8);
    ctx.lineTo(-halfW + 40, -8);
    ctx.moveTo(halfW - 40, -8);
    ctx.lineTo(halfW - 16, -8);
    ctx.moveTo(-36, halfH - 16);
    ctx.lineTo(36, halfH - 16);
    ctx.stroke();

    const corruption = 1 - boss.hp / boss.maxHp;
    const glitchCount = 8 + Math.floor(corruption * 22);
    for (let i = 0; i < glitchCount; i++) {
      const seed = (i * 61 + Math.floor(t * 11)) % 97;
      const gx = -halfW + 20 + ((seed * 23) % (boss.bodyWidth - 48));
      const gy = -halfH + 18 + ((seed * 31) % (boss.bodyHeight - 40));
      ctx.fillStyle = i % 2 === 0 ? 'rgba(244, 63, 94, 0.65)' : 'rgba(168, 85, 247, 0.65)';
      ctx.fillRect(gx, gy, 7 + (seed % 8), 3);
    }
  }

  ctx.save();
  ctx.translate(0, -halfH + 16);
  ctx.shadowColor = '#FACC15';
  ctx.shadowBlur = 10;
  ctx.fillStyle = isFlashing ? '#FFFFFF' : '#FACC15';
  ctx.strokeStyle = '#FF1E42';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(14, 10);
  ctx.lineTo(-14, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (!isFlashing) {
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#090314';
    ctx.fillRect(-1.8, -6, 3.6, 8);
    ctx.fillRect(-1.8, 4, 3.6, 3.2);
  }
  ctx.restore();

  for (const eyeSide of [-1, 1] as const) {
    ctx.save();
    ctx.translate(eyeSide * 44, -2);

    ctx.fillStyle = '#05020A';
    ctx.beginPath();
    ctx.moveTo(-24 * eyeSide, -17);
    ctx.lineTo(24 * eyeSide, -7);
    ctx.lineTo(21 * eyeSide, 16);
    ctx.lineTo(-22 * eyeSide, 13);
    ctx.closePath();
    ctx.fill();

    ctx.shadowColor = '#FF1E42';
    ctx.shadowBlur = 20;
    ctx.fillStyle = isFlashing ? '#FFFFFF' : '#FF1E42';
    ctx.beginPath();
    ctx.moveTo(-20 * eyeSide, -13);
    ctx.lineTo(20 * eyeSide, -4);
    ctx.lineTo(17 * eyeSide, 12);
    ctx.lineTo(-18 * eyeSide, 9);
    ctx.closePath();
    ctx.fill();

    if (!isFlashing) {
      ctx.shadowBlur = 0;
      const pulseW = boss.phase === 'System Overload' ? 5 : 4;
      ctx.fillStyle = '#FEF2F2';
      ctx.fillRect(-pulseW / 2, -6, pulseW, 13);
    }
    ctx.restore();
  }

  ctx.save();
  ctx.fillStyle = isFlashing ? '#FFFFFF' : '#05020A';
  ctx.fillRect(-48, 22, 96, 20);
  ctx.strokeStyle = isFlashing ? '#FFFFFF' : '#A855F7';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-48, 22, 96, 20);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = isFlashing ? '#FFFFFF' : i % 2 === 0 ? '#FF1E42' : '#C084FC';
    const bh = 6 + Math.abs(Math.sin(t * 7 + i)) * 8;
    ctx.fillRect(-44 + i * 11.5, 32 - bh / 2, 7, bh);
  }
  ctx.restore();

  if (shieldActive) {
    const shieldPulse = 0.85 + Math.sin(t * 5) * 0.15;
    ctx.save();
    ctx.strokeStyle =
      boss.shieldFlash > 0
        ? '#FFFFFF'
        : `rgba(192, 132, 252, ${0.72 * shieldPulse})`;
    ctx.fillStyle =
      boss.shieldFlash > 0
        ? 'rgba(255, 255, 255, 0.18)'
        : 'rgba(139, 92, 246, 0.12)';
    ctx.lineWidth = boss.shieldFlash > 0 ? 4 : 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, halfW + 18, halfH + 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(244, 63, 94, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([12, 8]);
    ctx.lineDashOffset = t * 40;
    ctx.beginPath();
    ctx.ellipse(0, 0, halfW + 24, halfH + 24, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  ctx.restore();

  for (const node of boss.nodes) {
    if (node.hp <= 0) continue;

    if (shieldActive) {
      ctx.save();
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.42)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([5, 5]);
      ctx.lineDashOffset = -t * 30;
      ctx.beginPath();
      ctx.moveTo(node.x, node.y);
      ctx.lineTo(drawX, drawY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    ctx.save();
    ctx.translate(node.x, node.y);
    ctx.shadowColor = node.hitFlash > 0 ? '#FFFFFF' : '#F43F5E';
    ctx.shadowBlur = 14;
    ctx.fillStyle = node.hitFlash > 0 ? '#FFFFFF' : '#1E0B3B';
    ctx.strokeStyle = node.hitFlash > 0 ? '#FFFFFF' : '#FF1E42';
    ctx.lineWidth = 2.4;

    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = t * 1.4 + (Math.PI * 2 * k) / 6;
      const vx = Math.cos(a) * node.radius;
      const vy = Math.sin(a) * node.radius;
      if (k === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.fillStyle = node.hp === 2 ? '#C084FC' : '#F43F5E';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 9px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${node.hp}/${node.maxHp}`, 0, node.radius + 11);
    ctx.restore();
  }

  if (boss.screenCorruptionTimer > 0 && !reducedMotion) {
    ctx.save();
    const intensity = Math.min(1, boss.screenCorruptionTimer / 2);
    ctx.fillStyle = `rgba(168, 85, 247, ${0.08 * intensity})`;
    ctx.fillRect(0, 0, arenaWidth, arenaHeight);

    for (let i = 0; i < 10; i++) {
      const sliceY = ((i * 53 + Math.floor(t * 28) * 19) % (arenaHeight - 20));
      const sliceH = 4 + (i % 3) * 4;
      ctx.fillStyle =
        i % 2 === 0
          ? `rgba(244, 63, 94, ${0.18 * intensity})`
          : `rgba(192, 132, 252, ${0.16 * intensity})`;
      ctx.fillRect(0, sliceY, arenaWidth, sliceH);
    }

    ctx.strokeStyle = `rgba(244, 63, 94, ${0.55 * intensity})`;
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, arenaWidth - 4, arenaHeight - 4);
    ctx.restore();
  }

  const barWidth = 310;
  const barHeight = 14;
  const barX = Math.max(20, Math.min(arenaWidth - barWidth - 20, drawX - barWidth / 2));
  const barY = Math.max(24, drawY - halfH - 54);
  const hpRatio = Math.max(0, Math.min(1, boss.hp / boss.maxHp));
  const displayRatio = Math.max(hpRatio, Math.min(1, boss.displayHp / boss.maxHp));
  const phaseColor =
    boss.phase === 'System Overload'
      ? '#FF1E42'
      : boss.phase === 'Corrupted Core'
      ? '#F97316'
      : '#A855F7';

  ctx.save();
  ctx.fillStyle = 'rgba(7, 3, 15, 0.94)';
  ctx.strokeStyle = shieldActive ? '#A855F7' : phaseColor;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(barX - 10, barY - 24, barWidth + 20, 44, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 10.5px "Outfit", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(boss.name, barX, barY - 11);

  ctx.fillStyle = shieldActive ? '#C084FC' : phaseColor;
  ctx.font = '700 10.5px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(
    shieldActive ? `SHIELDED · HP ${boss.hp}/${boss.maxHp}` : `HP ${boss.hp}/${boss.maxHp}`,
    barX + barWidth,
    barY - 11
  );

  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(barX, barY, barWidth, barHeight, 4);
  ctx.fill();

  if (displayRatio > hpRatio) {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(
      barX + 1,
      barY + 1,
      Math.max(4, (barWidth - 2) * displayRatio),
      barHeight - 2,
      3
    );
    ctx.fill();
  }

  if (hpRatio > 0) {
    ctx.fillStyle = shieldActive ? '#7E22CE' : phaseColor;
    ctx.beginPath();
    ctx.roundRect(
      barX + 1,
      barY + 1,
      Math.max(4, (barWidth - 2) * hpRatio),
      barHeight - 2,
      3
    );
    ctx.fill();
  }
  ctx.restore();
}
