/* Inside the Jardim das Cores: a walled garden seen from its gate. The six stops of its one unit are six round stepping
   places along a stone path that winds up between six flower beds, to a wooden arch at the back where the rainbow rises.
   The sun over the arch is the garden's beacon (`bigLamp`) and shines brighter as the garden grows. Every colour is the
   bible's (PAL, the garden's lilac among them). Own gradient ids (`ji-`) never clash with the island's, the farol's, the
   tree's or the tower's. The contract with the area screen is in area-interiors.ts. */
import { PAL } from "./palette";
import { rng } from "./shapes";
import type { AreaInterior } from "./area-interiors";

export const JARDIM_HEIGHT = 2700;

const STOPS: { x: number; y: number; icon: "music" | "talk" | "book" | "star" }[] = [
  { x: 330, y: 2170, icon: "music" },
  { x: 668, y: 1930, icon: "talk" },
  { x: 332, y: 1690, icon: "talk" },
  { x: 668, y: 1450, icon: "talk" },
  { x: 332, y: 1210, icon: "book" },
  { x: 640, y: 970, icon: "star" },
];

/** Where Nino stands at each stop (interior space), in stop order. */
export const JARDIM_LANDINGS: { x: number; y: number }[] = STOPS.map(({ x, y }) => ({ x, y }));

/** The gate we came in through (interior space). */
export const JARDIM_DOOR = { x: 500, y: 2390 } as const;

/** The six flower beds, one beside each stop on the side the path leaves free: the bloom colours of each. */
const BLOOMS = [PAL.cores, PAL.letras, PAL.lamp, PAL.linguas, PAL.cores, PAL.letras];

export function buildJardimInterior(): string {
  const P = PAL;
  const r = rng(77);
  const bloom = (x: number, y: number, c: string, k: number) =>
    `<g><path d="M${x} ${y} v${(16 * k).toFixed(1)}" stroke="${P.leafDark}" stroke-width="${(3 * k).toFixed(1)}" stroke-linecap="round"/>` +
    `<g fill="${c}">${[0, 72, 144, 216, 288].map((a) => `<circle cx="${(x + Math.cos((a * Math.PI) / 180) * 9 * k).toFixed(1)}" cy="${(y + Math.sin((a * Math.PI) / 180) * 9 * k).toFixed(1)}" r="${(7.5 * k).toFixed(1)}"/>`).join("")}</g><circle cx="${x}" cy="${y}" r="${(5 * k).toFixed(1)}" fill="${P.lamp}"/></g>`;

  let g = `<defs><linearGradient id="ji-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.skyTop}"/><stop offset=".6" stop-color="${P.skyMid}"/><stop offset="1" stop-color="${P.skyLow}"/></linearGradient>
    <radialGradient id="ji-glow"><stop offset="0" stop-color="${P.glow}" stop-opacity=".95"/><stop offset=".4" stop-color="${P.lamp}" stop-opacity=".4"/><stop offset="1" stop-color="${P.lamp}" stop-opacity="0"/></radialGradient>
    <radialGradient id="ji-gate-light" cx=".5" cy="1" r=".8"><stop offset="0" stop-color="${P.glow}" stop-opacity=".8"/><stop offset="1" stop-color="${P.glow}" stop-opacity="0"/></radialGradient></defs>`;

  // the sky over the back wall, with soft clouds, then the lawn in wide bands
  g += `<rect x="-400" y="0" width="1800" height="860" fill="url(#ji-sky)"/>`;
  g += ([[170, 300, 1.1], [820, 210, 1.3], [640, 520, 0.9]] as [number, number, number][]).map(([x, y, k], i) =>
    `<g class="bob" style="--i:${i}"><g transform="translate(${x} ${y}) scale(${k})"><ellipse cx="0" cy="14" rx="80" ry="20" fill="${P.cloudShade}"/><circle cx="-34" cy="0" r="30" fill="${P.cloud}"/><circle cx="6" cy="-14" r="40" fill="${P.cloud}"/><circle cx="44" cy="2" r="28" fill="${P.cloud}"/><rect x="-62" y="-2" width="124" height="30" rx="15" fill="${P.cloud}"/></g></g>`).join("");
  g += `<rect x="-400" y="780" width="1800" height="${JARDIM_HEIGHT - 780}" fill="${P.grass}"/>`;
  for (let i = 0; i < 12; i++) g += `<path d="M-400 ${900 + i * 160} Q500 ${860 + i * 160} 1400 ${900 + i * 160} V${960 + i * 160} Q500 ${920 + i * 160} -400 ${960 + i * 160}Z" fill="${i % 2 ? P.grassLight : P.grassDark}" opacity=".35"/>`;

  // the hedge wall along the back and down both sides
  let hedge = `<rect x="-400" y="700" width="1800" height="150" fill="${P.leafDark}"/>`;
  for (let x = -380; x < 1400; x += 90) hedge += `<circle cx="${x + r() * 14}" cy="${704 + r() * 20}" r="${52 + r() * 12}" fill="${P.leaf}"/><circle cx="${x + 40}" cy="${724 + r() * 16}" r="${40 + r() * 10}" fill="${P.leafLight}" opacity=".7"/>`;
  for (let y = 840; y < JARDIM_HEIGHT - 120; y += 78) {
    hedge += `<circle cx="${-6 + r() * 24}" cy="${y}" r="${58 + r() * 14}" fill="${P.leaf}"/><circle cx="${40 + r() * 16}" cy="${y + 14}" r="${36 + r() * 10}" fill="${P.leafLight}" opacity=".7"/>`;
    hedge += `<circle cx="${1006 - r() * 24}" cy="${y + 30}" r="${58 + r() * 14}" fill="${P.leaf}"/><circle cx="${960 - r() * 16}" cy="${y + 44}" r="${36 + r() * 10}" fill="${P.leafLight}" opacity=".7"/>`;
  }
  g += `<g id="ji-hedge">${hedge}</g>`;
  // blooms dotted on the hedge
  g += `<g>${Array.from({ length: 34 }, (_, i) => {
    const left = i % 2 === 0, y = 760 + Math.floor(i / 2) * 104 + r() * 30;
    return bloom(left ? 12 + r() * 50 : 940 + r() * 50, y, [P.cores, P.letras, P.lamp, "#FFFFFF"][i % 4], 0.8);
  }).join("")}</g>`;

  // the stone path: from the gate, through every stop, to the arch
  const pts: [number, number][] = [[500, 2380], ...STOPS.map((s): [number, number] => [s.x, s.y]), [500, 780]];
  const d = pts.map(([x, y], i) => {
    if (i === 0) return `M${x} ${y}`;
    const [px, py] = pts[i - 1];
    return `C${px} ${(py + y) / 2} ${x} ${(py + y) / 2} ${x} ${y}`;
  }).join(" ");
  g += `<path d="${d}" stroke="${P.pathEdge}" stroke-width="190" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${P.path}" stroke-width="164" fill="none" stroke-linecap="round"/>`;
  // flagstones laid along the way
  let stones = "";
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[i + 1], n = 9;
    for (let k = 0; k < n; k++) {
      const t = k / n, u = t * t * (3 - 2 * t); // the same ease as the curve between two stops
      const x = x1 + (x2 - x1) * u + (r() - 0.5) * 70, y = y1 + (y2 - y1) * t;
      stones += `<ellipse class="path-stone" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(22 + r() * 12).toFixed(1)}" ry="${(11 + r() * 5).toFixed(1)}" fill="${[P.cream, P.pathEdge, P.rockLight][k % 3]}" opacity=".85"/>`;
    }
  }
  g += `<g>${stones}</g>`;

  // the flower beds, one beside each stop on the side the path leaves free
  const bed = (cx: number, cy: number, c: string, i: number) => {
    let b = `<g class="bed" data-i="${i}"><ellipse cx="${cx}" cy="${cy + 16}" rx="132" ry="52" fill="${P.soilDeep}"/><ellipse cx="${cx}" cy="${cy + 6}" rx="130" ry="50" fill="${P.soil}"/><ellipse cx="${cx}" cy="${cy - 4}" rx="116" ry="40" fill="${P.soilMid}"/>`;
    const cols = [c, P.lamp, "#FFFFFF", P.linguas, c];
    for (let k = 0; k < 9; k++) b += bloom(cx - 96 + k * 24 + (r() - 0.5) * 10, cy - 8 + ((k % 3) - 1) * 18, cols[k % cols.length], 1.15);
    return b + `</g>`;
  };
  g += STOPS.map((s, i) => bed(s.x > 500 ? 150 : 850, s.y + 70, BLOOMS[i], i)).join("");

  // the gate we came in through, at the bottom: two posts and an arch, light beyond
  const dy = JARDIM_DOOR.y;
  g += `<rect x="370" y="${dy - 290}" width="260" height="290" fill="url(#ji-gate-light)"/>`;
  g += `<rect x="-400" y="${dy + 20}" width="1800" height="${JARDIM_HEIGHT - dy - 20}" fill="${P.grassDark}"/><rect x="-400" y="${dy + 20}" width="1800" height="16" fill="${P.grassEdge}"/>`;
  g += `<path d="M396 ${dy + 20} V${dy - 140} a104 104 0 0 1 208 0 V${dy + 20}" stroke="${P.woodDark}" stroke-width="22" fill="none" stroke-linecap="round"/><path d="M396 ${dy + 20} V${dy - 140} a104 104 0 0 1 208 0 V${dy + 20}" stroke="${P.woodLight}" stroke-width="7" fill="none" stroke-linecap="round" opacity=".8"/>`;
  g += `<g>${[0, 1, 2, 3, 4, 5, 6].map((i) => `<circle cx="${(402 + 196 * (i / 6)).toFixed(1)}" cy="${(dy - 140 - Math.sin((i / 6) * Math.PI) * 104).toFixed(1)}" r="13" fill="${i % 2 ? P.leaf : P.leafLight}"/>`).join("")}</g>`;
  g += `<circle cx="500" cy="${dy - 244}" r="12" fill="${P.cores}"/><circle cx="500" cy="${dy - 244}" r="4.4" fill="${P.lamp}"/>`;
  g += `<ellipse cx="500" cy="${dy + 74}" rx="200" ry="40" fill="${P.cores}"/><ellipse cx="500" cy="${dy + 74}" rx="156" ry="28" fill="none" stroke="${P.cream}" stroke-width="6" stroke-dasharray="14 10"/>`;

  // the arch at the back where the rainbow rises, and the sun that is the garden's beacon
  const bands = [P.letras, P.lamp, P.leaf, P.linguas, P.cores];
  g += `<g id="ji-rainbow">${bands.map((c, i) => `<path d="M${180 + i * 22} 840 V560 a${320 - i * 22} ${300 - i * 22} 0 0 1 ${2 * (320 - i * 22)} 0 V840" stroke="${c}" stroke-width="22" fill="none" opacity=".92" transform="translate(0 -0)"/>`).join("")}</g>`;
  g += `<circle id="bigLampGlow" cx="500" cy="480" r="210" fill="url(#ji-glow)" opacity=".25"/><circle id="bigLamp" cx="500" cy="480" r="82" fill="${P.lamp}" opacity=".45"/>`;
  g += `<path d="M390 840 V620 a110 110 0 0 1 220 0 V840" stroke="${P.woodDark}" stroke-width="26" fill="none" stroke-linecap="round"/><path d="M390 840 V620 a110 110 0 0 1 220 0 V840" stroke="${P.woodLight}" stroke-width="8" fill="none" stroke-linecap="round" opacity=".8"/>`;
  g += `<g>${Array.from({ length: 11 }, (_, i) => `<circle cx="${(396 + 208 * (i / 10)).toFixed(1)}" cy="${(620 - Math.sin((i / 10) * Math.PI) * 112).toFixed(1)}" r="14" fill="${i % 2 ? P.leaf : P.leafLight}"/>`).join("")}</g>`;
  g += [0.12, 0.3, 0.5, 0.7, 0.88].map((t, i) => `<circle cx="${(396 + 208 * t).toFixed(1)}" cy="${(620 - Math.sin(t * Math.PI) * 112).toFixed(1)}" r="9" fill="${[P.cores, P.letras, P.lamp, P.linguas, P.cores][i]}"/>`).join("");

  // butterflies over the beds
  g += ([[240, 1840, P.letras], [760, 1560, P.linguas], [260, 1320, P.cores], [730, 1100, P.lamp]] as [number, number, string][]).map(([x, y, c], i) =>
    `<g transform="translate(${x} ${y})"><g class="bob" style="--i:${i + 3}"><ellipse cx="-12" cy="-6" rx="14" ry="19" fill="${c}"/><ellipse cx="12" cy="-6" rx="14" ry="19" fill="${c}"/><ellipse cx="-9" cy="12" rx="9" ry="12" fill="${c}" opacity=".85"/><ellipse cx="9" cy="12" rx="9" ry="12" fill="${c}" opacity=".85"/><rect x="-2" y="-18" width="4" height="40" rx="2" fill="${P.ink}"/></g></g>`).join("");

  // the stops: a round stone to stand on, a halo for the suggested one, a face with its icon
  const icon = (k: string, x: number, y: number, c: string) => ({
    music: `<path d="M${x - 8} ${y + 12} V${y - 14} l20 -5 V${y + 8}" stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${x - 13}" cy="${y + 13}" r="7" fill="${c}"/><circle cx="${x + 7}" cy="${y + 9}" r="7" fill="${c}"/>`,
    talk: `<rect x="${x - 20}" y="${y - 16}" width="40" height="28" rx="10" fill="${c}"/><path d="M${x - 8} ${y + 10} l-6 10 l14 -8z" fill="${c}"/><circle cx="${x - 9}" cy="${y - 2}" r="3" fill="${P.cloud}"/><circle cx="${x}" cy="${y - 2}" r="3" fill="${P.cloud}"/><circle cx="${x + 9}" cy="${y - 2}" r="3" fill="${P.cloud}"/>`,
    book: `<path d="M${x} ${y - 12} q-12 -8 -24 -4 v28 q12 -4 24 4 q12 -8 24 -4 v-28 q-12 -4 -24 4z" fill="${c}"/><path d="M${x} ${y - 12} v28" stroke="${P.cloud}" stroke-width="2.5"/>`,
    star: `<path d="M${x} ${y - 22} l6.5 13.5 14.8 1.8-10.9 10.2 2.8 14.6L${x} ${y + 11} l-13.2 7.1 2.8-14.6-10.9-10.2 14.8-1.8z" fill="${c}"/>`,
  })[k];
  g += STOPS.map((s, i) => `<g class="stop" data-i="${i}"><ellipse cx="${s.x}" cy="${s.y + 40}" rx="96" ry="26" fill="${P.rockDark}"/><ellipse cx="${s.x}" cy="${s.y + 30}" rx="96" ry="26" fill="${P.rock}"/>` +
    `<circle class="stop-halo" cx="${s.x}" cy="${s.y - 18}" r="100" fill="url(#ji-glow)" opacity="0"/>` +
    `<circle cx="${s.x}" cy="${s.y - 10}" r="62" fill="${P.coresDark}"/><circle class="stop-face" cx="${s.x}" cy="${s.y - 18}" r="62" fill="${P.cream}"/>` +
    `<g class="stop-icon" transform="translate(${s.x} ${s.y - 18}) scale(1.3) translate(${-s.x} ${-(s.y - 18)})">${icon(s.icon, s.x, s.y - 18, P.coresDark)}</g>` +
    `<g class="stop-done" opacity="0" transform="translate(10 -12)"><circle cx="${s.x + 36}" cy="${s.y - 52}" r="17" fill="${P.lamp}"/><path d="M${s.x + 36} ${s.y - 64} l3.4 7 7.6 .9-5.6 5.3 1.4 7.5-6.8-3.7-6.8 3.7 1.4-7.5-5.6-5.3 7.6-.9z" fill="${P.cloud}"/></g></g>`).join("");
  g += `<g id="slotInterior"></g>`;
  return g;
}

export const JARDIM_INTERIOR: AreaInterior = { build: buildJardimInterior, landings: JARDIM_LANDINGS, door: JARDIM_DOOR, height: JARDIM_HEIGHT };
