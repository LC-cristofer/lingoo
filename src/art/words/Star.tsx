import { GroundShadow } from "../shared";
import { COCOA, Gloss, SUN_BASE, SUN_DARK } from "./parts";

// The Torre dos Números' sticker: a plump gold star with the number ten on it.

function starPath(cx: number, cy: number, outer: number, inner: number): string {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? inner : outer;
    return `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`;
  });
  return `M${pts.join(" L")}Z`;
}

export function Star() {
  return (
    <g>
      <GroundShadow rx={60} />
      <path d={starPath(103, 112, 86, 44)} fill={SUN_DARK} stroke={SUN_DARK} strokeWidth="14" strokeLinejoin="round" />
      <path d={starPath(100, 108, 86, 44)} fill={SUN_BASE} stroke={SUN_BASE} strokeWidth="14" strokeLinejoin="round" />
      <text x="100" y="118" textAnchor="middle" dominantBaseline="central" fontFamily="var(--font-display), 'Fredoka', system-ui, sans-serif" fontWeight="700" fontSize="54" fill={COCOA}>
        10
      </text>
      <Gloss cx={68} cy={62} rx={14} ry={6} rot={-45} o={0.55} />
    </g>
  );
}
