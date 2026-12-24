import { MIX, bassNote, brass, bus, chords, chug, clap, clear, guitar, hands, hiss, kick, parse, pick, riser, sing, slide, snare, starting, strings, thump, tom, under } from './band';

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

/* ---------- one tap ---------- */
/* his thumps, bar one and bar two */
const THUMP = [[0, 4, 7, 9, 10, 14], [0, 2, 4, 8, 11, 12, 14]];
/** One tap is eight sixteenths. Louder and wider from streak 5 and 10; the Drop Set is the last round. */
export function meetTap(c: BaseAudioContext, out: AudioNode, at: number, k: number, streak: number, period: number, drop: boolean) {
  const b = bus(c, out), t = ((k % LOOP) + LOOP) % LOOP, e = period / 8000, bar = t >> 1, half = t & 1, base = half * 8, sec = bar >> 3, ch = chordAt(t), next = chordAt(t + 1), s = drop ? 99 : streak, full = s >= 10, x = (n: number) => at + (n - base) * e;
  const here = (n: number) => n >= base && n < base + 8, { late, touch } = hands(k);
  b.dl.delayTime.setValueAtTime(e * 3, at); b.dr.delayTime.setValueAtTime(e * 3, at);
  b.music.gain.setTargetAtTime(0.62, at, 0.003); b.music.gain.setTargetAtTime(1, at + 0.05, 0.045);
  const drone = bar === 16 || bar === 17, roll = bar === 18 || bar === 19, held = bar >= 20 && bar < 23, ns = starting(lead, t, 8), lows = starting(low, t, 8);

  // drums: his pattern on kick and floor tom, a snare to hold it to the floor
  if (!roll) for (const p of THUMP[bar & 1]) if (here(p) && !(drone && p > 0 && p < 10)) { const v = p === 0 ? 1 : p % 4 ? 0.62 : 0.8; if (p % 8 === 0 || !held) kick(c, b, x(p), v); if (s >= 3 && p % 4 && !held) thump(c, b, x(p), 0.42); }
  if (drone) for (const p of [0, 3, 8, 11]) if (here(p)) thump(c, b, x(p), p % 8 ? 0.6 : 0.85);
  if (held && s >= 3) for (const p of [6, 7, 8, 11, 14]) if (here(p)) thump(c, b, x(p), p < 8 ? 0.55 : 0.75);
  if (roll) { const w = (bar - 18) * 16; if (!half) kick(c, b, at, 1); else kick(c, b, at, 0.7); // the machine-gun roll: one hit every sixteenth and a half
    for (let i = 0; i < 22; i++) { const p = i * 1.5 - w; if (!here(p)) continue; const up = i / 22; snare(c, b, x(p), 0.25 + 0.6 * up, (i % 5) * 0.2); chug(c, b, ch.g, x(p), e * 1.3, 0.5 + 0.5 * up, s < 5); bassNote(c, b, ch.b, x(p), e * 1.3, 0.85, 0.5 + 0.4 * up, true); if (s >= 5) brass(c, b, [ch.v[0], ch.v[2]], x(p), e * 0.9, 0.35 + 0.6 * up, 0.3 + 0.6 * up); }
    if (s >= 5) riser(c, b, at, 8 * e, (bar - 18) * 2 + half); }
  else if (!drone) { if (bar % 8 === 7 && half) { for (const [p, f, v] of [[8, 220, 0.8], [10, 220, 0.6], [11, 165, 0.9], [13, 165, 0.7], [14, 110, 1], [15, 110, 0.9]]) tom(c, b, x(p), f, v, (11 - p) * 0.1); snare(c, b, x(12), 1, 0.3); } else { snare(c, b, x(base + 4), 1, 0.1 + (t % 5) * 0.13); if (s >= 5 && (held || sec === 3)) clap(c, b, x(base + 4), 1); if (full && !held) snare(c, b, x(base + (half ? 1 : 7)), 0.15, 0.7); } if (s >= 5 && !held && bar % 2 && half) snare(c, b, x(15), 0.4, 0.5); }
  if (!roll) for (let p = 0; p < 8; p += drone ? 4 : full && (sec === 1 || held) ? 1 : 2) hiss(c, b, x(base + p), MIX.hat * touch(20 + p) * (p % 2 ? 0.38 : p % 4 ? 0.7 : 1), sec === 1 && p === 6 ? 0.075 : 0.02, 'highpass', 7600, 0.7, [b.drums], p * 0.17 + 0.05);
  if (!half && (bar % 8 === 0 || held || bar === 12 || bar === 28)) hiss(c, b, at, MIX.crash * (held ? 1.4 : 1.1), 0.4, 'highpass', 4200, 0.5, [b.drums, b.verb]);

  // bass and guitar: gallop under the riff, open under the theme, silent where the low line takes over
  if (!roll) {
    const busy = (p: number) => lows.some((n) => n.p - bar * 16 <= p && p < n.p - bar * 16 + n.l);
    for (const n of lows) { const p = n.p - bar * 16, deep = n.m > 55 ? 24 : n.m > 47 ? 12 : 0; bassNote(c, b, n.m - (deep || 12) + (n.m - deep < 28 ? 12 : 0), x(p), n.l * e, 1, 0.9, n.l < 9 || full); if (n.l < 9 || full) chug(c, b, n.m > 52 ? n.m - 12 : n.m, x(p), n.l * e, 1); }
    const hits: [number, number, number, number][] = [];
    for (let p = 0; p < 8; p += 2) if (!busy(base + p)) { const m = p === 6 && next.b !== ch.b && Math.abs(next.b - ch.b) > 2 ? ch.b + (next.b > ch.b ? 2 : 0) : ch.b; bassNote(c, b, m, x(base + p), 2 * e, [1.05, 0.75, 0.9, 0.8][p >> 1], full ? 0.8 : 0.5);
      if (held || sec === 1) { if (p % 4 === 0) hits.push([p, 4, 1, held ? 1 : 0.85]); } else if (sec !== 2) hits.push([p, 1, p === 0 ? 1 : 0, p ? 0.8 : 1.1], [p + 1, 1, 0, 0.6]); }
    if (s >= 3 && hits.length) guitar(c, b, ch.g, at, e, hits.map(([p, l, o, v]) => [p, l, o, v * touch(30 + p)]), full);
  }
  // low brass: his three hits
  for (const n of lows) { const p = n.p - bar * 16; brass(c, b, n.m > 47 ? [n.m, n.m - 12] : [n.m, n.m + 12], x(p) + late(50 + p), n.l * e * 0.86, n.l > 8 ? 0.7 : 1.3, n.l > 8 ? 0.3 : 0.9); if (p >= 8 && n.l < 4 && bar % 8 !== 7) tom(c, b, x(p), 82.4, 1, 0); }

  // held horns under the theme and the fanfare over the big chords; running strings where the low line leads
  if (s >= 3) for (const n of starting(counter, t, 8)) { const p = n.p - bar * 16; brass(c, b, held && full ? [n.m, n.m - 12] : [n.m], x(p) + late(75 + p), n.l * e * 0.93, held ? 1 : 0.62, held ? 0.75 : 0.3); }
  if ((bar >= 4 && bar < 8 || bar >= 28 && !(bar === 31 && half)) && !drop) for (let p = 0; p < 8; p++) pick(c, b, [ch.v[0], ch.v[1], ch.v[2], ch.v[1]][p % 4] + (p > 3 ? 12 : 0), x(base + p), [1, 0.6, 0.8, 0.6][p % 4] * 0.85 * touch(80 + p), p % 2 ? 0.55 : -0.55, true);
  if (drone) strings(c, b, ch.v, at, 8 * e, 0.7 + 0.25 * (t - 32), 0.1 + 0.15 * (t - 32));
  else if (held || s >= 5 && bar >= 12 && bar < 16) strings(c, b, clear(tunes, ch.v.map((m) => m + 12), t * 8, t * 8 + 8), at, 8 * e, held ? 1 : 0.7, 0.5);
  // the tune
  for (const n of ns) {
    const p = n.p - bar * 16, l = n.l * e, up = drop || full && (sec === 3 || bar >= 12 && bar < 16), lag = late(60 + p);
    if (held) { brass(c, b, [...ch.v, ch.v[0] + 12], x(p), l, 1.25, 0.8); sing(c, b, n.m, x(p), l, 0.9, full, true); continue; }
    sing(c, b, n.m, x(p) + lag, l, (n.l > 3 ? 1 : 0.88) * touch(60 + p) * (full ? 0.95 : 0.8), full, up, n.f);
    if (s >= 5 && (sec === 0 || up)) brass(c, b, [under(n.m, ch)], x(p) + lag, l * 0.85, 0.7, 0.6);
  }
  if (held && !half) hiss(c, b, at, 0.05, 0.6, 'bandpass', 1800, 0.8, [b.music]);
}
