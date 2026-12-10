import React from 'react';
import { ArrowLeft, Cpu, Palette, Sliders, Volume2, Wifi } from 'lucide-react';
import { ChessPieceSvg } from '../engine/pieces';
import { BOARD_THEMES, DEFAULT_SETTINGS, PIECE_STYLES } from '../engine/themes';
import type {
  AnimationSpeed,
  BoardThemeId,
  CaptureEffectType,
  EffectsIntensity,
  UserSettings,
} from '../types/chess';

interface SettingsPageProps {
  settings: UserSettings;
  onChange: (next: UserSettings) => void;
  onBack: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  settings,
  onChange,
  onBack,
}) => {
  const update = <K extends keyof UserSettings>(key: K, value: UserSettings[K]) => {
    onChange({ ...settings, [key]: value });
  };

  return (
    <main className="relative z-10 mx-auto w-full max-w-4xl flex-1 px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>
        <button
          type="button"
          onClick={() => onChange(DEFAULT_SETTINGS)}
          className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:border-emerald-400/50 hover:text-white"
        >
          Reset Defaults
        </button>
      </div>

      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
            Arena &amp; Visual Settings
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Customize board materials, piece geometry, cinematic VFX performance, sound, and Stockfish WASM.
          </p>
        </div>

        {/* Board Themes (7 themes) */}
        <section className="glass-panel space-y-4 rounded-2xl p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
            <Palette className="h-4 w-4" />
            <span>Board Theme</span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(Object.keys(BOARD_THEMES) as BoardThemeId[]).map((id) => {
              const t = BOARD_THEMES[id];
              const active = settings.boardTheme === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => update('boardTheme', id)}
                  className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
                    active
                      ? 'border-emerald-400 bg-emerald-500/15'
                      : 'border-slate-800 bg-slate-900/70 hover:border-slate-600'
                  }`}
                >
                  <div className="mb-2 grid h-8 w-8 grid-cols-2 overflow-hidden rounded border border-white/10">
                    <span style={{ backgroundColor: t.lightSquare }} />
                    <span style={{ backgroundColor: t.darkSquare }} />
                    <span style={{ backgroundColor: t.darkSquare }} />
                    <span style={{ backgroundColor: t.lightSquare }} />
                  </div>
                  <span className="text-xs font-semibold text-white">{t.name}</span>
                  <span className="mt-0.5 line-clamp-2 text-[10px] text-slate-400">
                    {t.description}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Piece Styles (4 styles) */}
        <section className="glass-panel space-y-4 rounded-2xl p-5">
          <div className="text-sm font-semibold text-cyan-300">Piece Style</div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {PIECE_STYLES.map((styleInfo) => {
              const active = settings.pieceStyle === styleInfo.id;
              return (
                <button
                  key={styleInfo.id}
                  type="button"
                  onClick={() => update('pieceStyle', styleInfo.id)}
                  className={`flex flex-col items-center rounded-xl border p-3 text-center transition ${
                    active
                      ? 'border-cyan-400 bg-cyan-500/15'
                      : 'border-slate-800 bg-slate-900/70 hover:border-slate-600'
                  }`}
                >
                  <div className="mb-2 flex items-center gap-2">
                    <div className="h-9 w-9">
                      <ChessPieceSvg piece="n" color="w" style={styleInfo.id} />
                    </div>
                    <div className="h-9 w-9">
                      <ChessPieceSvg piece="q" color="b" style={styleInfo.id} />
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-white">{styleInfo.name}</span>
                  <span className="mt-0.5 text-[10px] text-slate-400">
                    {styleInfo.description}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Cinematic Effects & Audio */}
        <section className="glass-panel space-y-5 rounded-2xl p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
            <Sliders className="h-4 w-4" />
            <span>Animation &amp; Effects Settings</span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {/* Animations ON/OFF */}
            <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
              <div>
                <div className="text-xs font-semibold text-white">Animations &amp; Particles</div>
                <div className="text-[11px] text-slate-400">
                  Energy rings, trails, and floating particles
                </div>
              </div>
              <button
                type="button"
                onClick={() => update('animationsEnabled', !settings.animationsEnabled)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  settings.animationsEnabled
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {settings.animationsEnabled ? 'ON' : 'OFF'}
              </button>
            </div>

            {/* Sound ON/OFF */}
            <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
              <div className="flex items-center gap-2.5">
                <Volume2 className="h-4 w-4 text-cyan-400" />
                <div>
                  <div className="text-xs font-semibold text-white">Sound Effects</div>
                  <div className="text-[11px] text-slate-400">
                    Move, capture, check &amp; match cues
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => update('soundEnabled', !settings.soundEnabled)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  settings.soundEnabled
                    ? 'bg-cyan-500 text-slate-950'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {settings.soundEnabled ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>

          {/* Intensity */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300">Effects Intensity</label>
            <div className="grid grid-cols-3 gap-2">
              {(['low', 'medium', 'high'] as EffectsIntensity[]).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => update('effectsIntensity', lvl)}
                  className={`rounded-xl border py-2 text-xs font-semibold capitalize transition ${
                    settings.effectsIntensity === lvl
                      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                      : 'border-slate-800 bg-slate-900/70 text-slate-400'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          {/* Capture Effect */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300">Capture Effect</label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'particles', label: 'Particles (Disintegration)' },
                  { id: 'shatter', label: 'Shatter' },
                  { id: 'smoke', label: 'Smoke Dissolve' },
                ] as Array<{ id: CaptureEffectType; label: string }>
              ).map((eff) => (
                <button
                  key={eff.id}
                  type="button"
                  onClick={() => update('captureEffect', eff.id)}
                  className={`rounded-xl border py-2 text-xs font-semibold transition ${
                    settings.captureEffect === eff.id
                      ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                      : 'border-slate-800 bg-slate-900/70 text-slate-400'
                  }`}
                >
                  {eff.label}
                </button>
              ))}
            </div>
          </div>

          {/* Animation Speed */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300">Animation Speed</label>
            <div className="grid grid-cols-3 gap-2">
              {(['slow', 'normal', 'fast'] as AnimationSpeed[]).map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => update('animationSpeed', spd)}
                  className={`rounded-xl border py-2 text-xs font-semibold capitalize transition ${
                    settings.animationSpeed === spd
                      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                      : 'border-slate-800 bg-slate-900/70 text-slate-400'
                  }`}
                >
                  {spd}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Engine & Optional TURN Relay */}
        <section className="glass-panel grid gap-5 rounded-2xl p-5 sm:grid-cols-2">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-cyan-300">
              <Cpu className="h-4 w-4" />
              <span>Stockfish Engine</span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 p-3">
              <span className="text-xs text-slate-200">Live Evaluation</span>
              <button
                type="button"
                onClick={() => update('engineEnabled', !settings.engineEnabled)}
                className={`rounded-lg px-3 py-1 text-xs font-bold ${
                  settings.engineEnabled
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {settings.engineEnabled ? 'ON' : 'OFF'}
              </button>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 p-3">
              <div>
                <div className="text-xs text-slate-200">Best Move Arrow</div>
                <div className="text-[10px] text-slate-400">Local analysis board only</div>
              </div>
              <button
                type="button"
                onClick={() => update('showBestMoveArrow', !settings.showBestMoveArrow)}
                className={`rounded-lg px-3 py-1 text-xs font-bold ${
                  settings.showBestMoveArrow
                    ? 'bg-cyan-500 text-slate-950'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {settings.showBestMoveArrow ? 'ON' : 'OFF'}
              </button>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-slate-300">
                <span>Search Depth</span>
                <span className="font-mono-num text-cyan-300">{settings.engineDepth}</span>
              </div>
              <input
                type="range"
                min={8}
                max={18}
                value={settings.engineDepth}
                onChange={(e) => update('engineDepth', Number(e.target.value))}
                className="w-full accent-emerald-400"
              />
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
              <Wifi className="h-4 w-4" />
              <span>Optional Custom TURN Relay</span>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-400">
              STUN handles most home/mobile networks. Symmetric NATs or strict corporate
              firewalls may require a TURN relay.
            </p>
            <input
              type="text"
              placeholder="turn:relay.example.com:3478"
              value={settings.customTurnServer}
              onChange={(e) => update('customTurnServer', e.target.value)}
              className="w-full rounded-lg border border-slate-800 bg-slate-950/75 px-3 py-1.5 text-xs text-white outline-none focus:border-emerald-400"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Username"
                value={settings.customTurnUsername}
                onChange={(e) => update('customTurnUsername', e.target.value)}
                className="w-full rounded-lg border border-slate-800 bg-slate-950/75 px-3 py-1.5 text-xs text-white outline-none focus:border-emerald-400"
              />
              <input
                type="password"
                placeholder="Credential"
                value={settings.customTurnCredential}
                onChange={(e) => update('customTurnCredential', e.target.value)}
                className="w-full rounded-lg border border-slate-800 bg-slate-950/75 px-3 py-1.5 text-xs text-white outline-none focus:border-emerald-400"
              />
            </div>
          </div>
        </section>
      </div>
    </main>
  );
};
