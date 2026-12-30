import type { Chord, Note } from './band';
import { MIX, bassNote, boom, brass, bus, chords, chug, clap, clear, guitar, hands, hiss, kick, lift, parse, pick, riser, shred, sing, slide, snare, starting, strings, thump, tom, twin, under, yow } from './band';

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
const CHORDS = 'Am Em/G C G,E/G# Am C,G F G Am C/G Am,C G Am C F E C,G/B Am,C/G F G,E/G# Am,Am/G C/E Dm G Am Am F G Dm Em F G,E';
const lead = slide(parse(LEAD, 8)), call = parse(CALL, 8), stabs = parse(STABS, 8), riff = parse(RIFF, 8), booms = parse(BOOM, 8), yows = parse(YOW, 8), counter = parse(COUNTER, 8);

/* ---------- the landmarks: the same song at the same place, in a bigger arrangement ----------
   Written in sixteenths. His tunes are untouched; the chords and the lines round them change. */
const six = (bars: string[], at: number): Note[] => parse(bars, 16).map((n) => ({ p: at * 8 + n.p / 2, m: n.m, l: n.l / 2 }));
const span = (ns: Note[], from: number, to: number, up = 0) => ns.filter((n) => n.p >= from * 8 && n.p < to * 8).map((n) => ({ ...n, m: n.m + up }));
/* streak 25, the second chorus: every line in harmony, the opening tune turned over, the climb with the bass climbing under it */
const TURNED = 'F C/E Am7 G/B Am C,G F G', VERSE_2 = 'Am C/G Am,C G Am C/E F E', CHORUS_2 = 'Am,G C,C/E F Dm7,G Am,D/F# C/G Dm,F G', CLIMB_2 = 'Am Am F G Dm Em7 F G,E/G#';
const HORN_1 = ['0:A3-8 8:C4-8', '0:C4-8 8:G4-8', '0:E4-16', '0:D4-8 8:G4-8', '0:C4-8 8:E4-8', '0:E4-8 8:D4-8', '0:F4-6 6:A4-2 8:C5-8', '0:D4-4 4:G4-6 10:A4-2 12:B4-4'];
const HORN_2 = ['0:C4-4 4:E4-4 8:D4-4 12:B3-4', '0:E4-2 2:D4-2 4:C4-2 6:D4-2 8:E4-4 12:G4-4', '0:F4-4 4:C4-4 8:A3-4 12:C4-4', '0:F4-2 2:E4-2 4:D4-2 6:F4-2 8:G4-4 12:B3-4',
  '0:A3-4 4:C4-4 8:D4-4 12:F#4-4', '0:G4-6 6:E4-2 8:C4-8', '0:F4-4 4:A4-4 8:F4-4 12:D4-4', '0:G4-2 2:A4-2 4:B4-2 6:A4-2 8:G4-4 12:D4-4'];
/* streak 50, the bridge and the solo: the opening tune as a slow song in E flat, then home, then eight bars that each start with his run at double speed */
const BRIDGE = 'Ab Eb/G Eb Bb/D Am/C C,G/B F/A G', TRADES = 'F G/F Em7 Am,G F D7/F# Gsus4 G';
const SOLO = ['0:A4-1 1:B4-1 2:C5-1 3:D5-2 5:D5-1 6:E5-4 10:C5-1 11:D5-1 12:F5-2 14:A5-2', '0:G5-3 3:F5-1 4:D5-2 6:B4-2 8:G4-1 9:A4-1 10:B4-1 11:D5-1 12:F5-2 14:D5-2', '0:B4-1 1:C5-1 2:D5-1 3:E5-2 5:E5-1 6:G5-4 12:E5-2 14:D5-2', '0:E5-3 3:D5-1 4:C5-4 8:B4-1 9:C5-1 10:D5-2 12:G5-4',
  '0:C5-1 1:D5-1 2:E5-1 3:F5-2 5:F5-1 6:A5-4 10:C6-2 12:A5-1 13:G5-1 14:F5-2', '0:F#5-2 2:A5-2 4:C6-4 8:A5-1 9:F#5-1 10:D5-1 11:C5-1 12:A4-2 14:D5-2', '0:D5-1 1:E5-1 2:F5-1 3:G5-2 5:G5-1 6:C6-9', '0:B5-3 3:A5-1 4:G5-2 6:D5-9'];
const HORN_3 = ['0:A4-6 6:G4-2 8:A4-6', '0:E4-10 10:B3-6', '0:C4-6 6:D4-2 8:F4-8', '0:G4-14'];
const FILLS = [...six(['4:A#4-2 6:C5-2 8:D5-2 10:D#5-6', '', '4:F5-2 6:G5-2 8:A5-2 10:A#5-6', '', '', '', '6:D5-2 8:F5-2 10:G5-6'], 1), ...six(['0:A5-1 1:G5-1 2:F5-1 3:D5-1', '', '9:E5-1 10:G5-1 11:A5-1 12:C6-4', '', '4:D5-1 5:E5-1 6:G5-2 8:B5-6'], 19)];
/* streak 100, the last chorus: up a tone, with a second tune on top of his, and his shout in the holes of the opening tune */
const HOOK_4 = 'Am Em/G C G,E/G# Am,Am/G C,G/B F Gsus4,G', CHORUS_4 = 'C,G/B Am,C/G F,Dm7 G,E/G# Am,D/F# Em7 F,G E7sus4,E7';
const HORN_4 = ['0:E4-8 8:C4-8', '0:B3-4 4:E4-4 8:G4-8', '0:E4-8 8:G4-8', '0:D4-4 4:G4-4 8:E4-8', '0:A4-8 8:E4-8', '0:E4-8 8:D4-8', '0:F4-8 8:A4-8', '0:G4-8 8:D4-8'];
const HORN_5 = ['0:E4-4 4:G4-4 8:D4-8', '0:E4-4 4:C4-4 8:E4-8', '0:F4-4 4:A4-4 8:D4-8', '0:G4-2 2:A4-2 4:B4-4 8:G#4-8', '0:E4-4 4:C4-4 8:F#4-8', '0:G4-8 8:E4-8', '0:C4-4 4:A4-4 8:F4-8', '0:A4-8 8:G#4-8'];
const HIGH_4 = ['0:A5-8 8:C6-8', '0:B5-2 2:A5-2 4:G5-2 6:A5-2 8:B5-8', '0:G5-4 4:C6-8 12:D6-4', '0:D6-4 4:B5-2 6:A5-2 8:G#5-4 12:B5-4', '0:C6-8 8:A5-4 12:G5-4', '0:G5-8 8:B5-8', '0:A5-4 4:C6-12', '0:D6-8 8:B5-4 12:G5-4'];
const HIGH_5 = ['0:G5-2 2:A5-2 4:B5-2 6:C6-2 8:D6-8', '0:C6-4 4:B5-2 6:A5-2 8:G5-2 10:C6-6', '0:C6-8 8:A5-8', '4:G5-2 6:A5-2 8:B5-8', '0:C6-8 8:C6-8', '0:G5-2 2:A5-2 4:B5-4 8:G5-8', '0:A5-4 4:C6-4 8:D6-4 12:B5-4', '0:B5-4 4:D6-2 6:B5-2 8:G#5-4 12:B5-4'];
const HOLES = parse(['', '5-1 6-2', '', '4-1 6-2', '', '', '', '5-1 6-2'], 8);

type Chart = { chordAt: (t: number) => Chord; lead: Note[]; counter: Note[]; high: Note[]; yows: Note[]; up: number };
const verse = span(counter, 8, 16);
const CHARTS: Chart[] = [
  { chordAt: chords(CHORDS), lead, counter, high: [], yows, up: 0 },
  { chordAt: chords([TURNED, VERSE_2, CHORUS_2, CLIMB_2].join(' ')), lead, counter: [...six(HORN_1, 0), ...verse, ...six(HORN_2, 16)], high: [], yows, up: 0 },
  { chordAt: chords([BRIDGE, TRADES, CHORUS_2, CLIMB_2].join(' ')), lead: slide([...span(lead, 0, 4, 3 - 12), ...span(lead, 4, 8), ...six(SOLO, 8), ...span(lead, 16, 32)]), counter: [...six(HORN_3, 4), ...six(HORN_2, 16)], high: FILLS, yows, up: 0 },
  { chordAt: chords([HOOK_4, VERSE_2, CHORUS_4, CLIMB_2].join(' ')), lead, counter: [...six(HORN_4, 0), ...verse, ...six(HORN_5, 16)], high: [...six(HIGH_4, 0), ...six(HIGH_5, 16)], yows: [...HOLES, ...yows], up: 2 },
];
const tunes = CHARTS.map((h) => [...h.lead, ...h.counter, ...h.high]);
/** Which arrangement a streak has earned: 0, then 1 at 25, 2 at 50, 3 at 100. */
export const tierOf = (streak: number) => (streak >= 100 ? 3 : streak >= 50 ? 2 : streak >= 25 ? 1 : 0);

/* how hard the band plays, from each streak on. The bottom leaves room for the top */
const POWER = [[100, 1], [50, 0.99], [25, 0.96], [15, 0.93], [10, 0.91], [5, 0.86], [3, 0.82], [0, 0.78]];
/** The taps left until the next landmark lands, which is on a bar line, or 0 when that is further off than the run of drums that leads into it. */
const nearing = (k: number, streak: number, tier: number) => {
  if (tierOf(streak) > tier) return 1;
  const gap = ([25, 50, 100].find((n) => n > streak) ?? Infinity) - streak, left = gap + ((k + gap) & 1);
  return left <= 2 ? left : 0;
};

/* ---------- into a Drop Set ---------- */
/** The rhythm the sound effect taps when the music is off: where in the beat, how far under the landing, how hard. */
export const WIND: [at: number, steps: number, loud: number][] = [[0.25, 4, 0.7], [0.375, 3, 0.8], [0.5, 2, 1.05], [0.75, 2, 1], [0.875, 1, 1.15]];
/* Ways to run into the next beat, in eighths of this one. The song's own tune decides how much room there is */
const RUNS = [[1, 1.5, 2, 3, 3.5], [2, 2.5, 3, 3.5], [1.5, 2.5, 3, 3.5], [2, 3, 3.5], [1, 2, 2.5, 3.5], [2, 2.5, 3, 3.25, 3.5, 3.75], [1, 1.5, 2.5, 3, 3.5], [2, 8 / 3, 10 / 3]];
const mod = (n: number, by: number) => ((n % by) + by) % by;
/** What the song itself does on beat `k`, and how it gets to the next one: `tune` is its own notes in this beat, `run` fills what they leave
    open and leads by step into `to`, the tune's own next note. So every place in the song, and every arrangement, builds its own way. */
export function into(k: number, tier: number): { tune: Note[]; run: Note[]; to: Note } {
  const { chordAt, lead, counter, up } = CHARTS[tier], t = mod(k, LOOP), n = mod(k + 1, LOOP), ch = lift(chordAt(n), up);
  const at = (ns: Note[], beat: number) => starting(ns, beat, 4, up).map((x) => ({ ...x, p: x.p - beat * 4 }));
  // where the lead rests, the second horn tune has the line
  const own = at(lead, t), tune = own.length ? own : at(counter, t);
  const first = at(lead, n).find((x) => x.p < 1), held = lead.find((x) => x.p < n * 4 && x.p + x.l > n * 4);
  const top = Math.max(...ch.v) + 12, to = first ?? (held ? { p: 0, m: held.m + up, l: 2.5 } : { p: 0, m: top, l: 2.5 });
  const last = tune[tune.length - 1], open = last ? Math.max(last.p + 0.5, Math.min(last.p + last.l, 2)) : 1;
  const spots = RUNS[mod(k * 5 + (k >> 4) * 3 + tier, RUNS.length)].filter((p) => p >= open);
  // from the side the tune is on; from close by, up from below, and now and then round the note from both sides
  const pc = (m: number) => mod(m - up, 12), flat = ch.v.some((m) => pc(m) === 3 || pc(m) === 10), scale = flat ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
  const step = (m: number, by: number) => { for (let left = Math.abs(by); left > 0;) { m += Math.sign(by); if (scale.includes(pc(m))) left--; } return m; };
  const down = !!last && last.m - to.m > 2, turn = !down && spots.length > 2 && mod(k, 3) === 2;
  const run = spots.map((p, i) => {
    const left = spots.length - i;
    return { p, m: step(to.m, turn && left === 2 ? 1 : turn && left === 1 ? -1 : down ? left : -left), l: (spots[i + 1] ?? 4) - p };
  });
  return { tune, run, to };
}
/** The beat between a full Pump and the Drop Set, written over a band that plays on: the whole section takes the song's own tune with the
    lead, then runs it into the note the Drop Set starts on. Notes before `from` are left out. */
export function windUp(c: BaseAudioContext, out: AudioNode, from: number, land: number, k: number, period: number, streak: number, tier: number) {
  const b = bus(c, out), ch = lift(CHARTS[tier].chordAt(mod(k - 1, LOOP)), CHARTS[tier].up), full = streak >= 10 ? 1 : 0.85, e = period / 4000, start = land - 4 * e, { tune, run } = into(k - 1, tier);
  [...tune, ...run].forEach(({ p, m, l }) => {
    const at = start + p * e, mine = p >= (run[0]?.p ?? 4), loud = full * (0.75 + 0.13 * p), low = m > 81 ? m - 12 : m;
    if (at < from) return;
    brass(c, b, mine ? [low, low - 12] : [under(low, ch), low - 12], at, l * e * 0.88, loud * 1.2, 0.55 + 0.1 * p); shred(c, b, low, at, l * e * 0.94, loud * 0.8);
    snare(c, b, at, loud * 0.75, p * 0.13); tom(c, b, at, p < 2 ? 110 : p < 3 ? 147 : 220, loud * 0.75, 0.4 - 0.2 * p);
  });
  // the hands between the notes, so it leans forward
  for (let p = 2.25; p < 4; p += 0.25) if (start + p * e >= from && ![...tune, ...run].some((n) => Math.abs(n.p - p) < 0.2)) snare(c, b, start + p * e, (0.13 * p - 0.12) * full, p * 0.2, true);
  const half = Math.max(from, start + 2 * e);
  if (land - half > 0.1) riser(c, b, half, land - half, 1);
}

/* ---------- one tap ---------- */
/** Schedules everything from one rep beat (`at`, audio time) up to the next.
    `k` is the place in the song; `streak` brings in the layers; `drop` is the Drop Set, which a streak under 10 only hears as speed.
    `tier` picks the arrangement, `hit` adds a crash. `only` thins it out on the way into a meet: `soft` is drums, bass and a quiet
    tune, `rhythm` just drums and bass, over `over`'s chords if it is given.
    `left`: the Perfects missing from a full Pump; the last few build up to it, and 0 means nobody is filling it. `land`: a Drop Set starts here. */
export type GymPart = { tier?: number; hit?: boolean; land?: boolean; left?: number; only?: 'soft' | 'rhythm'; over?: (k: number) => Chord };
export function gymTap(c: BaseAudioContext, out: AudioNode, at: number, k: number, streak: number, period: number, drop: boolean, { tier = 0, hit = false, land = false, left = 0, only, over }: GymPart = {}) {
  drop &&= streak >= 10 && !only;
  const b = bus(c, out), t = ((k % LOOP) + LOOP) % LOOP, e = period / 4000, sec = t >> 4, inSec = t & 15, { chordAt, lead, counter, high, yows, up: key } = CHARTS[tier], up = over ? 0 : key, ch = over ? over(k) : lift(chordAt(t), up), next = over ? over(k + 1) : lift(chordAt(t + 1), up);
  const s = streak, full = s >= 10 && !only, again = (Math.floor(k / LOOP) & 1) === 1, corner = sec === 3 && inSec < 8 && !only, build = sec === 3 && inSec >= 8, halt = sec === 3 && inSec === 15, x = (n: number) => at + n * e;
  // the breakdown: his thumps, strings and a quiet tune, then a climb into the big section
  const solo = tier === 2 && sec === 1, slow = tier === 2 && t < 8;
  const calm = (slow || sec === 1 && !solo && inSec >= 8 && inSec < 12) && !drop, climb = sec === 1 && !solo && inSec >= 12 && !drop, chorus = sec === 2, duet = tier > 0 && !calm;
  // the last taps of a climb hold every player at once: leave out what another one covers, so phones keep up
  const packed = full && (climb && inSec === 15 || build && inSec >= 14);
  // hands, not a grid: -1 to 1, different for every note and every pass. Kick and snare never use it, so the beat stays exact
  const { late, touch } = hands(k);
  b.dl.delayTime.setValueAtTime(e * 1.5, at); b.dr.delayTime.setValueAtTime(e * 1.5, at);
  // the band leans back for a moment under every kick on the tap
  // with the Pump nearly full the band takes a breath, then swells back a little with every Perfect
  const pumped = left > 1 && left <= 5 && !drop && !only ? 6 - left : 0;
  const drive = only ? 1 : POWER.find(([n]) => s >= n)![1] * (pumped ? 0.86 + 0.03 * pumped : 1);
  b.music.gain.setTargetAtTime(0.58 * drive, at, 0.003); b.music.gain.setTargetAtTime(drive, at + 0.05, 0.045);
  for (const n of [b.drums, b.bass]) n.gain.setTargetAtTime(drive, at, 0.01);
  /* what a landmark adds, only with the real recordings: 1 the lead guitar on the tune, 2 a second one, one a side, 3 the octave on top */
  const grow = b.rack && !only ? tier : 0, blow = hit && grow > 0 && !drop, near = b.rack && !only && !drop && inSec !== 7 && inSec !== 15 ? nearing(k, s, tier) : 0;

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
  if (s >= 5 && inSec === 0 || full && inSec === 8 && sec !== 1 || hit) hiss(c, b, at, MIX.crash * (drop ? 1.3 : 1), 0.33, 'highpass', 4200, 0.5, [b.drums, b.verb]);

  // a landmark lands: a run of drums on the taps before it, then one blow
  if (near) for (let p = near === 1 ? 1 : 3; p < 4; p += 0.5) if (p !== 2) { tom(c, b, x(p), p < 2 ? 220 : p < 3 ? 165 : 110, 0.55 + 0.13 * p, 0.3 - 0.2 * p); if (near === 1) snare(c, b, x(p), 0.3 + 0.12 * p, p * 0.2, true); }
  // the Pump is nearly full: more players take the song's own line with each Perfect, and carry it over into the next beat. The last beat is windUp's
  if (pumped && !near) {
    const busy = bigFill || smallFill || halt || build && inSec >= 12 || climb, { tune, run } = into(k, tier), mine = run.filter(({ p }) => p >= 4 - 0.5 * pumped);
    for (const { p, m, l } of [...(pumped > 2 ? tune : []), ...mine]) {
      const own = !mine.some((n) => n.p === p), low = m > 81 ? m - 12 : m, loud = (own ? 0.5 : 0.6) + 0.1 * pumped;
      brass(c, b, own ? [low - 12] : pumped > 1 ? [low, low - 12] : [low - 12], x(p), l * e * 0.88, loud, 0.35 + 0.1 * pumped);
      if (pumped > 3 || pumped > 2 && !own) shred(c, b, low - 12, x(p), l * e * 0.92, loud * 0.65);
      if (!own && !busy) { if (pumped > 1) tom(c, b, x(p), p < 3 ? 110 : 147, loud * 0.6, 0.2); if (pumped > 3) snare(c, b, x(p), loud * 0.45, p * 0.2, true); }
    }
  }
  // the Drop Set lands on the tune's own note, with the whole section under it
  if (land) {
    const { to } = into(k - 1, tier), m = to.m > 81 ? to.m - 12 : to.m, v = s >= 10 ? 1.3 : 1.1, l = Math.max(to.l, 1) * e;
    boom(c, b, at, 1.1, 0.9); tom(c, b, at, 110, 1, 0); thump(c, b, at, 1);
    brass(c, b, [m, m - 12, ...ch.v], at, l * 0.95, v, 0.95); shred(c, b, m, at, l, 0.8 * v);
  }
  if (blow) { boom(c, b, at, 0.9 + 0.15 * grow, 0.9); tom(c, b, at, 110, 1.1, 0); thump(c, b, at, 1); }
  // from 50 an open cymbal rides the big section, from 100 every beat, with the kick filling in between
  if (grow > 1 && !calm && !climb && !halt && (grow > 2 || chorus)) for (const p of grow > 2 ? [0, 2] : [0]) hiss(c, b, x(p), MIX.crash * 0.45, 0.4, 'highpass', 4200, 0.5, [b.drums, b.verb], 0.2);
  if (grow > 2 && !drop && !bigFill && !calm && !climb && !halt) kick(c, b, x(2), 0.62);

  if ((build || climb) && inSec >= 12 && s >= 5) riser(c, b, at, 4 * e, inSec - 12);

  // bass: eighths on the root, stepping into the next chord
  const gap = next.b - ch.b, scale = [0, 2, 4, 5, 7, 9, 11];
  let step = next.b - Math.sign(gap); while (gap !== 0 && (!scale.includes((step - up) % 12) || (step - up) % 12 === 11)) step -= Math.sign(gap);
  if (corner) for (const n of starting(riff, t, 4, up)) { const p = x(n.p - t * 4); bassNote(c, b, n.m - 12, p, n.l * e, full ? 0.85 : 0.8, drop ? 1 : 0.8); if (s >= 3) chug(c, b, n.m, p, n.l * e, full ? 0.85 : 0.8); }
  else if (calm) bassNote(c, b, ch.b, at, 4 * e, 0.5, 0.2);
  else for (let p = 0; p < 4; p++) {
    if (halt && p === 0) continue;
    const m = p === 3 && Math.abs(gap) > 2 && !halt ? step : s >= 3 && p === 3 && gap === 0 && sec !== 1 ? ch.b + 12 : ch.b;
    bassNote(c, b, m, x(p), e, (sec === 0 ? (t & 1 ? [0.85, 0.75, 1.05, 0.8] : [1.05, 0.75, 0.75, 1.05]) : [1, 0.8, 0.94, 0.84])[p] * (full ? 1 : s >= 5 ? 0.92 : s >= 3 ? 0.86 : 0.74), (drop ? 1 : full ? 0.8 : s >= 3 ? 0.6 : 0.35) * touch(10 + p), packed);
  }

  // guitar: A accents the motif, B gallops, C rings open
  if (s >= 3 && !corner && !calm && !only) {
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

  if (only === 'rhythm') return;
  // brass: stabs in the gaps, and the calls of section B, which are always there in some form
  if (s >= 5 && !only) for (const n of starting(stabs, t, 4)) brass(c, b, full ? [...ch.v, ch.v[0] + 12] : ch.v, x(n.p - t * 4) + late(40 + n.p % 4), n.l * e * 0.72, (t === 0 ? 1.35 : drop ? 1.1 : full ? 1 : 0.85) * touch(40 + n.p % 4), full ? 0.9 : 0.65);
  if (!solo) for (const n of starting(call, t, 4, up)) brass(c, b, s >= 5 ? [n.m, n.m - 12] : [n.m], x(n.p - t * 4) + late(50 + n.p % 4), n.l * e * 0.92, s >= 5 ? 1.15 : s >= 3 ? 0.95 : 0.8, s >= 5 ? 0.85 : 0.4);

  if (!solo) for (const n of starting(booms, t, 4)) thump(c, b, x(n.p - t * 4), (corner ? 0.42 : climb ? 0.5 : calm ? 0.6 : 1) * touch(90 + n.p % 4));
  for (const n of starting(yows, t, 4)) yow(c, b, s >= 5 ? ch.v : [ch.v[2]], x(n.p - t * 4), n.l * e * 0.9, s >= 5 ? 1.25 : 0.9);

  // the tune: soft horn at first, then the full lead; harmonised where a section peaks
  for (const n of starting(lead, t, 4, up)) {
    const p = x(n.p - t * 4), l = n.l * e, long = (n.l > 2 ? 1 : 0.88) * touch(60 + n.p % 4), lag = late(60 + n.p % 4);
    sing(c, b, n.m, p + lag, l, long * (calm ? 0.72 : full ? 0.95 : 0.8), full && !calm && !slow, drop || full && (chorus && inSec >= 8 || inSec >= 12 && sec === 3), n.f);
    // the guitar takes the tune from streak 25: one, then a pair, then the octave above as well
    if (grow > 0 && !calm) {
      (grow > 1 ? twin : shred)(c, b, n.m - (n.m > 81 ? 12 : 0), p, l, (grow > 1 ? 1.05 : 0.85) * touch(60 + n.p % 4), n.m > 81 || n.f === undefined ? undefined : n.f);
      if (grow > 2 && n.m <= 74) shred(c, b, n.m + 12, p, l, 0.5, n.f === undefined ? undefined : n.f + 12);
    }
    if (drop || full && (duet || sec === 0 && (t >= 8 || again) || build)) brass(c, b, drop ? (chorus || halt || solo ? [n.m] : [under(n.m, ch), n.m]) : [under(n.m, ch)], p + late(70 + n.p % 4), l * 0.9, drop ? 0.9 : 0.66, 0.6);
  }
  // the second horn tune, and strings under it
  if (s >= 3 && !only && (!drop || chorus)) for (const n of starting(counter, t, 4, up)) brass(c, b, chorus && full ? [n.m, n.m - 12] : [n.m], x(n.p - t * 4) + late(75 + n.p % 4), n.l * e * 0.95, chorus ? (full ? 0.85 : 0.65) : 0.6, chorus ? 0.5 : 0.3);
  // the tune on top: high strings
  if (full) for (const n of starting(high, t, 4, up)) strings(c, b, [n.m], x(n.p - t * 4), n.l * e, 1.5, 0.75);
  if (only) return;
  if (calm || climb) strings(c, b, clear(tunes[tier], ch.v, t * 4, t * 4 + 4, up), at, 4 * e, calm ? 1.1 : 1 + 0.12 * (inSec - 12), calm ? 0.25 : 0.3 + 0.12 * (inSec - 12)); else if (s >= 5 && (chorus || build && !halt && !(drop && packed))) strings(c, b, clear(tunes[tier], ch.v.map((m) => m + 12), t * 4, t * 4 + 4, up), at, 4 * e, 1, 0.55);
  // a picked figure fills the quiet version, and the breakdown
  if (s < 5 || calm) for (let p = 0; p < 4; p++) pick(c, b, ch.v[[0, 1, 2, 1][p]], x(p) + late(80 + p), [0.9, 0.7, 0.85, 0.7][p] * touch(80 + p), p % 2 ? 0.4 : -0.4);
}
