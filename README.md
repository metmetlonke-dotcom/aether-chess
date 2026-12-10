# AETHER CHESS — Cinematic Online Chess Platform

A real-time peer-to-peer online chess application built with React, Vite, TypeScript, Tailwind CSS, `chess.js`, Stockfish 19 WebAssembly, WebRTC DataChannels (`peerjs`), and GPU-friendly Canvas VFX.

## Key Features

- **Real-Time Peer-to-Peer Multiplayer**: Create a 6-character room code, share an invite link, and play live across separate devices via WebRTC DataChannels (`peerjs` + STUN, with optional custom TURN configuration).
- **Complete FIDE Chess Rules**: Powered by `chess.js` — legal move validation, castling, en passant, promotion selection modal, check, checkmate, stalemate, threefold repetition, fifty-move rule, insufficient material, draw offers, resignation, and rematch flow.
- **Timestamp-Synchronized Chess Clocks**: Configurable time controls (1, 3, 5, 10, 15, 30 min) and increments (0, 2, 5, 10 sec) tracked with monotonic elapsed timestamps and move synchronization.
- **Stockfish 19 WASM Web Worker**: Single-threaded lite WASM engine (`stockfish-19-lite-single.js` + `.wasm`) runs cleanly inside a Web Worker on static hosts (including GitHub Pages) without requiring COOP/COEP headers. Provides live evaluation, best-move hints, mate scores, and post-game accuracy/blunder analysis.
- **Cinematic Visual Effects**:
  - Floating luminous ambient particle field with subtle parallax depth.
  - Canvas-based energy rings, movement trails, square illumination, check alerts, and checkmate shockwaves.
  - Selectable capture effects: **Particles (Disintegration)**, **Shatter**, and **Smoke Dissolve**.
  - Intensity (Low / Medium / High), speed (Slow / Normal / Fast), reduced-motion detection, and full ON/OFF toggle.
- **7 Board Themes & 4 Piece Styles**: Dark Premium, Emerald, Midnight, Classic, Wooden, Marble, Minimal + Aether Neo, Classic Staunton, Geometric Pro, Obsidian Line.
- **Session-Only Privacy**: No user accounts, no backend database, and **no permanent game history** — move history exists only during the active match and its immediate Game Review (with optional PGN export).

## Local Development

```bash
npm install
npm run dev
```

Run tests, linter, and production build:

```bash
npm test
npm run lint
npm run build
```

## Free Deployment on GitHub Pages

The app is pre-configured with `base: './'` in `vite.config.ts` and deployed to the `gh-pages` branch.

To rebuild and redeploy updates to GitHub Pages:

```bash
npm run build
```

Then push the `dist/` folder to the `gh-pages` branch (with a `.nojekyll` file inside `dist/`) and ensure **Settings → Pages → Source** is set to **Deploy from a branch → `gh-pages` / `(root)`**.

## WebRTC Connectivity: STUN vs. TURN

- **Signaling**: Room discovery and SDP/ICE handshake use the free public PeerJS signaling broker (`0.peerjs.com`) so no custom backend server or private API key is required.
- **STUN**: Public Google STUN servers (`stun:stun.l.google.com:19302`, etc.) allow direct peer-to-peer WebRTC connections across most home Wi-Fi and standard mobile networks.
- **When TURN Is Needed**: WebRTC cannot traverse every network using STUN alone. If either player is behind a **symmetric NAT**, strict **corporate/university firewall**, or restrictive **carrier-grade NAT (CGNAT)** that blocks direct UDP peer-to-peer holes, a **TURN relay server** is required to forward encrypted traffic. You can configure a custom TURN server URL, username, and credential inside **Settings → Optional Custom TURN Relay** without modifying code or exposing secrets in the repository.
