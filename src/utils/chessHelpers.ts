import { Chess } from 'chess.js';
import type {
  BoardEffectTrigger,
  EvalScore,
  GameEndReason,
  MoveClassification,
  MoveRecord,
  PieceColor,
  PieceType,
} from '../types/chess';

const PIECE_VALUES: Record<PieceType, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

export function getCapturedPiecesFromMoves(moves: MoveRecord[]): {
  capturedByWhite: PieceType[];
  capturedByBlack: PieceType[];
  whiteAdvantage: number;
} {
  const capturedByWhite: PieceType[] = [];
  const capturedByBlack: PieceType[] = [];
  let whiteMaterialGain = 0;
  let blackMaterialGain = 0;

  for (const m of moves) {
    if (m.captured) {
      if (m.color === 'w') {
        capturedByWhite.push(m.captured);
        whiteMaterialGain += PIECE_VALUES[m.captured];
      } else {
        capturedByBlack.push(m.captured);
        blackMaterialGain += PIECE_VALUES[m.captured];
      }
    }
  }

  const sortOrder: Record<PieceType, number> = { q: 0, r: 1, b: 2, n: 3, p: 4, k: 5 };
  capturedByWhite.sort((a, b) => sortOrder[a] - sortOrder[b]);
  capturedByBlack.sort((a, b) => sortOrder[a] - sortOrder[b]);

  return {
    capturedByWhite,
    capturedByBlack,
    whiteAdvantage: whiteMaterialGain - blackMaterialGain,
  };
}

export function isSquareAttacked(chess: Chess, square: string, attackerColor: PieceColor): boolean {
  return chess.isAttacked(square as Parameters<Chess['isAttacked']>[0], attackerColor);
}

export function detectMoveDrama(
  chessAfter: Chess,
  piece: PieceType,
  captured: PieceType | undefined,
  promotion: PieceType | undefined,
  toSquare: string,
  moverColor: PieceColor
): {
  isQueenSacrifice: boolean;
  isImportantCapture: boolean;
} {
  const opponent: PieceColor = moverColor === 'w' ? 'b' : 'w';
  const isImportantCapture = Boolean(captured && PIECE_VALUES[captured] >= 5);
  const queenAttackedByOpponent =
    piece === 'q' &&
    (!captured || PIECE_VALUES[captured] < 9) &&
    isSquareAttacked(chessAfter, toSquare, opponent);

  return {
    isQueenSacrifice: queenAttackedByOpponent || Boolean(promotion === 'q' && chessAfter.isCheck()),
    isImportantCapture,
  };
}

export function buildEffectForMove(move: MoveRecord, id: number): BoardEffectTrigger {
  if (move.isCheckmate) {
    return {
      id,
      kind: 'checkmate',
      from: move.from,
      to: move.to,
      pieceColor: move.color,
      capturedColor: move.captured ? (move.color === 'w' ? 'b' : 'w') : undefined,
      capturedPiece: move.captured,
      intensityMultiplier: 1.5,
    };
  }
  if (move.isQueenSacrifice) {
    return {
      id,
      kind: 'important',
      from: move.from,
      to: move.to,
      pieceColor: move.color,
      capturedColor: move.captured ? (move.color === 'w' ? 'b' : 'w') : undefined,
      capturedPiece: move.captured,
      intensityMultiplier: 1.35,
    };
  }
  if (move.promotion) {
    return {
      id,
      kind: 'promotion',
      from: move.from,
      to: move.to,
      pieceColor: move.color,
      capturedColor: move.captured ? (move.color === 'w' ? 'b' : 'w') : undefined,
      capturedPiece: move.captured,
      intensityMultiplier: 1.25,
    };
  }
  if (move.isCheck) {
    return {
      id,
      kind: 'check',
      from: move.from,
      to: move.to,
      pieceColor: move.color,
      capturedColor: move.captured ? (move.color === 'w' ? 'b' : 'w') : undefined,
      capturedPiece: move.captured,
      intensityMultiplier: 1.15,
    };
  }
  if (move.captured) {
    return {
      id,
      kind: 'capture',
      from: move.from,
      to: move.to,
      pieceColor: move.color,
      capturedColor: move.color === 'w' ? 'b' : 'w',
      capturedPiece: move.captured,
      intensityMultiplier: move.isImportantCapture ? 1.25 : 0.95,
    };
  }
  return {
    id,
    kind: 'move',
    from: move.from,
    to: move.to,
    pieceColor: move.color,
    intensityMultiplier: 0.7,
  };
}

export function detectTerminalChessState(chess: Chess): {
  ended: boolean;
  winner: PieceColor | 'draw';
  reason: GameEndReason;
} | null {
  if (chess.isCheckmate()) {
    const winner: PieceColor = chess.turn() === 'w' ? 'b' : 'w';
    return { ended: true, winner, reason: 'checkmate' };
  }
  if (chess.isStalemate()) {
    return { ended: true, winner: 'draw', reason: 'stalemate' };
  }
  if (chess.isThreefoldRepetition()) {
    return { ended: true, winner: 'draw', reason: 'threefold-repetition' };
  }
  if (chess.isInsufficientMaterial()) {
    return { ended: true, winner: 'draw', reason: 'insufficient-material' };
  }
  if (chess.isDrawByFiftyMoves()) {
    return { ended: true, winner: 'draw', reason: 'fifty-move-rule' };
  }
  if (chess.isDraw()) {
    return { ended: true, winner: 'draw', reason: 'stalemate' };
  }
  return null;
}

export function evalToWhiteCp(ev: EvalScore): number {
  if (ev.mate !== null) {
    return ev.mate > 0 ? 10000 - ev.mate * 10 : -10000 - ev.mate * 10;
  }
  return ev.cp ?? 0;
}

/** Approximate engine-derived estimate (not guaranteed win probability). */
export function evalToApproxWhitePct(ev: EvalScore | null): number {
  if (!ev) return 50;
  if (ev.mate !== null) {
    return ev.mate > 0 ? 99 : 1;
  }
  const cp = ev.cp ?? 0;
  const pct = 50 + 50 * (2 / (1 + Math.exp(-0.00368 * cp)) - 1);
  return Math.max(2, Math.min(98, Math.round(pct)));
}

export function formatEvalDisplay(ev: EvalScore | null): string {
  if (!ev) return '0.0';
  if (ev.mate !== null) {
    return `#${Math.abs(ev.mate)}`;
  }
  const pawns = (ev.cp ?? 0) / 100;
  return `${pawns >= 0 ? '+' : ''}${pawns.toFixed(1)}`;
}

export function classifyMoveFromEval(
  moverColor: PieceColor,
  evalBefore: EvalScore | undefined,
  evalAfter: EvalScore | undefined,
  playedUci: string
): { classification: MoveClassification; cpLoss: number } {
  if (!evalBefore || !evalAfter) {
    return { classification: 'good', cpLoss: 0 };
  }

  const beforeWhite = evalToWhiteCp(evalBefore);
  const afterWhite = evalToWhiteCp(evalAfter);

  const beforePerspective = moverColor === 'w' ? beforeWhite : -beforeWhite;
  const afterPerspective = moverColor === 'w' ? afterWhite : -afterWhite;
  const cpLoss = Math.max(0, beforePerspective - afterPerspective);

  if (evalBefore.bestMoveUci && evalBefore.bestMoveUci === playedUci) {
    return { classification: 'best', cpLoss: 0 };
  }
  if (cpLoss <= 20) return { classification: 'excellent', cpLoss };
  if (cpLoss <= 55) return { classification: 'good', cpLoss };
  if (cpLoss <= 120) return { classification: 'inaccuracy', cpLoss };
  if (cpLoss <= 260) return { classification: 'mistake', cpLoss };
  return { classification: 'blunder', cpLoss };
}

export function computeAccuracyPct(moves: MoveRecord[], color: PieceColor): number {
  const playerMoves = moves.filter((m) => m.color === color && m.cpLoss !== undefined);
  if (playerMoves.length === 0) return 100;
  const avgLoss =
    playerMoves.reduce((sum, m) => sum + Math.min(400, m.cpLoss ?? 0), 0) / playerMoves.length;
  const acc = Math.max(15, Math.min(99.5, 103 * Math.exp(-0.0042 * avgLoss)));
  return Math.round(acc * 10) / 10;
}

export function buildPgnString(
  moves: MoveRecord[],
  whiteName: string,
  blackName: string,
  resultLabel: string,
  openingName: string
): string {
  const chess = new Chess();
  chess.setHeader('Event', 'Aether Chess Online Match');
  chess.setHeader('Site', 'Aether Chess WebRTC');
  chess.setHeader('Date', new Date().toISOString().slice(0, 10));
  chess.setHeader('White', whiteName);
  chess.setHeader('Black', blackName);
  chess.setHeader('Result', resultLabel);
  chess.setHeader('Opening', openingName);

  for (const m of moves) {
    try {
      chess.move(m.san);
    } catch {
      break;
    }
  }
  return chess.pgn();
}

export function findKingSquare(chess: Chess, color: PieceColor): string | null {
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const sq = board[r][c];
      if (sq && sq.type === 'k' && sq.color === color) {
        return sq.square;
      }
    }
  }
  return null;
}
