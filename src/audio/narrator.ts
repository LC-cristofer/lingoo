import { audioSrc } from "@/domain/trail/audio-id";
import type { Narration, Segment } from "@/domain/trail/schema";

export type SfxName =
  | "correct" | "retry" | "star" | "chest" | "tap"
  | "whoosh" | "celebrate" | "reveal" | "yawn" | "stretch" | "pop" | "steps" | "bell"
  | "blocks" | "pages" | "water" | "leaves" | "obra" | "dive" | "grow" | "thread" | "night";

export interface Narrator {
  /** Call from a user gesture (tap or click): audio stays silent until then. */
  unlock(): void;
  /**
   * Plays each segment in order. A newer playNarration or stop() cancels the rest.
   * With `ifIdle`, it is dropped instead when another narration is still going (it never interrupts one).
   */
  playNarration(narration: Narration, options?: { ifIdle?: boolean }): Promise<void>;
  /** Warms the browser cache with each segment's recording (fire-and-forget; works before unlock). */
  preload(narrations: Narration[]): void;
  /** Fire-and-forget sound effect on top of the voice; a no-op before unlock. */
  playSfx(name: SfxName): void;
  /** Silences the voice and any sound effect that is still playing. */
  stop(): void;
  isUnlocked(): boolean;
  /** True while a narration is going (sound effects do not count). The background music ducks on it. */
  isSpeaking(): boolean;
  /** Calls `listener` whenever isSpeaking() changes; returns the unsubscribe. */
  onSpeakingChange(listener: (speaking: boolean) => void): () => void;
}

export interface NarratorDeps {
  createAudio?: (src: string) => HTMLAudioElement;
}

/** A tiny silent WAV (two 8 kHz samples): it blesses the voice element for iOS inside the first gesture. */
const SILENT_SRC =
  "data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA==";

/** Fallback past a src file's own duration, once its metadata is known. */
const AUDIO_MARGIN_MS = 2_000;
/** Fallback for a src file whose duration is unknown. */
const AUDIO_CAP_MS = 120_000;
/** A narration segment whose audio shows no sign of life by now is skipped, silently. */
const AUDIO_LOAD_TIMEOUT_MS = 8_000;
/** A failed play() is retried once after this, or sooner when the file becomes playable. */
const RETRY_DELAY_MS = 500;

export function createNarrator(deps: NarratorDeps = {}): Narrator {
  const createAudio = deps.createAudio ?? ((src: string) => new Audio(src));
  let unlocked = false;
  let stopCurrent: (() => void) | null = null;
  /** The one voice element, blessed inside the first gesture and reused by every narration segment. */
  let voice: HTMLAudioElement | null = null;
  let blessed = false;

  const listeners = new Set<(speaking: boolean) => void>();
  let lastSpeaking = false;
  /** Tells the listeners when "a narration is going" flipped. Called after the state settled, so a narration
   * replacing another one never reports a silence in between. */
  function notifySpeaking() {
    const now = stopCurrent !== null;
    if (now === lastSpeaking) return;
    lastSpeaking = now;
    for (const listener of [...listeners]) {
      try {
        listener(now);
      } catch {
        // a listener must never break the narrator
      }
    }
  }

  const preloaded = new Set<string>();

  /** Sound effects still sounding, so stop() can cut them. */
  const sfxPlaying = new Set<HTMLAudioElement>();

  /** Silences the voice only. A new narration calls this, so the effect played just before it keeps sounding. */
  function stopVoice() {
    const fn = stopCurrent;
    stopCurrent = null;
    fn?.();
  }

  /** Silences the voice and every sound effect (leaving a screen). */
  function stop() {
    stopVoice();
    notifySpeaking();
    for (const audio of sfxPlaying) {
      try {
        audio.pause();
      } catch {
        // best-effort
      }
    }
    sfxPlaying.clear();
  }

  /** How a running segment registers its halt: a narration registers its halt in its own slot. */
  interface Slot {
    arm(halt: () => void): void;
    disarm(halt: () => void): void;
    armed(halt: () => void): boolean;
  }

  function detach(audio: HTMLAudioElement) {
    audio.onended = null;
    audio.onerror = null;
    audio.onloadedmetadata = null;
    audio.onplaying = null;
    audio.oncanplay = null;
  }

  /** Plays one recorded segment on the shared voice element. It never speaks: on failure it ends silently. */
  function run(src: string, slot: Slot): Promise<void> {
    return new Promise<void>((resolve) => {
      const audio = voice;
      if (!audio) return resolve();
      let released = false;
      let done = false;
      let timer: ReturnType<typeof setTimeout> | undefined;
      let loadTimer: ReturnType<typeof setTimeout> | undefined;
      let retryTimer: ReturnType<typeof setTimeout> | undefined;
      // Unblocks whoever awaits. On the safety timeout the audio keeps going:
      // the halt stays armed, so a later stop() or narration still silences it.
      const release = () => {
        clearTimeout(timer);
        clearTimeout(loadTimer);
        clearTimeout(retryTimer);
        if (released) return;
        released = true;
        resolve();
      };
      // The segment is over: ended, failed or never started.
      const finish = () => {
        if (done) return;
        done = true;
        // Only clear handlers this segment still owns: the shared element may already serve the next one.
        if (audio.onended === finish) detach(audio);
        slot.disarm(halt);
        release();
      };
      // Interrupted by stop() or a newer narration: silence the voice, then finish.
      const halt = () => {
        if (done) return;
        try {
          audio.pause();
        } catch {
          // ignore
        }
        finish();
      };
      slot.arm(halt);

      try {
        let retried = false;
        let retryPending = false;
        const tryPlay = () => {
          try {
            Promise.resolve(audio.play()).catch(failure);
          } catch {
            failure();
          }
        };
        const failure = () => {
          if (done) return; // a finished or superseded segment must never touch the shared element
          // A failed load fires error AND rejects play(): the first one schedules the single retry.
          if (retryPending) return;
          if (released || !slot.armed(halt)) return finish();
          if (retried) return finish(); // the retry failed too: stay silent, move on
          retryPending = true;
          const retry = () => {
            if (done || !retryPending) return;
            retryPending = false;
            retried = true;
            clearTimeout(retryTimer);
            audio.oncanplay = null;
            if (released || !slot.armed(halt)) return finish();
            tryPlay();
          };
          audio.oncanplay = retry;
          retryTimer = setTimeout(retry, RETRY_DELAY_MS);
        };
        const alive = () => clearTimeout(loadTimer);
        audio.onended = finish;
        audio.onerror = failure;
        audio.onplaying = alive;
        // A song file can be long: wait for its real length, never a word-based guess.
        audio.onloadedmetadata = () => {
          if (done) return;
          alive();
          if (!released && Number.isFinite(audio.duration) && audio.duration > 0) {
            clearTimeout(timer);
            timer = setTimeout(release, audio.duration * 1000 + AUDIO_MARGIN_MS);
          }
        };
        timer = setTimeout(release, AUDIO_CAP_MS);
        // No sign of life in time: give up silently so the flow moves on (and Nino's mouth stops).
        loadTimer = setTimeout(() => {
          if (done) return;
          try {
            audio.pause();
          } catch {
            // ignore
          }
          finish();
        }, AUDIO_LOAD_TIMEOUT_MS);
        audio.src = src;
        tryPlay();
      } catch {
        finish();
      }
    });
  }

  async function playNarration(narration: Narration, options?: { ifIdle?: boolean }): Promise<void> {
    if (!unlocked) {
      stopVoice();
      notifySpeaking();
      return;
    }
    if (options?.ifIdle && stopCurrent) return;
    stopVoice();
    let cancelled = false;
    let inner: (() => void) | null = null;
    const halt = () => {
      cancelled = true;
      const fn = inner;
      inner = null;
      fn?.();
    };
    stopCurrent = halt;
    notifySpeaking();
    const slot: Slot = {
      arm: (h) => {
        inner = h;
      },
      disarm: (h) => {
        if (inner === h) inner = null;
      },
      armed: (h) => !cancelled && inner === h,
    };
    try {
      for (const seg of narration as Segment[]) {
        if (cancelled) return;
        // A segment that hit its safety timeout may still be sounding: silence it first.
        const lingering = inner as (() => void) | null;
        if (lingering) lingering();
        await run(audioSrc(seg), slot);
      }
    } finally {
      if (stopCurrent === halt && !inner) stopCurrent = null;
      notifySpeaking();
    }
  }

  function playSfx(name: SfxName): void {
    if (!unlocked) return;
    try {
      const audio = createAudio(`/audio/sfx/${name}.mp3`);
      sfxPlaying.add(audio);
      const done = () => void sfxPlaying.delete(audio);
      audio.onended = done;
      audio.onerror = done;
      Promise.resolve(audio.play()).catch(done);
    } catch {
      // sound effects are best-effort
    }
  }

  return {
    unlock() {
      if (unlocked && blessed) return;
      unlocked = true;
      // iOS only lets a media element play outside a gesture once it has played inside one:
      // bless the single voice element now with a silent clip, then pause it. If the blessing
      // is refused, the next unlock() call (the next gesture) tries again.
      try {
        const el = voice ?? createAudio(SILENT_SRC);
        voice = el;
        if (el.src !== SILENT_SRC && !el.src) el.src = SILENT_SRC;
        blessed = true;
        Promise.resolve(el.play()).catch((e: unknown) => {
          if ((e as { name?: string } | null)?.name === "NotAllowedError") blessed = false;
        });
        el.pause();
      } catch {
        blessed = false;
      }
    },
    preload(narrations) {
      if (typeof fetch === "undefined") return;
      for (const narration of narrations) {
        for (const seg of narration as Segment[]) {
          const src = audioSrc(seg);
          if (preloaded.has(src)) continue;
          preloaded.add(src);
          try {
            Promise.resolve(fetch(src)).catch(() => {});
          } catch {
            // warming the cache is best-effort
          }
        }
      }
    },
    playNarration,
    playSfx,
    stop,
    isUnlocked: () => unlocked,
    isSpeaking: () => stopCurrent !== null,
    onSpeakingChange(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}

export const narrator: Narrator = createNarrator();
