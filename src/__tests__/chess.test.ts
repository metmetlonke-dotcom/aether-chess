/// <reference types="vitest/globals" />
import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { detectOpening } from '../engine/openings';
import {
  buildIceServers,
  generateRoomCode,
  isValidRoomCode,
  normalizeRoomCode,
} from '../network/webrtcService';
import { DEFAULT_SETTINGS } from '../engine/themes';
import {
  buildPgnString,
  classifyMoveFromEval,
  computeAccuracyPct,
  detectTerminalChessState,
  evalToApproxWhitePct,
  formatEvalDisplay,
} from '../utils/chessHelpers';
import { formatClockMs, formatDurationMs } from '../utils/clock';

describe('Chess Rules & Helpers', () => {
  it('detects checkmate accurately (Fools Mate)', () => {
    const c = new Chess();
    c.move('f3');
    c.move('e5');
    c.move('g4');
    c.move('Qh4#');
    const term = detectTerminalChessState(c);
    expect(term).toEqual({
      ended: true,
      winner: 'b',
      reason: 'checkmate',
    });
  });

  it('detects stalemate accurately', () => {
    const c = new Chess('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
    const term = detectTerminalChessState(c);
    expect(term).toEqual({
      ended: true,
      winner: 'draw',
      reason: 'stalemate',
    });
  });

  it('detects insufficient material', () => {
    const c = new Chess('8/8/8/4k3/8/8/4K3/8 w - - 0 1');
    const term = detectTerminalChessState(c);
    expect(term).toEqual({
      ended: true,
      winner: 'draw',
      reason: 'insufficient-material',
    });
  });

  it('supports en passant, castling, and promotion via chess.js', () => {
    const c = new Chess('r3k2r/pPpq1ppp/8/3pP3/8/8/PPPP1PPP/R3K2R w KQkq d6 0 1');
    const ep = c.move({ from: 'e5', to: 'd6' });
    expect(ep.flags).toContain('e');

    c.move('a6'); // black reply
    const castle = c.move('O-O');
    expect(castle.flags).toContain('k');

    const cPromo = new Chess('4k3/1P6/8/8/8/8/8/4K3 w - - 0 1');
    const promo = cPromo.move({ from: 'b7', to: 'b8', promotion: 'q' });
    expect(promo.promotion).toBe('q');
  });

  it('detects openings from SAN moves', () => {
    const sicilian = detectOpening(['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6']);
    expect(sicilian.eco).toBe('B90');
    expect(sicilian.name).toContain('Najdorf');

    const ruy = detectOpening(['e4', 'e5', 'Nf3', 'Nc6', 'Bb5']);
    expect(ruy.eco).toBe('C60');
  });

  it('formats evaluation scores and classifies moves accurately', () => {
    expect(formatEvalDisplay({ cp: 120, mate: null, depth: 14, bestMoveUci: 'e2e4', pv: [] })).toBe('+1.2');
    expect(formatEvalDisplay({ cp: -80, mate: null, depth: 14, bestMoveUci: 'd7d5', pv: [] })).toBe('-0.8');
    expect(formatEvalDisplay({ cp: null, mate: 3, depth: 14, bestMoveUci: 'd1h5', pv: [] })).toBe('#3');

    expect(evalToApproxWhitePct({ cp: 0, mate: null, depth: 10, bestMoveUci: null, pv: [] })).toBe(50);

    const best = classifyMoveFromEval(
      'w',
      { cp: 30, mate: null, depth: 12, bestMoveUci: 'e2e4', pv: ['e2e4'] },
      { cp: 30, mate: null, depth: 12, bestMoveUci: 'e7e5', pv: ['e7e5'] },
      'e2e4'
    );
    expect(best.classification).toBe('best');

    const blunder = classifyMoveFromEval(
      'w',
      { cp: 50, mate: null, depth: 12, bestMoveUci: 'g1f3', pv: ['g1f3'] },
      { cp: -350, mate: null, depth: 12, bestMoveUci: 'd8h4', pv: ['d8h4'] },
      'f2f3'
    );
    expect(blunder.classification).toBe('blunder');
    expect(blunder.cpLoss).toBe(400);
  });

  it('computes accuracy and PGN cleanly', () => {
    const acc = computeAccuracyPct([], 'w');
    expect(acc).toBe(100);

    const pgn = buildPgnString([], 'Alice', 'Bob', '1/2-1/2', 'Starting Position');
    expect(pgn).toContain('[White "Alice"]');
    expect(pgn).toContain('[Black "Bob"]');
  });
});

describe('Clock Formatting & WebRTC Helpers', () => {
  it('formats clocks with tenths under 10 seconds', () => {
    expect(formatClockMs(600_000)).toBe('10:00');
    expect(formatClockMs(9500)).toBe('0:09.5');
    expect(formatClockMs(0)).toBe('0:00.0');
    expect(formatDurationMs(125_000)).toBe('2m 5s');
  });

  it('generates and validates 6-character room codes', () => {
    for (let i = 0; i < 20; i++) {
      const code = generateRoomCode();
      expect(code).toHaveLength(6);
      expect(isValidRoomCode(code)).toBe(true);
    }
    expect(normalizeRoomCode('a7k-9p2!')).toBe('A7K9P2');
    expect(isValidRoomCode('A7K9P2')).toBe(true);
    expect(isValidRoomCode('OO00II')).toBe(false);
    expect(isValidRoomCode('ABC')).toBe(false);
  });

  it('builds STUN ICE servers and appends custom TURN when provided', () => {
    const stunOnly = buildIceServers(DEFAULT_SETTINGS);
    expect(stunOnly.length).toBeGreaterThanOrEqual(2);
    expect(stunOnly[0].urls).toContain('stun:');

    const withTurn = buildIceServers({
      ...DEFAULT_SETTINGS,
      customTurnServer: 'turn:relay.example.com:3478',
      customTurnUsername: 'u1',
      customTurnCredential: 'p1',
    });
    expect(withTurn[withTurn.length - 1]).toEqual({
      urls: 'turn:relay.example.com:3478',
      username: 'u1',
      credential: 'p1',
    });
  });
});
