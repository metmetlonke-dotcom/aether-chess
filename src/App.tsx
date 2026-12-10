import { useCallback, useEffect, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { AmbientBackground } from './components/AmbientBackground';
import { Navigation } from './components/Navigation';
import { detectOpening } from './engine/openings';
import { soundManager } from './engine/sound';
import { stockfishService } from './engine/stockfishService';
import { loadSavedSettings, saveSettings } from './engine/themes';
import {
  generateRoomCode,
  isValidRoomCode,
  normalizeRoomCode,
  WebRTCManager,
} from './network/webrtcService';
import { CreateRoomPage } from './pages/CreateRoomPage';
import { GamePage } from './pages/GamePage';
import { HomePage } from './pages/HomePage';
import { JoinRoomPage } from './pages/JoinRoomPage';
import { ReviewPage } from './pages/ReviewPage';
import { SettingsPage } from './pages/SettingsPage';
import { WaitingRoomPage } from './pages/WaitingRoomPage';
import type {
  BoardEffectTrigger,
  ChatMessage,
  ConnectionState,
  EvalScore,
  GameConfig,
  GameEndReason,
  GameMode,
  GameResult,
  MoveRecord,
  NetworkMessage,
  PageRoute,
  PieceColor,
  PieceType,
  SyncedGameState,
  UserSettings,
} from './types/chess';
import {
  buildEffectForMove,
  buildPgnString,
  detectMoveDrama,
  detectTerminalChessState,
} from './utils/chessHelpers';

const INITIAL_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

const DEFAULT_LOCAL_CONFIG: GameConfig = {
  timeMinutes: 10,
  incrementSeconds: 2,
  hostColorPreference: 'white',
  hostName: 'White',
};

function resolveHostColor(pref: GameConfig['hostColorPreference']): PieceColor {
  if (pref === 'white') return 'w';
  if (pref === 'black') return 'b';
  return Math.random() < 0.5 ? 'w' : 'b';
}

export function App() {
  const [settings, setSettings] = useState<UserSettings>(() => loadSavedSettings());
  const [route, setRoute] = useState<PageRoute>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const r = params.get('room');
      if (r && isValidRoomCode(normalizeRoomCode(r))) {
        return 'join';
      }
    }
    return 'home';
  });
  const [returnRouteBeforeSettings, setReturnRouteBeforeSettings] =
    useState<PageRoute>('home');

  const [prefillRoomCode] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return normalizeRoomCode(params.get('room') ?? '');
    }
    return '';
  });

  // Match & Network State
  const [mode, setMode] = useState<GameMode>('online');
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [roomCreatedAt, setRoomCreatedAt] = useState<number>(() => Date.now());
  const [config, setConfig] = useState<GameConfig>(DEFAULT_LOCAL_CONFIG);
  const [hostColor, setHostColor] = useState<PieceColor>('w');
  const [playerColor, setPlayerColor] = useState<PieceColor>('w');
  const [hostName, setHostName] = useState('Player 1');
  const [guestName, setGuestName] = useState('Player 2');

  const [fen, setFen] = useState(INITIAL_FEN);
  const [moves, setMoves] = useState<MoveRecord[]>([]);
  const [whiteMs, setWhiteMs] = useState(10 * 60 * 1000);
  const [blackMs, setBlackMs] = useState(10 * 60 * 1000);
  const [activeColor, setActiveColor] = useState<PieceColor>('w');
  const [clockRunning, setClockRunning] = useState(false);
  const [clockSyncedAtPerf, setClockSyncedAtPerf] = useState<number>(0);
  const [startedAt, setStartedAt] = useState<number>(() => Date.now());
  const [result, setResult] = useState<GameResult | null>(null);
  const [drawOfferFrom, setDrawOfferFrom] = useState<PieceColor | null>(null);
  const [rematchRequestedBy, setRematchRequestedBy] = useState<PieceColor | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  const [connectionState, setConnectionState] = useState<ConnectionState>('idle');
  const [statusDetail, setStatusDetail] = useState('');
  const [networkError, setNetworkError] = useState<string | null>(null);
  const [rttMs, setRttMs] = useState<number | null>(null);

  // Stockfish & Effects
  const [evalScore, setEvalScore] = useState<EvalScore | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [effectTrigger, setEffectTrigger] = useState<BoardEffectTrigger | null>(null);
  const [isFocusFullscreen, setIsFocusFullscreen] = useState(false);
  const hadNativeFullscreenRef = useRef(false);

  // Authoritative refs for async callbacks (WebRTC / timers)
  const rtcRef = useRef<WebRTCManager | null>(null);
  const chessRef = useRef<Chess>(new Chess());
  const movesRef = useRef<MoveRecord[]>([]);
  const whiteMsRef = useRef(whiteMs);
  const blackMsRef = useRef(blackMs);
  const activeColorRef = useRef<PieceColor>('w');
  const clockRunningRef = useRef(false);
  const turnStartPerfRef = useRef<number>(0);
  const resultRef = useRef<GameResult | null>(null);
  const configRef = useRef<GameConfig>(config);
  const hostColorRef = useRef<PieceColor>(hostColor);
  const playerColorRef = useRef<PieceColor>(playerColor);
  const hostNameRef = useRef(hostName);
  const guestNameRef = useRef(guestName);
  const roomCodeRef = useRef<string | null>(roomCode);
  const startedAtRef = useRef<number>(startedAt);
  const effectSeqRef = useRef(1);
  const modeRef = useRef<GameMode>(mode);

  useEffect(() => {
    movesRef.current = moves;
  }, [moves]);
  useEffect(() => {
    whiteMsRef.current = whiteMs;
  }, [whiteMs]);
  useEffect(() => {
    blackMsRef.current = blackMs;
  }, [blackMs]);
  useEffect(() => {
    activeColorRef.current = activeColor;
  }, [activeColor]);
  useEffect(() => {
    clockRunningRef.current = clockRunning;
  }, [clockRunning]);
  useEffect(() => {
    resultRef.current = result;
  }, [result]);
  useEffect(() => {
    configRef.current = config;
  }, [config]);
  useEffect(() => {
    hostColorRef.current = hostColor;
  }, [hostColor]);
  useEffect(() => {
    playerColorRef.current = playerColor;
  }, [playerColor]);
  useEffect(() => {
    hostNameRef.current = hostName;
  }, [hostName]);
  useEffect(() => {
    guestNameRef.current = guestName;
  }, [guestName]);
  useEffect(() => {
    roomCodeRef.current = roomCode;
  }, [roomCode]);
  useEffect(() => {
    startedAtRef.current = startedAt;
  }, [startedAt]);
  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  // Audio unlock on first gesture
  useEffect(() => {
    const unlock = () => soundManager.unlock();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  useEffect(() => {
    soundManager.setEnabled(settings.soundEnabled);
    saveSettings(settings);
  }, [settings]);

  // Sync browser native fullscreen (hides URL bar / OS chrome) with Focus Fullscreen mode
  useEffect(() => {
    const onFsChange = () => {
      const fsActive = Boolean(
        document.fullscreenElement ||
          (document as unknown as { webkitFullscreenElement?: Element }).webkitFullscreenElement
      );
      if (fsActive) {
        hadNativeFullscreenRef.current = true;
      } else if (hadNativeFullscreenRef.current) {
        hadNativeFullscreenRef.current = false;
        setIsFocusFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('webkitfullscreenchange', onFsChange);
    };
  }, []);

  const exitFullscreenCleanly = useCallback(() => {
    setIsFocusFullscreen(false);
    hadNativeFullscreenRef.current = false;
    const fsEl =
      document.fullscreenElement ||
      (document as unknown as { webkitFullscreenElement?: Element }).webkitFullscreenElement;
    if (fsEl) {
      const exitFn =
        document.exitFullscreen ||
        (document as unknown as { webkitExitFullscreen?: () => Promise<void> })
          .webkitExitFullscreen;
      void exitFn?.call(document)?.catch?.(() => {});
    }
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    if (isFocusFullscreen) {
      exitFullscreenCleanly();
      return;
    }
    setIsFocusFullscreen(true);
    const rootEl = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void>;
    };
    try {
      if (rootEl.requestFullscreen) {
        void rootEl.requestFullscreen().catch(() => {});
      } else if (rootEl.webkitRequestFullscreen) {
        void rootEl.webkitRequestFullscreen().catch(() => {});
      }
    } catch {
      // Fallback to in-app CSS fullscreen when browser blocks Fullscreen API
    }
  }, [isFocusFullscreen, exitFullscreenCleanly]);

  // Stockfish live evaluation for current FEN
  useEffect(() => {
    if (!settings.engineEnabled || (route !== 'game' && route !== 'review')) {
      stockfishService.stop();
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (!cancelled) setIsAnalyzing(true);
    }, 0);

    stockfishService
      .evaluatePosition(fen, settings.engineDepth, (partial) => {
        if (!cancelled) setEvalScore(partial);
      })
      .then((finalEval) => {
        if (!cancelled) {
          setEvalScore(finalEval);
          setIsAnalyzing(false);
        }
      })
      .catch(() => {
        if (!cancelled) setIsAnalyzing(false);
      });

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [fen, settings.engineEnabled, settings.engineDepth, route]);

  const getWhiteAndBlackNames = useCallback(() => {
    const hc = hostColorRef.current;
    const hn = hostNameRef.current;
    const gn = guestNameRef.current;
    return {
      whiteName: hc === 'w' ? hn : gn,
      blackName: hc === 'b' ? hn : gn,
    };
  }, []);

  const finalizeGame = useCallback(
    (winner: PieceColor | 'draw', reason: GameEndReason) => {
      if (resultRef.current) return;
      clockRunningRef.current = false;
      setClockRunning(false);

      const { whiteName, blackName } = getWhiteAndBlackNames();
      const opening = detectOpening(movesRef.current.map((m) => m.san));
      const pgnResult =
        winner === 'w' ? '1-0' : winner === 'b' ? '0-1' : '1/2-1/2';
      const pgn = buildPgnString(
        movesRef.current,
        whiteName,
        blackName,
        pgnResult,
        opening.name
      );

      const finalResult: GameResult = {
        winner,
        reason,
        endedAt: Date.now(),
        startedAt: startedAtRef.current,
        pgn,
        openingName: opening.name,
        openingEco: opening.eco,
      };
      resultRef.current = finalResult;
      setResult(finalResult);
      soundManager.play(reason === 'checkmate' ? 'checkmate' : 'end');
    },
    [getWhiteAndBlackNames]
  );

  // Single-shot timeout timer (zero 10Hz React re-renders during normal play)
  useEffect(() => {
    if (!clockRunning || result) return;

    const currentActive = activeColor;
    const baseMs = currentActive === 'w' ? whiteMs : blackMs;
    const elapsedSinceSync = clockSyncedAtPerf > 0 ? Math.max(0, performance.now() - clockSyncedAtPerf) : 0;
    const remainingMs = Math.max(0, baseMs - elapsedSinceSync);

    const timerId = window.setTimeout(() => {
      if (!clockRunningRef.current || resultRef.current) return;
      const loser = activeColorRef.current;
      const canClaim =
        modeRef.current === 'local' ||
        playerColorRef.current === loser ||
        rtcRef.current?.getRole() === 'host';

      if (!canClaim) return;

      if (loser === 'w') {
        whiteMsRef.current = 0;
        setWhiteMs(0);
        finalizeGame('b', 'timeout');
        if (modeRef.current === 'online') {
          rtcRef.current?.send({
            type: 'TIMEOUT',
            loserColor: 'w',
            whiteMs: 0,
            blackMs: blackMsRef.current,
          });
        }
      } else {
        blackMsRef.current = 0;
        setBlackMs(0);
        finalizeGame('w', 'timeout');
        if (modeRef.current === 'online') {
          rtcRef.current?.send({
            type: 'TIMEOUT',
            loserColor: 'b',
            whiteMs: whiteMsRef.current,
            blackMs: 0,
          });
        }
      }
    }, remainingMs + 25);

    return () => window.clearTimeout(timerId);
  }, [clockRunning, activeColor, whiteMs, blackMs, clockSyncedAtPerf, result, finalizeGame]);

  const buildSyncedSnapshot = useCallback((): SyncedGameState => {
    return {
      roomCode: roomCodeRef.current ?? '',
      config: configRef.current,
      hostColor: hostColorRef.current,
      hostName: hostNameRef.current,
      guestName: guestNameRef.current,
      fen: chessRef.current.fen(),
      moves: movesRef.current,
      whiteMs: whiteMsRef.current,
      blackMs: blackMsRef.current,
      activeColor: activeColorRef.current,
      clockRunning: clockRunningRef.current,
      turnStartedAtEpoch: Date.now(),
      drawOfferFrom: null,
      result: resultRef.current,
      rematchRequestedBy: null,
      startedAt: startedAtRef.current,
    };
  }, []);

  const applySyncedState = useCallback((state: SyncedGameState, myColor: PieceColor) => {
    const c = new Chess();
    for (const m of state.moves) {
      try {
        c.move({ from: m.from, to: m.to, promotion: m.promotion });
      } catch {
        break;
      }
    }
    chessRef.current = c;
    movesRef.current = state.moves;
    whiteMsRef.current = state.whiteMs;
    blackMsRef.current = state.blackMs;
    activeColorRef.current = state.activeColor;
    clockRunningRef.current = state.clockRunning;
    const nowPerf = performance.now();
    turnStartPerfRef.current = nowPerf;
    resultRef.current = state.result;

    setRoomCode(state.roomCode);
    setConfig(state.config);
    setHostColor(state.hostColor);
    setPlayerColor(myColor);
    setHostName(state.hostName);
    setGuestName(state.guestName);
    setFen(c.fen());
    setMoves(state.moves);
    setWhiteMs(state.whiteMs);
    setBlackMs(state.blackMs);
    setActiveColor(state.activeColor);
    setClockRunning(state.clockRunning);
    setClockSyncedAtPerf(nowPerf);
    setStartedAt(state.startedAt);
    setResult(state.result);
    setDrawOfferFrom(state.drawOfferFrom);
    setRematchRequestedBy(state.rematchRequestedBy);
  }, []);

  const resetBoardForNewMatch = useCallback(
    (nextConfig: GameConfig, nextHostColor: PieceColor, myColor: PieceColor) => {
      const initialMs = nextConfig.timeMinutes * 60 * 1000;
      const c = new Chess();
      chessRef.current = c;
      movesRef.current = [];
      whiteMsRef.current = initialMs;
      blackMsRef.current = initialMs;
      activeColorRef.current = 'w';
      clockRunningRef.current = false;
      const nowPerf = performance.now();
      turnStartPerfRef.current = nowPerf;
      resultRef.current = null;

      setConfig(nextConfig);
      setHostColor(nextHostColor);
      setPlayerColor(myColor);
      setFen(INITIAL_FEN);
      setMoves([]);
      setWhiteMs(initialMs);
      setBlackMs(initialMs);
      setActiveColor('w');
      setClockRunning(false);
      setClockSyncedAtPerf(nowPerf);
      setStartedAt(Date.now());
      setResult(null);
      setDrawOfferFrom(null);
      setRematchRequestedBy(null);
      setEvalScore(null);
      setEffectTrigger(null);
    },
    []
  );

  const playSoundAndTriggerEffect = useCallback((record: MoveRecord) => {
    const seq = ++effectSeqRef.current;
    setEffectTrigger(buildEffectForMove(record, seq));

    if (record.isCheckmate) {
      soundManager.play('checkmate');
    } else if (record.isCheck) {
      soundManager.play('check');
    } else if (record.promotion) {
      soundManager.play('promotion');
    } else if (record.captured) {
      soundManager.play('capture');
    } else {
      soundManager.play('move');
    }
  }, []);

  const applyRemoteMove = useCallback(
    (remoteMove: MoveRecord) => {
      if (resultRef.current) return;

      // Duplicate move protection
      const expectedIndex = movesRef.current.length;
      if (remoteMove.index < expectedIndex) {
        return;
      }
      if (remoteMove.index > expectedIndex) {
        rtcRef.current?.send({
          type: 'REQUEST_SYNC',
          knownMoveCount: expectedIndex,
        });
        return;
      }

      if (chessRef.current.turn() !== remoteMove.color) {
        return;
      }

      try {
        const applied = chessRef.current.move({
          from: remoteMove.from,
          to: remoteMove.to,
          promotion: remoteMove.promotion,
        });
        if (!applied) return;
      } catch {
        rtcRef.current?.send({
          type: 'REQUEST_SYNC',
          knownMoveCount: expectedIndex,
        });
        return;
      }

      const nextMoves = [...movesRef.current, remoteMove];
      movesRef.current = nextMoves;
      setMoves(nextMoves);
      setFen(chessRef.current.fen());

      // Synchronize authoritative clock values from mover
      whiteMsRef.current = remoteMove.whiteMsAfter;
      blackMsRef.current = remoteMove.blackMsAfter;
      setWhiteMs(remoteMove.whiteMsAfter);
      setBlackMs(remoteMove.blackMsAfter);

      const nextTurn = chessRef.current.turn() as PieceColor;
      activeColorRef.current = nextTurn;
      setActiveColor(nextTurn);

      const nowPerf = performance.now();
      turnStartPerfRef.current = nowPerf;
      clockRunningRef.current = true;
      setClockRunning(true);
      setClockSyncedAtPerf(nowPerf);
      setDrawOfferFrom(null);

      playSoundAndTriggerEffect(remoteMove);

      const terminal = detectTerminalChessState(chessRef.current);
      if (terminal?.ended) {
        finalizeGame(terminal.winner, terminal.reason);
      }
    },
    [finalizeGame, playSoundAndTriggerEffect]
  );

  const handleNetworkMessage = useCallback(
    (msg: NetworkMessage) => {
      switch (msg.type) {
        case 'WELCOME': {
          applySyncedState(msg.state, msg.assignedColor);
          setRoute('game');
          soundManager.play('start');
          break;
        }
        case 'SYNC_STATE': {
          const myColor: PieceColor =
            rtcRef.current?.getRole() === 'host'
              ? msg.state.hostColor
              : msg.state.hostColor === 'w'
                ? 'b'
                : 'w';
          applySyncedState(msg.state, myColor);
          break;
        }
        case 'REQUEST_SYNC': {
          if (rtcRef.current?.getRole() === 'host') {
            rtcRef.current.send({
              type: 'SYNC_STATE',
              state: buildSyncedSnapshot(),
            });
          }
          break;
        }
        case 'MOVE': {
          applyRemoteMove(msg.move);
          break;
        }
        case 'OFFER_DRAW': {
          setDrawOfferFrom(msg.from);
          break;
        }
        case 'DRAW_RESPONSE': {
          setDrawOfferFrom(null);
          if (msg.accepted) {
            finalizeGame('draw', 'draw-agreement');
          }
          break;
        }
        case 'RESIGN': {
          const winner: PieceColor = msg.from === 'w' ? 'b' : 'w';
          finalizeGame(winner, 'resignation');
          break;
        }
        case 'TIMEOUT': {
          whiteMsRef.current = msg.whiteMs;
          blackMsRef.current = msg.blackMs;
          setWhiteMs(msg.whiteMs);
          setBlackMs(msg.blackMs);
          const winner: PieceColor = msg.loserColor === 'w' ? 'b' : 'w';
          finalizeGame(winner, 'timeout');
          break;
        }
        case 'REMATCH_REQUEST': {
          setRematchRequestedBy(msg.from);
          break;
        }
        case 'REMATCH_ACCEPT': {
          const myColor: PieceColor =
            rtcRef.current?.getRole() === 'host'
              ? msg.newHostColor
              : msg.newHostColor === 'w'
                ? 'b'
                : 'w';
          resetBoardForNewMatch(configRef.current, msg.newHostColor, myColor);
          setRoute('game');
          soundManager.play('start');
          break;
        }
        case 'CHAT': {
          setChatMessages((prev) => [...prev, msg.message]);
          break;
        }
        case 'LEAVE': {
          if (!resultRef.current) {
            const winner: PieceColor = msg.from === 'w' ? 'b' : 'w';
            finalizeGame(winner, 'opponent-abandoned');
          }
          break;
        }
      }
    },
    [
      applyRemoteMove,
      applySyncedState,
      buildSyncedSnapshot,
      finalizeGame,
      resetBoardForNewMatch,
    ]
  );

  const ensureRtcManager = useCallback(() => {
    if (rtcRef.current) {
      rtcRef.current.cleanup();
    }
    const mgr = new WebRTCManager({
      onStateChange: (state, detail) => {
        setConnectionState(state);
        if (detail) setStatusDetail(detail);
      },
      onMessage: handleNetworkMessage,
      onGuestConnected: (_conn, hello) => {
        const gName = hello.playerName || 'Challenger';
        guestNameRef.current = gName;
        setGuestName(gName);

        const assignedGuestColor: PieceColor =
          hostColorRef.current === 'w' ? 'b' : 'w';
        const snapshot = buildSyncedSnapshot();
        mgr.send({
          type: 'WELCOME',
          state: snapshot,
          assignedColor: assignedGuestColor,
        });
        setRoute((prev) => (prev === 'waiting' ? 'game' : prev));
        if (movesRef.current.length === 0) {
          soundManager.play('start');
        }
      },
      onRttUpdate: (rtt) => setRttMs(rtt),
      onError: (err) => setNetworkError(err),
    });
    rtcRef.current = mgr;
    return mgr;
  }, [buildSyncedSnapshot, handleNetworkMessage]);

  useEffect(() => {
    return () => {
      rtcRef.current?.cleanup();
      stockfishService.terminate();
    };
  }, []);

  const handleCreateRoom = (nextConfig: GameConfig) => {
    soundManager.unlock();
    const code = generateRoomCode();
    const hColor = resolveHostColor(nextConfig.hostColorPreference);

    setMode('online');
    modeRef.current = 'online';
    setRoomCode(code);
    roomCodeRef.current = code;
    setRoomCreatedAt(Date.now());
    setHostName(nextConfig.hostName);
    hostNameRef.current = nextConfig.hostName;
    setGuestName('Opponent');
    guestNameRef.current = 'Opponent';
    setChatMessages([]);
    setNetworkError(null);

    resetBoardForNewMatch(nextConfig, hColor, hColor);

    const mgr = ensureRtcManager();
    mgr.hostRoom(code, settings);
    setRoute('waiting');
  };

  const handleJoinRoom = (code: string, name: string) => {
    soundManager.unlock();
    setMode('online');
    modeRef.current = 'online';
    setNetworkError(null);
    setChatMessages([]);
    setGuestName(name);
    guestNameRef.current = name;
    setRoomCode(code);
    roomCodeRef.current = code;

    const mgr = ensureRtcManager();
    mgr.joinRoom(code, name, 0, settings);
  };

  const handleStartLocalGame = () => {
    soundManager.unlock();
    rtcRef.current?.cleanup();
    setMode('local');
    modeRef.current = 'local';
    setRoomCode(null);
    roomCodeRef.current = null;
    setConnectionState('idle');
    setHostName('White');
    hostNameRef.current = 'White';
    setGuestName('Black');
    guestNameRef.current = 'Black';
    setChatMessages([]);
    resetBoardForNewMatch(DEFAULT_LOCAL_CONFIG, 'w', 'w');
    setRoute('game');
    soundManager.play('start');
  };

  const handleLocalOrOnlineMove = useCallback(
    (from: string, to: string, promotion?: PieceType): boolean => {
      if (resultRef.current) return false;

      const turn = chessRef.current.turn() as PieceColor;
      if (modeRef.current === 'online' && turn !== playerColorRef.current) {
        return false;
      }

      const fenBefore = chessRef.current.fen();
      let verboseMove;
      try {
        verboseMove = chessRef.current.move({ from, to, promotion });
      } catch {
        return false;
      }
      if (!verboseMove) return false;

      const nowPerf = performance.now();
      const elapsedMs = clockRunningRef.current
        ? Math.max(0, nowPerf - turnStartPerfRef.current)
        : 0;
      const incMs = configRef.current.incrementSeconds * 1000;

      let nextWhiteMs = whiteMsRef.current;
      let nextBlackMs = blackMsRef.current;
      if (turn === 'w') {
        nextWhiteMs = Math.max(0, nextWhiteMs - elapsedMs) + (movesRef.current.length > 0 ? incMs : 0);
      } else {
        nextBlackMs = Math.max(0, nextBlackMs - elapsedMs) + incMs;
      }

      whiteMsRef.current = nextWhiteMs;
      blackMsRef.current = nextBlackMs;
      setWhiteMs(nextWhiteMs);
      setBlackMs(nextBlackMs);

      const fenAfter = chessRef.current.fen();
      const drama = detectMoveDrama(
        chessRef.current,
        verboseMove.piece as PieceType,
        verboseMove.captured as PieceType | undefined,
        verboseMove.promotion as PieceType | undefined,
        verboseMove.to,
        turn
      );

      const record: MoveRecord = {
        index: movesRef.current.length,
        moveNumber: Math.floor(movesRef.current.length / 2) + 1,
        color: turn,
        from: verboseMove.from,
        to: verboseMove.to,
        san: verboseMove.san,
        uci: `${verboseMove.from}${verboseMove.to}${verboseMove.promotion ?? ''}`,
        piece: verboseMove.piece as PieceType,
        captured: verboseMove.captured as PieceType | undefined,
        promotion: verboseMove.promotion as PieceType | undefined,
        flags: verboseMove.flags,
        fenBefore,
        fenAfter,
        isCheck: chessRef.current.inCheck(),
        isCheckmate: chessRef.current.isCheckmate(),
        isCastling: verboseMove.flags.includes('k') || verboseMove.flags.includes('q'),
        isEnPassant: verboseMove.flags.includes('e'),
        isQueenSacrifice: drama.isQueenSacrifice,
        isImportantCapture: drama.isImportantCapture,
        elapsedMs,
        whiteMsAfter: nextWhiteMs,
        blackMsAfter: nextBlackMs,
      };

      const nextMoves = [...movesRef.current, record];
      movesRef.current = nextMoves;
      setMoves(nextMoves);
      setFen(fenAfter);

      const nextTurn = chessRef.current.turn() as PieceColor;
      activeColorRef.current = nextTurn;
      setActiveColor(nextTurn);

      turnStartPerfRef.current = nowPerf;
      clockRunningRef.current = true;
      setClockRunning(true);
      setClockSyncedAtPerf(nowPerf);
      setDrawOfferFrom(null);

      playSoundAndTriggerEffect(record);

      if (modeRef.current === 'online') {
        rtcRef.current?.send({
          type: 'MOVE',
          move: record,
          emittedAtEpoch: Date.now(),
        });
      }

      const terminal = detectTerminalChessState(chessRef.current);
      if (terminal?.ended) {
        finalizeGame(terminal.winner, terminal.reason);
      }

      return true;
    },
    [finalizeGame, playSoundAndTriggerEffect]
  );

  const handleLeaveOrCancel = () => {
    if (mode === 'online') {
      rtcRef.current?.send({ type: 'LEAVE', from: playerColor });
      rtcRef.current?.cleanup();
    }
    setRoomCode(null);
    roomCodeRef.current = null;
    setConnectionState('idle');
    setResult(null);
    resultRef.current = null;
    setMoves([]);
    movesRef.current = [];
    setRoute('home');
  };

  const handleOfferDraw = () => {
    if (resultRef.current) return;
    if (mode === 'local') {
      finalizeGame('draw', 'draw-agreement');
      return;
    }
    setDrawOfferFrom(playerColor);
    rtcRef.current?.send({ type: 'OFFER_DRAW', from: playerColor });
  };

  const handleRespondDraw = (accept: boolean) => {
    setDrawOfferFrom(null);
    rtcRef.current?.send({ type: 'DRAW_RESPONSE', accepted: accept, from: playerColor });
    if (accept) {
      finalizeGame('draw', 'draw-agreement');
    }
  };

  const handleResign = () => {
    if (resultRef.current) return;
    const resigningColor: PieceColor =
      mode === 'local' ? activeColorRef.current : playerColor;
    const winner: PieceColor = resigningColor === 'w' ? 'b' : 'w';
    if (mode === 'online') {
      rtcRef.current?.send({ type: 'RESIGN', from: resigningColor });
    }
    finalizeGame(winner, 'resignation');
  };

  const handleRequestRematch = () => {
    if (mode === 'local') {
      resetBoardForNewMatch(configRef.current, 'w', 'w');
      setRoute('game');
      soundManager.play('start');
      return;
    }
    setRematchRequestedBy(playerColor);
    rtcRef.current?.send({ type: 'REMATCH_REQUEST', from: playerColor });
  };

  const handleAcceptRematch = () => {
    const newHostColor: PieceColor = hostColorRef.current === 'w' ? 'b' : 'w';
    const myColor: PieceColor =
      rtcRef.current?.getRole() === 'host'
        ? newHostColor
        : newHostColor === 'w'
          ? 'b'
          : 'w';
    rtcRef.current?.send({
      type: 'REMATCH_ACCEPT',
      newHostColor,
      startedAt: Date.now(),
    });
    resetBoardForNewMatch(configRef.current, newHostColor, myColor);
    setRoute('game');
    soundManager.play('start');
  };

  const handleSendChat = (text: string) => {
    const myRole = rtcRef.current?.getRole() ?? 'host';
    const myName = myRole === 'host' ? hostName : guestName;
    const msg: ChatMessage = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      senderName: myName,
      senderRole: myRole,
      text,
      timestamp: Date.now(),
    };
    setChatMessages((prev) => [...prev, msg]);
    rtcRef.current?.send({ type: 'CHAT', message: msg });
  };

  const whiteName = hostColor === 'w' ? hostName : guestName;
  const blackName = hostColor === 'b' ? hostName : guestName;
  const effectiveIsAnalyzing =
    isAnalyzing && settings.engineEnabled && (route === 'game' || route === 'review');
  const inActiveMatch = Boolean(
    route === 'game' || (mode === 'online' && roomCode && connectionState === 'connected')
  );

  const inGameFullscreen = route === 'game' && isFocusFullscreen;

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-hidden bg-[#04060a] text-slate-100">
      <AmbientBackground
        animationsEnabled={settings.animationsEnabled}
        intensity={settings.effectsIntensity}
      />

      {!inGameFullscreen && (
        <Navigation
          currentRoute={route}
          roomCode={roomCode}
          inActiveMatch={route === 'game' || route === 'review'}
          onNavigate={(next) => {
            if (next === 'settings') {
              exitFullscreenCleanly();
              setReturnRouteBeforeSettings(route);
              setRoute('settings');
            } else {
              if (next !== 'game') exitFullscreenCleanly();
              setRoute(next);
            }
          }}
        />
      )}

      {route === 'home' && (
        <HomePage
          settings={settings}
          onNavigate={(r) => setRoute(r)}
          onStartLocalGame={handleStartLocalGame}
        />
      )}

      {route === 'create' && (
        <CreateRoomPage
          onBack={() => setRoute('home')}
          onCreateRoom={handleCreateRoom}
        />
      )}

      {route === 'join' && (
        <JoinRoomPage
          initialCode={prefillRoomCode}
          connectionState={connectionState}
          errorMessage={networkError}
          onBack={() => {
            rtcRef.current?.cleanup();
            setConnectionState('idle');
            setNetworkError(null);
            setRoute('home');
          }}
          onJoinRoom={handleJoinRoom}
        />
      )}

      {route === 'waiting' && roomCode && (
        <WaitingRoomPage
          roomCode={roomCode}
          config={config}
          connectionState={connectionState}
          statusDetail={statusDetail}
          createdAt={roomCreatedAt}
          onCancelRoom={handleLeaveOrCancel}
        />
      )}

      {route === 'game' && (
        <GamePage
          mode={mode}
          roomCode={roomCode}
          playerColor={playerColor}
          whiteName={whiteName}
          blackName={blackName}
          fen={fen}
          moves={moves}
          whiteMs={whiteMs}
          blackMs={blackMs}
          clockRunning={clockRunning}
          clockSyncedAtPerf={clockSyncedAtPerf}
          activeColor={activeColor}
          result={result}
          drawOfferFrom={drawOfferFrom}
          rematchRequestedBy={rematchRequestedBy}
          connectionState={connectionState}
          rttMs={rttMs}
          chatMessages={chatMessages}
          evalScore={evalScore}
          isAnalyzing={effectiveIsAnalyzing}
          effectTrigger={effectTrigger}
          settings={settings}
          isFullscreen={isFocusFullscreen}
          onMove={handleLocalOrOnlineMove}
          onOfferDraw={handleOfferDraw}
          onRespondDraw={handleRespondDraw}
          onResign={handleResign}
          onRequestRematch={handleRequestRematch}
          onAcceptRematch={handleAcceptRematch}
          onLeaveRoom={() => {
            exitFullscreenCleanly();
            handleLeaveOrCancel();
          }}
          onOpenReview={() => {
            exitFullscreenCleanly();
            setRoute('review');
          }}
          onSendChat={handleSendChat}
          onToggleEngine={() =>
            setSettings((prev) => ({ ...prev, engineEnabled: !prev.engineEnabled }))
          }
          onToggleFullscreen={handleToggleFullscreen}
          onToggleSound={() =>
            setSettings((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
          }
          onReconnect={() => {
            if (rtcRef.current?.getRole() === 'guest') {
              rtcRef.current.reconnectGuest(guestName, movesRef.current.length, settings);
            }
          }}
        />
      )}

      {route === 'review' && result && (
        <ReviewPage
          key={result.endedAt}
          mode={mode}
          result={result}
          initialMoves={moves}
          whiteName={whiteName}
          blackName={blackName}
          playerColor={playerColor}
          rematchRequestedBy={rematchRequestedBy}
          settings={settings}
          onUpdateMoves={(updated) => {
            movesRef.current = updated;
            setMoves(updated);
          }}
          onRequestRematch={handleRequestRematch}
          onAcceptRematch={handleAcceptRematch}
          onBackHome={handleLeaveOrCancel}
        />
      )}

      {route === 'settings' && (
        <SettingsPage
          settings={settings}
          onChange={setSettings}
          onBack={() =>
            setRoute(
              returnRouteBeforeSettings === 'settings'
                ? inActiveMatch
                  ? 'game'
                  : 'home'
                : returnRouteBeforeSettings
            )
          }
        />
      )}
    </div>
  );
}

export default App;
