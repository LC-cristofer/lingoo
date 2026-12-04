import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Progress } from "@/domain/trail/progress";
import type { AreaInterior } from "@/world/area-interiors";

const push = vi.fn();
const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, replace }) }));
vi.mock("@/audio/narrator", () => ({
  narrator: { playNarration: vi.fn(() => Promise.resolve()), playSfx: vi.fn(), stop: vi.fn(), unlock: vi.fn(), isUnlocked: vi.fn(() => true) },
}));
let progress: Progress;
vi.mock("@/components/trail/TrailProgressProvider", () => ({
  useTrailProgress: () => ({ progress, hydrated: true, finishStop: vi.fn(), markToday: vi.fn() }),
}));
vi.mock("@/components/nestoy/SettingsProvider", () => ({
  useSettings: () => ({ settings: { motion: "reduzir" }, update: vi.fn(), hydrated: true }),
}));
// A fake Torre dos Números: the test bank's unit stands in for numeros-1, and its arrival line is "not recorded yet" (the real one is). The lake is the place whose unit is missing.
vi.mock("@/domain/trail/content", async (orig) => {
  const real = await orig<typeof import("@/domain/trail/content")>();
  const { buildSimpleUnit } = await import("@/domain/areas/simple-build");
  const { parseSimpleBank } = await import("@/domain/areas/simple-bank");
  const bank = (await import("../../domain/areas/test-bank.json")).default;
  const unit = buildSimpleUnit(parseSimpleBank(bank));
  const getLines = () => {
    const { numerosClimb, ...lines } = real.getLines();
    void numerosClimb;
    return lines as ReturnType<typeof real.getLines>;
  };
  return { ...real, getLines, getUnit: (id: string) => (id === "numeros-1" ? unit : id === "lago-1" ? null : real.getUnit(id)) };
});

import { AreaScreen } from "@/components/area/AreaScreen";
import { narrator } from "@/audio/narrator";

const LANDINGS = [0, 1, 2, 3, 4, 5].map((i) => ({ x: i % 2 ? 660 : 340, y: 1600 - 220 * i }));
const interior: AreaInterior = {
  build: () =>
    `<rect width="1000" height="1800" fill="#F6E2B8"/>` +
    LANDINGS.map((L) => `<g class="stop"><circle class="stop-halo" cx="${L.x}" cy="${L.y}" r="80" opacity="0"/><circle class="stop-face" cx="${L.x}" cy="${L.y}" r="62"/><g class="stop-done" opacity="0"/></g>`).join("") +
    `<g id="slotInterior"></g>`,
  landings: LANDINGS,
  door: { x: 500, y: 1700 },
  height: 1800,
};

const SLUGS = ["song", "lesson-1", "lesson-2", "lesson-3", "story", "challenge"];
const empty = (): Progress => ({ completedStops: {}, stickers: {}, daysPlayed: [], memory: {}, version: 3, legacy: null });
const withDone = (...ids: string[]): Progress => ({ ...empty(), completedStops: Object.fromEntries(ids.map((i) => [i, "2026-01-01T00:00:00.000Z"])) });
const hits = () => screen.getAllByRole("button").filter((b) => b.hasAttribute("data-stop"));
const hit = (slug: string) => hits().find((b) => b.getAttribute("data-stop") === `numeros-1/${slug}`)!;

beforeEach(() => {
  push.mockClear();
  replace.mockClear();
  vi.mocked(narrator.playNarration).mockClear();
  progress = empty();
});

describe("AreaScreen", () => {
  it("shows six landings, one per stop, in order; the first is current and glows", () => {
    const { container } = render(<AreaScreen area="numeros" interior={interior} />);
    expect(hits().map((b) => b.getAttribute("data-stop"))).toEqual(SLUGS.map((s) => `numeros-1/${s}`));
    expect(hit("song")).toHaveAttribute("data-status", "current");
    expect(hit("song")).toHaveAttribute("data-suggested", "true");
    expect(hit("lesson-1")).toHaveAttribute("data-status", "locked");
    expect(container.querySelectorAll("#Lint .stop")).toHaveLength(6);
    expect(container.querySelector("#Lint .stop .stop-halo")?.getAttribute("opacity")).toBe("1");
    expect(screen.getByTestId("nino-card")).toHaveTextContent("Torre dos Números");
    expect(screen.getByTestId("nino-card")).toHaveTextContent("0 de 6");
  });

  it("stops open in sequence: done ones and the current one open, a locked one says so", () => {
    progress = withDone("numeros-1/song", "numeros-1/lesson-1");
    const { container } = render(<AreaScreen area="numeros" interior={interior} />);
    expect(hit("lesson-2")).toHaveAttribute("data-suggested", "true");
    expect(container.querySelectorAll('#Lint .stop .stop-done[opacity="1"]')).toHaveLength(2);
    fireEvent.click(hit("lesson-2"));
    expect(push).toHaveBeenLastCalledWith("/parada/numeros-1/lesson-2");
    fireEvent.click(hit("song"));
    expect(push).toHaveBeenLastCalledWith("/parada/numeros-1/song");
    push.mockClear();
    fireEvent.click(hit("story"));
    expect(push).not.toHaveBeenCalled();
    expect(narrator.playNarration).toHaveBeenCalled();
  });

  it("the card's button plays the suggested stop", () => {
    render(<AreaScreen area="numeros" interior={interior} />);
    fireEvent.click(screen.getByRole("button", { name: /Jogar Música/ }));
    expect(push).toHaveBeenLastCalledWith("/parada/numeros-1/song");
  });

  it("'×' goes back to the island", () => {
    render(<AreaScreen area="numeros" interior={interior} />);
    fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
    expect(push).toHaveBeenLastCalledWith("/");
  });

  it("without its arrival line recorded, Nino stays silent on arrival", async () => {
    render(<AreaScreen area="numeros" interior={interior} />);
    await act(async () => {});
    expect(narrator.playNarration).not.toHaveBeenCalled();
  });

  it("a place without its unit goes back to the island", () => {
    render(<AreaScreen area="lago" interior={interior} />);
    expect(replace).toHaveBeenCalledWith("/");
    expect(hits()).toHaveLength(0);
  });
});
