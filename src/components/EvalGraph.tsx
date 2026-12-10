import React from 'react';
import type { MoveRecord } from '../types/chess';
import { evalToWhiteCp } from '../utils/chessHelpers';

interface EvalGraphProps {
  moves: MoveRecord[];
  activePly: number;
  onSelectPly: (ply: number) => void;
}

export const EvalGraph: React.FC<EvalGraphProps> = ({
  moves,
  activePly,
  onSelectPly,
}) => {
  const width = 560;
  const height = 110;
  const midY = height / 2;

  const points = moves.map((m, idx) => {
    const cp = m.evalAfter ? evalToWhiteCp(m.evalAfter) : 0;
    const clamped = Math.max(-800, Math.min(800, cp));
    const norm = clamped / 800; // -1 .. +1
    const y = midY - norm * (midY - 8);
    const x = moves.length <= 1 ? width / 2 : (idx / (moves.length - 1)) * width;
    return { x, y, idx };
  });

  if (points.length === 0) {
    return (
      <div className="flex h-24 items-center justify-center rounded-lg border border-slate-800 bg-slate-950/60 text-xs text-slate-500">
        No move data to graph.
      </div>
    );
  }

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${midY} L ${points[0].x.toFixed(1)} ${midY} Z`;

  const activePoint = points[Math.max(0, Math.min(points.length - 1, activePly))];

  return (
    <div className="rounded-lg border border-slate-800/80 bg-slate-950/75 p-2">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-24 w-full cursor-pointer overflow-visible"
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const relX = (e.clientX - rect.left) / rect.width;
          const idx = Math.round(relX * (points.length - 1));
          onSelectPly(Math.max(0, Math.min(points.length - 1, idx)));
        }}
      >
        {/* Center line (0.00 eval) */}
        <line
          x1={0}
          y1={midY}
          x2={width}
          y2={midY}
          stroke="rgba(148, 163, 184, 0.25)"
          strokeDasharray="4 4"
        />

        <defs>
          <linearGradient id="evalFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.45" />
            <stop offset="50%" stopColor="#06b6d4" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.45" />
          </linearGradient>
        </defs>

        <path d={areaPath} fill="url(#evalFill)" />
        <path
          d={linePath}
          fill="none"
          stroke="#34d399"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {activePoint && (
          <>
            <line
              x1={activePoint.x}
              y1={0}
              x2={activePoint.x}
              y2={height}
              stroke="rgba(34, 211, 238, 0.5)"
              strokeWidth="1.2"
            />
            <circle
              cx={activePoint.x}
              cy={activePoint.y}
              r="4.2"
              fill="#22d3ee"
              stroke="#04060a"
              strokeWidth="1.5"
            />
          </>
        )}
      </svg>
    </div>
  );
};
