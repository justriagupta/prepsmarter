// Keys are kept stable for courses already stored in the database; labels and
// tones now live in the warm Berry & Cream family.
export const COURSE_COLORS = {
  emerald: {
    label: "Berry",
    dot: "bg-berry",
    chip: "border-berry/25 bg-berry-soft text-berry-dark",
    text: "text-berry-dark",
    bar: "bg-gradient-to-r from-berry to-mulberry",
    cardHover: "hover:border-berry/35 hover:bg-berry-soft/40",
    banner: "border-berry/25 bg-gradient-to-br from-berry-soft via-white to-petal/70",
  },
  teal: {
    label: "Rose",
    dot: "bg-rose",
    chip: "border-rose/35 bg-rose/10 text-berry-dark",
    text: "text-berry-dark",
    bar: "bg-gradient-to-r from-rose to-berry",
    cardHover: "hover:border-rose/45 hover:bg-rose/10",
    banner: "border-rose/35 bg-gradient-to-br from-rose/10 via-white to-petal/60",
  },
  cyan: {
    label: "Blush",
    dot: "bg-blush",
    chip: "border-blush/45 bg-blush/15 text-berry-dark",
    text: "text-berry-dark",
    bar: "bg-gradient-to-r from-blush to-rose",
    cardHover: "hover:border-blush/55 hover:bg-blush/10",
    banner: "border-blush/40 bg-gradient-to-br from-blush/15 via-white to-petal/50",
  },
  lime: {
    label: "Coral",
    dot: "bg-coral",
    chip: "border-coral/40 bg-coral/10 text-terracotta",
    text: "text-terracotta",
    bar: "bg-gradient-to-r from-coral to-terracotta",
    cardHover: "hover:border-coral/50 hover:bg-coral/10",
    banner: "border-coral/35 bg-gradient-to-br from-coral/10 via-white to-peach-soft",
  },
  indigo: {
    label: "Mulberry",
    dot: "bg-mulberry",
    chip: "border-mulberry/30 bg-mulberry/10 text-mulberry",
    text: "text-mulberry",
    bar: "bg-gradient-to-r from-mulberry to-berry",
    cardHover: "hover:border-mulberry/40 hover:bg-mulberry/10",
    banner: "border-mulberry/30 bg-gradient-to-br from-mulberry/10 via-white to-petal/60",
  },
  violet: {
    label: "Orchid",
    dot: "bg-orchid",
    chip: "border-orchid/40 bg-orchid/10 text-mulberry",
    text: "text-mulberry",
    bar: "bg-gradient-to-r from-orchid to-rose",
    cardHover: "hover:border-orchid/45 hover:bg-orchid/10",
    banner: "border-orchid/35 bg-gradient-to-br from-orchid/10 via-white to-petal/50",
  },
  blue: {
    label: "Slate",
    dot: "bg-slate",
    chip: "border-slate/35 bg-slate/10 text-slate",
    text: "text-slate",
    bar: "bg-gradient-to-r from-slate to-ocean",
    cardHover: "hover:border-slate/45 hover:bg-slate/10",
    banner: "border-slate/35 bg-gradient-to-br from-slate/10 via-white to-success-soft",
  },
  amber: {
    label: "Apricot",
    dot: "bg-apricot",
    chip: "border-apricot/45 bg-apricot/15 text-amber",
    text: "text-amber",
    bar: "bg-gradient-to-r from-apricot to-butter",
    cardHover: "hover:border-apricot/55 hover:bg-apricot/10",
    banner: "border-apricot/40 bg-gradient-to-br from-apricot/15 via-white to-butter-soft",
  },
  sky: {
    label: "Butter",
    dot: "bg-butter",
    chip: "border-butter/55 bg-butter/20 text-amber",
    text: "text-amber",
    bar: "bg-gradient-to-r from-butter to-apricot",
    cardHover: "hover:border-butter/65 hover:bg-butter/10",
    banner: "border-butter/50 bg-gradient-to-br from-butter/15 via-white to-butter-soft",
  },
  pink: {
    label: "Lilac",
    dot: "bg-lilac",
    chip: "border-lilac/40 bg-lilac/10 text-mulberry",
    text: "text-mulberry",
    bar: "bg-gradient-to-r from-lilac to-berry",
    cardHover: "hover:border-lilac/45 hover:bg-lilac/10",
    banner: "border-lilac/35 bg-gradient-to-br from-lilac/10 via-white to-petal/50",
  },
  orange: {
    label: "Peach",
    dot: "bg-peach",
    chip: "border-peach/50 bg-peach-soft text-terracotta",
    text: "text-terracotta",
    bar: "bg-gradient-to-r from-peach to-coral",
    cardHover: "hover:border-peach/60 hover:bg-peach-soft/70",
    banner: "border-peach/45 bg-gradient-to-br from-peach-soft via-white to-white",
  },
  fuchsia: {
    label: "Ocean",
    dot: "bg-ocean",
    chip: "border-ocean/35 bg-ocean/10 text-success",
    text: "text-success",
    bar: "bg-gradient-to-r from-ocean to-success",
    cardHover: "hover:border-ocean/45 hover:bg-ocean/10",
    banner: "border-ocean/30 bg-gradient-to-br from-ocean/10 via-white to-success-soft",
  },
  rose: {
    label: "Sand",
    dot: "bg-sand",
    chip: "border-sand/60 bg-sand/25 text-amber",
    text: "text-amber",
    bar: "bg-gradient-to-r from-sand to-terracotta",
    cardHover: "hover:border-sand/70 hover:bg-sand/15",
    banner: "border-sand/55 bg-gradient-to-br from-sand/20 via-white to-peach-soft",
  },
} as const;

export type CourseColor = keyof typeof COURSE_COLORS;

export function courseColor(color: string) {
  return COURSE_COLORS[(color as CourseColor) in COURSE_COLORS ? (color as CourseColor) : "emerald"];
}

export const COURSE_COLOR_NAMES = Object.keys(COURSE_COLORS) as CourseColor[];
