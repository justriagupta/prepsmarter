"use client";

import { useSyncExternalStore } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { isSoundEnabled, setSoundEnabled, SOUND_CHANGE_EVENT } from "@/lib/sound";

function subscribe(onChange: () => void) {
  window.addEventListener(SOUND_CHANGE_EVENT, onChange);
  return () => window.removeEventListener(SOUND_CHANGE_EVENT, onChange);
}

export function SoundToggle() {
  const enabled = useSyncExternalStore(subscribe, isSoundEnabled, () => true);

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
            Little chimes on correct answers and at the end of a quiz. Your
            choice is remembered on this browser.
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
    </section>
  );
}
