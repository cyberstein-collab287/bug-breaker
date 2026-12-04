import { useCallback, useEffect, useState } from 'react';
import { ControlsAndScoresSection } from './components/ControlsAndScoresSection';
import { GameArena } from './components/GameArena';
import { LevelsSection } from './components/LevelsSection';
import { MainPage } from './components/MainPage';
import { TopNav } from './components/TopNav';
import { Difficulty, HighScoreEntry } from './game/types';

const STORAGE_KEY = 'bug_breaker_high_scores_v1';

function loadHighScores(): HighScoreEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activePage, setActivePage] = useState<'main' | 'game'>('main');
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const [highScores, setHighScores] = useState<HighScoreEntry[]>(() => loadHighScores());
  const [selectedStartLevel, setSelectedStartLevel] = useState(1);
  const [startTrigger, setStartTrigger] = useState(0);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(highScores));
    } catch {
      
    }
  }, [highScores]);

  const bestScore = highScores.reduce((max, item) => Math.max(max, item.score), 0);

  const handleSaveHighScore = useCallback(
    (entry: Omit<HighScoreEntry, 'id' | 'date'>) => {
      const next: HighScoreEntry = {
        ...entry,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        date: new Date().toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
        }),
      };
      setHighScores((prev) =>
        [...prev, next].sort((a, b) => b.score - a.score).slice(0, 8)
      );
    },
    []
  );

  const handleClearScores = useCallback(() => {
    setHighScores([]);
  }, []);

  const handleGoMainPage = useCallback((sectionId?: string) => {
    setActivePage('main');
    if (sectionId) {
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 40);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleStartGame = useCallback(() => {
    setActivePage('game');
    setStartTrigger((c) => c + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handlePlayLevel = useCallback((lvl: number) => {
    setSelectedStartLevel(lvl);
    setActivePage('game');
    setStartTrigger((c) => c + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100">
      <TopNav
        activePage={activePage}
        onGoMainPage={handleGoMainPage}
        onStartPlay={handleStartGame}
      />

      <main>
        {activePage === 'main' ? (
          <>
            <MainPage
              difficulty={difficulty}
              onSelectDifficulty={setDifficulty}
              selectedStartLevel={selectedStartLevel}
              onSelectStartLevel={setSelectedStartLevel}
              highScores={highScores}
              onStartGame={handleStartGame}
            />

            <LevelsSection
              selectedLevel={selectedStartLevel}
              onPlayLevel={handlePlayLevel}
            />

            <ControlsAndScoresSection
              highScores={highScores}
              onClearScores={handleClearScores}
            />
          </>
        ) : (
          <GameArena
            bestScore={bestScore}
            difficulty={difficulty}
            selectedStartLevel={selectedStartLevel}
            onSelectStartLevel={setSelectedStartLevel}
            onSaveHighScore={handleSaveHighScore}
            onReturnToMainPage={() => handleGoMainPage()}
            startTrigger={startTrigger}
          />
        )}
      </main>

      <footer className="border-t border-slate-800/80 bg-[#060A13] py-8">
        <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-between gap-4 px-4 text-xs text-slate-400 sm:flex-row sm:px-6">
          <span className="font-display font-semibold text-slate-200">
            Bug Breaker
          </span>
          <div className="flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={() => handleGoMainPage('levels')}
              className="hover:text-cyan-400"
            >
              Levels
            </button>
            <button
              type="button"
              onClick={() => handleGoMainPage('controls')}
              className="hover:text-cyan-400"
            >
              Leaderboard
            </button>
            <button
              type="button"
              onClick={() => handleGoMainPage()}
              className="h-9 rounded-lg border border-slate-700 bg-slate-900 px-3.5 text-xs font-semibold text-slate-200 transition-colors hover:border-cyan-500/50 hover:text-cyan-300 whitespace-nowrap shrink-0"
            >
              Return to Main Page
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
