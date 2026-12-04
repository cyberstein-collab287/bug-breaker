import React from 'react';

interface TopNavProps {
  activePage: 'main' | 'game';
  onGoMainPage: (sectionId?: string) => void;
  onStartPlay: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  activePage,
  onGoMainPage,
  onStartPlay,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#070B14]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
        <button
          type="button"
          onClick={() => onGoMainPage()}
          className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 hover:text-cyan-300 transition-colors"
        >
          Bug Breaker
        </button>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300"
        >
          <button
            type="button"
            onClick={() => onGoMainPage()}
            className={`transition-colors hover:text-cyan-400 whitespace-nowrap shrink-0 ${
              activePage === 'main' ? 'text-cyan-400' : ''
            }`}
          >
            Main Page
          </button>
          <button
            type="button"
            onClick={() => onGoMainPage('levels')}
            className="transition-colors hover:text-cyan-400 whitespace-nowrap shrink-0"
          >
            Levels
          </button>
          <button
            type="button"
            onClick={() => onGoMainPage('controls')}
            className="transition-colors hover:text-cyan-400 whitespace-nowrap shrink-0"
          >
            Leaderboard
          </button>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onStartPlay}
            className="h-10 rounded-lg bg-cyan-500 px-4 text-xs font-bold text-slate-950 transition-colors hover:bg-cyan-400 focus-visible:outline-2 focus-visible:outline-cyan-300 whitespace-nowrap shrink-0"
          >
            {activePage === 'game' ? 'Restart Run' : 'Start Game'}
          </button>
        </div>
      </div>
    </header>
  );
};
