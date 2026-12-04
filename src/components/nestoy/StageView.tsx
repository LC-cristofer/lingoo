"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useSettings } from "@/components/nestoy/SettingsProvider";
import { LAUNCH_STATES } from "@/domain/nestoy/island-view";
import type { AreaInterior } from "@/world/area-interiors";
import type { Viewport } from "@/world/camera";
import type { IslandStates, PlaceId, Threads } from "@/world/island";
import { createStage, type Stage } from "@/world/stage";

export type StageInsets = { top: number; bottom: number; left?: number; right?: number };

type StageViewProps = {
  scene: "island" | "farol" | "arvore" | "area";
  /** The inside of a simple place, for the "area" scene (read when the stage is built). */
  interior?: AreaInterior;
  /** Island places' states and nest threads (read when the stage is built). */
  states?: IslandStates;
  threads?: Threads;
  farolLevel: 1 | 2 | 3 | 4;
  /** The Árvore das Letras' growth on the island (read when the stage is built; the return animates it itself). */
  arvoreLevel?: 1 | 2 | 3 | 4;
  /** The simple places' growth on the island (read when the stage is built, so the island opens already grown). */
  placeLevels?: Partial<Record<PlaceId, 1 | 2 | 3 | 4>>;
  /** What the UI over the world covers, in px: the camera keeps its subject between them. */
  insets: StageInsets;
  /** The live stage once mounted, and null once destroyed. */
  onStage?: (stage: Stage | null) => void;
  /** Called with every new viewport (size or insets changed). */
  onViewport?: (vp: Viewport) => void;
};

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";
function subscribe(cb: () => void) {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const mq = window.matchMedia(REDUCED_QUERY);
  mq.addEventListener?.("change", cb);
  return () => mq.removeEventListener?.("change", cb);
}
const mediaReduced = () => typeof window !== "undefined" && !!window.matchMedia && window.matchMedia(REDUCED_QUERY).matches;

/** Settings "reduzir" or the system preference: no camera travel, no ambient motion. */
export function useReducedMotion(): boolean {
  const { settings } = useSettings();
  const media = useSyncExternalStore(subscribe, mediaReduced, () => false);
  return settings.motion === "reduzir" || media;
}

const SIDE_QUERY = "(orientation: landscape) and (max-height: 520px)";
function subscribeSide(cb: () => void) {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const mq = window.matchMedia(SIDE_QUERY);
  mq.addEventListener?.("change", cb);
  return () => mq.removeEventListener?.("change", cb);
}
const sideNow = () => typeof window !== "undefined" && !!window.matchMedia && window.matchMedia(SIDE_QUERY).matches;

/** A phone on its side (short landscape): panels move to a column at the edge instead of a sheet at the bottom. */
export function useSideLayout(): boolean {
  return useSyncExternalStore(subscribeSide, sideNow, () => false);
}

/** A full-bleed host for the world stage: builds it, keeps its viewport in step with the box, destroys it on unmount. */
export function StageView({ scene, interior, states = LAUNCH_STATES, threads = 0, farolLevel, arvoreLevel = 1, placeLevels, insets, onStage, onViewport }: StageViewProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Stage | null>(null);
  const reduced = useReducedMotion();
  const { hydrated } = useSettings();
  // Latest props for the long-lived callbacks below.
  const live = useRef({ insets, onStage, onViewport, states, threads, farolLevel, arvoreLevel, placeLevels, interior });
  useEffect(() => {
    live.current = { insets, onStage, onViewport, states, threads, farolLevel, arvoreLevel, placeLevels, interior };
  });
  const push = useRef<() => void>(() => {});
  const statesKey = JSON.stringify(states);
  const threadsKey = JSON.stringify(threads);

  useEffect(() => {
    const host = hostRef.current;
    // Until the stored settings are in, `reduced` is a guess: building now would mean a second build when it flips.
    if (!host || !hydrated) return;
    const { states: st, threads: th, farolLevel: lv, arvoreLevel: av, placeLevels: pl, interior: inside } = live.current;
    const stage = createStage(host, { scene, states: st, threads: th, farolLevel: lv, arvoreLevel: av, placeLevels: pl, reduced, interior: inside });
    stageRef.current = stage;
    const sync = () => {
      const { insets: i, onViewport: cb } = live.current;
      const vp: Viewport = { w: host.clientWidth || 390, h: host.clientHeight || 844, top: i.top, bottom: i.bottom, left: i.left ?? 0, right: i.right ?? 0 };
      stage.setViewport(vp);
      cb?.(vp);
    };
    push.current = sync;
    sync();
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(sync);
    ro?.observe(host);
    live.current.onStage?.(stage);
    return () => {
      ro?.disconnect();
      push.current = () => {};
      stageRef.current = null;
      live.current.onStage?.(null);
      stage.destroy();
    };
    // The stage is rebuilt only when the world or the motion preference changes.
  }, [scene, reduced, hydrated, statesKey, threadsKey]);

  useEffect(() => {
    push.current();
  }, [insets.top, insets.bottom, insets.left, insets.right]);

  useEffect(() => {
    if (stageRef.current) stageRef.current.env.farolLevel = farolLevel;
  }, [farolLevel]);

  return <div ref={hostRef} className="nz-stage" data-scene={scene} aria-hidden="true" />;
}
