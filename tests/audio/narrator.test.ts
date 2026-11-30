import { afterEach, describe, expect, it, vi } from "vitest";
import { createNarrator } from "@/audio/narrator";
import { audioSrc } from "@/domain/trail/audio-id";

const nextTask = () => new Promise<void>((r) => setTimeout(r, 0));

function fakeAudio(playResult: () => Promise<void> = () => Promise.resolve()) {
  return {
    src: "",
    play: vi.fn(playResult),
    pause: vi.fn(),
    duration: NaN,
    onended: null as (() => void) | null,
    onerror: null as (() => void) | null,
    onloadedmetadata: null as (() => void) | null,
    onplaying: null as (() => void) | null,
    oncanplay: null as (() => void) | null,
  };
}
type FakeAudio = ReturnType<typeof fakeAudio>;

/** Every createAudio call is recorded: made[0] is the blessed voice element (made in unlock), later ones are sfx. */
function factory(playResult?: () => Promise<void>) {
  const made: { src: string; audio: FakeAudio }[] = [];
  const createAudio = ((src: string) => {
    const audio = fakeAudio(playResult);
    audio.src = src;
    made.push({ src, audio });
    return audio;
  }) as unknown as (src: string) => HTMLAudioElement;
  return { made, createAudio };
}

/** One audio element for everything, with its own play behaviour. */
const asCreate = (a: unknown) => (() => a) as unknown as (src: string) => HTMLAudioElement;

const seg = (lang: "pt-BR" | "en-US", text: string) => ({ lang, text });
const three = [seg("pt-BR", "Ola"), seg("en-US", "bear"), seg("pt-BR", "Muito bem")];

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("narrator voice element", () => {
  it("unlock creates exactly one element, silent clip, and calls play() on it synchronously", () => {
    const { made, createAudio } = factory();
    const n = createNarrator({ createAudio });
    expect(n.isUnlocked()).toBe(false);
    n.unlock();
    expect(made).toHaveLength(1);
    expect(made[0].src).toMatch(/^data:audio\//);
    const bytes = Buffer.from(made[0].src.split(",")[1], "base64");
    expect(bytes.readUInt32LE(40)).toBe(bytes.length - 44); // the data chunk length matches its bytes
    expect(made[0].audio.play).toHaveBeenCalledTimes(1); // synchronous: still inside the gesture
    expect(made[0].audio.pause).toHaveBeenCalled();
    n.unlock();
    expect(made).toHaveLength(1);
    expect(n.isUnlocked()).toBe(true);
  });

  it("re-blesses on the next unlock() when the blessing was refused", async () => {
    let calls = 0;
    const audio = fakeAudio(() => (++calls === 1 ? Promise.reject(Object.assign(new Error("x"), { name: "NotAllowedError" })) : Promise.resolve()));
    const n = createNarrator({ createAudio: asCreate(audio) });
    n.unlock();
    await nextTask();
    n.unlock();
    expect(audio.play).toHaveBeenCalledTimes(2);
    await nextTask();
    n.unlock();
    expect(audio.play).toHaveBeenCalledTimes(2);
  });

  it("unlock never throws (createAudio or play throwing, play rejecting)", async () => {
    expect(() => createNarrator({ createAudio: () => { throw new Error("boom"); } }).unlock()).not.toThrow();
    const a = fakeAudio(() => { throw new Error("boom"); });
    expect(() => createNarrator({ createAudio: asCreate(a) }).unlock()).not.toThrow();
    const b = fakeAudio(() => Promise.reject(new Error("NotAllowed")));
    const n = createNarrator({ createAudio: asCreate(b) });
    n.unlock();
    await nextTask();
    expect(n.isUnlocked()).toBe(true);
  });

  it("two narrations in a row reuse the same element (createAudio once for the voice)", async () => {
    const { made, createAudio } = factory();
    const n = createNarrator({ createAudio });
    n.unlock();
    const first = n.playNarration([three[0]]);
    expect(made).toHaveLength(1);
    expect(made[0].audio.src).toBe(audioSrc(three[0]));
    made[0].audio.onended!();
    await first;
    const second = n.playNarration([three[1]]);
    expect(made).toHaveLength(1);
    expect(made[0].audio.src).toBe(audioSrc(three[1]));
    expect(made[0].audio.play).toHaveBeenCalledTimes(3); // blessing + two narrations
    made[0].audio.onended!();
    await second;
  });

  it("stop() pauses the shared element", async () => {
    const { made, createAudio } = factory();
    const n = createNarrator({ createAudio });
    n.unlock();
    made[0].audio.pause.mockClear();
    const p = n.playNarration([three[0]]);
    n.stop();
    await p;
    expect(made[0].audio.pause).toHaveBeenCalled();
  });

  it("stays silent (and resolves) when unlock never ran", async () => {
    const { made, createAudio } = factory();
    const n = createNarrator({ createAudio });
    await n.playNarration(three);
    expect(made).toHaveLength(0);
    n.unlock();
    await nextTask();
    expect(made[0].audio.src).toMatch(/^data:/); // nothing was queued for later
  });
});

describe("narrator never uses the robotic voice", () => {
  function spySpeech() {
    const speech = { speak: vi.fn(), cancel: vi.fn(), getVoices: vi.fn(() => []), speaking: false, pending: false };
    vi.stubGlobal("speechSynthesis", speech);
    vi.stubGlobal("SpeechSynthesisUtterance", class { constructor(public text: string) {} });
    return speech;
  }

  it("play() rejected twice: speechSynthesis is never touched and the narration resolves", async () => {
    vi.useFakeTimers();
    const speech = spySpeech();
    const audio = fakeAudio(() => Promise.reject(new Error("NotAllowed")));
    const n = createNarrator({ createAudio: asCreate(audio) });
    n.unlock();
    const done = vi.fn();
    n.playNarration([seg("pt-BR", "Oi")]).then(done);
    await vi.advanceTimersByTimeAsync(0);
    expect(done).not.toHaveBeenCalled(); // one retry is still to come
    await vi.advanceTimersByTimeAsync(600);
    expect(done).toHaveBeenCalled();
    expect(speech.speak).not.toHaveBeenCalled();
    expect(speech.cancel).not.toHaveBeenCalled();
    expect(n.isSpeaking()).toBe(false);
  });

  it("a rejected play() is retried once, and plays when the retry works", async () => {
    vi.useFakeTimers();
    const speech = spySpeech();
    let calls = 0;
    const audio = fakeAudio(() => (++calls === 2 ? Promise.reject(new Error("NotAllowed")) : Promise.resolve()));
    const n = createNarrator({ createAudio: asCreate(audio) });
    n.unlock(); // call 1: the blessing
    const done = vi.fn();
    n.playNarration([seg("pt-BR", "Oi")]).then(done); // call 2: rejected
    await vi.advanceTimersByTimeAsync(0);
    audio.oncanplay!(); // the file became playable: retry now, not after 500 ms
    expect(audio.play).toHaveBeenCalledTimes(3);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(done).not.toHaveBeenCalled(); // playing: waits for the end
    audio.onended!();
    await vi.advanceTimersByTimeAsync(0);
    expect(done).toHaveBeenCalled();
    expect(speech.speak).not.toHaveBeenCalled();
  });

  it("error followed by a rejected play() schedules only one retry, then continues", async () => {
    vi.useFakeTimers();
    let reject!: (e: Error) => void;
    let calls = 0;
    const audio = fakeAudio(() => (++calls === 2 ? new Promise<void>((_, rej) => { reject = rej; }) : Promise.resolve()));
    const n = createNarrator({ createAudio: asCreate(audio) });
    n.unlock();
    const done = vi.fn();
    n.playNarration([seg("pt-BR", "Oi")]).then(done);
    audio.onerror!();
    reject(new Error("NotSupported"));
    await vi.advanceTimersByTimeAsync(0);
    expect(done).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(500);
    expect(audio.play).toHaveBeenCalledTimes(3); // blessing, first try, ONE retry
    audio.onended!();
    await vi.advanceTimersByTimeAsync(0);
    expect(done).toHaveBeenCalled();
  });

  it("a stalled load resolves after the 8 s cap, silently", async () => {
    vi.useFakeTimers();
    const speech = spySpeech();
    let calls = 0;
    const audio = fakeAudio(() => (++calls === 1 ? Promise.resolve() : new Promise<void>(() => {})));
    const n = createNarrator({ createAudio: asCreate(audio) });
    n.unlock();
    const done = vi.fn();
    n.playNarration([seg("en-US", "bear")]).then(done);
    await vi.advanceTimersByTimeAsync(7_999);
    expect(done).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(2);
    expect(done).toHaveBeenCalled();
    expect(speech.speak).not.toHaveBeenCalled();
    expect(n.isSpeaking()).toBe(false);
  });

  it("a failed segment ends silently and the next one still plays", async () => {
    vi.useFakeTimers();
    const speech = spySpeech();
    const audio = fakeAudio();
    const n = createNarrator({ createAudio: asCreate(audio) });
    n.unlock();
    const done = vi.fn();
    n.playNarration([three[0], three[1]]).then(done);
    audio.onerror!();
    await vi.advanceTimersByTimeAsync(500);
    audio.onerror!(); // the retry fails too
    await vi.advanceTimersByTimeAsync(0);
    expect(audio.src).toBe(audioSrc(three[1])); // moved on to the next segment
    audio.onended!();
    await vi.advanceTimersByTimeAsync(0);
    expect(done).toHaveBeenCalled();
    expect(speech.speak).not.toHaveBeenCalled();
  });

  it("metadata arriving in time cancels the 8 s give-up", async () => {
    vi.useFakeTimers();
    const audio = fakeAudio();
    const n = createNarrator({ createAudio: asCreate(audio) });
    n.unlock();
    const done = vi.fn();
    n.playNarration([seg("en-US", "bear")]).then(done);
    audio.duration = 20;
    audio.onloadedmetadata!();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(done).not.toHaveBeenCalled();
    expect(audio.pause).toHaveBeenCalledTimes(1); // only the unlock blessing
  });
});

/** Behaves like a browser: a play() still pending rejects with AbortError when paused or when src changes. */
function browserLikeAudio(opts: { loads?: boolean } = {}) {
  const audio = fakeAudio();
  let abort: ((e: Error) => void) | null = null;
  let src = "";
  const abortPending = () => {
    const a = abort;
    abort = null;
    a?.(Object.assign(new Error("aborted"), { name: "AbortError" }));
  };
  audio.play = vi.fn(() => {
    if (opts.loads !== false && src.startsWith("data:")) return Promise.resolve();
    return new Promise<void>((_, rej) => {
      abort = rej;
    });
  });
  audio.pause = vi.fn(abortPending);
  Object.defineProperty(audio, "src", {
    get: () => src,
    set: (v: string) => {
      if (v !== src) abortPending();
      src = v;
    },
  });
  return audio;
}

describe("a segment replaced mid-load (late AbortError from the old play())", () => {
  it("stop() during load, then a new narration: the new one keeps its handlers and ends normally", async () => {
    vi.useFakeTimers();
    const audio = browserLikeAudio();
    const n = createNarrator({ createAudio: asCreate(audio) });
    n.unlock();
    const a = n.playNarration([three[0]]);
    n.stop();
    await a;
    const done = vi.fn();
    n.playNarration([three[1]]).then(done);
    await vi.advanceTimersByTimeAsync(0); // the old rejection lands here
    expect(audio.onended).not.toBeNull();
    expect(audio.onloadedmetadata).not.toBeNull();
    audio.onplaying!();
    await vi.advanceTimersByTimeAsync(20_000); // past the 8 s give-up
    expect(done).not.toHaveBeenCalled();
    audio.onended!();
    await vi.advanceTimersByTimeAsync(0);
    expect(done).toHaveBeenCalled();
  });

  it("a narration replacing another mid-load ends normally, not cut at 8 s", async () => {
    vi.useFakeTimers();
    const audio = browserLikeAudio();
    const n = createNarrator({ createAudio: asCreate(audio) });
    n.unlock();
    const first = n.playNarration([three[0]]);
    const done = vi.fn();
    const second = n.playNarration([three[1]]);
    second.then(done);
    await first;
    await vi.advanceTimersByTimeAsync(0);
    audio.onplaying!();
    await vi.advanceTimersByTimeAsync(15_000);
    expect(done).not.toHaveBeenCalled();
    audio.onended!();
    await vi.advanceTimersByTimeAsync(0);
    expect(done).toHaveBeenCalled();
  });

  it("an error event from the old segment after replacement does not retry or detach the new one", async () => {
    vi.useFakeTimers();
    const audio = browserLikeAudio();
    const n = createNarrator({ createAudio: asCreate(audio) });
    n.unlock();
    const oldError = (() => { void n.playNarration([three[0]]); return audio.onerror!; })();
    void n.playNarration([three[1]]);
    const before = audio.play.mock.calls.length;
    oldError();
    await vi.advanceTimersByTimeAsync(1_000);
    expect(audio.play.mock.calls.length).toBe(before);
    expect(audio.onended).not.toBeNull();
    n.stop();
  });
});

describe("narrator preload", () => {
  it("fetches each segment's file once, ignoring errors, even before unlock", async () => {
    const fetchSpy = vi.fn(() => Promise.reject(new Error("offline")));
    vi.stubGlobal("fetch", fetchSpy);
    const n = createNarrator({ createAudio: () => { throw new Error("no audio"); } });
    expect(() => n.preload([three, [three[0]]])).not.toThrow();
    await nextTask();
    expect(fetchSpy.mock.calls.map((c) => (c as unknown[])[0])).toEqual(three.map(audioSrc));
  });
});

describe("a recorded file's own length", () => {
  const one = seg("en-US", "song");

  it("is not cut by a word-based timeout and resolves when it ends", async () => {
    vi.useFakeTimers();
    const audio = fakeAudio();
    const n = createNarrator({ createAudio: asCreate(audio) });
    n.unlock();
    const done = vi.fn();
    n.playNarration([one]).then(done);
    audio.onplaying!();
    await vi.advanceTimersByTimeAsync(30_000 - 1);
    expect(done).not.toHaveBeenCalled();
    audio.onended!();
    await vi.advanceTimersByTimeAsync(0);
    expect(done).toHaveBeenCalled();
  });

  it("falls back to its duration plus a margin, without pausing", async () => {
    vi.useFakeTimers();
    const audio = fakeAudio();
    const n = createNarrator({ createAudio: asCreate(audio) });
    n.unlock();
    audio.pause.mockClear();
    const done = vi.fn();
    n.playNarration([one]).then(done);
    audio.duration = 45;
    audio.onloadedmetadata!();
    await vi.advanceTimersByTimeAsync(45_000 + 1_999);
    expect(done).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(2);
    expect(done).toHaveBeenCalled();
    expect(audio.pause).not.toHaveBeenCalled();
  });

  it("with unknown duration resolves at a 120 s cap, and stop() then pauses it", async () => {
    vi.useFakeTimers();
    const audio = fakeAudio();
    const n = createNarrator({ createAudio: asCreate(audio) });
    n.unlock();
    audio.pause.mockClear();
    const done = vi.fn();
    n.playNarration([one]).then(done);
    audio.onloadedmetadata!();
    await vi.advanceTimersByTimeAsync(119_999);
    expect(done).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(2);
    expect(done).toHaveBeenCalled();
    expect(audio.pause).not.toHaveBeenCalled();
    n.stop();
    expect(audio.pause).toHaveBeenCalledTimes(1);
  });

  it("resolves when audio.play() throws synchronously", async () => {
    vi.useFakeTimers();
    let calls = 0;
    const audio = fakeAudio(() => {
      if (++calls > 1) throw new Error("boom");
      return Promise.resolve();
    });
    const n = createNarrator({ createAudio: asCreate(audio) });
    n.unlock();
    const p = n.playNarration([one]);
    await vi.advanceTimersByTimeAsync(600);
    await p;
  });
});

describe("playNarration and playSfx", () => {
  it("plays segments in order on the one element, each after the previous one ends", async () => {
    const { made, createAudio } = factory();
    const n = createNarrator({ createAudio });
    n.unlock();
    const el = made[0].audio;
    const done = vi.fn();
    n.playNarration(three).then(done);
    expect(el.src).toBe(audioSrc(three[0]));
    expect(el.src).toMatch(/^\/audio\/[0-9a-f]{16}\.mp3$/);
    el.onended!();
    await nextTask();
    expect(el.src).toBe(audioSrc(three[1]));
    el.onended!();
    await nextTask();
    expect(el.src).toBe(audioSrc(three[2]));
    expect(done).not.toHaveBeenCalled();
    el.onended!();
    await nextTask();
    expect(done).toHaveBeenCalled();
    expect(made).toHaveLength(1);
  });

  it("stop() during the first segment resolves and never starts the second", async () => {
    const { made, createAudio } = factory();
    const n = createNarrator({ createAudio });
    n.unlock();
    const el = made[0].audio;
    const p = n.playNarration(three);
    n.stop();
    await p;
    expect(el.pause).toHaveBeenCalled();
    expect(el.onended).toBeNull(); // the old segment can no longer fire
    await nextTask();
    expect(el.src).toBe(audioSrc(three[0]));
  });

  it("a newer playNarration cancels the rest of the previous one", async () => {
    const { made, createAudio } = factory();
    const n = createNarrator({ createAudio });
    n.unlock();
    const el = made[0].audio;
    const first = n.playNarration(three);
    const second = n.playNarration([seg("en-US", "fox")]);
    await first;
    expect(el.src).toBe(audioSrc(seg("en-US", "fox")));
    el.onended!();
    await second;
    await nextTask();
    expect(el.src).toBe(audioSrc(seg("en-US", "fox")));
  });

  it("playSfx is a no-op before unlock, then uses its own element without cutting the voice", async () => {
    const { made, createAudio } = factory();
    const n = createNarrator({ createAudio });
    n.playSfx("correct");
    expect(made).toHaveLength(0);
    n.unlock();
    const p = n.playNarration([three[0]]);
    n.playSfx("correct");
    expect(made).toHaveLength(2);
    expect(made[1].src).toBe("/audio/sfx/correct.mp3");
    expect(made[1].audio.play).toHaveBeenCalled();
    made[0].audio.pause.mockClear();
    expect(made[0].audio.pause).not.toHaveBeenCalled();
    made[0].audio.onended!();
    await p;
  });

  it("ifIdle drops a narration instead of interrupting one that is playing, and plays when idle", async () => {
    const { made, createAudio } = factory();
    const n = createNarrator({ createAudio });
    n.unlock();
    const el = made[0].audio;
    el.pause.mockClear();
    const first = n.playNarration([three[0]]);
    await n.playNarration([three[2]], { ifIdle: true });
    expect(el.src).toBe(audioSrc(three[0]));
    expect(el.pause).not.toHaveBeenCalled();
    el.onended!();
    await first;
    const second = n.playNarration([three[2]], { ifIdle: true });
    expect(el.src).toBe(audioSrc(three[2]));
    el.onended!();
    await second;
  });

  it("stop() pauses a sound effect that is still playing, but a new narration does not", async () => {
    const { made, createAudio } = factory();
    const n = createNarrator({ createAudio });
    n.unlock();
    n.playSfx("correct");
    const sfx = made[1].audio;
    const p = n.playNarration([three[0]]);
    expect(sfx.pause).not.toHaveBeenCalled();
    n.stop();
    expect(sfx.pause).toHaveBeenCalledTimes(1);
    await p;
  });

  it("stop() leaves a sound effect that already ended alone", () => {
    const { made, createAudio } = factory();
    const n = createNarrator({ createAudio });
    n.unlock();
    n.playSfx("tap");
    made[1].audio.onended!();
    n.stop();
    expect(made[1].audio.pause).not.toHaveBeenCalled();
  });

  it("playSfx ignores a rejected play()", async () => {
    let calls = 0;
    const audio = fakeAudio(() => (++calls === 1 ? Promise.resolve() : Promise.reject(new Error("NotAllowed"))));
    const n = createNarrator({ createAudio: asCreate(audio) });
    n.unlock();
    expect(() => n.playSfx("tap")).not.toThrow();
    await nextTask();
  });
});

describe("narrator speaking state (the music ducks on it)", () => {
  const one = seg("en-US", "bear");
  const two = [one, seg("en-US", "frog")];

  function setup() {
    const { made, createAudio } = factory();
    const n = createNarrator({ createAudio });
    n.unlock();
    const calls: boolean[] = [];
    const off = n.onSpeakingChange((s) => calls.push(s));
    return { el: made[0].audio, n, calls, off };
  }

  it("is idle at first and reports true while a narration runs, false when it ends", async () => {
    const { el, n, calls } = setup();
    expect(n.isSpeaking()).toBe(false);
    const p = n.playNarration([one]);
    expect(n.isSpeaking()).toBe(true);
    el.onended!();
    await p;
    expect(n.isSpeaking()).toBe(false);
    expect(calls).toEqual([true, false]);
  });

  it("stays speaking between the segments of one narration (no flicker)", async () => {
    const { el, n, calls } = setup();
    const p = n.playNarration(two);
    el.onended!();
    await nextTask();
    expect(el.src).toBe(audioSrc(two[1]));
    expect(calls).toEqual([true]);
    el.onended!();
    await p;
    expect(calls).toEqual([true, false]);
  });

  it("a newer narration replaces the running one without reporting a silence in between", async () => {
    const { el, n, calls } = setup();
    const first = n.playNarration(two);
    const second = n.playNarration([one]);
    el.onended!();
    await Promise.all([first, second]);
    expect(calls).toEqual([true, false]);
  });

  it("stop() reports false once", async () => {
    const { n, calls } = setup();
    const p = n.playNarration([one]);
    n.stop();
    n.stop();
    await p;
    expect(calls).toEqual([true, false]);
  });

  it("a narration dropped before unlock or by ifIdle reports nothing extra", async () => {
    const { createAudio } = factory();
    const n = createNarrator({ createAudio });
    const calls: boolean[] = [];
    n.onSpeakingChange((s) => calls.push(s));
    await n.playNarration([one]);
    expect(calls).toEqual([]);
    n.unlock();
    const p = n.playNarration([one]);
    await n.playNarration([one], { ifIdle: true });
    expect(calls).toEqual([true]);
    n.stop();
    await p;
  });

  it("sound effects do not count as speaking", () => {
    const { calls, n } = setup();
    n.playSfx("tap");
    expect(n.isSpeaking()).toBe(false);
    expect(calls).toEqual([]);
  });

  it("unsubscribes, and a throwing listener does not break the narrator", async () => {
    const { el, n, calls, off } = setup();
    n.onSpeakingChange(() => {
      throw new Error("boom");
    });
    off();
    const p = n.playNarration([one]);
    el.onended!();
    await p;
    expect(calls).toEqual([]);
    expect(n.isSpeaking()).toBe(false);
  });
});
