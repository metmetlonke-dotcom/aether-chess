import React from 'react';
import type { EvalScore, PieceColor } from '../types/chess';
import { evalToApproxWhitePct, formatEvalDisplay } from '../utils/chessHelpers';

interface EvalBarProps {
  evalScore: EvalScore | null;
  orientation: PieceColor;
  enabled: boolean;
  isAnalyzing: boolean;
}

export const EvalBar: React.FC<EvalBarProps> = React.memo(({
  evalScore,
  orientation,
  enabled,
  isAnalyzing,
}) => {
  const whitePct = enabled ? evalToApproxWhitePct(evalScore) : 50;
  const label = enabled ? formatEvalDisplay(evalScore) : 'OFF';
  const whiteLeads = evalScore
    ? evalScore.mate !== null
      ? evalScore.mate > 0
      : (evalScore.cp ?? 0) >= 0
    : true;

  // Bar height fills from bottom when orientation is white, or top when black
  const fillPct = orientation === 'w' ? whitePct : 100 - whitePct;
  const isWhiteFillBottom = orientation === 'w';

  return (
    <div className="flex flex-col items-center gap-1.5" title="Approximate engine evaluation">
      <div className="relative h-full min-h-[260px] w-6 overflow-hidden rounded-full border border-slate-700/70 bg-slate-950 shadow-inner">
        <div
          className={`absolute left-0 right-0 transition-all duration-500 ease-out ${
            isWhiteFillBottom ? 'bottom-0 bg-slate-100' : 'top-0 bg-slate-100'
          }`}
          style={{
            height: `${isWhiteFillBottom ? fillPct : 100 - fillPct}%`,
            opacity: enabled ? 0.92 : 0.25,
          }}
        />
        {isAnalyzing && enabled && (
          <div className="absolute inset-x-0 top-1 flex justify-center">
            <span className="h-1.5 w-1.5 animate-ping rounded-full bg-cyan-400" />
          </div>
        )}
      </div>
      <span
        className={`font-mono-num text-[11px] font-semibold ${
          !enabled
            ? 'text-slate-500'
            : whiteLeads
              ? 'text-slate-100'
              : 'text-emerald-300'
        }`}
      >
        {label}
      </span>
    </div>
  );
});
