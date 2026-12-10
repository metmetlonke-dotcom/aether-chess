import React, { useMemo, useRef, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import { ChessPieceSvg } from '../engine/pieces';
import { BOARD_THEMES } from '../engine/themes';
import type {
  BoardEffectTrigger,
  PieceColor,
  PieceType,
  UserSettings,
} from '../types/chess';
import { findKingSquare } from '../utils/chessHelpers';
import { BoardEffectsCanvas } from './BoardEffectsCanvas';

interface ChessBoardProps {
  fen: string;
  orientation: PieceColor;
  interactive: boolean;
  playerColor: PieceColor | 'both';
  lastMove?: { from: string; to: string } | null;
  bestMoveHint?: string | null;
  fullscreen?: boolean;
  settings: UserSettings;
  effectTrigger: BoardEffectTrigger | null;
  onMove: (from: string, to: string, promotion?: PieceType) => boolean;
}

interface DragState {
  from: Square;
  piece: PieceType;
  color: PieceColor;
  boardRect: DOMRect;
  movedEnough: boolean;
  startX: number;
  startY: number;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

export const ChessBoard: React.FC<ChessBoardProps> = React.memo(({
  fen,
  orientation,
  interactive,
  playerColor,
  lastMove,
  bestMoveHint,
  fullscreen = false,
  settings,
  effectTrigger,
  onMove,
}) => {
  const boardRef = useRef<HTMLDivElement | null>(null);
  const dragFloatingRef = useRef<HTMLDivElement | null>(null);
  const dragPosRef = useRef({ x: 0, y: 0 });
  const suppressNextClickRef = useRef(false);
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{
    from: Square;
    to: Square;
    color: PieceColor;
  } | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);

  const theme = BOARD_THEMES[settings.boardTheme];

  const { chess, boardMatrix, inCheckKingSquare } = useMemo(() => {
    const c = new Chess(fen);
    const matrix = c.board();
    const checkSq = c.inCheck() ? findKingSquare(c, c.turn()) : null;
    return { chess: c, boardMatrix: matrix, inCheckKingSquare: checkSq };
  }, [fen]);

  const legalMovesForSelection = useMemo(() => {
    if (!selectedSquare) return new Map<string, boolean>();
    const map = new Map<string, boolean>();
    const moves = chess.moves({ square: selectedSquare, verbose: true });
    for (const m of moves) {
      map.set(m.to, Boolean(m.captured));
    }
    return map;
  }, [chess, selectedSquare]);

  const canControlColor = (color: PieceColor): boolean => {
    if (!interactive) return false;
    if (chess.turn() !== color) return false;
    return playerColor === 'both' || playerColor === color;
  };

  const attemptMove = (from: Square, to: Square) => {
    const piece = chess.get(from);
    if (!piece) return;

    const moves = chess.moves({ square: from, verbose: true });
    const matching = moves.filter((m) => m.to === to);
    if (matching.length === 0) return;

    const needsPromotion = matching.some((m) => Boolean(m.promotion));
    if (needsPromotion) {
      setPendingPromotion({ from, to, color: piece.color });
      setSelectedSquare(null);
      return;
    }

    const ok = onMove(from, to);
    if (ok) {
      setSelectedSquare(null);
    }
  };

  const getSquareFromPoint = (clientX: number, clientY: number, rect: DOMRect): Square | null => {
    const relX = clientX - rect.left;
    const relY = clientY - rect.top;
    if (relX < 0 || relY < 0 || relX > rect.width || relY > rect.height) {
      return null;
    }
    const colIdx = Math.min(7, Math.max(0, Math.floor((relX / rect.width) * 8)));
    const rowIdx = Math.min(7, Math.max(0, Math.floor((relY / rect.height) * 8)));

    const file = orientation === 'w' ? FILES[colIdx] : FILES[7 - colIdx];
    const rank = orientation === 'w' ? RANKS[rowIdx] : RANKS[7 - rowIdx];
    return `${file}${rank}` as Square;
  };

  const handleSquareClick = (sq: Square) => {
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      return;
    }
    if (!interactive || pendingPromotion) return;

    const clickedPiece = chess.get(sq);

    if (selectedSquare) {
      if (selectedSquare === sq) {
        setSelectedSquare(null);
        return;
      }

      if (legalMovesForSelection.has(sq)) {
        attemptMove(selectedSquare, sq);
        return;
      }

      if (clickedPiece && canControlColor(clickedPiece.color)) {
        setSelectedSquare(sq);
        return;
      }

      setSelectedSquare(null);
      return;
    }

    if (clickedPiece && canControlColor(clickedPiece.color)) {
      setSelectedSquare(sq);
    }
  };

  const handlePointerDown = (e: React.PointerEvent, sq: Square) => {
    if (!interactive || pendingPromotion) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    const piece = chess.get(sq);
    if (!piece || !canControlColor(piece.color)) return;

    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect) return;

    dragPosRef.current = { x: e.clientX, y: e.clientY };
    setDragState({
      from: sq,
      piece: piece.type,
      color: piece.color,
      startX: e.clientX,
      startY: e.clientY,
      boardRect: rect,
      movedEnough: false,
    });
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragState) return;
    dragPosRef.current = { x: e.clientX, y: e.clientY };

    if (dragState.movedEnough) {
      if (dragFloatingRef.current) {
        const halfW = dragState.boardRect.width / 16;
        const halfH = dragState.boardRect.height / 16;
        dragFloatingRef.current.style.transform = `translate3d(${e.clientX - halfW}px, ${e.clientY - halfH}px, 0) scale(1.12)`;
      }
      return;
    }

    const dist = Math.hypot(e.clientX - dragState.startX, e.clientY - dragState.startY);
    if (dist > 6) {
      setSelectedSquare(dragState.from);
      boardRef.current?.setPointerCapture?.(e.pointerId);
      setDragState((prev) => (prev ? { ...prev, movedEnough: true } : null));
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!dragState) return;
    const current = dragState;
    setDragState(null);

    if (!current.movedEnough) {
      // Let standard click event handle tap-to-select / tap-to-move cleanly
      return;
    }

    suppressNextClickRef.current = true;
    window.setTimeout(() => {
      suppressNextClickRef.current = false;
    }, 50);

    const targetSq = getSquareFromPoint(e.clientX, e.clientY, current.boardRect);
    if (targetSq && targetSq !== current.from) {
      const legal = chess
        .moves({ square: current.from, verbose: true })
        .some((m) => m.to === targetSq);
      if (legal) {
        attemptMove(current.from, targetSq);
        return;
      }
    }
  };

  const displayRows = orientation === 'w' ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];
  const displayCols = orientation === 'w' ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];

  const hintArrow = useMemo(() => {
    if (
      !bestMoveHint ||
      bestMoveHint.length < 4 ||
      !settings.engineEnabled ||
      !settings.showBestMoveArrow
    ) {
      return null;
    }
    const fromSq = bestMoveHint.slice(0, 2);
    const toSq = bestMoveHint.slice(2, 4);
    const toCenter = (sq: string) => {
      const f = sq.charCodeAt(0) - 97;
      const r = Number(sq[1]) - 1;
      const col = orientation === 'w' ? f : 7 - f;
      const row = orientation === 'w' ? 7 - r : r;
      return { x: col * 12.5 + 6.25, y: row * 12.5 + 6.25 };
    };
    return { from: toCenter(fromSq), to: toCenter(toSq) };
  }, [bestMoveHint, orientation, settings.engineEnabled, settings.showBestMoveArrow]);

  return (
    <div
      className={`relative mx-auto w-full select-none ${
        fullscreen
          ? 'max-w-[min(96vw,74dvh)] sm:max-w-[min(80dvh,90vw)]'
          : 'max-w-[min(88vw,560px)] sm:max-w-[min(74vh,590px)]'
      }`}
    >
      {/* Subtle outer cinematic rim glow */}
      <div
        className="relative aspect-square w-full overflow-hidden rounded-xl p-[2px] transition-all duration-300"
        style={{
          background: `linear-gradient(135deg, ${theme.boardBorder}, rgba(6, 182, 212, 0.25), ${theme.boardBorder})`,
          boxShadow: `0 24px 64px rgba(0, 0, 0, 0.72), 0 0 38px ${theme.glowAccent}22`,
        }}
      >
        <div
          ref={boardRef}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => setDragState(null)}
          style={{ contain: 'layout style paint' }}
          className="relative grid h-full w-full grid-cols-8 grid-rows-8 overflow-hidden rounded-[10px] touch-none"
        >
          {displayRows.map((rIdx, visualRow) =>
            displayCols.map((cIdx, visualCol) => {
              const isLight = (rIdx + cIdx) % 2 === 0;
              const sqName = `${FILES[cIdx]}${RANKS[rIdx]}` as Square;
              const piece = boardMatrix[rIdx][cIdx];
              const isSelected = selectedSquare === sqName;
              const isLastFrom = lastMove?.from === sqName;
              const isLastTo = lastMove?.to === sqName;
              const isCheckSq = inCheckKingSquare === sqName;
              const hasLegalMove = legalMovesForSelection.has(sqName);
              const isLegalCapture = legalMovesForSelection.get(sqName) === true;

              const isBeingDragged =
                dragState?.movedEnough && dragState.from === sqName;

              let bg = isLight ? theme.lightSquare : theme.darkSquare;
              if (isLastFrom || isLastTo) {
                bg = isLight ? theme.lastMoveLight : theme.lastMoveDark;
              }

              const showRank = visualCol === 0;
              const showFile = visualRow === 7;
              const coordColor = isLight ? theme.coordLight : theme.coordDark;

              return (
                <div
                  key={sqName}
                  role="button"
                  tabIndex={interactive ? 0 : -1}
                  aria-label={`Square ${sqName}${piece ? ` ${piece.color === 'w' ? 'White' : 'Black'} ${piece.type}` : ''}`}
                  onClick={() => handleSquareClick(sqName)}
                  onPointerDown={(e) => handlePointerDown(e, sqName)}
                  className={`relative flex items-center justify-center transition-colors duration-200 ${
                    isCheckSq ? 'animate-check-square' : ''
                  } ${
                    interactive && piece && canControlColor(piece.color)
                      ? 'cursor-grab active:cursor-grabbing'
                      : hasLegalMove
                        ? 'cursor-pointer'
                        : 'cursor-default'
                  }`}
                  style={{
                    backgroundColor: isLight ? theme.lightSquare : theme.darkSquare,
                  }}
                >
                  {/* Last move / selected tint overlay */}
                  {(isLastFrom || isLastTo || isSelected) && (
                    <div
                      className="pointer-events-none absolute inset-0 transition-opacity duration-200"
                      style={{
                        backgroundColor: isSelected ? theme.selectedSquare : bg,
                      }}
                    />
                  )}

                  {/* Rank coordinate */}
                  {showRank && (
                    <span
                      className="pointer-events-none absolute left-1 top-0.5 z-10 text-[10px] font-semibold leading-none opacity-80 sm:text-[11px]"
                      style={{ color: coordColor }}
                    >
                      {RANKS[rIdx]}
                    </span>
                  )}

                  {/* File coordinate */}
                  {showFile && (
                    <span
                      className="pointer-events-none absolute bottom-0.5 right-1 z-10 text-[10px] font-semibold leading-none opacity-80 sm:text-[11px]"
                      style={{ color: coordColor }}
                    >
                      {FILES[cIdx]}
                    </span>
                  )}

                  {/* Legal move dot */}
                  {hasLegalMove && !isLegalCapture && (
                    <span
                      className="pointer-events-none z-10 h-[28%] w-[28%] rounded-full transition-transform duration-150"
                      style={{
                        backgroundColor: theme.legalDot,
                        boxShadow: `0 0 10px ${theme.legalDot}`,
                      }}
                    />
                  )}

                  {/* Legal capture ring */}
                  {hasLegalMove && isLegalCapture && (
                    <span
                      className="pointer-events-none absolute inset-[7%] z-10 rounded-full border-[3px] sm:border-[3.5px]"
                      style={{
                        borderColor: theme.legalRing,
                        boxShadow: `0 0 12px ${theme.legalRing}`,
                      }}
                    />
                  )}

                  {/* Piece SVG */}
                  {piece && !isBeingDragged && (
                    <div
                      className={`relative z-10 h-[84%] w-[84%] ${
                        settings.animationsEnabled
                          ? 'transition-transform duration-150 ease-out'
                          : ''
                      } ${isSelected ? 'scale-105' : ''}`}
                    >
                      <ChessPieceSvg
                        piece={piece.type}
                        color={piece.color}
                        style={settings.pieceStyle}
                      />
                    </div>
                  )}
                </div>
              );
            })
          )}

          {/* Best Move Stockfish Hint Arrow */}
          {hintArrow && (
            <svg
              viewBox="0 0 100 100"
              className="pointer-events-none absolute inset-0 z-15 h-full w-full opacity-70"
              aria-hidden="true"
            >
              <defs>
                <marker
                  id="sf-arrow-head"
                  markerWidth="3.5"
                  markerHeight="3.5"
                  refX="2.2"
                  refY="1.75"
                  orient="auto"
                >
                  <polygon points="0 0, 3.5 1.75, 0 3.5" fill="#22d3ee" />
                </marker>
              </defs>
              <line
                x1={hintArrow.from.x}
                y1={hintArrow.from.y}
                x2={hintArrow.to.x}
                y2={hintArrow.to.y}
                stroke="#22d3ee"
                strokeWidth="1.65"
                strokeLinecap="round"
                markerEnd="url(#sf-arrow-head)"
              />
            </svg>
          )}

          {/* Cinematic Canvas Effects Layer */}
          <BoardEffectsCanvas
            trigger={effectTrigger}
            orientation={orientation}
            animationsEnabled={settings.animationsEnabled}
            intensity={settings.effectsIntensity}
            captureEffect={settings.captureEffect}
            animationSpeed={settings.animationSpeed}
          />
        </div>
      </div>

      {/* Floating dragged piece (GPU-composited transform, zero re-render on move) */}
      {dragState?.movedEnough && (
        <div
          ref={(el) => {
            dragFloatingRef.current = el;
            if (el) {
              const halfW = dragState.boardRect.width / 16;
              const halfH = dragState.boardRect.height / 16;
              el.style.transform = `translate3d(${dragPosRef.current.x - halfW}px, ${dragPosRef.current.y - halfH}px, 0) scale(1.12)`;
            }
          }}
          className="pointer-events-none fixed left-0 top-0 z-50 will-change-transform"
          style={{
            width: dragState.boardRect.width / 8,
            height: dragState.boardRect.height / 8,
          }}
        >
          <ChessPieceSvg
            piece={dragState.piece}
            color={dragState.color}
            style={settings.pieceStyle}
          />
        </div>
      )}

      {/* Pawn Promotion Selection Modal */}
      {pendingPromotion && (
        <div className="absolute inset-0 z-30 flex items-center justify-center rounded-xl bg-slate-950/75 backdrop-blur-sm">
          <div className="glass-panel-accent rounded-xl p-4 text-center">
            <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-emerald-300">
              Promote Pawn
            </p>
            <div className="flex items-center gap-3">
              {(['q', 'r', 'b', 'n'] as PieceType[]).map((promo) => (
                <button
                  key={promo}
                  type="button"
                  onClick={() => {
                    onMove(pendingPromotion.from, pendingPromotion.to, promo);
                    setPendingPromotion(null);
                  }}
                  className="flex h-14 w-14 items-center justify-center rounded-lg border border-emerald-500/30 bg-slate-900/90 p-2 transition hover:scale-105 hover:border-cyan-400 hover:bg-slate-800"
                  aria-label={`Promote to ${promo}`}
                >
                  <ChessPieceSvg
                    piece={promo}
                    color={pendingPromotion.color}
                    style={settings.pieceStyle}
                  />
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setPendingPromotion(null)}
              className="mt-3 text-xs text-slate-400 hover:text-slate-200"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
});
