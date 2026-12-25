/* A venue for each meet, drawn like the gym (pen.ts) and then dimmed, so the
   spotlights, the rim light and the fighters stay in front. The wall is a
   1600 × 400 box above the floor line; the floor runs on below it, behind the
   command deck. Phones only see x 520 to 1080, so each venue's main feature sits
   in the middle. Each layer is painted once (Painted.tsx), so the crowd rows can
   jump without being redrawn. */

import type { ReactNode } from 'react';
import { ClockHands, GymArt, useLocalTime } from './GymBackdrop';
import { Painted } from './Painted';
import { INK, makePen } from './pen';

const { rnd, line, shape, box, disc } = makePen(23);

const RUBY = '#c08a80';
const GOLD = '#dcbf7c';
const BLUE = '#93a9b8';
const CREAM = '#efe6d3';
const STEEL = '#b0a99d';
const WOOD = '#d3b88f';

/** The floor line, and how far the floor is drawn below it. */
const FL = 400;
const END = 1400;
const range = (k: number) => Array.from({ length: k }, (_, i) => i);

const Ink = ({ children, w = 3 }: { children: ReactNode; w?: number }) => (
  <g stroke={INK} strokeWidth={w} strokeLinejoin="round" strokeLinecap="round">
    {children}
  </g>
);

/** Boards, lanes or mown strips running away to a point above the floor line. */
function Lanes({ step, fill, lines, vy = 120 }: { step: number; fill?: string; lines?: string; vy?: number }) {
  const k = (FL - vy) / (END - vy);
  const at = (x: number) => 800 + (x - 800) * k;
  const xs = range(Math.ceil(9600 / step)).map((i) => 800 - 4800 + i * step);
  return (
    <>
      {fill && <g fill={fill}>{xs.filter((_, i) => i % 2 === 0).map((x) => <path key={x} d={`M${at(x)} ${FL}H${at(x + step)}L${x + step} ${END}H${x}Z`} />)}</g>}
      {lines && <g stroke={lines} strokeWidth="3" fill="none">{xs.map((x) => <path key={x} d={`M${at(x)} ${FL}L${x} ${END}`} />)}</g>}
    </>
  );
}
const Floor = ({ fill }: { fill: string }) => <rect x="-400" y={FL} width="2400" height={END - FL} fill={fill} />;

function Sky({ id, stops }: { id: string; stops: [number, string][] }) {
  return (
    <>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          {stops.map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}
        </linearGradient>
      </defs>
      <rect x="-400" y="-300" width="2400" height="300" fill={stops[0][1]} />
      <rect x="-400" y="-1" width="2400" height={FL + 1} fill={`url(#${id})`} />
    </>
  );
}

/** A sagging wire with bulbs on it. */
function Bulbs({ x0, x1, y, sag, k, fill = '#ffe2a0' }: { x0: number; x1: number; y: number; sag: number; k: number; fill?: string }) {
  const at = (t: number) => [x0 + (x1 - x0) * t, y + sag * 4 * t * (1 - t)] as const;
  return (
    <>
      <path d={`M${x0} ${y}Q${(x0 + x1) / 2} ${y + sag * 2} ${x1} ${y}`} fill="none" stroke={INK} strokeWidth="2.5" />
      <g fill={fill}>
        {range(k).map((i) => {
          const [x, yy] = at((i + 0.5) / k);
          return <circle key={i} cx={x} cy={yy + 7} r="6.5" />;
        })}
      </g>
    </>
  );
}

const banner = (x: number, y: number, w: number, h: number) => shape([[x, y], [x + w, y], [x + w, y + h], [x + w / 2, y + h - w * 0.35], [x, y + h]]);

/* ---------- Local: a school gym ---------- */
const SCHOOL = (
  <>
    <rect x="-400" y="-300" width="2400" height="700" fill="#e5dcca" />
    <g stroke="#d3c8b3" strokeWidth="2.5" fill="none">
      {[-10, 46, 102, 158, 214, 270].map((y) => <path key={y} d={line([[-20, y], [1620, y]])} />)}
    </g>
    <rect x="-400" y="250" width="2400" height="150" fill="#a9bbc4" />
    <Ink>
      {/* High windows */}
      {[60, 330, 1090, 1360].map((x) => (
        <g key={x} fill="#cfe0e2">
          <path d={box(x, 26, 180, 84)} />
          <path d={line([[x + 60, 26], [x + 60, 110]])} fill="none" />
          <path d={line([[x + 120, 26], [x + 120, 110]])} fill="none" />
        </g>
      ))}
      {/* Folded-out bleachers on both sides */}
      {[[40, 1], [1560, -1]].map(([x, d]) =>
        range(6).map((r) => (
          <path key={`${x}-${r}`} d={shape([[x, 180 + r * 36], [x + d * (300 + r * 34), 180 + r * 36], [x + d * (300 + r * 34), 194 + r * 36], [x, 194 + r * 36]])} fill={r % 2 ? WOOD : '#c9ab7f'} />
        )),
      )}
      {/* Hoop, dead centre */}
      <path d={box(790, -40, 20, 90)} fill={STEEL} />
      <path d={box(700, 44, 200, 128)} fill="#f6f1e4" />
      <path d={box(764, 92, 72, 56)} fill="none" stroke={RUBY} strokeWidth="6" />
      <path d="M770 176l12 58q18 8 36 0l12-58M784 176l28 60M816 176l-28 60M774 198h52M778 216h44" fill="none" stroke="#fbf7ec" />
      <path d={disc(800, 176, 32, 6)} fill="none" stroke="#c9694e" strokeWidth="6" />
      {/* Wall pads */}
      {range(6).map((i) => <path key={i} d={box(650 + i * 50, 262, 50, 126)} fill={i % 2 ? '#b98279' : RUBY} />)}
      {[[556, RUBY], [610, GOLD], [944, BLUE], [998, RUBY]].map(([x, c]) => <path key={x} d={shape([[+x, 60], [+x + 44, 60], [+x + 22, 140]])} fill={c as string} />)}
    </Ink>
    <Floor fill="#c9a878" />
    <Lanes step={190} fill="#c2a070" lines="#b6935f" />
    <g fill="none" stroke="#f3ecdd" strokeWidth="7" opacity="0.8">
      <path d={`M590 ${FL}L440 640H1160L1010 ${FL}`} />
      <ellipse cx="800" cy="640" rx="240" ry="70" />
    </g>
  </>
);

/* ---------- County: the fair at dusk ---------- */
const FAIR = (
  <>
    <Sky id="wk-v-fair" stops={[[0, '#8f8ab0'], [0.55, '#d9a7a3'], [1, '#f2c796']]} />
    <path d="M-20 330q160-60 330-26 180-52 380-10 200-44 400 2 200-46 540 8V402H-20z" fill="#8d8f7d" />
    <Ink>
      {/* Ferris wheel */}
      <g fill="none">
        <path d={line([[800, 214], [738, 400]])} strokeWidth="9" />
        <path d={line([[800, 214], [862, 400]])} strokeWidth="9" />
        <path d={disc(800, 214, 128)} strokeWidth="6" />
        <path d={disc(800, 214, 108)} />
        {range(10).map((i) => {
          const a = (i / 10) * Math.PI * 2;
          return <path key={i} d={line([[800, 214], [800 + Math.cos(a) * 128, 214 + Math.sin(a) * 128]])} strokeWidth="2.5" />;
        })}
      </g>
      {range(10).map((i) => {
        const a = (i / 10) * Math.PI * 2;
        return <path key={i} d={box(800 + Math.cos(a) * 128 - 14, 214 + Math.sin(a) * 128, 28, 22)} fill={[RUBY, GOLD, BLUE][i % 3]} />;
      })}
      <path d={disc(800, 214, 15)} fill={GOLD} />
      {/* Side stalls */}
      {[190, 1230].map((x, i) => (
        <g key={x}>
          <path d={box(x + 10, 250, 200, 150)} fill="#c7ab84" />
          <path d={box(x + 28, 268, 164, 64)} fill="#6f6257" />
          {range(6).map((k) => <path key={k} d={shape([[x + 30 + k * 27, 190], [x + 57 + k * 27, 190], [x + (k + 1) * 36.6, 250], [x + k * 36.6, 250]])} fill={k % 2 ? CREAM : i ? BLUE : RUBY} />)}
        </g>
      ))}
      {/* The tent we are under: poles and a striped canopy */}
      {[512, 1072].map((x) => <path key={x} d={box(x, 30, 16, 370)} fill={WOOD} />)}
      {range(23).map((i) => {
        const x = -40 + i * 74;
        return <path key={i} d={`M${x}-300H${x + 74}V58q-37 44-74 0z`} fill={i % 2 ? CREAM : '#c4837a'} />;
      })}
    </Ink>
    <Bulbs x0={-20} x1={520} y={96} sag={34} k={11} />
    <Bulbs x0={520} x1={1080} y={96} sag={30} k={11} />
    <Bulbs x0={1080} x1={1620} y={96} sag={34} k={11} />
    <Floor fill="#8a9a68" />
    <Lanes step={330} fill="#81915f" />
    <Ink>
      {/* Hay bales */}
      {[[20, 420], [120, 424], [70, 372], [1420, 420], [1520, 426], [1470, 374]].map(([x, y]) => (
        <g key={`${x}${y}`}>
          <path d={box(x, y, 96, 50)} fill="#d8bd7a" />
          <path d={line([[x + 28, y], [x + 28, y + 50]])} />
          <path d={line([[x + 68, y], [x + 68, y + 50]])} />
        </g>
      ))}
    </Ink>
  </>
);

/** A stand full of people far away: rows of dots in a few dusty colours. */
function Seats({ x0, x1, y, rows, gap = 17, rowH = 15, cols }: { x0: number; x1: number; y: number; rows: number; gap?: number; rowH?: number; cols: string[] }) {
  /* One path per colour keeps this to a handful of nodes. */
  const d = cols.map(() => '');
  for (let r = 0; r < rows; r++)
    for (let x = x0 + (r % 2) * (gap / 2) + 6; x < x1; x += gap) {
      if (rnd() > 0.72) continue;
      const cx = Math.round(x + rnd() * 2);
      const cy = Math.round(y + r * rowH + rnd() * 1.5);
      d[Math.floor(((rnd() + 1) / 2) * cols.length) % cols.length] += `M${cx - 4.5} ${cy}a4.5 4.5 0 1 1 9 0v5h-9z`;
    }
  return <>{d.map((p, i) => <path key={i} d={p} fill={cols[i]} />)}</>;
}

/* ---------- State: an arena ---------- */
const ARENA = (
  <>
    <rect x="-400" y="-300" width="2400" height="700" fill="#5d6472" />
    {/* Roof trusses */}
    <Ink>
      <path d={line([[-20, 34], [1620, 34]])} strokeWidth="6" />
      <path d={line([[-20, 4], [1620, 4]])} strokeWidth="6" />
      <path d={range(33).map((i) => `${i ? 'L' : 'M'}${-20 + i * 52} ${i % 2 ? 4 : 34}`).join('')} fill="none" />
    </Ink>
    {/* Two decks */}
    <rect x="-400" y="118" width="2400" height="96" fill="#7b8290" />
    <Seats x0={-10} x1={1610} y={132} rows={6} cols={['#d8c5ac', '#b98f86', '#8fa3b4', '#c9b27e']} />
    <rect x="-400" y="238" width="2400" height="162" fill="#858c99" />
    <Seats x0={-10} x1={1610} y={256} rows={9} gap={19} rowH={16} cols={['#e2d0b7', '#c4948a', '#98adbe', '#d6bf89']} />
    <Ink>
      <path d={box(-20, 212, 1640, 26)} fill="#3f4654" />
      {range(14).map((i) => <path key={i} d={box(12 + i * 118, 218, 74, 13)} fill={[GOLD, RUBY, BLUE][i % 3]} strokeWidth="1.5" />)}
      {[250, 1350].map((x) => <path key={x} d={shape([[x - 22, 238], [x + 22, 238], [x + 40, 400], [x - 40, 400]])} fill="#6c7380" />)}
      {/* The hanging scoreboard */}
      {[720, 880].map((x) => <path key={x} d={line([[x, 34], [x, 74]])} strokeWidth="5" />)}
      <path d={shape([[652, 72], [948, 72], [930, 190], [670, 190]])} fill="#3a404c" />
      <path d={box(690, 88, 96, 58)} fill="#262b34" />
      <path d={box(814, 88, 96, 58)} fill="#262b34" />
      <path d={disc(800, 117, 8)} fill={GOLD} />
      <path d="M716 103v28M738 103h22v14h-22v14h22" fill="none" stroke="#f0b955" strokeWidth="6" />
      <path d="M840 103h22v28h-22zM878 103v28" fill="none" stroke="#e58a7a" strokeWidth="6" />
      {[0, 1, 2].map((i) => <path key={i} d={disc(772 + i * 28, 168, 9)} fill={i < 2 ? '#f6f1e4' : '#c9594e'} />)}
    </Ink>
    <Floor fill="#6d7f92" />
    <Lanes step={420} fill="#677889" />
    <g fill="none" stroke="#dfe5ea" strokeWidth="6" opacity="0.6">
      <ellipse cx="800" cy="600" rx="420" ry="120" />
      <path d={line([[-20, 446], [1620, 446]])} />
    </g>
  </>
);

/* ---------- Regional: the beach at sunset ---------- */
function Palm({ x, y, lean, k = 1 }: { x: number; y: number; lean: number; k?: number }) {
  const tx = x + lean;
  const ty = y - 260 * k;
  return (
    <Ink>
      <path d={`M${x - 11 * k} ${y}Q${x + lean * 0.2} ${y - 150 * k} ${tx - 5} ${ty}L${tx + 6} ${ty}Q${x + lean * 0.4 + 14 * k} ${y - 140 * k} ${x + 12 * k} ${y}Z`} fill="#8d705c" />
      <g fill="#6f7f5e">
        {[[-120, 34], [-100, -30], [-40, -62], [44, -60], [104, -26], [118, 40]].map(([dx, dy]) => (
          <path key={dx} d={`M${tx} ${ty}Q${tx + dx * 0.5 * k} ${ty + (dy - 46) * k} ${tx + dx * k} ${ty + dy * k}Q${tx + dx * 0.5 * k} ${ty + (dy - 14) * k} ${tx} ${ty}Z`} />
        ))}
      </g>
      <path d={disc(tx - 6, ty + 8, 8 * k)} fill="#7a5f4c" />
      <path d={disc(tx + 9, ty + 9, 8 * k)} fill="#7a5f4c" />
    </Ink>
  );
}
const BEACH = (
  <>
    <Sky id="wk-v-beach" stops={[[0, '#7f7fae'], [0.4, '#d58f93'], [0.72, '#f6b27c'], [1, '#fbd89a']]} />
    <g fill="#f3b7a0" opacity="0.7">
      <path d="M180 92q80-20 210-4 90-18 160 6-120 20-370-2zM960 60q110-24 250-2 90-14 170 8-160 18-420-6zM620 150q60-12 130 0 60-10 110 4-90 14-240-4z" />
    </g>
    <path d={disc(800, 286, 92)} fill="#fde6ae" />
    <rect x="-400" y="286" width="2400" height="116" fill="#8c8fae" />
    <g fill="#fbd9a0" opacity="0.8">
      {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${706 + i * 14 + (i % 2) * 18} ${300 + i * 15}q${94 - i * 14 - 9} -7 ${188 - i * 28} 0 -${94 - i * 14} 7 -${188 - i * 28} 0z`} />)}
    </g>
    <g stroke="#a9a7bf" strokeWidth="3" fill="none" strokeLinecap="round">
      {range(16).map((i) => {
        const x = (i * 211) % 1600;
        const y = 304 + ((i * 37) % 70);
        return x > 640 && x < 960 ? null : <path key={i} d={`M${x} ${y}q26-6 52 0 26 6 52 0`} />;
      })}
    </g>
    <Ink>
      <path d="M1180 286q60-46 150-40 70-34 160-12 70 0 150 52z" fill="#8a7d8f" />
      {/* Lifeguard tower */}
      <path d={line([[318, 400], [340, 268]])} strokeWidth="9" />
      <path d={line([[442, 400], [420, 268]])} strokeWidth="9" />
      <path d={line([[326, 352], [432, 300]])} />
      <path d={box(318, 256, 124, 14)} fill={WOOD} />
      <path d={box(336, 192, 88, 64)} fill={CREAM} />
      <path d={box(356, 206, 48, 28)} fill="#6d6a86" />
      <path d={shape([[316, 194], [444, 194], [416, 162], [344, 162]])} fill={RUBY} />
    </Ink>
    <Floor fill="#dcb98b" />
    <path d="M-20 398q120 16 260 4 170-10 330 6 200 14 400-2 180-12 340 6 160 10 310-6v-10H-20z" fill="#c7b7b6" />
    <path d="M-20 406q120 16 260 4 170-10 330 6 200 14 400-2 180-12 340 6 160 10 310-6" fill="none" stroke="#f7ecd8" strokeWidth="6" />
    <g stroke="#cda878" strokeWidth="4" fill="none" strokeLinecap="round">
      {range(26).map((i) => <path key={i} d={`M${(i * 173) % 1560} ${450 + ((i * 97) % 640)}q40-12 84 0`} />)}
    </g>
    <Palm x={560} y={420} lean={-34} />
    <Palm x={1086} y={424} lean={40} k={1.05} />
    <Palm x={90} y={430} lean={46} k={1.1} />
  </>
);

/* ---------- National: a grand hall ---------- */
const HALL = (
  <>
    <rect x="-400" y="-300" width="2400" height="700" fill="#d2c4ad" />
    <Ink>
      {/* Tall arched windows between the columns */}
      {range(6).map((i) => {
        const x = 20 + i * 280;
        return (
          <g key={i} fill="#8d9bb0">
            <path d={`M${x} 330V110Q${x + 80} -20 ${x + 160} 110V330Z`} />
            <path d={line([[x + 54, 60], [x + 54, 330]])} fill="none" />
            <path d={line([[x + 106, 60], [x + 106, 330]])} fill="none" />
            <path d={line([[x, 150], [x + 160, 150]])} fill="none" />
            <path d={line([[x, 240], [x + 160, 240]])} fill="none" />
          </g>
        );
      })}
      <path d={box(-20, 330, 1640, 74)} fill="#b9a88d" />
      <path d={line([[-20, 346], [1620, 346]])} />
      {/* Columns */}
      {range(7).map((i) => {
        const x = -40 + i * 280;
        return x === 800 ? null : (
          <g key={i} fill="#e6dac4">
            <path d={box(x - 24, 30, 48, 344)} />
            <path d={line([[x - 8, 44], [x - 8, 366]])} fill="none" strokeWidth="2" />
            <path d={line([[x + 9, 44], [x + 9, 366]])} fill="none" strokeWidth="2" />
            <path d={box(x - 36, 8, 72, 24)} />
            <path d={box(x - 36, 372, 72, 30)} />
          </g>
        );
      })}
      <path d={box(-20, -14, 1640, 24)} fill="#c3b294" />
      {/* Long banners, the gold one in the middle */}
      {[[240, RUBY], [520, BLUE], [1000, BLUE], [1280, RUBY]].map(([x, c]) => (
        <g key={x}>
          <path d={banner(+x - 37, 40, 74, 236)} fill={c as string} />
          <path d={disc(+x, 128, 20)} fill={CREAM} />
          <path d={line([[+x - 30, 40], [+x - 30, 256]])} strokeWidth="2" opacity="0.6" />
          <path d={line([[+x + 30, 40], [+x + 30, 256]])} strokeWidth="2" opacity="0.6" />
        </g>
      ))}
      <path d={banner(744, 24, 112, 292)} fill={GOLD} />
      <path d={disc(800, 128, 36)} fill={CREAM} />
      {/* A barbell on the crest */}
      <path d={line([[772, 128], [828, 128]])} strokeWidth="6" />
      {[782, 818].map((x) => <path key={x} d={line([[x, 114], [x, 142]])} strokeWidth="8" />)}
    </Ink>
    <Floor fill="#a59a90" />
    <Lanes step={360} fill="#9b9086" />
    <path d={`M700 ${FL}H900L1240 ${END}H360Z`} fill="#a8605a" />
    <g stroke={GOLD} strokeWidth="7" fill="none">
      <path d={`M712 ${FL}L402 ${END}`} />
      <path d={`M888 ${FL}L1198 ${END}`} />
    </g>
  </>
);

/* ---------- World: a floodlit stadium ---------- */
const STADIUM = (
  <>
    <Sky id="wk-v-stadium" stops={[[0, '#2c3654'], [1, '#566488']]} />
    <g fill="#e9e6d6">{range(30).map((i) => <circle key={i} cx={(i * 197) % 1600} cy={(i * 53) % 110} r={i % 4 ? 1.8 : 2.8} />)}</g>
    <path d="M-20 178Q800 96 1620 178V402H-20z" fill="#6d7894" />
    <clipPath id="wk-v-bowl"><path d="M-20 184Q800 102 1620 184V402H-20z" /></clipPath>
    <g clipPath="url(#wk-v-bowl)">
      <Seats x0={-10} x1={1610} y={124} rows={9} gap={15} rowH={14} cols={['#d6cdbf', '#b88f8c', '#8fa8c4', '#cdb887', '#8d93ab']} />
    </g>
    <path d="M-20 262Q800 212 1620 262V288Q800 240-20 288z" fill="#3b4560" />
    <path d="M-20 288Q800 240 1620 288V402H-20z" fill="#7a86a3" />
    <clipPath id="wk-v-bowl2"><path d="M-20 296Q800 248 1620 296V402H-20z" /></clipPath>
    <g clipPath="url(#wk-v-bowl2)">
      <Seats x0={-10} x1={1610} y={262} rows={9} gap={18} rowH={16} cols={['#e6dccb', '#c89b95', '#9cb6d2', '#dcc691']} />
    </g>
    <Ink>
      <path d="M-20 178Q800 96 1620 178" fill="none" strokeWidth="6" />
      {/* Flags around the rim */}
      {range(15).map((i) => {
        const x = 40 + i * 108;
        const t = (x + 20) / 1640;
        const y = 178 - 164 * t * (1 - t);
        return (
          <g key={i}>
            <path d={line([[x, y], [x, y - 44]])} />
            <path d={`M${x} ${y - 44}q14-7 28 0t26 0v20q-13 6-26 0t-28 0z`} fill={[RUBY, GOLD, BLUE, CREAM][i % 4]} strokeWidth="2.5" />
          </g>
        );
      })}
      {/* Floodlight towers */}
      {[150, 566, 1034, 1450].map((x) => (
        <g key={x}>
          <path d={box(x - 7, 60, 14, x === 150 || x === 1450 ? 110 : 80)} fill="#8a93a8" />
          <path d={box(x - 58, 4, 116, 58)} fill="#4a546e" />
          {range(8).map((i) => <circle key={i} cx={x - 42 + (i % 4) * 28} cy={20 + Math.floor(i / 4) * 26} r="9.5" fill="#fff6d8" strokeWidth="2" />)}
        </g>
      ))}
    </Ink>
    <g fill="#fff3cf" opacity="0.13">
      <path d="M92 62L-60 402H700L208 62zM508 62L420 402H1000L624 62zM1092 62L1180 402H600L976 62zM1508 62L1660 402H900L1392 62z" />
    </g>
    <Floor fill="#6f9a63" />
    <Lanes step={420} fill="#668f5b" />
    <g stroke="#eef3e4" fill="none" strokeWidth="6" opacity="0.6">
      <path d={line([[-20, 450], [1620, 450]])} />
      <ellipse cx="800" cy="640" rx="330" ry="104" />
    </g>
  </>
);

/* ---------- The Opens: a rooftop at night ---------- */
const TOWERS: [number, number, number][] = [[-20, 120, 190], [96, 84, 250], [176, 128, 150], [300, 92, 280], [388, 118, 200], [500, 70, 130], [566, 104, 236], [676, 86, 168], [758, 74, 316], [838, 112, 190], [946, 88, 256], [1030, 126, 160], [1150, 82, 230], [1228, 120, 296], [1344, 96, 180], [1436, 108, 246], [1540, 100, 160]];
const ROOFTOP = (
  <>
    <Sky id="wk-v-roof" stops={[[0, '#232c4a'], [0.7, '#4b5279'], [1, '#8a7492']]} />
    <g fill="#ece7d4">{range(26).map((i) => <circle key={i} cx={(i * 263) % 1600} cy={(i * 41) % 150} r={i % 5 ? 1.7 : 2.7} />)}</g>
    <path d={disc(676, 96, 38)} fill="#f4ecd0" />
    <path d="M662 82q8-8 14 0-2 10-14 0zM686 106q9-6 14 2-6 8-14-2z" fill="#dccfae" />
    <g fill="#3a4365">{TOWERS.map(([x, w, h]) => <path key={x} d={box(x + 40, FL - h - 24, w * 0.8, h + 24)} />)}</g>
    <g fill="#4d587c">{TOWERS.map(([x, w, h]) => <path key={x} d={box(x, FL - h * 0.78, w * 0.86, h * 0.78)} />)}</g>
    <g fill="#f3cf85" opacity="0.9">
      <path
        d={TOWERS.flatMap(([x, w, h], b) =>
          range(Math.floor((h * 0.78 - 60) / 24)).flatMap((r) =>
            range(Math.floor((w * 0.86 - 10) / 20)).filter((i) => (b * 7 + r * 5 + i * 11) % 9 < 4).map((i) => `M${x + 9 + i * 20} ${Math.round(FL - h * 0.78 + 14 + r * 24)}h9v12h-9z`),
          ),
        ).join('')}
      />
    </g>
    <Ink>
      {/* Water tower */}
      {[-46, 0, 46].map((d) => <path key={d} d={line([[1110 + d * 0.8, 226], [1110 + d, 400]])} strokeWidth="6" />)}
      <path d={line([[1070, 300], [1150, 300]])} />
      <path d={line([[1068, 380], [1148, 306]])} />
      <path d={box(1056, 130, 108, 98)} fill="#8d6f5c" />
      {[1078, 1100, 1122, 1144].map((x) => <path key={x} d={line([[x, 132], [x, 226]])} strokeWidth="2" />)}
      <path d={shape([[1048, 132], [1172, 132], [1110, 82]])} fill="#6f5a4f" />
      {/* Stair head with a lit door */}
      <path d={box(170, 210, 190, 190)} fill="#7f7a86" />
      <path d={box(158, 198, 214, 16)} fill="#96909b" />
      <path d={box(230, 272, 72, 128)} fill="#f0cd8a" />
      <path d={box(-20, 352, 1640, 50)} fill="#8a8490" />
      <path d={box(-20, 342, 1640, 14)} fill="#a39ca6" />
      {[540, 1000].map((x) => <path key={x} d={box(x, 62, 10, 290)} fill="#6b6673" />)}
    </Ink>
    <Bulbs x0={-20} x1={545} y={70} sag={44} k={12} />
    <Bulbs x0={545} x1={1005} y={70} sag={36} k={10} />
    <Bulbs x0={1005} x1={1620} y={70} sag={46} k={13} />
    <Floor fill="#76717c" />
    <Lanes step={300} lines="#6a6570" />
    <g stroke="#6a6570" strokeWidth="3" fill="none">
      {[430, 472, 530, 612, 730, 900, 1140].map((y) => <path key={y} d={line([[-20, y], [1620, y]])} />)}
    </g>
  </>
);

/* ---------- The crowd ---------- */

type Folk = { body: string; arms: string };
/** One row, standing at `y`: heads and shoulders, and the arms they throw up. */
function folk(y: number, gap: number, off: number, tones: number): Folk[] {
  const out: Folk[] = range(tones).map(() => ({ body: '', arms: '' }));
  let i = 0;
  for (let x = -30 + off; x < 1640; x += gap, i++) {
    const cx = x + rnd() * gap * 0.16;
    const top = y + rnd() * 9;
    const f = out[(i * 5 + (i >> 2)) % tones];
    f.body += `${disc(cx, top, 13.5, 15)}M${Math.round(cx - 25)} 408Q${Math.round(cx - 27)} ${Math.round(top + 20)} ${Math.round(cx)} ${Math.round(top + 18)}Q${Math.round(cx + 27)} ${Math.round(top + 20)} ${Math.round(cx + 25)} 408Z`;
    if (i % 3 !== 1) f.arms += `M${Math.round(cx - 19)} ${Math.round(top + 34)}L${Math.round(cx - 27)} ${Math.round(top - 24)}M${Math.round(cx + 19)} ${Math.round(top + 34)}L${Math.round(cx + 26)} ${Math.round(top - 26)}`;
  }
  return out;
}
const BACK_ROW = folk(322, 58, 28, 3);
const FRONT_ROW = folk(346, 62, 0, 3);

/** A row of crowd: raised arms (shown on a good lift) behind the bodies. */
function Row({ row, tones, className }: { row: Folk[]; tones: string[]; className: string }) {
  return (
    <div className={`wk-crowd ${className}`}>
      <Painted id="arms" className="wk-arms" box={FL} from={270} to={410} max={1.5}>
        {row.map((f, i) => <path key={i} d={f.arms} fill="none" stroke={tones[i]} strokeWidth="10" strokeLinecap="round" />)}
      </Painted>
      <Painted id="row" box={FL} from={270} to={410} max={1.5}>
        {row.map((f, i) => <path key={i} d={f.body} fill={tones[i]} stroke="#1d1a1c" strokeWidth="2.5" strokeOpacity="0.55" />)}
      </Painted>
    </div>
  );
}

/** The rail in front of the crowd. It hides their feet, so they can jump. */
const rail = (fill: string, stripe: string) => (
  <Ink>
    <path d={box(-20, 376, 1640, 38)} fill={fill} />
    <path d={box(-20, 390, 1640, 9)} fill={stripe} stroke="none" />
    <path d={box(-20, 370, 1640, 8)} fill={CREAM} />
  </Ink>
);

type Venue = { art: ReactNode; rail: ReactNode; tint: string; dim: number };
const VENUES: Venue[] = [
  { art: SCHOOL, rail: rail(RUBY, GOLD), tint: '#17131a', dim: 0.6 },
  { art: FAIR, rail: rail('#b08d63', '#8f6f4b'), tint: '#17111a', dim: 0.52 },
  { art: ARENA, rail: rail('#48536a', GOLD), tint: '#10131c', dim: 0.55 },
  { art: BEACH, rail: rail('#a9785f', CREAM), tint: '#190f18', dim: 0.5 },
  { art: HALL, rail: rail('#7d5450', GOLD), tint: '#17120f', dim: 0.6 },
  { art: STADIUM, rail: rail('#3d4a6b', CREAM), tint: '#0c101c', dim: 0.45 },
];
const OPEN: Venue = { art: ROOFTOP, rail: rail('#6a6472', GOLD), tint: '#0e0d18', dim: 0.42 };
const TONES = ['#5a4b4c', '#4a4c5b', '#574f42'];
const TONES_BACK = ['#6d5d5c', '#5c5f6e', '#6a6152'];

/** The beach meet: it has its own set of instruments (sampler.ts). */
export const atBeach = (meet: number | null) => meet !== null && VENUES[meet]?.art === BEACH;

/** The venue for meet `i`, or the home gym for the Daily (`null`). */
export function MeetBackdrop({ meet }: { meet: number | null }) {
  const { h, m, sky } = useLocalTime();
  const v = meet === null ? null : (VENUES[meet] ?? OPEN);
  return (
    <div className="wk-bt-wall" aria-hidden="true">
      {v ? (
        <>
          <Painted id={`venue-${meet}`} box={FL} from={-100} to={END} max={1.5}>{v.art}</Painted>
          <Row row={BACK_ROW} tones={TONES_BACK} className="is-back" />
          <Row row={FRONT_ROW} tones={TONES} className="is-front" />
          <Painted id={`rail-${meet}`} box={FL} from={364} to={420} max={1.5}>{v.rail}</Painted>
        </>
      ) : (
        <Painted id={sky} box={FL} from={-100} to={END} max={1.5}>
          <g transform="translate(0 -246)">
            <GymArt sky={sky} />
            <g transform="translate(146 208)"><ClockHands h={h} m={m} /></g>
            <rect y="1000" width="1600" height="700" fill="#7aa566" />
          </g>
        </Painted>
      )}
      <span className="wk-bt-dim" style={{ backgroundColor: v?.tint ?? '#17130f', opacity: v?.dim ?? 0.58 }} />
      <span className="wk-bt-pools" />
    </div>
  );
}
