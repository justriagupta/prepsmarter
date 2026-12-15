const SOUND_KEY = "prepsmarter:sound";
const STYLE_KEY = "prepsmarter:sound-style";

export const SOUND_CHANGE_EVENT = "prepsmarter:sound-change";

export type SoundStyle = "warm" | "bright" | "classic";

export function isSoundEnabled(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem(SOUND_KEY) !== "off";
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled: boolean) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SOUND_KEY, enabled ? "on" : "off");
  } catch {
    // Storage can be unavailable (private mode); the toggle still works this session.
  }
  window.dispatchEvent(new CustomEvent(SOUND_CHANGE_EVENT, { detail: enabled }));
  if (enabled) playPreview();
}

export function getSoundStyle(): SoundStyle {
  if (typeof window === "undefined") return "warm";
  try {
    const stored = window.localStorage.getItem(STYLE_KEY);
    return stored === "bright" || stored === "classic" || stored === "warm"
      ? stored
      : "warm";
  } catch {
    return "warm";
  }
}

export function setSoundStyle(style: SoundStyle) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STYLE_KEY, style);
  } catch {
    // Storage can be unavailable (private mode); the choice still works this session.
  }
  window.dispatchEvent(new CustomEvent(SOUND_CHANGE_EVENT, { detail: style }));
  playPreview();
}

let audioContext: AudioContext | null = null;
let master: GainNode | null = null;

type AudioSessionType = "auto" | "playback" | "transient" | "transient-solo" | "ambient" | "play-and-record";

/**
 * Safari on iOS starts web audio in the "ambient" session, which the
 * Ring/Silent switch mutes. Declaring a playback session keeps chimes
 * audible even when the phone is on silent. The API is Safari-only, so
 * every access is guarded.
 */
function configureAudioSession() {
  if (typeof navigator === "undefined") return;
  const session = (navigator as Navigator & { audioSession?: { type: AudioSessionType } })
    .audioSession;
  if (!session) return;
  try {
    session.type = "playback";
  } catch {
    // The property can be read-only in older implementations.
  }
}

/** Start one silent sample so iOS unlocks the context on the first gesture. */
function prime(ac: AudioContext) {
  try {
    const source = ac.createBufferSource();
    source.buffer = ac.createBuffer(1, 1, ac.sampleRate);
    source.connect(ac.destination);
    source.start(0);
  } catch {
    // A failed prime must never block the real chime.
  }
}

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  configureAudioSession();

  if (!audioContext) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctor) return null;
    audioContext = new Ctor();
    prime(audioContext);
  }
  if (audioContext.state !== "running") void audioContext.resume();
  return audioContext;
}

/** A short synthetic room so notes ring out instead of stopping dead. */
function impulse(ac: AudioContext): AudioBuffer {
  const seconds = 1.3;
  const length = Math.floor(ac.sampleRate * seconds);
  const buffer = ac.createBuffer(2, length, ac.sampleRate);
  for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2.6);
    }
  }
  return buffer;
}

/** Notes go through a dry/wet pair, so everything shares one gentle reverb. */
function output(ac: AudioContext): GainNode {
  if (master) return master;

  const input = ac.createGain();
  const dry = ac.createGain();
  const wet = ac.createGain();
  const convolver = ac.createConvolver();

  dry.gain.value = 0.9;
  wet.gain.value = 0.26;
  convolver.buffer = impulse(ac);

  input.connect(dry).connect(ac.destination);
  input.connect(convolver).connect(wet).connect(ac.destination);

  master = input;
  return master;
}

/** Warm wooden mallet: a sine body with a short, bright strike on top. */
function marimba(
  ac: AudioContext,
  out: GainNode,
  frequency: number,
  at: number,
  decay: number,
  volume: number,
) {
  const start = ac.currentTime + at;

  const body = ac.createOscillator();
  const bodyGain = ac.createGain();
  body.type = "sine";
  body.frequency.setValueAtTime(frequency, start);
  bodyGain.gain.setValueAtTime(0.0001, start);
  bodyGain.gain.exponentialRampToValueAtTime(volume, start + 0.006);
  bodyGain.gain.exponentialRampToValueAtTime(0.0001, start + decay);
  body.connect(bodyGain).connect(out);
  body.start(start);
  body.stop(start + decay + 0.05);

  const strike = ac.createOscillator();
  const strikeGain = ac.createGain();
  strike.type = "sine";
  strike.frequency.setValueAtTime(frequency * 3.98, start);
  strikeGain.gain.setValueAtTime(0.0001, start);
  strikeGain.gain.exponentialRampToValueAtTime(volume * 0.3, start + 0.004);
  strikeGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.085);
  strike.connect(strikeGain).connect(out);
  strike.start(start);
  strike.stop(start + 0.12);
}

const BELL_PARTIALS = [
  { ratio: 1, gain: 1, decay: 1 },
  { ratio: 2, gain: 0.42, decay: 0.7 },
  { ratio: 2.76, gain: 0.26, decay: 0.52 },
  { ratio: 5.4, gain: 0.1, decay: 0.32 },
];

/** Glassy bell built from inharmonic partials, each fading at its own rate. */
function bell(
  ac: AudioContext,
  out: GainNode,
  frequency: number,
  at: number,
  decay: number,
  volume: number,
) {
  const start = ac.currentTime + at;

  for (const partial of BELL_PARTIALS) {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(frequency * partial.ratio, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(
      Math.max(0.0002, volume * partial.gain),
      start + 0.005,
    );
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      start + decay * partial.decay,
    );
    osc.connect(gain).connect(out);
    osc.start(start);
    osc.stop(start + decay * partial.decay + 0.05);
  }
}

/** The original two-tone triangle blip, kept as an option. */
function blip(
  ac: AudioContext,
  out: GainNode,
  frequency: number,
  at: number,
  duration: number,
  volume: number,
) {
  const start = ac.currentTime + at;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain).connect(out);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

function live(): { ac: AudioContext; out: GainNode; style: SoundStyle } | null {
  if (!isSoundEnabled()) return null;
  const ac = audio();
  if (!ac) return null;
  return { ac, out: output(ac), style: getSoundStyle() };
}

/** A short confirmation. Higher combos raise the pitch, so runs feel like progress. */
export function playCorrect(combo = 0) {
  const sound = live();
  if (!sound) return;
  const { ac, out, style } = sound;

  const step = Math.min(combo, 7);
  const root = 523.25 * Math.pow(2, step / 12);

  if (style === "bright") {
    bell(ac, out, root, 0, 1.1, 0.065);
    bell(ac, out, root * 2, 0.055, 0.6, 0.025);
    return;
  }

  if (style === "classic") {
    blip(ac, out, root * 1.26, 0, 0.14, 0.09);
    blip(ac, out, root * 1.68, 0.07, 0.16, 0.08);
    return;
  }

  marimba(ac, out, root, 0, 0.45, 0.095);
  marimba(ac, out, root * 1.5, 0.075, 0.55, 0.08);
}

/** Low and soft — noticeable, never punishing. */
export function playWrong() {
  const sound = live();
  if (!sound) return;
  const { ac, out, style } = sound;

  if (style === "bright") {
    bell(ac, out, 174.61, 0, 0.5, 0.035);
    bell(ac, out, 146.83, 0.1, 0.55, 0.03);
    return;
  }

  if (style === "classic") {
    blip(ac, out, 233.08, 0, 0.15, 0.07);
    blip(ac, out, 174.61, 0.09, 0.2, 0.06);
    return;
  }

  marimba(ac, out, 196, 0, 0.3, 0.075);
  marimba(ac, out, 155.56, 0.09, 0.4, 0.065);
}

/**
 * A single soft note for "again" and "hard", so ratings still sound like
 * acknowledgement without pretending a miss went well.
 */
export function playRate(rating: "again" | "hard" | "good" | "easy") {
  if (rating === "good" || rating === "easy") {
    playCorrect(rating === "easy" ? 4 : 1);
    return;
  }

  const sound = live();
  if (!sound) return;
  const { ac, out, style } = sound;
  const frequency = rating === "again" ? 261.63 : 329.63;

  if (style === "bright") {
    bell(ac, out, frequency, 0, 0.5, 0.03);
    return;
  }

  if (style === "classic") {
    blip(ac, out, frequency, 0, 0.14, 0.05);
    return;
  }

  marimba(ac, out, frequency, 0, 0.4, 0.06);
}

/**
 * The end-of-quiz moment: a rising four-note figure with a longer final note
 * and a low bed underneath. Around 1.5 seconds, plus the room tail.
 */
export function playComplete() {
  const sound = live();
  if (!sound) return;
  const { ac, out, style } = sound;

  const notes = [523.25, 659.25, 783.99, 1046.5];

  if (style === "bright") {
    notes.forEach((frequency, i) => {
      bell(ac, out, frequency, i * 0.13, i === notes.length - 1 ? 2 : 1.1, 0.055);
    });
    bell(ac, out, 1567.98, 0.5, 1.3, 0.022);
    return;
  }

  if (style === "classic") {
    notes.forEach((frequency, i) => {
      blip(ac, out, frequency, i * 0.095, i === notes.length - 1 ? 0.8 : 0.26, 0.075);
    });
    blip(ac, out, 523.25, 0.38, 1, 0.045);
    return;
  }

  notes.forEach((frequency, i) => {
    marimba(ac, out, frequency, i * 0.11, i === notes.length - 1 ? 1.2 : 0.6, 0.08);
  });
  marimba(ac, out, 261.63, 0, 1.6, 0.055);
  marimba(ac, out, 1318.51, 0.44, 0.8, 0.035);
}

/** Used by the settings picker so people can hear what they chose. */
export function playPreview() {
  playCorrect(0);
}

/**
 * Warm up audio on the first tap/click/keypress of a page that can make
 * sound. iOS only allows an AudioContext to start from a user gesture, and
 * doing it here means the first answer chime is not the thing that has to
 * wake the context up.
 */
if (typeof window !== "undefined") {
  const flag = "__prepsmarterAudioUnlock";
  const tagged = window as Window & { [flag]?: boolean };
  if (!tagged[flag]) {
    tagged[flag] = true;

    const unlock = () => {
      configureAudioSession();
      if (isSoundEnabled()) audio();
      window.removeEventListener("pointerdown", unlock, true);
      window.removeEventListener("touchend", unlock, true);
      window.removeEventListener("keydown", unlock, true);
    };

    window.addEventListener("pointerdown", unlock, { capture: true, passive: true });
    window.addEventListener("touchend", unlock, { capture: true, passive: true });
    window.addEventListener("keydown", unlock, { capture: true, passive: true });
  }
}
