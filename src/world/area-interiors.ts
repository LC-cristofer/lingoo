/* The insides of the simple places (Torre dos Números, Jardim das Cores, Lago das Descobertas): each one an SVG
   built by a pure function, with six landings (one per stop, in order) and the door the camera starts at.
   The contract the area screen and the stop backdrops rely on:
   - the picture is 1000 units wide and `height` tall, with a `<g id="slotInterior">` where Nino is drawn;
   - one `<g class="stop">` per landing, in stop order, which may hold `.stop-face`, `.stop-icon`, `.stop-done`
     (shown once the stop is finished) and `.stop-halo` (shown on the suggested stop);
   - its own ids carry a prefix of their own (never clashing with the island's, the farol's or the tree's).
   A place registers its interior here (Tasks 2-4); a place without one has no screen yet. */
import type { SimpleArea } from "@/domain/letras/area";
import { JARDIM_INTERIOR } from "./jardim-interior";
import { LAGO_INTERIOR } from "./lago-interior";
import { TORRE_INTERIOR } from "./torre-interior";

export type AreaInterior = {
  /** The whole picture (SVG markup, without the outer `<svg>`). */
  build(): string;
  /** Where Nino stands on each of the six platforms (interior space), in stop order. */
  landings: readonly { x: number; y: number }[];
  /** The door we came in through (interior space). */
  door: { x: number; y: number };
  /** The picture's height (world units). */
  height: number;
};

export const AREA_INTERIORS: Partial<Record<SimpleArea, AreaInterior>> = {
  numeros: TORRE_INTERIOR,
  cores: JARDIM_INTERIOR,
  lago: LAGO_INTERIOR,
};
