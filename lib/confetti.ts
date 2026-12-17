type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  spin: number;
  color: string;
  born: number;
  life: number;
};

const COLORS = [
  "#3565ea",
  "#2e9eef",
  "#e04d70",
  "#ff9a6b",
  "#20aebd",
  "#e7b93b",
];

/**
 * A small, dependency-free confetti burst. Draws to a temporary full-screen
 * canvas and removes itself when the last particle settles.
 */
export function celebrate(lifeMs = 2600) {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, {
    position: "fixed",
    inset: "0",
    width: "100%",
    height: "100%",
    pointerEvents: "none",
    zIndex: "60",
  });
  document.body.appendChild(canvas);

  const maybeCtx = canvas.getContext("2d");
  if (!maybeCtx) {
    canvas.remove();
    return;
  }
  const ctx = maybeCtx;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = window.innerWidth;
  const height = window.innerHeight;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.scale(dpr, dpr);

  const count = Math.min(130, Math.max(70, Math.round(width / 10)));
  const particles: Particle[] = Array.from({ length: count }, (_, i) => {
    const fromLeft = i % 2 === 0;
    return {
      x: fromLeft ? width * 0.12 : width * 0.88,
      y: height * 0.42,
      vx: (fromLeft ? 1 : -1) * (1.5 + Math.random() * 4.5),
      vy: -(5 + Math.random() * 7),
      size: 4 + Math.random() * 6,
      rotation: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.3,
      color: COLORS[i % COLORS.length],
      born: performance.now(),
      life: lifeMs,
    };
  });

  let raf = 0;
  const started = performance.now();

  function frame(now: number) {
    ctx.clearRect(0, 0, width, height);
    const elapsed = now - started;

    for (const p of particles) {
      p.vy += 0.17;
      p.vx *= 0.992;
      p.x += p.vx;
      p.y += p.vy;
      p.rotation += p.spin;

      const age = now - p.born;
      const remaining = 1 - age / p.life;
      if (remaining <= 0) continue;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.globalAlpha = Math.min(1, remaining * 1.6);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore();
    }

    if (elapsed < lifeMs) {
      raf = requestAnimationFrame(frame);
    } else {
      cancelAnimationFrame(raf);
      canvas.remove();
    }
  }

  raf = requestAnimationFrame(frame);
}
