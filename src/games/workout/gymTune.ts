import { MIX, bassNote, brass, bus, chords, chug, clap, clear, guitar, hands, hiss, kick, parse, pick, riser, sing, slide, snare, starting, strings, thump, tom, under, yow } from './band';

const LOOP = 64;

/* ---------- the score: <eighth in bar><note><octave>-<length in eighths>, one string per bar ---------- */
const LEAD = [
  '0A4-1 1B4-1 2C5-1 3D5-1 5D5-1 6E5-2', '0E5-5', '0C5-2 2E5-2 4G5-1 5G5-2 7B4-1', '0B4-4',
  '0E5-1 1E5-1 2D5-1 3D5-1 4C5-1 5C5-1 6B4-1 7A4-1', '0G4-2 3C5-1 4C5-1 5D5-3', '0C5-2 2F5-3 5A5-2 7A5-1', '1D5-1 2B4-5',
  '4A4-1 5A4-1 6E5-2', '4A4-1 5A4-1 6G5-2', '', '4B4-1 5B4-1 6D5-2',
  '0E5-2 2E5-3 6A4-1 7A4-1', '1E4-5', '0C5-2 2C5-1 3C5-3 6C5-1 7B4-1', '0B4-5',
  '0E5-4 4D5-1 5F5-1 6E5-1 7D5-1', '0E5-5 5G5-3', '0A5-1 1G5-1 2F5-3 5F5-2 7E5-1', '2D5-3 5D5-3',
  '0E5-1 1E5-2 3D5-2 5E5-1 6A5-2', '0E5-2 2D5-2 4E5-4', '0F5-2 2D5-1 3D5-2 5D5-2 7C5-1', '0D5-6',
  '', '', '', '', '0A4-1 1B4-1 2C5-1 3D5-1 5D5-1 6F5-2', '0B4-1 1C5-1 2D5-1 3E5-1 5E5-1 6G5-2', '0C5-1 1D5-1 2E5-1 3F5-1 5F5-1 6A5-2', '0D5-1 1E5-1 2F5-1 3G5-1 5G#5-1 6G#5-1 7B5-1',
];
/* a second horn tune: it moves while the main one holds, and holds while that moves */
const COUNTER = [...Array<string>(12).fill(''), '', '1C4-1 2D4-1 3E4-1 4G4-4', '', '1B3-1 2E4-1 3G#4-1 4B4-4',
  '0G4-4 4B4-4', '0C5-1 1B4-1 2A4-1 3B4-1 4C5-4', '0C5-5 5A4-3', '0G4-1 1A4-1 2B4-2 4G#4-4',
  '0A4-4 4G4-4', '0G4-4 4G4-1 5A4-1 6B4-1 7C5-1', '0A4-4 4F4-4', '0G4-2 2A4-1 3B4-1 4D5-1 5C5-1 6B4-2', ...Array<string>(8).fill('')];
/* the low brass line of section B */
const CALL = [
  '', '', '', '', '', '', '', '',
  '0A3-1 1G3-2', '0A3-1 1G3-2', '0A3-1 1G3-2 4C4-2 6C4-2', '0A3-1 1G3-6',
  '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '',
];
/* the thumps he hit under that line */
const BOOM = [...Array<string>(8).fill(''), '2-1', '2-1 4-1', '2-1 4-1', '', '0-1 2-1 6-1', '0-1 2-1 6-1', '0-1 2-1 4-1 6-1', '0-1 2-1 4-1 5-1 6-1 7-1', ...Array<string>(8).fill(''), '0-1 1-1 3-1 4-1 6-1', '0-1 1-1 3-1 4-1', '0-1 1-1 3-1 4-1 6-1', '0-1 1-1 3-1 4-1', '', '', '', ''];
/* the opening "yow yow yow yow, yowww" */
const YOW = [...Array<string>(24).fill(''), '0-2 2-2 4-2 6-2', '2-6', '0-2 2-2 4-2 6-2', '2-6', '', '', '', ''];
/* section D: guitars and bass in unison (written at guitar pitch) */
const RIFF = [...Array<string>(24).fill(''),
  '0A2-1 1A2-1 3C3-1 4D3-2 6C3-1 7A2-1', '0A2-1 1A2-1 3G2-1 4A2-3', '0F2-1 1F2-1 3A2-1 4C3-2 6A2-1 7F2-1', '0G2-1 1G2-1 3A2-1 4D3-3', '', '', '', '',
];
/* chord stabs: the brass answers in the gaps the tune leaves */
const STABS = [
  '0-1 4-1', '6-1 7-1', '', '4-1 6-1 7-1', '', '2-1', '', '0-1 7-1',
  '', '', '', '', '', '6-1 7-1', '', '5-1 6-1 7-1',
  '0-2', '0-2', '', '0-2', '', '0-2', '', '0-2 6-1 7-1',
  '', '', '', '', '4-1', '4-1', '4-1', '5-1 6-1 7-1',
];
const chordAt = chords('Am Em/G C G,E/G# Am C,G F G Am C/G Am,C G Am C F E C,G/B Am,C/G F G,E/G# Am,Am/G C/E Dm G Am Am F G Dm Em F G,E');
const lead = slide(parse(LEAD, 8)), call = parse(CALL, 8), stabs = parse(STABS, 8), riff = parse(RIFF, 8), booms = parse(BOOM, 8), yows = parse(YOW, 8), counter = parse(COUNTER, 8);
const tunes = [...lead, ...counter];

/* ---------- one tap ---------- */
/** Schedules everything from one rep beat (`at`, audio time) up to the next.
    `k` counts beats and may be negative; `streak` brings in the layers; `drop` is the Drop Set. */
export function gymTap(c: BaseAudioContext, out: AudioNode, at: number, k: number, streak: number, period: number, drop: boolean) {
  const b = bus(c, out), t = ((k % LOOP) + LOOP) % LOOP, e = period / 4000, sec = t >> 4, inSec = t & 15, ch = chordAt(t), next = chordAt(t + 1);
  const s = drop ? 99 : streak, full = s >= 10, again = (Math.floor(k / LOOP) & 1) === 1, corner = sec === 3 && inSec < 8, build = sec === 3 && inSec >= 8, halt = sec === 3 && inSec === 15, x = (n: number) => at + n * e;
  // the breakdown: his thumps, strings and a quiet tune, then a climb into the big section
  const calm = sec === 1 && inSec >= 8 && inSec < 12 && !drop, climb = sec === 1 && inSec >= 12 && !drop, chorus = sec === 2;
  // the last taps of a climb hold every player at once: leave out what another one covers, so phones keep up
  const packed = full && (climb && inSec === 15 || build && inSec >= 14);
  // hands, not a grid: -1 to 1, different for every note and every pass. Kick and snare never use it, so the beat stays exact
  const { late, touch } = hands(k);
  b.dl.delayTime.setValueAtTime(e * 1.5, at); b.dr.delayTime.setValueAtTime(e * 1.5, at);
  // the band leans back for a moment under every kick on the tap
  b.music.gain.setTargetAtTime(0.58, at, 0.003); b.music.gain.setTargetAtTime(1, at + 0.05, 0.045);

  // drums
  const bigFill = inSec === 15, smallFill = inSec === 7;
  // under a streak of 3 the kick is only on the rep beat: with no snare between, a second one sounds like the beat doubled
  kick(c, b, at, 1); if (!bigFill && !calm && drop) kick(c, b, x(2), 0.72);
  if (s >= 3 && !drop && !bigFill && !calm && !climb && (t & 1) === 0) kick(c, b, x(3), 0.78);
  if (s >= 3 && !bigFill && !calm && !climb && (t & 3) === 1) kick(c, b, x(3), 0.55);
  if (s >= 3 && !calm && !halt) { snare(c, b, x(2), drop ? 1.1 : climb ? 0.75 : 1, 0.1 + (t % 5) * 0.13); if (s >= 5 && (chorus || corner || drop) || s >= 15 && !bigFill) clap(c, b, x(2), 1); }
  // ghost notes: barely there, but they make the beat roll
  if (full && !calm && !climb && !bigFill && !smallFill && (sec === 0 || chorus)) { snare(c, b, x(t & 1 ? 0.5 : 1.5), 0.13, 0.7); if (t & 1) snare(c, b, x(3.5), 0.17, 0.35); }
  if (climb && !bigFill && s >= 3) for (let p = 0; p < 4; p++) if (p !== 2) snare(c, b, x(p), 0.16 + 0.07 * (inSec - 12) + 0.02 * p, 0.1 + p * 0.2);
  // the last beat of the loop: jab, jab, cross, all together
  if (halt) for (const [p, v] of [[1, 0.8], [2, 0.9], [3, 1.15]]) { if (s >= 3) snare(c, b, x(p), v, p * 0.2); thump(c, b, x(p), v); }
  else if (bigFill) {
    const v = s >= 3 ? 1 : 0.55;
    if (s >= 3) { snare(c, b, x(1), 0.5, 0.2); snare(c, b, x(1.5), 0.65, 0.4); }
    tom(c, b, x(2), 220, v * 0.8, -0.4); tom(c, b, x(2.5), 220, v * 0.7, -0.4); tom(c, b, x(3), 147, v * 0.9, 0.1); tom(c, b, x(3.5), 110, v, 0.4);
  } else if (build && inSec >= 12) { if (s >= 3) for (let p = 0; p < 4; p += inSec === 14 ? 0.5 : 1) if (p !== 2) snare(c, b, x(p), 0.22 + 0.09 * (inSec - 12) + 0.03 * p, 0.1 + p * 0.2, packed);
  } else if (smallFill) { if (s >= 3) { snare(c, b, x(3), 0.45, 0.3); snare(c, b, x(3.5), 0.7, 0.6); } else tom(c, b, x(3), 147, 0.5, 0.2); }
  const to = [b.drums];
  if (s < 5) for (const [p, v] of [[1, 0.7], [3, 0.85]]) hiss(c, b, x(p), v * MIX.hat, 0.018, 'highpass', 7200, 0.7, to, p * 0.2);
  else {
    const openAt = sec === 2 || drop ? 1 : (t & 1) === 1 ? 3 : -1;
    for (let p = 0; p < 4; p += corner || calm ? 2 : full && (sec === 1 || chorus) || drop ? 0.5 : 1) { const o = p === openAt; hiss(c, b, x(p), MIX.hat * touch(20 + p) * (o ? 1 : p % 1 ? 0.4 : p % 2 ? 0.75 : 1), o ? 0.075 : 0.02, 'highpass', o ? 6200 : 7800, 0.7, to, p * 0.17 + 0.05); }
  }
  if (s >= 5 && inSec === 0 || full && inSec === 8 && sec !== 1 || drop && k === 0) hiss(c, b, at, MIX.crash * (drop ? 1.3 : 1), 0.33, 'highpass', 4200, 0.5, [b.drums, b.verb]);

  if ((build || climb) && inSec >= 12 && s >= 5) riser(c, b, at, 4 * e, inSec - 12);

  // bass: eighths on the root, stepping into the next chord
  const gap = next.b - ch.b, scale = [0, 2, 4, 5, 7, 9, 11];
  let step = next.b - Math.sign(gap); while (gap !== 0 && (!scale.includes(step % 12) || step % 12 === 11)) step -= Math.sign(gap);
  if (corner) for (const n of starting(riff, t, 4)) { const p = x(n.p - t * 4); bassNote(c, b, n.m - 12, p, n.l * e, full ? 0.85 : 0.8, drop ? 1 : 0.8); if (s >= 3) chug(c, b, n.m, p, n.l * e, full ? 0.85 : 0.8); }
  else if (calm) bassNote(c, b, ch.b, at, 4 * e, 0.5, 0.2);
  else for (let p = 0; p < 4; p++) {
    if (halt && p === 0) continue;
    const m = p === 3 && Math.abs(gap) > 2 && !halt ? step : s >= 3 && p === 3 && gap === 0 && sec !== 1 ? ch.b + 12 : ch.b;
    bassNote(c, b, m, x(p), e, (sec === 0 ? (t & 1 ? [0.85, 0.75, 1.05, 0.8] : [1.05, 0.75, 0.75, 1.05]) : [1, 0.8, 0.94, 0.84])[p] * (full ? 1 : s >= 5 ? 0.92 : s >= 3 ? 0.86 : 0.74), (drop ? 1 : full ? 0.8 : s >= 3 ? 0.6 : 0.35) * touch(10 + p), packed);
  }

  // guitar: A accents the motif, B gallops, C rings open
  if (s >= 3 && !corner && !calm) {
    const odd = t & 1, lv = drop ? 1 : full ? 0.95 : 0.8;
    const hits: [number, number, number, number][] = sec === 0
      ? odd ? [[0, 1, 0, 0.6], [1, 1, 0, 0.5], [2, 1, 1, 1.1], [3, 1, 0, 0.7]] : [[0, 2, 1, 1.15], [2, 1, 0, 0.55], [3, 1, 1, 1.1]]
      : sec === 1
        ? climb ? [[0, 1, 0, 0.6], [1, 1, 0, 0.6], [2, 1, 0, 0.75], [3, 1, inSec === 15 ? 1 : 0, 0.8]] : [[0, 1, 1, 0.95], [1, 0.5, 0, 0.8], [1.5, 0.5, 0, 0.65], [2, 1, 0, 0.9], [3, 0.5, 0, 0.8], [3.5, 0.5, 0, 0.65]]
        : halt ? [[1, 0.8, 1, 1], [2, 0.8, 1, 1.05], [3, 1, 1, 1.2]]
          : chorus && inSec < 4 && !drop && again ? odd ? [[0, 1, 0, 0.6], [1, 1, 0, 0.5], [2, 1, 0, 0.65], [3, 1, 0, 0.5]] : [[0, 1, 0, 0.75], [1, 1, 0, 0.5], [2, 1, 0, 0.65], [3, 1, 0, 0.5]]
            : odd ? [[0, 2, 1, 0.85], [2, 2, 1, 0.9]] : [[0, 3, 1, 1], [3, 1, 1, 0.95]];
    guitar(c, b, ch.g, at, e, hits.map(([p, l, o, v]) => [p, l, again && sec === 0 && t < 8 && !drop ? 0 : o, v * lv * touch(30 + p)]), full);
  }

  // brass: stabs in the gaps, and the calls of section B, which are always there in some form
  if (s >= 5) for (const n of starting(stabs, t, 4)) brass(c, b, full ? [...ch.v, ch.v[0] + 12] : ch.v, x(n.p - t * 4) + late(40 + n.p % 4), n.l * e * 0.72, (t === 0 ? 1.35 : drop ? 1.1 : full ? 1 : 0.85) * touch(40 + n.p % 4), full ? 0.9 : 0.65);
  for (const n of starting(call, t, 4)) brass(c, b, s >= 5 ? [n.m, n.m - 12] : [n.m], x(n.p - t * 4) + late(50 + n.p % 4), n.l * e * 0.92, s >= 5 ? 1.15 : s >= 3 ? 0.95 : 0.8, s >= 5 ? 0.85 : 0.4);

  for (const n of starting(booms, t, 4)) thump(c, b, x(n.p - t * 4), (corner ? 0.42 : climb ? 0.5 : calm ? 0.6 : 1) * touch(90 + n.p % 4));
  for (const n of starting(yows, t, 4)) yow(c, b, s >= 5 ? ch.v : [ch.v[2]], x(n.p - t * 4), n.l * e * 0.9, s >= 5 ? 1.25 : 0.9);

  // the tune: soft horn at first, then the full lead; harmonised where a section peaks
  for (const n of starting(lead, t, 4)) {
    const p = x(n.p - t * 4), l = n.l * e, long = (n.l > 2 ? 1 : 0.88) * touch(60 + n.p % 4), lag = late(60 + n.p % 4);
    sing(c, b, n.m, p + lag, l, long * (calm ? 0.72 : full ? 0.95 : 0.8), full && !calm, drop || full && (chorus && inSec >= 8 || inSec >= 12 && sec === 3), n.f);
    if (drop || full && (sec === 0 && (t >= 8 || again) || build)) brass(c, b, drop ? (chorus || halt ? [n.m] : [under(n.m, ch), n.m]) : [under(n.m, ch)], p + late(70 + n.p % 4), l * 0.9, drop ? 0.9 : 0.66, 0.6);
  }
  // the second horn tune, and strings under it
  if (s >= 3 && (!drop || chorus)) for (const n of starting(counter, t, 4)) brass(c, b, chorus && full ? [n.m, n.m - 12] : [n.m], x(n.p - t * 4) + late(75 + n.p % 4), n.l * e * 0.95, chorus ? (full ? 0.85 : 0.65) : 0.6, chorus ? 0.5 : 0.3);
  if (calm || climb) strings(c, b, clear(tunes, ch.v, t * 4, t * 4 + 4), at, 4 * e, calm ? 1.1 : 1 + 0.12 * (inSec - 12), calm ? 0.25 : 0.3 + 0.12 * (inSec - 12)); else if (s >= 5 && (chorus || build && !halt && !(drop && packed))) strings(c, b, clear(tunes, ch.v.map((m) => m + 12), t * 4, t * 4 + 4), at, 4 * e, 1, 0.55);
  // a picked figure fills the quiet version, and the breakdown
  if (s < 5 || calm) for (let p = 0; p < 4; p++) pick(c, b, ch.v[[0, 1, 2, 1][p]], x(p) + late(80 + p), [0.9, 0.7, 0.85, 0.7][p] * touch(80 + p), p % 2 ? 0.4 : -0.4);
}

/* ---------- which part plays ---------- */
const BIG = 32, FULL = 10;
/** The player's streak picks the part. Call it once per tap; it returns the `k` for gymTap.
    Theme, breakdown, big section, corner, round again. The big section is earned: it needs a streak of 10, and a fresh 10 brings
    it in at the next four-bar line. Without one the theme takes its place, and losing the streak inside it falls back to the theme.
    A Drop Set plays the big section too (or the theme, when the big section is what it cut into), then the tune carries on. */
export function conductor() {
  let t = -1, pass = 0, stand = false, owed = false, was = false, dropping = false, resume = 0;
  const go = (to: number, standIn = false) => { if (to <= t) pass++; t = to; stand = standIn; if (to === BIG) owed = false; };
  return (streak: number, drop: boolean) => {
    const full = streak >= FULL, n = t + 1;
    if (full !== was) owed = full;
    was = full;
    if (drop !== dropping) {
      dropping = drop;
      if (drop) {
        const here = t < 0 ? 0 : stand ? 2 : t >> 4;
        resume = t >= 0 && (t & 15) >= 8 ? (here + 1) & 3 : here;
        go((here === 2 && !stand) || resume === 2 ? 0 : BIG);
      } else if (resume === 2 && !full) go(0, true);
      else go(resume * 16);
    } else if (drop) go(n === 16 ? BIG : n === 48 ? 0 : n);
    else if (n % 8 === 0 && n !== 40 && owed) go(BIG);
    else if (n === BIG && !full) go(0, true);
    else if (n === 40 && !full) go(8, true);
    else if (n === 16 && stand) go(48);
    else if (n === LOOP) go(0);
    else go(n, stand);
    return (pass + (stand ? 1 : 0)) * LOOP + t;
  };
}
