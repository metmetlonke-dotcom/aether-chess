/// <reference types="vitest/globals" />
import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { ChessBoard } from '../components/ChessBoard';
import { DEFAULT_SETTINGS } from '../engine/themes';
import { CreateRoomPage } from '../pages/CreateRoomPage';
import { HomePage } from '../pages/HomePage';
import { JoinRoomPage } from '../pages/JoinRoomPage';
import { SettingsPage } from '../pages/SettingsPage';

// Mock ResizeObserver for jsdom
class MockResizeObserver {
  observe() {}
  disconnect() {}
  unobserve() {}
}
globalThis.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;

describe('UI Components & Pages', () => {
  it('renders HomePage with primary actions', () => {
    const onNav = vi.fn();
    const onLocal = vi.fn();
    render(
      <HomePage
        settings={DEFAULT_SETTINGS}
        onNavigate={onNav}
        onStartLocalGame={onLocal}
      />
    );

    expect(screen.getByText(/Play Online — Create Room/i)).toBeInTheDocument();
    expect(screen.getByText(/Join Room/i)).toBeInTheDocument();
    expect(screen.getByText(/Local Analysis Board/i)).toBeInTheDocument();

    fireEvent.click(screen.getByText(/Play Online — Create Room/i));
    expect(onNav).toHaveBeenCalledWith('create');
  });

  it('submits CreateRoomPage with chosen time, increment, and color', () => {
    const onCreate = vi.fn();
    render(<CreateRoomPage onBack={vi.fn()} onCreateRoom={onCreate} />);

    fireEvent.click(screen.getByRole('button', { name: '5m' }));
    fireEvent.click(screen.getByRole('button', { name: '+5s' }));
    fireEvent.click(screen.getByRole('button', { name: 'White' }));
    fireEvent.click(screen.getByRole('button', { name: /Create Room/i }));

    expect(onCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        timeMinutes: 5,
        incrementSeconds: 5,
        hostColorPreference: 'white',
      })
    );
  });

  it('validates invalid room code in JoinRoomPage', () => {
    const onJoin = vi.fn();
    render(
      <JoinRoomPage
        connectionState="idle"
        errorMessage={null}
        onBack={vi.fn()}
        onJoinRoom={onJoin}
      />
    );

    const input = screen.getByPlaceholderText('A7K9P2');
    fireEvent.change(input, { target: { value: '123' } });
    fireEvent.click(screen.getByRole('button', { name: /Connect & Play/i }));

    expect(onJoin).not.toHaveBeenCalled();
    expect(screen.getByText(/Please enter a valid 6-character room code/i)).toBeInTheDocument();
  });

  it('allows tap-to-select and tap-to-move on ChessBoard even with pointerDown/Up/Click sequence', () => {
    const onMove = vi.fn(() => true);
    render(
      <ChessBoard
        fen="rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"
        orientation="w"
        interactive
        playerColor="w"
        settings={DEFAULT_SETTINGS}
        effectTrigger={null}
        onMove={onMove}
      />
    );

    const e2 = screen.getByLabelText(/Square e2/i);
    const e4 = screen.getByLabelText(/Square e4/i);
    fireEvent.pointerDown(e2, { button: 0, clientX: 10, clientY: 10, pointerId: 1 });
    fireEvent.pointerUp(e2, { button: 0, clientX: 10, clientY: 10, pointerId: 1 });
    fireEvent.click(e2);
    fireEvent.pointerDown(e4, { button: 0, clientX: 10, clientY: 20, pointerId: 1 });
    fireEvent.pointerUp(e4, { button: 0, clientX: 10, clientY: 20, pointerId: 1 });
    fireEvent.click(e4);

    expect(onMove).toHaveBeenCalledWith('e2', 'e4');
  });

  it('updates board theme and capture effect in SettingsPage', () => {
    const onChange = vi.fn();
    render(
      <SettingsPage
        settings={DEFAULT_SETTINGS}
        onChange={onChange}
        onBack={vi.fn()}
      />
    );

    fireEvent.click(screen.getByText('Emerald'));
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ boardTheme: 'emerald' })
    );

    fireEvent.click(screen.getByText('Shatter'));
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ captureEffect: 'shatter' })
    );
  });
});
