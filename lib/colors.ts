// Keys are kept stable for courses already stored in the database; labels and
// tones now live in the bright Bluebird & Peach family.
export const COURSE_COLORS = {
  emerald: {
    label: "Cobalt",
    dot: "bg-bluebird",
    chip: "border-bluebird/25 bg-bluebird/10 text-bluebird-dark",
    text: "text-bluebird-dark",
    bar: "bg-gradient-to-r from-bluebird to-sky-blue",
    cardHover: "hover:border-bluebird/35 hover:bg-cloud/45",
    banner: "border-bluebird/25 bg-gradient-to-br from-bluebird-soft via-white to-cloud/45",
  },
  teal: {
    label: "Sky",
    dot: "bg-sky-blue",
    chip: "border-sky-blue/35 bg-sky-blue/10 text-bluebird-dark",
    text: "text-bluebird-dark",
    bar: "bg-gradient-to-r from-sky-blue to-bluebird",
    cardHover: "hover:border-sky-blue/45 hover:bg-sky-blue/10",
    banner: "border-sky-blue/35 bg-gradient-to-br from-sky-blue/10 via-white to-cloud/40",
  },
  cyan: {
    label: "Aqua",
    dot: "bg-aqua",
    chip: "border-aqua/40 bg-aqua/10 text-success",
    text: "text-success",
    bar: "bg-gradient-to-r from-aqua to-sky-blue",
    cardHover: "hover:border-aqua/45 hover:bg-aqua/10",
    banner: "border-aqua/35 bg-gradient-to-br from-aqua/10 via-white to-cloud/30",
  },
  lime: {
    label: "Periwinkle",
    dot: "bg-periwinkle",
    chip: "border-periwinkle/30 bg-periwinkle/10 text-periwinkle",
    text: "text-periwinkle",
    bar: "bg-gradient-to-r from-periwinkle to-lilac",
    cardHover: "hover:border-periwinkle/40 hover:bg-periwinkle/10",
    banner: "border-periwinkle/30 bg-gradient-to-br from-periwinkle/10 via-white to-cloud/45",
  },
  indigo: {
    label: "Lilac",
    dot: "bg-lilac",
    chip: "border-lilac/40 bg-lilac/15 text-periwinkle",
    text: "text-periwinkle",
    bar: "bg-gradient-to-r from-lilac to-periwinkle",
    cardHover: "hover:border-lilac/45 hover:bg-lilac/10",
    banner: "border-lilac/35 bg-gradient-to-br from-lilac/15 via-white to-cloud/30",
  },
  violet: {
    label: "Orchid",
    dot: "bg-orchid",
    chip: "border-orchid/35 bg-orchid/10 text-coral-dark",
    text: "text-coral-dark",
    bar: "bg-gradient-to-r from-orchid to-rose",
    cardHover: "hover:border-orchid/45 hover:bg-orchid/10",
    banner: "border-orchid/30 bg-gradient-to-br from-orchid/10 via-white to-blush/15",
  },
  blue: {
    label: "Slate",
    dot: "bg-slate",
    chip: "border-slate/30 bg-slate/10 text-slate",
    text: "text-slate",
    bar: "bg-gradient-to-r from-slate to-periwinkle",
    cardHover: "hover:border-slate/40 hover:bg-slate/10",
    banner: "border-slate/30 bg-gradient-to-br from-slate/10 via-white to-cloud/40",
  },
  amber: {
    label: "Apricot",
    dot: "bg-apricot",
    chip: "border-apricot/40 bg-apricot/15 text-peach-deep",
    text: "text-peach-deep",
    bar: "bg-gradient-to-r from-apricot to-peach",
    cardHover: "hover:border-apricot/50 hover:bg-apricot/10",
    banner: "border-apricot/35 bg-gradient-to-br from-apricot/15 via-white to-peach-soft",
  },
  sky: {
    label: "Butter",
    dot: "bg-butter",
    chip: "border-butter/45 bg-butter/15 text-peach-deep",
    text: "text-peach-deep",
    bar: "bg-gradient-to-r from-butter to-apricot",
    cardHover: "hover:border-butter/55 hover:bg-butter/10",
    banner: "border-butter/40 bg-gradient-to-br from-butter/15 via-white to-peach-soft",
  },
  pink: {
    label: "Blush",
    dot: "bg-blush",
    chip: "border-blush/40 bg-blush/15 text-coral-dark",
    text: "text-coral-dark",
    bar: "bg-gradient-to-r from-blush to-rose",
    cardHover: "hover:border-blush/50 hover:bg-blush/10",
    banner: "border-blush/35 bg-gradient-to-br from-blush/15 via-white to-peach-soft",
  },
  orange: {
    label: "Peach",
    dot: "bg-peach",
    chip: "border-peach/45 bg-peach-soft text-peach-deep",
    text: "text-peach-deep",
    bar: "bg-gradient-to-r from-peach to-apricot",
    cardHover: "hover:border-peach/60 hover:bg-peach-soft/70",
    banner: "border-peach/45 bg-gradient-to-br from-peach-soft via-white to-white",
  },
  fuchsia: {
    label: "Rose",
    dot: "bg-rose",
    chip: "border-rose/35 bg-rose/10 text-coral-dark",
    text: "text-coral-dark",
    bar: "bg-gradient-to-r from-rose to-blush",
    cardHover: "hover:border-rose/45 hover:bg-rose/10",
    banner: "border-rose/30 bg-gradient-to-br from-rose/10 via-white to-peach-soft",
  },
  rose: {
    label: "Coral",
    dot: "bg-coral",
    chip: "border-coral/30 bg-coral-soft text-coral-dark",
    text: "text-coral-dark",
    bar: "bg-gradient-to-r from-coral to-peach",
    cardHover: "hover:border-coral/40 hover:bg-coral-soft/70",
    banner: "border-coral/30 bg-gradient-to-br from-coral-soft via-white to-white",
  },
} as const;

export type CourseColor = keyof typeof COURSE_COLORS;

export function courseColor(color: string) {
  return COURSE_COLORS[(color as CourseColor) in COURSE_COLORS ? (color as CourseColor) : "emerald"];
}

export const COURSE_COLOR_NAMES = Object.keys(COURSE_COLORS) as CourseColor[];
