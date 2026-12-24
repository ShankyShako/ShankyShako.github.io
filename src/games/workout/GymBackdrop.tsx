/* The gym behind the lifter, drawn in SVG to sit with the owner's ink drawings:
   flat fills and a slightly unsteady outline, but in soft brown ink and dusty
   colours so CHAD, the robots and the ring stay in front.
   It lives in this one file so a hand-drawn backdrop can replace it later.
   The window and the wall clock follow the player's own time of day, and the
   band under the sill gets a pennant for each meet entered.
   Phones only see x 500 to 1100 (xMidYMax slice), and the top is cropped on wide
   screens. The top-right wall is left empty for the gym TV, which hangs from
   the ceiling strip into that corner. The strip and the corner shade are HTML,
   so they stay on the stage edges however the SVG is cropped. */

import { useEffect, useState } from 'react';
import { Painted } from './Painted';
import { INK, makePen } from './pen';

const WALL = '#e5dcca';
const WALL_LINE = '#d6ccb8';
const BAND = '#b3c4bb';
const BAND_LINE = '#a4b6ad';
const STEEL = '#b0a99d';
const STEEL_DARK = '#938b80';
const RUBY = '#c08a80';
const GOLD = '#dcbf7c';
const BLUE = '#93a9b8';
const WOOD = '#d3b88f';
const RUBBER = '#8f8a82';
const TURF = '#7fa96a';
const TURF_ALT = '#75a061';

/** The wall meets the floor here; the turf below it is 394 units (TURF in field.ts). */
const FLOOR = 606;
const TURF_TOP = 646;
/** Vanishing point of the turf lanes, behind the lifter. */
const VX = 800;
const VY = 400;

const { line, shape, box, disc } = makePen(7);
const n = (v: number) => Math.round(v * 10) / 10;

/** x where the lane line that crosses the front edge (y 1000) at `x` sits at height `y`. */
const lane = (x: number, y: number) => VX + ((x - VX) * (y - VY)) / (1000 - VY);

const WIN = { x: 262, y: 102, w: 756, h: 276 };
const LANES = Array.from({ length: 19 }, (_, i) => VX - 2565 + i * 270);

function Dumbbell({ x, y, fill, k }: { x: number; y: number; fill: string; k: number }) {
  return (
    <g fill={fill}>
      <path d={box(x + 8 * k, y - 15 * k, 14 * k, 7 * k)} fill={STEEL} />
      <path d={box(x, y - 24 * k, 11 * k, 24 * k)} />
      <path d={box(x + 19 * k, y - 24 * k, 11 * k, 24 * k)} />
    </g>
  );
}

function Plate({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }) {
  return (
    <g fill={fill}>
      <path d={disc(x, y, r)} />
      <path d={disc(x, y, r * 0.66)} fill="none" strokeWidth="2" opacity="0.6" />
      <path d={disc(x, y, r * 0.2)} fill={STEEL} />
    </g>
  );
}

function Kettlebell({ x, y, k, fill }: { x: number; y: number; k: number; fill: string }) {
  return (
    <g>
      <path d={line([[x - 13 * k, y - 34 * k], [x - 12 * k, y - 56 * k], [x + 12 * k, y - 56 * k], [x + 13 * k, y - 34 * k]])} fill="none" strokeWidth={8 * k} />
      <path d={line([[x - 13 * k, y - 34 * k], [x - 12 * k, y - 56 * k], [x + 12 * k, y - 56 * k], [x + 13 * k, y - 34 * k]])} fill="none" stroke={fill} strokeWidth={3 * k} />
      <path d={disc(x, y - 21 * k, 23 * k, 21 * k)} fill={fill} />
    </g>
  );
}

export type Sky = 'day' | 'dusk' | 'night';
const skyAt = (h: number): Sky => (h >= 8 && h < 17 ? 'day' : (h >= 5 && h < 8) || (h >= 17 && h < 20) ? 'dusk' : 'night');

/** The player's local time, to the minute. */
export function useLocalTime() {
  const [t, setT] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setT(new Date()), 20_000);
    return () => window.clearInterval(id);
  }, []);
  return { h: t.getHours(), m: t.getMinutes(), sky: skyAt(t.getHours()) };
}

const SKIES: Record<Sky, { top: string; low: string; cloud: string; city: string; trees: string; beam: string | null }> = {
  day: { top: '#bfdbe4', low: '#ecefe2', cloud: '#fbfaf2', city: '#b9cbcf', trees: '#a5bd9f', beam: '#f6f3c4' },
  dusk: { top: '#a9a3c4', low: '#f6cfa2', cloud: '#f9dfcb', city: '#b39aa6', trees: '#96977c', beam: '#fbc987' },
  night: { top: '#39486a', low: '#71809c', cloud: '#5b6a88', city: '#4a5774', trees: '#43574f', beam: null },
};
const CITY: [number, number][] = [[270, 62], [338, 96], [392, 54], [470, 78], [560, 118], [612, 70], [690, 92], [768, 58], [842, 106], [900, 74], [966, 88]];

/* One pennant per meet entered, in that venue's colour. The first hangs nearest
   the lifter, so phones (x 500 to 1100) see it too. */
const MEET_COLOURS = [RUBY, '#d9a066', BLUE, '#e0a08a', '#a493b8', '#7f9fb0'];
const PENNANTS = MEET_COLOURS.map((fill, i) => {
  const x = 700 - i * 62;
  return <path key={i} fill={fill} d={shape([[x, 459], [x + 46, 459], [x + 23, 540]])} />;
});
const pennantLine = (k: number) => line([[700 - (k - 1) * 62 - 14, 457], [760, 457]]);
const PENNANT_LINES = PENNANTS.map((_, i) => pennantLine(i + 1));

/* Everything below is built once: nothing in it changes, so React never has to
   compare it again. */
const DEFS = (
  <defs>
    <linearGradient id="wk-turf-far" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#3f5c33" stopOpacity="0.34" />
      <stop offset="1" stopColor="#3f5c33" stopOpacity="0" />
    </linearGradient>
    <clipPath id="wk-glass"><rect x={WIN.x} y={WIN.y} width={WIN.w} height={WIN.h} /></clipPath>
    <clipPath id="wk-turf"><rect y={TURF_TOP} width="1600" height={1000 - TURF_TOP} /></clipPath>
  </defs>
);

const WALLS = (
  <>
    {/* Painted block wall: a few courses of blocks, then the coloured lower band */}
    <rect width="1600" height={FLOOR} fill={WALL} />
    <g stroke={WALL_LINE} strokeWidth="2.5" fill="none" strokeLinecap="round">
      {[62, 124, 186, 248, 310, 372].map((y) => <path key={y} d={line([[0, y], [1600, y]])} />)}
      {[0, 1, 2, 3, 4, 5, 6].map((row) =>
        Array.from({ length: 13 }, (_, i) => {
          const x = i * 130 + (row % 2 ? 65 : 0);
          return <path key={`${row}-${i}`} d={line([[x, row * 62 + 3], [x, row * 62 + 59]])} />;
        }),
      )}
    </g>
    <rect y="440" width="1600" height={FLOOR - 440} fill={BAND} />
    <rect y="424" width="1600" height="10" fill={RUBY} />
    <rect y="438" width="1600" height="6" fill={GOLD} />
    <g stroke={BAND_LINE} strokeWidth="2.5" fill="none">
      <path d={line([[0, 496], [1600, 496]])} />
      <path d={line([[0, 556], [1600, 556]])} />
    </g>
  </>
);

/** What the window shows: sky, a low skyline and a treeline. */
const view = (k: Sky) => {
  const c = SKIES[k];
  return (
    <g clipPath="url(#wk-glass)">
      <defs>
        <linearGradient id={`wk-sky-${k}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c.top} />
          <stop offset="1" stopColor={c.low} />
        </linearGradient>
      </defs>
      <rect x={WIN.x} y={WIN.y} width={WIN.w} height={WIN.h} fill={`url(#wk-sky-${k})`} />
      {k === 'dusk' && <path d={disc(742, 300, 40)} fill="#fbe3b0" />}
      {k === 'night' && (
        <g fill="#f3ecd2">
          <path d="M690 131a25 25 0 1 0 24 35 21 21 0 1 1-24-35z" />
          {[[300, 134], [356, 210], [438, 128], [506, 186], [596, 224], [772, 214], [850, 138], [934, 176], [984, 128]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2.6" />)}
        </g>
      )}
      <g fill={c.cloud} opacity={k === 'night' ? 0.55 : 0.85}>
        <path d="M330 190q4-24 30-22 12-26 42-14 30-8 34 18 26 0 24 18z" />
        <path d="M720 168q2-18 24-17 12-20 36-9 26-4 28 13 22 0 20 13z" />
        <path d="M905 226q2-14 18-13 10-16 30-7 20-2 22 10 16 0 14 10z" />
      </g>
      <g fill={c.city}>
        {CITY.map(([x, h]) => <path key={x} d={box(x, WIN.y + WIN.h - h - 20, 54, h + 20)} />)}
      </g>
      {k === 'night' && (
        <g fill="#f0d58a" opacity="0.85">
          {CITY.flatMap(([x, h], b) =>
            [0, 1, 2, 3].flatMap((r) => [0, 1, 2].filter((i) => (b * 5 + r * 3 + i * 7) % 4 < 2 && r * 20 + 34 < h).map((i) => <rect key={`${b}-${r}-${i}`} x={x + 9 + i * 14} y={WIN.y + WIN.h - h - 8 + r * 20} width="7" height="9" />)),
          )}
        </g>
      )}
      <path d="M250 352q40-30 84-10 40-32 92-6 48-26 90 2 44-30 98-2 50-26 94 4 48-32 100-2 44-26 92 2 60-28 130 6v60H250z" fill={c.trees} />
      <g fill="#fff" opacity={k === 'night' ? 0.07 : 0.2}>
        <path d="M318 102h70l-130 276h-70z" />
        <path d="M690 102h40l-130 276h-40z" />
        <path d="M752 102h96l-130 276h-96z" />
      </g>
    </g>
  );
};
const VIEW: Record<Sky, ReturnType<typeof view>> = { day: view('day'), dusk: view('dusk'), night: view('night') };

const GEAR = (
  <>
    <g fill="#f3ecdd" stroke={INK} strokeWidth="3.5" strokeLinejoin="round">
      <path fillRule="evenodd" d={`${box(246, 86, 788, 308)}${box(WIN.x + 2, WIN.y + 2, WIN.w - 4, WIN.h - 4)}`} />
      {[1, 2, 3].map((i) => <path key={i} d={box(WIN.x + i * 189 - 6, WIN.y + 1, 12, WIN.h - 2)} />)}
      <path d={box(232, 388, 816, 18)} />
    </g>

    <g stroke={INK} strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
      {/* The wall clock's face; its hands are drawn live */}
      <path d={disc(146, 208, 54)} fill="#f3ecdd" />
      <path d={disc(146, 208, 45)} fill="#fbf7ec" strokeWidth="2" />
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d="M0-39V-33" transform={`translate(146 208) rotate(${i * 30})`} strokeWidth={i % 3 ? 2 : 4} />
      ))}

      {/* Rubber floor behind the turf */}
      <rect x="-10" y={FLOOR} width="1620" height="60" fill={RUBBER} stroke="none" />
      <path d={box(-10, FLOOR - 14, 1620, 14)} fill="#f3ecdd" />

      {/* Contact shadows on the rubber */}
      <g fill="#4a443c" stroke="none" opacity="0.24">
        <ellipse cx="146" cy="630" rx="138" ry="9" />
        <ellipse cx="1172" cy="632" rx="98" ry="9" />
        <ellipse cx="1424" cy="632" rx="150" ry="10" />
      </g>

      {/* Dumbbell rack */}
      <g fill={STEEL}>
        <path d={box(28, 322, 15, 306)} />
        <path d={box(247, 322, 15, 306)} />
      </g>
      {[404, 492, 584].map((y, row) => (
        <g key={y}>
          {[0, 1, 2, 3].map((i) => <Dumbbell key={i} x={53 + i * 50 - row * 2} y={y} k={1 + row * 0.13} fill={[RUBY, BLUE, STEEL_DARK][row]} />)}
          <path d={box(22, y, 246, 13)} fill={STEEL} />
        </g>
      ))}

      {/* Plyo box, medicine ball, kettlebells */}
      <path d={box(1096, 524, 112, 106)} fill={WOOD} />
      <path d={line([[1104, 552], [1200, 552]])} fill="none" strokeWidth="2" opacity="0.5" />
      <path d={line([[1104, 602], [1200, 602]])} fill="none" strokeWidth="2" opacity="0.5" />
      <path d={box(1134, 566, 36, 14)} fill="#a58c68" />
      <path d={disc(1152, 492, 32)} fill={RUBY} />
      <path d="M1122 482q30 16 60 0M1146 460q-12 32 6 64" fill="none" strokeWidth="2.5" />
      <Kettlebell x={1236} y={632} k={1} fill={BLUE} />

      {/* Squat rack with a loaded bar */}
      <g fill={STEEL}>
        <path d={box(1340, 318, 18, 312)} />
        <path d={box(1490, 318, 18, 312)} />
        <path d={box(1330, 312, 188, 17)} />
        <path d={box(1322, 620, 54, 12)} />
        <path d={box(1472, 620, 54, 12)} />
        <path d={box(1276, 420, 296, 9)} />
      </g>
      <Plate x={1300} y={425} r={48} fill={RUBY} />
      <Plate x={1548} y={425} r={48} fill={RUBY} />
      <Plate x={1424} y={584} r={46} fill={BLUE} />
      <Plate x={1452} y={596} r={34} fill={GOLD} />
    </g>
  </>
);

const TURF_ART = (
  <>
    {/* Turf: lanes run away from the player to a point behind the lifter */}
    <g clipPath="url(#wk-turf)">
      <rect y={TURF_TOP} width="1600" height={1000 - TURF_TOP} fill={TURF} />
      <g fill={TURF_ALT}>
        {LANES.filter((_, i) => i % 2 === 0).map((x) => (
          <path key={x} d={`M${n(lane(x, TURF_TOP))} ${TURF_TOP}L${n(lane(x + 270, TURF_TOP))} ${TURF_TOP}L${x + 270} 1000L${x} 1000Z`} />
        ))}
      </g>
    </g>
  </>
);

/** Light from the window on the turf. */
const beam = (k: Sky) => {
  const c = SKIES[k].beam;
  return c ? (
    <g fill={`url(#wk-sun-${k})`}>
      <defs>
        <linearGradient id={`wk-sun-${k}`} gradientUnits="userSpaceOnUse" x1="0" y1="664" x2="0" y2="900">
          <stop offset="0" stopColor={c} stopOpacity={k === 'dusk' ? 0.34 : 0.26} />
          <stop offset="1" stopColor={c} stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M${330 + i * 172} 664L${488 + i * 172} 664L${530 + i * 232} 900L${316 + i * 232} 900Z`} />
      ))}
    </g>
  ) : null;
};
const BEAM: Record<Sky, ReturnType<typeof beam>> = { day: beam('day'), dusk: beam('dusk'), night: null };

const TURF_LINES = (
  <>
    <g clipPath="url(#wk-turf)">
      <rect y={TURF_TOP} width="1600" height="120" fill="url(#wk-turf-far)" />
      <g stroke="#f1f4e6" fill="none" strokeLinecap="round" opacity="0.55">
        <path d={line([[-10, 690], [1610, 690]])} strokeWidth="3" />
        <path d={line([[-10, 842], [1610, 842]])} strokeWidth="6" />
        {[-280, 1880].map((x) => <path key={x} d={line([[lane(x, TURF_TOP), TURF_TOP], [x, 1000]])} strokeWidth="5" />)}
      </g>
    </g>
    <path d={line([[-10, TURF_TOP], [1610, TURF_TOP]])} stroke="#5d7a4e" strokeWidth="4" fill="none" />
  </>
);

/** The room itself, in the 1600 × 1000 box, all but the clock's hands. MeetBackdrop shows it for the Daily. */
export function GymArt({ sky, meets = 0 }: { sky: Sky; meets?: number }) {
  const hung = Math.min(meets, PENNANTS.length);
  return (
    <>
      {DEFS}
      {WALLS}
      {VIEW[sky]}
      {GEAR}
      {hung > 0 && (
        <g stroke={INK} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d={PENNANT_LINES[hung - 1]} />
          {PENNANTS.slice(0, hung)}
        </g>
      )}
      {TURF_ART}
      {BEAM[sky]}
      {TURF_LINES}
    </>
  );
}

/** The clock's hands: they move every minute, so they stay out of the picture. */
export const ClockHands = ({ h, m }: { h: number; m: number }) => (
  <g stroke={INK} strokeLinecap="round" fill="none">
    <path d="M0 5V-22" strokeWidth="5.5" transform={`rotate(${(h % 12) * 30 + m / 2})`} />
    <path d="M0 7V-33" strokeWidth="3.5" transform={`rotate(${m * 6})`} />
  </g>
);

export function GymBackdrop({ meets = 0 }: { meets?: number }) {
  const { h, m, sky } = useLocalTime();
  return (
    <>
      <Painted
        id={`${sky}-${Math.min(meets, PENNANTS.length)}`}
        box={1000}
        over={
          <svg className="wk-clock" viewBox="-40 -40 80 80" focusable="false">
            <ClockHands h={h} m={m} />
          </svg>
        }
      >
        <GymArt sky={sky} meets={meets} />
      </Painted>
      <span className="wk-ceiling" aria-hidden="true" />
      <span className="wk-corner" aria-hidden="true" />
    </>
  );
}
