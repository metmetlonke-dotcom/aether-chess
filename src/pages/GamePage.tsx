import React, { useCallback, useMemo, useState } from 'react';
import {
  Activity,
  Award,
  Check,
  Copy,
  Cpu,
  Flag,
  Handshake,
  LogOut,
  Maximize2,
  Minimize2,
  RefreshCw,
  RotateCcw,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react';
import { ChessBoard } from '../components/ChessBoard';
import { EvalBar } from '../components/EvalBar';
import { MoveList } from '../components/MoveList';
import { PlayerBar } from '../components/PlayerBar';
import { QuickChat } from '../components/QuickChat';
import { detectOpening } from '../engine/openings';
import type {
  BoardEffectTrigger,
  ChatMessage,
  ConnectionState,
  EvalScore,
  GameMode,
  GameResult,
  MoveRecord,
  PieceColor,
  PieceType,
  UserSettings,
} from '../types/chess';
import {
  evalToApproxWhitePct,
  formatEvalDisplay,
  getCapturedPiecesFromMoves,
} from '../utils/chessHelpers';

interface GamePageProps {
  mode: GameMode;
  roomCode: string | null;
  playerColor: PieceColor;
  whiteName: string;
  blackName: string;
  fen: string;
  moves: MoveRecord[];
  whiteMs: number;
  blackMs: number;
  clockRunning: boolean;
  clockSyncedAtPerf: number;
  activeColor: PieceColor;
  result: GameResult | null;
  drawOfferFrom: PieceColor | null;
  rematchRequestedBy: PieceColor | null;
  connectionState: ConnectionState;
  rttMs: number | null;
  chatMessages: ChatMessage[];
  evalScore: EvalScore | null;
  isAnalyzing: boolean;
  effectTrigger: BoardEffectTrigger | null;
  settings: UserSettings;
  isFullscreen: boolean;
  onMove: (from: string, to: string, promotion?: PieceType) => boolean;
  onOfferDraw: () => void;
  onRespondDraw: (accept: boolean) => void;
  onResign: () => void;
  onRequestRematch: () => void;
  onAcceptRematch: () => void;
  onLeaveRoom: () => void;
  onOpenReview: () => void;
  onSendChat: (text: string) => void;
  onToggleEngine: () => void;
  onToggleFullscreen: () => void;
  onToggleSound: () => void;
  onReconnect: () => void;
}

export const GamePage: React.FC<GamePageProps> = ({
  mode,
  roomCode,
  playerColor,
  whiteName,
  blackName,
  fen,
  moves,
  whiteMs,
  blackMs,
  clockRunning,
  clockSyncedAtPerf,
  activeColor,
  result,
  drawOfferFrom,
  rematchRequestedBy,
  connectionState,
  rttMs,
  chatMessages,
  evalScore,
  isAnalyzing,
  effectTrigger,
  settings,
  isFullscreen,
  onMove,
  onOfferDraw,
  onRespondDraw,
  onResign,
  onRequestRematch,
  onAcceptRematch,
  onLeaveRoom,
  onOpenReview,
  onSendChat,
  onToggleEngine,
  onToggleFullscreen,
  onToggleSound,
  onReconnect,
}) => {
  const [inspectPly, setInspectPly] = useState<number | null>(null);
  const [confirmResign, setConfirmResign] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [localFlipped, setLocalFlipped] = useState(false);

  const orientation: PieceColor =
    mode === 'local'
      ? localFlipped
        ? 'b'
        : 'w'
      : playerColor;

  const topColor: PieceColor = orientation === 'w' ? 'b' : 'w';
  const bottomColor: PieceColor = orientation;

  const isInspectingHistory =
    inspectPly !== null && inspectPly >= 0 && inspectPly < moves.length - 1;

  const displayedFen = isInspectingHistory
    ? moves[inspectPly].fenAfter
    : fen;

  const lastMove = useMemo(() => {
    if (isInspectingHistory && inspectPly !== null) {
      const m = moves[inspectPly];
      return m ? { from: m.from, to: m.to } : null;
    }
    const last = moves[moves.length - 1];
    return last ? { from: last.from, to: last.to } : null;
  }, [moves, inspectPly, isInspectingHistory]);

  const { capturedByWhite, capturedByBlack, whiteAdvantage } = useMemo(
    () => getCapturedPiecesFromMoves(moves),
    [moves]
  );

  const opening = useMemo(
    () => detectOpening(moves.map((m) => m.san)),
    [moves]
  );

  const handleCopyRoom = async () => {
    if (!roomCode) return;
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // ignore
    }
  };

  const canPlayOnBoard =
    !result &&
    !isInspectingHistory &&
    (mode === 'local' || connectionState === 'connected' || connectionState === 'reconnecting');

  const approxWhitePct = evalToApproxWhitePct(evalScore);
  const incomingDraw =
    mode === 'online' && drawOfferFrom !== null && drawOfferFrom !== playerColor && !result;
  const incomingRematch =
    mode === 'online' && rematchRequestedBy !== null && rematchRequestedBy !== playerColor && Boolean(result);

  const resultHeadline = useMemo(() => {
    if (!result) return '';
    if (result.winner === 'draw') return `Draw • ${result.reason.replace(/-/g, ' ')}`;
    return `${result.winner === 'w' ? 'White' : 'Black'} Wins • ${result.reason.replace(/-/g, ' ')}`;
  }, [result]);

  const handleBoardMove = useCallback(
    (from: string, to: string, promo?: PieceType) => {
      setInspectPly(null);
      return onMove(from, to, promo);
    },
    [onMove]
  );

  const bestMoveHint =
    mode === 'local' &&
    settings.engineEnabled &&
    settings.showBestMoveArrow &&
    !isInspectingHistory &&
    !result
      ? evalScore?.bestMoveUci ?? null
      : null;

  if (isFullscreen) {
    return (
      <main className="relative z-10 flex h-dvh w-screen flex-col items-center justify-center gap-2 overflow-hidden px-2 py-2">
        {/* Minimal floating exit fullscreen & sound bar */}
        <div className="fixed right-3 top-3 z-40 flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleSound}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700/70 bg-slate-950/75 text-slate-300 backdrop-blur-md transition hover:border-emerald-400/50 hover:text-white"
            aria-label={settings.soundEnabled ? 'Mute sound' : 'Enable sound'}
            title={settings.soundEnabled ? 'Sound ON' : 'Sound OFF'}
          >
            {settings.soundEnabled ? (
              <Volume2 className="h-4 w-4 text-cyan-300" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-500" />
            )}
          </button>
          <button
            type="button"
            onClick={onToggleFullscreen}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-slate-950/80 px-3 text-xs font-semibold text-emerald-200 backdrop-blur-md transition hover:border-cyan-400/60 hover:text-white"
            aria-label="Exit Fullscreen"
          >
            <Minimize2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Exit Fullscreen</span>
          </button>
        </div>

        {/* Compact Incoming Draw Offer in Fullscreen */}
        {incomingDraw && (
          <div className="glass-panel-accent fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-xl px-4 py-2 text-xs">
            <span className="font-semibold text-cyan-100">Opponent offers a draw</span>
            <button
              type="button"
              onClick={() => onRespondDraw(true)}
              className="rounded-lg bg-emerald-500 px-3 py-1 font-semibold text-slate-950"
            >
              Accept
            </button>
            <button
              type="button"
              onClick={() => onRespondDraw(false)}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1 text-slate-200"
            >
              Decline
            </button>
          </div>
        )}

        {/* Compact Match Complete Banner in Fullscreen */}
        {result && (
          <div className="glass-panel-accent fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 flex-wrap items-center justify-center gap-2.5 rounded-xl px-4 py-2.5 text-xs">
            <span className="font-semibold capitalize text-white">{resultHeadline}</span>
            <button
              type="button"
              onClick={onOpenReview}
              className="rounded-lg bg-gradient-to-r from-emerald-500 to-cyan-500 px-3 py-1 font-semibold text-slate-950"
            >
              Review
            </button>
            <button
              type="button"
              onClick={onToggleFullscreen}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1 text-slate-200"
            >
              Show Controls
            </button>
          </div>
        )}

        <PlayerBar
          label={topColor === 'w' ? `${whiteName} (White)` : `${blackName} (Black)`}
          color={topColor}
          clockMs={topColor === 'w' ? whiteMs : blackMs}
          clockSyncedAtPerf={clockSyncedAtPerf}
          clockRunning={clockRunning}
          isActiveTurn={activeColor === topColor}
          isGameEnded={Boolean(result)}
          capturedPieces={topColor === 'w' ? capturedByWhite : capturedByBlack}
          materialAdvantage={topColor === 'w' ? whiteAdvantage : -whiteAdvantage}
          pieceStyle={settings.pieceStyle}
          connectionState={mode === 'online' ? connectionState : undefined}
          rttMs={mode === 'online' ? rttMs : undefined}
          isOpponent={mode === 'online'}
          fullscreen
        />

        <ChessBoard
          fen={displayedFen}
          orientation={orientation}
          interactive={canPlayOnBoard}
          playerColor={mode === 'local' ? 'both' : playerColor}
          lastMove={lastMove}
          bestMoveHint={bestMoveHint}
          fullscreen
          settings={settings}
          effectTrigger={effectTrigger}
          onMove={handleBoardMove}
        />

        <PlayerBar
          label={bottomColor === 'w' ? `${whiteName} (White)` : `${blackName} (Black)`}
          color={bottomColor}
          clockMs={bottomColor === 'w' ? whiteMs : blackMs}
          clockSyncedAtPerf={clockSyncedAtPerf}
          clockRunning={clockRunning}
          isActiveTurn={activeColor === bottomColor}
          isGameEnded={Boolean(result)}
          capturedPieces={bottomColor === 'w' ? capturedByWhite : capturedByBlack}
          materialAdvantage={bottomColor === 'w' ? whiteAdvantage : -whiteAdvantage}
          pieceStyle={settings.pieceStyle}
          fullscreen
        />
      </main>
    );
  }

  return (
    <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-3 py-4 sm:px-4 sm:py-6">
      {/* Reconnection Banner */}
      {mode === 'online' && (connectionState === 'reconnecting' || connectionState === 'disconnected') && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-amber-950/50 px-4 py-2.5 text-xs text-amber-200">
          <div className="flex items-center gap-2">
            <WifiOff className="h-4 w-4 text-amber-400" />
            <span>Peer connection interrupted. Attempting to preserve match state...</span>
          </div>
          <button
            type="button"
            onClick={onReconnect}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400/20 px-3 py-1 font-semibold text-amber-100 hover:bg-amber-400/30"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Reconnect
          </button>
        </div>
      )}

      <div className="grid items-start gap-5 lg:grid-cols-[auto_1fr_340px] lg:gap-6">
        {/* Vertical Eval Bar (desktop left of board) */}
        <div className="hidden h-[min(74vh,590px)] py-12 lg:flex">
          <EvalBar
            evalScore={evalScore}
            orientation={orientation}
            enabled={settings.engineEnabled}
            isAnalyzing={isAnalyzing}
          />
        </div>

        {/* Center Focus: Opponent Bar + Chessboard + Player Bar */}
        <div className="flex flex-col items-center gap-2.5">
          <div className="mx-auto flex w-full max-w-[min(88vw,560px)] items-center justify-between gap-2 sm:max-w-[min(74vh,590px)]">
            <span className="truncate text-[11px] font-medium text-slate-400">
              {mode === 'online' ? `Online Match • ${roomCode ?? ''}` : 'Local Match'}
            </span>
            <button
              type="button"
              onClick={onToggleFullscreen}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-950/40 px-2.5 py-1 text-xs font-semibold text-emerald-200 transition hover:border-cyan-400/50 hover:text-white"
              aria-label="Fullscreen Board"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span>Fullscreen</span>
            </button>
          </div>

          <PlayerBar
            label={topColor === 'w' ? `${whiteName} (White)` : `${blackName} (Black)`}
            color={topColor}
            clockMs={topColor === 'w' ? whiteMs : blackMs}
            clockSyncedAtPerf={clockSyncedAtPerf}
            clockRunning={clockRunning}
            isActiveTurn={activeColor === topColor}
            isGameEnded={Boolean(result)}
            capturedPieces={topColor === 'w' ? capturedByWhite : capturedByBlack}
            materialAdvantage={topColor === 'w' ? whiteAdvantage : -whiteAdvantage}
            pieceStyle={settings.pieceStyle}
            connectionState={mode === 'online' ? connectionState : undefined}
            rttMs={mode === 'online' ? rttMs : undefined}
            isOpponent={mode === 'online'}
          />

          <ChessBoard
            fen={displayedFen}
            orientation={orientation}
            interactive={canPlayOnBoard}
            playerColor={mode === 'local' ? 'both' : playerColor}
            lastMove={lastMove}
            bestMoveHint={bestMoveHint}
            settings={settings}
            effectTrigger={effectTrigger}
            onMove={handleBoardMove}
          />

          <PlayerBar
            label={bottomColor === 'w' ? `${whiteName} (White)` : `${blackName} (Black)`}
            color={bottomColor}
            clockMs={bottomColor === 'w' ? whiteMs : blackMs}
            clockSyncedAtPerf={clockSyncedAtPerf}
            clockRunning={clockRunning}
            isActiveTurn={activeColor === bottomColor}
            isGameEnded={Boolean(result)}
            capturedPieces={bottomColor === 'w' ? capturedByWhite : capturedByBlack}
            materialAdvantage={bottomColor === 'w' ? whiteAdvantage : -whiteAdvantage}
            pieceStyle={settings.pieceStyle}
          />

          {isInspectingHistory && (
            <button
              type="button"
              onClick={() => setInspectPly(null)}
              className="rounded-lg border border-cyan-400/40 bg-cyan-950/50 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-900/60"
            >
              Viewing move {(inspectPly ?? 0) + 1} • Return to Live Board
            </button>
          )}
        </div>

        {/* Right / Bottom Side Panel */}
        <aside className="glass-panel flex flex-col gap-4 rounded-2xl p-4">
          {/* Opening & Mode Header */}
          <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
            <div className="min-w-0">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                {opening.eco} • Opening
              </div>
              <div className="truncate text-xs font-medium text-slate-200">
                {opening.name}
              </div>
            </div>
            {mode === 'local' && (
              <button
                type="button"
                onClick={() => setLocalFlipped((f) => !f)}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200 hover:border-emerald-400/50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Flip
              </button>
            )}
          </div>

          {/* Stockfish Evaluation Card */}
          <div className="rounded-xl border border-slate-800/80 bg-slate-950/70 p-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                <Cpu className="h-3.5 w-3.5 text-cyan-400" />
                <span>Stockfish 19 WASM</span>
              </div>
              <button
                type="button"
                onClick={onToggleEngine}
                className={`rounded-md px-2 py-0.5 text-[11px] font-semibold transition ${
                  settings.engineEnabled
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {settings.engineEnabled ? 'ON' : 'OFF'}
              </button>
            </div>

            {settings.engineEnabled ? (
              <div className="mt-2.5 space-y-1.5">
                <div className="flex items-baseline justify-between">
                  <span className="font-mono-num text-lg font-bold text-white">
                    {formatEvalDisplay(evalScore)}
                  </span>
                  <span className="font-mono-num text-[11px] text-slate-400">
                    Depth {evalScore?.depth ?? 0} • Best:{' '}
                    <strong className="text-cyan-300">
                      {evalScore?.bestMoveUci ?? '—'}
                    </strong>
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-all duration-300"
                    style={{ width: `${approxWhitePct}%` }}
                  />
                </div>
                <p className="text-[10px] text-slate-500">
                  Approx. engine estimate ({approxWhitePct}% White / {100 - approxWhitePct}% Black) — not a guaranteed win probability.
                </p>
              </div>
            ) : (
              <p className="mt-2 text-[11px] text-slate-500">
                Engine paused to save CPU &amp; battery.
              </p>
            )}
          </div>

          {/* Incoming Draw Offer */}
          {incomingDraw && (
            <div className="rounded-xl border border-cyan-400/40 bg-cyan-950/45 p-3 text-xs">
              <p className="font-semibold text-cyan-100">Opponent offers a draw</p>
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => onRespondDraw(true)}
                  className="flex-1 rounded-lg bg-emerald-500 py-1.5 font-semibold text-slate-950 hover:brightness-110"
                >
                  Accept
                </button>
                <button
                  type="button"
                  onClick={() => onRespondDraw(false)}
                  className="flex-1 rounded-lg border border-slate-700 bg-slate-900 py-1.5 text-slate-200 hover:bg-slate-800"
                >
                  Decline
                </button>
              </div>
            </div>
          )}

          {/* Game Over Result Banner */}
          {result && (
            <div className="rounded-xl border border-emerald-400/45 bg-emerald-950/40 p-3.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
                <Award className="h-4 w-4" />
                <span>Match Complete</span>
              </div>
              <p className="mt-1 text-sm font-semibold capitalize text-white">
                {resultHeadline}
              </p>
              <div className="mt-3 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={onOpenReview}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-emerald-500 to-cyan-500 py-2 text-xs font-semibold text-slate-950 hover:brightness-110"
                >
                  <Activity className="h-3.5 w-3.5" />
                  Game Review &amp; Analysis
                </button>

                {incomingRematch ? (
                  <button
                    type="button"
                    onClick={onAcceptRematch}
                    className="rounded-lg border border-cyan-400 bg-cyan-500/20 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/30"
                  >
                    Accept Opponent Rematch
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={rematchRequestedBy === playerColor}
                    onClick={onRequestRematch}
                    className="rounded-lg border border-slate-700 bg-slate-900 py-2 text-xs font-semibold text-slate-200 hover:border-emerald-400/50 disabled:opacity-60"
                  >
                    {rematchRequestedBy === playerColor
                      ? 'Rematch Requested...'
                      : 'Request Rematch'}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Move History */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
              <span>Moves ({moves.length})</span>
              {inspectPly !== null && (
                <button
                  type="button"
                  onClick={() => setInspectPly(null)}
                  className="text-[11px] text-cyan-300 hover:underline"
                >
                  Live
                </button>
              )}
            </div>
            <MoveList
              moves={moves}
              activePly={inspectPly}
              onSelectPly={(idx) => setInspectPly(idx)}
            />
          </div>

          {/* Game Actions */}
          <div className="grid grid-cols-2 gap-2">
            {!result && (
              <>
                <button
                  type="button"
                  disabled={mode === 'online' && drawOfferFrom === playerColor}
                  onClick={onOfferDraw}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900/80 py-2 text-xs font-medium text-slate-200 transition hover:border-cyan-400/50 disabled:opacity-50"
                >
                  <Handshake className="h-3.5 w-3.5 text-cyan-400" />
                  {drawOfferFrom === playerColor ? 'Draw Offered' : 'Offer Draw'}
                </button>

                {confirmResign ? (
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmResign(false);
                      onResign();
                    }}
                    onMouseLeave={() => setConfirmResign(false)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-400 bg-rose-500/25 py-2 text-xs font-semibold text-rose-100"
                  >
                    Confirm Resign
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmResign(true)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900/80 py-2 text-xs font-medium text-rose-300 transition hover:border-rose-400/50"
                  >
                    <Flag className="h-3.5 w-3.5" />
                    Resign
                  </button>
                )}
              </>
            )}

            {roomCode && (
              <button
                type="button"
                onClick={handleCopyRoom}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900/80 py-2 text-xs font-medium text-slate-200 transition hover:border-emerald-400/50"
              >
                {copiedCode ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-emerald-400" />
                )}
                {copiedCode ? 'Copied' : `Code: ${roomCode}`}
              </button>
            )}

            <button
              type="button"
              onClick={onLeaveRoom}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950/70 py-2 text-xs font-medium text-slate-400 transition hover:border-slate-600 hover:text-slate-200"
            >
              <LogOut className="h-3.5 w-3.5" />
              Leave
            </button>
          </div>

          {/* Quick Chat (online mode) */}
          {mode === 'online' && (
            <div className="border-t border-slate-800/80 pt-3">
              <QuickChat
                messages={chatMessages}
                disabled={connectionState !== 'connected'}
                onSend={onSendChat}
              />
            </div>
          )}
        </aside>
      </div>
    </main>
  );
};
