import React, { useState } from 'react';
import { ArrowLeft, Clock, Play, Shuffle, User } from 'lucide-react';
import type {
  ColorPreference,
  GameConfig,
  IncrementSeconds,
  TimeControlMinutes,
} from '../types/chess';

const TIME_OPTIONS: TimeControlMinutes[] = [1, 3, 5, 10, 15, 30];
const INCREMENT_OPTIONS: IncrementSeconds[] = [0, 2, 5, 10];

interface CreateRoomPageProps {
  onBack: () => void;
  onCreateRoom: (config: GameConfig) => void;
}

export const CreateRoomPage: React.FC<CreateRoomPageProps> = ({
  onBack,
  onCreateRoom,
}) => {
  const [timeMinutes, setTimeMinutes] = useState<TimeControlMinutes>(10);
  const [incrementSeconds, setIncrementSeconds] = useState<IncrementSeconds>(2);
  const [hostColorPreference, setHostColorPreference] =
    useState<ColorPreference>('random');
  const [hostName, setHostName] = useState('Player 1');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCreateRoom({
      timeMinutes,
      incrementSeconds,
      hostColorPreference,
      hostName: hostName.trim() || 'Player 1',
    });
  };

  return (
    <main className="relative z-10 mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 py-8">
      <button
        type="button"
        onClick={onBack}
        className="mb-4 inline-flex w-fit items-center gap-1.5 text-xs font-medium text-slate-400 transition hover:text-slate-200"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Home
      </button>

      <form onSubmit={handleSubmit} className="glass-panel-accent space-y-6 rounded-2xl p-6 sm:p-8">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Create Match Room</h1>
          <p className="mt-1 text-xs text-slate-400">
            Configure time controls and side preference before generating your room code.
          </p>
        </div>

        {/* Display Name */}
        <div className="space-y-2">
          <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300">
            <User className="h-3.5 w-3.5 text-emerald-400" />
            Your Label
          </label>
          <input
            type="text"
            maxLength={20}
            value={hostName}
            onChange={(e) => setHostName(e.target.value)}
            placeholder="Player 1"
            className="w-full rounded-xl border border-slate-700/80 bg-slate-950/75 px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-emerald-400/70"
          />
        </div>

        {/* Time Control */}
        <div className="space-y-2.5">
          <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300">
            <Clock className="h-3.5 w-3.5 text-emerald-400" />
            Time Control (Minutes)
          </label>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {TIME_OPTIONS.map((min) => (
              <button
                key={min}
                type="button"
                onClick={() => setTimeMinutes(min)}
                className={`font-mono-num rounded-xl border py-2.5 text-sm font-semibold transition ${
                  timeMinutes === min
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200 shadow-[0_0_16px_rgba(16,185,129,0.2)]'
                    : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-600'
                }`}
              >
                {min}m
              </button>
            ))}
          </div>
        </div>

        {/* Increment */}
        <div className="space-y-2.5">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Increment Per Move (Seconds)
          </label>
          <div className="grid grid-cols-4 gap-2">
            {INCREMENT_OPTIONS.map((inc) => (
              <button
                key={inc}
                type="button"
                onClick={() => setIncrementSeconds(inc)}
                className={`font-mono-num rounded-xl border py-2.5 text-sm font-semibold transition ${
                  incrementSeconds === inc
                    ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200 shadow-[0_0_16px_rgba(6,182,212,0.2)]'
                    : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-600'
                }`}
              >
                +{inc}s
              </button>
            ))}
          </div>
        </div>

        {/* Starting Color */}
        <div className="space-y-2.5">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Starting Color
          </label>
          <div className="grid grid-cols-3 gap-2.5">
            {(
              [
                { id: 'white', label: 'White', dot: 'bg-slate-100' },
                { id: 'random', label: 'Random', dot: null },
                { id: 'black', label: 'Black', dot: 'bg-slate-900 border border-emerald-400/60' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setHostColorPreference(opt.id)}
                className={`flex items-center justify-center gap-2 rounded-xl border py-3 text-sm font-semibold transition ${
                  hostColorPreference === opt.id
                    ? 'border-emerald-400 bg-emerald-500/20 text-white'
                    : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-600'
                }`}
              >
                {opt.dot ? (
                  <span className={`h-3.5 w-3.5 rounded-full ${opt.dot}`} />
                ) : (
                  <Shuffle className="h-3.5 w-3.5 text-cyan-300" />
                )}
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
        </div>

        <button
          type="submit"
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 py-3.5 text-sm font-semibold text-slate-950 shadow-[0_0_24px_rgba(16,185,129,0.3)] transition hover:brightness-110"
        >
          <Play className="h-4 w-4" />
          Create Room ({timeMinutes}+{incrementSeconds})
        </button>
      </form>
    </main>
  );
};
