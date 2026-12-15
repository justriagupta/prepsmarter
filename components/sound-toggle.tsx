"use client";

import { useSyncExternalStore } from "react";
import { Volume2, VolumeX } from "lucide-react";
import {
  getSoundStyle,
  isSoundEnabled,
  playComplete,
  playPreview,
  setSoundEnabled,
  setSoundStyle,
  SOUND_CHANGE_EVENT,
  type SoundStyle,
} from "@/lib/sound";

const STYLES: { value: SoundStyle; label: string; hint: string }[] = [
  { value: "warm", label: "Warm", hint: "Soft wooden mallet." },
  { value: "bright", label: "Bright", hint: "Glassy bell." },
  { value: "classic", label: "Classic", hint: "Original blip." },
];

function subscribe(onChange: () => void) {
  window.addEventListener(SOUND_CHANGE_EVENT, onChange);
  return () => window.removeEventListener(SOUND_CHANGE_EVENT, onChange);
}

export function SoundToggle() {
  const enabled = useSyncExternalStore(subscribe, isSoundEnabled, () => true);
  const style = useSyncExternalStore(
    subscribe,
    getSoundStyle,
    () => "warm" as SoundStyle,
  );

  const hint = STYLES.find((option) => option.value === style)?.hint ?? STYLES[0].hint;

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            {enabled ? (
              <Volume2 className="size-4 text-indigo-500" />
            ) : (
              <VolumeX className="size-4 text-stone-400" />
            )}
            Sound effects
          </h2>
          <p className="mt-2 text-sm text-stone-600">
            Little chimes on answers and at the end of a quiz. Your choice is
            remembered on this browser.
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label="Sound effects"
          onClick={() => setSoundEnabled(!enabled)}
          className={`mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors ${
            enabled ? "bg-indigo-600" : "bg-stone-300"
          }`}
        >
          <span
            className={`size-5 rounded-full bg-white shadow-sm transition-transform ${
              enabled ? "translate-x-5" : "translate-x-0"
            }`}
          />
        </button>
      </div>

      <div className="mt-4 border-t border-stone-100 pt-4">
        <p className="text-xs font-medium text-stone-500">Chime style</p>
        <div
          role="group"
          aria-label="Chime style"
          className="mt-2 grid grid-cols-3 gap-1 rounded-xl bg-stone-100 p-1"
        >
          {STYLES.map((option) => {
            const active = style === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => setSoundStyle(option.value)}
                className={`rounded-lg px-1 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "bg-white text-stone-900 shadow-sm"
                    : "text-stone-500 hover:text-stone-800"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
        <div className="mt-2.5 flex items-center justify-between gap-2">
          <p className="text-xs text-stone-500">{hint}</p>
          <div className="flex shrink-0 gap-1">
            <button
              type="button"
              onClick={playPreview}
              disabled={!enabled}
              aria-label="Preview answer chime"
              className="rounded-lg border border-stone-200 px-2 py-1 text-xs font-medium text-stone-600 transition-colors hover:border-stone-300 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Answer
            </button>
            <button
              type="button"
              onClick={playComplete}
              disabled={!enabled}
              aria-label="Preview finish chime"
              className="rounded-lg border border-stone-200 px-2 py-1 text-xs font-medium text-stone-600 transition-colors hover:border-stone-300 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Finish
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
