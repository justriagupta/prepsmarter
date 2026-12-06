import { createCourse } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import { COURSE_COLORS, type CourseColor } from "@/components/course-badge";

export function CourseForm() {
  return (
    <form
      action={createCourse}
      className="flex flex-col gap-2 rounded-xl border border-dashed border-stone-300 bg-stone-50/60 p-3"
    >
      <input
        name="name"
        required
        maxLength={80}
        placeholder="Course name, e.g. Organic Chemistry"
        className="h-9 rounded-lg border border-stone-300 bg-white px-3 text-sm outline-none placeholder:text-stone-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
      />
      <div className="flex items-center justify-between gap-2">
        <select
          name="color"
          aria-label="Course color"
          defaultValue="indigo"
          className="h-9 rounded-lg border border-stone-300 bg-white px-2.5 text-sm text-stone-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
        >
          {(Object.keys(COURSE_COLORS) as CourseColor[]).map((color) => (
            <option key={color} value={color}>
              {color[0].toUpperCase() + color.slice(1)}
            </option>
          ))}
        </select>
        <SubmitButton size="sm">Add course</SubmitButton>
      </div>
    </form>
  );
}
