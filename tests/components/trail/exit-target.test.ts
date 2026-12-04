import { describe, expect, it } from "vitest";
import { stopExitHref, stopHomeHref } from "@/components/trail/exit-target";

describe("stopExitHref", () => {
  const id = "forest-animals/song";
  it("a first finish opens the return", () => {
    expect(stopExitHref(id, "done", false, false)).toBe("/?volta=forest-animals%2Fsong");
  });
  it("replaying a stop already done goes to the island without replaying the reward", () => {
    expect(stopExitHref(id, "done", true, false)).toBe("/");
  });
  it("quitting goes back to the farol; review goes back to the review", () => {
    expect(stopExitHref(id, "quit", false, false)).toBe("/farol");
    expect(stopExitHref(id, "done", false, true)).toBe("/revisao");
  });
});

describe("stopExitHref in a simple place", () => {
  it("quit goes back into the place; done opens the return; a replay goes to the island", () => {
    expect(stopExitHref("numeros-1/lesson-1", "quit", false, false)).toBe("/torre");
    expect(stopExitHref("cores-1/song", "quit", true, false)).toBe("/jardim");
    expect(stopExitHref("lago-1/story", "quit", false, false)).toBe("/lago");
    expect(stopExitHref("numeros-1/song", "done", false, false)).toBe("/?volta=numeros-1%2Fsong");
    expect(stopExitHref("numeros-1/song", "done", true, false)).toBe("/");
    expect(stopHomeHref("lago-1/challenge")).toBe("/lago");
    expect(stopHomeHref("letras-2/song")).toBe("/arvore");
  });
});
