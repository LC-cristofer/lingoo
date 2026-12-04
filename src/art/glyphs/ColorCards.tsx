import type { ArtId } from "@/domain/trail/schema";
import { GroundShadow } from "../shared";
import { Gloss } from "../words/parts";
import { CARD_VIEW_BOX } from "./NumberCards";

// The Jardim das Cores' cards. A colour card is the same cream card as the letter and count cards with one splash of paint
// on it and no text: the colour is the whole picture. A coloured ball is ONE ball shape drawn in each colour (the plain
// `ball` picture of the letters tree is another drawing and stays as it is). The colours are content here (a red or black
// splash is what "red" or "black" look like), so they are not the app's palette: the orange is a deeper orange on purpose,
// never Nino's own orange.

export { CARD_VIEW_BOX };

const CARD = "#FFF8EC";
const EDGE = "#E9D9BD";

export const COLOR_NAMES = ["red", "blue", "yellow", "green", "orange", "purple", "pink", "brown", "black", "white"] as const;
export type ColorName = (typeof COLOR_NAMES)[number];

/** Each colour as painted: its base, a darker shade for the underside, a lighter one for the lit side. */
export const COLOR_HEX: Record<ColorName, { base: string; dark: string; light: string }> = {
  red: { base: "#E53E3E", dark: "#BF2B2B", light: "#F57C7C" },
  blue: { base: "#3B82F6", dark: "#2563C9", light: "#7FB0FA" },
  yellow: { base: "#FFD23F", dark: "#E8B520", light: "#FFE680" },
  green: { base: "#4CBB5A", dark: "#36994A", light: "#8BDB94" },
  orange: { base: "#F28C28", dark: "#D4741A", light: "#F8B466" },
  purple: { base: "#9B5DE5", dark: "#7A42C4", light: "#C198F0" },
  pink: { base: "#FF8FB8", dark: "#E26A98", light: "#FFBCD6" },
  brown: { base: "#8B5A2B", dark: "#6B4220", light: "#B38558" },
  black: { base: "#2E2E38", dark: "#1A1A22", light: "#5A5A68" },
  white: { base: "#FFFFFF", dark: "#D9CFBE", light: "#FFFFFF" },
};

export const isColorCard = (id: ArtId): boolean => id.startsWith("color-");
export const isBallCard = (id: ArtId): boolean => id.startsWith("ball-");
const nameOf = (id: ArtId): ColorName => id.slice(id.indexOf("-") + 1) as ColorName;

/** "blue" for color-blue, "blue ball" for ball-blue: the accessible name. */
export const colorLabel = (id: ArtId): string => (isBallCard(id) ? `${nameOf(id)} ball` : nameOf(id));

const SPLASH = "M100 46 C125 38 152 52 156 78 C170 90 168 118 154 130 C158 154 134 168 112 160 C96 176 66 168 62 146 C40 140 36 112 50 98 C42 72 64 54 86 58 C90 50 94 48 100 46Z";

export function ColorCard({ id }: { id: ArtId }) {
  const c = COLOR_HEX[nameOf(id)];
  const white = nameOf(id) === "white";
  const edge = white ? { stroke: c.dark, strokeWidth: 3 } : {};
  return (
    <g>
      <GroundShadow rx={72} />
      <rect x="10" y="18" width="180" height="176" rx="36" fill={CARD} stroke={EDGE} strokeWidth="4" />
      <path d={SPLASH} fill={c.dark} transform="translate(3 4)" {...edge} />
      <path d={SPLASH} fill={c.base} {...edge} />
      {[[160, 54, 8], [42, 58, 6], [152, 168, 7], [48, 162, 5]].map(([x, y, r]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill={c.base} {...edge} />
      ))}
      <path d="M70 84 C80 68 98 64 112 68" stroke={c.light} strokeWidth="9" strokeLinecap="round" fill="none" opacity=".75" />
    </g>
  );
}

const CX = 100;
const CY = 124;
const R = 68;

/** One ball, any colour: the shade under it, two seams and a gloss, all from the colour's own three tones. */
export function BallCard({ id }: { id: ArtId }) {
  const c = COLOR_HEX[nameOf(id)];
  return (
    <g>
      <GroundShadow rx={58} cy={198} />
      <circle cx={CX} cy={CY} r={R} fill={c.dark} stroke={c.dark} strokeWidth="3" />
      <path d={`M${CX - R} ${CY} a${R} ${R} 0 0 1 ${2 * R} 0 a${R + 4} ${R - 6} 0 0 0 ${-2 * R} 0Z`} fill={c.base} />
      <circle cx={CX - 4} cy={CY - 5} r={R - 8} fill={c.base} />
      <path d={`M${CX - 46} ${CY - 44} Q${CX} ${CY - 8} ${CX + 46} ${CY - 44}`} stroke={c.dark} strokeWidth="4" strokeLinecap="round" fill="none" opacity=".55" />
      <path d={`M${CX - 46} ${CY + 40} Q${CX} ${CY + 6} ${CX + 46} ${CY + 40}`} stroke={c.dark} strokeWidth="4" strokeLinecap="round" fill="none" opacity=".55" />
      <Gloss cx={72} cy={84} rx={17} ry={9.5} o={0.6} />
    </g>
  );
}
