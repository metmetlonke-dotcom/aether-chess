import React from 'react';
import { ArrowRight, Cpu, Plus, Radio, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { ChessPieceSvg } from '../engine/pieces';
import type { PageRoute, UserSettings } from '../types/chess';

interface HomePageProps {
  settings: UserSettings;
  onNavigate: (route: PageRoute) => void;
  onStartLocalGame: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  settings,
  onNavigate,
  onStartLocalGame,
}) => {
  return (
    <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-10 sm:py-16">
      <div className="grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
        {/* Hero Copy & Primary Actions */}
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-950/40 px-3 py-1 text-xs font-medium text-emerald-300">
            <Radio className="h-3.5 w-3.5 animate-pulse" />
            <span>Direct Peer-to-Peer WebRTC Chess</span>
          </div>

          <h1 className="font-display text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
            Chess, Forged in{' '}
            <span className="bg-gradient-to-r from-emerald-400 via-cyan-300 to-sky-400 bg-clip-text text-transparent">
              Light &amp; Strategy
            </span>
          </h1>

          <p className="max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
            Challenge a friend on any device with real-time WebRTC synchronization,
            timestamp-accurate tournament clocks, Stockfish WebAssembly analysis, and
            cinematic energy effects engineered for clarity at 60 FPS.
          </p>

          {/* Primary Action Buttons */}
          <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap">
            <button
              type="button"
              onClick={() => onNavigate('create')}
              className="group inline-flex items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-6 py-3.5 text-sm font-semibold text-slate-950 shadow-[0_0_28px_rgba(16,185,129,0.35)] transition hover:brightness-110 active:scale-[0.99]"
            >
              <Plus className="h-4 w-4" />
              <span>Play Online — Create Room</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('join')}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-400/35 bg-slate-900/80 px-6 py-3.5 text-sm font-semibold text-emerald-200 transition hover:border-cyan-400/60 hover:bg-slate-800/90"
            >
              <Users className="h-4 w-4 text-cyan-300" />
              <span>Join Room</span>
            </button>

            <button
              type="button"
              onClick={onStartLocalGame}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700/70 bg-slate-950/70 px-5 py-3.5 text-sm font-medium text-slate-300 transition hover:border-slate-500 hover:text-white"
            >
              <Cpu className="h-4 w-4 text-emerald-400" />
              <span>Local Analysis Board</span>
            </button>
          </div>

          {/* Concise Feature Highlights */}
          <div className="grid grid-cols-1 gap-3 pt-4 sm:grid-cols-3">
            <div className="glass-panel rounded-xl p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
                <Radio className="h-4 w-4" />
                <span>Zero-Account Rooms</span>
              </div>
              <p className="mt-1 text-xs text-slate-400">
                Create a 6-character code and play across mobile or desktop instantly.
              </p>
            </div>
            <div className="glass-panel rounded-xl p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
                <Cpu className="h-4 w-4" />
                <span>Stockfish WASM</span>
              </div>
              <p className="mt-1 text-xs text-slate-400">
                In-browser Web Worker evaluation, best moves, and post-game review.
              </p>
            </div>
            <div className="glass-panel rounded-xl p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-sky-300">
                <Sparkles className="h-4 w-4" />
                <span>Cinematic VFX</span>
              </div>
              <p className="mt-1 text-xs text-slate-400">
                Energy rings, particle captures, and luminous trails with full controls.
              </p>
            </div>
          </div>
        </div>

        {/* Atmospheric Chess Visual Preview Card */}
        <div className="relative mx-auto w-full max-w-sm lg:max-w-md">
          <div className="glass-panel-accent relative overflow-hidden rounded-2xl p-6">
            <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-emerald-500/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-12 -left-12 h-44 w-44 rounded-full bg-cyan-500/15 blur-3xl" />

            <div className="relative flex flex-col items-center">
              {/* Glowing Ring Focal Emblem */}
              <div className="relative flex h-56 w-56 items-center justify-center">
                <div
                  className="absolute inset-2 rounded-full border border-emerald-400/40"
                  style={{
                    boxShadow:
                      '0 0 40px rgba(16, 185, 129, 0.28), inset 0 0 28px rgba(34, 211, 238, 0.2)',
                  }}
                />
                <div className="absolute inset-7 rounded-full border border-cyan-400/35" />
                <div className="grid grid-cols-2 gap-3 p-4">
                  <div className="h-16 w-16">
                    <ChessPieceSvg piece="k" color="w" style={settings.pieceStyle} />
                  </div>
                  <div className="h-16 w-16">
                    <ChessPieceSvg piece="q" color="b" style={settings.pieceStyle} />
                  </div>
                  <div className="h-16 w-16">
                    <ChessPieceSvg piece="n" color="b" style={settings.pieceStyle} />
                  </div>
                  <div className="h-16 w-16">
                    <ChessPieceSvg piece="r" color="w" style={settings.pieceStyle} />
                  </div>
                </div>
              </div>

              <div className="mt-3 w-full space-y-2 border-t border-slate-800/80 pt-4 text-xs text-slate-300">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Rules Engine</span>
                  <span className="font-mono-num text-emerald-300">FIDE Standard (chess.js)</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Game History Storage</span>
                  <span className="inline-flex items-center gap-1 text-cyan-300">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Session-Only (Private)
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};
