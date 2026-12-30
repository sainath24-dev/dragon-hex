"use client";

import { useEffect, useRef } from "react";
import type { BroadcastThemeKey } from "@/lib/broadcast-config";

export type BroadcastFxLevel = "off" | "low" | "high";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vrot: number;
  alpha: number;
  phase: number;
  kind: "spark" | "rock" | "leaf" | "crystal" | "streak" | "spore";
  sides: number;
  colorIdx: number;
  tilt: number;
}

interface Bolt {
  points: { x: number; y: number }[];
  branches: { x: number; y: number }[][];
  life: number;
  maxLife: number;
  color: string;
}

const THEME_PALETTES: Record<
  BroadcastThemeKey,
  {
    sparks: string[];
    rocks: string[];
    rockEdge: string;
    leaves: string[];
    bolt: string;
    ray: string;
    mist: string;
    mode: "fire" | "gold" | "cyber" | "nature" | "dragon" | "paper";
  }
> = {
  ffws_fire: {
    sparks: ["#ffd54f", "#ff8c00", "#ff3b1f", "#fff2c2"],
    rocks: ["#1f1210", "#2d1612", "#3b1b14"],
    rockEdge: "#ff6a00",
    leaves: ["#ff6a00", "#ff3d00", "#ffd54f"],
    bolt: "#ffae38",
    ray: "rgba(255, 106, 0, 0.16)",
    mist: "rgba(255, 58, 0, 0.22)",
    mode: "fire",
  },
  ffws_gold: {
    sparks: ["#fff3b0", "#ffd54f", "#d4af37", "#ffffff"],
    rocks: ["#201b0d", "#332910", "#473712"],
    rockEdge: "#ffe082",
    leaves: ["#ffd54f", "#d4af37", "#fff3b0"],
    bolt: "#ffe57f",
    ray: "rgba(255, 213, 79, 0.18)",
    mist: "rgba(212, 175, 55, 0.18)",
    mode: "gold",
  },
  ffic_cyber: {
    sparks: ["#00e5ff", "#64b5f6", "#b388ff", "#e0f7fa"],
    rocks: ["#0b1a2d", "#102845", "#16355a"],
    rockEdge: "#00e5ff",
    leaves: ["#00e5ff", "#2979ff", "#7c4dff"],
    bolt: "#64f4ff",
    ray: "rgba(0, 229, 255, 0.16)",
    mist: "rgba(0, 176, 255, 0.2)",
    mode: "cyber",
  },
  booyah_emerald: {
    sparks: ["#b9f6ca", "#00e676", "#00bfa5", "#e8fff3"],
    rocks: ["#0b2219", "#103224", "#184733"],
    rockEdge: "#00e676",
    leaves: ["#00e676", "#00c853", "#69f0ae", "#00bfa5"],
    bolt: "#69f0ae",
    ray: "rgba(0, 230, 118, 0.14)",
    mist: "rgba(0, 191, 165, 0.2)",
    mode: "nature",
  },
  dark: {
    sparks: ["#fc6d26", "#e53c97", "#a78bfa", "#ffffff"],
    rocks: ["#1a1724", "#241e33", "#2e2440"],
    rockEdge: "#e53c97",
    leaves: ["#e53c97", "#7759c2", "#fc6d26"],
    bolt: "#e879f9",
    ray: "rgba(119, 89, 194, 0.18)",
    mist: "rgba(229, 60, 151, 0.18)",
    mode: "dragon",
  },
  light: {
    sparks: ["#7759c2", "#e53c97", "#fc6d26", "#ffffff"],
    rocks: ["#d9d7e0", "#c6c2d1", "#e9e7f0"],
    rockEdge: "#7759c2",
    leaves: ["#7759c2", "#e53c97", "#9d85d6", "#fc6d26"],
    bolt: "#7759c2",
    ray: "rgba(119, 89, 194, 0.12)",
    mist: "rgba(229, 60, 151, 0.12)",
    mode: "paper",
  },
  arctic_glacier: {
    sparks: ["#e0f2fe", "#7dd3fc", "#38bdf8", "#ffffff"],
    rocks: ["#0b2540", "#113559", "#174675"],
    rockEdge: "#7dd3fc",
    leaves: ["#bae6fd", "#38bdf8", "#e0f2fe"],
    bolt: "#7dd3fc",
    ray: "rgba(56, 189, 248, 0.18)",
    mist: "rgba(14, 165, 233, 0.22)",
    mode: "cyber",
  },
  blood_samurai: {
    sparks: ["#fecaca", "#ef4444", "#dc2626", "#ff8a80"],
    rocks: ["#1c0a0d", "#2b0f14", "#3d141b"],
    rockEdge: "#ef4444",
    leaves: ["#ef4444", "#b91c1c", "#fca5a5"],
    bolt: "#f87171",
    ray: "rgba(220, 38, 38, 0.18)",
    mist: "rgba(185, 28, 28, 0.24)",
    mode: "fire",
  },
  plasma_nova: {
    sparks: ["#fae8ff", "#e879f9", "#c026d3", "#f472b6"],
    rocks: ["#180d30", "#241347", "#311960"],
    rockEdge: "#e879f9",
    leaves: ["#d946ef", "#9333ea", "#f472b6"],
    bolt: "#f0abfc",
    ray: "rgba(192, 38, 211, 0.2)",
    mist: "rgba(126, 34, 206, 0.24)",
    mode: "cyber",
  },
  toxic_reactor: {
    sparks: ["#ecfccb", "#a3e635", "#65a30d", "#22c55e"],
    rocks: ["#121c0b", "#1a2910", "#243814"],
    rockEdge: "#a3e635",
    leaves: ["#a3e635", "#65a30d", "#d9f99d"],
    bolt: "#bef264",
    ray: "rgba(163, 230, 53, 0.16)",
    mist: "rgba(101, 163, 13, 0.22)",
    mode: "nature",
  },
  royal_amethyst: {
    sparks: ["#fde68a", "#fbbf24", "#c084fc", "#ffffff"],
    rocks: ["#1c112b", "#2a1940", "#3a2257"],
    rockEdge: "#fbbf24",
    leaves: ["#c084fc", "#fbbf24", "#a855f7"],
    bolt: "#fde047",
    ray: "rgba(168, 85, 247, 0.18)",
    mist: "rgba(88, 28, 135, 0.22)",
    mode: "gold",
  },
  desert_titan: {
    sparks: ["#fef3c7", "#f59e0b", "#d97706", "#fde68a"],
    rocks: ["#26160b", "#382110", "#4d2d14"],
    rockEdge: "#f59e0b",
    leaves: ["#f59e0b", "#b45309", "#fcd34d"],
    bolt: "#fbbf24",
    ray: "rgba(245, 158, 11, 0.18)",
    mist: "rgba(180, 83, 9, 0.24)",
    mode: "fire",
  },
  mecha_titanium: {
    sparks: ["#f8fafc", "#cbd5e1", "#38bdf8", "#94a3b8"],
    rocks: ["#1a222d", "#263140", "#334155"],
    rockEdge: "#38bdf8",
    leaves: ["#94a3b8", "#38bdf8", "#e2e8f0"],
    bolt: "#e0f2fe",
    ray: "rgba(148, 163, 184, 0.16)",
    mist: "rgba(56, 189, 248, 0.18)",
    mode: "cyber",
  },
  sakura_eclipse: {
    sparks: ["#fce7f3", "#f472b6", "#f9a8d4", "#fde68a"],
    rocks: ["#241220", "#361a30", "#47223f"],
    rockEdge: "#f472b6",
    leaves: ["#f9a8d4", "#f472b6", "#fbcfe8", "#ec4899"],
    bolt: "#f472b6",
    ray: "rgba(244, 114, 182, 0.16)",
    mist: "rgba(190, 24, 93, 0.2)",
    mode: "nature",
  },
  phantom_carbon: {
    sparks: ["#f43f5e", "#fda4af", "#e4e4e7", "#71717a"],
    rocks: ["#111114", "#1b1b1f", "#27272a"],
    rockEdge: "#f43f5e",
    leaves: ["#f43f5e", "#3f3f46", "#fafafa"],
    bolt: "#fb7185",
    ray: "rgba(244, 63, 94, 0.14)",
    mist: "rgba(244, 63, 94, 0.16)",
    mode: "dragon",
  },
  solar_inferno: {
    sparks: ["#fef9c3", "#facc15", "#fb923c", "#ffffff"],
    rocks: ["#261909", "#3b260d", "#523510"],
    rockEdge: "#facc15",
    leaves: ["#facc15", "#ea580c", "#fef08a"],
    bolt: "#fde047",
    ray: "rgba(250, 204, 21, 0.2)",
    mist: "rgba(234, 88, 12, 0.22)",
    mode: "gold",
  },
};

function spawnBolt(w: number, h: number, color: string): Bolt {
  const fromLeft = Math.random() < 0.5;
  const startX = fromLeft ? w * (0.04 + Math.random() * 0.18) : w * (0.78 + Math.random() * 0.18);
  const startY = Math.random() * h * 0.15;
  const endY = h * (0.45 + Math.random() * 0.48);
  const segments = 10 + Math.floor(Math.random() * 5);
  const points: { x: number; y: number }[] = [{ x: startX, y: startY }];
  const branches: { x: number; y: number }[][] = [];

  for (let i = 1; i <= segments; i++) {
    const t = i / segments;
    const prev = points[i - 1];
    const x = prev.x + (Math.random() - 0.5) * (w * 0.065);
    const y = startY + (endY - startY) * t;
    points.push({ x, y });

    if (i > 1 && i < segments - 1 && Math.random() < 0.35) {
      const bPts: { x: number; y: number }[] = [{ x, y }];
      let bx = x;
      let by = y;
      const bLen = 2 + Math.floor(Math.random() * 3);
      const dir = Math.random() < 0.5 ? -1 : 1;
      for (let j = 0; j < bLen; j++) {
        bx += dir * (18 + Math.random() * 36);
        by += 26 + Math.random() * 44;
        bPts.push({ x: bx, y: by });
      }
      branches.push(bPts);
    }
  }

  return { points, branches, life: 0, maxLife: 0.24 + Math.random() * 0.18, color };
}

function drawRock(
  ctx: CanvasRenderingContext2D,
  p: Particle,
  fill: string,
  edge: string
) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rot);
  ctx.scale(1, 0.72 + Math.sin(p.phase) * 0.22);

  ctx.beginPath();
  for (let i = 0; i < p.sides; i++) {
    const a = (Math.PI * 2 * i) / p.sides;
    const rad = p.size * (i % 2 === 0 ? 1 : 0.72 + (p.colorIdx % 3) * 0.08);
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();

  // Faceted 3D lighting fill
  const grad = ctx.createLinearGradient(-p.size, -p.size, p.size, p.size);
  grad.addColorStop(0, edge);
  grad.addColorStop(0.28, fill);
  grad.addColorStop(1, "#09080c");
  ctx.globalAlpha = p.alpha;
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.lineWidth = 1.4;
  ctx.strokeStyle = edge;
  ctx.globalAlpha = p.alpha * 0.75;
  ctx.stroke();

  // Inner ridge line for 3D chisel look
  ctx.beginPath();
  ctx.moveTo(-p.size * 0.35, -p.size * 0.45);
  ctx.lineTo(p.size * 0.12, p.size * 0.08);
  ctx.lineTo(p.size * 0.55, p.size * 0.2);
  ctx.strokeStyle = edge;
  ctx.globalAlpha = p.alpha * 0.42;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.restore();
}

function drawCrystal(
  ctx: CanvasRenderingContext2D,
  p: Particle,
  edge: string
) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rot);
  ctx.scale(0.55 + Math.abs(Math.cos(p.phase)) * 0.45, 1);

  const w = p.size * 0.55;
  const h = p.size * 1.15;

  const grad = ctx.createLinearGradient(-w, -h, w, h);
  grad.addColorStop(0, "#ffffff");
  grad.addColorStop(0.35, edge);
  grad.addColorStop(1, "rgba(0,0,0,0.65)");

  ctx.globalAlpha = p.alpha;
  ctx.beginPath();
  ctx.moveTo(0, -h);
  ctx.lineTo(w, 0);
  ctx.lineTo(0, h);
  ctx.lineTo(-w, 0);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = "#ffffff";
  ctx.globalAlpha = p.alpha * 0.65;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

function drawLeaf(
  ctx: CanvasRenderingContext2D,
  p: Particle,
  color: string
) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rot);
  ctx.scale(1, 0.35 + Math.abs(Math.sin(p.phase)) * 0.65);

  const s = p.size;
  ctx.globalAlpha = p.alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-s, 0);
  ctx.quadraticCurveTo(-s * 0.1, -s * 0.72, s, 0);
  ctx.quadraticCurveTo(-s * 0.1, s * 0.72, -s, 0);
  ctx.closePath();
  ctx.fill();

  // Center vein highlight
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-s * 0.85, 0);
  ctx.lineTo(s * 0.78, 0);
  ctx.stroke();

  ctx.restore();
}

export function BroadcastFxLayer({
  themeKey,
  level = "high",
}: {
  themeKey: BroadcastThemeKey;
  level?: BroadcastFxLevel;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (level === "off") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const palette = THEME_PALETTES[themeKey] ?? THEME_PALETTES.dark;
    const scale = level === "high" ? 1 : 0.48;

    let w = window.innerWidth;
    let h = window.innerHeight;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const particles: Particle[] = [];

    const addParticles = (kind: Particle["kind"], count: number) => {
      for (let i = 0; i < count; i++) {
        const edgeSide = Math.random() < 0.78;
        const x = edgeSide
          ? Math.random() < 0.5
            ? Math.random() * w * 0.24
            : w * (0.76 + Math.random() * 0.24)
          : Math.random() * w;
        const y = Math.random() * h;

        if (kind === "rock") {
          particles.push({
            x,
            y,
            vx: (Math.random() - 0.5) * 14,
            vy: -(12 + Math.random() * 22),
            size: 14 + Math.random() * 24,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 0.65,
            alpha: 0.72 + Math.random() * 0.24,
            phase: Math.random() * Math.PI * 2,
            kind,
            sides: 5 + Math.floor(Math.random() * 3),
            colorIdx: i,
            tilt: Math.random(),
          });
        } else if (kind === "crystal") {
          particles.push({
            x,
            y,
            vx: (Math.random() - 0.5) * 16,
            vy: -(14 + Math.random() * 24),
            size: 12 + Math.random() * 18,
            rot: (Math.random() - 0.5) * 0.9,
            vrot: (Math.random() - 0.5) * 0.5,
            alpha: 0.65 + Math.random() * 0.28,
            phase: Math.random() * Math.PI * 2,
            kind,
            sides: 4,
            colorIdx: i,
            tilt: Math.random(),
          });
        } else if (kind === "leaf") {
          particles.push({
            x: Math.random() * w,
            y: Math.random() * h,
            vx: 22 + Math.random() * 28,
            vy: 18 + Math.random() * 32,
            size: 9 + Math.random() * 13,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 1.4,
            alpha: 0.55 + Math.random() * 0.35,
            phase: Math.random() * Math.PI * 2,
            kind,
            sides: 0,
            colorIdx: i,
            tilt: Math.random(),
          });
        } else if (kind === "streak") {
          particles.push({
            x: Math.random() * w,
            y: Math.random() * h,
            vx: 240 + Math.random() * 260,
            vy: -90 - Math.random() * 80,
            size: 28 + Math.random() * 56,
            rot: 0,
            vrot: 0,
            alpha: 0.28 + Math.random() * 0.4,
            phase: Math.random() * Math.PI * 2,
            kind,
            sides: 0,
            colorIdx: i,
            tilt: Math.random(),
          });
        } else {
          // spark / spore
          particles.push({
            x: Math.random() * w,
            y: Math.random() * h,
            vx: (Math.random() - 0.5) * 32,
            vy: -(32 + Math.random() * 78),
            size: 1.8 + Math.random() * 3.8,
            rot: 0,
            vrot: 0,
            alpha: 0.45 + Math.random() * 0.5,
            phase: Math.random() * Math.PI * 2,
            kind,
            sides: 0,
            colorIdx: i,
            tilt: Math.random(),
          });
        }
      }
    };

    if (palette.mode === "fire") {
      addParticles("spark", Math.round(58 * scale));
      addParticles("rock", Math.round(12 * scale));
      addParticles("leaf", Math.round(10 * scale));
    } else if (palette.mode === "gold") {
      addParticles("spark", Math.round(52 * scale));
      addParticles("crystal", Math.round(14 * scale));
      addParticles("streak", Math.round(8 * scale));
    } else if (palette.mode === "cyber") {
      addParticles("streak", Math.round(24 * scale));
      addParticles("crystal", Math.round(10 * scale));
      addParticles("spark", Math.round(32 * scale));
    } else if (palette.mode === "nature") {
      addParticles("leaf", Math.round(28 * scale));
      addParticles("spore", Math.round(42 * scale));
    } else if (palette.mode === "dragon") {
      addParticles("rock", Math.round(10 * scale));
      addParticles("spark", Math.round(44 * scale));
      addParticles("crystal", Math.round(8 * scale));
    } else {
      addParticles("leaf", Math.round(16 * scale));
      addParticles("crystal", Math.round(8 * scale));
    }

    const bolts: Bolt[] = [];
    let boltTimer = 0.8;
    let time = 0;
    let lastTs = performance.now();
    let rafId = 0;

    const tick = (ts: number) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      time += dt;

      ctx.clearRect(0, 0, w, h);

      // 1. Subtle volumetric bottom mist / energy glow
      const mistGrad = ctx.createLinearGradient(0, h * 0.68, 0, h);
      mistGrad.addColorStop(0, "rgba(0,0,0,0)");
      mistGrad.addColorStop(1, palette.mist);
      ctx.fillStyle = mistGrad;
      ctx.fillRect(0, h * 0.68, w, h * 0.32);

      // 2. Sweeping diagonal volumetric light rays (god rays)
      const rayX = ((time * 0.08) % 1.4 - 0.2) * w;
      ctx.save();
      ctx.translate(rayX, 0);
      ctx.rotate(0.28);
      const rayGrad = ctx.createLinearGradient(0, 0, 180, 0);
      rayGrad.addColorStop(0, "rgba(255,255,255,0)");
      rayGrad.addColorStop(0.5, palette.ray);
      rayGrad.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = rayGrad;
      ctx.fillRect(-100, -h * 0.4, 240, h * 1.9);
      ctx.restore();

      // 3. Particles (3D rocks, crystals, tumbling leaves, sparks, streaks)
      for (const p of particles) {
        p.phase += dt * (p.kind === "leaf" ? 2.6 : 1.7);
        p.rot += dt * p.vrot;
        p.x += (p.vx + (p.kind === "leaf" ? Math.sin(p.phase) * 28 : Math.sin(p.phase) * 8)) * dt;
        p.y += p.vy * dt;

        // Wrap around viewport
        if (p.y < -60) {
          p.y = h + 50;
          p.x = Math.random() * w;
        }
        if (p.y > h + 60) {
          p.y = -50;
          p.x = Math.random() * w;
        }
        if (p.x > w + 70) p.x = -60;
        if (p.x < -70) p.x = w + 60;

        if (p.kind === "rock") {
          drawRock(
            ctx,
            p,
            palette.rocks[p.colorIdx % palette.rocks.length],
            palette.rockEdge
          );
        } else if (p.kind === "crystal") {
          drawCrystal(ctx, p, palette.sparks[p.colorIdx % palette.sparks.length]);
        } else if (p.kind === "leaf") {
          drawLeaf(ctx, p, palette.leaves[p.colorIdx % palette.leaves.length]);
        } else if (p.kind === "streak") {
          const color = palette.sparks[p.colorIdx % palette.sparks.length];
          ctx.save();
          ctx.strokeStyle = color;
          ctx.globalAlpha = p.alpha;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.size * 0.9, p.y + p.size * 0.34);
          ctx.stroke();
          ctx.restore();
        } else {
          const color = palette.sparks[p.colorIdx % palette.sparks.length];
          const pulse = 0.65 + Math.sin(p.phase * 2) * 0.35;
          ctx.save();
          ctx.fillStyle = color;
          ctx.shadowColor = color;
          ctx.shadowBlur = p.size * 4;
          ctx.globalAlpha = p.alpha * pulse;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // 4. Branching animated electric lightning bolts
      if (palette.mode !== "nature" && palette.mode !== "paper") {
        boltTimer -= dt;
        if (boltTimer <= 0) {
          bolts.push(spawnBolt(w, h, palette.bolt));
          boltTimer =
            level === "high"
              ? palette.mode === "cyber" || palette.mode === "fire"
                ? 1.1 + Math.random() * 1.9
                : 2.0 + Math.random() * 2.5
              : 3.4 + Math.random() * 3.0;
        }
      }

      for (let i = bolts.length - 1; i >= 0; i--) {
        const b = bolts[i];
        b.life += dt;
        if (b.life >= b.maxLife) {
          bolts.splice(i, 1);
          continue;
        }
        const fade = 1 - b.life / b.maxLife;
        const flicker = Math.sin(b.life * 90) > -0.3 ? 1 : 0.3;

        const drawPath = (pts: { x: number; y: number }[], width: number) => {
          if (pts.length < 2) return;
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let j = 1; j < pts.length; j++) ctx.lineTo(pts[j].x, pts[j].y);
          ctx.lineWidth = width;
          ctx.lineJoin = "round";
          ctx.stroke();
        };

        ctx.save();
        ctx.globalAlpha = fade * flicker;
        ctx.strokeStyle = b.color;
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 22;
        drawPath(b.points, 3.8);
        for (const br of b.branches) drawPath(br, 2);

        ctx.strokeStyle = "#ffffff";
        ctx.shadowBlur = 6;
        drawPath(b.points, 1.4);
        ctx.restore();
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [themeKey, level]);

  if (level === "off") return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}
