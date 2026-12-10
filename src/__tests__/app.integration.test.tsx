/// <reference types="vitest/globals" />
import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import App from '../App';

class MockResizeObserver {
  observe() {}
  disconnect() {}
  unobserve() {}
}
globalThis.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;

// Mock Stockfish Worker in jsdom environment
vi.mock('../engine/stockfishService', () => ({
  stockfishService: {
    init: vi.fn().mockResolvedValue(undefined),
    evaluatePosition: vi.fn().mockResolvedValue({
      cp: 25,
      mate: null,
      depth: 10,
      bestMoveUci: 'e2e4',
      pv: ['e2e4'],
    }),
    stop: vi.fn(),
    terminate: vi.fn(),
  },
}));

describe('App End-to-End Integration', () => {
  it('plays a complete local game to checkmate, opens Game Review, and stores no game history', () => {
    localStorage.clear();
    render(<App />);

    // Enter Local Analysis Board
    fireEvent.click(screen.getByRole('button', { name: /Local Analysis Board/i }));

    // Play Fool's Mate using pointerDown/Up/Click on squares
    const clickSquare = (sq: string) => {
      const el = screen.getByLabelText(new RegExp(`Square ${sq}\\b`, 'i'));
      fireEvent.pointerDown(el, { button: 0, clientX: 5, clientY: 5, pointerId: 1 });
      fireEvent.pointerUp(el, { button: 0, clientX: 5, clientY: 5, pointerId: 1 });
      fireEvent.click(el);
    };

    clickSquare('f2');
    clickSquare('f3');
    clickSquare('e7');
    clickSquare('e5');
    clickSquare('g2');
    clickSquare('g4');
    clickSquare('d8');
    clickSquare('h4');

    expect(screen.getByText(/Match Complete/i)).toBeInTheDocument();
    expect(screen.getByText(/Black Wins • checkmate/i)).toBeInTheDocument();

    // Open Game Review
    fireEvent.click(screen.getByRole('button', { name: /Game Review & Analysis/i }));
    expect(screen.getByText(/Game Review/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Copy PGN/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Export PGN/i })).toBeInTheDocument();

    // Ensure no game history or PGN was persisted to localStorage
    const rawSettings = localStorage.getItem('aether_chess_ui_preferences_v2') || '';
    expect(rawSettings).not.toContain('Qh4#');
    expect(localStorage.length).toBeLessThanOrEqual(1);
  });

  it('starts games without move-hint arrows and toggles Fullscreen Focus Mode cleanly', () => {
    localStorage.clear();
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /Local Analysis Board/i }));

    // Top navigation and side panel are visible initially, no best-move arrow marker exists
    expect(screen.getByText(/AETHER CHESS/i)).toBeInTheDocument();
    expect(screen.getByText(/Stockfish 19 WASM/i)).toBeInTheDocument();
    expect(document.querySelector('#sf-arrow-head')).toBeNull();

    // Enter Fullscreen Focus Mode
    fireEvent.click(screen.getByRole('button', { name: /Fullscreen Board/i }));

    // Top bar and bottom/side panel disappear; only board + player bars + exit fullscreen remain
    expect(screen.queryByText(/AETHER CHESS/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Stockfish 19 WASM/i)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Exit Fullscreen/i })).toBeInTheDocument();

    // Exit Fullscreen restores navigation and side panel
    fireEvent.click(screen.getByRole('button', { name: /Exit Fullscreen/i }));
    expect(screen.getByText(/AETHER CHESS/i)).toBeInTheDocument();
    expect(screen.getByText(/Stockfish 19 WASM/i)).toBeInTheDocument();
  });
});
