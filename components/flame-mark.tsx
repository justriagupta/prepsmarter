type FlameMarkProps = {
  /** Unique per page, so the gradients never collide. */
  id: string;
  className?: string;
  animated?: boolean;
};

/**
 * A layered flame instead of a single-color icon: orange/red outside, amber
 * inside, and a warm core. It scales down to a favicon and up to the streak
 * card without losing the shape.
 */
export function FlameMark({ id, className = "", animated = false }: FlameMarkProps) {
  const outer = `${id}-outer`;
  const inner = `${id}-inner`;

  return (
    <svg
      viewBox="0 0 24 24"
      className={`${className} ${animated ? "anim-flame" : ""}`}
      aria-hidden
      focusable="false"
    >
      <defs>
        <linearGradient id={outer} x1="12" y1="2" x2="12" y2="23" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fb923c" />
          <stop offset="0.55" stopColor="#f97316" />
          <stop offset="1" stopColor="#dc2626" />
        </linearGradient>
        <linearGradient id={inner} x1="12" y1="11" x2="12" y2="21" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fde68a" />
          <stop offset="0.6" stopColor="#fbbf24" />
          <stop offset="1" stopColor="#f59e0b" />
        </linearGradient>
      </defs>
      <path
        d="M12 2c.6 3.4-2.7 5.1-2.7 8.2 0 1.5.9 2.6 2.1 3.1-.3-2.3 1.2-3.7 2.4-5.3 1.8 2.1 3.6 4.6 3.6 7.6 0 4.1-3.4 7.4-7.4 7.4S2.6 19.7 2.6 15.6c0-4.2 3.5-6.5 5.9-9.2C10.2 4 11.4 3 12 2Z"
        fill={`url(#${outer})`}
      />
      <path
        d="M12 11.5c.5 2.4-2.2 3.6-2.2 5.6 0 1.6 1 2.8 2.2 3.3-.2-2 .9-3.1 1.9-4.4 1 1.5 1.9 3 1.9 4.6 0 2.4-2.1 4.4-4.6 4.4s-4.6-2-4.6-4.4c0-2.8 2.3-4.4 3.8-6.2.8-1 1.3-1.9 1.6-2.9Z"
        fill={`url(#${inner})`}
      />
      <ellipse cx="12" cy="18.7" rx="1.9" ry="2.3" fill="#fef3c7" opacity="0.8" />
    </svg>
  );
}
