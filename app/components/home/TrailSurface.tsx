import { useReducedMotion } from "framer-motion";
import { useEffect, useRef, type ReactNode } from "react";

export type TrailMode = "sparkle" | "rainbow" | "ghost" | "bubbles";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number; // 1 → 0
  decay: number;
  size: number;
  color: string;
  spin: number;
  kind: "star" | "bubble";
}

/** Sparkle palette: ink plus the page's one warm accent family. */
const SPARKLE = ["#0a0a0a", "#ff8868", "#ffbd2e", "#ffa888", "#545454"];
const GHOST_LEN = 22;

/**
 * A self-contained pointer-trail playground. Children render underneath a
 * transparent, DPR-aware canvas; moving the pointer over the surface paints
 * the trail. While idle (and on screen) a ghost cursor draws a slow
 * figure-eight so the demo is never empty. The loop stops whenever the
 * surface is off screen, and nothing runs under prefers-reduced-motion.
 */
export function TrailSurface({
  mode,
  children,
  className = "",
}: {
  mode: TrailMode;
  children: ReactNode;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const modeRef = useRef<TrailMode>(mode);
  modeRef.current = mode;

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas || reduce) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let raf = 0;
    let visible = false;
    let hovering = false;
    let idleResumeAt = 0;
    let t0 = performance.now();
    let last: { x: number; y: number } | null = null;
    let target: { x: number; y: number } | null = null;
    const particles: Particle[] = [];
    const ribbon: { x: number; y: number; life: number; hue: number }[] = [];
    const chain: { x: number; y: number }[] = [];
    let hue = 10;

    const resize = () => {
      const r = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width;
      h = r.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    const spawn = (x: number, y: number) => {
      const m = modeRef.current;
      target = { x, y };
      const dist = last ? Math.hypot(x - last.x, y - last.y) : 999;
      if (m === "rainbow") {
        hue = (hue + 3) % 360;
        ribbon.push({ x, y, life: 1, hue });
        if (ribbon.length > 90) ribbon.shift();
        last = { x, y };
        return;
      }
      if (m === "ghost" || dist <= 6) return;
      const n = m === "sparkle" ? 2 : 1;
      for (let i = 0; i < n; i++) {
        particles.push(
          m === "sparkle"
            ? {
                x: x + (Math.random() - 0.5) * 6,
                y: y + (Math.random() - 0.5) * 6,
                vx: (Math.random() - 0.5) * 1.2,
                vy: (Math.random() - 0.5) * 1.2 - 0.3,
                life: 1,
                decay: 0.014 + Math.random() * 0.014,
                size: 3 + Math.random() * 5,
                color: SPARKLE[Math.floor(Math.random() * SPARKLE.length)],
                spin: Math.random() * Math.PI,
                kind: "star",
              }
            : {
                x,
                y,
                vx: (Math.random() - 0.5) * 0.5,
                vy: -0.4 - Math.random() * 0.6,
                life: 1,
                decay: 0.01 + Math.random() * 0.008,
                size: 3 + Math.random() * 6,
                color: Math.random() > 0.75 ? "#ff8868" : "#3b3b3b",
                spin: 0,
                kind: "bubble",
              },
        );
      }
      if (particles.length > 220) particles.splice(0, particles.length - 220);
      last = { x, y };
    };

    const star = (p: Particle) => {
      const s = p.size * (0.4 + p.life * 0.6);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.spin);
      ctx.globalAlpha = Math.max(p.life, 0);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.quadraticCurveTo(0, 0, s, 0);
      ctx.quadraticCurveTo(0, 0, 0, s);
      ctx.quadraticCurveTo(0, 0, -s, 0);
      ctx.quadraticCurveTo(0, 0, 0, -s);
      ctx.fill();
      ctx.restore();
    };

    /** Ghost trail: each dot eases toward the one ahead of it. Returns true while still moving. */
    const drawChain = () => {
      if (!target) return false;
      if (chain.length === 0) for (let i = 0; i < GHOST_LEN; i++) chain.push({ ...target });
      let moving = false;
      let lead = target;
      for (let i = 0; i < chain.length; i++) {
        const d = chain[i];
        const k = i === 0 ? 0.45 : 0.42;
        const dx = lead.x - d.x;
        const dy = lead.y - d.y;
        d.x += dx * k;
        d.y += dy * k;
        if (Math.abs(dx) + Math.abs(dy) > 0.3) moving = true;
        lead = d;
      }
      for (let i = chain.length - 1; i >= 0; i--) {
        const f = 1 - i / chain.length;
        ctx.globalAlpha = 0.08 + f * 0.75;
        ctx.fillStyle = "#0a0a0a";
        ctx.beginPath();
        ctx.arc(chain[i].x, chain[i].y, 1.5 + f * 5, 0, Math.PI * 2);
        ctx.fill();
      }
      return moving;
    };

    const frame = (now: number) => {
      raf = 0;
      ctx.clearRect(0, 0, w, h);
      const m = modeRef.current;
      const idle = !hovering && now > idleResumeAt;

      if (idle) {
        const t = (now - t0) / 1000;
        spawn(w / 2 + Math.sin(t * 0.9) * w * 0.32, h / 2 + Math.sin(t * 1.8) * h * 0.22);
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life -= p.decay;
        if (p.kind === "star") {
          p.vy += 0.02;
          p.spin += 0.05;
        } else {
          p.x += Math.sin((p.y + p.size * 10) / 14) * 0.25;
        }
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        if (p.kind === "star") {
          star(p);
        } else {
          ctx.globalAlpha = p.life * 0.9;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (1.4 - p.life * 0.4), 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      if (ribbon.length > 1) {
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        for (let i = 1; i < ribbon.length; i++) {
          const a = ribbon[i - 1];
          const b = ribbon[i];
          ctx.globalAlpha = Math.max(b.life, 0);
          ctx.strokeStyle = `hsl(${b.hue} 70% 62%)`;
          ctx.lineWidth = 1.5 + b.life * 5;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
      for (let i = ribbon.length - 1; i >= 0; i--) {
        ribbon[i].life -= 0.025;
        if (ribbon[i].life <= 0) ribbon.splice(i, 1);
      }

      let chainMoving = false;
      if (m === "ghost") chainMoving = drawChain();
      else chain.length = 0;
      ctx.globalAlpha = 1;

      // Keep animating only while there is something to draw.
      if (visible && (idle || particles.length || ribbon.length || chainMoving)) {
        raf = requestAnimationFrame(frame);
      }
    };

    const kick = () => {
      if (!raf && visible) raf = requestAnimationFrame(frame);
    };

    const local = (e: PointerEvent) => {
      const r = wrap.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onMove = (e: PointerEvent) => {
      hovering = true;
      const { x, y } = local(e);
      spawn(x, y);
      kick();
    };
    const onEnter = (e: PointerEvent) => {
      hovering = true;
      last = local(e);
      kick();
    };
    const onLeave = () => {
      hovering = false;
      last = null;
      idleResumeAt = performance.now() + 1600;
      t0 = performance.now() + 1600;
      kick();
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) kick();
        else if (raf) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      },
      { threshold: 0.1 },
    );
    io.observe(wrap);

    wrap.addEventListener("pointermove", onMove);
    wrap.addEventListener("pointerenter", onEnter);
    wrap.addEventListener("pointerleave", onLeave);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      wrap.removeEventListener("pointermove", onMove);
      wrap.removeEventListener("pointerenter", onEnter);
      wrap.removeEventListener("pointerleave", onLeave);
      ctx.clearRect(0, 0, w, h);
    };
  }, [reduce]);

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      {children}
      <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
    </div>
  );
}
