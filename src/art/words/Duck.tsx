import { GroundShadow, INK, WHITE, BLUSH } from "../shared";
import { Gloss, SUN_BASE, SUN_DARK, WATER } from "./parts";

// The Lago das Descobertas' sticker: a plump yellow duck afloat on a little water. The beak is a deeper orange, never Nino's.

const BEAK = "#F28C28";
const BEAK_DARK = "#D4741A";

export function Duck() {
  return (
    <g>
      <GroundShadow rx={64} />
      <ellipse cx="100" cy="172" rx="74" ry="17" fill={WATER.dark} />
      <ellipse cx="100" cy="169" rx="74" ry="17" fill={WATER.base} />
      <path d="M142 128 q24 -6 32 -28 q2 26 -16 44z" fill={SUN_DARK} />
      <ellipse cx="100" cy="142" rx="56" ry="36" fill={SUN_DARK} />
      <ellipse cx="98" cy="138" rx="56" ry="36" fill={SUN_BASE} />
      <path d="M84 136 q22 -22 50 -6 q-10 26 -40 24 q-14 -4 -10 -18z" fill={SUN_DARK} opacity=".55" />
      <circle cx="68" cy="86" r="32" fill={SUN_DARK} transform="translate(3 4)" />
      <circle cx="68" cy="86" r="32" fill={SUN_BASE} />
      <path d="M40 90 q-22 2 -26 12 q10 9 30 3z" fill={BEAK_DARK} />
      <path d="M40 87 q-22 1 -26 11 q10 8 30 3z" fill={BEAK} />
      <circle cx="76" cy="78" r="5.2" fill={INK} />
      <circle cx="77.8" cy="76" r="1.8" fill={WHITE} />
      <ellipse cx="86" cy="96" rx="8" ry="5" fill={BLUSH} opacity=".4" />
      <path d="M34 168 q22 -10 44 0 M120 172 q22 -8 44 0" stroke={WATER.light} strokeWidth="4" strokeLinecap="round" fill="none" />
      <Gloss cx={56} cy={70} rx={10} ry={5} rot={-45} o={0.55} />
    </g>
  );
}
