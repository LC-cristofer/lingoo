import { PAL } from "@/world/palette";
import { useId } from "react";

// The inside of the Torre dos Números, behind a numbers story page: a wall of wooden blocks, a round window onto the sky
// and the wooden floor, softly out of focus so the number cards stay readable. Colours from the bible: wood #C98A4B /
// #9C6631 / #E2A762, sky #CDEBF8, the numbers' gold #F5B12E.

const WOOD = "#C98A4B";
const WOOD_DARK = "#9C6631";
const WOOD_LIGHT = "#E2A762";
const SKY = "#CDEBF8";
const SKY_TOP = "#7CC4EE";
const GOLD = "#F5B12E";

export function TowerRoomBackdrop() {
  const blurId = `tower-room-blur-${useId().replace(/:/g, "")}`;
  return (
    <svg
      viewBox="0 0 1000 625"
      preserveAspectRatio="xMidYMid slice"
      width="100%"
      height="100%"
      aria-hidden="true"
      focusable="false"
      data-variant="tower-room"
      className="art-backdrop"
      style={{ display: "block", position: "absolute", inset: 0 }}
    >
      <defs>
        <filter id={blurId} x="-5%" y="-5%" width="110%" height="110%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>
      <rect width="1000" height="625" fill={WOOD} />
      <g filter={`url(#${blurId})`}>
        {/* The wall of blocks: courses of planks, each course shifted. */}
        <g fill={WOOD_LIGHT} opacity=".55">
          {Array.from({ length: 5 }, (_, row) =>
            Array.from({ length: 6 }, (_, col) => <rect key={`${row}-${col}`} x={(col * 190 + (row % 2) * 95) - 40} y={20 + row * 86} width="176" height="70" rx="12" />),
          )}
        </g>
        {/* The round window and the sky outside. */}
        <circle cx="800" cy="170" r="112" fill={WOOD_DARK} />
        <circle cx="800" cy="170" r="92" fill={SKY} />
        <circle cx="800" cy="236" r="70" fill={SKY_TOP} opacity=".5" />
        <circle cx="770" cy="150" r="26" fill={PAL.cloud} />
        <circle cx="810" cy="142" r="20" fill={PAL.cloud} />
        {/* A gold flag on the wall. */}
        <path d="M150 90 h120 v110 l-60 -34 l-60 34z" fill={GOLD} />
        {/* The floor. */}
        <path d="M0 470 Q500 430 1000 470 V625 H0Z" fill={WOOD_DARK} />
        <path d="M0 520 Q500 488 1000 520 V625 H0Z" fill={WOOD_DARK} opacity=".6" />
      </g>
    </svg>
  );
}
