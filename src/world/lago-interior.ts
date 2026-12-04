/* Inside the Lago das Descobertas: a lake seen from its dock. The six stops of its one unit are six big stepping stones across
   the water, winding up between lily pads and reeds to the far shore where the sun rises over the hills. The sun is the
   lake's beacon (`bigLamp`) and shines brighter as the lake grows. Every colour is the bible's (PAL, the lake's teal among
   them). Own gradient ids (`li-`) never clash with the island's, the farol's, the tree's, the tower's or the garden's. The
   contract with the area screen is in area-interiors.ts. */
import { PAL } from "./palette";
import { rng } from "./shapes";
import type { AreaInterior } from "./area-interiors";

export const LAGO_HEIGHT = 2700;

const STOPS: { x: number; y: number; icon: "music" | "talk" | "book" | "star" }[] = [
  { x: 330, y: 2170, icon: "music" },
  { x: 668, y: 1930, icon: "talk" },
  { x: 332, y: 1690, icon: "talk" },
  { x: 668, y: 1450, icon: "talk" },
  { x: 332, y: 1210, icon: "book" },
  { x: 640, y: 970, icon: "star" },
];

/** Where Nino stands at each stop (interior space), in stop order. */
export const LAGO_LANDINGS: { x: number; y: number }[] = STOPS.map(({ x, y }) => ({ x, y }));

/** The end of the dock we came in by (interior space). */
export const LAGO_DOOR = { x: 500, y: 2390 } as const;

export function buildLagoInterior(): string {
  const P = PAL;
  const r = rng(91);
  const f = (n: number) => n.toFixed(1);

  let g = `<defs><linearGradient id="li-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.skyTop}"/><stop offset=".6" stop-color="${P.skyMid}"/><stop offset="1" stop-color="${P.skyLow}"/></linearGradient>
    <linearGradient id="li-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.waterLight}"/><stop offset=".25" stop-color="${P.water}"/><stop offset="1" stop-color="${P.waterDeep}"/></linearGradient>
    <radialGradient id="li-glow"><stop offset="0" stop-color="${P.glow}" stop-opacity=".95"/><stop offset=".4" stop-color="${P.lamp}" stop-opacity=".4"/><stop offset="1" stop-color="${P.lamp}" stop-opacity="0"/></radialGradient></defs>`;

  // the sky, soft clouds, the far hills with a few trees, then the lake
  g += `<rect x="-400" y="0" width="1800" height="900" fill="url(#li-sky)"/>`;
  g += ([[170, 300, 1.1], [820, 210, 1.3], [640, 520, 0.9]] as [number, number, number][]).map(([x, y, k], i) =>
    `<g class="bob" style="--i:${i}"><g transform="translate(${x} ${y}) scale(${k})"><ellipse cx="0" cy="14" rx="80" ry="20" fill="${P.cloudShade}"/><circle cx="-34" cy="0" r="30" fill="${P.cloud}"/><circle cx="6" cy="-14" r="40" fill="${P.cloud}"/><circle cx="44" cy="2" r="28" fill="${P.cloud}"/><rect x="-62" y="-2" width="124" height="30" rx="15" fill="${P.cloud}"/></g></g>`).join("");
  g += `<circle id="bigLampGlow" cx="500" cy="560" r="230" fill="url(#li-glow)" opacity=".25"/><circle id="bigLamp" cx="500" cy="560" r="84" fill="${P.lamp}" opacity=".45"/>`;
  g += `<path d="M-400 760 Q-120 640 180 730 Q400 650 640 720 Q900 640 1400 740 V880 H-400Z" fill="${P.grass}"/><path d="M-400 820 Q200 740 520 800 Q860 740 1400 820 V900 H-400Z" fill="${P.grassDark}"/>`;
  for (let i = 0; i < 9; i++) {
    const x = -300 + i * 210 + r() * 60, y = 770 + r() * 40, k = 0.8 + r() * 0.5;
    g += `<g transform="translate(${f(x)} ${f(y)}) scale(${f(k)})"><rect x="-6" y="-10" width="12" height="40" rx="5" fill="${P.trunk}"/><circle cx="0" cy="-34" r="40" fill="${P.leafDark}"/><circle cx="-8" cy="-42" r="30" fill="${P.leaf}"/><circle cx="14" cy="-30" r="22" fill="${P.leafLight}" opacity=".8"/></g>`;
  }
  g += `<rect x="-400" y="860" width="1800" height="${LAGO_HEIGHT - 860}" fill="url(#li-water)"/>`;
  g += `<rect x="-400" y="860" width="1800" height="12" fill="${P.grassEdge}" opacity=".6"/>`;
  // long ripples across the water
  for (let i = 0; i < 40; i++) {
    const y = 900 + i * 44 + r() * 20, x = -200 + r() * 1300, w = 50 + r() * 110;
    g += `<path class="ripple" d="M${f(x)} ${f(y)} h${f(w)}" stroke="${P.waterLight}" stroke-width="${f(4 + r() * 3)}" stroke-linecap="round" opacity="${f(0.45 + r() * 0.4)}"/>`;
  }

  // the stepping stones across the lake: small ones along the way between the six big ones
  const pts: [number, number][] = [[500, 2330], ...STOPS.map((s): [number, number] => [s.x, s.y]), [500, 880]];
  let small = "";
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[i + 1], n = 5;
    for (let k = 1; k < n; k++) {
      const t = k / n, u = t * t * (3 - 2 * t);
      const x = x1 + (x2 - x1) * u + (r() - 0.5) * 30, y = y1 + (y2 - y1) * t;
      const rx = 22 + r() * 10;
      small += `<g class="path-stone"><ellipse cx="${f(x)}" cy="${f(y + 8)}" rx="${f(rx)}" ry="${f(rx * 0.42)}" fill="${P.rockDark}"/><ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(rx * 0.42)}" fill="${[P.rock, P.rockLight][k % 2]}"/></g>`;
    }
  }
  g += `<g>${small}</g>`;

  // lily pads with a flower, reeds along both sides, a little boat and a jumping fish
  const pad = (x: number, y: number, k: number, flower: boolean, c: string) =>
    `<g class="lily" transform="translate(${f(x)} ${f(y)}) scale(${f(k)})"><ellipse cx="0" cy="6" rx="46" ry="17" fill="${P.leafDark}"/><ellipse cx="0" cy="0" rx="46" ry="17" fill="${P.leaf}"/><path d="M0 0 L40 -8" stroke="${P.water}" stroke-width="5" stroke-linecap="round"/>${flower ? `<g fill="${c}">${[0, 72, 144, 216, 288].map((a) => `<circle cx="${f(Math.cos((a * Math.PI) / 180) * 9)}" cy="${f(-12 + Math.sin((a * Math.PI) / 180) * 6)}" r="6"/>`).join("")}</g><circle cx="0" cy="-12" r="4.4" fill="${P.lamp}"/>` : ""}</g>`;
  const padSpots: [number, number, number, boolean, string][] = [
    [130, 2230, 1.1, true, P.cloud], [860, 2050, 1.2, false, P.cloud], [140, 1830, 1.0, true, P.letras], [870, 1620, 1.1, true, P.cloud],
    [130, 1390, 1.2, false, P.cloud], [860, 1150, 1.0, true, P.cores], [160, 1060, 0.9, true, P.cloud], [500, 1330, 0.9, true, P.lamp],
    [520, 1810, 0.8, false, P.cloud], [480, 2090, 0.9, true, P.letras],
  ];
  g += padSpots.map(([x, y, k, fl, c]) => pad(x, y, k, fl, c)).join("");
  g += [40, 100, 900, 960].map((x, i) => {
    const y = 1000 + (i % 2) * 700 + r() * 300;
    return `<g><path d="M${x} ${f(y)} q-8 -90 6 -170" stroke="${P.leafDark}" stroke-width="10" stroke-linecap="round" fill="none"/><path d="M${x + 24} ${f(y + 10)} q10 -80 -2 -140" stroke="${P.leaf}" stroke-width="9" stroke-linecap="round" fill="none"/><ellipse cx="${x + 6}" cy="${f(y - 176)}" rx="9" ry="22" fill="${P.woodDark}"/></g>`;
  }).join("");
  g += `<g class="boat" transform="translate(820 1380)"><ellipse cx="0" cy="22" rx="70" ry="12" fill="${P.waterDeep}" opacity=".6"/><path d="M-62 0 h124 q-14 30 -62 30 q-48 0 -62 -30z" fill="${P.letras}"/><path d="M-62 0 h124" stroke="${P.cream}" stroke-width="6"/><path d="M0 -4 v-90" stroke="${P.woodDark}" stroke-width="6"/><path d="M4 -90 q50 34 40 82 h-40z" fill="${P.cream}"/><path d="M-4 -80 q-36 28 -30 72 h30z" fill="${P.linguas}"/></g>`;
  g += `<g transform="translate(190 1580)"><g class="bob" style="--i:2"><path d="M0 0 q30 -34 64 -6 q-20 6 -26 30 q-14 -22 -38 -24z" fill="${P.letras}"/><path d="M60 -8 l22 -14 l-6 26z" fill="${P.letrasDark}"/><circle cx="14" cy="-6" r="3.4" fill="${P.ink}"/><path d="M-8 34 q12 8 24 0 M40 30 q12 8 24 0" stroke="${P.waterLight}" stroke-width="4" stroke-linecap="round" fill="none"/></g></g>`;

  // the dock we came in by, at the bottom: planks over the water, posts and a rope
  const dy = LAGO_DOOR.y;
  g += `<rect x="-400" y="${dy + 20}" width="1800" height="${LAGO_HEIGHT - dy - 20}" fill="${P.grassDark}"/><rect x="-400" y="${dy + 20}" width="1800" height="16" fill="${P.grassEdge}"/>`;
  g += `<path d="M390 ${dy + 36} L430 ${dy - 120} H570 L610 ${dy + 36}Z" fill="${P.woodDark}"/>`;
  let planks = "";
  for (let i = 0; i < 8; i++) {
    const t = i / 7, y = dy - 112 + t * 140, half = 70 + t * 40;
    planks += `<rect x="${f(500 - half)}" y="${f(y)}" width="${f(half * 2)}" height="16" rx="5" fill="${i % 2 ? P.wood : P.woodLight}"/>`;
  }
  g += planks;
  g += [[430, dy - 124], [570, dy - 124], [396, dy + 30], [604, dy + 30]].map(([x, y]) => `<rect x="${x - 9}" y="${y - 34}" width="18" height="54" rx="7" fill="${P.woodDeep}"/><circle cx="${x}" cy="${y - 34}" r="9" fill="${P.woodLight}"/>`).join("");
  g += `<path d="M430 ${dy - 158} Q500 ${dy - 128} 570 ${dy - 158}" stroke="${P.cream}" stroke-width="6" fill="none" stroke-linecap="round"/>`;
  g += `<circle cx="500" cy="${dy - 214}" r="12" fill="${P.mundo}"/><circle cx="500" cy="${dy - 214}" r="4.4" fill="${P.lamp}"/>`;
  g += `<ellipse cx="500" cy="${dy + 74}" rx="200" ry="40" fill="${P.mundo}"/><ellipse cx="500" cy="${dy + 74}" rx="156" ry="28" fill="none" stroke="${P.cream}" stroke-width="6" stroke-dasharray="14 10"/>`;

  // the stops: a big round stepping stone, a halo for the suggested one, a face with its icon
  const icon = (k: string, x: number, y: number, c: string) => ({
    music: `<path d="M${x - 8} ${y + 12} V${y - 14} l20 -5 V${y + 8}" stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${x - 13}" cy="${y + 13}" r="7" fill="${c}"/><circle cx="${x + 7}" cy="${y + 9}" r="7" fill="${c}"/>`,
    talk: `<rect x="${x - 20}" y="${y - 16}" width="40" height="28" rx="10" fill="${c}"/><path d="M${x - 8} ${y + 10} l-6 10 l14 -8z" fill="${c}"/><circle cx="${x - 9}" cy="${y - 2}" r="3" fill="${P.cloud}"/><circle cx="${x}" cy="${y - 2}" r="3" fill="${P.cloud}"/><circle cx="${x + 9}" cy="${y - 2}" r="3" fill="${P.cloud}"/>`,
    book: `<path d="M${x} ${y - 12} q-12 -8 -24 -4 v28 q12 -4 24 4 q12 -8 24 -4 v-28 q-12 -4 -24 4z" fill="${c}"/><path d="M${x} ${y - 12} v28" stroke="${P.cloud}" stroke-width="2.5"/>`,
    star: `<path d="M${x} ${y - 22} l6.5 13.5 14.8 1.8-10.9 10.2 2.8 14.6L${x} ${y + 11} l-13.2 7.1 2.8-14.6-10.9-10.2 14.8-1.8z" fill="${c}"/>`,
  })[k];
  g += STOPS.map((s, i) => `<g class="stop" data-i="${i}"><ellipse cx="${s.x}" cy="${s.y + 46}" rx="112" ry="32" fill="${P.waterDeep}" opacity=".55"/><ellipse cx="${s.x}" cy="${s.y + 40}" rx="100" ry="28" fill="${P.rockDark}"/><ellipse cx="${s.x}" cy="${s.y + 30}" rx="100" ry="28" fill="${P.rock}"/>` +
    `<circle class="stop-halo" cx="${s.x}" cy="${s.y - 18}" r="100" fill="url(#li-glow)" opacity="0"/>` +
    `<circle cx="${s.x}" cy="${s.y - 10}" r="62" fill="${P.mundoDark}"/><circle class="stop-face" cx="${s.x}" cy="${s.y - 18}" r="62" fill="${P.cream}"/>` +
    `<g class="stop-icon" transform="translate(${s.x} ${s.y - 18}) scale(1.3) translate(${-s.x} ${-(s.y - 18)})">${icon(s.icon, s.x, s.y - 18, P.mundoDark)}</g>` +
    `<g class="stop-done" opacity="0" transform="translate(10 -12)"><circle cx="${s.x + 36}" cy="${s.y - 52}" r="17" fill="${P.lamp}"/><path d="M${s.x + 36} ${s.y - 64} l3.4 7 7.6 .9-5.6 5.3 1.4 7.5-6.8-3.7-6.8 3.7 1.4-7.5-5.6-5.3 7.6-.9z" fill="${P.cloud}"/></g></g>`).join("");
  g += `<g id="slotInterior"></g>`;
  return g;
}

export const LAGO_INTERIOR: AreaInterior = { build: buildLagoInterior, landings: LAGO_LANDINGS, door: LAGO_DOOR, height: LAGO_HEIGHT };
