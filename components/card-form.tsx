import { createCard } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";

export function CardForm({ deckId }: { deckId: string }) {
  return (
    <form
      action={createCard}
      className="flex flex-col gap-2 rounded-xl border border-dashed border-stone-300 bg-stone-50/60 p-3"
    >
      <input type="hidden" name="deckId" value={deckId} />
      <div className="grid gap-2 sm:grid-cols-2">
        <textarea
          name="front"
          required
          maxLength={500}
          rows={2}
          placeholder="Front — question or term"
          className="w-full resize-none rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none placeholder:text-stone-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
        />
        <textarea
          name="back"
          required
          maxLength={1000}
          rows={2}
          placeholder="Back — answer or definition"
          className="w-full resize-none rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none placeholder:text-stone-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
        />
      </div>
      <div className="flex justify-end">
        <SubmitButton size="sm">Add card</SubmitButton>
      </div>
    </form>
  );
}
