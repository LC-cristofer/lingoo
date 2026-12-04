"use client";

import { createContext, useContext } from "react";
import { AREA_BACK, isSimpleArea, type SimpleArea } from "@/domain/letras/area";
import { AREA_INTERIORS } from "@/world/area-interiors";
import { ARVORE_HEIGHT, ARVORE_LANDINGS, buildArvoreInterior } from "@/world/arvore-interior";
import { FAROL_LANDINGS, buildFarolInterior } from "@/world/farol-interior";

export type BackdropVariant = "sky" | "interior" | "night" | "farol" | "arvore";

/** Which landing the screen is "standing" on (an index into FAROL_LANDINGS, ARVORE_LANDINGS inside the tree, or the place's own landings): set by the stop screen. */
export const LandingContext = createContext<number | null>(null);

/** Which interior the stop screens behind "farol" backdrops show: the stop screen of a letras unit says "arvore", a simple place's its area. */
export type InteriorId = "farol" | "arvore" | SimpleArea;
export const InteriorContext = createContext<InteriorId>("farol");
/** The label of the way out of a stop played in that interior ("Voltar ao farol", "Voltar à torre"…). */
export const backLabelOf = (id: InteriorId): string => AREA_BACK[id === "arvore" ? "letras" : id];

const DEFAULT_LANDING = 2;
/** The interior is 1000 wide; the view shows a 1400-tall slice of it, centred on the landing and kept inside the wall. */
const VIEW_H = 1400;
const WORLD_H = 2700;

let interiorMarkup: string | null = null;
/** The interior picture, built once. Its ids are renamed or dropped so they never clash with the farol stage's (that one may be hidden). */
function interior(): string {
  interiorMarkup ??= buildFarolInterior()
    .replace(/ id="(?!fi-)[^"]*"/g, "")
    .replaceAll('id="fi-', 'id="bd-')
    .replaceAll("url(#fi-", "url(#bd-");
  return interiorMarkup;
}

let arvoreMarkup: string | null = null;
/** The tree's interior, built once, with its own `bt-` ids (the farol's picture may be on the page too). */
function arvore(): string {
  arvoreMarkup ??= buildArvoreInterior()
    .replace(/ id="(?!ai-)[^"]*"/g, "")
    .replaceAll('id="ai-', 'id="bt-')
    .replaceAll("url(#ai-", "url(#bt-");
  return arvoreMarkup;
}

const areaMarkup = new Map<SimpleArea, string>();
/** A simple place's interior, built once, with every id renamed to its own `bd-<area>-` prefix. */
function areaPicture(area: SimpleArea, build: () => string): string {
  let m = areaMarkup.get(area);
  if (m === undefined) {
    const p = `bd-${area}-`;
    m = build()
      .replace(/ id="([^"]*)"/g, ` id="${p}$1"`)
      .replace(/url\(#/g, `url(#${p}`)
      .replace(/href="#/g, `href="#${p}`);
    areaMarkup.set(area, m);
  }
  return m;
}

function AreaPicture({ area, landing }: { area: SimpleArea; landing: number }) {
  const inside = AREA_INTERIORS[area];
  if (!inside) return null;
  const L = inside.landings[Math.max(0, Math.min(inside.landings.length - 1, landing))];
  const top = Math.max(0, Math.min(inside.height - VIEW_H, L.y - VIEW_H / 2));
  return (
    <>
      <svg className="k-farol-pic" viewBox={`0 ${top} 1000 ${VIEW_H}`} preserveAspectRatio="xMidYMid slice" focusable="false" dangerouslySetInnerHTML={{ __html: areaPicture(area, inside.build) }} />
      <i className="k-veil" />
    </>
  );
}

function ArvorePicture({ landing }: { landing: number }) {
  const L = ARVORE_LANDINGS[Math.max(0, Math.min(ARVORE_LANDINGS.length - 1, landing))];
  const top = Math.max(0, Math.min(ARVORE_HEIGHT - VIEW_H, L.y - VIEW_H / 2));
  return (
    <>
      <svg className="k-farol-pic" viewBox={`0 ${top} 1000 ${VIEW_H}`} preserveAspectRatio="xMidYMid slice" focusable="false" dangerouslySetInnerHTML={{ __html: arvore() }} />
      <i className="k-veil" />
    </>
  );
}

function FarolPicture({ landing }: { landing: number }) {
  const L = FAROL_LANDINGS[Math.max(0, Math.min(FAROL_LANDINGS.length - 1, landing))];
  const top = Math.max(0, Math.min(WORLD_H - VIEW_H, L.y - VIEW_H / 2));
  return (
    <>
      <svg className="k-farol-pic" viewBox={`0 ${top} 1000 ${VIEW_H}`} preserveAspectRatio="xMidYMid slice" focusable="false" dangerouslySetInnerHTML={{ __html: interior() }} />
      <i className="k-veil" />
    </>
  );
}

/**
 * The full-bleed background of a screen, behind everything, with the paper grain over it.
 * sky: the day sky (map, start, memory home). interior: a warm stone wall with a soft vignette.
 * night: the night gradient. farol: the farol's interior, still, blurred and veiled in cream, centred on the stop's landing
 * (inside the Árvore das Letras' stops, the same slot shows the tree's trunk instead; "arvore" asks for it outright).
 * Decorative: hidden from screen readers, never takes a tap.
 */
export function Backdrop({ variant = "sky" }: { variant?: BackdropVariant }) {
  const landing = useContext(LandingContext);
  const interiorOf = useContext(InteriorContext);
  const tree = variant === "arvore" || (variant === "farol" && interiorOf === "arvore");
  // Inside a simple place the same slot shows the place's own interior (the farol's look: blurred, veiled).
  const place = variant === "farol" && isSimpleArea(interiorOf) && AREA_INTERIORS[interiorOf] ? interiorOf : null;
  const shown = tree ? "arvore" : place ?? variant;
  return (
    <div className={`k-backdrop is-${tree ? "arvore" : place ? "farol" : variant}`} data-variant={shown} aria-hidden="true">
      {tree ? (
        <ArvorePicture landing={landing ?? 0} />
      ) : place ? (
        <AreaPicture area={place} landing={landing ?? 0} />
      ) : variant === "farol" ? (
        <FarolPicture landing={landing ?? DEFAULT_LANDING} />
      ) : null}
      <i className="k-grain" />
    </div>
  );
}
