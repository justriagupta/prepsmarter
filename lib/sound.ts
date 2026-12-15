const STORAGE_KEY = "prepsmarter:sound";

export const SOUND_CHANGE_EVENT = "prepsmarter:sound-change";

export function isSoundEnabled(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled: boolean) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, enabled ? "on" : "off");
  } catch {
    // Storage can be unavailable (private mode); the toggle still works this session.
  }
  window.dispatchEvent(new CustomEvent(SOUND_CHANGE_EVENT, { detail: enabled }));
  if (enabled) playCorrect(0);
}

let context: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!context) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
  }
  if (context.state === "suspended") void context.resume();
  return context;
}

function tone(
  ac: AudioContext,
  frequency: number,
  at: number,
  duration: number,
  type: OscillatorType,
  volume: number,
) {
  const start = ac.currentTime + at;
  const osc = ac.createOscillator();
  const gain = ac.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

/** A bright two-note ding. Higher combos raise the pitch, so streaks sound like progress. */
export function playCorrect(combo = 0) {
  if (!isSoundEnabled()) return;
  const ac = audio();
  if (!ac) return;
  const step = Math.min(combo, 7);
  const root = 659.25 * Math.pow(2, step / 12);
  tone(ac, root, 0, 0.14, "triangle", 0.09);
  tone(ac, root * 1.335, 0.07, 0.16, "triangle", 0.08);
}

/** A soft descending thud — noticeable, not punishing. */
export function playWrong() {
  if (!isSoundEnabled()) return;
  const ac = audio();
  if (!ac) return;
  tone(ac, 233.08, 0, 0.15, "sine", 0.07);
  tone(ac, 174.61, 0.09, 0.2, "sine", 0.06);
}

/** Four-note fanfare for the results screen. */
export function playComplete() {
  if (!isSoundEnabled()) return;
  const ac = audio();
  if (!ac) return;
  [523.25, 659.25, 783.99, 1046.5].forEach((frequency, i) => {
    tone(ac, frequency, i * 0.095, 0.24, "triangle", 0.08);
  });
}

/** Used by the settings toggle so people can hear what they turned on. */
export function playPreview() {
  playCorrect(0);
}
