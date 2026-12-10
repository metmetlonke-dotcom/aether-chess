export type PieceColor = 'w' | 'b';
export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

export type PageRoute =
  | 'home'
  | 'create'
  | 'join'
  | 'waiting'
  | 'game'
  | 'review'
  | 'settings';

export type GameMode = 'online' | 'local';

export type TimeControlMinutes = 1 | 3 | 5 | 10 | 15 | 30;
export type IncrementSeconds = 0 | 2 | 5 | 10;
export type ColorPreference = 'white' | 'black' | 'random';

export interface GameConfig {
  timeMinutes: TimeControlMinutes;
  incrementSeconds: IncrementSeconds;
  hostColorPreference: ColorPreference;
  hostName: string;
}

export type BoardThemeId =
  | 'dark-premium'
  | 'emerald'
  | 'midnight'
  | 'classic'
  | 'wooden'
  | 'marble'
  | 'minimal';

export type PieceStyleId = 'cinematic' | 'staunton' | 'geometric' | 'obsidian';

export type EffectsIntensity = 'low' | 'medium' | 'high';
export type CaptureEffectType = 'particles' | 'shatter' | 'smoke';
export type AnimationSpeed = 'slow' | 'normal' | 'fast';

export interface IceServerConfig {
  urls: string;
  username?: string;
  credential?: string;
}

export interface UserSettings {
  boardTheme: BoardThemeId;
  pieceStyle: PieceStyleId;
  animationsEnabled: boolean;
  effectsIntensity: EffectsIntensity;
  captureEffect: CaptureEffectType;
  animationSpeed: AnimationSpeed;
  soundEnabled: boolean;
  engineEnabled: boolean;
  showBestMoveArrow: boolean;
  engineDepth: number;
  customTurnServer: string;
  customTurnUsername: string;
  customTurnCredential: string;
}

export type MoveClassification =
  | 'best'
  | 'excellent'
  | 'good'
  | 'inaccuracy'
  | 'mistake'
  | 'blunder'
  | 'book';

export interface EvalScore {
  /** Centipawns from White's perspective */
  cp: number | null;
  /** Mate in N moves from White's perspective (+White mates, -Black mates) */
  mate: number | null;
  depth: number;
  bestMoveUci: string | null;
  pv: string[];
}

export interface MoveRecord {
  index: number; // 0-based ply index
  moveNumber: number; // 1-based full move
  color: PieceColor;
  from: string;
  to: string;
  san: string;
  uci: string;
  piece: PieceType;
  captured?: PieceType;
  promotion?: PieceType;
  flags: string;
  fenBefore: string;
  fenAfter: string;
  isCheck: boolean;
  isCheckmate: boolean;
  isCastling: boolean;
  isEnPassant: boolean;
  isQueenSacrifice: boolean;
  isImportantCapture: boolean;
  elapsedMs: number;
  whiteMsAfter: number;
  blackMsAfter: number;
  evalAfter?: EvalScore;
  classification?: MoveClassification;
  cpLoss?: number;
}

export type GameEndReason =
  | 'checkmate'
  | 'resignation'
  | 'timeout'
  | 'stalemate'
  | 'draw-agreement'
  | 'threefold-repetition'
  | 'fifty-move-rule'
  | 'insufficient-material'
  | 'opponent-abandoned';

export interface GameResult {
  winner: PieceColor | 'draw';
  reason: GameEndReason;
  endedAt: number;
  startedAt: number;
  pgn: string;
  openingName: string;
  openingEco: string;
}

export type ConnectionState =
  | 'idle'
  | 'initializing'
  | 'waiting'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'disconnected'
  | 'error';

export interface ChatMessage {
  id: string;
  senderName: string;
  senderRole: 'host' | 'guest';
  text: string;
  timestamp: number;
}

export interface SyncedGameState {
  roomCode: string;
  config: GameConfig;
  hostColor: PieceColor;
  hostName: string;
  guestName: string;
  fen: string;
  moves: MoveRecord[];
  whiteMs: number;
  blackMs: number;
  activeColor: PieceColor;
  clockRunning: boolean;
  turnStartedAtEpoch: number;
  drawOfferFrom: PieceColor | null;
  result: GameResult | null;
  rematchRequestedBy: PieceColor | null;
  startedAt: number;
}

export type NetworkMessage =
  | {
      type: 'HELLO';
      sessionId: string;
      playerName: string;
      roomCode: string;
      knownMoveCount: number;
    }
  | {
      type: 'WELCOME';
      state: SyncedGameState;
      assignedColor: PieceColor;
    }
  | {
      type: 'REJECT';
      code: 'ROOM_FULL' | 'ROOM_EXPIRED' | 'INVALID_ROOM';
      message: string;
    }
  | {
      type: 'SYNC_STATE';
      state: SyncedGameState;
    }
  | {
      type: 'REQUEST_SYNC';
      knownMoveCount: number;
    }
  | {
      type: 'MOVE';
      move: MoveRecord;
      emittedAtEpoch: number;
    }
  | {
      type: 'OFFER_DRAW';
      from: PieceColor;
    }
  | {
      type: 'DRAW_RESPONSE';
      accepted: boolean;
      from: PieceColor;
    }
  | {
      type: 'RESIGN';
      from: PieceColor;
    }
  | {
      type: 'TIMEOUT';
      loserColor: PieceColor;
      whiteMs: number;
      blackMs: number;
    }
  | {
      type: 'REMATCH_REQUEST';
      from: PieceColor;
    }
  | {
      type: 'REMATCH_ACCEPT';
      newHostColor: PieceColor;
      startedAt: number;
    }
  | {
      type: 'CHAT';
      message: ChatMessage;
    }
  | {
      type: 'LEAVE';
      from: PieceColor;
    }
  | {
      type: 'PING';
      t0: number;
    }
  | {
      type: 'PONG';
      t0: number;
      t1: number;
    };

export interface BoardEffectTrigger {
  id: number;
  kind: 'move' | 'capture' | 'check' | 'checkmate' | 'promotion' | 'important';
  from?: string;
  to: string;
  pieceColor: PieceColor;
  capturedColor?: PieceColor;
  capturedPiece?: PieceType;
  intensityMultiplier?: number;
}
