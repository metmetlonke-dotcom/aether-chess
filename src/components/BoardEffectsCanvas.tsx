import React, { useEffect, useRef } from 'react';
import type {
  AnimationSpeed,
  BoardEffectTrigger,
  CaptureEffectType,
  EffectsIntensity,
  PieceColor,
} from '../types/chess';

interface BoardEffectsCanvasProps {
  trigger: BoardEffectTrigger | null;
  orientation: PieceColor;
  animationsEnabled: boolean;
  intensity: EffectsIntensity;
  captureEffect: CaptureEffectType;
  animationSpeed: AnimationSpeed;
}

interface EnergyRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  lineWidth: number;
  color: string;
  innerColor: string;
  age: number;
  duration: number;
  waveAlpha: number;
}

interface EffectParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  age: number;
  duration: number;
  color: string;
  kind: 'spark' | 'shard' | 'smoke';
  rotation: number;
  rotSpeed: number;
}

interface MoveTrail {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  age: number;
  duration: number;
  color: string;
}

interface SquareFlash {
  x: number;
  y: number;
  size: number;
  age: number;
  duration: number;
  color: string;
}

function squareToBoardCoords(
  square: string,
  orientation: PieceColor,
  boardSize: number
): { x: number; y: number; sqSize: number } {
  const file = square.charCodeAt(0) - 97; // 0..7
  const rank = Number(square[1]) - 1; // 0..7
  const sqSize = boardSize / 8;

  const col = orientation === 'w' ? file : 7 - file;
  const row = orientation === 'w' ? 7 - rank : rank;

  return {
    x: (col + 0.5) * sqSize,
    y: (row + 0.5) * sqSize,
    sqSize,
  };
}

export const BoardEffectsCanvas: React.FC<BoardEffectsCanvasProps> = React.memo(({
  trigger,
  orientation,
  animationsEnabled,
  intensity,
  captureEffect,
  animationSpeed,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ringsRef = useRef<EnergyRing[]>([]);
  const particlesRef = useRef<EffectParticle[]>([]);
  const trailsRef = useRef<MoveTrail[]>([]);
  const flashesRef = useRef<SquareFlash[]>([]);
  const lastTriggerIdRef = useRef<number>(-1);
  const runningRef = useRef(false);

  const speedFactor =
    animationSpeed === 'fast' ? 0.72 : animationSpeed === 'slow' ? 1.42 : 1.0;
  const intensityScale =
    intensity === 'low' ? 0.55 : intensity === 'medium' ? 0.85 : 1.15;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const size = Math.max(100, Math.round(rect.width));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(size * dpr);
      canvas.height = Math.floor(size * dpr);
      canvas.style.width = `${size}px`;
      canvas.style.height = `${size}px`;
    };

    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!trigger || !animationsEnabled) return;
    if (trigger.id === lastTriggerIdRef.current) return;
    lastTriggerIdRef.current = trigger.id;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const boardSize = canvas.clientWidth || 480;

    const dest = squareToBoardCoords(trigger.to, orientation, boardSize);
    const sqSize = dest.sqSize;

    // 1. Movement trail (restrained luminous ribbon)
    if (trigger.from) {
      const src = squareToBoardCoords(trigger.from, orientation, boardSize);
      trailsRef.current.push({
        x1: src.x,
        y1: src.y,
        x2: dest.x,
        y2: dest.y,
        age: 0,
        duration: 360 * speedFactor,
        color:
          trigger.kind === 'checkmate' || trigger.kind === 'important'
            ? '#38bdf8'
            : '#10b981',
      });
    }

    // 2. Destination square illumination
    flashesRef.current.push({
      x: dest.x,
      y: dest.y,
      size: sqSize,
      age: 0,
      duration: 420 * speedFactor,
      color:
        trigger.kind === 'check'
          ? 'rgba(239, 68, 68, 0.5)'
          : trigger.kind === 'checkmate'
            ? 'rgba(34, 211, 238, 0.65)'
            : 'rgba(16, 185, 129, 0.42)',
    });

    const isBigMoment =
      trigger.kind === 'checkmate' ||
      trigger.kind === 'important' ||
      trigger.kind === 'promotion' ||
      trigger.kind === 'check' ||
      trigger.kind === 'capture';

    // 3. Energy Rings (contrast: simple moves stay sleek; big moments radiate rings)
    if (trigger.kind === 'move') {
      ringsRef.current.push({
        x: dest.x,
        y: dest.y,
        radius: sqSize * 0.25,
        maxRadius: sqSize * 0.85,
        alpha: 0.45 * intensityScale,
        lineWidth: 1.8,
        color: '#10b981',
        innerColor: '#a7f3d0',
        age: 0,
        duration: 340 * speedFactor,
        waveAlpha: 0.08,
      });
    } else if (trigger.kind === 'capture') {
      ringsRef.current.push({
        x: dest.x,
        y: dest.y,
        radius: sqSize * 0.22,
        maxRadius: sqSize * 1.65,
        alpha: 0.85 * Math.min(1.1, intensityScale),
        lineWidth: 2.6,
        color: '#10b981',
        innerColor: '#e0f2fe',
        age: 0,
        duration: 560 * speedFactor,
        waveAlpha: 0.22,
      });
    } else if (trigger.kind === 'check') {
      ringsRef.current.push({
        x: dest.x,
        y: dest.y,
        radius: sqSize * 0.3,
        maxRadius: sqSize * 2.1,
        alpha: 0.9,
        lineWidth: 3.0,
        color: '#38bdf8',
        innerColor: '#ffffff',
        age: 0,
        duration: 640 * speedFactor,
        waveAlpha: 0.26,
      });
    } else if (trigger.kind === 'promotion' || trigger.kind === 'important') {
      ringsRef.current.push(
        {
          x: dest.x,
          y: dest.y,
          radius: sqSize * 0.2,
          maxRadius: sqSize * 2.5,
          alpha: 0.95,
          lineWidth: 3.4,
          color: '#22d3ee',
          innerColor: '#ffffff',
          age: 0,
          duration: 720 * speedFactor,
          waveAlpha: 0.3,
        },
        {
          x: dest.x,
          y: dest.y,
          radius: sqSize * 0.1,
          maxRadius: sqSize * 1.75,
          alpha: 0.8,
          lineWidth: 2.2,
          color: '#10b981',
          innerColor: '#a7f3d0',
          age: -90,
          duration: 640 * speedFactor,
          waveAlpha: 0.16,
        }
      );
    } else if (trigger.kind === 'checkmate') {
      ringsRef.current.push(
        {
          x: dest.x,
          y: dest.y,
          radius: sqSize * 0.25,
          maxRadius: boardSize * 0.72,
          alpha: 1,
          lineWidth: 4.5,
          color: '#10b981',
          innerColor: '#ffffff',
          age: 0,
          duration: 1150 * speedFactor,
          waveAlpha: 0.36,
        },
        {
          x: dest.x,
          y: dest.y,
          radius: sqSize * 0.15,
          maxRadius: boardSize * 0.54,
          alpha: 0.95,
          lineWidth: 3.0,
          color: '#38bdf8',
          innerColor: '#cffafe',
          age: -130,
          duration: 1000 * speedFactor,
          waveAlpha: 0.24,
        }
      );
    }

    // 4. Particles / Capture Disintegration / Shatter / Smoke Dissolve
    if (isBigMoment) {
      const isCapture = Boolean(trigger.capturedPiece) || trigger.kind === 'capture';
      const baseCount =
        trigger.kind === 'checkmate'
          ? 56
          : trigger.kind === 'important' || trigger.kind === 'promotion'
            ? 38
            : isCapture
              ? 30
              : 18;
      const count = Math.max(8, Math.round(baseCount * intensityScale));

      const palette =
        trigger.kind === 'checkmate'
          ? ['#10b981', '#22d3ee', '#38bdf8', '#f8fafc']
          : trigger.kind === 'check'
            ? ['#38bdf8', '#22d3ee', '#f87171', '#f8fafc']
            : ['#10b981', '#34d399', '#22d3ee', '#e2e8f0'];

      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
        const pKind: EffectParticle['kind'] =
          isCapture && captureEffect === 'shatter'
            ? 'shard'
            : isCapture && captureEffect === 'smoke'
              ? 'smoke'
              : 'spark';

        const speedBase =
          pKind === 'smoke'
            ? 0.6 + Math.random() * 1.4
            : pKind === 'shard'
              ? 1.8 + Math.random() * 3.4
              : 1.4 + Math.random() * 3.1;
        const speed = speedBase * (trigger.kind === 'checkmate' ? 1.4 : 1.0);

        particlesRef.current.push({
          x: dest.x + (Math.random() - 0.5) * sqSize * 0.35,
          y: dest.y + (Math.random() - 0.5) * sqSize * 0.35,
          vx: Math.cos(angle) * speed,
          vy:
            pKind === 'smoke'
              ? Math.sin(angle) * speed * 0.6 - 0.9
              : Math.sin(angle) * speed,
          size:
            pKind === 'smoke'
              ? 5 + Math.random() * 9
              : pKind === 'shard'
                ? 3 + Math.random() * 4.5
                : 1.6 + Math.random() * 2.8,
          alpha: pKind === 'smoke' ? 0.55 : 0.95,
          age: 0,
          duration:
            (pKind === 'smoke' ? 880 : 620) *
            speedFactor *
            (0.75 + Math.random() * 0.5),
          color: palette[Math.floor(Math.random() * palette.length)],
          kind: pKind,
          rotation: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 0.24,
        });
      }
    }

    if (!runningRef.current) {
      startLoop();
    }

    function startLoop() {
      runningRef.current = true;
      let prev = performance.now();

      const tick = (now: number) => {
        const c = canvasRef.current;
        if (!c) {
          runningRef.current = false;
          return;
        }
        const ctx = c.getContext('2d');
        if (!ctx) {
          runningRef.current = false;
          return;
        }

        const dtMs = Math.min(48, now - prev);
        prev = now;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const logicalSize = c.width / dpr;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, logicalSize, logicalSize);

        // Draw Square Flashes
        flashesRef.current = flashesRef.current.filter((f) => {
          f.age += dtMs;
          if (f.age >= f.duration) return false;
          const t = f.age / f.duration;
          const alpha = Math.sin((1 - t) * Math.PI * 0.5);
          ctx.save();
          ctx.globalAlpha = alpha * 0.65;
          ctx.fillStyle = f.color;
          ctx.fillRect(f.x - f.size / 2, f.y - f.size / 2, f.size, f.size);
          ctx.restore();
          return true;
        });

        // Draw Movement Trails
        trailsRef.current = trailsRef.current.filter((tr) => {
          tr.age += dtMs;
          if (tr.age >= tr.duration) return false;
          const t = tr.age / tr.duration;
          const alpha = (1 - t) * 0.72;
          const grad = ctx.createLinearGradient(tr.x1, tr.y1, tr.x2, tr.y2);
          grad.addColorStop(0, 'rgba(16, 185, 129, 0)');
          grad.addColorStop(0.55, `${tr.color}66`);
          grad.addColorStop(1, '#ffffffcc');

          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = grad;
          ctx.lineWidth = Math.max(2, (1 - t) * 7);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(tr.x1, tr.y1);
          ctx.lineTo(tr.x2, tr.y2);
          ctx.stroke();
          ctx.restore();
          return true;
        });

        // Draw Energy Rings
        ringsRef.current = ringsRef.current.filter((ring) => {
          ring.age += dtMs;
          if (ring.age < 0) return true;
          if (ring.age >= ring.duration) return false;
          const progress = ring.age / ring.duration;
          const eased = 1 - Math.pow(1 - progress, 3);
          const currentR = ring.radius + (ring.maxRadius - ring.radius) * eased;
          const alpha = (1 - Math.pow(progress, 1.4)) * ring.alpha;

          ctx.save();

          // Subtle light wave traveling outward
          const waveGrad = ctx.createRadialGradient(
            ring.x,
            ring.y,
            Math.max(0, currentR * 0.55),
            ring.x,
            ring.y,
            currentR * 1.15
          );
          waveGrad.addColorStop(0, 'rgba(16, 185, 129, 0)');
          waveGrad.addColorStop(0.7, `${ring.color}33`);
          waveGrad.addColorStop(1, 'rgba(34, 211, 238, 0)');
          ctx.globalAlpha = alpha * ring.waveAlpha * 2.2;
          ctx.fillStyle = waveGrad;
          ctx.beginPath();
          ctx.arc(ring.x, ring.y, currentR * 1.15, 0, Math.PI * 2);
          ctx.fill();

          // Outer layered aura (replaces expensive shadowBlur for 60 FPS)
          ctx.globalAlpha = alpha * 0.24;
          ctx.strokeStyle = ring.color;
          ctx.lineWidth = ring.lineWidth * 3.4 * (1 - progress * 0.35);
          ctx.beginPath();
          ctx.arc(ring.x, ring.y, currentR, 0, Math.PI * 2);
          ctx.stroke();

          // Primary energy ring
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = ring.color;
          ctx.lineWidth = ring.lineWidth * (1 - progress * 0.45);
          ctx.beginPath();
          ctx.arc(ring.x, ring.y, currentR, 0, Math.PI * 2);
          ctx.stroke();

          // Crisp luminous inner highlight rim
          ctx.strokeStyle = ring.innerColor;
          ctx.lineWidth = Math.max(0.8, ring.lineWidth * 0.42);
          ctx.beginPath();
          ctx.arc(ring.x, ring.y, currentR, 0, Math.PI * 2);
          ctx.stroke();

          ctx.restore();
          return true;
        });

        // Draw Particles
        const stepFactor = dtMs / 16.67;
        particlesRef.current = particlesRef.current.filter((p) => {
          p.age += dtMs;
          if (p.age >= p.duration) return false;
          const progress = p.age / p.duration;
          p.x += p.vx * stepFactor;
          p.y += p.vy * stepFactor;
          p.vx *= 0.965;
          p.vy *= 0.965;
          p.rotation += p.rotSpeed * stepFactor;

          const alpha = p.alpha * (1 - Math.pow(progress, 1.5));
          ctx.save();
          ctx.globalAlpha = alpha;

          if (p.kind === 'smoke') {
            const radius = p.size * (1 + progress * 1.8);
            ctx.globalAlpha = alpha * 0.28;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = alpha * 0.55;
            ctx.beginPath();
            ctx.arc(p.x, p.y, radius * 0.52, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.kind === 'shard') {
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rotation);
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.moveTo(-p.size, -p.size * 0.6);
            ctx.lineTo(p.size, 0);
            ctx.lineTo(-p.size * 0.3, p.size);
            ctx.closePath();
            ctx.fill();
          } else {
            const r = p.size * (1 - progress * 0.4);
            ctx.globalAlpha = alpha * 0.25;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, r * 2.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = alpha;
            ctx.beginPath();
            ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.restore();
          return true;
        });

        if (
          ringsRef.current.length > 0 ||
          particlesRef.current.length > 0 ||
          trailsRef.current.length > 0 ||
          flashesRef.current.length > 0
        ) {
          window.requestAnimationFrame(tick);
        } else {
          ctx.clearRect(0, 0, logicalSize, logicalSize);
          runningRef.current = false;
        }
      };

      window.requestAnimationFrame(tick);
    }
  }, [trigger, orientation, animationsEnabled, intensityScale, captureEffect, speedFactor]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 z-20 h-full w-full rounded-[inherit]"
      aria-hidden="true"
    />
  );
});
