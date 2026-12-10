import React, { useEffect, useRef } from 'react';
import type { EffectsIntensity } from '../types/chess';

interface AmbientBackgroundProps {
  animationsEnabled: boolean;
  intensity: EffectsIntensity;
}

interface AmbientParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  baseAlpha: number;
  phase: number;
  color: string;
  bright: boolean;
  depth: number;
  trailX: number;
  trailY: number;
}

const COLORS = [
  'rgba(16, 185, 129, ', // emerald
  'rgba(34, 211, 238, ', // cyan
  'rgba(56, 189, 248, ', // electric blue
  'rgba(226, 232, 240, ', // crisp white mote
];

export const AmbientBackground: React.FC<AmbientBackgroundProps> = ({
  animationsEnabled,
  intensity,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: 0.5, y: 0.5 });

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (window.innerWidth > 0 && window.innerHeight > 0) {
        pointerRef.current.x = e.clientX / window.innerWidth;
        pointerRef.current.y = e.clientY / window.innerHeight;
      }
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    const isMobile = width < 768;

    const baseCount =
      intensity === 'low' ? 18 : intensity === 'medium' ? 34 : 52;
    const particleCount = isMobile ? Math.round(baseCount * 0.6) : baseCount;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const particles: AmbientParticle[] = Array.from({ length: particleCount }, () => {
      const bright = Math.random() < 0.16;
      const x = Math.random() * width;
      const y = Math.random() * height;
      const baseAlpha = bright ? 0.55 + Math.random() * 0.35 : 0.14 + Math.random() * 0.28;
      return {
        x,
        y,
        trailX: x,
        trailY: y,
        vx: (Math.random() - 0.5) * 0.22,
        vy: -0.08 - Math.random() * 0.26,
        radius: bright ? 1.8 + Math.random() * 1.8 : 0.9 + Math.random() * 1.4,
        alpha: baseAlpha,
        baseAlpha,
        phase: Math.random() * Math.PI * 2,
        color: COLORS[Math.floor(Math.random() * (bright ? 4 : 3))],
        bright,
        depth: 0.3 + Math.random() * 0.7,
      };
    });

    const drawStaticBackdrop = () => {
      ctx.clearRect(0, 0, width, height);
    };

    if (!animationsEnabled) {
      drawStaticBackdrop();
      return () => {
        window.removeEventListener('resize', resize);
      };
    }

    let lastTime = performance.now();

    const frame = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(frame);
        return;
      }

      const dt = Math.min(48, now - lastTime) / 16.67;
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      const parallaxX = (pointerRef.current.x - 0.5) * 18;
      const parallaxY = (pointerRef.current.y - 0.5) * 18;

      for (const p of particles) {
        p.trailX = p.x;
        p.trailY = p.y;
        p.phase += 0.018 * dt;
        p.x += (p.vx + Math.sin(p.phase) * 0.08) * dt;
        p.y += p.vy * dt;

        if (p.y < -20) {
          p.y = height + 20;
          p.x = Math.random() * width;
          p.trailX = p.x;
          p.trailY = p.y;
        }
        if (p.x < -20) p.x = width + 20;
        if (p.x > width + 20) p.x = -20;

        const px = p.x + parallaxX * p.depth;
        const py = p.y + parallaxY * p.depth;
        const shimmer = 0.65 + 0.35 * Math.sin(p.phase * 1.4);
        const alpha = p.baseAlpha * shimmer;

        // Subtle luminous trail
        ctx.beginPath();
        ctx.strokeStyle = `${p.color}${alpha * 0.35})`;
        ctx.lineWidth = p.radius * 0.8;
        ctx.moveTo(px - p.vx * 8, py - p.vy * 8);
        ctx.lineTo(px, py);
        ctx.stroke();

        // Outer soft glow for brighter particles
        if (p.bright) {
          const glow = ctx.createRadialGradient(px, py, 0, px, py, p.radius * 5.5);
          glow.addColorStop(0, `${p.color}${alpha * 0.65})`);
          glow.addColorStop(1, `${p.color}0)`);
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(px, py, p.radius * 5.5, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.beginPath();
        ctx.fillStyle = `${p.color}${alpha})`;
        ctx.arc(px, py, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [animationsEnabled, intensity]);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {/* Deep dark midnight & emerald atmospheric base */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 18% 18%, rgba(6, 78, 59, 0.24) 0%, rgba(4, 10, 18, 0.92) 44%, #030509 100%)',
        }}
      />
      {/* Secondary electric blue / cyan atmospheric bloom */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 84% 78%, rgba(8, 145, 178, 0.16) 0%, rgba(15, 23, 42, 0.08) 42%, transparent 72%)',
        }}
      />
      {/* Subtle central stage illumination behind board */}
      <div
        className="absolute left-1/2 top-1/2 h-[72vmin] w-[72vmin] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-45 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(16, 185, 129, 0.14) 0%, rgba(14, 165, 233, 0.07) 48%, transparent 75%)',
        }}
      />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
};
