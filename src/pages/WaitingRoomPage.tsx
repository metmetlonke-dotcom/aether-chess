import React, { useEffect, useState } from 'react';
import { Check, Copy, Loader2, Share2, XCircle } from 'lucide-react';
import { ROOM_TTL_MS } from '../network/webrtcService';
import type { ConnectionState, GameConfig } from '../types/chess';
import { formatClockMs } from '../utils/clock';

interface WaitingRoomPageProps {
  roomCode: string;
  config: GameConfig;
  connectionState: ConnectionState;
  statusDetail: string;
  createdAt: number;
  onCancelRoom: () => void;
}

export const WaitingRoomPage: React.FC<WaitingRoomPageProps> = ({
  roomCode,
  config,
  connectionState,
  statusDetail,
  createdAt,
  onCancelRoom,
}) => {
  const [copied, setCopied] = useState(false);
  const [remainingMs, setRemainingMs] = useState(ROOM_TTL_MS);

  useEffect(() => {
    const id = window.setInterval(() => {
      const left = Math.max(0, ROOM_TTL_MS - (Date.now() - createdAt));
      setRemainingMs(left);
    }, 1000);
    return () => window.clearInterval(id);
  }, [createdAt]);

  const inviteUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}?room=${roomCode}`
      : roomCode;

  const handleCopyInvite = async () => {
    const text = `Join my Aether Chess match (${config.timeMinutes}+${config.incrementSeconds})!\nRoom Code: ${roomCode}\nLink: ${inviteUrl}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback
    }
  };

  const handleShareInvite = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Aether Chess Invitation',
          text: `Join my chess room (${config.timeMinutes}+${config.incrementSeconds}) with code ${roomCode}`,
          url: inviteUrl,
        });
        return;
      } catch {
        // User cancelled or unsupported
      }
    }
    await handleCopyInvite();
  };

  return (
    <main className="relative z-10 mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4 py-10">
      <div className="glass-panel-accent space-y-6 rounded-2xl p-6 text-center sm:p-8">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-emerald-400/40 bg-emerald-950/50 text-emerald-300 animate-pulse-emerald">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-emerald-400">
            Waiting For Opponent
          </p>
          <h1 className="font-display mt-1 text-2xl font-bold text-white">
            Share Room Code
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            {statusDetail || 'Your peer channel is open and listening.'}
          </p>
        </div>

        {/* Room Code Box */}
        <div className="rounded-xl border border-emerald-500/35 bg-slate-950/85 px-4 py-5 shadow-inner">
          <div className="font-mono-num text-4xl font-bold tracking-[0.3em] text-emerald-300 sm:text-5xl">
            {roomCode}
          </div>
          <div className="mt-3 flex items-center justify-center gap-4 text-xs text-slate-400">
            <span>
              Time: <strong className="text-slate-200">{config.timeMinutes}+{config.incrementSeconds}</strong>
            </span>
            <span>•</span>
            <span>
              Color: <strong className="capitalize text-slate-200">{config.hostColorPreference}</strong>
            </span>
          </div>
        </div>

        {/* Invite Actions */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleCopyInvite}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-3 text-sm font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Invitation Copied' : 'Copy Invitation'}
          </button>

          <button
            type="button"
            onClick={handleShareInvite}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-4 py-3 text-sm font-semibold text-cyan-200 transition hover:bg-cyan-500/25"
          >
            <Share2 className="h-4 w-4" />
            Share Link
          </button>
        </div>

        {/* Connection & Expiration Footer */}
        <div className="flex items-center justify-between border-t border-slate-800/80 pt-4 text-xs text-slate-400">
          <span>
            Status:{' '}
            <strong className="text-emerald-300">
              {connectionState === 'waiting' ? 'Ready (2-player max)' : connectionState}
            </strong>
          </span>
          <span className="font-mono-num">
            Expires in {formatClockMs(remainingMs)}
          </span>
        </div>

        <button
          type="button"
          onClick={onCancelRoom}
          className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-rose-300/80 transition hover:text-rose-200"
        >
          <XCircle className="h-4 w-4" />
          Cancel Room
        </button>
      </div>
    </main>
  );
};
