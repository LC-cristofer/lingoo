/* Inside the Torre dos Números: a tower built of wooden blocks. The six stops of its one unit are six platforms climbing
   the round room, a beacon crowns the top and lights up as the tower grows. Painted number blocks 1 to 10 line the wall.
   Every colour is the bible's (PAL, the numbers' gold among them). Own gradient ids (`ti-`) never clash with the island's,
   the farol's or the tree's. The contract with the area screen is in area-interiors.ts. */
import { PAL } from "./palette";
import { rng } from "./shapes";
import type { AreaInterior } from "./area-interiors";

const W = 1000;
export const TORRE_HEIGHT = 2700;

const STOPS: { x: number; y: number; icon: "music" | "talk" | "book" | "star" }[] = [
  { x: 330, y: 2170, icon: "music" },
  { x: 668, y: 1930, icon: "talk" },
  { x: 332, y: 1690, icon: "talk" },
  { x: 668, y: 1450, icon: "talk" },
  { x: 332, y: 1210, icon: "book" },
  { x: 640, y: 970, icon: "star" },
];

/** Where Nino stands on each platform (interior space), in stop order. */
export const TORRE_LANDINGS: { x: number; y: number }[] = STOPS.map(({ x, y }) => ({ x, y }));

/** The door we came in through (interior space). */
export const TORRE_DOOR = { x: 500, y: 2390 } as const;

/** The round windows onto the sky (interior space). */
const WINDOWS = [{ x: 200, y: 1560, r: 70 }, { x: 800, y: 1180, r: 64 }, { x: 200, y: 860, r: 62 }] as const;

/** The painted number blocks on the wall: one to ten, climbing the two sides. */
const NUM_BLOCKS: { n: number; x: number; y: number; rot: number; color: string }[] = Array.from({ length: 10 }, (_, i) => ({
  n: i + 1,
  x: i % 2 ? 930 : 70,
  y: 2290 - i * 190,
  rot: [-6, 5, -3, 7, -5, 4, -7, 3, -4, 6][i],
  color: [PAL.numeros, PAL.leaf, PAL.linguas, PAL.letras, PAL.cores][i % 5],
}));

export function buildTorreInterior(): string {
  const P = PAL;
  const FONT = "Fredoka, sans-serif";
  let g = `<defs><linearGradient id="ti-cyl" x1="0" x2="1"><stop offset="0" stop-color="${P.woodDeep}" stop-opacity=".4"/><stop offset=".22" stop-color="${P.woodDeep}" stop-opacity="0"/><stop offset=".78" stop-color="${P.woodDeep}" stop-opacity="0"/><stop offset="1" stop-color="${P.woodDeep}" stop-opacity=".46"/></linearGradient>
    <radialGradient id="ti-glow"><stop offset="0" stop-color="${P.glow}" stop-opacity=".95"/><stop offset=".4" stop-color="${P.lamp}" stop-opacity=".4"/><stop offset="1" stop-color="${P.lamp}" stop-opacity="0"/></radialGradient>
    <radialGradient id="ti-door-light" cx=".5" cy="1" r=".8"><stop offset="0" stop-color="${P.glow}" stop-opacity=".8"/><stop offset="1" stop-color="${P.glow}" stop-opacity="0"/></radialGradient>${WINDOWS.map((w, i) => `<clipPath id="ti-clip-w${i}"><circle cx="${w.x}" cy="${w.y}" r="${w.r}"/></clipPath>`).join("")}</defs>`;

  // the wall: courses of wooden blocks, each course shifted half a block
  const r = rng(131);
  const tones = [P.woodLight, P.stumpTop, P.stumpRing, P.path];
  let blocks = "";
  for (let row = 0; row < 24; row++) {
    const y = 360 + row * 86, off = row % 2 ? 0 : 100;
    for (let x = -420 + off; x < W + 420; x += 200) {
      const w = 184 + r() * 8;
      blocks += `<rect class="block" x="${(x + r() * 6).toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="72" rx="14" fill="${tones[Math.floor(r() * tones.length)]}"/>`;
    }
  }
  g += `<rect x="-400" y="0" width="1800" height="${TORRE_HEIGHT}" fill="${P.pathEdge}"/><g opacity=".85">${blocks}</g>`;

  // round windows onto the sky, with little clouds
  const win = ({ x, y, r: rad }: { x: number; y: number; r: number }, i: number) =>
    `<g><circle cx="${x}" cy="${y}" r="${rad + 14}" fill="${P.woodDark}"/><circle cx="${x}" cy="${y}" r="${rad}" fill="${P.skyMid}"/><circle cx="${x}" cy="${y + rad * 0.55}" r="${rad * 0.95}" fill="${P.skyLow}" opacity=".7" clip-path="url(#ti-clip-w${i})"/>` +
    `<g class="bob" style="--i:${i}"><circle cx="${x - rad * 0.3}" cy="${y - rad * 0.15}" r="${rad * 0.26}" fill="${P.cloud}"/><circle cx="${x}" cy="${y - rad * 0.25}" r="${rad * 0.32}" fill="${P.cloud}"/><circle cx="${x + rad * 0.32}" cy="${y - rad * 0.12}" r="${rad * 0.24}" fill="${P.cloud}"/></g>` +
    `<path d="M${x - rad} ${y} h${2 * rad}" stroke="${P.woodDark}" stroke-width="6"/><path d="M${x} ${y - rad} v${2 * rad}" stroke="${P.woodDark}" stroke-width="6"/></g>`;
  g += WINDOWS.map((w, i) => win(w, i)).join("");

  // the painted number blocks, one to ten
  g += NUM_BLOCKS.map((b) =>
    `<g class="num-block" data-n="${b.n}" transform="rotate(${b.rot} ${b.x} ${b.y})"><rect x="${b.x - 34}" y="${b.y - 34}" width="68" height="68" rx="12" fill="${b.color}"/><rect x="${b.x + 10}" y="${b.y - 34}" width="24" height="68" rx="8" fill="${P.ink}" opacity=".1"/>` +
    `<text x="${b.x - 3}" y="${b.y + 14}" text-anchor="middle" font-family="${FONT}" font-weight="700" font-size="${b.n === 10 ? 34 : 42}" fill="${P.cloud}">${b.n}</text></g>`).join("");

  // lanterns and a string of pennants in the numbers' colours
  g += ([[500, 1560], [470, 1080], [530, 760]] as [number, number][]).map(([x, y]) => `<g class="lantern-swing" style="transform-origin:${x}px ${y - 60}px"><path d="M${x} ${y - 60} v40" stroke="${P.woodDeep}" stroke-width="3"/><rect x="${x - 12}" y="${y - 22}" width="24" height="30" rx="8" fill="${P.lamp}"/><rect x="${x - 15}" y="${y - 26}" width="30" height="6" rx="3" fill="${P.woodDeep}"/></g>`).join("");
  g += `<path d="M60 600 Q500 700 940 600" stroke="${P.woodDark}" stroke-width="2" fill="none"/>` +
    Array.from({ length: 11 }, (_, i) => {
      const t = (i + 0.5) / 11, x = 60 + 880 * t, y = 600 + 100 * 4 * t * (1 - t);
      const c = [P.numeros, P.leaf, P.linguas, P.letras, P.cores][i % 5];
      return `<path d="M${(x - 12).toFixed(1)} ${(y - 2).toFixed(1)} l24 0 l-12 26z" fill="${c}"/>`;
    }).join("");

  // floor, rug, the door we came in through
  g += `<rect x="-400" y="2380" width="1800" height="320" fill="${P.wood}"/><g stroke="${P.woodDark}" stroke-width="3">${Array.from({ length: 14 }, (_, i) => `<path d="M${-300 + i * 120} 2380 v320"/>`).join("")}</g>`;
  g += `<ellipse cx="500" cy="2470" rx="250" ry="56" fill="${P.numeros}"/><ellipse cx="500" cy="2470" rx="200" ry="40" fill="none" stroke="${P.cream}" stroke-width="6" stroke-dasharray="14 10"/>`;
  const dy = TORRE_DOOR.y;
  g += `<rect x="400" y="${dy - 250}" width="200" height="250" fill="url(#ti-door-light)"/><path d="M430 ${dy} V${dy - 140} a70 70 0 0 1 140 0 V${dy}Z" fill="${P.woodDark}"/><path d="M500 ${dy - 200} V${dy}" stroke="${P.woodDeep}" stroke-width="5"/><circle cx="530" cy="${dy - 70}" r="6" fill="${P.lamp}"/>`;

  // the climb: planks between platforms, with a rail
  const pts: [number, number][] = [[500, 2380], ...STOPS.map((s): [number, number] => [s.x, s.y]), [500, 700]];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[i + 1], n = 7;
    for (let k = 1; k < n; k++) {
      const t = k / n, x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t;
      g += `<rect x="${(x - 46).toFixed(1)}" y="${(y + 18).toFixed(1)}" width="92" height="14" rx="5" fill="${P.woodDeep}"/><rect x="${(x - 46).toFixed(1)}" y="${(y + 4).toFixed(1)}" width="92" height="18" rx="6" fill="${P.woodLight}"/>`;
    }
    g += `<path d="M${x1 + 40} ${y1 - 60} L${x2 + 40} ${y2 - 60}" stroke="${P.woodDark}" stroke-width="7" stroke-linecap="round"/>`;
  }

  // the beacon room at the top: it glows brighter as the tower grows
  g += `<g id="beaconRoom"><rect x="330" y="470" width="340" height="220" rx="30" fill="${P.woodDeep}"/><rect x="350" y="490" width="300" height="180" rx="22" fill="${P.cream}"/>` +
    `<circle id="bigLampGlow" cx="500" cy="580" r="150" fill="url(#ti-glow)" opacity=".25"/><circle id="bigLamp" cx="500" cy="580" r="62" fill="${P.lamp}" opacity=".45"/>` +
    `<text x="500" y="604" text-anchor="middle" font-family="${FONT}" font-weight="700" font-size="76" fill="${P.numerosDark}">10</text>` +
    `<path d="M330 470 Q500 330 670 470Z" fill="${P.numeros}"/><path d="M500 400 v-56" stroke="${P.woodDark}" stroke-width="5"/><path d="M500 344 l44 14 l-44 14z" fill="${P.letras}"/></g>`;

  // platforms (stops)
  const icon = (k: string, x: number, y: number, c: string) => ({
    music: `<path d="M${x - 8} ${y + 12} V${y - 14} l20 -5 V${y + 8}" stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${x - 13}" cy="${y + 13}" r="7" fill="${c}"/><circle cx="${x + 7}" cy="${y + 9}" r="7" fill="${c}"/>`,
    talk: `<rect x="${x - 20}" y="${y - 16}" width="40" height="28" rx="10" fill="${c}"/><path d="M${x - 8} ${y + 10} l-6 10 l14 -8z" fill="${c}"/><circle cx="${x - 9}" cy="${y - 2}" r="3" fill="${P.cloud}"/><circle cx="${x}" cy="${y - 2}" r="3" fill="${P.cloud}"/><circle cx="${x + 9}" cy="${y - 2}" r="3" fill="${P.cloud}"/>`,
    book: `<path d="M${x} ${y - 12} q-12 -8 -24 -4 v28 q12 -4 24 4 q12 -8 24 -4 v-28 q-12 -4 -24 4z" fill="${c}"/><path d="M${x} ${y - 12} v28" stroke="${P.cloud}" stroke-width="2.5"/>`,
    star: `<path d="M${x} ${y - 22} l6.5 13.5 14.8 1.8-10.9 10.2 2.8 14.6L${x} ${y + 11} l-13.2 7.1 2.8-14.6-10.9-10.2 14.8-1.8z" fill="${c}"/>`,
  })[k];
  g += STOPS.map((s, i) => `<g class="stop" data-i="${i}"><ellipse cx="${s.x}" cy="${s.y + 40}" rx="96" ry="26" fill="${P.woodDeep}"/><ellipse cx="${s.x}" cy="${s.y + 30}" rx="96" ry="26" fill="${P.wood}"/>` +
    `<circle class="stop-halo" cx="${s.x}" cy="${s.y - 18}" r="100" fill="url(#ti-glow)" opacity="0"/>` +
    `<circle cx="${s.x}" cy="${s.y - 10}" r="62" fill="${P.stumpRing}"/><circle class="stop-face" cx="${s.x}" cy="${s.y - 18}" r="62" fill="${P.cream}"/>` +
    `<g class="stop-icon" transform="translate(${s.x} ${s.y - 18}) scale(1.3) translate(${-s.x} ${-(s.y - 18)})">${icon(s.icon, s.x, s.y - 18, P.numerosDark)}</g>` +
    `<g class="stop-done" opacity="0" transform="translate(10 -12)"><circle cx="${s.x + 36}" cy="${s.y - 52}" r="17" fill="${P.lamp}"/><path d="M${s.x + 36} ${s.y - 64} l3.4 7 7.6 .9-5.6 5.3 1.4 7.5-6.8-3.7-6.8 3.7 1.4-7.5-5.6-5.3 7.6-.9z" fill="${P.cloud}"/></g></g>`).join("");
  g += `<g id="slotInterior"></g>`;
  g += `<rect x="-400" y="0" width="1800" height="${TORRE_HEIGHT}" fill="url(#ti-cyl)" pointer-events="none"/>`;
  return g;
}

export const TORRE_INTERIOR: AreaInterior = { build: buildTorreInterior, landings: TORRE_LANDINGS, door: TORRE_DOOR, height: TORRE_HEIGHT };
