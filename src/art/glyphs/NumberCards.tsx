import type { ArtId } from "@/domain/trail/schema";
import { GroundShadow } from "../shared";
import { Gloss, LEAVES, TRUNK } from "../words/parts";

// The Torre dos Números' cards. A number card is a glyph (Glyph.tsx draws its numeral). A count card is the same cream
// card with N small apples in a tidy grid and no text, so counting is the only way to read it.

const CARD = "#FFF8EC";
const EDGE = "#E9D9BD";
const RED = "#EF5B4F";
const RED_DARK = "#D6453F";

/** The frame of the Torre and Jardim cards: tight on the card, so the apples and splashes fill the tile at phone size (the letter cards keep the shared frame). */
export const CARD_VIEW_BOX = "4 12 192 192";

const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];

export const isNumberCard = (id: ArtId): boolean => id.startsWith("num-");
export const isCountCard = (id: ArtId): boolean => id.startsWith("count-");
const amount = (id: ArtId): number => Number(id.slice(id.indexOf("-") + 1));

/** "one apple", "seven apples": the accessible name of a count card. */
export function countLabel(id: ArtId): string {
  const n = amount(id);
  return `${WORDS[n]} apple${n === 1 ? "" : "s"}`;
}

/** Apples per row, top to bottom, for each amount (never more than 4 across: the apples stay big enough to count). */
const ROWS: Record<number, number[]> = {
  1: [1], 2: [2], 3: [3], 4: [2, 2], 5: [3, 2], 6: [3, 3], 7: [4, 3], 8: [4, 4], 9: [3, 3, 3], 10: [4, 3, 3],
};

/** How big the apples are drawn: the fewer, the bigger. */
const SCALE: Record<number, number> = { 1: 2.6, 2: 2.2, 3: 1.8, 4: 1.9, 5: 1.6, 6: 1.6, 7: 1.3, 8: 1.3, 9: 1.3, 10: 1.25 };

/** Where the apples of a count card sit (card space), rows centred on the card. */
export function applePlaces(n: number): { x: number; y: number; s: number }[] {
  const rows = ROWS[n] ?? [n];
  const s = SCALE[n] ?? 1;
  const pitch = 34 * s;
  const gap = rows.length === 1 ? 0 : Math.max(40 * s, 46);
  const out: { x: number; y: number; s: number }[] = [];
  rows.forEach((count, r) => {
    const y = 106 + (r - (rows.length - 1) / 2) * gap;
    for (let c = 0; c < count; c++) out.push({ x: 100 + (c - (count - 1) / 2) * pitch, y, s });
  });
  return out;
}

function SmallApple({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g data-apple="" data-x={x.toFixed(1)} data-y={y.toFixed(1)} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s})`}>
      <circle cx="1.5" cy="2" r="14" fill={RED_DARK} />
      <circle cx="0" cy="0" r="13.5" fill={RED} />
      <path d="M-3 -12 Q0 -8 3 -12 Q0 -14 -3 -12Z" fill={RED_DARK} />
      <path d="M0 -11 Q-1 -17 3 -21" stroke={TRUNK.dark} strokeWidth="2.6" strokeLinecap="round" fill="none" />
      <path d="M3 -16 Q10 -23 18 -18 Q13 -10 3 -16Z" fill={LEAVES.base} />
      <Gloss cx={-5} cy={-5} rx={4.5} ry={2.8} o={0.5} />
    </g>
  );
}

export function CountCard({ id }: { id: ArtId }) {
  return (
    <g>
      <GroundShadow rx={72} />
      <rect x="10" y="18" width="180" height="176" rx="36" fill={CARD} stroke={EDGE} strokeWidth="4" />
      {applePlaces(amount(id)).map((a, i) => (
        <SmallApple key={i} {...a} />
      ))}
    </g>
  );
}
