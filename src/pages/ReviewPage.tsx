import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Copy,
  Cpu,
  Download,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import { ChessBoard } from '../components/ChessBoard';
import { EvalBar } from '../components/EvalBar';
import { EvalGraph } from '../components/EvalGraph';
import { MoveList } from '../components/MoveList';
import { stockfishService } from '../engine/stockfishService';
import type {
  EvalScore,
  GameMode,
  GameResult,
  MoveClassification,
  MoveRecord,
  PieceColor,
  UserSettings,
} from '../types/chess';
import {
  classifyMoveFromEval,
  computeAccuracyPct,
  formatEvalDisplay,
} from '../utils/chessHelpers';
import { formatDurationMs } from '../utils/clock';

const INITIAL_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

interface ReviewPageProps {
  mode: GameMode;
  result: GameResult;
  initialMoves: MoveRecord[];
  whiteName: string;
  blackName: string;
  playerColor: PieceColor;
  rematchRequestedBy: PieceColor | null;
  settings: UserSettings;
  onUpdateMoves: (moves: MoveRecord[]) => void;
  onRequestRematch: () => void;
  onAcceptRematch: () => void;
  onBackHome: () => void;
}

export const ReviewPage: React.FC<ReviewPageProps> = ({
  mode,
  result,
  initialMoves,
  whiteName,
  blackName,
  playerColor,
  rematchRequestedBy,
  settings,
  onUpdateMoves,
  onRequestRematch,
  onAcceptRematch,
  onBackHome,
}) => {
  const [moves, setMoves] = useState<MoveRecord[]>(initialMoves);
  const [ply, setPly] = useState<number>(Math.max(-1, initialMoves.length - 1));
  const [flipped, setFlipped] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [copiedPgn, setCopiedPgn] = useState(false);
  const cancelledRef = useRef(false);

  useEffect(() => {
    cancelledRef.current = false;
    return () => {
      cancelledRef.current = true;
    };
  }, []);

  const runPostGameAnalysis = async () => {
    if (analyzing || moves.length === 0) return;
    setAnalyzing(true);
    setProgress(0);
    cancelledRef.current = false;

    try {
      const updated = [...moves];
      let prevEval: EvalScore = await stockfishService.evaluatePosition(INITIAL_FEN, 11);

      for (let i = 0; i < updated.length; i++) {
        if (cancelledRef.current) break;
        const m = updated[i];
        const afterEval =
          m.evalAfter ?? (await stockfishService.evaluatePosition(m.fenAfter, 11));
        const { classification, cpLoss } = classifyMoveFromEval(
          m.color,
          prevEval,
          afterEval,
          m.uci
        );
        updated[i] = {
          ...m,
          evalAfter: afterEval,
          classification,
          cpLoss,
        };
        prevEval = afterEval;
        setProgress(Math.round(((i + 1) / updated.length) * 100));
        setMoves([...updated]);
      }

      if (!cancelledRef.current) {
        onUpdateMoves(updated);
      }
    } catch {
      // Worker error handled gracefully
    } finally {
      setAnalyzing(false);
    }
  };

  const currentFen = ply < 0 ? INITIAL_FEN : moves[ply]?.fenAfter ?? INITIAL_FEN;
  const currentEval = ply < 0 ? null : moves[ply]?.evalAfter ?? null;
  const lastMove =
    ply >= 0 && moves[ply]
      ? { from: moves[ply].from, to: moves[ply].to }
      : null;

  const orientation: PieceColor = flipped
    ? playerColor === 'w'
      ? 'b'
      : 'w'
    : playerColor;

  const stats = useMemo(() => {
    const countFor = (color: PieceColor, cls: MoveClassification) =>
      moves.filter((m) => m.color === color && m.classification === cls).length;

    return {
      whiteAcc: computeAccuracyPct(moves, 'w'),
      blackAcc: computeAccuracyPct(moves, 'b'),
      hasAnalysis: moves.some((m) => Boolean(m.classification)),
      white: {
        best: countFor('w', 'best'),
        inaccuracy: countFor('w', 'inaccuracy'),
        mistake: countFor('w', 'mistake'),
        blunder: countFor('w', 'blunder'),
      },
      black: {
        best: countFor('b', 'best'),
        inaccuracy: countFor('b', 'inaccuracy'),
        mistake: countFor('b', 'mistake'),
        blunder: countFor('b', 'blunder'),
      },
    };
  }, [moves]);

  const handleCopyPgn = async () => {
    try {
      await navigator.clipboard.writeText(result.pgn);
      setCopiedPgn(true);
      window.setTimeout(() => setCopiedPgn(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleDownloadPgn = () => {
    const blob = new Blob([result.pgn], { type: 'application/x-chess-pgn' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aether-chess-${new Date().toISOString().slice(0, 10)}.pgn`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const incomingRematch =
    mode === 'online' && rematchRequestedBy !== null && rematchRequestedBy !== playerColor;

  return (
    <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 py-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Exit Review (No History Saved)
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyPgn}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-emerald-400/50"
          >
            {copiedPgn ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedPgn ? 'PGN Copied' : 'Copy PGN'}
          </button>

          <button
            type="button"
            onClick={handleDownloadPgn}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-400/50"
          >
            <Download className="h-3.5 w-3.5" />
            Export PGN
          </button>

          {incomingRematch ? (
            <button
              type="button"
              onClick={onAcceptRematch}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Accept Rematch
            </button>
          ) : (
            <button
              type="button"
              disabled={mode === 'online' && rematchRequestedBy === playerColor}
              onClick={onRequestRematch}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-emerald-500 to-cyan-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 disabled:opacity-60"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {mode === 'online' && rematchRequestedBy === playerColor
                ? 'Rematch Requested...'
                : 'Rematch'}
            </button>
          )}
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[auto_1fr_380px]">
        <div className="hidden h-[min(74vh,590px)] py-4 lg:flex">
          <EvalBar
            evalScore={currentEval}
            orientation={orientation}
            enabled
            isAnalyzing={analyzing}
          />
        </div>

        {/* Interactive Replay Board */}
        <div className="flex flex-col items-center gap-3">
          <ChessBoard
            fen={currentFen}
            orientation={orientation}
            interactive={false}
            playerColor={playerColor}
            lastMove={lastMove}
            bestMoveHint={currentEval?.bestMoveUci ?? null}
            settings={settings}
            effectTrigger={null}
            onMove={() => false}
          />

          {/* Replay Navigation Bar */}
          <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/80 px-3 py-2">
            <button
              type="button"
              onClick={() => setPly(-1)}
              className="rounded-lg p-2 text-slate-300 hover:bg-slate-800 hover:text-white"
              aria-label="First position"
            >
              <ChevronsLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setPly((p) => Math.max(-1, p - 1))}
              className="rounded-lg p-2 text-slate-300 hover:bg-slate-800 hover:text-white"
              aria-label="Previous move"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="font-mono-num min-w-[76px] text-center text-xs font-semibold text-emerald-300">
              {ply < 0 ? 'Start' : `Ply ${ply + 1}/${moves.length}`}
            </span>
            <button
              type="button"
              onClick={() => setPly((p) => Math.min(moves.length - 1, p + 1))}
              className="rounded-lg p-2 text-slate-300 hover:bg-slate-800 hover:text-white"
              aria-label="Next move"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setPly(moves.length - 1)}
              className="rounded-lg p-2 text-slate-300 hover:bg-slate-800 hover:text-white"
              aria-label="Last move"
            >
              <ChevronsRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              className="ml-2 rounded-lg border border-slate-700 p-2 text-slate-300 hover:border-cyan-400/50 hover:text-white"
              aria-label="Flip board"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Review Summary & Analysis Panel */}
        <aside className="glass-panel-accent space-y-4 rounded-2xl p-5">
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
              Game Review
            </div>
            <h1 className="font-display mt-1 text-xl font-bold capitalize text-white">
              {result.winner === 'draw'
                ? `Draw (${result.reason.replace(/-/g, ' ')})`
                : `${result.winner === 'w' ? whiteName : blackName} Won (${result.reason.replace(/-/g, ' ')})`}
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              {result.openingEco} • {result.openingName}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-center text-xs">
            <div>
              <div className="text-slate-500">Moves</div>
              <div className="font-mono-num mt-0.5 font-bold text-white">
                {Math.ceil(moves.length / 2)}
              </div>
            </div>
            <div>
              <div className="text-slate-500">Duration</div>
              <div className="font-mono-num mt-0.5 font-bold text-white">
                {formatDurationMs(result.endedAt - result.startedAt)}
              </div>
            </div>
            <div>
              <div className="text-slate-500">Eval</div>
              <div className="font-mono-num mt-0.5 font-bold text-cyan-300">
                {formatEvalDisplay(currentEval)}
              </div>
            </div>
          </div>

          {/* Stockfish Full-Game Analyzer */}
          <div className="space-y-2.5 rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                <Cpu className="h-4 w-4 text-cyan-400" />
                Engine Accuracy &amp; Blunders
              </span>
              <button
                type="button"
                disabled={analyzing || moves.length === 0}
                onClick={runPostGameAnalysis}
                className="rounded-lg bg-emerald-500/20 px-2.5 py-1 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/30 disabled:opacity-50"
              >
                {analyzing ? `Analyzing ${progress}%` : stats.hasAnalysis ? 'Re-Analyze' : 'Run Stockfish Review'}
              </button>
            </div>

            {stats.hasAnalysis ? (
              <div className="grid grid-cols-2 gap-3 pt-1 text-xs">
                {[
                  { label: whiteName, side: 'White', acc: stats.whiteAcc, counts: stats.white },
                  { label: blackName, side: 'Black', acc: stats.blackAcc, counts: stats.black },
                ].map((p) => (
                  <div
                    key={p.side}
                    className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5"
                  >
                    <div className="truncate font-semibold text-slate-200">
                      {p.label} ({p.side})
                    </div>
                    <div className="font-mono-num mt-1 text-lg font-bold text-emerald-300">
                      {p.acc}%
                    </div>
                    <div className="mt-1.5 space-y-0.5 text-[11px] text-slate-400">
                      <div className="flex justify-between">
                        <span className="text-emerald-300">Best</span>
                        <span>{p.counts.best}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-amber-300">Inaccuracy</span>
                        <span>{p.counts.inaccuracy}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-orange-400">Mistake</span>
                        <span>{p.counts.mistake}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-rose-400">Blunder</span>
                        <span>{p.counts.blunder}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-slate-400">
                Run Stockfish WASM over all {moves.length} plies to compute approximate accuracy,
                mistakes, blunders, and evaluation graph.
              </p>
            )}
          </div>

          {/* Evaluation Graph */}
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-400">Evaluation Graph</span>
            <EvalGraph
              moves={moves}
              activePly={Math.max(0, ply)}
              onSelectPly={(idx) => setPly(idx)}
            />
          </div>

          {/* Clickable Move Review List */}
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-400">Move Breakdown</span>
            <MoveList
              moves={moves}
              activePly={ply}
              onSelectPly={(idx) => setPly(idx)}
            />
          </div>
        </aside>
      </div>
    </main>
  );
};
