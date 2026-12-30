"use client";

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import {
  motion,
  useInView,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";

export function TopScrollRail() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 280, damping: 34, restDelta: 0.001 });
  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX, transformOrigin: "0% 50%" }}
      className="pointer-events-none fixed left-0 right-0 top-0 z-[70] h-[2px] bg-[#ff4d2e]"
    />
  );
}

/**
 * Subtle ambient sparks along viewport flanks (low density, never blocks text).
 */
export function ArenaParticles({
  variant = "dual",
  density = 20,
  className = "",
}: {
  variant?: "dual" | "fire" | "ice" | "gold";
  density?: number;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = canvas.offsetWidth || 1200;
    let h = canvas.offsetHeight || 600;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.offsetWidth || 1200;
      h = canvas.offsetHeight || 600;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const palettes = {
      dual: ["#ff6b4a", "#38bdf8"],
      fire: ["#ff6b4a", "#fbbf24"],
      ice: ["#38bdf8", "#93c5fd"],
      gold: ["#fbbf24", "#fde68a"],
    };
    const colors = palettes[variant];

    const sparks = Array.from({ length: Math.min(density, 28) }).map((_, i) => ({
      x: Math.random() < 0.5 ? Math.random() * w * 0.25 : w * (0.75 + Math.random() * 0.25),
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 14,
      vy: -(12 + Math.random() * 26),
      size: 1.2 + Math.random() * 2.0,
      alpha: 0.18 + Math.random() * 0.32,
      phase: Math.random() * Math.PI * 2,
      color: colors[i % colors.length],
    }));

    let last = performance.now();
    let raf = 0;

    const frame = (ts: number) => {
      const dt = Math.min(0.05, (ts - last) / 1000);
      last = ts;
      ctx.clearRect(0, 0, w, h);

      for (const s of sparks) {
        s.phase += dt * 1.4;
        s.x += (s.vx + Math.sin(s.phase) * 8) * dt;
        s.y += s.vy * dt;

        if (s.y < -16) {
          s.y = h + 16;
          s.x = Math.random() < 0.5 ? Math.random() * w * 0.25 : w * (0.75 + Math.random() * 0.25);
        }

        const twinkle = 0.65 + Math.sin(s.phase * 1.8) * 0.35;
        ctx.save();
        ctx.globalAlpha = s.alpha * twinkle;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [variant, density]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
}

/**
 * Refined 3D hover lift with soft glare spotlight (gentle tilt keeps text razor-sharp).
 */
export function SpotlightCard({
  children,
  className = "",
  glowColor = "rgba(255, 255, 255, 0.08)",
  tilt = 2.5,
}: {
  children: ReactNode;
  className?: string;
  glowColor?: string;
  tilt?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-0.5, 0.5], [tilt, -tilt]), { stiffness: 300, damping: 28 });
  const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-tilt, tilt]), { stiffness: 300, damping: 28 });
  const [spot, setSpot] = useState({ x: 50, y: 50, active: false });

  const handleMove = (e: MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    mx.set(px - 0.5);
    my.set(py - 0.5);
    setSpot({ x: px * 100, y: py * 100, active: true });
  };

  const handleLeave = () => {
    mx.set(0);
    my.set(0);
    setSpot((s) => ({ ...s, active: false }));
  };

  return (
    <div style={{ perspective: 1200 }} className="h-full">
      <motion.div
        ref={ref}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        style={{ rotateX: rx, rotateY: ry }}
        className={`relative h-full overflow-hidden rounded-[12px] transition-shadow duration-300 ${className}`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-300"
          style={{
            opacity: spot.active ? 1 : 0,
            background: `radial-gradient(360px circle at ${spot.x}% ${spot.y}%, ${glowColor}, transparent 60%)`,
          }}
        />
        {children}
      </motion.div>
    </div>
  );
}

/**
 * Crisp masked headline entrance animation.
 */
export function KineticText({
  text,
  className = "",
  delay = 0,
  as = "h2",
}: {
  text: string;
  className?: string;
  delay?: number;
  as?: "h1" | "h2" | "h3";
}) {
  const words = text.split(" ");
  const Tag = as;
  return (
    <Tag className={className}>
      {words.map((word, idx) => (
        <span key={`${word}-${idx}`} className="inline-block overflow-hidden align-top pb-[0.06em]">
          <motion.span
            className="inline-block pr-[0.22em]"
            initial={{ y: "95%", opacity: 0 }}
            whileInView={{ y: "0%", opacity: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{
              duration: 0.52,
              delay: delay + idx * 0.055,
              ease: [0.16, 1, 0.3, 1],
            }}
          >
            {word}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}

export function AnimatedCounter({
  value,
  prefix = "",
  suffix = "",
  className = "",
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!inView) return;
    const target = Math.max(0, Math.round(value));
    const duration = 950;
    const start = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, value]);

  return (
    <span ref={ref} className={className}>
      {prefix}
      {display.toLocaleString("en-IN")}
      {suffix}
    </span>
  );
}

export function ScrollParallax({
  children,
  offset = 34,
  className = "",
}: {
  children: ReactNode;
  offset?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], [-offset, offset]);

  return (
    <div ref={ref} className={`pointer-events-none overflow-hidden ${className}`}>
      <motion.div style={{ y }} className="h-full w-full">
        {children}
      </motion.div>
    </div>
  );
}

export function AmbientTicker({ items }: { items: string[] }) {
  const repeated = [...items, ...items, ...items, ...items];
  return (
    <div className="relative z-20 overflow-hidden border-y border-white/10 bg-[#151821] py-3">
      <div className="aaa-marquee-track items-center gap-8">
        {repeated.map((label, i) => (
          <span
            key={`${label}-${i}`}
            className="inline-flex shrink-0 items-center gap-8 text-[13px] font-semibold uppercase tracking-[0.16em] text-[#cbd5e1]"
          >
            <span>{label}</span>
            <span className="h-1.5 w-1.5 rounded-full bg-[#ff4d2e]" />
          </span>
        ))}
      </div>
    </div>
  );
}
