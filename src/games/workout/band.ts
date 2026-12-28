/* The band: every instrument, the mixing desk and the score reader, shared by the gym tune (gymTune.ts) and the meet
   tune (meetTune.ts). The synths live here; the sampled instruments (sampler.ts) take over the same calls once they are loaded.
   Shared nodes are made once per output and set of instruments, and dropped by release(). */
import { amp, chain, curve, filt, pan } from './nodes';
import * as smp from './sampler';
import type { Kit, Rack, Solo } from './sampler';

export type Note = { p: number; m: number; l: number; f?: number };
export type Chord = { b: number; g: number; v: number[] };
export type Bus = { music: GainNode; drums: GainNode; bass: GainNode; sub: GainNode; gl: GainNode; gr: GainNode; lead: GainNode; band: GainNode; wet: GainNode; to: Record<Gate, AudioNode>; verb: GainNode; echo: GainNode; dl: DelayNode; dr: DelayNode; noise?: AudioBuffer; /** Set when the samples play. */ rack?: Rack };

/** The inputs everyone but the drums and the bass plays into, so the band can fall out at once (fallOut). */
const GATES = ['band', 'wet', 'gl', 'gr', 'lead'] as const;
type Gate = (typeof GATES)[number];

export const MIX = { kick: 1.25, snare: 0.92, hat: 0.33, crash: 0.33, tom: 0.75, bass: 0.52, gtr: 0.42, brass: 0.7, lead: 0.62, arp: 0.42 };

export const CH: Record<string, Chord> = {
  Am: { b: 33, g: 45, v: [57, 60, 64] }, F: { b: 29, g: 41, v: [57, 60, 65] }, G: { b: 31, g: 43, v: [55, 59, 62] },
  Em: { b: 28, g: 40, v: [55, 59, 64] }, C: { b: 36, g: 48, v: [55, 60, 64] }, Dm: { b: 38, g: 50, v: [57, 62, 65] },
  'G/B': { b: 35, g: 43, v: [55, 59, 62] }, 'Em/G': { b: 31, g: 40, v: [55, 59, 64] }, 'C/E': { b: 28, g: 48, v: [55, 60, 64] },
  E: { b: 28, g: 40, v: [56, 59, 64] }, 'E/G#': { b: 32, g: 40, v: [56, 59, 64] }, 'C/G': { b: 31, g: 48, v: [55, 60, 64] }, 'Am/G': { b: 31, g: 45, v: [57, 60, 64] }, 'F/A': { b: 33, g: 41, v: [57, 60, 65] },
  // the later verses, choruses and the bridge
  Am7: { b: 33, g: 45, v: [55, 60, 64] }, Dm7: { b: 38, g: 50, v: [57, 60, 65] }, Em7: { b: 28, g: 40, v: [55, 59, 62] }, E7: { b: 28, g: 40, v: [56, 59, 62] }, E7sus4: { b: 28, g: 40, v: [57, 59, 62] }, Gsus4: { b: 31, g: 43, v: [55, 60, 62] },
  'G/F': { b: 29, g: 43, v: [55, 59, 62] }, 'D/F#': { b: 30, g: 50, v: [57, 62, 66] }, 'D7/F#': { b: 30, g: 50, v: [57, 60, 66] }, 'Am/C': { b: 36, g: 45, v: [57, 60, 64] }, 'Am/E': { b: 28, g: 45, v: [57, 60, 64] },
  Ab: { b: 32, g: 44, v: [56, 60, 63] }, Eb: { b: 39, g: 51, v: [55, 58, 63] }, 'Eb/G': { b: 31, g: 51, v: [55, 58, 63] }, Bb: { b: 34, g: 46, v: [58, 62, 65] }, 'Bb/D': { b: 38, g: 46, v: [58, 62, 65] },
};
/** The same chord `up` semitones higher. */
export const lift = (c: Chord, up: number): Chord => (up ? { b: c.b + up, g: c.g + up, v: c.v.map((m) => m + up) } : c);

const SEMI: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** Reads a score: one string per bar, each note <step in bar>[:]<note><octave>-<length in steps>. No note name: a hit. */
export const parse = (bars: string[], steps: number): Note[] => bars.flatMap((s, bar) => s.split(' ').filter(Boolean).map((w) => {
  const [, p, name, oct, l] = /^(\d+):?([A-G]#?)?(\d)?-(\d+)$/.exec(w)!;
  return { p: bar * steps + Number(p), m: name ? 12 * (Number(oct) + 1) + SEMI[name[0]] + (name[1] === '#' ? 1 : 0) : 0, l: Number(l) };
}));
/** The notes that start in tap `t`, at `n` steps a tap, `up` semitones higher. */
export const starting = (ns: Note[], t: number, n: number, up = 0) => { const now = ns.filter((x) => x.p >= t * n && x.p < t * n + n); return up ? now.map((x) => ({ ...x, m: x.m + up, f: x.f === undefined ? undefined : x.f + up })) : now; };
/** Chords by half bar, from "Am C,G F": a comma splits a bar in two. */
export const chords = (bars: string) => { const all = bars.split(' ').flatMap((x) => { const h = x.split(','); return [CH[h[0]], CH[h[h.length - 1]]]; }); return (t: number): Chord => all[((t % all.length) + all.length) % all.length]; };
/** A note that follows straight on from the last one slides in from it, the way a voice does. */
export const slide = (ns: Note[]) => { ns.forEach((n, i) => { const q = ns[i - 1]; if (q && q.p + q.l >= n.p && q.m !== n.m && Math.abs(q.m - n.m) <= 5) n.f = q.m; }); return ns; };
/** Chord tones for the strings, minus any that would rub against the tune or the horns. */
export const clear = (tunes: Note[], ms: number[], from: number, to: number, up = 0) => { const near = tunes.filter((n) => n.p < to && n.p + n.l > from); return ms.filter((m) => !near.some((n) => Math.abs(n.m + up - m) === 1 || Math.abs(n.m + up - 12 - m) === 1)); };
/** Hands, not a grid: a little late, a little louder or softer, different for every note and every pass. */
export const hands = (k: number) => {
  const wob = (n: number) => { const v = Math.sin(k * 12.9898 + n * 78.233) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };
  return { late: (n: number) => 0.005 + 0.005 * wob(n), touch: (n: number) => 1 + 0.09 * wob(n + 0.5) };
};
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);

/* ---------- shared nodes, once per output ---------- */
type Desk = { kit: Kit; solo: Solo; fight: boolean; all: Partial<Record<Kit, Bus>> };
const desks = new WeakMap<AudioNode, Desk>();
const deskOf = (out: AudioNode) => { let d = desks.get(out); if (!d) desks.set(out, d = { kit: 'synth', solo: 'lead', fight: false, all: {} }); return d; };
/** Who plays what is written from here on: a set of instruments, and in console90s the one with the tune. A set that isn't loaded is the synths. */
export function seat(out: AudioNode, kit: Kit, solo: Solo = 'lead', fight = false) { const d = deskOf(out); d.kit = smp.ready(kit) ? kit : 'synth'; d.solo = solo; d.fight = fight; }

export function bus(c: BaseAudioContext, out: AudioNode): Bus {
  const desk = deskOf(out), { kit } = desk, had = desk.all[kit];
  if (had) { const r = had.rack; if (r) { r.solo = desk.solo; if (r.fight !== desk.fight) { r.fight = desk.fight; r.strips.clear(); } } return had; }
  if (kit !== 'synth') { const s = smp.sampledBus(c, out, kit); s.rack!.solo = desk.solo; s.rack!.fight = desk.fight; return desk.all[kit] = s; }
  let seed = 20591; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647) * 2 - 1; };
  const noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const nd = noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = rnd();
  // master: straight up to 0.6, then a soft knee
  const pre = amp(c, 0.36), clip = c.createWaveShaper(), post = amp(c, 1 / 0.36);
  clip.curve = curve((x) => { const a = Math.abs(x); return a < 0.6 ? x : Math.sign(x) * (0.6 + 0.3 * Math.tanh((a - 0.6) / 0.3)); });
  chain(pre, clip, post, out);
  const music = amp(c, 1), drums = amp(c, 1); chain(music, filt(c, 'peaking', 850, 0.55, -3), filt(c, 'highshelf', 2200, 0.7, 8), amp(c, 1.05), pre); drums.connect(pre);
  // room
  const verb = amp(c, 1), conv = c.createConvolver(), len = Math.floor(c.sampleRate * 1.3), ir = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < len; i++) { const x = i / len; lp += (rnd() - lp) * (0.75 - 0.55 * x); d[i] = lp * (1 - x) ** 2 * Math.exp(-4 * x) * Math.min(1, i / 300); } }
  conv.buffer = ir; chain(verb, filt(c, 'highpass', 280), conv, amp(c, 0.8), music);
  // dotted-eighth echo, left then right
  const echo = amp(c, 1), dl = c.createDelay(1), dr = c.createDelay(1), fb = amp(c, 0.3), soft = filt(c, 'lowpass', 2400);
  dl.delayTime.value = dr.delayTime.value = 0.375;
  chain(echo, soft, dl, pan(c, -0.7), music); chain(dl, dr, pan(c, 0.7), music); chain(dr, fb, dl);
  // bass: mono, warm drive
  const bass = amp(c, 1.5), bs = c.createWaveShaper(); bs.curve = curve((x) => Math.tanh(1.7 * x)); chain(bass, bs, filt(c, 'lowpass', 2600), filt(c, 'highpass', 38), amp(c, MIX.bass), music);
  // two guitar amps, hard left and right
  const rig = (side: number, body: number) => {
    const g = amp(c, 0.5), ws = c.createWaveShaper(); ws.oversample = '2x'; ws.curve = curve((x) => Math.tanh(9 * x + 0.25) - Math.tanh(0.25));
    chain(g, ws, filt(c, 'highpass', 105), filt(c, 'peaking', body, 0.9, 4), filt(c, 'peaking', 260, 0.8, 2), filt(c, 'lowpass', 4600, 0.7), filt(c, 'lowpass', 5600), amp(c, MIX.gtr), pan(c, side), music); return [g, ws] as const;
  };
  // lead: a little drive so it sings
  const ld = amp(c, 0.55), ls = c.createWaveShaper(); ls.oversample = '2x'; ls.curve = curve((x) => Math.tanh(1.7 * x));
  const lo = amp(c, MIX.lead); chain(ld, ls, filt(c, 'highpass', 160), filt(c, 'peaking', 480, 0.7, 2.5), filt(c, 'peaking', 2900, 0.9, -1), filt(c, 'lowpass', 5400), lo, music); lo.connect(echo); chain(lo, amp(c, 0.45), verb);
  const [gl, rl] = rig(-0.95, 1500), [gr, rr] = rig(0.95, 2100), band = amp(c, 1), wet = amp(c, 1); band.connect(music); wet.connect(verb);
  const b: Bus = { music, drums, bass, sub: amp(c, 0.35), gl, gr, lead: ld, band, wet, to: { band: music, wet: verb, gl: rl, gr: rr, lead: ls }, verb, echo: amp(c, 0.22), dl, dr, noise };
  b.sub.connect(music); lo.disconnect(echo); chain(lo, b.echo, echo);
  return desk.all.synth = b;
}

/* ---------- instruments ---------- */
function osc(c: BaseAudioContext, type: OscillatorType, f: number, t: number, end: number, to: AudioNode, det = 0) {
  const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = det; o.connect(to); o.start(t); o.stop(end); return o;
}
/** attack to pk, settle to pk*sus with time constant d, let go at `end` with time constant r */
function env(p: AudioParam, t: number, a: number, pk: number, d: number, sus: number, end: number, r: number) {
  p.setValueAtTime(0, t); p.linearRampToValueAtTime(pk, t + a); p.setTargetAtTime(pk * sus, t + a, d); p.setTargetAtTime(0, Math.max(end, t + a + 0.005), r);
}
export function hiss(c: BaseAudioContext, b: Bus, t: number, v: number, dec: number, type: BiquadFilterType, f: number, q: number, to: AudioNode[], off = 0) {
  if (b.rack) return smp.hiss(c, b, t, v, dec, f, to[0]);
  const s = c.createBufferSource(); s.buffer = b.noise!; const g = c.createGain(); g.gain.setValueAtTime(v, t); g.gain.setTargetAtTime(0, t, dec);
  chain(s, filt(c, type, f, q), g); for (const n of to) g.connect(n); s.start(t, off); s.stop(t + dec * 6);
}
export function kick(c: BaseAudioContext, b: Bus, t: number, v: number) {
  if (b.rack) return smp.kick(c, b, t, v);
  const g = c.createGain(), o = osc(c, 'sine', 220, t, t + 0.36, g); g.connect(b.drums);
  o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(74, t + 0.035); o.frequency.exponentialRampToValueAtTime(50, t + 0.16);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * MIX.kick, t + 0.002); g.gain.setTargetAtTime(v * MIX.kick * 0.55, t + 0.02, 0.05); g.gain.setTargetAtTime(0, t + 0.13, 0.045);
  hiss(c, b, t, v * 1.05, 0.006, 'bandpass', 3400, 0.7, [b.drums]);
}
/** `soft` leaves out the stick's click, for rolls. */
export function snare(c: BaseAudioContext, b: Bus, t: number, v: number, off: number, soft = false) {
  if (b.rack) return smp.snare(c, b, t, v);
  const send = amp(c, 0.35); send.connect(b.verb); v *= MIX.snare;
  hiss(c, b, t, v * 0.95, 0.055, 'highpass', 1900, 0.6, [b.drums, send], off); hiss(c, b, t, v * 0.9, 0.028, 'bandpass', 950, 0.8, [b.drums], off + 0.5); if (!soft) hiss(c, b, t, v * 0.8, 0.005, 'bandpass', 3000, 0.6, [b.drums], off + 0.8);
  const g = c.createGain(), o = osc(c, 'triangle', 220, t, t + 0.2, g); g.connect(b.drums); o.frequency.setValueAtTime(330, t); o.frequency.exponentialRampToValueAtTime(185, t + 0.03);
  g.gain.setValueAtTime(v * 1.0, t); g.gain.setTargetAtTime(0, t + 0.01, 0.035);
}
export function tom(c: BaseAudioContext, b: Bus, t: number, f: number, v: number, side: number) {
  if (b.rack) return smp.tom(c, b, t, f, v);
  const g = c.createGain(), p = pan(c, side), o = osc(c, 'sine', f, t, t + 0.4, g); chain(g, p, b.drums); g.connect(b.verb);
  o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.6, t + 0.15);
  g.gain.setValueAtTime(v * MIX.tom, t); g.gain.setTargetAtTime(0, t + 0.03, 0.065); hiss(c, b, t, v * 0.22, 0.012, 'bandpass', 1800, 0.8, [p]);
}
/** `thin` leaves out the octave above, for when the guitar is already playing it. */
export function bassNote(c: BaseAudioContext, b: Bus, m: number, t: number, len: number, v: number, bright: number, thin = false) {
  if (b.rack) return smp.bassNote(c, b, m, t, len, v);
  const f = filt(c, 'lowpass', 300, 2.2), g = c.createGain(), end = t + len * 0.86; chain(f, g, b.bass);
  f.frequency.setValueAtTime(260 + 900 * bright * v, t); f.frequency.setTargetAtTime(230 + 260 * bright, t + 0.01, 0.07);
  env(g.gain, t, 0.006, 0.5 * v, 0.16, 0.72, end, 0.012);
  osc(c, 'sawtooth', hz(m), t, end + 0.07, f); if (!thin) { const o = amp(c, 0.32); o.connect(f); osc(c, 'square', hz(m + 12), t, end + 0.07, o, 5); }
  const sg = c.createGain(); sg.connect(b.sub); env(sg.gain, t, 0.008, 0.42 * v, 0.2, 0.8, end, 0.015); osc(c, 'sine', hz(m), t, end + 0.08, sg);
}
/** One chord per tap on each amp; the gate and pick filter play the rhythm. hits: [eighth, length, open?, level] */
export function guitar(c: BaseAudioContext, b: Bus, root: number, t: number, e: number, hits: [number, number, number, number][], big: boolean) {
  if (b.rack) return smp.guitar(c, b, root, t, e, hits, big);
  for (const [to, det, side] of [[b.gl, -7, 0], [b.gr, 6, 1]] as [GainNode, number, number][]) {
    const f = filt(c, 'lowpass', 500, 0.9), g = amp(c, 0), last = hits[hits.length - 1], stop = t + (last[0] + last[1]) * e + 0.05; chain(f, g, to);
    for (const [p, l, open, v] of hits) {
      const s = t + p * e + side * 0.004, end = s + l * e * (open ? 0.93 : 0.8);
      f.frequency.setValueAtTime(open ? 3800 : 1300, s); f.frequency.setTargetAtTime(open ? 2000 : 380, s, open ? 0.15 : 0.03);
      g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(v * (open ? 0.5 : 0.42), s + 0.003); g.gain.setTargetAtTime(open ? v * 0.32 : 0.015, s + 0.01, open ? 0.2 : 0.045); g.gain.setTargetAtTime(0, end, 0.006);
    }
    for (const m of big ? [root, root + 7, root + 12] : [root, root + 7]) osc(c, 'sawtooth', hz(m), t, stop, f, det + (m - root) * 0.3);
  }
}
/** One power chord on both amps, for the unison riff */
export function chug(c: BaseAudioContext, b: Bus, root: number, t: number, len: number, v: number, octave = true) {
  if (b.rack) return smp.chug(c, b, root, t, len, v, octave);
  for (const [to, det, late] of [[b.gl, -7, 0], [b.gr, 6, 0.005]] as [GainNode, number, number][]) {
    const f = filt(c, 'lowpass', 500, 0.9), g = c.createGain(), s = t + late, end = s + len * 0.88; chain(f, g, to);
    f.frequency.setValueAtTime(4000, s); f.frequency.setTargetAtTime(1700, s, 0.12); env(g.gain, s, 0.003, v * 0.5, 0.15, 0.65, end, 0.007);
    for (const m of octave ? [root, root + 7, root + 12] : [root, root + 7]) osc(c, 'sawtooth', hz(m), s, end + 0.05, f, det);
  }
}
export function riser(c: BaseAudioContext, b: Bus, t: number, len: number, n: number) {
  if (b.rack) return smp.riser(c, b, t, len, n);
  const s = c.createBufferSource(), f = filt(c, 'bandpass', 600, 1.2), g = c.createGain(), at = (i: number) => 0.02 + 0.045 * i; s.buffer = b.noise!; s.loop = true; chain(s, f, g, b.band);
  f.frequency.setValueAtTime(700 * 1.75 ** n, t); f.frequency.exponentialRampToValueAtTime(700 * 1.75 ** (n + 1), t + len);
  g.gain.setValueAtTime(at(n), t); g.gain.linearRampToValueAtTime(at(n + 1), t + len); s.start(t, n * 0.3); s.stop(t + len);
}
/** Section brass: one detuned saw per note on each side, filter opens a moment after the attack */
export function brass(c: BaseAudioContext, b: Bus, ms: number[], t: number, len: number, v: number, bright: number) {
  if (b.rack) return smp.brass(c, b, ms, t, len, v, bright);
  const end = t + len, sum = amp(c, MIX.brass * v / Math.sqrt(ms.length)), send = amp(c, 0.4); sum.connect(b.band); chain(sum, send, b.wet);
  for (const s of [-1, 1]) {
    const f = filt(c, 'lowpass', 500, 1.1), g = c.createGain(); chain(f, g, pan(c, s * 0.4), sum);
    f.frequency.setValueAtTime(420, t); f.frequency.linearRampToValueAtTime(850 + 2700 * bright, t + 0.045); f.frequency.setTargetAtTime(700 + 1500 * bright, t + 0.05, 0.12);
    env(g.gain, t, 0.022, 0.8, 0.09, 0.7, end, 0.026);
    for (const m of ms) { const o = osc(c, 'sawtooth', hz(m), t, end + 0.13, f, s * 8); o.detune.setValueAtTime(s * 8 - 35, t); o.detune.linearRampToValueAtTime(s * 8, t + 0.04); }
  }
}
export function sing(c: BaseAudioContext, b: Bus, m: number, t: number, len: number, v: number, full: boolean, up: boolean, from?: number) {
  if (b.rack) return smp.sing(c, b, m, t, len, v, full, up, from);
  const f = filt(c, 'lowpass', 800, 1.3), g = c.createGain(), end = t + len * 0.94, stop = end + 0.12, os: OscillatorNode[] = []; chain(f, g, b.lead);
  const top = full ? (up ? 3300 : 3700) : 2400; f.frequency.setValueAtTime(top * 0.45, t); f.frequency.linearRampToValueAtTime(top, t + 0.03); f.frequency.setTargetAtTime(top * 0.6, t + 0.05, 0.2);
  env(g.gain, t, full ? 0.012 : 0.02, v, 0.2, 0.74, end, 0.024);
  const add = (type: OscillatorType, n: number, lv: number, det: number) => { const a = amp(c, lv); a.connect(f); os.push(osc(c, type, hz(n), t, stop, a, det)); };
  add('sawtooth', m, 0.36, -6); add(full ? 'sawtooth' : 'triangle', m, full ? 0.36 : 0.5, 6);
  if (full) add('square', m - 12, 0.22, 0); if (up) add('triangle', m + 12, 0.3, 3);
  if (from !== undefined) for (const o of os) { const d0 = o.detune.value; o.detune.setValueAtTime(d0 + (from - m) * 100, t); o.detune.linearRampToValueAtTime(d0, t + 0.045); }
  else if (len > 0.3) for (const o of os) { const d0 = o.detune.value; o.detune.setValueAtTime(d0 - 70, t); o.detune.linearRampToValueAtTime(d0, t + 0.055); }
  if (len > 0.5) { const d = c.createGain(); d.gain.setValueAtTime(0, t + 0.18); d.gain.linearRampToValueAtTime(17, t + 0.5); osc(c, 'sine', 5.6, t, stop, d); for (const o of os) d.connect(o.detune); }
}
/** The lead doubled, a take a side, as records do it. */
export function twin(c: BaseAudioContext, b: Bus, m: number, t: number, len: number, v: number, from?: number) {
  if (b.rack) return smp.twin(c, b, m, t, len, v, from);
  shred(c, b, m, t, len, v, from); sing(c, b, m, t, len, 0.9, true, false, from);
}
/** The fight's lead: a distorted guitar on the tune, sliding in from the last note. */
export function shred(c: BaseAudioContext, b: Bus, m: number, t: number, len: number, v: number, from?: number) {
  if (b.rack) return smp.shred(c, b, m, t, len, v, from);
  const g = c.createGain(), end = t + len * 0.96, o = osc(c, 'sawtooth', hz(m), t, end + 0.1, g, -9); g.connect(b.lead); env(g.gain, t, 0.004, v * 0.8, 0.3, 0.85, end, 0.02);
  if (from !== undefined) { o.detune.setValueAtTime((from - m) * 100, t); o.detune.linearRampToValueAtTime(-9, t + 0.04); }
}
export function pick(c: BaseAudioContext, b: Bus, m: number, t: number, v: number, side: number, short = false) {
  if (b.rack) return smp.pick(c, b, m, t, v);
  const f = filt(c, 'lowpass', 3400, 1), g = c.createGain(), p = pan(c, side); chain(f, g, p, b.band); chain(p, amp(c, 0.3), b.wet);
  f.frequency.setValueAtTime(3800, t); f.frequency.setTargetAtTime(800, t, short ? 0.05 : 0.07); env(g.gain, t, 0.003, v * MIX.arp, short ? 0.07 : 0.11, 0, t + (short ? 0.16 : 0.3), 0.03); osc(c, 'sawtooth', hz(m), t, t + (short ? 0.26 : 0.38), f);
}
/** "Yow": the section falls off the note, the filter closing like a mouth. The long one swells first. */
export function yow(c: BaseAudioContext, b: Bus, ms: number[], t: number, len: number, v: number) {
  if (b.rack) return smp.yow(c, b, ms, t, len, v);
  const f = filt(c, 'lowpass', 500, 3), g = c.createGain(), end = t + len, long = len > 0.8, turn = long ? t + len * 0.62 : t + 0.07; chain(f, g, b.band); chain(g, amp(c, 0.4), b.wet);
  f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(3000, t + (long ? 0.25 : 0.05)); f.frequency.setValueAtTime(3000, turn); f.frequency.exponentialRampToValueAtTime(480, end);
  env(g.gain, t, 0.015, v * MIX.brass / Math.sqrt(ms.length), 0.2, 0.8, end - 0.03, 0.03);
  for (const m of ms) for (const d of [-9, 9]) { const o = osc(c, 'sawtooth', hz(m), t, end + 0.12, f, d); o.detune.setValueAtTime(d, turn); o.detune.linearRampToValueAtTime(d - (long ? 900 : 500), end); }
}
/** A note that goes limp: held, then sagging `fall` cents by its end. `sob` is a string, `moan` a trombone. */
export function droop(c: BaseAudioContext, b: Bus, who: 'sob' | 'moan', m: number, t: number, len: number, v: number, fall: number) {
  if (b.rack) return smp.droop(c, b, who, m, t, len, v, fall);
  const f = filt(c, 'lowpass', who === 'sob' ? 2200 : 1300, 0.8), g = c.createGain(), end = t + len; chain(f, g, b.band); chain(g, amp(c, 0.5), b.wet);
  env(g.gain, t, Math.min(0.08, len * 0.3), v * 0.32, 0.3, 0.85, end, 0.05);
  for (const d of [-7, 7]) osc(c, 'sawtooth', hz(m), t, end + 0.2, f, d).detune.setValueCurveAtTime(Float32Array.from({ length: 48 }, (_, i) => d - fall * smp.sag(i / 47)), t, len);
}
/** A soft pluck that only fades: one wave with all its overtones dying together, no wobble. The same with or without the samples.
    `fade`: how fast, 1 is 38 dB a second. `top` closes it, `fall` sags it like a limp note. */
const PLUCK = [0, -4, -14, -19, -27, -18, -30, -26, -30];              // overtones, dB
const plucks = new WeakMap<BaseAudioContext, PeriodicWave>();
export function pluck(c: BaseAudioContext, b: Bus, m: number, t: number, len: number, v: number, { side = 0, fade = 1, top = 0, fall = 0 } = {}) {
  let w = plucks.get(c); if (!w) plucks.set(c, w = c.createPeriodicWave(new Float32Array(PLUCK.length + 1), Float32Array.from([0, ...PLUCK.map((d) => 10 ** (d / 20))]), { disableNormalization: true }));
  const o = c.createOscillator(), g = c.createGain(), end = t + len; o.setPeriodicWave(w); o.frequency.value = hz(m);
  if (top) chain(o, filt(c, 'lowpass', top), g); else o.connect(g);
  chain(g, pan(c, side), b.band); env(g.gain, t, 0.006, v, 0.229 / fade, 0, end, 0.02);
  if (fall) o.detune.setValueCurveAtTime(Float32Array.from({ length: 48 }, (_, i) => -fall * smp.sag(i / 47)), t, len);
  o.start(t); o.stop(end + 0.12);
}
/** his thump: a gloved hit on something heavy */
export function boom(c: BaseAudioContext, b: Bus, t: number, v: number, len: number) { if (b.rack) smp.boom(c, b, t, v, len); else thump(c, b, t, v); }
export function thump(c: BaseAudioContext, b: Bus, t: number, v: number) {
  if (b.rack) return smp.thump(c, b, t, v);
  const g = c.createGain(), o = osc(c, 'sine', 150, t, t + 0.42, g); g.connect(b.drums); chain(g, amp(c, 0.25), b.verb);
  o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(62, t + 0.05); o.frequency.exponentialRampToValueAtTime(46, t + 0.3);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * 0.95, t + 0.003); g.gain.setTargetAtTime(0, t + 0.06, 0.07);
  hiss(c, b, t, v * 0.8, 0.022, 'lowpass', 520, 0.8, [b.drums], 0.3); hiss(c, b, t, v * 0.3, 0.012, 'bandpass', 1300, 0.9, [b.drums, b.verb], 0.9);
}
export function clap(c: BaseAudioContext, b: Bus, t: number, v: number) {
  if (b.rack) return smp.clap(c, b, t, v);
  for (const [d, l] of [[0, 0.5], [0.011, 0.6], [0.024, 1]]) hiss(c, b, t + d, v * l * 0.42, d > 0.02 ? 0.06 : 0.006, 'bandpass', 1500, 0.9, [b.drums, b.verb], d * 40);
}
/** soft held strings, two players a note, wide */
export function strings(c: BaseAudioContext, b: Bus, ms: number[], t: number, len: number, v: number, bright = 0.4) {
  if (b.rack) return smp.strings(c, b, ms, t, len, v);
  const end = t + len;
  for (const s of [-1, 1]) {
    const f = filt(c, 'lowpass', 700 + 2200 * bright, 0.6), g = c.createGain(), p = pan(c, s * 0.65); chain(f, g, p, b.band); chain(p, amp(c, 0.5), b.wet);
    env(g.gain, t, Math.min(0.14, len * 0.3), v * 0.2 / Math.sqrt(ms.length), 0.3, 0.85, end, 0.06); for (const m of ms) osc(c, 'sawtooth', hz(m), t, end + 0.25, f, s * 11);
  }
}
/** nearest chord tone at least a minor third under the tune */
export const under = (m: number, ch: Chord) => { for (let n = m - 3; n > m - 12; n--) if (ch.v.some((x) => (x - n) % 12 === 0)) return n; return m - 12; };

/** The band falls out at `at`: everything written so far but the drums and the bass is cut, notes still to come included.
    What is written after this call plays as usual. */
export function fallOut(c: BaseAudioContext, out: AudioNode, at: number) {
  for (const b of Object.values(desks.get(out)?.all ?? {})) { b.rack?.strips.clear(); for (const g of GATES) { const was = b[g]; b[g] = amp(c, was.gain.value); b[g].connect(b.to[g]); was.gain.setTargetAtTime(0, at, 0.02); } }
}

/** Takes the shared nodes for `out` apart, so a stopped tune costs nothing. */
export function release(out: AudioNode) {
  for (const b of Object.values(desks.get(out)?.all ?? {})) for (const n of [b.music, b.drums, b.bass, b.sub, ...GATES.map((g) => b[g]), b.verb, b.echo, b.dl, b.dr]) n.disconnect();
  desks.delete(out);
}
