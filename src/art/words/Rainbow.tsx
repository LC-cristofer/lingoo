import { GroundShadow } from "../shared";
import { COLOR_HEX } from "../glyphs/ColorCards";
import { Gloss } from "./parts";

// The Jardim das Cores' sticker: a rainbow of the garden's colours resting on two soft clouds.

const BANDS = [COLOR_HEX.red.base, COLOR_HEX.orange.base, COLOR_HEX.yellow.base, COLOR_HEX.green.base, COLOR_HEX.blue.base, COLOR_HEX.purple.base];
const CLOUD = "#FFFFFF";
const CLOUD_SHADE = "#DCEBF6";

function Cloud({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="2" cy="6" rx="34" ry="16" fill={CLOUD_SHADE} />
      <circle cx="-16" cy="-2" r="16" fill={CLOUD} />
      <circle cx="4" cy="-10" r="20" fill={CLOUD} />
      <circle cx="22" cy="0" r="15" fill={CLOUD} />
      <rect x="-30" y="-2" width="60" height="16" rx="8" fill={CLOUD} />
    </g>
  );
}

export function Rainbow() {
  return (
    <g>
      <GroundShadow rx={64} />
      {BANDS.map((c, i) => (
        <path key={c} d={`M${22 + i * 10} 150 a${78 - i * 10} ${78 - i * 10} 0 0 1 ${2 * (78 - i * 10)} 0`} stroke={c} strokeWidth="11" fill="none" />
      ))}
      <Cloud x={34} y={154} s={1.05} />
      <Cloud x={166} y={154} s={1.05} />
      <Gloss cx={52} cy={92} rx={9} ry={4} rot={-50} o={0.5} />
    </g>
  );
}
