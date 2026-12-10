import React, { useEffect, useState } from 'react';
import { Wifi, WifiOff } from 'lucide-react';
import { ChessPieceSvg } from '../engine/pieces';
import type { ConnectionState, PieceColor, PieceStyleId, PieceType } from '../types/chess';
import { formatClockMs } from '../utils/clock';

interface LiveClockProps {
  baseMs: number;
  syncedAtPerf: number;
  running: boolean;
  isActiveTurn: boolean;
  isGameEnded: boolean;
}

const LiveClock: React.FC<LiveClockProps> = React.memo(({
  baseMs,
  syncedAtPerf,
  running,
  isActiveTurn,
  isGameEnded,
}) => {
  const [tickNow, setTickNow] = useState<number>(() => syncedAtPerf);

  const shouldCount = running && isActiveTurn && !isGameEnded && syncedAtPerf > 0;

  useEffect(() => {
    if (!shouldCount) return;

    const remainingEstimate = Math.max(0, baseMs - (performance.now() - syncedAtPerf));
    const intervalMs = remainingEstimate <= 12_000 ? 100 : 250;

    const id = window.setInterval(() => {
      setTickNow(performance.now());
    }, intervalMs);

    return () => window.clearInterval(id);
  }, [shouldCount, baseMs, syncedAtPerf]);

  const displayMs = shouldCount
    ? Math.max(0, baseMs - Math.max(0, tickNow - syncedAtPerf))
    : baseMs;

  const lowTime = displayMs <= 20_000 && displayMs > 0;
  const expired = displayMs <= 0;

  return (
    <div
      className={`font-mono-num shrink-0 rounded-lg border px-3 py-1.5 text-base font-bold tracking-tight transition-colors sm:text-lg ${
        expired
          ? 'border-rose-500/50 bg-rose-950/60 text-rose-300'
          : isActiveTurn && !isGameEnded
            ? lowTime
              ? 'border-rose-400/60 bg-rose-950/50 text-rose-200'
              : 'border-emerald-400/50 bg-emerald-950/45 text-emerald-200'
            : 'border-slate-700/60 bg-slate-900/70 text-slate-400'
      }`}
    >
      {formatClockMs(displayMs)}
    </div>
  );
});

interface PlayerBarProps {
  label: string;
  color: PieceColor;
  clockMs: number;
  clockSyncedAtPerf?: number;
  clockRunning?: boolean;
  isActiveTurn: boolean;
  isGameEnded: boolean;
  capturedPieces: PieceType[];
  materialAdvantage: number;
  pieceStyle: PieceStyleId;
  connectionState?: ConnectionState;
  rttMs?: number | null;
  isOpponent?: boolean;
  fullscreen?: boolean;
}

export const PlayerBar: React.FC<PlayerBarProps> = React.memo(({
  label,
  color,
  clockMs,
  clockSyncedAtPerf = 0,
  clockRunning = false,
  isActiveTurn,
  isGameEnded,
  capturedPieces,
  materialAdvantage,
  pieceStyle,
  connectionState,
  rttMs,
  isOpponent = false,
  fullscreen = false,
}) => {
  const capturedColor: PieceColor = color === 'w' ? 'b' : 'w';

  return (
    <div
      className={`mx-auto flex w-full items-center justify-between gap-3 rounded-xl px-3.5 transition-colors duration-200 ${
        fullscreen
          ? 'max-w-[min(96vw,74dvh)] py-1.5 sm:max-w-[min(80dvh,90vw)]'
          : 'max-w-[min(88vw,560px)] py-2.5 sm:max-w-[min(74vh,590px)]'
      } ${
        isActiveTurn && !isGameEnded
          ? 'glass-panel-accent border-emerald-400/40'
          : 'glass-panel opacity-90'
      }`}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        {/* Color badge */}
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${
            color === 'w'
              ? 'border-slate-300/40 bg-slate-100 text-slate-950'
              : 'border-emerald-400/35 bg-slate-900 text-emerald-300'
          }`}
          title={color === 'w' ? 'White' : 'Black'}
        >
          <span
            className={`h-3 w-3 rounded-full ${
              color === 'w' ? 'bg-slate-900' : 'bg-emerald-400'
            }`}
          />
        </span>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="truncate text-sm font-semibold text-slate-100">{label}</span>
            {isOpponent && connectionState && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-medium ${
                  connectionState === 'connected'
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : connectionState === 'reconnecting'
                      ? 'bg-amber-500/15 text-amber-300'
                      : 'bg-rose-500/15 text-rose-300'
                }`}
                title={rttMs ? `Ping: ${rttMs}ms` : connectionState}
              >
                {connectionState === 'connected' ? (
                  <Wifi className="h-3 w-3" />
                ) : (
                  <WifiOff className="h-3 w-3" />
                )}
                <span className="hidden sm:inline">
                  {connectionState === 'connected'
                    ? rttMs !== null && rttMs !== undefined
                      ? `${rttMs}ms`
                      : 'Live'
                    : connectionState === 'reconnecting'
                      ? 'Reconnecting'
                      : 'Offline'}
                </span>
              </span>
            )}
          </div>

          {/* Captured pieces & advantage */}
          <div className="mt-0.5 flex h-4 items-center gap-0.5 overflow-hidden">
            {capturedPieces.slice(0, 14).map((p, idx) => (
              <div key={`${p}-${idx}`} className="h-3.5 w-3.5 shrink-0 opacity-90">
                <ChessPieceSvg piece={p} color={capturedColor} style={pieceStyle} />
              </div>
            ))}
            {materialAdvantage > 0 && (
              <span className="ml-1 text-[11px] font-semibold text-emerald-300">
                +{materialAdvantage}
              </span>
            )}
          </div>
        </div>
      </div>

      <LiveClock
        baseMs={clockMs}
        syncedAtPerf={clockSyncedAtPerf}
        running={clockRunning}
        isActiveTurn={isActiveTurn}
        isGameEnded={isGameEnded}
      />
    </div>
  );
});
