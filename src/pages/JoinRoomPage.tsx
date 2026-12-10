import React, { useState } from 'react';
import { ArrowLeft, AlertCircle, Loader2, LogIn, User } from 'lucide-react';
import { isValidRoomCode, normalizeRoomCode } from '../network/webrtcService';
import type { ConnectionState } from '../types/chess';

interface JoinRoomPageProps {
  initialCode?: string;
  connectionState: ConnectionState;
  errorMessage: string | null;
  onBack: () => void;
  onJoinRoom: (roomCode: string, playerName: string) => void;
}

export const JoinRoomPage: React.FC<JoinRoomPageProps> = ({
  initialCode = '',
  connectionState,
  errorMessage,
  onBack,
  onJoinRoom,
}) => {
  const [roomCode, setRoomCode] = useState(normalizeRoomCode(initialCode));
  const [playerName, setPlayerName] = useState('Player 2');
  const [validationError, setValidationError] = useState<string | null>(null);

  const isConnecting = connectionState === 'connecting';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = normalizeRoomCode(roomCode);
    setRoomCode(cleaned);
    if (!isValidRoomCode(cleaned)) {
      setValidationError('Please enter a valid 6-character room code (letters A-Z excluding I/L/O and digits 2-9).');
      return;
    }
    setValidationError(null);
    onJoinRoom(cleaned, playerName.trim() || 'Player 2');
  };

  const displayError = validationError || errorMessage;

  return (
    <main className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-8">
      <button
        type="button"
        onClick={onBack}
        className="mb-4 inline-flex w-fit items-center gap-1.5 text-xs font-medium text-slate-400 transition hover:text-slate-200"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Home
      </button>

      <form onSubmit={handleSubmit} className="glass-panel-accent space-y-5 rounded-2xl p-6 sm:p-8">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Join Match Room</h1>
          <p className="mt-1 text-xs text-slate-400">
            Enter the 6-character code shared by your opponent.
          </p>
        </div>

        <div className="space-y-2">
          <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300">
            <User className="h-3.5 w-3.5 text-cyan-400" />
            Your Label
          </label>
          <input
            type="text"
            maxLength={20}
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            placeholder="Player 2"
            disabled={isConnecting}
            className="w-full rounded-xl border border-slate-700/80 bg-slate-950/75 px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-cyan-400/70 disabled:opacity-60"
          />
        </div>

        <div className="space-y-2">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Room Code
          </label>
          <input
            type="text"
            value={roomCode}
            onChange={(e) => {
              setValidationError(null);
              setRoomCode(normalizeRoomCode(e.target.value));
            }}
            placeholder="A7K9P2"
            maxLength={6}
            autoCapitalize="characters"
            autoComplete="off"
            disabled={isConnecting}
            className="font-mono-num w-full rounded-xl border border-slate-700/80 bg-slate-950/85 px-4 py-3.5 text-center text-2xl font-bold tracking-[0.35em] text-emerald-300 uppercase outline-none transition placeholder:text-slate-600 focus:border-emerald-400 disabled:opacity-60"
          />
        </div>

        {displayError && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-950/40 p-3 text-xs text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <span>{displayError}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={isConnecting}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 py-3.5 text-sm font-semibold text-slate-950 shadow-[0_0_24px_rgba(6,182,212,0.3)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isConnecting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Connecting to Room...
            </>
          ) : (
            <>
              <LogIn className="h-4 w-4" />
              Connect &amp; Play
            </>
          )}
        </button>

        <p className="text-center text-[11px] leading-relaxed text-slate-500">
          Uses WebRTC peer-to-peer DataChannels with public STUN servers. If either device
          is behind a strict symmetric NAT/corporate firewall, configure a TURN relay in Settings.
        </p>
      </form>
    </main>
  );
};
