import { PAL } from "@/world/palette";
import { useId } from "react";

// By the Lago das Descobertas, behind a conversation story page: a soft sky, hills, the lake with lily pads, a wooden dock and
// reeds, out of focus so the gesture cards stay readable. Colours from the bible: sky #CDEBF8, grass #86CC5E / #6DB64C,
// water #6CCBE3 / #45AECB / #C2EEF7, wood #C98A4B / #9C6631, leaf #5DB55A.

const SKY = "#CDEBF8";
const GRASS = "#86CC5E";
const GRASS_DARK = "#6DB64C";
const WATER = "#6CCBE3";
const WATER_DEEP = "#45AECB";
const WATER_LIGHT = "#C2EEF7";
const WOOD = "#C98A4B";
const WOOD_DARK = "#9C6631";
const LEAF = "#5DB55A";
const LEAF_DARK = "#3F8F45";

const PADS: [number, number, number][] = [[300, 470, 34], [420, 540, 28], [640, 500, 38], [760, 560, 30], [560, 440, 22]];
const REEDS: number[] = [60, 96, 920, 950];

export function LakeRoomBackdrop() {
  const blurId = `lake-room-blur-${useId().replace(/:/g, "")}`;
  return (
    <svg
      viewBox="0 0 1000 625"
      preserveAspectRatio="xMidYMid slice"
      width="100%"
      height="100%"
      aria-hidden="true"
      focusable="false"
      data-variant="lake-room"
      className="art-backdrop"
      style={{ display: "block", position: "absolute", inset: 0 }}
    >
      <defs>
        <filter id={blurId} x="-5%" y="-5%" width="110%" height="110%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>
      <rect width="1000" height="625" fill={SKY} />
      <g filter={`url(#${blurId})`}>
        <circle cx="780" cy="100" r="62" fill={PAL.cloud} opacity=".7" />
        <circle cx="840" cy="116" r="46" fill={PAL.cloud} opacity=".7" />
        {/* The far hills and the shore. */}
        <path d="M-20 300 Q160 220 340 290 Q520 230 700 290 Q860 240 1020 296 V380 H-20Z" fill={GRASS} />
        <path d="M-20 340 Q300 290 560 336 Q820 292 1020 340 V400 H-20Z" fill={GRASS_DARK} opacity=".6" />
        {/* The lake. */}
        <path d="M-20 372 Q140 350 320 366 Q520 346 720 364 Q880 350 1020 372 V640 H-20Z" fill={WATER} />
        <path d="M-20 470 Q260 440 520 468 Q780 442 1020 470 V640 H-20Z" fill={WATER_DEEP} opacity=".55" />
        <g stroke={WATER_LIGHT} strokeWidth="6" strokeLinecap="round" fill="none">
          <path d="M120 410 h90" />
          <path d="M520 400 h70" />
          <path d="M820 430 h110" />
          <path d="M360 600 h120" />
        </g>
        {/* Lily pads with a little flower. */}
        {PADS.map(([x, y, r], i) => (
          <g key={`${x}-${y}`}>
            <ellipse cx={x} cy={y} rx={r} ry={r * 0.38} fill={i % 2 ? LEAF : LEAF_DARK} />
            {i % 2 === 0 ? <circle cx={x + r * 0.2} cy={y - 8} r="9" fill={PAL.cream} /> : null}
          </g>
        ))}
        {/* The dock, in front on the left. */}
        <path d="M-20 520 H300 L360 600 H-20Z" fill={WOOD} />
        <path d="M-20 520 H300 L312 536 H-20Z" fill={WOOD_DARK} opacity=".6" />
        <path d="M60 520 L90 600 M160 520 L190 600 M260 520 L284 600" stroke={WOOD_DARK} strokeWidth="6" />
        {/* Reeds. */}
        {REEDS.map((x) => (
          <g key={x}>
            <path d={`M${x} 470 q-6 -80 4 -150`} stroke={LEAF_DARK} strokeWidth="9" strokeLinecap="round" fill="none" />
            <path d={`M${x + 22} 480 q8 -70 -2 -130`} stroke={LEAF} strokeWidth="8" strokeLinecap="round" fill="none" />
            <ellipse cx={x + 4} cy="320" rx="8" ry="20" fill={WOOD_DARK} />
          </g>
        ))}
      </g>
    </svg>
  );
}
