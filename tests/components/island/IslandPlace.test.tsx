import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Progress } from "@/domain/trail/progress";
import { defaultSettings, type Settings } from "@/domain/nestoy/settings";

const push = vi.fn();
const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, replace }) }));
vi.mock("@/audio/narrator", () => ({
  narrator: { playNarration: vi.fn(() => Promise.resolve()), playSfx: vi.fn(), stop: vi.fn(), unlock: vi.fn(), isUnlocked: vi.fn(() => true) },
}));
vi.mock("@/audio/ambience", () => ({ ambience: { play: vi.fn(), stop: vi.fn(), current: vi.fn(() => null) } }));
let progress: Progress;
vi.mock("@/components/trail/TrailProgressProvider", () => ({
  useTrailProgress: () => ({ progress, hydrated: true, finishStop: vi.fn(), markToday: vi.fn() }),
}));
let settings: Settings;
vi.mock("@/components/nestoy/SettingsProvider", () => ({ useSettings: () => ({ settings, update: vi.fn(), hydrated: true }) }));
// A fake Torre dos Números with content: the test bank's unit as numeros-1, on the path.
vi.mock("@/domain/trail/content", async (orig) => {
  const real = await orig<typeof import("@/domain/trail/content")>();
  const { buildSimpleUnit } = await import("@/domain/areas/simple-build");
  const { parseSimpleBank } = await import("@/domain/areas/simple-bank");
  const bank = (await import("../../domain/areas/test-bank.json")).default;
  const unit = buildSimpleUnit(parseSimpleBank(bank));
  const path = [...real.getPath(), { unitId: "numeros-1", title: "Test things", icon: "🔢", hasContent: true, island: "descoberta" as const, area: "numeros" as const }];
  return { ...real, getPath: () => path, getUnit: (id: string) => (id === "numeros-1" ? unit : real.getUnit(id)) };
});

import { IslandScreen } from "@/components/island/IslandScreen";
import { narrator } from "@/audio/narrator";
import { getLines } from "@/domain/trail/content";

const empty = (): Progress => ({ completedStops: {}, stickers: {}, daysPlayed: [], memory: {}, version: 3, legacy: null });
const pin = (name: string) => screen.getByRole("button", { name });
const card = () => screen.getByTestId("nino-card");

beforeEach(() => {
  push.mockClear();
  replace.mockClear();
  sessionStorage.clear();
  vi.mocked(narrator.playNarration).mockClear();
  progress = empty();
  settings = { ...defaultSettings(), motion: "reduzir", openingSeen: true };
});

describe("a simple place with content on the island", () => {
  it("is ready, and so are the garden and the lake, which have their own units", () => {
    render(<IslandScreen mode="explore" />);
    expect(pin("Torre dos Números")).toHaveAttribute("data-state", "pronto");
    expect(pin("Jardim das Cores")).toHaveAttribute("data-state", "pronto");
    expect(pin("Lago das Descobertas")).toHaveAttribute("data-state", "pronto");
  });

  it("a tap follows the tree's flow: Nino walks there, the card says Pronto, entering pushes /torre (no soon line)", async () => {
    render(<IslandScreen mode="explore" />);
    fireEvent.click(pin("Torre dos Números"));
    expect(card()).toHaveTextContent("Pronto");
    expect(card()).toHaveTextContent("Inglês · Test things");
    const enter = await screen.findByRole("button", { name: "Entrar na torre" });
    expect(narrator.playNarration).not.toHaveBeenCalledWith(getLines().soonUnit);
    fireEvent.click(enter);
    await waitFor(() => expect(push).toHaveBeenCalledWith("/torre"));
    expect(push).toHaveBeenCalledTimes(1);
  });

  it("?volta= a first finished tower stop plays the return on the tower", () => {
    progress = { ...empty(), completedStops: { "numeros-1/song": "2026-11-18T10:00:00.000Z" } };
    render(<IslandScreen mode="auto" volta="numeros-1/song" />);
    expect(screen.getByTestId("island")).toHaveAttribute("data-phase", "return");
    expect(screen.getByTestId("island")).toHaveAttribute("data-return", "numeros");
  });
});
