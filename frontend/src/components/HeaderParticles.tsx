import { useEffect, useRef } from "react";

type TimeOfDay = "morning" | "afternoon" | "evening" | "night";

function getTimeOfDay(): TimeOfDay {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return "morning";
  if (h >= 12 && h < 17) return "afternoon";
  if (h >= 17 && h < 20) return "evening";
  return "night";
}

interface Particle {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  baseOpacity: number;
  twinkleSpeed: number;
  twinkleOffset: number;
  rgb: readonly [number, number, number];
  isStar: boolean;
}

const PALETTES: Record<TimeOfDay, ReadonlyArray<readonly [number, number, number]>> = {
  morning:   [[255, 228, 88], [255, 210, 60], [255, 240, 135], [255, 195, 72], [255, 250, 175]],
  afternoon: [[255, 218, 68], [255, 205, 88], [255, 242, 115], [255, 188, 58], [255, 246, 145]],
  evening:   [[255, 170, 68], [255, 148, 88], [255, 188, 115], [255, 128, 58], [255, 205, 105]],
  night:     [[228, 238, 255], [208, 222, 255], [255, 255, 255], [188, 208, 255], [248, 252, 255], [215, 228, 255]],
};

function rnd(min: number, max: number) {
  return min + Math.random() * (max - min);
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string,
) {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.translate(x, y);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const rad = i % 2 === 0 ? r * 1.9 : r * 0.52;
    ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function makeMoonCanvas(r: number): HTMLCanvasElement {
  const off = document.createElement("canvas");
  off.width = r * 6;
  off.height = r * 6;
  const mc = r * 3;
  const mCtx = off.getContext("2d")!;
  mCtx.fillStyle = "#FFF5C0";
  mCtx.beginPath();
  mCtx.arc(mc, mc, r, 0, Math.PI * 2);
  mCtx.fill();
  // Carve out crescent
  mCtx.globalCompositeOperation = "destination-out";
  mCtx.fillStyle = "#000";
  mCtx.beginPath();
  mCtx.arc(mc + r * 0.44, mc - r * 0.08, r * 0.83, 0, Math.PI * 2);
  mCtx.fill();
  return off;
}

export default function HeaderParticles() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const tod = getTimeOfDay();
    const isNight = tod === "night";

    canvas.width = canvas.offsetWidth || 400;
    canvas.height = canvas.offsetHeight || 220;
    const W = canvas.width;
    const H = canvas.height;
    if (W === 0 || H === 0) return;

    const palette = PALETTES[tod];
    const count = isNight ? 90 : 32;

    const particles: Particle[] = Array.from({ length: count }, () => ({
      x: rnd(0, W),
      y: rnd(0, H),
      // Wide range: micro background stars → brighter foreground ones
      r: isNight ? rnd(0.3, 2.4) : rnd(1.2, 3.4),
      vx: rnd(-0.08, 0.08),
      vy: isNight ? rnd(-0.06, -0.02) : rnd(-0.24, -0.08),
      baseOpacity: isNight ? rnd(0.3, 0.95) : rnd(0.4, 0.9),
      twinkleSpeed: rnd(0.007, 0.03),
      twinkleOffset: rnd(0, Math.PI * 2),
      rgb: palette[Math.floor(Math.random() * palette.length)],
      isStar: isNight && Math.random() > 0.4,
    }));

    const moonR = 16;
    const moonCanvas = isNight ? makeMoonCanvas(moonR) : null;
    const moonX = W * 0.76;
    const moonY = H * 0.20;

    let raf: number;
    let frame = 0;

    function tick() {
      ctx!.clearRect(0, 0, W, H);
      frame++;

      if (isNight && moonCanvas) {
        // Nebula blobs — static per frame, cheap radial gradients
        const nb1 = ctx!.createRadialGradient(W * 0.22, H * 0.6, 0, W * 0.22, H * 0.6, W * 0.5);
        nb1.addColorStop(0, "rgba(110, 70, 220, 0.14)");
        nb1.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx!.fillStyle = nb1;
        ctx!.fillRect(0, 0, W, H);

        const nb2 = ctx!.createRadialGradient(W * 0.72, H * 0.35, 0, W * 0.72, H * 0.35, W * 0.38);
        nb2.addColorStop(0, "rgba(50, 90, 200, 0.10)");
        nb2.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx!.fillStyle = nb2;
        ctx!.fillRect(0, 0, W, H);

        ctx!.save();
        ctx!.shadowColor = "rgba(255, 245, 180, 0.65)";
        ctx!.shadowBlur = 26;
        ctx!.globalAlpha = 0.92;
        ctx!.drawImage(moonCanvas, moonX - moonR * 3, moonY - moonR * 3);
        ctx!.restore();
      }

      if (!isNight) {
        // Soft ambient glow: sun-side corner varies by time
        const glowX = tod === "evening" ? W * 0.9 : W * 0.12;
        const glowColor =
          tod === "evening" ? "rgba(255,160,60,0.22)" : "rgba(255,232,100,0.20)";
        const grad = ctx!.createRadialGradient(glowX, 0, 0, glowX, 0, H * 0.75);
        grad.addColorStop(0, glowColor);
        grad.addColorStop(1, "rgba(255,200,80,0)");
        ctx!.fillStyle = grad;
        ctx!.fillRect(0, 0, W, H);
      }

      for (const p of particles) {
        const a =
          p.baseOpacity * (0.45 + 0.55 * Math.sin(frame * p.twinkleSpeed + p.twinkleOffset));
        const fill = `rgba(${p.rgb[0]},${p.rgb[1]},${p.rgb[2]},${a.toFixed(2)})`;

        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -6) p.y = H + 6;
        if (p.x < -6) p.x = W + 6;
        if (p.x > W + 6) p.x = -6;

        if (p.isStar) {
          drawStar(ctx!, p.x, p.y, p.r, fill);
        } else {
          ctx!.beginPath();
          ctx!.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx!.fillStyle = fill;
          ctx!.fill();
        }
      }

      raf = requestAnimationFrame(tick);
    }

    tick();
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 w-full h-full"
      aria-hidden="true"
      style={{ mixBlendMode: "screen", opacity: 0.72 }}
    />
  );
}
