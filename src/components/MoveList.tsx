import React, { useEffect, useRef } from 'react';
import type { MoveClassification, MoveRecord } from '../types/chess';

interface MoveListProps {
  moves: MoveRecord[];
  activePly: number | null; // null means live latest position
  onSelectPly?: (plyIndex: number) => void;
}

const BADGE_STYLE: Partial<Record<MoveClassification, { text: string; cls: string }>> = {
  best: { text: '★', cls: 'text-emerald-300' },
  inaccuracy: { text: '?!', cls: 'text-amber-300' },
  mistake: { text: '?', cls: 'text-orange-400' },
  blunder: { text: '??', cls: 'text-rose-400' },
};

export const MoveList: React.FC<MoveListProps> = React.memo(({
  moves,
  activePly,
  onSelectPly,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (activePly === null && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [moves.length, activePly]);

  const pairs: Array<{ moveNumber: number; white?: MoveRecord; black?: MoveRecord }> = [];
  for (let i = 0; i < moves.length; i += 2) {
    pairs.push({
      moveNumber: Math.floor(i / 2) + 1,
      white: moves[i],
      black: moves[i + 1],
    });
  }

  const currentHighlighted = activePly === null ? moves.length - 1 : activePly;

  return (
    <div
      ref={scrollRef}
      className="max-h-56 min-h-[140px] overflow-y-auto rounded-lg border border-slate-800/80 bg-slate-950/60 p-2 text-xs"
    >
      {pairs.length === 0 ? (
        <div className="flex h-28 items-center justify-center text-slate-500">
          Moves will appear here once play begins.
        </div>
      ) : (
        <div className="space-y-1">
          {pairs.map((pair) => (
            <div
              key={pair.moveNumber}
              className="grid grid-cols-[34px_1fr_1fr] items-center gap-1"
            >
              <span className="font-mono-num px-1 text-slate-500">{pair.moveNumber}.</span>
              {[pair.white, pair.black].map((m, sideIdx) => {
                if (!m) {
                  return <div key={sideIdx} />;
                }
                const isSelected = currentHighlighted === m.index;
                const badge = m.classification ? BADGE_STYLE[m.classification] : undefined;
                return (
                  <button
                    key={m.index}
                    type="button"
                    disabled={!onSelectPly}
                    onClick={() => onSelectPly?.(m.index)}
                    className={`font-mono-num flex items-center justify-between rounded px-2 py-1 text-left transition ${
                      isSelected
                        ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/40'
                        : onSelectPly
                          ? 'text-slate-200 hover:bg-slate-800/80'
                          : 'text-slate-200'
                    }`}
                  >
                    <span>{m.san}</span>
                    {badge && (
                      <span className={`ml-1 text-[10px] font-bold ${badge.cls}`}>
                        {badge.text}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
});
