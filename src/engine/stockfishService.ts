import type { EvalScore } from '../types/chess';

interface PendingSearch {
  fen: string;
  depth: number;
  sideToMove: 'w' | 'b';
  latestEval: EvalScore;
  onUpdate?: (ev: EvalScore) => void;
  resolve: (ev: EvalScore) => void;
  reject: (err: Error) => void;
  cancelled: boolean;
}

class StockfishService {
  private worker: Worker | null = null;
  private ready = false;
  private initPromise: Promise<void> | null = null;
  private activeSearch: PendingSearch | null = null;
  private queuedSearch: PendingSearch | null = null;
  private awaitingBestMoveToStartNext = false;

  public async init(): Promise<void> {
    if (this.ready && this.worker) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = new Promise<void>((resolve, reject) => {
      try {
        const base = import.meta.env.BASE_URL || './';
        const normalizedBase = base.endsWith('/') ? base : `${base}/`;
        const workerUrl = `${normalizedBase}stockfish/stockfish-19-lite-single.js`;
        const worker = new Worker(workerUrl);
        this.worker = worker;

        let uciOk = false;
        const timeout = window.setTimeout(() => {
          if (!this.ready) {
            reject(new Error('Stockfish worker initialization timed out'));
          }
        }, 12000);

        worker.onmessage = (event: MessageEvent<string>) => {
          const line = typeof event.data === 'string' ? event.data.trim() : '';
          if (!line) return;

          if (!uciOk && line === 'uciok') {
            uciOk = true;
            worker.postMessage('isready');
            return;
          }

          if (!this.ready && line === 'readyok') {
            this.ready = true;
            window.clearTimeout(timeout);
            resolve();
            return;
          }

          this.handleUciLine(line);
        };

        worker.onerror = (err) => {
          window.clearTimeout(timeout);
          this.ready = false;
          this.initPromise = null;
          reject(new Error(err.message || 'Stockfish Web Worker error'));
        };

        worker.postMessage('uci');
      } catch (err) {
        this.initPromise = null;
        reject(err instanceof Error ? err : new Error('Failed to spawn Stockfish worker'));
      }
    });

    return this.initPromise;
  }

  private handleUciLine(line: string): void {
    const search = this.activeSearch;

    if (line.startsWith('info ') && search && !search.cancelled) {
      const depthMatch = /\bdepth (\d+)/.exec(line);
      const cpMatch = /\bscore cp (-?\d+)/.exec(line);
      const mateMatch = /\bscore mate (-?\d+)/.exec(line);
      const pvMatch = /\bpv (.+)$/.exec(line);

      if (depthMatch && (cpMatch || mateMatch)) {
        const depth = Number(depthMatch[1]);
        const sign = search.sideToMove === 'b' ? -1 : 1;
        const cp = cpMatch ? Number(cpMatch[1]) * sign : null;
        const mate = mateMatch ? Number(mateMatch[1]) * sign : null;
        const pv = pvMatch ? pvMatch[1].trim().split(/\s+/) : [];

        search.latestEval = {
          cp,
          mate,
          depth,
          bestMoveUci: pv[0] ?? search.latestEval.bestMoveUci,
          pv,
        };
        search.onUpdate?.(search.latestEval);
      }
      return;
    }

    if (line.startsWith('bestmove ')) {
      const parts = line.split(/\s+/);
      const bestMove = parts[1] && parts[1] !== '(none)' ? parts[1] : null;
      this.awaitingBestMoveToStartNext = false;

      if (search) {
        if (!search.cancelled) {
          if (bestMove) {
            search.latestEval = {
              ...search.latestEval,
              bestMoveUci: bestMove,
            };
          }
          search.resolve(search.latestEval);
        } else {
          search.resolve(search.latestEval);
        }
        this.activeSearch = null;
      }

      if (this.queuedSearch) {
        const next = this.queuedSearch;
        this.queuedSearch = null;
        this.dispatchSearch(next);
      }
    }
  }

  public async evaluatePosition(
    fen: string,
    depth = 14,
    onUpdate?: (ev: EvalScore) => void
  ): Promise<EvalScore> {
    await this.init();
    const parts = fen.split(' ');
    const sideToMove: 'w' | 'b' = parts[1] === 'b' ? 'b' : 'w';

    return new Promise<EvalScore>((resolve, reject) => {
      const pending: PendingSearch = {
        fen,
        depth: Math.max(4, Math.min(20, depth)),
        sideToMove,
        latestEval: {
          cp: 0,
          mate: null,
          depth: 0,
          bestMoveUci: null,
          pv: [],
        },
        onUpdate,
        resolve,
        reject,
        cancelled: false,
      };

      if (this.activeSearch) {
        this.activeSearch.cancelled = true;
        if (this.queuedSearch) {
          this.queuedSearch.cancelled = true;
          this.queuedSearch.resolve(this.queuedSearch.latestEval);
        }
        this.queuedSearch = pending;
        if (!this.awaitingBestMoveToStartNext) {
          this.awaitingBestMoveToStartNext = true;
          this.worker?.postMessage('stop');
        }
        return;
      }

      this.dispatchSearch(pending);
    });
  }

  private dispatchSearch(search: PendingSearch): void {
    if (!this.worker || !this.ready) {
      search.reject(new Error('Stockfish worker not ready'));
      return;
    }
    this.activeSearch = search;
    this.worker.postMessage(`position fen ${search.fen}`);
    this.worker.postMessage(`go depth ${search.depth}`);
  }

  public stop(): void {
    if (this.activeSearch) {
      this.activeSearch.cancelled = true;
    }
    if (this.queuedSearch) {
      this.queuedSearch.cancelled = true;
      this.queuedSearch.resolve(this.queuedSearch.latestEval);
      this.queuedSearch = null;
    }
    if (this.worker && this.ready && this.activeSearch && !this.awaitingBestMoveToStartNext) {
      this.awaitingBestMoveToStartNext = true;
      this.worker.postMessage('stop');
    }
  }

  public terminate(): void {
    this.stop();
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    this.ready = false;
    this.initPromise = null;
    this.activeSearch = null;
    this.queuedSearch = null;
  }
}

export const stockfishService = new StockfishService();
