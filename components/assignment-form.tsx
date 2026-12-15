import { createAssignment } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import type { Course } from "@/lib/db/schema";

export function AssignmentForm({
  courses,
  defaultCourseId = "",
}: {
  courses: Course[];
  defaultCourseId?: string;
}) {
  return (
    <form
      action={createAssignment}
      className="flex flex-col gap-2 rounded-xl border border-dashed border-stone-300 bg-stone-50/60 p-3"
    >
      <input
        name="title"
        required
        maxLength={200}
        placeholder="What do you need to do?"
        className="h-9 w-full min-w-0 rounded-lg border border-stone-300 bg-white px-3 text-sm outline-none placeholder:text-stone-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
      />
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <input
          type="datetime-local"
          name="dueAt"
          aria-label="Due date"
          className="h-9 w-full min-w-0 rounded-lg border border-stone-300 bg-white px-2.5 text-sm text-stone-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
        />
        <select
          name="courseId"
          defaultValue={defaultCourseId}
          aria-label="Course"
          className="h-9 w-full min-w-0 rounded-lg border border-stone-300 bg-white px-2.5 text-sm text-stone-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
        >
          <option value="">No course</option>
          {courses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.name}
            </option>
          ))}
        </select>
      </div>
      <div className="flex justify-end">
        <SubmitButton size="sm">Add assignment</SubmitButton>
      </div>
    </form>
  );
}
