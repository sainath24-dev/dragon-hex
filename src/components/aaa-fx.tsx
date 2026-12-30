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

/**
 * Razor-thin scroll energy rail along the top of the viewport.
 */
export function TopScrollRail() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 260, damping: 32, restDelta: 0.001 });
  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX, transformOrigin: "0% 50%" }}
      className="pointer-events-none fixed left-0 right-0 top-0 z-[70] h-[2px] bg-gradient-to-r from-[#ff3b1f] via-[#ffc107] to-[#00d2ff]"
    />
  );
}

/**
 * Subtle 60fps floating ember + hex-ice spark field for AAA dark arena bands.
 * Respects prefers-reduced-motion automatically.
 */
export function ArenaParticles({
  variant = "dual",
  density = 42,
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
      dual: ["#ff3b1f", "#ff8a00", "#00d2ff", "#38bdf8", "#ffc107"],
      fire: ["#ff2a1f", "#ff6a00", "#ffc107", "#fff3b0"],
      ice: ["#00d2ff", "#38bdf8", "#93c5fd", "#ffffff"],
      gold: ["#ffc107", "#fde047", "#ff9900", "#ffffff"],
    };
    const colors = palettes[variant];

    const sparks = Array.from({ length: density }).map((_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 26,
      vy: -(18 + Math.random() * 48),
      size: 1.2 + Math.random() * 2.6,
      alpha: 0.25 + Math.random() * 0.65,
      phase: Math.random() * Math.PI * 2,
      color:
        variant === "dual"
          ? i % 2 === 0
            ? colors[i % 2]
            : colors[2 + (i % 3)]
          : colors[i % colors.length],
    }));

    let last = performance.now();
    let raf = 0;

    const frame = (ts: number) => {
      const dt = Math.min(0.05, (ts - last) / 1000);
      last = ts;
      ctx.clearRect(0, 0, w, h);

      for (const s of sparks) {
        s.phase += dt * 1.9;
        s.x += (s.vx + Math.sin(s.phase) * 14) * dt;
        s.y += s.vy * dt;

        if (s.y < -20) {
          s.y = h + 16;
          s.x = Math.random() * w;
        }
        if (s.x < -20) s.x = w + 16;
        if (s.x > w + 20) s.x = -16;

        const twinkle = 0.6 + Math.sin(s.phase * 2.2) * 0.4;
        ctx.save();
        ctx.globalAlpha = s.alpha * twinkle;
        ctx.fillStyle = s.color;
        ctx.shadowColor = s.color;
        ctx.shadowBlur = s.size * 5;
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
 * 3D spring-tilted interactive card with cursor-tracked specular glare spotlight.
 */
export function SpotlightCard({
  children,
  className = "",
  glowColor = "rgba(255, 59, 31, 0.24)",
  tilt = 5,
}: {
  children: ReactNode;
  className?: string;
  glowColor?: string;
  tilt?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-0.5, 0.5], [tilt, -tilt]), { stiffness: 260, damping: 24 });
  const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-tilt, tilt]), { stiffness: 260, damping: 24 });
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
    <div style={{ perspective: 1100 }} className="h-full">
      <motion.div
        ref={ref}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        style={{ rotateX: rx, rotateY: ry, transformStyle: "preserve-3d" }}
        className={`relative h-full overflow-hidden ${className}`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-300"
          style={{
            opacity: spot.active ? 1 : 0,
            background: `radial-gradient(420px circle at ${spot.x}% ${spot.y}%, ${glowColor}, transparent 60%)`,
          }}
        />
        {children}
      </motion.div>
    </div>
  );
}

/**
 * Word-by-word masked slam-in headline reveal like AAA game trailers.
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
            initial={{ y: "105%", opacity: 0 }}
            whileInView={{ y: "0%", opacity: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{
              duration: 0.58,
              delay: delay + idx * 0.065,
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

/**
 * Smooth viewport-triggered odometer number counter.
 */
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
    const duration = 1100;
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

/**
 * Scroll-linked vertical parallax backdrop layer.
 */
export function ScrollParallax({
  children,
  offset = 60,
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

/**
 * High-energy skewed esports marquee ticker band.
 */
export function AmbientTicker({ items }: { items: string[] }) {
  const repeated = [...items, ...items, ...items, ...items];
  return (
    <div className="relative z-20 overflow-hidden border-y border-white/10 bg-[#0b0c14]/95 py-3 backdrop-blur-md">
      <div className="aaa-marquee-track items-center gap-8">
        {repeated.map((label, i) => (
          <span
            key={`${label}-${i}`}
            className="inline-flex shrink-0 items-center gap-8 font-display text-[20px] font-extrabold uppercase tracking-[0.14em] text-[#e2e8f0]"
          >
            <span>{label}</span>
            <span className="h-2 w-2 rotate-45 bg-gradient-to-br from-[#ff3b1f] to-[#00d2ff]" />
          </span>
        ))}
      </div>
    </div>
  );
}
