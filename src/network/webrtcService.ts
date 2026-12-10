import Peer, { type DataConnection } from 'peerjs';
import type {
  ConnectionState,
  IceServerConfig,
  NetworkMessage,
  UserSettings,
} from '../types/chess';

const ROOM_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const PEER_PREFIX = 'aether-chess-v1-';
export const ROOM_TTL_MS = 30 * 60 * 1000;

export function generateRoomCode(): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += ROOM_ALPHABET[bytes[i] % ROOM_ALPHABET.length];
  }
  return out;
}

export function normalizeRoomCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}

export function isValidRoomCode(code: string): boolean {
  if (code.length !== 6) return false;
  for (const ch of code) {
    if (!ROOM_ALPHABET.includes(ch)) return false;
  }
  return true;
}

export function getOrCreateSessionId(): string {
  const key = 'aether_chess_tab_session_id';
  try {
    const existing = sessionStorage.getItem(key);
    if (existing) return existing;
    const created =
      typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `sess-${Math.random().toString(36).slice(2)}-${Date.now()}`;
    sessionStorage.setItem(key, created);
    return created;
  } catch {
    return `sess-${Math.random().toString(36).slice(2)}-${Date.now()}`;
  }
}

export function buildIceServers(settings?: UserSettings): IceServerConfig[] {
  const servers: IceServerConfig[] = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun3.l.google.com:19302' },
  ];

  const turnUrl = settings?.customTurnServer?.trim();
  if (turnUrl) {
    const turnEntry: IceServerConfig = { urls: turnUrl };
    if (settings?.customTurnUsername?.trim()) {
      turnEntry.username = settings.customTurnUsername.trim();
    }
    if (settings?.customTurnCredential?.trim()) {
      turnEntry.credential = settings.customTurnCredential.trim();
    }
    servers.push(turnEntry);
  }
  return servers;
}

export interface WebRTCListener {
  onStateChange: (state: ConnectionState, detail?: string) => void;
  onMessage: (msg: NetworkMessage) => void;
  onGuestConnected?: (conn: DataConnection, hello: Extract<NetworkMessage, { type: 'HELLO' }>) => void;
  onRttUpdate?: (rttMs: number) => void;
  onError: (message: string) => void;
}

export class WebRTCManager {
  private peer: Peer | null = null;
  private activeConn: DataConnection | null = null;
  private listener: WebRTCListener;
  private role: 'host' | 'guest' | null = null;
  private roomCode = '';
  private sessionId = getOrCreateSessionId();
  private boundGuestSessionId: string | null = null;
  private pingTimer: number | null = null;
  private connectTimeout: number | null = null;
  private roomExpiryTimer: number | null = null;
  private destroyed = false;

  constructor(listener: WebRTCListener) {
    this.listener = listener;
  }

  public getSessionId(): string {
    return this.sessionId;
  }

  public getRole(): 'host' | 'guest' | null {
    return this.role;
  }

  public isConnected(): boolean {
    return Boolean(this.activeConn && this.activeConn.open);
  }

  public hostRoom(roomCode: string, settings?: UserSettings): void {
    this.cleanup();
    this.destroyed = false;
    this.role = 'host';
    this.roomCode = roomCode;
    this.boundGuestSessionId = null;

    this.listener.onStateChange('initializing', 'Registering room with signaling server...');

    const peerId = `${PEER_PREFIX}${roomCode}`;
    const peer = new Peer(peerId, {
      debug: 1,
      config: {
        iceServers: buildIceServers(settings),
      },
    });
    this.peer = peer;

    peer.on('open', () => {
      if (this.destroyed) return;
      this.listener.onStateChange('waiting', 'Waiting for opponent...');
      this.startRoomExpiryTimer();
    });

    peer.on('connection', (conn) => {
      if (this.destroyed) {
        conn.close();
        return;
      }
      this.handleIncomingHostConnection(conn);
    });

    peer.on('disconnected', () => {
      if (this.destroyed) return;
      if (!this.activeConn?.open) {
        this.listener.onStateChange('reconnecting', 'Reconnecting to signaling server...');
      }
      try {
        peer.reconnect();
      } catch {
        // Ignore if peer already destroyed
      }
    });

    peer.on('error', (err) => {
      if (this.destroyed) return;
      const errType = (err as { type?: string }).type ?? '';
      if (errType === 'unavailable-id') {
        this.listener.onStateChange('error', 'Room code collision. Generating a new room...');
        this.listener.onError('Room code is already in use. Please try creating a new room.');
      } else {
        this.listener.onStateChange('error', err.message || 'Signaling error');
        this.listener.onError(err.message || 'Signaling connection error');
      }
    });
  }

  private handleIncomingHostConnection(conn: DataConnection): void {
    let accepted = false;

    const handshakeTimeout = window.setTimeout(() => {
      if (!accepted) {
        try {
          conn.close();
        } catch {
          // ignore
        }
      }
    }, 8000);

    conn.on('data', (raw) => {
      const msg = raw as NetworkMessage;
      if (!msg || typeof msg !== 'object' || !('type' in msg)) return;

      if (!accepted) {
        if (msg.type !== 'HELLO') return;
        window.clearTimeout(handshakeTimeout);

        // Enforce 2-player maximum: only 1 guest session allowed per room
        if (
          this.boundGuestSessionId &&
          this.boundGuestSessionId !== msg.sessionId &&
          this.activeConn?.open
        ) {
          try {
            conn.send({
              type: 'REJECT',
              code: 'ROOM_FULL',
              message: 'This match already has two players connected.',
            } satisfies NetworkMessage);
          } catch {
            // ignore
          }
          window.setTimeout(() => conn.close(), 150);
          return;
        }

        if (this.boundGuestSessionId && this.boundGuestSessionId !== msg.sessionId) {
          // Even if previous guest disconnected mid-game, prevent random third party hijack
          // unless they are reconnecting with the bound sessionId
          try {
            conn.send({
              type: 'REJECT',
              code: 'ROOM_FULL',
              message: 'Room slot is reserved for the active opponent.',
            } satisfies NetworkMessage);
          } catch {
            // ignore
          }
          window.setTimeout(() => conn.close(), 150);
          return;
        }

        accepted = true;
        this.boundGuestSessionId = msg.sessionId;
        this.clearRoomExpiryTimer();

        if (this.activeConn && this.activeConn !== conn) {
          try {
            this.activeConn.close();
          } catch {
            // ignore
          }
        }
        this.activeConn = conn;
        this.attachChannelLifecycle(conn);
        this.listener.onStateChange('connected', 'Opponent connected');
        this.listener.onGuestConnected?.(conn, msg);
        return;
      }

      this.handleChannelMessage(msg);
    });

    conn.on('error', (err) => {
      if (conn === this.activeConn && !this.destroyed) {
        this.listener.onError(err.message || 'Peer channel error');
      }
    });
  }

  public joinRoom(
    rawRoomCode: string,
    playerName: string,
    knownMoveCount = 0,
    settings?: UserSettings
  ): void {
    const code = normalizeRoomCode(rawRoomCode);
    if (!isValidRoomCode(code)) {
      this.listener.onStateChange('error', 'Invalid room code format.');
      this.listener.onError('Room code must be 6 valid characters.');
      return;
    }

    this.cleanup();
    this.destroyed = false;
    this.role = 'guest';
    this.roomCode = code;

    this.listener.onStateChange('connecting', 'Connecting to signaling service...');

    const peer = new Peer({
      debug: 1,
      config: {
        iceServers: buildIceServers(settings),
      },
    });
    this.peer = peer;

    this.connectTimeout = window.setTimeout(() => {
      if (!this.activeConn?.open && !this.destroyed) {
        this.listener.onStateChange('error', 'Connection timed out.');
        this.listener.onError(
          'Could not establish WebRTC connection. The room may not exist, or a restrictive NAT/firewall may require a TURN relay in Settings.'
        );
      }
    }, 15000);

    peer.on('open', () => {
      if (this.destroyed) return;
      this.listener.onStateChange('connecting', `Dialing room ${code}...`);

      const conn = peer.connect(`${PEER_PREFIX}${code}`, {
        reliable: true,
        serialization: 'json',
      });
      this.activeConn = conn;

      conn.on('open', () => {
        if (this.destroyed) return;
        this.clearConnectTimeout();
        this.attachChannelLifecycle(conn);
        this.send({
          type: 'HELLO',
          sessionId: this.sessionId,
          playerName,
          roomCode: code,
          knownMoveCount,
        });
      });

      conn.on('data', (raw) => {
        const msg = raw as NetworkMessage;
        if (!msg || typeof msg !== 'object' || !('type' in msg)) return;
        if (msg.type === 'REJECT') {
          this.clearConnectTimeout();
          this.listener.onStateChange('error', msg.message);
          this.listener.onError(msg.message);
          this.cleanup();
          return;
        }
        if (msg.type === 'WELCOME') {
          this.listener.onStateChange('connected', 'Connected to match');
        }
        this.handleChannelMessage(msg);
      });

      conn.on('error', (err) => {
        if (this.destroyed) return;
        this.clearConnectTimeout();
        this.listener.onStateChange('error', err.message || 'Connection failed');
        this.listener.onError(err.message || 'DataChannel connection failed');
      });
    });

    peer.on('error', (err) => {
      if (this.destroyed) return;
      this.clearConnectTimeout();
      const errType = (err as { type?: string }).type ?? '';
      if (errType === 'peer-unavailable') {
        const msg = `Room "${code}" was not found or has expired.`;
        this.listener.onStateChange('error', msg);
        this.listener.onError(msg);
      } else {
        this.listener.onStateChange('error', err.message || 'Network error');
        this.listener.onError(err.message || 'Failed to connect to signaling server');
      }
    });
  }

  public reconnectGuest(playerName: string, knownMoveCount: number, settings?: UserSettings): void {
    if (!this.roomCode) return;
    this.joinRoom(this.roomCode, playerName, knownMoveCount, settings);
  }

  private attachChannelLifecycle(conn: DataConnection): void {
    this.startHeartbeat();

    conn.on('close', () => {
      if (this.destroyed) return;
      if (this.activeConn === conn) {
        this.stopHeartbeat();
        this.listener.onStateChange('reconnecting', 'Connection interrupted. Waiting to reconnect...');
      }
    });
  }

  private handleChannelMessage(msg: NetworkMessage): void {
    if (msg.type === 'PING') {
      this.send({ type: 'PONG', t0: msg.t0, t1: Date.now() });
      return;
    }
    if (msg.type === 'PONG') {
      const rtt = Math.max(0, Date.now() - msg.t0);
      this.listener.onRttUpdate?.(rtt);
      return;
    }
    this.listener.onMessage(msg);
  }

  public send(msg: NetworkMessage): boolean {
    if (!this.activeConn || !this.activeConn.open) {
      return false;
    }
    try {
      this.activeConn.send(msg);
      return true;
    } catch {
      return false;
    }
  }

  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.pingTimer = window.setInterval(() => {
      if (this.activeConn?.open) {
        this.send({ type: 'PING', t0: Date.now() });
      }
    }, 4000);
  }

  private stopHeartbeat(): void {
    if (this.pingTimer !== null) {
      window.clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  private clearConnectTimeout(): void {
    if (this.connectTimeout !== null) {
      window.clearTimeout(this.connectTimeout);
      this.connectTimeout = null;
    }
  }

  private startRoomExpiryTimer(): void {
    this.clearRoomExpiryTimer();
    this.roomExpiryTimer = window.setTimeout(() => {
      if (!this.activeConn?.open && !this.destroyed) {
        this.listener.onStateChange('error', 'Room expired after 30 minutes of inactivity.');
        this.listener.onError('Room expired because no opponent joined within 30 minutes.');
        this.cleanup();
      }
    }, ROOM_TTL_MS);
  }

  private clearRoomExpiryTimer(): void {
    if (this.roomExpiryTimer !== null) {
      window.clearTimeout(this.roomExpiryTimer);
      this.roomExpiryTimer = null;
    }
  }

  public cleanup(): void {
    this.destroyed = true;
    this.stopHeartbeat();
    this.clearConnectTimeout();
    this.clearRoomExpiryTimer();

    if (this.activeConn) {
      try {
        this.activeConn.close();
      } catch {
        // ignore
      }
      this.activeConn = null;
    }
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch {
        // ignore
      }
      this.peer = null;
    }
  }
}
