import React from 'react';
import { Crown, Settings, Home } from 'lucide-react';
import type { PageRoute } from '../types/chess';

interface NavigationProps {
  currentRoute: PageRoute;
  roomCode: string | null;
  inActiveMatch: boolean;
  onNavigate: (route: PageRoute) => void;
}

export const Navigation: React.FC<NavigationProps> = ({
  currentRoute,
  roomCode,
  inActiveMatch,
  onNavigate,
}) => {
  return (
    <header className="relative z-20 border-b border-slate-800/70 bg-slate-950/65 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <button
          type="button"
          onClick={() => onNavigate(inActiveMatch ? 'game' : 'home')}
          className="group flex items-center gap-2.5 text-left"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-400/35 bg-emerald-950/50 text-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.2)] transition group-hover:border-cyan-400/50 group-hover:text-cyan-300">
            <Crown className="h-5 w-5" />
          </span>
          <div>
            <span className="font-display block text-sm font-bold tracking-wider text-slate-100 sm:text-base">
              AETHER CHESS
            </span>
            <span className="block text-[10px] uppercase tracking-[0.2em] text-emerald-400/80">
              Cinematic P2P Arena
            </span>
          </div>
        </button>

        <div className="flex items-center gap-2 sm:gap-3">
          {roomCode && (
            <button
              type="button"
              onClick={() => onNavigate(inActiveMatch ? 'game' : 'waiting')}
              className="font-mono-num rounded-lg border border-emerald-500/30 bg-emerald-950/40 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 transition hover:border-cyan-400/50"
            >
              ROOM {roomCode}
            </button>
          )}

          {currentRoute !== 'home' && !inActiveMatch && (
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:text-white"
            >
              <Home className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Home</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onNavigate(currentRoute === 'settings' ? (inActiveMatch ? 'game' : 'home') : 'settings')}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
              currentRoute === 'settings'
                ? 'border-cyan-400/50 bg-cyan-950/40 text-cyan-200'
                : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-emerald-500/40 hover:text-white'
            }`}
            aria-label="Settings"
          >
            <Settings className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Settings</span>
          </button>
        </div>
      </div>
    </header>
  );
};
