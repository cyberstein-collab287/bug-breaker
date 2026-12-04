import React from 'react';
import { Gauge, Play, Shield, Trophy, Zap } from 'lucide-react';
import { DIFFICULTY_CONFIGS, LEVEL_DEFINITIONS } from '../game/bugs';
import { Difficulty, HighScoreEntry } from '../game/types';

interface MainPageProps {
  difficulty: Difficulty;
  onSelectDifficulty: (d: Difficulty) => void;
  selectedStartLevel: number;
  onSelectStartLevel: (lvl: number) => void;
  highScores: HighScoreEntry[];
  onStartGame: () => void;
}

const DIFFICULTIES: Difficulty[] = ['easy', 'normal', 'hard'];

export const MainPage: React.FC<MainPageProps> = ({
  difficulty,
  onSelectDifficulty,
  selectedStartLevel,
  onSelectStartLevel,
  highScores,
  onStartGame,
}) => {
  const topRun = highScores[0] ?? null;
  const highestScore = topRun ? topRun.score : 0;
  const activeDiff = DIFFICULTY_CONFIGS[difficulty];

  return (
    <section
      id="main-home"
      className="mx-auto max-w-[1200px] px-4 pt-8 pb-12 sm:px-6 lg:pt-12"
    >
      <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#0D1424] p-6 sm:p-8 lg:col-span-7">
          <div>
            <p className="text-sm font-medium text-cyan-400">
              Neon Web-Bug Arcade · 3 Lives · 10 Points Per Brick
            </p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
              Bug Breaker
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
              Control the energy paddle to bounce the ball and shatter HTML errors, CSS layout glitches, JavaScript exceptions, 404 links, and armored Security issues.
            </p>

            <div className="mt-7">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-sm font-semibold text-white">
                  <Gauge className="h-4 w-4 text-cyan-400" />
                  <span>Select Difficulty</span>
                </span>
                <span className="text-xs text-slate-400">
                  {activeDiff.ballLabel} · {activeDiff.paddleLabel}
                </span>
              </div>

              <div
                role="radiogroup"
                aria-label="Game difficulty"
                className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3"
              >
                {DIFFICULTIES.map((key) => {
                  const cfg = DIFFICULTY_CONFIGS[key];
                  const selected = difficulty === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => onSelectDifficulty(key)}
                      className={`flex flex-col items-start rounded-xl border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-cyan-400 ${
                        selected
                          ? 'border-cyan-400 bg-cyan-500/12 text-white'
                          : 'border-slate-800 bg-[#090F1D] text-slate-300 hover:border-slate-700 hover:text-white'
                      }`}
                    >
                      <span className="text-sm font-bold">{cfg.label}</span>
                      <span className="mt-1 font-mono text-xs text-cyan-300">
                        {cfg.ballLabel}
                      </span>
                      <span className="mt-1.5 text-xs leading-snug text-slate-400">
                        {cfg.paddleLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-6">
              <span className="block text-sm font-semibold text-white">
                Starting Stage
              </span>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {LEVEL_DEFINITIONS.map((lvl) => (
                  <button
                    key={lvl.level}
                    type="button"
                    onClick={() => onSelectStartLevel(lvl.level)}
                    className={`h-10 rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      selectedStartLevel === lvl.level
                        ? 'bg-slate-100 text-slate-950'
                        : 'border border-slate-800 bg-[#090F1D] text-slate-300 hover:border-slate-600 hover:text-white'
                    }`}
                  >
                    Stage {lvl.level}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-slate-800/80 pt-6">
            <button
              type="button"
              onClick={onStartGame}
              className="inline-flex h-12 items-center gap-2.5 rounded-xl bg-cyan-500 px-7 text-sm font-bold text-slate-950 transition-colors hover:bg-cyan-400 focus-visible:outline-2 focus-visible:outline-cyan-300 whitespace-nowrap shrink-0"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Start Game</span>
            </button>
            <span className="text-xs text-slate-400">
              {activeDiff.label} mode · Stage {selectedStartLevel} · Keyboard, Mouse, or Touch
            </span>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#0D1424] p-6 sm:p-8 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-white">
                Highest Score
              </span>
              <Trophy className="h-5 w-5 text-amber-400" />
            </div>

            <div className="mt-4 rounded-xl border border-slate-800 bg-[#080D1A] p-5">
              <span className="block text-xs text-slate-400">
                All-Time Best Run
              </span>
              <div className="mt-1 font-mono text-4xl font-extrabold text-white tabular-nums sm:text-5xl">
                {highestScore.toLocaleString()}
              </div>

              {topRun ? (
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300">
                  <span>
                    Player:{' '}
                    <strong className="font-mono text-cyan-400">
                      {topRun.player}
                    </strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">Stage {topRun.level}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {topRun.bugsDestroyed} bugs
                  </span>
                  {topRun.difficulty && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{DIFFICULTY_CONFIGS[topRun.difficulty].label}</span>
                    </>
                  )}
                </div>
              ) : (
                <p className="mt-3 text-xs text-slate-400">
                  No runs recorded yet. Launch a game to claim the top spot.
                </p>
              )}
            </div>

            <div className="mt-6">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="font-semibold text-slate-200">Top Scores</span>
                <a href="#controls" className="text-cyan-400 hover:underline">
                  Full Board
                </a>
              </div>

              {highScores.length === 0 ? (
                <div className="mt-3 rounded-xl border border-dashed border-slate-800 px-4 py-6 text-center text-xs text-slate-500">
                  Your top runs will appear here after your first match.
                </div>
              ) : (
                <ul className="mt-3 divide-y divide-slate-800/80 rounded-xl border border-slate-800 bg-[#080D1A]">
                  {highScores.slice(0, 3).map((entry, idx) => (
                    <li
                      key={entry.id}
                      className="flex items-center justify-between px-4 py-3 text-xs"
                    >
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-slate-500 tabular-nums">
                          #{idx + 1}
                        </span>
                        <span className="font-mono font-semibold text-white">
                          {entry.player}
                        </span>
                        <span className="text-slate-400">
                          {entry.difficulty
                            ? DIFFICULTY_CONFIGS[entry.difficulty].label
                            : 'Normal'}{' '}
                          · Stg {entry.level}
                        </span>
                      </div>
                      <span className="font-mono font-bold text-cyan-300 tabular-nums">
                        {entry.score.toLocaleString()}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-slate-800/80 pt-5 text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <Shield className="h-3.5 w-3.5 text-purple-400" />
              <span>Armored 2x Security Bricks</span>
            </span>
            <span className="flex items-center gap-1.5">
              <Zap className="h-3.5 w-3.5 text-amber-400" />
              <span>+10 pts / brick</span>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
