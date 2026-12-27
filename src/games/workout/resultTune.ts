/* The tunes under the picture after a meet, both made from the meet tune's own hook (meetTune.ts).
   Won, a victory lap: two bars of fanfare, then the hook in major with horns, claps and open guitars, softer from the second time round.
   Lost, the same hook at half speed in minor: one string line whose long notes go limp and whose short ones only sag a pinch, over a picked guitar. From
   the second time round a trombone has it and sags further. They start at their own beginning: `since` counts the taps. */
import { MIX, bassNote, brass, bus, chords, chug, clap, droop, hands, hiss, kick, parse, pick, sing, slide, snare, starting, thump, tom, under } from './band';

/* ---------- won ---------- */
const FANFARE = 4;                                                    // taps before the lap begins
const LAP = slide(parse(['0:A4-2 3:A4-2 6:A4-3 10:G4-1 11:C5-2 13:D5-3', '0:A4-1 1:B4-2 3:C5-7 12:C5-2 14:D5-2', '0:D5-3 4:D5-1 6:D5-4 11:A4-2 14:A4-2', '2:G4-2 4:G4-6 12:G4-2 14:B4-2',
  '0:E5-6 7:E5-1 9:D5-4 13:B4-3', '1:A4-5 6:G4-3 10:B4-2 13:D5-3', '0:E5-6 7:E5-2 10:B4-1 12:D5-2 14:E5-2', '0:E5-3 4:F5-4 8:C5-7'], 16));
const lapChord = chords('F C G,F C C,G F,G C/E,G F,C');
/* the fanfare: C, held; then F and G, and up into the lap */
const CALL: [number, number, number[], number][] = [[0, 9, [60, 64, 67, 72], 36], [10, 2, [60, 64, 67], 36], [12, 2, [62, 67, 71], 31], [14, 2, [64, 67, 72], 36], [16, 6, [65, 69, 72, 77], 29], [22, 2, [65, 69, 72], 29], [24, 7, [67, 71, 74, 79], 31]];

export function winTap(c: BaseAudioContext, out: AudioNode, at: number, since: number, period: number, only?: 'rhythm' | 'tune') {
  const b = bus(c, out), e = period / 8000, x = (p: number) => at + p * e;
  b.dl.delayTime.setValueAtTime(e * 3, at); b.dr.delayTime.setValueAtTime(e * 3, at); b.music.gain.setTargetAtTime(1, at, 0.03);
  if (since < FANFARE) {
    for (const [p0, l, v, root] of CALL) {
      const p = p0 - since * 8; if (p < 0 || p > 7) continue;
      const big = l > 5; kick(c, b, x(p), big ? 1.1 : 0.7); snare(c, b, x(p), big ? 0.9 : 0.5, 0.2); bassNote(c, b, root, x(p), l * e, 1, 0.8);
      if (only) continue;
      if (big) { thump(c, b, x(p), 0.9); hiss(c, b, x(p), MIX.crash * 1.4, 0.6, 'highpass', 4200, 0.5, [b.drums, b.verb]); }
      chug(c, b, root + 12, x(p), l * e, 0.9); brass(c, b, v, x(p), l * e * 0.92, 1.3, 0.9); sing(c, b, v[v.length - 1], x(p), l * e, 1, true, big);
    }
    if (since === 3) for (const [p, f, v] of [[4, 220, 0.7], [5, 220, 0.6], [6, 165, 0.8], [7, 110, 1]]) tom(c, b, x(p), f, v, 0);
    return;
  }
  const n = since - FANFARE, pass = Math.floor(n / 16), t = n % 16, bar = t >> 1, half = t & 1, base = half * 8, q = pass ? 0.5 : 1, ch = lapChord(t), { late, touch } = hands(since);
  // drums: a stomp on one and three, claps on two and four, and a fill at the end
  kick(c, b, at, q); if (half) kick(c, b, x(3), 0.6 * q); if (!half && bar % 2) kick(c, b, x(6), 0.5 * q);
  snare(c, b, x(4), 0.85 * q, 0.2); clap(c, b, x(4), q); if (bar === 7 && half) for (const [p, f, v] of [[5, 220, 0.6], [6, 165, 0.7], [7, 110, 0.9]]) tom(c, b, x(p), f, v * q, 0);
  for (let p = 0; p < 8; p += 2) hiss(c, b, x(p), MIX.hat * q * touch(20 + p) * (p % 4 ? 0.6 : 0.9), 0.02, 'highpass', 7600, 0.7, [b.drums], p * 0.17);
  if (!half && bar % 4 === 0 && !(pass && bar)) hiss(c, b, at, MIX.crash * q, 0.4, 'highpass', 4200, 0.5, [b.drums, b.verb]);
  for (const [p, l] of [[0, 3], [3, 3], [6, 2]]) bassNote(c, b, ch.b, x(p), l * e, 0.9 * q, 0.6);
  if (only) return;
  // open guitars, stabs off the beat, the hook in harmony
  chug(c, b, ch.g, at, 5 * e, 0.6 * q); chug(c, b, ch.g, x(6), 2 * e, 0.45 * q);
  if (!pass) brass(c, b, ch.v, x(6), e * 1.6, 0.6, 0.5);
  for (const m of starting(LAP, t, 8)) {
    const p = m.p - bar * 16 - base, s = at + p * e + late(60 + p), l = m.l * e;
    sing(c, b, m.m, s, l, (m.l > 3 ? 1 : 0.9) * q, !pass, !pass && m.l > 3, m.f); brass(c, b, [under(m.m, ch)], s, l * 0.9, 0.8 * q, 0.5);
  }
}

/* ---------- lost ---------- */
/* the hook at half speed: two bars for each of his */
const LIMP = parse(['0:A4-4 6:A4-4 12:A4-7', '4:G4-2 6:C5-4 10:D5-6', '0:A4-2 2:B4-4 6:C5-13', '', '0:D5-6 8:D5-3 12:D5-9', '6:A4-5 12:A4-4', '4:G4-3 8:G4-8', '0:E4-13'], 16);
const limpChord = chords('Am F,G F C/E Dm Dm,F Em E');

export function loseTap(c: BaseAudioContext, out: AudioNode, at: number, since: number, period: number, only?: 'rhythm' | 'tune') {
  const b = bus(c, out), e = period / 8000, pass = Math.floor(since / 16), t = since % 16, ch = limpChord(t), { late, touch } = hands(since), low = pass % 2;
  b.music.gain.setTargetAtTime(1, at, 0.03);
  bassNote(c, b, ch.b, at, 7 * e, 0.4, 0.15);
  if (only) return;
  // the picked guitar drags a little more on every note
  for (let i = 0; i < 4; i++) pick(c, b, [ch.v[0], ch.v[2], ch.v[1], ch.v[2]][i], at + i * 2 * e + late(80 + i) * (1 + i), (i ? 0.45 : 0.65) * touch(80 + i), i % 2 ? 0.3 : -0.3);
  for (const m of starting(LIMP, t, 8)) {
    const last = m.p >= 7 * 16, long = m.l > 5, fall = last ? 800 : m.l > 9 ? 450 : long ? 350 : 30;
    droop(c, b, low ? 'moan' : 'sob', m.m - (low ? 12 : 0), at + (m.p - t * 8) * e + late(60 + m.p), m.l * e, 1, fall * (low && long && !last ? 1.5 : 1));
  }
}
