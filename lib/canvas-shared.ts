export const UPCOMING_DAY_OPTIONS = [14, 30, 60, 120] as const;
export type UpcomingDays = (typeof UPCOMING_DAY_OPTIONS)[number];

export type CanvasFilters = {
  upcomingDays: number;
  includeCompleted: boolean;
  includeNoDueDate: boolean;
};

export const DEFAULT_CANVAS_FILTERS: CanvasFilters = {
  upcomingDays: 30,
  includeCompleted: false,
  includeNoDueDate: false,
};

export function sanitizeCanvasFilters(input?: Partial<CanvasFilters> | null): CanvasFilters {
  const upcomingDays = (UPCOMING_DAY_OPTIONS as readonly number[]).includes(
    Number(input?.upcomingDays),
  )
    ? Number(input?.upcomingDays)
    : DEFAULT_CANVAS_FILTERS.upcomingDays;

  return {
    upcomingDays,
    includeCompleted:
      typeof input?.includeCompleted === "boolean"
        ? input.includeCompleted
        : DEFAULT_CANVAS_FILTERS.includeCompleted,
    includeNoDueDate:
      typeof input?.includeNoDueDate === "boolean"
        ? input.includeNoDueDate
        : DEFAULT_CANVAS_FILTERS.includeNoDueDate,
  };
}

/** A sanitized, plain-text submission comment stored alongside a Canvas assignment. */
export type CanvasSubmissionComment = {
  id: string | null;
  author: string | null;
  body: string;
  createdAt: string | null;
};

export const CANVAS_DESCRIPTION_MAX_LENGTH = 4000;
export const CANVAS_COMMENT_MAX_LENGTH = 2000;
export const CANVAS_MAX_COMMENTS = 20;

const HTML_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  hellip: "…",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
  bull: "•",
  middot: "·",
  copy: "©",
  reg: "®",
  trade: "™",
};

function decodeHtmlEntities(value: string): string {
  return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]+);/gi, (match, entity: string) => {
    const lower = entity.toLowerCase();
    if (lower.startsWith("#x")) {
      const code = Number.parseInt(lower.slice(2), 16);
      if (Number.isFinite(code) && code > 0 && code <= 0x10ffff) {
        try {
          return String.fromCodePoint(code);
        } catch {
          return match;
        }
      }
      return match;
    }
    if (lower.startsWith("#")) {
      const code = Number.parseInt(lower.slice(1), 10);
      if (Number.isFinite(code) && code > 0 && code <= 0x10ffff) {
        try {
          return String.fromCodePoint(code);
        } catch {
          return match;
        }
      }
      return match;
    }
    return HTML_ENTITIES[lower] ?? match;
  });
}

/**
 * Canvas sends assignment descriptions and comments as HTML fragments. Strip
 * markup to readable plain text so anything from Canvas is safe to render as
 * text and never introduces active content into PrepSmarter.
 */
export function canvasHtmlToText(
  value: string | null | undefined,
  maxLength = CANVAS_DESCRIPTION_MAX_LENGTH,
): string | null {
  if (typeof value !== "string") return null;

  const stripped = value
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|section|article|header|footer|h[1-6]|li|tr|blockquote|pre)>/gi, "\n")
    .replace(/<\/(td|th)>/gi, " ")
    .replace(/<li\b[^>]*>/gi, "\n• ")
    .replace(/<[^>]*>/g, "");

  const text = decodeHtmlEntities(stripped)
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[ \t\f\v]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (!text) return null;
  if (text.length > maxLength) {
    return `${text.slice(0, maxLength - 1).trimEnd()}…`;
  }
  return text;
}

export function trimNumber(value: number): string {
  if (!Number.isFinite(value)) return "";
  const rounded = Math.round(value * 100) / 100;
  return String(rounded);
}

/** Compact grade label for an assignment row, e.g. "A · 18/20" or "92%". */
export function formatAssignmentGrade(input: {
  score?: number | null;
  pointsPossible?: number | null;
  grade?: string | null;
}): string | null {
  const score =
    typeof input.score === "number" && Number.isFinite(input.score) ? input.score : null;
  const points =
    typeof input.pointsPossible === "number" &&
    Number.isFinite(input.pointsPossible) &&
    input.pointsPossible > 0
      ? input.pointsPossible
      : null;
  const rawGrade = typeof input.grade === "string" ? input.grade.trim() : "";

  let gradeText = rawGrade;
  const parts: string[] = [];

  if (score !== null && points !== null) {
    if (
      gradeText &&
      /^\d+(\.\d+)?$/.test(gradeText) &&
      Math.abs(Number(gradeText) - score) < 0.005
    ) {
      gradeText = "";
    }
    parts.push(`${trimNumber(score)}/${trimNumber(points)}`);
  } else if (score !== null && !gradeText) {
    parts.push(trimNumber(score));
  }

  if (gradeText) parts.unshift(gradeText);
  return parts.length > 0 ? parts.join(" · ") : null;
}

/** Compact course grade label, e.g. "A · 92.4%" or "88%". */
export function formatCourseGrade(
  grade: string | null | undefined,
  score: number | null | undefined,
): string | null {
  const gradeText = typeof grade === "string" ? grade.trim() : "";
  const scoreValue =
    typeof score === "number" && Number.isFinite(score) ? trimNumber(score) : null;

  if (gradeText && scoreValue !== null) {
    if (gradeText.includes("%")) return gradeText;
    return `${gradeText} · ${scoreValue}%`;
  }
  if (gradeText) return gradeText;
  if (scoreValue !== null) return `${scoreValue}%`;
  return null;
}
