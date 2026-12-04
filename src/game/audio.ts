class ArcadeAudio {
  private ctx: AudioContext | null = null;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    endFreq?: number,
    delay = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playPaddleHit() {
    this.playTone(320, 0.075, 'triangle', 0.14, 480);
  }

  playWallHit() {
    this.playTone(210, 0.05, 'sine', 0.08, 170);
  }

  playBrickCrack() {
    this.playTone(460, 0.07, 'square', 0.08, 280);
  }

  playBrickDestroy(combo = 1) {
    const base = Math.min(880, 420 + combo * 28);
    this.playTone(base, 0.11, 'triangle', 0.15, base * 1.45);
  }

  playTeleport() {
    this.playTone(360, 0.14, 'sine', 0.13, 1080, 0);
    this.playTone(720, 0.16, 'triangle', 0.1, 1440, 0.05);
  }

  playMultiBall() {
    this.playTone(523.25, 0.09, 'triangle', 0.13, 659.25, 0);
    this.playTone(659.25, 0.12, 'triangle', 0.13, 987.77, 0.06);
  }

  playPaddleExpand() {
    this.playTone(293.66, 0.1, 'triangle', 0.13, 440, 0);
    this.playTone(440, 0.14, 'triangle', 0.13, 659.25, 0.06);
  }

  playExplosion() {
    this.playTone(150, 0.24, 'sawtooth', 0.16, 42, 0);
    this.playTone(220, 0.18, 'square', 0.08, 65, 0.03);
  }

  playCrashImpact() {
    this.playTone(420, 0.09, 'triangle', 0.14, 140, 0);
    this.playTone(180, 0.2, 'sawtooth', 0.15, 55, 0.04);
  }

  playCloneLost() {
    this.playTone(220, 0.08, 'sine', 0.06, 150);
  }

  playLaunch() {
    this.playTone(260, 0.12, 'sine', 0.12, 540);
  }

  playLifeLost() {
    this.playTone(320, 0.16, 'sawtooth', 0.12, 160, 0);
    this.playTone(180, 0.24, 'sawtooth', 0.12, 85, 0.14);
  }

  playLevelComplete() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.16, 'triangle', 0.14, undefined, idx * 0.085);
    });
  }

  playGameOver() {
    const notes = [330, 293.66, 246.94, 196];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.22, 'sawtooth', 0.1, undefined, idx * 0.12);
    });
  }

  playBossSpawn() {
    this.playTone(130, 0.28, 'sawtooth', 0.15, 72, 0);
    this.playTone(196, 0.22, 'square', 0.1, 392, 0.14);
    this.playTone(293.66, 0.26, 'sawtooth', 0.12, 587.33, 0.28);
  }

  playBossHit() {
    this.playTone(540, 0.08, 'square', 0.13, 190, 0);
    this.playTone(220, 0.09, 'sawtooth', 0.12, 110, 0.02);
  }

  playBossAttack() {
    this.playTone(620, 0.18, 'sawtooth', 0.12, 160, 0);
    this.playTone(310, 0.2, 'square', 0.08, 95, 0.04);
  }

  playBossPhaseChange() {
    this.playTone(240, 0.14, 'square', 0.12, 480, 0);
    this.playTone(480, 0.18, 'sawtooth', 0.13, 720, 0.1);
  }

  playBossDefeat() {
    const shatter = [587.33, 440, 659.25, 392, 783.99, 1046.5];
    shatter.forEach((n, idx) => {
      this.playTone(n, 0.18, idx % 2 === 0 ? 'square' : 'triangle', 0.14, n * 1.15, idx * 0.09);
    });
  }

  playShieldDeflect() {
    this.playTone(760, 0.08, 'sine', 0.11, 520, 0);
    this.playTone(380, 0.06, 'triangle', 0.08, 280, 0.02);
  }

  playNodeDestroy() {
    this.playTone(420, 0.1, 'square', 0.13, 840, 0);
    this.playTone(620, 0.16, 'triangle', 0.14, 1080, 0.06);
  }

  playDarkWebAttack() {
    this.playTone(260, 0.2, 'sawtooth', 0.12, 90, 0);
    this.playTone(140, 0.24, 'square', 0.09, 65, 0.05);
  }

  playScreenGlitch() {
    this.playTone(190, 0.09, 'sawtooth', 0.1, 740, 0);
    this.playTone(680, 0.11, 'square', 0.08, 130, 0.06);
  }
}

export const arcadeAudio = new ArcadeAudio();
