/* The gym behind the lifter, drawn in SVG to sit with the owner's ink drawings:
   flat fills and a slightly unsteady outline, but in soft brown ink and dusty
   colours so CHAD, the robots and the ring stay in front.
   It lives in this one file so a hand-drawn backdrop can replace it later.
   Phones only see x 500 to 1100 (xMidYMax slice), and the top is cropped on wide
   screens. The top-right wall is left empty for the gym TV, which hangs from
   the ceiling strip into that corner. The strip and the corner shade are HTML,
   so they stay on the stage edges however the SVG is cropped. */

const INK = '#80756a';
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

type P = readonly [number, number];

/* Fixed seed: the same wobble on every load. */
let seed = 7;
const rnd = () => {
  seed = (seed * 16807) % 2147483647;
  return (seed / 2147483647) * 2 - 1;
};
const n = (v: number) => Math.round(v * 10) / 10;

/** A line through the points, each stretch bowed a little, as if drawn by hand. */
function line(pts: P[], amp = 1.8): string {
  let d = `M${n(pts[0][0])} ${n(pts[0][1])}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    const len = Math.hypot(x1 - x0, y1 - y0) || 1;
    const steps = Math.ceil(len / 150);
    const nx = -(y1 - y0) / len;
    const ny = (x1 - x0) / len;
    const a = Math.min(amp, len / 22);
    for (let s = 1; s <= steps; s++) {
      const mid = (s - 0.5) / steps;
      const end = s / steps;
      const bow = rnd() * a * 1.6;
      const off = s === steps ? 0 : rnd() * a * 0.5;
      d += `Q${n(x0 + (x1 - x0) * mid + nx * bow)} ${n(y0 + (y1 - y0) * mid + ny * bow)} ${n(x0 + (x1 - x0) * end + nx * off)} ${n(y0 + (y1 - y0) * end + ny * off)}`;
    }
  }
  return d;
}
const shape = (pts: P[], amp?: number) => `${line([...pts, pts[0]], amp)}Z`;
const box = (x: number, y: number, w: number, h: number, amp?: number) =>
  shape([[x, y], [x + w, y + rnd()], [x + w + rnd(), y + h], [x, y + h]], amp);
/** A round that isn't quite round. */
function disc(cx: number, cy: number, r: number, ry = r): string {
  const k = 8;
  const pt = Array.from({ length: k }, (_, i): P => {
    const a = (i / k) * Math.PI * 2;
    const j = 1 + rnd() * 0.02;
    return [cx + Math.cos(a) * r * j, cy + Math.sin(a) * ry * j];
  });
  const at = (i: number) => pt[(i + k) % k];
  let d = `M${n(pt[0][0])} ${n(pt[0][1])}`;
  for (let i = 0; i < k; i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${n(b[0] + (c[0] - a[0]) / 6)} ${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (e[0] - b[0]) / 6)} ${n(c[1] - (e[1] - b[1]) / 6)} ${n(c[0])} ${n(c[1])}`;
  }
  return `${d}Z`;
}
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

/* Built once: nothing in it changes, so React never has to compare it again. */
const SCENE = (
  <svg className="wk-backdrop" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="wk-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#bfdbe4" />
        <stop offset="1" stopColor="#ecefe2" />
      </linearGradient>
      <linearGradient id="wk-turf-far" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3f5c33" stopOpacity="0.34" />
        <stop offset="1" stopColor="#3f5c33" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="wk-sun" gradientUnits="userSpaceOnUse" x1="0" y1="664" x2="0" y2="900">
        <stop offset="0" stopColor="#f6f3c4" stopOpacity="0.26" />
        <stop offset="1" stopColor="#f6f3c4" stopOpacity="0" />
      </linearGradient>
      <clipPath id="wk-glass"><rect x={WIN.x} y={WIN.y} width={WIN.w} height={WIN.h} /></clipPath>
      <clipPath id="wk-turf"><rect y={TURF_TOP} width="1600" height={1000 - TURF_TOP} /></clipPath>
    </defs>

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

    {/* Window: sky, a low skyline and a treeline */}
    <g clipPath="url(#wk-glass)">
      <rect x={WIN.x} y={WIN.y} width={WIN.w} height={WIN.h} fill="url(#wk-sky)" />
      <g fill="#fbfaf2" opacity="0.85">
        <path d="M330 190q4-24 30-22 12-26 42-14 30-8 34 18 26 0 24 18z" />
        <path d="M720 168q2-18 24-17 12-20 36-9 26-4 28 13 22 0 20 13z" />
        <path d="M905 226q2-14 18-13 10-16 30-7 20-2 22 10 16 0 14 10z" />
      </g>
      <g fill="#b9cbcf">
        {[[270, 62], [338, 96], [392, 54], [470, 78], [560, 118], [612, 70], [690, 92], [768, 58], [842, 106], [900, 74], [966, 88]].map(([x, h]) => (
          <path key={x} d={box(x, WIN.y + WIN.h - h - 20, 54, h + 20)} />
        ))}
      </g>
      <path d="M250 352q40-30 84-10 40-32 92-6 48-26 90 2 44-30 98-2 50-26 94 4 48-32 100-2 44-26 92 2 60-28 130 6v60H250z" fill="#a5bd9f" />
      <g fill="#fff" opacity="0.2">
        <path d="M318 102h70l-130 276h-70z" />
        <path d="M690 102h40l-130 276h-40z" />
        <path d="M752 102h96l-130 276h-96z" />
      </g>
    </g>
    <g fill="#f3ecdd" stroke={INK} strokeWidth="3.5" strokeLinejoin="round">
      <path fillRule="evenodd" d={`${box(246, 86, 788, 308)}${box(WIN.x + 2, WIN.y + 2, WIN.w - 4, WIN.h - 4)}`} />
      {[1, 2, 3].map((i) => <path key={i} d={box(WIN.x + i * 189 - 6, WIN.y + 1, 12, WIN.h - 2)} />)}
      <path d={box(232, 388, 816, 18)} />
    </g>

    <g stroke={INK} strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
      {/* Pennants over the dumbbells */}
      {[[62, RUBY], [122, GOLD], [182, BLUE]].map(([x, c]) => (
        <g key={x} fill={c as string}>
          <path d={shape([[+x, 156], [+x + 46, 156], [+x + 23, 252]])} />
          <path d={box(+x - 3, 148, 52, 10)} fill="#f3ecdd" />
        </g>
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

    {/* Turf: lanes run away from the player to a point behind the lifter */}
    <g clipPath="url(#wk-turf)">
      <rect y={TURF_TOP} width="1600" height={1000 - TURF_TOP} fill={TURF} />
      <g fill={TURF_ALT}>
        {LANES.filter((_, i) => i % 2 === 0).map((x) => (
          <path key={x} d={`M${n(lane(x, TURF_TOP))} ${TURF_TOP}L${n(lane(x + 270, TURF_TOP))} ${TURF_TOP}L${x + 270} 1000L${x} 1000Z`} />
        ))}
      </g>
      {/* Daylight from the window */}
      <g fill="url(#wk-sun)">
        {[0, 1, 2, 3].map((i) => (
          <path key={i} d={`M${330 + i * 172} 664L${488 + i * 172} 664L${530 + i * 232} 900L${316 + i * 232} 900Z`} />
        ))}
      </g>
      <rect y={TURF_TOP} width="1600" height="120" fill="url(#wk-turf-far)" />
      <g stroke="#f1f4e6" fill="none" strokeLinecap="round" opacity="0.55">
        <path d={line([[-10, 690], [1610, 690]])} strokeWidth="3" />
        <path d={line([[-10, 842], [1610, 842]])} strokeWidth="6" />
        {[-280, 1880].map((x) => <path key={x} d={line([[lane(x, TURF_TOP), TURF_TOP], [x, 1000]])} strokeWidth="5" />)}
      </g>
    </g>
    <path d={line([[-10, TURF_TOP], [1610, TURF_TOP]])} stroke="#5d7a4e" strokeWidth="4" fill="none" />
  </svg>
);

export function GymBackdrop() {
  return (
    <>
      {SCENE}
      <span className="wk-ceiling" aria-hidden="true" />
      <span className="wk-corner" aria-hidden="true" />
    </>
  );
}
