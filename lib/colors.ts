export const COURSE_COLORS = {
  indigo: {
    dot: "bg-indigo-500",
    chip: "bg-indigo-50 text-indigo-700 border-indigo-200",
    text: "text-indigo-600",
    bar: "bg-gradient-to-r from-indigo-500 to-violet-500",
    cardHover: "hover:border-indigo-300 hover:bg-indigo-50/40",
    banner: "border-indigo-200 bg-gradient-to-br from-indigo-50 via-white to-white",
  },
  violet: {
    dot: "bg-violet-500",
    chip: "bg-violet-50 text-violet-700 border-violet-200",
    text: "text-violet-600",
    bar: "bg-gradient-to-r from-violet-500 to-fuchsia-500",
    cardHover: "hover:border-violet-300 hover:bg-violet-50/40",
    banner: "border-violet-200 bg-gradient-to-br from-violet-50 via-white to-white",
  },
  fuchsia: {
    dot: "bg-fuchsia-500",
    chip: "bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200",
    text: "text-fuchsia-600",
    bar: "bg-gradient-to-r from-fuchsia-500 to-pink-500",
    cardHover: "hover:border-fuchsia-300 hover:bg-fuchsia-50/40",
    banner: "border-fuchsia-200 bg-gradient-to-br from-fuchsia-50 via-white to-white",
  },
  pink: {
    dot: "bg-pink-500",
    chip: "bg-pink-50 text-pink-700 border-pink-200",
    text: "text-pink-600",
    bar: "bg-gradient-to-r from-pink-500 to-rose-500",
    cardHover: "hover:border-pink-300 hover:bg-pink-50/40",
    banner: "border-pink-200 bg-gradient-to-br from-pink-50 via-white to-white",
  },
  rose: {
    dot: "bg-rose-500",
    chip: "bg-rose-50 text-rose-700 border-rose-200",
    text: "text-rose-600",
    bar: "bg-gradient-to-r from-rose-500 to-orange-500",
    cardHover: "hover:border-rose-300 hover:bg-rose-50/40",
    banner: "border-rose-200 bg-gradient-to-br from-rose-50 via-white to-white",
  },
  orange: {
    dot: "bg-orange-500",
    chip: "bg-orange-50 text-orange-700 border-orange-200",
    text: "text-orange-600",
    bar: "bg-gradient-to-r from-orange-500 to-amber-500",
    cardHover: "hover:border-orange-300 hover:bg-orange-50/40",
    banner: "border-orange-200 bg-gradient-to-br from-orange-50 via-white to-white",
  },
  amber: {
    dot: "bg-amber-500",
    chip: "bg-amber-50 text-amber-700 border-amber-200",
    text: "text-amber-600",
    bar: "bg-gradient-to-r from-amber-500 to-yellow-500",
    cardHover: "hover:border-amber-300 hover:bg-amber-50/40",
    banner: "border-amber-200 bg-gradient-to-br from-amber-50 via-white to-white",
  },
  lime: {
    dot: "bg-lime-500",
    chip: "bg-lime-50 text-lime-700 border-lime-200",
    text: "text-lime-600",
    bar: "bg-gradient-to-r from-lime-500 to-emerald-500",
    cardHover: "hover:border-lime-300 hover:bg-lime-50/40",
    banner: "border-lime-200 bg-gradient-to-br from-lime-50 via-white to-white",
  },
  emerald: {
    dot: "bg-emerald-500",
    chip: "bg-emerald-50 text-emerald-700 border-emerald-200",
    text: "text-emerald-600",
    bar: "bg-gradient-to-r from-emerald-500 to-teal-500",
    cardHover: "hover:border-emerald-300 hover:bg-emerald-50/40",
    banner: "border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-white",
  },
  teal: {
    dot: "bg-teal-500",
    chip: "bg-teal-50 text-teal-700 border-teal-200",
    text: "text-teal-600",
    bar: "bg-gradient-to-r from-teal-500 to-cyan-500",
    cardHover: "hover:border-teal-300 hover:bg-teal-50/40",
    banner: "border-teal-200 bg-gradient-to-br from-teal-50 via-white to-white",
  },
  cyan: {
    dot: "bg-cyan-500",
    chip: "bg-cyan-50 text-cyan-700 border-cyan-200",
    text: "text-cyan-600",
    bar: "bg-gradient-to-r from-cyan-500 to-sky-500",
    cardHover: "hover:border-cyan-300 hover:bg-cyan-50/40",
    banner: "border-cyan-200 bg-gradient-to-br from-cyan-50 via-white to-white",
  },
  sky: {
    dot: "bg-sky-500",
    chip: "bg-sky-50 text-sky-700 border-sky-200",
    text: "text-sky-600",
    bar: "bg-gradient-to-r from-sky-500 to-blue-500",
    cardHover: "hover:border-sky-300 hover:bg-sky-50/40",
    banner: "border-sky-200 bg-gradient-to-br from-sky-50 via-white to-white",
  },
  blue: {
    dot: "bg-blue-500",
    chip: "bg-blue-50 text-blue-700 border-blue-200",
    text: "text-blue-600",
    bar: "bg-gradient-to-r from-blue-500 to-indigo-500",
    cardHover: "hover:border-blue-300 hover:bg-blue-50/40",
    banner: "border-blue-200 bg-gradient-to-br from-blue-50 via-white to-white",
  },
} as const;

export type CourseColor = keyof typeof COURSE_COLORS;

export function courseColor(color: string) {
  return COURSE_COLORS[(color as CourseColor) in COURSE_COLORS ? (color as CourseColor) : "indigo"];
}

export const COURSE_COLOR_NAMES = Object.keys(COURSE_COLORS) as CourseColor[];
