import type { Chord } from './band';
import { MIX, bassNote, boom, brass, bus, chords, chug, clap, clear, guitar, hands, hiss, kick, lift, parse, riser, shred, sing, slide, snare, starting, strings, thump, tom, twin, under } from './band';
import { loseTap, winTap } from './resultTune';

/* ---------- the score: <sixteenth in bar>:<note><octave>-<length>, one string per bar ---------- */
const LEAD = [
  '0:A4-2 3:A4-2 6:A4-3 10:G4-1 11:C5-2 13:D5-3', '0:A4-1 1:B4-2 3:C5-4', '0:D5-3 4:D5-1 6:D5-4 11:A4-2 14:A4-2', '2:G4-2 4:G4-3',
  '', '', '', '',
  '0:E5-6 7:E5-1 9:D5-4 13:B4-3', '1:A4-5 6:G4-3 10:B4-2 13:D4-3', '0:E5-6 7:E5-2 10:B4-1 12:D5-2 14:E5-2', '0:E5-3 4:F5-4 8:C5-7',
  '0:C5-3 4:E5-2 6:E5-2 9:E5-2 11:E5-2 13:C5-1 15:F5-1', '0:F5-3 3:D5-2 5:A4-5 10:G4-2 13:C5-3', '0:E5-3 4:E5-1 6:E5-2 8:C5-2 11:D5-2 13:E5-3', '0:E5-8',
  '', '', '', '', '0:E5-15', '0:C5-15', '0:B4-15', '0:G4-7',
  '0:A4-2 3:A4-2 6:A4-3 10:G4-1 11:C5-2 13:D5-3', '0:A4-1 1:B4-2 3:C5-4', '0:D5-3 4:D5-1 6:D5-4 11:A4-2 14:A4-2', '2:G4-2 4:G4-3',
  '0:B4-3 4:C5-1 6:B4-2 8:A4-2 10:D5-2 12:D5-4', '0:A4-2 3:G4-2 5:D4-3 8:E4-4 13:B4-3', '0:B4-2 3:B4-2 5:G4-2 8:A4-5 13:A4-3', '2:E4-5',
];
/* held horns: under the theme, then a fanfare in the space the three big chords leave */
const COUNTER = [...Array<string>(8).fill(''),
  '0:A4-8 8:G4-8', '0:C5-8 8:D5-8', '0:C5-8 8:G4-8', '0:A4-8 8:A4-4 12:G4-2 14:A4-2',
  '0:A4-14', '0:F4-10 10:E4-6', '0:A4-8 8:G4-8', '0:G4-7 8:G#4-8',
  '', '', '', '', '6:A4-1 7:A4-1 8:C5-3 11:D5-3 14:E5-2', '6:F4-1 7:F4-1 8:A4-3 11:G4-3 14:A4-2', '6:G4-1 7:G4-1 8:B4-3 11:D5-3 14:B4-2', '',
  '', '', '', '', '0:G4-8 8:B4-8', '0:C5-6', '0:G4-8 8:C5-8', ''];
/* low brass and guitar in unison: the three hits that end his phrases, and the falling figure after them */
const LOW = [
  '', '8:A3-3 11:C4-3 14:A3-2', '', '8:A3-1 9:A3-1 10:C4-3 14:A3-2',
  '0:E4-3 3:D4-3 6:A3-3 12:C4-2 14:C4-2', '0:D4-3 3:B3-3 6:G3-3 12:B3-2 14:B3-2', '0:G4-5 6:E4-3 10:E4-2 12:F4-3 15:G4-1', '0:G4-7 8:E3-3 11:G3-3 14:E3-2',
  '', '', '', '', '', '', '', '8:E3-3 11:G#3-3 14:B3-2',
  '0:A2-10 10:A3-2 12:C4-2 15:A3-1', '0:A2-10 10:A3-2 12:C4-2 15:A3-1', '', '', '', '', '', '8:E3-3 11:G#3-3 14:B3-2',
  '', '8:A3-3 11:C4-3 14:A3-2', '', '8:A3-1 9:A3-1 10:C4-3 14:A3-2', '', '', '', '8:A3-3 11:C4-3 14:A3-2',
];
const chordAt = chords('Am Am Dm G,Am Am G C C,Em Am,G F,G Am,G F Am Dm,C Am,C Em,E Am F/A F G,E/G# Am F G Em,E Am Am Dm G,Am G Am,E Em,F E,Am');
const lead = slide(parse(LEAD, 16)), low = parse(LOW, 16), counter = parse(COUNTER, 16);

/* ---------- the fight as one song ----------
   It starts at the top and only ever goes forward, a whole phrase at a time (`conductor` in song.ts): his riff, then an answer that says who is
   winning, then his riff again. The scene never moves it: it only changes how the bar it is in gets played. */
/** Four bars each, by their first bar: the riff, its own second half (level), the falling low figure (the rival ahead), the long theme (the player
    ahead). `turn` is the one bar that lifts the song into the red. */
export const PHRASES = { riff: 0, answer: 28, low: 4, theme: 8, turn: 0 };
export type Phrase = keyof typeof PHRASES;
export const tapsIn = (p: Phrase) => (p === 'turn' ? 2 : 8);
export const answerTo = (p: Phrase, ahead: number): Phrase => (p !== 'riff' ? 'riff' : ahead > 0 ? 'theme' : ahead < 0 ? 'low' : 'answer');
/** How the band plays: `throw` all of it, `pick` tight and muted, `lift` winding up, `grind` straining, `judged` big chords, `outcome` letting go.
    `ko`, `win` and `lose` are endings with bars of their own. */
export const SCENES = ['vs', 'throw', 'pick', 'lift', 'grind', 'judged', 'outcome', 'ko', 'end', 'win', 'lose'] as const;
export type Scene = (typeof SCENES)[number];
/* in the red: up a minor third, with new chords and a tune on top of the theme */
const UP = 3, LAST = chords('Am,G/B F,G C,G/B F,Dm');
const TOP = parse([...Array<string>(8).fill(''), '0:A5-4 4:B5-2 6:C6-2 8:B5-4 12:G5-4', '0:F5-4 4:G5-2 6:A5-2 8:B5-8', '0:C6-8 8:B5-2 10:G5-6', '0:A5-8 8:F5-2 10:G5-2 12:A5-2 14:C6-2'], 16);
const TURN = parse(['8:E4-2 10:F#4-2 12:G#4-2 14:B4-2'], 16), DOMINANT = chords('E');

/* how hard the band plays, by the round, the last one in the red */
const POWER = [0.86, 0.91, 0.96, 1.01, 1.08];

/* ---------- one tap ---------- */
/* his thumps, bar one and bar two: the beat of the whole fight, whatever happens in it */
const THUMP = [[0, 4, 7, 9, 10, 14], [0, 2, 4, 8, 11, 12, 14]];
/** Where the song is (`phrase`, and `pos`, the tap in it) and how it is played: `since` counts the taps the scene has lasted, `ahead` is who has
    more Cred (1 the player, -1 the rival), `only` leaves just the rhythm or just the tune, for the bars between the gym and the meet. */
export type MeetPart = { phrase: Phrase; pos: number; scene: Scene; since: number; round: number; ahead: number; rush: boolean; won: boolean; hit?: boolean; only?: 'rhythm' | 'tune' };
/** The fight is on: the gym stops dead on one blow, then nothing but a drum far off, then toms run into the riff. `part`: 0 the blow, 1 the run,
    2 both in one tap, when the bar is half over. */
export function bell(c: BaseAudioContext, out: AudioNode, at: number, period: number, part: 0 | 1 | 2) {
  const b = bus(c, out), e = period / 8000;
  // the gym's streak had these up or down
  for (const n of [b.music, b.drums, b.bass]) n.gain.setTargetAtTime(1, at, 0.01);
  if (part !== 1) { kick(c, b, at, 1.3); thump(c, b, at, 1.2); tom(c, b, at, 110, 1.2, 0); hiss(c, b, at, MIX.crash * 1.4, 0.4, 'highpass', 4200, 0.5, [b.drums, b.verb]); }
  if (part === 0) { for (const p of [4, 6]) thump(c, b, at + p * e, 0.45); return; }
  if (part === 1) riser(c, b, at, 8 * e, 3);
  // the last sixteenth is left empty
  for (const [p, f] of [[1, 220], [2, 220], [3, 165], [4, 165], [5, 110], [6, 110]]) if (part === 1 || p > 2) { tom(c, b, at + p * e, f, 0.5 + 0.12 * p, (4 - p) * 0.15); if (p > 2) snare(c, b, at + p * e, 0.35 + 0.1 * p, 0.1, true); }
}
/** One tap is eight sixteenths, half a bar. `s` is how full the band is: it grows with the rounds. */
export function meetTap(c: BaseAudioContext, out: AudioNode, at: number, k: number, s: number, period: number, part: MeetPart) {
  const { phrase, pos, scene, since, round, ahead, rush, only, won } = part, e = period / 8000;
  if (scene === 'ko') return knockout(c, out, at, since, e, won, rush ? UP : 0);
  if (scene === 'win' || scene === 'lose') return (scene === 'win' ? winTap : loseTap)(c, out, at, since, period, only);
  const turn = phrase === 'turn', up = rush || turn ? UP : 0, t = PHRASES[phrase] * 2 + pos, bar = t >> 1, half = t & 1, base = half * 8, close = !turn && pos === 7;
  const chord = (n: number): Chord => lift(turn ? DOMINANT(0) : rush && phrase === 'theme' ? LAST(n) : chordAt(t - pos + n), up), ch = chord(pos), next = close || turn ? ch : chord(pos + 1);
  const b = bus(c, out), x = (p: number) => at + (p - base) * e, { late, touch } = hands(k);
  const lifting = scene === 'lift', picking = scene === 'pick', grind = scene === 'grind' || turn, judged = scene === 'judged' && !turn, calm = scene === 'end', full = !calm;
  const open = full && !picking && !lifting && !grind && (phrase === 'theme' || judged || scene === 'outcome' || rush || round > 2);
  /* how far the fight has built, 0 to 3 by the round, 4 in the red. The synths, a voice per wave, only get louder */
  const g = calm || only ? 0 : rush ? 4 : Math.min(round, 4) - 1, grow = b.rack ? g : 0, drive = calm || only ? 1 : POWER[g];
  const fresh = scene === 'throw' && !since && round > 1 && !turn && !!b.rack, fill = !!b.rack && scene === 'outcome' && since === 1 && !close && !turn;
  const line = turn ? starting(TURN, half, 8, up) : starting(lead, t, 8, up), lows = turn ? [] : starting(low, t, 8), at16 = (n: { p: number }) => n.p - (turn ? 0 : bar * 16);
  b.dl.delayTime.setValueAtTime(e * 3, at); b.dr.delayTime.setValueAtTime(e * 3, at);
  for (const p of [0, 4]) { b.music.gain.setTargetAtTime(0.42, at + p * e, 0.003); b.music.gain.setTargetAtTime(drive, at + p * e + 0.06, 0.04); }
  // the way in from the gym: the guitar has the riff at once, over a roll that throws the band in on the next bar
  if (only === 'tune') {
    for (const n of line) { twin(c, b, n.m, x(at16(n)), n.l * e, 1.15, n.f); }
    for (let p = 0; p < 8; p += 2) bassNote(c, b, ch.b, at + p * e, 2 * e, p ? 0.85 : 1.05, 0.8, true);
    // the whole band is in on the first hit: chords wide open, kick on every beat, crash
    guitar(c, b, ch.g, at, e, half ? [[0, 2, 1, 3], [2, 2, 1, 2.6], [4, 4, 1, 3.2]] : [[0, 3, 1, 3.2], [3, 3, 1, 3], [6, 2, 1, 3]], true);
    for (const p of half ? [0, 2, 4, 6] : [0, 3, 4, 6]) kick(c, b, at + p * e, p ? 0.8 : 1);
    snare(c, b, at + 4 * e, 1.15, 0.1); clap(c, b, at + 4 * e, 0.9); if (!half && pos < 2) { boom(c, b, at, 1.3, 0.9); tom(c, b, at, 110, 1.2, 0); }
    if (!half) { thump(c, b, at, 1); hiss(c, b, at, MIX.crash * 1.5, 0.5, 'highpass', 4200, 0.5, [b.drums, b.verb]); }
    if (half) for (let p = 5; p < 8; p++) { snare(c, b, at + p * e, 0.6 + 0.12 * (p - 5), p * 0.2, true); tom(c, b, at + p * e, [220, 165, 110][p - 5], 1, 0.3 - 0.1 * p); }
    return;
  }

  // drums: his pattern on top of four on the floor, and a snare on two and four, from the first bar to the last
  const weight = calm ? 0.8 : drive, double = grow > 3 && !picking && !lifting && !grind;
  for (let p = base; p < base + 8; p++) if (picking && !turn ? p === base : lifting && !turn && since < 2 ? p % (since ? 4 : 8) === 0 : THUMP[bar & 1].includes(p) || p % 4 === 0 || g > 2 && p % 2 === 0 && !picking) { const v = (p === 0 ? 1 : p % 4 ? 0.62 : 0.8) * weight; kick(c, b, x(p), v); if (full && p % 8 === 0) thump(c, b, x(p), 0.5); }
  // in the red the snare goes double time, which no round does
  if (double) for (const p of [2, 6]) snare(c, b, x(base + p), 1.05 * weight, 0.1 + p * 0.1);
  else if (!picking || turn || half) snare(c, b, x(base + 4), calm ? 0.8 : 1.15 * weight, 0.1 + (t % 5) * 0.13);
  if (full && !picking && !grind && (g > 0 || judged)) for (const p of double ? [2, 6] : [4]) clap(c, b, x(base + p), 0.9 * weight);
  if (lifting && !turn && !close) for (const p of since < 1 ? [6] : since < 2 ? [2, 6] : [0, 2, 6]) snare(c, b, x(base + p), Math.min(0.8, 0.3 + 0.1 * (since + p / 8)), p * 0.2, true);
  if (grind) { const from = turn ? half * 4 : since * 2; for (let p = 0; p < 8; p++) if (p !== 4) snare(c, b, x(base + p), Math.min(0.9, 0.3 + 0.06 * (from + p / 2)) * (p % 2 ? 0.7 : 1), (p % 5) * 0.2, true); if (turn || since < 4) riser(c, b, at, 8 * e, turn ? half + 2 : since); }
  else if (close) for (const [p, f, v] of [[12, 220, 0.7], [13, 220, 0.55], [14, 165, 0.8], [15, 110, 0.95]]) tom(c, b, x(p), f, v * (calm ? 0.6 : 1.2), (13 - p) * 0.15);
  for (let p = 0; p < 8; p += grind ? 4 : full && !close && g > 0 ? 1 : 2) hiss(c, b, x(base + p), MIX.hat * touch(20 + p) * (p % 2 ? 0.38 : p % 4 ? 0.7 : 1), 0.02, 'highpass', 7600, 0.7, [b.drums], p * 0.17 + 0.05);
  if (part.hit || pos % 4 === 0 && !turn && full || !since && (judged || scene === 'outcome' || scene === 'vs')) hiss(c, b, at, MIX.crash * (part.hit || judged ? 1.35 : 1.1), 0.4, 'highpass', 4200, 0.5, [b.drums, b.verb]);

  // from the fourth round an open cymbal rides the beat
  if (grow > 2 && !picking && !lifting && !grind) for (const p of [0, 4]) hiss(c, b, x(base + p), MIX.crash * 0.55, 0.4, 'highpass', 4200, 0.5, [b.drums, b.verb], 0.2);
  // a new round comes in on a blow, over a run of drums that gets longer every round
  if (fresh) { boom(c, b, at, 0.9 + 0.12 * g, 0.9); tom(c, b, at, 110, 1.1, 0); hiss(c, b, at, MIX.crash * (1.2 + 0.12 * g), 0.5, 'highpass', 4200, 0.5, [b.drums, b.verb]); }
  if (fill) for (let p = 6 - Math.min(g, 3) * 2; p < 8; p++) { tom(c, b, x(base + p), [220, 220, 220, 165, 165, 165, 110, 110][p], 0.6 + 0.07 * p, 0.3 - 0.08 * p); if (g > 1 && p > 3) snare(c, b, x(base + p), 0.3 + 0.08 * p, p * 0.1, true); }

  // his three low hits are the whole band's: drums land on them with the brass
  if (full && phrase === 'riff' && !grind && !close && !rush && !lifting && !judged) for (const n of lows) if (n.l > 1) { const p = at16(n); if (p % 8 !== 4) snare(c, b, x(p), 0.8, 0.2); tom(c, b, x(p), 110, 1, 0); }

  // bass and guitar: a muted gallop that kicks off every half bar, wide-open eighths when the song lets go, silent where the low brass takes over
  const busy = (p: number) => lows.some((n) => at16(n) <= p && p < at16(n) + n.l), hits: [number, number, number, number][] = [];
  for (const n of lows) { const deep = n.m > 55 ? 24 : n.m > 47 ? 12 : 0; bassNote(c, b, n.m - (deep || 12) + (n.m - deep < 28 ? 12 : 0) + up, x(at16(n)), n.l * e, weight, 0.9, true); if (full) chug(c, b, (n.m > 52 ? n.m - 12 : n.m) + up, x(at16(n)), n.l * e, 1.3); }
  for (let p = 0; p < 8; p += 2) if (!busy(base + p)) {
    const m = p === 6 && next.b !== ch.b && Math.abs(next.b - ch.b) > 2 ? ch.b + (next.b > ch.b ? 2 : 0) : ch.b; bassNote(c, b, m, x(base + p), 2 * e, [1.05, 0.75, 0.9, 0.8][p >> 1] * weight, full ? 0.8 : 0.5, full);
    if (picking && !turn) { if (!p) hits.push([0, 8, 1, 3.2]); }
    else if (open) hits.push([p, 2, 1, p % 4 ? 2.6 : 3.2]);
    else hits.push([p, 1, p === 0 && !picking && !lifting ? 1 : 0, (p ? 2 : 2.6) * (lifting ? Math.min(1.1, 0.7 + 0.1 * since) : 1)], [p + 1, 1, 0, 1.6]);
  }
  if (full && hits.length && !only) guitar(c, b, ch.g, at, e, hits.map(([p, l, o, v]) => [p, l, o, v * touch(30 + p)]), full);
  if (only) return;

  // his low hits, and the falling figure when it leads. The guitar plays that one too, two octaves up
  for (const n of lows) brass(c, b, n.m > 47 ? [n.m + up, n.m - 12 + up] : [n.m + up, n.m + 12 + up], x(at16(n)) + late(50 + at16(n)), n.l * e * 0.86, calm ? 0.95 : 1.3, calm ? 0.45 : 0.9);
  if (grow > 2 && !picking) for (const n of lows) if (n.m > 47) brass(c, b, [n.m - 12 + (n.m > 59 ? 0 : up)], x(at16(n)), n.l * e * 0.86, 1, 0.9);
  if (full && phrase === 'low') for (const n of lows) shred(c, b, n.m + 12 + up, x(at16(n)), n.l * e, 1);
  // what fills in round the tune: strings that swell through a lift, chords for the judges, horns under the theme
  const free = (ms: number[]) => clear([...lead, ...low, ...(rush ? TOP : [])], ms, t * 8, t * 8 + 8, up), top = rush && phrase === 'theme';
  if (lifting) strings(c, b, free(ch.v), at, 8 * e, Math.min(1, 0.6 + 0.12 * since), Math.min(0.6, 0.15 + 0.12 * since));
  else if (!grind && !calm && !picking && !top && !(judged && close) && (judged || scene === 'outcome' || rush || phrase === 'theme')) strings(c, b, free(ch.v.map((m) => m + 12)), at, 8 * e, judged ? 0.95 : 0.65, 0.5);
  if (judged) brass(c, b, free(ch.v), at, 7 * e, 0.95, 0.65);
  if (turn) brass(c, b, ch.v, at, 7 * e, half ? 1.1 : 0.8, half ? 0.8 : 0.45);
  if (top) for (const n of starting(TOP, t, 8, up)) strings(c, b, [n.m], x(at16(n)), n.l * e, 1.4, 0.75);
  if (phrase === 'theme' && !rush && !judged && !calm && !lifting && !picking) for (const n of starting(counter, t, 8, up)) brass(c, b, [n.m], x(at16(n)) + late(75 + at16(n)), n.l * e * 0.93, 0.62, 0.3);
  // the tune: distorted guitar and trumpet as one, and the guitar screams an octave up when it's big. Ahead it gets a harmony, behind it drags an octave below
  const loud = calm ? 0.7 : 0.85;
  for (const n of line) {
    const p = at16(n), l = n.l * e, lag = late(60 + p);
    if (phrase !== 'riff' || calm || grow > 0 && !picking) sing(c, b, n.m, x(p) + lag, l, (n.l > 3 ? 1 : 0.9) * touch(60 + p) * loud, true, false, n.f);
    if (full) (phrase === 'riff' ? twin : shred)(c, b, n.m, x(p), l, 1.15 * touch(60 + p), n.f);
    if (!rush && grow > 1 && !lifting && !picking && !grind) shred(c, b, n.m + 12, x(p), l, 0.35 + 0.12 * (grow - 1), n.f === undefined ? undefined : n.f + 12);
    if (rush && !lifting && !picking) shred(c, b, n.m + 12, x(p), l, 0.6, n.f === undefined ? undefined : n.f + 12);
    if (ahead < 0 && full && !picking && !grind) brass(c, b, [n.m - 12], x(p) + lag, l * 0.9, 0.85, 0.4);
    else if (full && !picking && !grind && (ahead > 0 || s >= 15)) brass(c, b, [under(n.m, ch)], x(p) + lag, l * 0.85, 0.7, 0.6);
  }
}

/** A knockout, three taps: the climb F G A, his three low hits, one blow. Major when the player won, minor when not. Then just the kick. */
function knockout(c: BaseAudioContext, out: AudioNode, at: number, since: number, e: number, won: boolean, up: number) {
  const b = bus(c, out), third = won ? 1 : 0, x = (p: number) => at + p * e;
  const blow = (p: number, v: number) => { kick(c, b, x(p), v); snare(c, b, x(p), v, 0.3); thump(c, b, x(p), v); };
  b.music.gain.setTargetAtTime(1, at, 0.03);
  if (since === 0) for (const [p, m, l, v] of [[0, 53, 3, [57, 60, 65]], [3, 55, 3, [59, 62, 67]], [6, 57, 9, [60 + third, 64, 69]]] as [number, number, number, number[]][]) {
    blow(p, 1); bassNote(c, b, m - 24 + up, x(p), l * e, 1, 0.9, true); chug(c, b, m - 12 + up, x(p), l * e, 1); shred(c, b, m + 12 + up, x(p), l * e, 1.2); brass(c, b, v.map((n) => n + up), x(p), l * e * 0.9, 1.2, 0.9); sing(c, b, m + 24 + up, x(p), l * e, 1, true, true);
  } else if (since === 1) for (const [p, m, l] of [[0, 57, 1], [1, 60 + third, 1], [2, 57, 0.7]]) {
    blow(p, 0.9); bassNote(c, b, m - 24 + up, x(p), l * e, 1, 0.9, true); chug(c, b, 45 + up, x(p), l * e, 1); brass(c, b, [m + up, m - 12 + up], x(p), l * e * 0.86, 1.3, 0.9);
  } else if (since === 2) {
    // five sixteenths of nothing, then everyone, and it rings
    boom(c, b, at, 1.6, 1.6);    blow(0, 1.5); clap(c, b, at, 1.2); tom(c, b, at, 110, 1.4, -0.2); tom(c, b, at, 165, 1.2, 0.2); bassNote(c, b, 33 + up, at, 15 * e, 1.1, 0.8); chug(c, b, 45 + up, at, 15 * e, 1.5);
    brass(c, b, [57, 60 + third, 64, 69].map((n) => n + up), at, 12 * e, 1.6, 0.8); shred(c, b, 69 + up, at, 14 * e, 1.3); shred(c, b, 81 + up, at, 14 * e, 0.8, 76 + up); strings(c, b, [64, 69, 72 + third].map((n) => n + up), at, 14 * e, 1.2, 0.7);
  } else kick(c, b, at, 0.8);
  if (since === 0 || since === 2) hiss(c, b, at, MIX.crash * (since ? 2 : 1.5), 0.6, 'highpass', 4200, 0.5, [b.drums, b.verb]);
}
