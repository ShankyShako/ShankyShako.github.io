import type { Chord } from './band';
import { MIX, bassNote, brass, bus, chords, chug, clap, clear, guitar, hands, hiss, kick, lift, parse, pick, riser, sing, slide, snare, starting, strings, thump, tom, under } from './band';
import { loseTap, winTap } from './resultTune';

const LOOP = 64;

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
const tunes = [...lead, ...counter];

/* ---------- the scenes of a fight: which bars play. The place inside them always comes from the song's own count, except for the
   two after it, `win` and `lose`: tunes of their own (resultTune.ts), from the top ---------- */
export const SCENES = { vs: [0, 4], riff: [24, 8], low: [4, 4], theme: [8, 8], drone: [16, 2], roll: [18, 2], held: [20, 4], ko: [0, 4], end: [0, 4], win: [0, 8], lose: [0, 8] };
export type Scene = keyof typeof SCENES;
/* round 2 and round 3 on: new chords under the riff, then the theme in its place */
const ROUND_2 = chords('F Am/E Bb,F C,Am G D/F#,E Em,F E/G#,Am'), ROUND_3 = chords('Am,G/B F,G C,E/G# F Am,C/G F,C Am,C Em,E');
/* a Cred bar in the red: the last chorus, up a minor third, with a tune on top; his riff joins the held chords (but for the bar whose B would rub) */
const LAST = chords('Am,G/B F,G C,G/B F,Dm Am,Am/G Dm,C/E Am,C Em,E'), UP = 3;
const TOP = parse([...Array<string>(8).fill(''), '0:A5-4 4:B5-2 6:C6-2 8:B5-4 12:G5-4', '0:F5-4 4:G5-2 6:A5-2 8:B5-8', '0:C6-8 8:B5-2 10:G5-6', '0:A5-8 8:F5-2 10:G5-2 12:A5-2 14:C6-2',
  '0:A5-12 12:B5-2 14:C6-2', '0:A5-5 5:F5-3 8:G5-4 12:E5-4', '0:C6-6 6:B5-2 8:G5-8', '0:B5-8 8:G#5-4 12:B5-4'], 16);
const BELOW = parse([...Array<string>(20).fill(''), LEAD[0], '', LEAD[2], LEAD[3]], 16);
/** The chords of the VS screen, for the gym's bass to walk in on. */
export const vsChord = (k: number) => chordAt(((k % 8) + 8) % 8);

/* ---------- one tap ---------- */
/* his thumps, bar one and bar two */
const THUMP = [[0, 4, 7, 9, 10, 14], [0, 2, 4, 8, 11, 12, 14]];
/** One tap is eight sixteenths. Louder and wider from streak 5 and 10; the Drop Set is the last round. Without a `part` it plays the
    tune from top to bottom. With one it plays that scene: `since` counts the taps it has lasted, `ahead` is who has more Cred
    (1 the player, -1 the rival), `only` leaves just the rhythm or just the tune, for the bars between the gym and the meet. */
export type MeetPart = { scene: Scene; since: number; round: number; ahead: number; rush: boolean; won: boolean; hit?: boolean; only?: 'rhythm' | 'tune' };
/** The bars a scene really plays: from round 3, and in the rush, the theme takes over from the riff. */
export const playedAs = ({ scene, round, rush }: MeetPart): Scene => ((rush ? scene === 'riff' || scene === 'low' : round > 2 && scene === 'riff') ? 'theme' : scene);
export function meetTap(c: BaseAudioContext, out: AudioNode, at: number, k: number, streak: number, period: number, drop: boolean, part?: MeetPart) {
  if (part?.scene === 'ko') return knockout(c, out, at, part.since, period / 8000, part.won, part.rush ? UP : 0);
  if (part?.scene === 'win' || part?.scene === 'lose') return (part.scene === 'win' ? winTap : loseTap)(c, out, at, part.since, period, part.only);
  const { since = 0, round = 1, ahead = 0, rush = false, only } = part ?? {}, sung = part && playedAs(part);
  const [first, bars] = sung ? SCENES[sung] : [0, LOOP / 2], up = rush ? UP : 0, inScene = (n: number) => ((n % (bars * 2)) + bars * 2) % (bars * 2);
  const own = sung === 'theme' && (rush ? LAST : part?.scene === 'riff' && ROUND_3) || sung === 'riff' && round === 2 && ROUND_2, chord = (n: number): Chord => lift(own ? own(inScene(n)) : chordAt(first * 2 + inScene(n)), up);
  const b = bus(c, out), t = first * 2 + inScene(k), e = period / 8000, bar = t >> 1, half = t & 1, base = half * 8, sec = bar >> 3, ch = chord(k), next = chord(k + 1), s = drop || rush ? 99 : streak, full = s >= 10, x = (n: number) => at + (n - base) * e;
  const here = (n: number) => n >= base && n < base + 8, { late, touch } = hands(k);
  b.dl.delayTime.setValueAtTime(e * 3, at); b.dr.delayTime.setValueAtTime(e * 3, at);
  b.music.gain.setTargetAtTime(0.62, at, 0.003); b.music.gain.setTargetAtTime(1, at + 0.05, 0.045);
  const drone = bar === 16 || bar === 17, roll = bar === 18 || bar === 19, held = bar >= 20 && bar < 23, lows = starting(low, t, 8);
  // a held chord that comes in halfway through its bar plays the rest of it
  const ns = starting(lead, t, 8, up); if (part && held && half && !since && !ns.length) for (const n of starting(lead, t - 1, 8, up)) if (n.p + n.l > t * 8) ns.push({ p: t * 8, m: n.m, l: n.p + n.l - t * 8 });
  if (part?.hit) hiss(c, b, at, MIX.crash * 1.3, 0.4, 'highpass', 4200, 0.5, [b.drums, b.verb]);
  if (only === 'tune') { for (const n of ns) sing(c, b, n.m, x(n.p - bar * 16) + late(60 + n.p - bar * 16), n.l * e, 0.88, false, false, n.f); return; }

  // drums: his pattern on kick and floor tom, a snare to hold it to the floor
  if (!roll) for (const p of THUMP[bar & 1]) if (here(p) && !(drone && p > 0 && p < 10)) { const v = p === 0 ? 1 : p % 4 ? 0.62 : 0.8; if (p % 8 === 0 || !held) kick(c, b, x(p), v); if (s >= 3 && p % 4 && !held && !(rush && half && bar % 8 === 7)) thump(c, b, x(p), 0.42); }
  if (drone) for (const p of [0, 3, 8, 11]) if (here(p)) thump(c, b, x(p), p % 8 ? 0.6 : 0.85);
  if (held && s >= 3) for (const p of [6, 7, 8, 11, 14]) if (here(p)) thump(c, b, x(p), p < 8 ? 0.55 : 0.75);
  if (roll) { const n0 = part ? since : (bar - 18) * 2 + half, w = (n0 - half) * 8; if (!half) kick(c, b, at, 1); else kick(c, b, at, 0.7); // the machine-gun roll: one hit every sixteenth and a half
    for (let i = Math.ceil(n0 * 16 / 3); i < (part ? (n0 + 1) * 16 / 3 : 22); i++) { const p = i * 1.5 - w; if (!here(p)) continue; const up = Math.min(1, i / 22); snare(c, b, x(p), 0.25 + 0.6 * up, (i % 5) * 0.2); chug(c, b, ch.g, x(p), e * 1.3, 0.5 + 0.5 * up, s < 5); bassNote(c, b, ch.b, x(p), e * 1.3, 0.85, 0.5 + 0.4 * up, true); if (s >= 5) brass(c, b, [ch.v[0], ch.v[2]], x(p), e * 0.9, 0.35 + 0.6 * up, 0.3 + 0.6 * up); }
    if (s >= 5 && n0 < 4) riser(c, b, at, 8 * e, n0); }
  else if (!drone) { if (bar % 8 === 7 && half) { for (const [p, f, v] of [[8, 220, 0.8], [10, 220, 0.6], [11, 165, 0.9], [13, 165, 0.7], [14, 110, 1], [15, 110, 0.9]]) tom(c, b, x(p), f, v, (11 - p) * 0.1); snare(c, b, x(12), 1, 0.3); } else { snare(c, b, x(base + 4), 1, 0.1 + (t % 5) * 0.13); if (s >= 5 && (held || sec === 3)) clap(c, b, x(base + 4), 1); if (full && !held) snare(c, b, x(base + (half ? 1 : 7)), 0.15, 0.7); } if (s >= 5 && !held && bar % 2 && half) snare(c, b, x(15), 0.4, 0.5); }
  if (!roll) for (let p = 0; p < 8; p += drone ? 4 : full && (sec === 1 || held) ? 1 : 2) hiss(c, b, x(base + p), MIX.hat * touch(20 + p) * (p % 2 ? 0.38 : p % 4 ? 0.7 : 1), sec === 1 && p === 6 ? 0.075 : 0.02, 'highpass', 7600, 0.7, [b.drums], p * 0.17 + 0.05);
  if (!half && (bar % 8 === 0 || held || bar === 12 || bar === 28)) hiss(c, b, at, MIX.crash * (held ? 1.4 : 1.1), 0.4, 'highpass', 4200, 0.5, [b.drums, b.verb]);

  // bass and guitar: gallop under the riff, open under the theme, silent where the low line takes over
  if (!roll) {
    const busy = (p: number) => lows.some((n) => n.p - bar * 16 <= p && p < n.p - bar * 16 + n.l);
    for (const n of lows) { const p = n.p - bar * 16, deep = n.m > 55 ? 24 : n.m > 47 ? 12 : 0; bassNote(c, b, n.m - (deep || 12) + (n.m - deep < 28 ? 12 : 0) + up, x(p), n.l * e, 1, 0.9, n.l < 9 || full); if (n.l < 9 || full) chug(c, b, (n.m > 52 ? n.m - 12 : n.m) + up, x(p), n.l * e, 1); }
    const hits: [number, number, number, number][] = [];
    for (let p = 0; p < 8; p += 2) if (!busy(base + p)) { const m = p === 6 && next.b !== ch.b && Math.abs(next.b - ch.b) > 2 ? ch.b + (next.b > ch.b ? 2 : 0) : ch.b; bassNote(c, b, m, x(base + p), 2 * e, [1.05, 0.75, 0.9, 0.8][p >> 1], full ? 0.8 : 0.5);
      if (held || sec === 1) { if (p % 4 === 0) hits.push([p, 4, 1, held ? 1 : 0.85]); } else if (sec !== 2) hits.push([p, 1, p === 0 ? 1 : 0, p ? 0.8 : 1.1], [p + 1, 1, 0, 0.6]); }
    if (s >= 3 && hits.length && !only) guitar(c, b, ch.g, at, e, hits.map(([p, l, o, v]) => [p, l, o, v * touch(30 + p)]), full);
  }
  if (only) return;
  // low brass: his three hits
  for (const n of lows) { const p = n.p - bar * 16; brass(c, b, n.m > 47 ? [n.m + up, n.m - 12 + up] : [n.m + up, n.m + 12 + up], x(p) + late(50 + p), n.l * e * 0.86, n.l > 8 ? 0.7 : 1.3, n.l > 8 ? 0.3 : 0.9); if (p >= 8 && n.l < 4 && bar % 8 !== 7) tom(c, b, x(p), 82.4, 1, 0); }

  // held horns under the theme and the fanfare over the big chords; running strings where the low line leads
  if (s >= 3 && (ahead >= 0 || held)) for (const n of starting(counter, t, 8, up)) { const p = n.p - bar * 16; brass(c, b, held && full ? [n.m, n.m - 12] : [n.m], x(p) + late(75 + p), n.l * e * 0.93, held ? 1 : 0.62, held ? 0.75 : 0.3); }
  if ((bar >= 4 && bar < 8 || bar >= 28 && !(bar === 31 && half)) && !drop) for (let p = 0; p < 8; p++) pick(c, b, [ch.v[0], ch.v[1], ch.v[2], ch.v[1]][p % 4] + (p > 3 ? 12 : 0), x(base + p), [1, 0.6, 0.8, 0.6][p % 4] * 0.85 * touch(80 + p), p % 2 ? 0.55 : -0.55, true);
  if (drone) strings(c, b, ch.v, at, 8 * e, 0.7 + 0.25 * (part ? Math.min(since, 3) : t - 32), 0.1 + 0.15 * (part ? Math.min(since, 3) : t - 32));
  else if (held || s >= 5 && bar >= 12 && bar < 16) strings(c, b, clear(rush ? [...tunes, ...TOP] : tunes, ch.v.map((m) => m + 12), t * 8, t * 8 + 8, up), at, 8 * e, held ? 1 : 0.7, 0.5);
  if (rush) { for (const n of starting(TOP, t, 8, up)) strings(c, b, [n.m], x(n.p - bar * 16), n.l * e, 1.5, 0.75); for (const n of starting(BELOW, t, 8, up)) brass(c, b, [n.m - 12], x(n.p - bar * 16), n.l * e * 0.9, 0.9, 0.6); }
  // the tune: the player ahead has it in harmony with the horns, behind it the low brass drags it down an octave
  for (const n of ns) {
    const p = n.p - bar * 16, l = n.l * e, high = drop || rush || full && (sec === 3 || bar >= 12 && bar < 16), lag = late(60 + p);
    if (held) { brass(c, b, [...ch.v, ch.v[0] + 12], x(p), l, 1.25, 0.8); sing(c, b, n.m, x(p), l, 0.9, full, true); continue; }
    sing(c, b, n.m, x(p) + lag, l, (n.l > 3 ? 1 : 0.88) * touch(60 + p) * (full ? 0.95 : 0.8), full, high, n.f);
    if (ahead < 0) brass(c, b, [n.m - 12], x(p) + lag, l * 0.9, 0.85, 0.4);
    else if (s >= 5 && (sec === 0 || high || ahead > 0)) brass(c, b, [under(n.m, ch)], x(p) + lag, l * 0.85, 0.7, 0.6);
  }
  if (held && !half) hiss(c, b, at, 0.05, 0.6, 'bandpass', 1800, 0.8, [b.music]);
}

/** A knockout, three taps: the climb F G A, his three low hits, one blow. Major when the player won, minor when not. Then just the kick. */
function knockout(c: BaseAudioContext, out: AudioNode, at: number, since: number, e: number, won: boolean, up: number) {
  const b = bus(c, out), third = won ? 1 : 0, x = (p: number) => at + p * e;
  const blow = (p: number, v: number) => { kick(c, b, x(p), v); snare(c, b, x(p), v, 0.3); thump(c, b, x(p), v); };
  b.music.gain.setTargetAtTime(1, at, 0.03);
  if (since === 0) for (const [p, m, l, v] of [[0, 53, 3, [57, 60, 65]], [3, 55, 3, [59, 62, 67]], [6, 57, 9, [60 + third, 64, 69]]] as [number, number, number, number[]][]) {
    blow(p, 1); bassNote(c, b, m - 24 + up, x(p), l * e, 1, 0.9, true); chug(c, b, m - 12 + up, x(p), l * e, 1); brass(c, b, v.map((n) => n + up), x(p), l * e * 0.9, 1.2, 0.9); sing(c, b, m + 24 + up, x(p), l * e, 1, true, true);
  } else if (since === 1) for (const [p, m, l] of [[0, 57, 3], [3, 60 + third, 3], [6, 57, 2]]) {
    blow(p, 0.9); bassNote(c, b, m - 24 + up, x(p), l * e, 1, 0.9, true); chug(c, b, 45 + up, x(p), l * e, 1); brass(c, b, [m + up, m - 12 + up], x(p), l * e * 0.86, 1.3, 0.9);
  } else if (since === 2) {
    blow(0, 1.1); bassNote(c, b, 33 + up, at, 8 * e, 1, 0.8); chug(c, b, 45 + up, at, 8 * e, 1); brass(c, b, [57, 60 + third, 64, 69].map((n) => n + up), at, 8 * e, 1.3, 0.8);
  } else kick(c, b, at, 0.8);
  if (since === 0 || since === 2) hiss(c, b, at, MIX.crash * 1.5, 0.6, 'highpass', 4200, 0.5, [b.drums, b.verb]);
}
