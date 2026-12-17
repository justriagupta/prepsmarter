import { createCourse } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import { COURSE_COLORS, COURSE_COLOR_NAMES } from "@/lib/colors";

export function CourseForm() {
  return (
    <form
      action={createCourse}
      className="flex flex-col gap-3 rounded-xl border border-dashed border-stone-300 bg-white/60 p-3"
    >
      <input
        name="name"
        required
        maxLength={80}
        placeholder="Course name, e.g. Organic Chemistry"
        className="h-9 w-full min-w-0 rounded-lg border border-stone-300 bg-white px-3 text-sm outline-none placeholder:text-stone-400 focus:border-bluebird focus:ring-2 focus:ring-bluebird/15"
      />

      <fieldset>
        <legend className="mb-1.5 text-xs font-medium text-stone-500">Color</legend>
        <div className="grid grid-cols-7 justify-items-center gap-2">
          {COURSE_COLOR_NAMES.map((color) => (
            <label
              key={color}
              className="cursor-pointer"
              title={COURSE_COLORS[color].label}
              aria-label={COURSE_COLORS[color].label}
            >
              <input
                type="radio"
                name="color"
                value={color}
                defaultChecked={color === "emerald"}
                className="peer sr-only"
              />
              <span
                className={`block size-6 rounded-full ring-offset-2 transition-transform peer-checked:ring-2 peer-checked:ring-stone-500 peer-checked:ring-offset-stone-50 peer-focus-visible:ring-2 hover:scale-110 ${COURSE_COLORS[color].dot}`}
              />
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex justify-end">
        <SubmitButton size="sm">Add course</SubmitButton>
      </div>
    </form>
  );
}
