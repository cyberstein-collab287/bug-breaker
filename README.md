# Bug Breaker

Bug Breaker is a neon web-bug arcade game inspired by Breakout, built with React, TypeScript, Tailwind CSS, and HTML5 Canvas.

## Features

- **Bug Categories & Brick Mechanics**:
  - **HTML / DOM (`bad DOM`)**: Triggers a 7-second area explosion across a 2-block radius.
  - **CSS**: Two-hit armored layout glitches.
  - **JavaScript (`overflow`, `leak`)**: `overflow` spawns an extra ball without costing a life if a clone drops; `leak` doubles the paddle width for 15 seconds.
  - **Broken Links (`404`)**: Teleports the ball to the top of the arena.
  - **Security**: Reinforced two-hit vulnerability bricks.
- **Boss Encounters**:
  - **Stage 3 — MEGA GLITCH**: Secret phase boss with three escalating phases (*Normal*, *Angry*, *Critical*) and energy wave attacks.
  - **Stage 5 — DARK WEB – THE CORRUPTED CORE**: Mid-stage 500 HP boss protected by four destructible security nodes, featuring *Virus Rain*, *Portal Attack*, *Tentacle Strike*, and *Screen Corruption* across *Awakening*, *Corrupted Core*, and *System Overload* phases (+2 bonus lives granted at Stage 5).
- **Controls & Scoring**:
  - Paddle movement via Arrow keys, `A`/`D`, mouse pointer, or touch drag.
  - Directional launch arrow aiming with `Q`/`E`, `↑`/`↓`, mouse pointer, or touch buttons before launch and after losing a heart.
  - Three difficulty modes (*Easy*, *Normal*, *Hard*) and a local arcade leaderboard.

## Running Locally

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```
