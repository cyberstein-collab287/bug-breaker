import {
  BossCodeFragment,
  BossPhase,
  BossPixelDebris,
  Difficulty,
  MegaGlitchBoss,
} from './types';

const CODE_TOKENS = ['0xDEAD', 'ERR!', '</>', 'NaN', 'NULL', '404', 'SEGFAULT', '0101'];

export function createMegaGlitchBoss(
  arenaWidth: number,
  difficulty: Difficulty
): MegaGlitchBoss {
  const maxHp = difficulty === 'easy' ? 12 : difficulty === 'hard' ? 20 : 16;

  const fragments: BossCodeFragment[] = CODE_TOKENS.map((text, idx) => ({
    angle: (Math.PI * 2 * idx) / CODE_TOKENS.length,
    radiusX: 112 + (idx % 3) * 26,
    radiusY: 56 + (idx % 2) * 16,
    speed: (idx % 2 === 0 ? 1 : -1) * (0.65 + (idx % 3) * 0.22),
    text,
    color: idx % 3 === 0 ? '#22D3EE' : idx % 3 === 1 ? '#F43F5E' : '#C084FC',
    size: idx % 2 === 0 ? 10 : 9,
  }));

  return {
    name: 'MEGA GLITCH',
    x: arenaWidth / 2,
    y: 138,
    baseY: 138,
    vx: difficulty === 'hard' ? 125 : difficulty === 'easy' ? 82 : 102,
    bodyWidth: 148,
    bodyHeight: 84,
    hp: maxHp,
    maxHp,
    displayHp: maxHp,
    phase: 'NORMAL',
    animTime: 0,
    introTimer: 1.25,
    hitFlash: 0,
    glitchBurst: 0,
    attackWindup: 0,
    attackCooldown: 3.1,
    attackFlash: 0,
    defeated: false,
    defeatTimer: 0,
    hitCooldown: 0,
    fragments,
    waves: [],
    debris: [],
  };
}

export function getBossPhaseForHp(hp: number, maxHp: number): BossPhase {
  const ratio = hp / maxHp;
  if (ratio <= 0.34) return 'CRITICAL';
  if (ratio <= 0.67) return 'ANGRY';
  return 'NORMAL';
}

export function spawnBossDefeatDebris(
  boss: MegaGlitchBoss,
  reducedMotion: boolean
): BossPixelDebris[] {
  const palette = ['#22D3EE', '#F43F5E', '#A855F7', '#FACC15', '#3B0764', '#F8FAFC'];
  const debris: BossPixelDebris[] = [];
  const step = reducedMotion ? 16 : 9;
  const left = boss.x - boss.bodyWidth / 2 - 44;
  const right = boss.x + boss.bodyWidth / 2 + 44;
  const top = boss.y - boss.bodyHeight / 2 - 14;
  const bottom = boss.y + boss.bodyHeight / 2 + 16;

  for (let px = left; px <= right; px += step) {
    for (let py = top; py <= bottom; py += step) {
      const inTorso =
        Math.abs(px - boss.x) <= boss.bodyWidth / 2 &&
        Math.abs(py - boss.y) <= boss.bodyHeight / 2;
      const inArms =
        Math.abs(px - boss.x) > boss.bodyWidth / 2 - 4 &&
        Math.abs(py - (boss.y + 4)) <= 24;
      if (!inTorso && !inArms) continue;
      if (Math.random() < 0.16) continue;

      const angle = Math.atan2(py - boss.y, px - boss.x) + (Math.random() - 0.5) * 0.7;
      const speed = 70 + Math.random() * 240;
      debris.push({
        x: px,
        y: py,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 65,
        size: 5 + Math.floor(Math.random() * 6),
        color: palette[Math.floor(Math.random() * palette.length)],
        alpha: 1,
        decay: 0.55 + Math.random() * 0.45,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 10,
      });
    }
  }

  return debris;
}

export function getBossHitboxes(boss: MegaGlitchBoss): Array<{
  x: number;
  y: number;
  width: number;
  height: number;
}> {
  const halfW = boss.bodyWidth / 2;
  const halfH = boss.bodyHeight / 2;
  return [
    {
      x: boss.x - halfW,
      y: boss.y - halfH,
      width: boss.bodyWidth,
      height: boss.bodyHeight,
    },
    {
      x: boss.x - halfW - 50,
      y: boss.y - 18,
      width: 50,
      height: 44,
    },
    {
      x: boss.x + halfW,
      y: boss.y - 18,
      width: 50,
      height: 44,
    },
  ];
}

function drawMechanicalArm(
  ctx: CanvasRenderingContext2D,
  side: -1 | 1,
  anchorX: number,
  anchorY: number,
  t: number,
  corruption: number,
  isAttacking: boolean,
  isFlashing: boolean
) {
  ctx.save();
  ctx.translate(anchorX, anchorY);

  const swing =
    Math.sin(t * (2.8 + corruption * 2.5) + (side === -1 ? 0 : Math.PI * 0.7)) *
    (0.08 + corruption * 0.08);
  const attackRaise = isAttacking ? -0.26 * side : 0;
  ctx.rotate(swing * side + attackRaise);

  ctx.strokeStyle = isFlashing ? '#FFFFFF' : '#F43F5E';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.quadraticCurveTo(side * 16, -18, side * 28, -4);
  ctx.stroke();

  ctx.strokeStyle = isFlashing ? '#FFFFFF' : '#22D3EE';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.quadraticCurveTo(side * 14, 20, side * 26, 6);
  ctx.stroke();

  ctx.fillStyle = isFlashing ? '#FFFFFF' : '#1E1B4B';
  ctx.strokeStyle = isFlashing ? '#FFFFFF' : '#22D3EE';
  ctx.lineWidth = 1.8;
  ctx.fillRect(side === 1 ? 0 : -14, -12, 14, 24);
  ctx.strokeRect(side === 1 ? 0 : -14, -12, 14, 24);

  const pcbX = side === 1 ? 14 : -44;
  ctx.fillStyle = isFlashing ? '#FFFFFF' : '#064E3B';
  ctx.strokeStyle = isFlashing ? '#FFFFFF' : '#34D399';
  ctx.lineWidth = 1.6;
  ctx.fillRect(pcbX, -14, 30, 28);
  ctx.strokeRect(pcbX, -14, 30, 28);

  ctx.fillStyle = isFlashing ? '#FFFFFF' : '#0F172A';
  ctx.fillRect(pcbX + 7, -7, 14, 14);
  ctx.fillStyle = isFlashing ? '#FFFFFF' : '#FACC15';
  ctx.fillRect(pcbX + 4, -10, 4, 3);
  ctx.fillRect(pcbX + 22, 7, 4, 3);
  ctx.fillRect(pcbX + 4, 7, 4, 3);

  ctx.fillStyle = isFlashing ? '#FFFFFF' : '#F43F5E';
  const wireEndX = side === 1 ? pcbX + 30 : pcbX;
  ctx.fillRect(wireEndX + (side === 1 ? 0 : -8), -16, 8, 5);
  ctx.fillRect(wireEndX + (side === 1 ? 0 : -8), 11, 8, 5);

  const clawBaseX = side === 1 ? 44 : -58;
  ctx.fillStyle = isFlashing ? '#FFFFFF' : '#334155';
  ctx.strokeStyle = isFlashing ? '#FFFFFF' : isAttacking ? '#F43F5E' : '#22D3EE';
  ctx.lineWidth = 1.6;
  ctx.fillRect(clawBaseX, -10, 14, 20);
  ctx.strokeRect(clawBaseX, -10, 14, 20);

  ctx.fillStyle = isFlashing ? '#FFFFFF' : '#E2E8F0';
  if (side === 1) {
    ctx.fillRect(clawBaseX + 12, -13, 11, 5);
    ctx.fillRect(clawBaseX + 12, 8, 11, 5);
  } else {
    ctx.fillRect(clawBaseX - 9, -13, 11, 5);
    ctx.fillRect(clawBaseX - 9, 8, 11, 5);
  }

  if (corruption > 0.35) {
    ctx.fillStyle = isFlashing ? '#FFFFFF' : '#F43F5E';
    ctx.fillRect(pcbX + 10, -20, 4, 4);
    ctx.fillRect(clawBaseX + 3, 16, 3, 3);
  }

  ctx.restore();
}

export function drawMegaGlitchBoss(
  ctx: CanvasRenderingContext2D,
  boss: MegaGlitchBoss,
  arenaWidth: number,
  reducedMotion: boolean
) {
  for (const wave of boss.waves) {
    ctx.save();
    const glow = wave.phase === 'CRITICAL' ? '#F43F5E' : wave.phase === 'ANGRY' ? '#FB7185' : '#EF4444';
    ctx.shadowColor = glow;
    ctx.shadowBlur = 14;

    const grad = ctx.createLinearGradient(
      wave.x - wave.width / 2,
      wave.y,
      wave.x + wave.width / 2,
      wave.y
    );
    grad.addColorStop(0, '#22D3EE');
    grad.addColorStop(0.5, '#F43F5E');
    grad.addColorStop(1, '#22D3EE');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(
      wave.x - wave.width / 2,
      wave.y - wave.height / 2,
      wave.width,
      wave.height,
      6
    );
    ctx.fill();

    ctx.fillStyle = '#FFE4E6';
    const segCount = 6;
    const segW = (wave.width - 16) / segCount;
    for (let i = 0; i < segCount; i++) {
      const jitterY = Math.sin(wave.age * 16 + i) * 2;
      ctx.fillRect(
        wave.x - wave.width / 2 + 8 + i * segW,
        wave.y - 2 + jitterY,
        segW - 4,
        4
      );
    }
    ctx.restore();
  }

  for (const d of boss.debris) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, d.alpha);
    ctx.translate(d.x, d.y);
    ctx.rotate(d.rot);
    ctx.fillStyle = d.color;
    ctx.shadowColor = d.color;
    ctx.shadowBlur = 6;
    ctx.fillRect(-d.size / 2, -d.size / 2, d.size, d.size);
    ctx.restore();
  }

  if (boss.defeated) {
    return;
  }

  const t = boss.animTime;
  const corruption = 1 - boss.hp / boss.maxHp;
  const isFlashing = boss.hitFlash > 0.25;
  const isAttacking = boss.attackWindup > 0 || boss.attackFlash > 0;
  const introScale =
    boss.introTimer > 0 ? Math.max(0.25, 1 - boss.introTimer / 1.25) : 1;

  const glitchIntensity =
    (boss.glitchBurst > 0 ? 8 : 0) +
    (boss.phase === 'CRITICAL' ? 4.5 : boss.phase === 'ANGRY' ? 2.2 : 0.7);
  const glitchJitterX =
    !reducedMotion && (boss.glitchBurst > 0 || Math.random() < 0.14 + corruption * 0.24)
      ? (Math.random() - 0.5) * glitchIntensity
      : 0;
  const glitchJitterY =
    !reducedMotion && boss.glitchBurst > 0 ? (Math.random() - 0.5) * 4 : 0;

  const drawX = boss.x + glitchJitterX;
  const drawY = boss.y + glitchJitterY;
  const halfW = boss.bodyWidth / 2;
  const halfH = boss.bodyHeight / 2;

  ctx.save();
  ctx.translate(drawX, drawY);
  if (introScale < 1) {
    ctx.scale(introScale, introScale);
    ctx.globalAlpha = Math.min(1, introScale + 0.15);
  }

  const haloGrad = ctx.createRadialGradient(0, 0, 24, 0, 0, 145);
  haloGrad.addColorStop(
    0,
    isAttacking
      ? 'rgba(244, 63, 94, 0.28)'
      : boss.phase === 'CRITICAL'
      ? 'rgba(244, 63, 94, 0.22)'
      : 'rgba(139, 92, 246, 0.2)'
  );
  haloGrad.addColorStop(0.65, 'rgba(15, 23, 42, 0.75)');
  haloGrad.addColorStop(1, 'rgba(6, 10, 19, 0)');
  ctx.fillStyle = haloGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, 150, 92, 0, 0, Math.PI * 2);
  ctx.fill();

  for (const frag of boss.fragments) {
    const fx = Math.cos(frag.angle) * frag.radiusX;
    const fy = Math.sin(frag.angle) * frag.radiusY;
    ctx.save();
    ctx.globalAlpha = 0.75 + Math.sin(t * 5 + frag.angle) * 0.2;
    ctx.fillStyle = isFlashing ? '#FFFFFF' : boss.phase === 'CRITICAL' ? '#FB7185' : frag.color;
    ctx.font = `700 ${frag.size}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(frag.text, fx, fy);
    ctx.restore();
  }

  const particleCount = 10 + Math.floor(corruption * 8);
  for (let i = 0; i < particleCount; i++) {
    const orbit = t * (1.2 + (i % 3) * 0.4) + i * 0.9;
    const px = Math.cos(orbit) * (88 + (i % 4) * 14);
    const py = Math.sin(orbit * 1.3) * (46 + (i % 3) * 10);
    const flicker = ((Math.floor(t * 14) + i) % 3) !== 0;
    if (!flicker) continue;
    ctx.fillStyle = isFlashing
      ? '#FFFFFF'
      : i % 2 === 0
      ? '#22D3EE'
      : '#F43F5E';
    ctx.fillRect(px - 2, py - 2, 4, 4);
  }

  drawMechanicalArm(ctx, -1, -halfW + 4, 2, t, corruption, isAttacking, isFlashing);
  drawMechanicalArm(ctx, 1, halfW - 4, 2, t, corruption, isAttacking, isFlashing);

  if (boss.glitchBurst > 0 && !reducedMotion) {
    ctx.save();
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = '#22D3EE';
    ctx.fillRect(-halfW - 6, -halfH + 4, boss.bodyWidth, boss.bodyHeight - 8);
    ctx.fillStyle = '#F43F5E';
    ctx.fillRect(-halfW + 6, -halfH + 4, boss.bodyWidth, boss.bodyHeight - 8);
    ctx.restore();
  }

  ctx.save();
  ctx.shadowColor = isFlashing
    ? '#FFFFFF'
    : isAttacking || boss.phase === 'CRITICAL'
    ? '#F43F5E'
    : '#A855F7';
  ctx.shadowBlur = isFlashing ? 22 : 16;

  ctx.fillStyle = isFlashing ? '#FFFFFF' : '#0B0617';
  ctx.strokeStyle = isFlashing
    ? '#FFFFFF'
    : boss.phase === 'CRITICAL'
    ? '#F43F5E'
    : '#22D3EE';
  ctx.lineWidth = 2.5;

  ctx.beginPath();
  ctx.moveTo(-halfW + 14, -halfH);
  ctx.lineTo(-halfW + 32, -halfH - 12);
  ctx.lineTo(-halfW + 48, -halfH);
  ctx.lineTo(halfW - 48, -halfH);
  ctx.lineTo(halfW - 32, -halfH - 12);
  ctx.lineTo(halfW - 14, -halfH);
  ctx.lineTo(halfW, -halfH + 14);
  ctx.lineTo(halfW, halfH - 14);
  ctx.lineTo(halfW - 16, halfH);
  ctx.lineTo(18, halfH);
  ctx.lineTo(0, halfH + 8);
  ctx.lineTo(-18, halfH);
  ctx.lineTo(-halfW + 16, halfH);
  ctx.lineTo(-halfW, halfH - 14);
  ctx.lineTo(-halfW, -halfH + 14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  if (!isFlashing) {
    ctx.fillStyle = '#2E1065';
    ctx.fillRect(-halfW + 8, -halfH + 8, boss.bodyWidth - 16, boss.bodyHeight - 16);

    ctx.fillStyle = '#1E0B3B';
    ctx.fillRect(-halfW + 16, -halfH + 14, boss.bodyWidth - 32, boss.bodyHeight - 28);

    ctx.fillStyle = boss.phase === 'CRITICAL' ? '#F43F5E' : '#22D3EE';
    ctx.fillRect(-halfW + 12, -halfH + 6, 26, 4);
    ctx.fillRect(halfW - 38, -halfH + 6, 26, 4);
    ctx.fillRect(-16, -halfH + 4, 32, 3);

    ctx.fillStyle = '#F43F5E';
    ctx.fillRect(-halfW + 10, halfH - 12, 18, 4);
    ctx.fillRect(halfW - 28, halfH - 12, 18, 4);

    const pixelNoiseCount = 6 + Math.floor(corruption * 20);
    for (let i = 0; i < pixelNoiseCount; i++) {
      const seed = (i * 73 + Math.floor(t * 10)) % 97;
      const gx = -halfW + 12 + ((seed * 17) % (boss.bodyWidth - 28));
      const gy = -halfH + 10 + ((seed * 29) % (boss.bodyHeight - 24));
      const gw = 5 + (seed % 9);
      const gh = 3 + (seed % 4);
      ctx.fillStyle =
        i % 4 === 0
          ? '#070312'
          : i % 3 === 0
          ? 'rgba(244, 63, 94, 0.8)'
          : 'rgba(34, 211, 238, 0.72)';
      ctx.fillRect(gx, gy, gw, gh);
    }

    if (corruption > 0.2) {
      ctx.strokeStyle = boss.phase === 'CRITICAL' ? '#F43F5E' : '#FB7185';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-halfW + 20, -halfH + 16);
      ctx.lineTo(-halfW + 34, -4);
      ctx.lineTo(-halfW + 24, 14);
      if (corruption > 0.5) {
        ctx.moveTo(halfW - 22, -halfH + 18);
        ctx.lineTo(halfW - 38, 2);
        ctx.lineTo(halfW - 28, 22);
      }
      if (corruption > 0.72) {
        ctx.moveTo(-10, -halfH + 8);
        ctx.lineTo(4, 0);
        ctx.lineTo(-6, halfH - 10);
      }
      ctx.stroke();
    }
  }

  const eyeGlowColor = isFlashing
    ? '#FFFFFF'
    : isAttacking || boss.phase === 'CRITICAL'
    ? '#FF1E42'
    : boss.phase === 'ANGRY'
    ? '#F43F5E'
    : '#22D3EE';

  for (const eyeSide of [-1, 1] as const) {
    const ex = eyeSide * 30;
    const ey = -8;
    ctx.save();
    ctx.translate(ex, ey);

    ctx.fillStyle = '#070312';
    ctx.beginPath();
    ctx.moveTo(-18 * eyeSide, -13);
    ctx.lineTo(18 * eyeSide, -6);
    ctx.lineTo(16 * eyeSide, 12);
    ctx.lineTo(-16 * eyeSide, 10);
    ctx.closePath();
    ctx.fill();

    ctx.shadowColor = eyeGlowColor;
    ctx.shadowBlur = isAttacking ? 18 : 11;
    ctx.fillStyle = eyeGlowColor;
    ctx.beginPath();
    ctx.moveTo(-14 * eyeSide, -9);
    ctx.lineTo(14 * eyeSide, -3);
    ctx.lineTo(12 * eyeSide, 8);
    ctx.lineTo(-12 * eyeSide, 7);
    ctx.closePath();
    ctx.fill();

    if (!isFlashing) {
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#090514';
      const pupilShift = Math.sin(t * 2.1) * 2.5;
      ctx.fillRect(-3 + pupilShift, -4, 6, 9);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-1 + pupilShift, -2, 2, 2);
    }

    ctx.restore();
  }

  ctx.save();
  ctx.fillStyle = isFlashing ? '#FFFFFF' : '#070312';
  ctx.fillRect(-36, 15, 72, 16);
  const teethCount = 8;
  const toothW = 72 / teethCount;
  for (let i = 0; i < teethCount; i++) {
    const activeGlow = isAttacking || ((Math.floor(t * 10) + i) % 2 === 0);
    ctx.fillStyle = isFlashing
      ? '#FFFFFF'
      : isAttacking || boss.phase === 'CRITICAL'
      ? activeGlow
        ? '#FF1E42'
        : '#991B1B'
      : activeGlow
      ? '#22D3EE'
      : '#F43F5E';
    const toothH = i % 2 === 0 ? 7 : 5;
    ctx.fillRect(-34 + i * toothW, 17, toothW - 3, toothH);
    ctx.fillRect(-34 + i * toothW, 29 - toothH, toothW - 3, toothH);
  }
  ctx.restore();

  if (boss.attackWindup > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 30, 66, 0.85)';
    ctx.lineWidth = 2;
    const pulseR = 16 + Math.sin(t * 24) * 5;
    ctx.beginPath();
    ctx.arc(0, halfH + 8, pulseR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();

  const barWidth = 240;
  const barHeight = 14;
  const barX = Math.max(20, Math.min(arenaWidth - barWidth - 20, drawX - barWidth / 2));
  const barY = Math.max(28, drawY - halfH - 44);
  const hpRatio = Math.max(0, Math.min(1, boss.hp / boss.maxHp));
  const displayRatio = Math.max(hpRatio, Math.min(1, boss.displayHp / boss.maxHp));
  const phaseColor =
    boss.phase === 'CRITICAL'
      ? '#F43F5E'
      : boss.phase === 'ANGRY'
      ? '#F97316'
      : '#22D3EE';

  ctx.save();
  ctx.fillStyle = 'rgba(7, 11, 20, 0.94)';
  ctx.strokeStyle = phaseColor;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(barX - 10, barY - 24, barWidth + 20, 44, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 11.5px "Outfit", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(boss.name, barX, barY - 11);

  ctx.fillStyle = phaseColor;
  ctx.font = '700 11px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`${boss.phase} · HP ${boss.hp}/${boss.maxHp}`, barX + barWidth, barY - 11);

  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(barX, barY, barWidth, barHeight, 4);
  ctx.fill();

  if (displayRatio > hpRatio) {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(barX + 1, barY + 1, Math.max(4, (barWidth - 2) * displayRatio), barHeight - 2, 3);
    ctx.fill();
  }

  if (hpRatio > 0) {
    ctx.fillStyle = phaseColor;
    ctx.beginPath();
    ctx.roundRect(barX + 1, barY + 1, Math.max(4, (barWidth - 2) * hpRatio), barHeight - 2, 3);
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(7, 11, 20, 0.55)';
  ctx.lineWidth = 1;
  for (let seg = 1; seg < boss.maxHp; seg++) {
    const sx = barX + (barWidth * seg) / boss.maxHp;
    ctx.beginPath();
    ctx.moveTo(sx, barY + 1);
    ctx.lineTo(sx, barY + barHeight - 1);
    ctx.stroke();
  }
  ctx.restore();
}
