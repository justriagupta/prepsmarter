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
