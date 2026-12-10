import type { BoardThemeId, PieceStyleId, UserSettings } from '../types/chess';

export interface BoardTheme {
  id: BoardThemeId;
  name: string;
  description: string;
  lightSquare: string;
  darkSquare: string;
  boardBorder: string;
  coordLight: string;
  coordDark: string;
  lastMoveLight: string;
  lastMoveDark: string;
  selectedSquare: string;
  legalDot: string;
  legalRing: string;
  glowAccent: string;
}

export const BOARD_THEMES: Record<BoardThemeId, BoardTheme> = {
  'dark-premium': {
    id: 'dark-premium',
    name: 'Dark Premium',
    description: 'Obsidian slate with restrained emerald-cyan energy',
    lightSquare: '#232c3b',
    darkSquare: '#101620',
    boardBorder: 'rgba(16, 185, 129, 0.35)',
    coordLight: '#64748b',
    coordDark: '#94a3b8',
    lastMoveLight: 'rgba(16, 185, 129, 0.34)',
    lastMoveDark: 'rgba(6, 182, 212, 0.30)',
    selectedSquare: 'rgba(16, 185, 129, 0.48)',
    legalDot: 'rgba(52, 211, 153, 0.72)',
    legalRing: 'rgba(34, 211, 238, 0.78)',
    glowAccent: '#10b981',
  },
  emerald: {
    id: 'emerald',
    name: 'Emerald',
    description: 'Deep jade tournament board with luminous rim',
    lightSquare: '#28453e',
    darkSquare: '#0f221e',
    boardBorder: 'rgba(52, 211, 153, 0.42)',
    coordLight: '#6ee7b7',
    coordDark: '#a7f3d0',
    lastMoveLight: 'rgba(52, 211, 153, 0.36)',
    lastMoveDark: 'rgba(16, 185, 129, 0.38)',
    selectedSquare: 'rgba(34, 211, 238, 0.45)',
    legalDot: 'rgba(110, 231, 183, 0.78)',
    legalRing: 'rgba(167, 243, 208, 0.85)',
    glowAccent: '#34d399',
  },
  midnight: {
    id: 'midnight',
    name: 'Midnight',
    description: 'Abyssal sapphire squares with electric blue accents',
    lightSquare: '#1e2c48',
    darkSquare: '#0c1426',
    boardBorder: 'rgba(56, 189, 248, 0.4)',
    coordLight: '#7dd3fc',
    coordDark: '#93c5fd',
    lastMoveLight: 'rgba(56, 189, 248, 0.35)',
    lastMoveDark: 'rgba(14, 165, 233, 0.35)',
    selectedSquare: 'rgba(34, 211, 238, 0.48)',
    legalDot: 'rgba(56, 189, 248, 0.78)',
    legalRing: 'rgba(125, 211, 252, 0.85)',
    glowAccent: '#38bdf8',
  },
  classic: {
    id: 'classic',
    name: 'Classic',
    description: 'Timeless muted ivory and forest tournament contrast',
    lightSquare: '#cbd5c0',
    darkSquare: '#476953',
    boardBorder: 'rgba(110, 168, 127, 0.4)',
    coordLight: '#365240',
    coordDark: '#d8e3cf',
    lastMoveLight: 'rgba(16, 185, 129, 0.38)',
    lastMoveDark: 'rgba(52, 211, 153, 0.38)',
    selectedSquare: 'rgba(6, 182, 212, 0.45)',
    legalDot: 'rgba(15, 23, 42, 0.45)',
    legalRing: 'rgba(15, 23, 42, 0.55)',
    glowAccent: '#10b981',
  },
  wooden: {
    id: 'wooden',
    name: 'Wooden',
    description: 'Warm smoked walnut and maple grain tones',
    lightSquare: '#b9936c',
    darkSquare: '#5c3c24',
    boardBorder: 'rgba(217, 164, 102, 0.36)',
    coordLight: '#4a2f1a',
    coordDark: '#e3c7a8',
    lastMoveLight: 'rgba(245, 158, 11, 0.36)',
    lastMoveDark: 'rgba(217, 119, 6, 0.40)',
    selectedSquare: 'rgba(16, 185, 129, 0.42)',
    legalDot: 'rgba(30, 20, 12, 0.45)',
    legalRing: 'rgba(255, 237, 213, 0.72)',
    glowAccent: '#f59e0b',
  },
  marble: {
    id: 'marble',
    name: 'Marble',
    description: 'Cool alabaster stone and deep charcoal veins',
    lightSquare: '#9aa5b1',
    darkSquare: '#28313c',
    boardBorder: 'rgba(148, 163, 184, 0.4)',
    coordLight: '#1e293b',
    coordDark: '#cbd5e1',
    lastMoveLight: 'rgba(6, 182, 212, 0.36)',
    lastMoveDark: 'rgba(16, 185, 129, 0.36)',
    selectedSquare: 'rgba(56, 189, 248, 0.45)',
    legalDot: 'rgba(6, 182, 212, 0.72)',
    legalRing: 'rgba(34, 211, 238, 0.8)',
    glowAccent: '#06b6d4',
  },
  minimal: {
    id: 'minimal',
    name: 'Minimal',
    description: 'Ultra-clean matte monochrome graphite',
    lightSquare: '#343a44',
    darkSquare: '#1a1e24',
    boardBorder: 'rgba(226, 232, 240, 0.22)',
    coordLight: '#94a3b8',
    coordDark: '#94a3b8',
    lastMoveLight: 'rgba(226, 232, 240, 0.22)',
    lastMoveDark: 'rgba(226, 232, 240, 0.20)',
    selectedSquare: 'rgba(16, 185, 129, 0.42)',
    legalDot: 'rgba(226, 232, 240, 0.52)',
    legalRing: 'rgba(226, 232, 240, 0.65)',
    glowAccent: '#94a3b8',
  },
};

export interface PieceStyleInfo {
  id: PieceStyleId;
  name: string;
  description: string;
}

export const PIECE_STYLES: PieceStyleInfo[] = [
  {
    id: 'cinematic',
    name: 'Aether Neo',
    description: 'Crisp modern silhouettes with subtle luminous rim highlights',
  },
  {
    id: 'staunton',
    name: 'Classic Staunton',
    description: 'Traditional tournament proportions with clean contrast',
  },
  {
    id: 'geometric',
    name: 'Geometric Pro',
    description: 'Sharp architectural forms built for rapid pattern recognition',
  },
  {
    id: 'obsidian',
    name: 'Obsidian Line',
    description: 'High-contrast metallic outlines for dark boards',
  },
];

export const DEFAULT_SETTINGS: UserSettings = {
  boardTheme: 'dark-premium',
  pieceStyle: 'cinematic',
  animationsEnabled: true,
  effectsIntensity: 'high',
  captureEffect: 'particles',
  animationSpeed: 'normal',
  soundEnabled: true,
  engineEnabled: false,
  showBestMoveArrow: false,
  engineDepth: 14,
  customTurnServer: '',
  customTurnUsername: '',
  customTurnCredential: '',
};

export const SETTINGS_STORAGE_KEY = 'aether_chess_ui_preferences_v2';

export function loadSavedSettings(): UserSettings {
  try {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) {
      return prefersReduced
        ? { ...DEFAULT_SETTINGS, animationsEnabled: false, effectsIntensity: 'low' }
        : DEFAULT_SETTINGS;
    }
    const parsed = JSON.parse(raw) as Partial<UserSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: UserSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}
