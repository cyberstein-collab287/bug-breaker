import React from 'react';
import { Play } from 'lucide-react';
import { LEVEL_DEFINITIONS } from '../game/bugs';
import { buildLevelBricks } from '../game/levelBuilder';

interface LevelsSectionProps {
  selectedLevel: number;
  onPlayLevel: (levelNumber: number) => void;
}

export const LevelsSection: React.FC<LevelsSectionProps> = ({
  selectedLevel,
  onPlayLevel,
}) => {
  return (
    <section
      id="levels"
      className="mx-auto max-w-[1200px] border-t border-slate-800/80 px-4 py-14 sm:px-6"
    >
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-medium text-cyan-400">
            Escalating Difficulty · Endless Overtime Mode After Stage 5
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Stage Progression
          </h2>
        </div>
        <p className="max-w-md text-sm text-slate-400">
          Every cleared stage increases brick density, ball velocity, and armored two-hit security blocks while narrowing your paddle.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
        {LEVEL_DEFINITIONS.map((lvl) => {
          const totalBricks = buildLevelBricks(lvl.level).length;
          const isSelected = selectedLevel === lvl.level;

          return (
            <div
              key={lvl.level}
              className={`flex flex-col justify-between rounded-xl border p-5 transition-colors ${
                isSelected
                  ? 'border-cyan-500/60 bg-[#0F192E]'
                  : 'border-slate-800 bg-[#0D1424] hover:border-slate-700'
              }`}
            >
              <div>
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="font-mono font-semibold text-cyan-400">
                    Stage {String(lvl.level).padStart(2, '0')}
                  </span>
                  <span className="tabular-nums">{totalBricks} bricks</span>
                </div>

                <h3 className="mt-2 text-base font-bold text-white">
                  {lvl.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  {lvl.description}
                </p>

                <dl className="mt-4 space-y-1.5 border-t border-slate-800/80 pt-3 text-xs text-slate-400">
                  <div className="flex justify-between">
                    <dt>Ball Speed</dt>
                    <dd className="font-mono text-slate-200 tabular-nums">
                      {lvl.ballSpeed} px/s
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt>Paddle Width</dt>
                    <dd className="font-mono text-slate-200 tabular-nums">
                      {lvl.paddleWidth} px
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt>Armored Rate</dt>
                    <dd className="font-mono text-slate-200 tabular-nums">
                      {Math.round(lvl.armoredChance * 100)}%
                    </dd>
                  </div>
                </dl>
              </div>

              <button
                type="button"
                onClick={() => onPlayLevel(lvl.level)}
                className="mt-5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-4 text-xs font-semibold text-slate-100 transition-colors hover:border-cyan-500/60 hover:bg-cyan-500 hover:text-slate-950 whitespace-nowrap shrink-0"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Play Stage {lvl.level}</span>
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
};
