import React from 'react';
import type { PieceColor, PieceStyleId, PieceType } from '../types/chess';

interface ChessPieceProps {
  piece: PieceType;
  color: PieceColor;
  style?: PieceStyleId;
  className?: string;
}

interface Palette {
  fill: string;
  fillSecondary: string;
  stroke: string;
  detail: string;
  glow: string;
}

function getPalette(color: PieceColor, style: PieceStyleId): Palette {
  if (style === 'obsidian') {
    return color === 'w'
      ? {
          fill: '#e2f8f5',
          fillSecondary: '#a7f3d0',
          stroke: '#0f172a',
          detail: '#065f46',
          glow: 'rgba(167, 243, 208, 0.35)',
        }
      : {
          fill: '#0b111c',
          fillSecondary: '#162233',
          stroke: '#38bdf8',
          detail: '#22d3ee',
          glow: 'rgba(56, 189, 248, 0.3)',
        };
  }

  if (style === 'geometric') {
    return color === 'w'
      ? {
          fill: '#f8fafc',
          fillSecondary: '#cbd5e1',
          stroke: '#0f172a',
          detail: '#334155',
          glow: 'rgba(255, 255, 255, 0.16)',
        }
      : {
          fill: '#111827',
          fillSecondary: '#1f2937',
          stroke: '#94a3b8',
          detail: '#64748b',
          glow: 'rgba(0, 0, 0, 0.45)',
        };
  }

  if (style === 'staunton') {
    return color === 'w'
      ? {
          fill: '#f5f0e6',
          fillSecondary: '#d8ceb8',
          stroke: '#1e1b18',
          detail: '#3f3830',
          glow: 'rgba(245, 240, 230, 0.15)',
        }
      : {
          fill: '#1b1d24',
          fillSecondary: '#2d313d',
          stroke: '#cbd5e1',
          detail: '#94a3b8',
          glow: 'rgba(0, 0, 0, 0.5)',
        };
  }

  // Default: 'cinematic' (Aether Neo)
  return color === 'w'
    ? {
        fill: '#f1f5f9',
        fillSecondary: '#cbd5e1',
        stroke: '#0f172a',
        detail: '#0f766e',
        glow: 'rgba(167, 243, 208, 0.25)',
      }
    : {
        fill: '#0c121d',
        fillSecondary: '#1e293b',
        stroke: '#6ee7b7',
        detail: '#34d399',
        glow: 'rgba(16, 185, 129, 0.28)',
      };
}

export const ChessPieceSvg: React.FC<ChessPieceProps> = ({
  piece,
  color,
  style = 'cinematic',
  className = 'w-full h-full',
}) => {
  const pal = getPalette(color, style);
  const strokeW = style === 'obsidian' ? 2.1 : 1.75;
  const uid = `${color}-${piece}-${style}`;

  if (style === 'geometric') {
    return (
      <svg
        viewBox="0 0 45 45"
        className={className}
        style={{ filter: `drop-shadow(0 3px 5px ${pal.glow})` }}
        aria-hidden="true"
      >
        <g
          fill={pal.fill}
          stroke={pal.stroke}
          strokeWidth={strokeW}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {piece === 'p' && (
            <>
              <circle cx="22.5" cy="14" r="5.5" />
              <polygon points="16,22 29,22 33,37 12,37" />
              <rect x="10" y="37" width="25" height="3.5" rx="1" fill={pal.fillSecondary} />
            </>
          )}
          {piece === 'r' && (
            <>
              <polygon points="12,10 16,10 16,14 20.5,14 20.5,10 24.5,10 24.5,14 29,14 29,10 33,10 33,18 12,18" />
              <polygon points="15,18 30,18 32,37 13,37" />
              <rect x="10" y="37" width="25" height="3.5" rx="1" fill={pal.fillSecondary} />
            </>
          )}
          {piece === 'n' && (
            <>
              <polygon points="13,37 16,22 12,18 20,10 28,11 33,20 26,23 31,37" />
              <circle cx="20.5" cy="15.5" r="1.4" fill={pal.detail} stroke="none" />
              <rect x="10" y="37" width="25" height="3.5" rx="1" fill={pal.fillSecondary} />
            </>
          )}
          {piece === 'b' && (
            <>
              <circle cx="22.5" cy="8.5" r="2.2" />
              <polygon points="22.5,11 30,22 27,37 18,37 15,22" />
              <line x1="19" y1="21" x2="26" y2="27" stroke={pal.detail} strokeWidth="2" />
              <rect x="10" y="37" width="25" height="3.5" rx="1" fill={pal.fillSecondary} />
            </>
          )}
          {piece === 'q' && (
            <>
              <polygon points="9,15 16,23 22.5,11 29,23 36,15 32,37 13,37" />
              <circle cx="9" cy="13" r="2" fill={pal.detail} />
              <circle cx="22.5" cy="9" r="2.2" fill={pal.detail} />
              <circle cx="36" cy="13" r="2" fill={pal.detail} />
              <rect x="10" y="37" width="25" height="3.5" rx="1" fill={pal.fillSecondary} />
            </>
          )}
          {piece === 'k' && (
            <>
              <line x1="22.5" y1="6" x2="22.5" y2="14" stroke={pal.detail} strokeWidth="2.4" />
              <line x1="18.5" y1="9.5" x2="26.5" y2="9.5" stroke={pal.detail} strokeWidth="2.4" />
              <polygon points="12,18 22.5,14 33,18 30,37 15,37" />
              <rect x="10" y="37" width="25" height="3.5" rx="1" fill={pal.fillSecondary} />
            </>
          )}
        </g>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 45 45"
      className={className}
      style={{ filter: `drop-shadow(0 4px 7px ${pal.glow})` }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`grad-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={pal.fill} />
          <stop offset="100%" stopColor={pal.fillSecondary} />
        </linearGradient>
      </defs>

      <g
        fill={`url(#grad-${uid})`}
        stroke={pal.stroke}
        strokeWidth={strokeW}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {piece === 'p' && (
          <path d="M 22.5,9 C 19.5,9 17.5,11.2 17.5,14 C 17.5,15.8 18.4,17.4 19.8,18.2 C 17.2,19.7 15.5,22.5 15.5,25.5 C 15.5,27.5 16.4,29.3 17.8,30.5 C 14.5,32 12,35.2 12,38.8 L 33,38.8 C 33,35.2 30.5,32 27.2,30.5 C 28.6,29.3 29.5,27.5 29.5,25.5 C 29.5,22.5 27.8,19.7 25.2,18.2 C 26.6,17.4 27.5,15.8 27.5,14 C 27.5,11.2 25.5,9 22.5,9 z" />
        )}

        {piece === 'r' && (
          <>
            <path d="M 9,39 L 36,39 L 36,36 L 9,36 L 9,39 z" />
            <path d="M 12,36 L 12,32 L 33,32 L 33,36 L 12,36 z" />
            <path d="M 11,14 L 11,9 L 15,9 L 15,11 L 20,11 L 20,9 L 25,9 L 25,11 L 30,11 L 30,9 L 34,9 L 34,14" />
            <path d="M 34,14 L 31,17 L 14,17 L 11,14" />
            <path d="M 31,17 L 31,29.5 L 14,29.5 L 14,17" />
            <path d="M 31,29.5 L 32.5,32 L 12.5,32 L 14,29.5" />
            <path d="M 11,14 L 34,14" fill="none" stroke={pal.detail} strokeWidth="1.2" />
          </>
        )}

        {piece === 'n' && (
          <>
            <path d="M 22,10 C 32.5,11 38.5,18 38,39 L 15,39 C 15,30 25,32.5 23,18" />
            <path d="M 24,18 C 24.38,20.91 18.45,25.37 16,27 C 13,29 13.18,31.34 11,31 C 9.958,30.06 12.41,27.96 11,28 C 10,28 11.19,29.23 10,30 C 9,30 5.997,31 6,26 C 6,24 12,14 12,14 C 12,14 13.89,12.1 14,10.5 C 13.27,9.506 13.5,8.5 13.5,7.5 C 14.5,6.5 16.5,10 16.5,10 L 18.5,10 C 18.5,10 19.28,8.008 21,7 C 22,7 22,10 22,10" />
            <circle cx="15" cy="15.5" r="1.2" fill={pal.detail} stroke="none" />
            <path
              d="M 9.5,25.5 A 0.6,0.6 0 1 1 8.5,25.5"
              fill={pal.detail}
              stroke="none"
            />
            <path d="M 12,39 L 38,39" stroke={pal.detail} strokeWidth="1.4" />
          </>
        )}

        {piece === 'b' && (
          <>
            <path d="M 9,36 C 12.39,35.03 19.11,36.43 22.5,34 C 25.89,36.43 32.61,35.03 36,36 C 36,36 37.65,36.54 39,38 C 38.32,38.97 37.35,38.99 36,38.5 C 32.61,37.53 25.89,38.96 22.5,37.5 C 19.11,38.96 12.39,37.53 9,38.5 C 7.646,38.99 6.677,38.97 6,38 C 7.354,36.06 9,36 9,36 z" />
            <path d="M 15,32 C 17.5,34.5 27.5,34.5 30,32 C 30.5,30.5 30,30 30,30 C 30,27.5 27.5,26 27.5,26 C 33,24.5 33.5,14.5 22.5,10.5 C 11.5,14.5 12,24.5 17.5,26 C 17.5,26 15,27.5 15,30 C 15,30 14.5,30.5 15,32 z" />
            <circle cx="22.5" cy="8" r="2.5" />
            <path
              d="M 17.5,26 L 27.5,26 M 15,30 L 30,30 M 22.5,15.5 L 22.5,20.5 M 20,18 L 25,18"
              fill="none"
              stroke={pal.detail}
              strokeWidth="1.4"
            />
          </>
        )}

        {piece === 'q' && (
          <>
            <circle cx="6" cy="12" r="2.3" />
            <circle cx="14" cy="9" r="2.3" />
            <circle cx="22.5" cy="8" r="2.3" />
            <circle cx="31" cy="9" r="2.3" />
            <circle cx="39" cy="12" r="2.3" />
            <path d="M 9,26 C 17.5,24.5 30,24.5 36,26 L 38.5,13.5 L 31,25 L 30.7,10.9 L 25.5,24.5 L 22.5,10 L 19.5,24.5 L 14.3,10.9 L 14,25 L 6.5,13.5 L 9,26 z" />
            <path d="M 9,26 C 9,28 10.5,28 11.5,30 C 12.5,31.5 12.5,31 12,33.5 C 10.5,34.5 10.5,36 10.5,36 C 9,37.5 11,38.5 11,38.5 C 17.5,39.5 27.5,39.5 34,38.5 C 34,38.5 35.5,37.5 34,36 C 34,36 34.5,34.5 33,33.5 C 32.5,31 32.5,31.5 33.5,30 C 34.5,28 36,28 36,26 C 27.5,24.5 17.5,24.5 9,26 z" />
            <path
              d="M 11.5,30 C 15,29 30,29 33.5,30 M 12,33.5 C 18,32.5 27,32.5 33,33.5"
              fill="none"
              stroke={pal.detail}
              strokeWidth="1.25"
            />
          </>
        )}

        {piece === 'k' && (
          <>
            <path d="M 22.5,11.63 L 22.5,6" stroke={pal.detail} strokeWidth="2.1" />
            <path d="M 20,8 L 25,8" stroke={pal.detail} strokeWidth="2.1" />
            <path d="M 22.5,25 C 22.5,25 27,17.5 25.5,14.5 C 25.5,14.5 24.5,12 22.5,12 C 20.5,12 19.5,14.5 19.5,14.5 C 18,17.5 22.5,25 22.5,25" />
            <path d="M 11.5,37 C 17,40.5 27,40.5 32.5,37 L 32.5,30 C 32.5,30 41.5,25.5 38.5,19.5 C 34.5,13 25,16 22.5,23.5 L 22.5,27 L 22.5,23.5 C 19,16 9.5,13 6.5,19.5 C 3.5,25.5 11.5,29.5 11.5,29.5 L 11.5,37 z" />
            <path
              d="M 11.5,30 C 17,27 27,27 32.5,30 M 11.5,33.5 C 17,30.5 27,30.5 32.5,33.5 M 11.5,37 C 17,34 27,34 32.5,37"
              fill="none"
              stroke={pal.detail}
              strokeWidth="1.25"
            />
          </>
        )}
      </g>
    </svg>
  );
};
