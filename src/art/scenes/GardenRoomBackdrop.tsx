import { PAL } from "@/world/palette";
import { useId } from "react";

// Inside the Jardim das Cores, behind a colours story page: a soft sky, hedges, a path of stones between flower beds and the
// grass, out of focus so the colour cards stay readable. Colours from the bible: grass #86CC5E / #6DB64C, hedge #3F8F45,
// sky #CDEBF8, path #F6E2B8, the flowers' own #A57BEA, #FF7A5C and #FFC94A.

const GRASS = "#86CC5E";
const GRASS_DARK = "#6DB64C";
const HEDGE = "#3F8F45";
const HEDGE_LIGHT = "#5DB55A";
const SKY = "#CDEBF8";
const PATH = "#F6E2B8";
const PATH_EDGE = "#E3C58C";
const SOIL = "#A46A3E";

const BED_FLOWERS: [number, number, string][] = [
  [130, 470, PAL.letras], [175, 492, PAL.lamp], [215, 466, PAL.cores], [150, 520, PAL.cloud],
  [800, 480, PAL.cores], [845, 456, PAL.letras], [885, 490, PAL.lamp], [830, 524, PAL.linguas],
];

export function GardenRoomBackdrop() {
  const blurId = `garden-room-blur-${useId().replace(/:/g, "")}`;
  return (
    <svg
      viewBox="0 0 1000 625"
      preserveAspectRatio="xMidYMid slice"
      width="100%"
      height="100%"
      aria-hidden="true"
      focusable="false"
      data-variant="garden-room"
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
        {/* The sky and a cloud. */}
        <circle cx="760" cy="110" r="64" fill={PAL.cloud} opacity=".7" />
        <circle cx="820" cy="124" r="48" fill={PAL.cloud} opacity=".7" />
        {/* The hedge along the back, then the lawn. */}
        <rect x="-20" y="190" width="1040" height="150" rx="60" fill={HEDGE} />
        {Array.from({ length: 9 }, (_, i) => (
          <circle key={i} cx={40 + i * 120} cy={200} r={52} fill={HEDGE_LIGHT} opacity=".6" />
        ))}
        <rect x="-20" y="300" width="1040" height="340" fill={GRASS} />
        <path d="M0 420 Q500 380 1000 420 V625 H0Z" fill={GRASS_DARK} opacity=".6" />
        {/* The stone path winding to the back. */}
        <path d="M430 625 Q520 520 470 430 Q430 360 500 300 L530 300 Q480 370 520 430 Q590 520 600 625Z" fill={PATH} stroke={PATH_EDGE} strokeWidth="6" />
        {/* Two flower beds. */}
        <ellipse cx="170" cy="500" rx="120" ry="52" fill={SOIL} />
        <ellipse cx="850" cy="500" rx="120" ry="52" fill={SOIL} />
        {BED_FLOWERS.map(([x, y, c]) => (
          <g key={`${x}-${y}`}>
            <circle cx={x} cy={y} r="22" fill={c} />
            <circle cx={x} cy={y} r="8" fill={PAL.lamp} />
          </g>
        ))}
      </g>
    </svg>
  );
}
