import type { ArtId } from "@/domain/trail/schema";
import { BLUSH, GroundShadow, INK, MOUTH, WHITE } from "../shared";
import { Gloss } from "../words/parts";
import { CARD_VIEW_BOX } from "./NumberCards";

// The Lago das Descobertas' cards. A gesture card is the same cream card as the letter, count and colour cards with one small
// scene on it and no text: what an everyday phrase looks like (a waving hand is "Hello!", a heart is "Thank you!"). Flat
// shapes, no outlines, the bible's colours; skin is a soft neutral so every child can see themselves in a hand.

export { CARD_VIEW_BOX };

const CARD = "#FFF8EC";
const EDGE = "#E9D9BD";

const SKIN = "#F5C9A6";
const SKIN_DARK = "#E3A982";
const SKIN_LIGHT = "#FBDDC3";
const TEAL = "#2EB8A4";
const TEAL_DARK = "#1F9A88";
const SKY_BLUE = "#2E9FD8";
const SKY_DEEP = "#23609E";
const GOLD = "#FFC94A";
const GOLD_SOFT = "#FFE29A";
const RED = "#EF5B4F";
const RED_DARK = "#D6453F";
const GRASS = "#86CC5E";
const GRASS_DARK = "#6DB64C";
const HAIR = "#6B4220";

export const GESTURE_LABELS: Record<string, string> = {
  "gesture-hello": "hello",
  "gesture-goodbye": "goodbye",
  "gesture-morning": "good morning",
  "gesture-night": "good night",
  "gesture-thanks": "thank you",
  "gesture-please": "please",
  "gesture-name": "my name is Nino",
  "gesture-fine": "I'm fine",
};

export const isGestureCard = (id: ArtId): boolean => id.startsWith("gesture-");
export const gestureLabel = (id: ArtId): string => GESTURE_LABELS[id] ?? id;

function Sparkle({ x, y, r, fill = GOLD }: { x: number; y: number; r: number; fill?: string }) {
  const i = r * 0.29;
  return <path d={`M${x} ${y - r} L${x + i} ${y - i} L${x + r} ${y} L${x + i} ${y + i} L${x} ${y + r} L${x - i} ${y + i} L${x - r} ${y} L${x - i} ${y - i}Z`} fill={fill} />;
}

/** An open hand, palm to us, fingers up. Its origin is the middle of the wrist; it is about 54 wide and 110 tall. */
function Hand({ sleeve }: { sleeve: string }) {
  const fingers: [number, number][] = [[-17, 26], [-5.7, 32], [5.7, 30], [17, 24]];
  return (
    <g>
      <g transform="translate(-21 -14) rotate(-48)">
        <rect x="-6.5" y="-30" width="13" height="34" rx="6.5" fill={SKIN_DARK} />
        <rect x="-6.5" y="-31" width="13" height="33" rx="6.5" fill={SKIN} />
      </g>
      {fingers.map(([cx, h]) => (
        <g key={cx}>
          <rect x={cx - 5.5} y={-46 - h} width="11" height={h + 12} rx="5.5" fill={SKIN_DARK} />
          <rect x={cx - 5.5} y={-47 - h} width="11" height={h + 12} rx="5.5" fill={SKIN} />
        </g>
      ))}
      <rect x="-23" y="-47" width="46" height="50" rx="20" fill={SKIN_DARK} />
      <rect x="-23" y="-49" width="46" height="50" rx="20" fill={SKIN} />
      {[-11.4, 0, 11.4].map((x) => (
        <path key={x} d={`M${x} -44 V-24`} stroke={SKIN_DARK} strokeWidth="2.6" strokeLinecap="round" opacity=".7" />
      ))}
      <ellipse cx="-6" cy="-22" rx="9" ry="5" fill={SKIN_LIGHT} opacity=".7" transform="rotate(-30 -6 -22)" />
      <path d="M-4 -12 Q2 -6 10 -10" stroke={SKIN_DARK} strokeWidth="3" strokeLinecap="round" fill="none" opacity=".6" />
      <rect x="-28" y="-2" width="56" height="20" rx="9" fill={sleeve} />
      <rect x="-28" y="-2" width="56" height="7" rx="3.5" fill={WHITE} opacity=".25" />
    </g>
  );
}

function Wave({ d, color }: { d: string; color: string }) {
  return <path d={d} stroke={color} strokeWidth="6" strokeLinecap="round" fill="none" />;
}

function Hello() {
  return (
    <g>
      <circle cx="100" cy="106" r="64" fill="#FFEFC2" />
      <Wave d="M40 92 Q32 112 42 134" color={TEAL} />
      <Wave d="M28 84 Q18 112 30 144" color={TEAL} />
      <Wave d="M160 92 Q168 112 158 134" color={TEAL} />
      <Wave d="M172 84 Q182 112 170 144" color={TEAL} />
      <g transform="translate(100 158) rotate(-6) scale(1.3)">
        <Hand sleeve={TEAL} />
      </g>
      <Sparkle x={146} y={52} r={9} />
      <Sparkle x={56} y={48} r={6} fill={GOLD_SOFT} />
    </g>
  );
}

function Goodbye() {
  return (
    <g>
      <circle cx="100" cy="106" r="64" fill="#D8EEFA" />
      <Wave d="M150 64 Q172 76 174 104" color={SKY_BLUE} />
      <Wave d="M140 52 Q180 62 184 106" color={SKY_BLUE} />
      <Wave d="M52 70 Q34 82 32 104" color={SKY_BLUE} />
      <g transform="translate(92 160) rotate(18) scale(1.22)">
        <Hand sleeve={SKY_BLUE} />
      </g>
      <circle cx="50" cy="150" r="5" fill={SKY_BLUE} opacity=".5" />
      <circle cx="36" cy="162" r="3.4" fill={SKY_BLUE} opacity=".4" />
    </g>
  );
}

function Morning() {
  const rays = Array.from({ length: 7 }, (_, i) => {
    const a = Math.PI + (i * Math.PI) / 6 - 0 + 0;
    const [x1, y1] = [100 + 38 * Math.cos(a), 112 + 38 * Math.sin(a)];
    const [x2, y2] = [100 + 54 * Math.cos(a), 112 + 54 * Math.sin(a)];
    return <path key={i} d={`M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}`} stroke={GOLD} strokeWidth="6" strokeLinecap="round" />;
  });
  return (
    <g>
      <circle cx="100" cy="106" r="66" fill="#CDEBF8" />
      <ellipse cx="100" cy="112" rx="58" ry="34" fill="#FFE9B8" opacity=".8" />
      {rays}
      <circle cx="100" cy="114" r="30" fill={GOLD} />
      <circle cx="96" cy="108" r="22" fill={GOLD_SOFT} opacity=".7" />
      <path d="M36.5 120 Q100 92 163.5 120 A66 66 0 0 1 36.5 120Z" fill={GRASS} />
      <path d="M40 132 Q100 110 160 132 A66 66 0 0 1 40 132Z" fill={GRASS_DARK} opacity=".7" />
      <g fill={WHITE}>
        <circle cx="52" cy="62" r="7" />
        <circle cx="62" cy="58" r="9" />
        <circle cx="73" cy="63" r="7" />
        <rect x="47" y="62" width="32" height="8" rx="4" />
      </g>
      <Sparkle x={146} y={62} r={7} fill={GOLD} />
    </g>
  );
}

function Night() {
  return (
    <g>
      <circle cx="100" cy="106" r="66" fill={SKY_DEEP} />
      <circle cx="100" cy="106" r="66" fill="#2E9FD8" opacity=".18" />
      <circle cx="90" cy="104" r="34" fill="#FFF3C4" />
      <circle cx="106" cy="94" r="29" fill={SKY_DEEP} />
      <circle cx="84" cy="112" r="6" fill="#F2E3A5" opacity=".7" />
      <Sparkle x={132} y={68} r={11} fill={GOLD_SOFT} />
      <Sparkle x={146} y={112} r={7} fill={GOLD_SOFT} />
      <Sparkle x={122} y={146} r={9} fill={GOLD_SOFT} />
      <Sparkle x={60} y={62} r={6} fill={GOLD_SOFT} />
      <circle cx="60" cy="150" r="3" fill={GOLD_SOFT} />
    </g>
  );
}

function Thanks() {
  return (
    <g>
      <circle cx="100" cy="106" r="64" fill="#FFE3EA" />
      <path d="M100 148 C38 108 42 56 76 56 C90 56 98 64 100 74 C102 64 110 56 124 56 C158 56 162 108 100 148Z" fill={RED_DARK} transform="translate(3 4)" />
      <path d="M100 148 C38 108 42 56 76 56 C90 56 98 64 100 74 C102 64 110 56 124 56 C158 56 162 108 100 148Z" fill={RED} />
      <Gloss cx={74} cy={80} rx={13} ry={7} rot={-40} o={0.55} />
      <path d="M48 134 Q58 172 100 176 Q142 172 152 134 Q130 156 100 156 Q70 156 48 134Z" fill={SKIN_DARK} />
      <path d="M48 130 Q58 168 100 172 Q142 168 152 130 Q130 152 100 152 Q70 152 48 130Z" fill={SKIN} />
      <Sparkle x={156} y={62} r={8} />
      <Sparkle x={44} y={70} r={6} fill={GOLD_SOFT} />
    </g>
  );
}

function Please() {
  // two hands pressed together, fingers up: a pointed arch with three finger lines each and the thumbs at the bottom
  const hand = (side: -1 | 1) => {
    const d = `M100 174 V66 Q99 54 90 58 Q78 62 76 90 L72 148 Q71 174 92 174Z`;
    return (
      <g transform={side === 1 ? "translate(200 0) scale(-1 1)" : undefined}>
        <path d={d} fill={SKIN_DARK} transform="translate(0 2)" />
        <path d={d} fill={SKIN} />
        <path d="M91 70 V112 M82 84 V118" stroke={SKIN_DARK} strokeWidth="3" strokeLinecap="round" opacity=".6" />
        <ellipse cx="86" cy="104" rx="5" ry="14" fill={SKIN_LIGHT} opacity=".7" />
      </g>
    );
  };
  return (
    <g>
      <circle cx="100" cy="106" r="64" fill="#EBE0FB" />
      {hand(-1)}
      {hand(1)}
      <rect x="64" y="162" width="72" height="22" rx="10" fill="#A57BEA" />
      <rect x="64" y="162" width="72" height="7" rx="3.5" fill={WHITE} opacity=".25" />
      <Sparkle x={152} y={58} r={9} fill="#A57BEA" />
      <Sparkle x={50} y={66} r={7} fill={GOLD} />
      <Sparkle x={40} y={106} r={5} fill={GOLD_SOFT} />
    </g>
  );
}

function Name() {
  return (
    <g>
      <circle cx="100" cy="106" r="66" fill="#D9F3EE" />
      <rect x="46" y="134" width="20" height="50" rx="10" fill={TEAL_DARK} />
      <rect x="56" y="124" width="88" height="68" rx="30" fill={TEAL_DARK} transform="translate(2 3)" />
      <rect x="56" y="124" width="88" height="68" rx="30" fill={TEAL} />
      <path d="M150 128 L158 158 L132 160" stroke={TEAL} strokeWidth="18" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <circle cx="100" cy="92" r="32" fill={SKIN_DARK} transform="translate(2 3)" />
      <circle cx="100" cy="92" r="32" fill={SKIN} />
      <path d="M67 90 Q64 54 100 54 Q136 54 133 90 Q122 70 100 72 Q78 70 67 90Z" fill={HAIR} />
      <circle cx="88" cy="96" r="4.6" fill={INK} />
      <circle cx="112" cy="96" r="4.6" fill={INK} />
      <circle cx="89.6" cy="94.4" r="1.5" fill={WHITE} />
      <circle cx="113.6" cy="94.4" r="1.5" fill={WHITE} />
      <ellipse cx="80" cy="106" rx="7" ry="4.5" fill={BLUSH} opacity=".35" />
      <ellipse cx="120" cy="106" rx="7" ry="4.5" fill={BLUSH} opacity=".35" />
      <path d="M90 108 Q100 118 110 108" stroke={MOUTH} strokeWidth="4" strokeLinecap="round" fill="none" />
      <rect x="80" y="142" width="44" height="28" rx="6" fill={WHITE} />
      <path d="M80 148 a6 6 0 0 1 6 -6 h32 a6 6 0 0 1 6 6Z" fill={RED} />
      <path d="M88 156 h28 M88 164 h18" stroke="#C9D1DA" strokeWidth="3.4" strokeLinecap="round" />
      <rect x="112" y="150" width="24" height="9" rx="4.5" fill={SKIN_DARK} />
      <rect x="112" y="148.5" width="24" height="9" rx="4.5" fill={SKIN} />
      <circle cx="138" cy="158" r="9" fill={SKIN} />
    </g>
  );
}

function Fine() {
  return (
    <g>
      <circle cx="100" cy="106" r="66" fill="#FFF0BF" />
      <circle cx="88" cy="98" r="46" fill="#F2B220" transform="translate(3 4)" />
      <circle cx="88" cy="98" r="46" fill={GOLD} />
      <circle cx="74" cy="82" r="16" fill={WHITE} opacity=".3" />
      <circle cx="72" cy="92" r="5.4" fill={INK} />
      <circle cx="104" cy="92" r="5.4" fill={INK} />
      <circle cx="73.8" cy="90.2" r="1.8" fill={WHITE} />
      <circle cx="105.8" cy="90.2" r="1.8" fill={WHITE} />
      <ellipse cx="62" cy="108" rx="8" ry="5" fill={BLUSH} opacity=".4" />
      <ellipse cx="114" cy="108" rx="8" ry="5" fill={BLUSH} opacity=".4" />
      <path d="M70 110 Q88 130 106 110" stroke={MOUTH} strokeWidth="5" strokeLinecap="round" fill="none" />
      <g>
        <rect x="132" y="92" width="17" height="48" rx="8.5" fill={SKIN_DARK} />
        <rect x="132" y="90" width="17" height="48" rx="8.5" fill={SKIN} />
        <rect x="116" y="124" width="52" height="44" rx="16" fill={SKIN_DARK} />
        <rect x="116" y="122" width="52" height="44" rx="16" fill={SKIN} />
        <path d="M122 137 h38 M122 148 h38 M122 159 h30" stroke={SKIN_DARK} strokeWidth="3" strokeLinecap="round" opacity=".55" />
        <rect x="112" y="164" width="62" height="16" rx="7" fill={TEAL} />
        <rect x="112" y="164" width="62" height="6" rx="3" fill={WHITE} opacity=".25" />
      </g>
      <Sparkle x={160} y={66} r={8} />
    </g>
  );
}

const DRAW: Record<string, () => React.JSX.Element> = {
  "gesture-hello": Hello,
  "gesture-goodbye": Goodbye,
  "gesture-morning": Morning,
  "gesture-night": Night,
  "gesture-thanks": Thanks,
  "gesture-please": Please,
  "gesture-name": Name,
  "gesture-fine": Fine,
};

export function GestureCard({ id }: { id: ArtId }) {
  const Drawing = DRAW[id] ?? Hello;
  return (
    <g>
      <GroundShadow rx={72} />
      <rect x="10" y="18" width="180" height="176" rx="36" fill={CARD} stroke={EDGE} strokeWidth="4" />
      <Drawing />
    </g>
  );
}
