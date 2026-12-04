import React from 'react';
import { Keyboard, Mouse, Smartphone, Trash2, Trophy } from 'lucide-react';
import { HighScoreEntry } from '../game/types';

interface ControlsAndScoresSectionProps {
  highScores: HighScoreEntry[];
  onClearScores: () => void;
}

export const ControlsAndScoresSection: React.FC<ControlsAndScoresSectionProps> = ({
  highScores,
  onClearScores,
}) => {
  return (
    <section
      id="controls"
      className="mx-auto max-w-[1200px] border-t border-slate-800/80 px-4 py-14 sm:px-6"
    >
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        
        <div className="lg:col-span-6">
          <p className="text-sm font-medium text-cyan-400">
            Play Anywhere · Seamless Input Switching
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Controls & Rules
          </h2>

          <div className="mt-6 space-y-4">
            <div className="flex items-start gap-4 rounded-xl border border-slate-800 bg-[#0D1424] p-4">
              <Keyboard className="mt-0.5 h-5 w-5 shrink-0 text-cyan-400" />
              <div>
                <h3 className="text-sm font-bold text-white">Keyboard</h3>
                <p className="mt-1 text-sm text-slate-300">
                  Use <kbd className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono text-xs text-slate-200">←</kbd>{' '}
                  <kbd className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono text-xs text-slate-200">→</kbd> or{' '}
                  <kbd className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono text-xs text-slate-200">A</kbd>{' '}
                  <kbd className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono text-xs text-slate-200">D</kbd> to steer the paddle,{' '}
                  <kbd className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono text-xs text-slate-200">Space</kbd> to launch, and{' '}
                  <kbd className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono text-xs text-slate-200">P</kbd> to pause.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 rounded-xl border border-slate-800 bg-[#0D1424] p-4">
              <Mouse className="mt-0.5 h-5 w-5 shrink-0 text-cyan-400" />
              <div>
                <h3 className="text-sm font-bold text-white">Mouse Pointer</h3>
                <p className="mt-1 text-sm text-slate-300">
                  Sweep the cursor horizontally inside the game arena for instant 1:1 paddle tracking. Click anywhere in the arena to launch the ball.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 rounded-xl border border-slate-800 bg-[#0D1424] p-4">
              <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-cyan-400" />
              <div>
                <h3 className="text-sm font-bold text-white">Touch & Mobile</h3>
                <p className="mt-1 text-sm text-slate-300">
                  Drag your finger directly across the canvas or use the oversized Left, Launch, and Right touch buttons below the screen.
                </p>
              </div>
            </div>
          </div>
        </div>

        
        <div className="lg:col-span-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-cyan-400">
                Browser Local Storage · Top Runs
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Arcade Leaderboard
              </h2>
            </div>

            {highScores.length > 0 && (
              <button
                type="button"
                onClick={onClearScores}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 text-xs font-medium text-slate-400 transition-colors hover:border-slate-700 hover:text-rose-400 whitespace-nowrap shrink-0"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear</span>
              </button>
            )}
          </div>

          <div className="mt-6 overflow-hidden rounded-xl border border-slate-800 bg-[#0D1424]">
            {highScores.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                <Trophy className="h-8 w-8 text-slate-600" />
                <p className="mt-3 text-sm font-medium text-slate-300">
                  No runs recorded yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Finish a game in the arena above to save your score here.
                </p>
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-800 bg-[#0B1120] text-xs font-medium text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Rank</th>
                    <th className="px-4 py-3">Player</th>
                    <th className="px-4 py-3">Difficulty</th>
                    <th className="px-4 py-3 text-right">Stage</th>
                    <th className="px-4 py-3 text-right">Bugs</th>
                    <th className="px-4 py-3 text-right">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {highScores.map((entry, idx) => (
                    <tr key={entry.id} className="hover:bg-slate-900/50">
                      <td className="px-4 py-3 font-mono text-xs text-slate-400 tabular-nums">
                        #{idx + 1}
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold text-white">
                        {entry.player}
                        <span className="ml-2 font-sans text-xs font-normal text-slate-500">
                          {entry.date}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs capitalize text-slate-300">
                        {entry.difficulty ?? 'normal'}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-cyan-400 tabular-nums">
                        {entry.level}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-slate-300 tabular-nums">
                        {entry.bugsDestroyed}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-white tabular-nums">
                        {entry.score.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
