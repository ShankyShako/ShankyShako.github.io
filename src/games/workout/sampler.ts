/* The sampled band: recorded instruments from GeneralUser GS, laid out by scripts/band-samples.py (credits in samples/README.txt).
   Same calls as the synths in band.ts, which play until these are loaded. "soundfont" is the usual set, "console90s" the bright
   one for the beach meet; what they have in common is loaded once. */
import type { Bus } from './band';
import { amp, chain, curve, filt, pan } from './nodes';
import beach from './samples/beach.mp3?url';
import gym from './samples/gym.mp3?url';
import shared from './samples/shared.mp3?url';
import MAP from './samples/samples.json';

export type Kit = 'synth' | 'soundfont' | 'console90s';
export type Sampled = Exclude<Kit, 'synth'>;
type Part = keyof typeof FILES;
const FILES = { shared, gym, beach };
const PARTS: Record<Sampled, Part[]> = { soundfont: ['shared', 'gym'], console90s: ['shared', 'beach'] };

/* ---------- loading ---------- */
/** One file of samples in a row. `zero` is where its sync click landed: decoders trim MP3 padding differently, so every place in it counts from there. */
type Tape = { buf: AudioBuffer; zero: number };
const tapes = new Map<Part, Tape>();
const asked = new Map<Part, Promise<void>>();

async function fetchTape(c: BaseAudioContext, part: Part): Promise<Tape> {
  const r = await fetch(FILES[part]);
  if (!r.ok) throw new Error(`${part}: ${r.status}`);
  /* Not on `c` itself: it may be closed halfway, when the phone locks. */
  const buf = await new OfflineAudioContext(1, 1, c.sampleRate).decodeAudioData(await r.arrayBuffer());
  const head = new Float32Array(Math.floor(buf.sampleRate * 0.25));
  buf.copyFromChannel(head, 0);
  let top = 0;
  head.forEach((v, i) => { if (Math.abs(v) > Math.abs(head[top])) top = i; });
  if (Math.abs(head[top]) < 0.2) throw new Error(`${part}: no sync click`);
  return { buf, zero: top / buf.sampleRate };
}
/** Loads a set once. If that fails the synths just carry on, and the next call tries again. */
export function load(c: BaseAudioContext, kit: Sampled): Promise<void> {
  return Promise.all(PARTS[kit].map((part) => {
    const had = asked.get(part); if (had) return had;
    const p: Promise<void> = fetchTape(c, part).then((t) => { if (asked.get(part) === p) tapes.set(part, t); }, () => { if (asked.get(part) === p) asked.delete(part); });
    asked.set(part, p); return p;
  })).then(() => {});
}
/** Lets the decoded samples go: tens of megabytes. */
export function unload() { asked.clear(); tapes.clear(); }
export const ready = (kit: Kit) => kit === 'synth' || PARTS[kit].every((p) => tapes.has(p));
/** The set to play with now: the one wanted, else the usual one, else the synths. */
export const best = (kit: Sampled): Kit => (ready(kit) ? kit : ready('soundfont') ? 'soundfont' : 'synth');

/** Every sample: its pitch, where it starts and how long it lasts. */
type Zone = { part: Part; m: number; at: number; len: number };
const ZONES: Record<string, Zone[]> = {};
for (const part of Object.keys(FILES) as Part[]) for (const [name, zs] of Object.entries((MAP as unknown as Record<Part, Record<string, number[][]>>)[part])) ZONES[name] = zs.map(([m, at, len]) => ({ part, m, at, len }));
const zoneOf = (name: string, m: number) => ZONES[name].reduce((a, z) => (Math.abs(z.m - m) < Math.abs(a.m - m) ? z : a));

/* ---------- the two sets ---------- */
/** `room`: how much goes to the reverb. `rel`: how fast a note lets go (time constant, s). `hard`: how much harder playing gets louder. */
type Voice = { s: string; gain: number; pan?: number; room?: number; rel: number; hard?: number; to?: 'lead' | 'gl' | 'gr' | 'bass' | 'drums' };
const VOICES: Record<Sampled, Record<string, Voice>> = {
  soundfont: {
    lead: { s: 'trumpet', gain: 0.648, room: 0.2, rel: 0.024, to: 'lead' }, soft: { s: 'horn', gain: 0.603, room: 0.3, rel: 0.05, to: 'lead' },
    low: { s: 'trombone', gain: 0.226, pan: -0.15, room: 0.2, rel: 0.04, to: 'lead' }, high: { s: 'trumpet', gain: 0.234, pan: 0.2, room: 0.25, rel: 0.024, to: 'lead' },
    axe: { s: 'shred', gain: 0.52, pan: -0.12, room: 0.16, rel: 0.02, to: 'lead' },
    axeL: { s: 'shred', gain: 0.37, pan: -0.4, room: 0.12, rel: 0.02, to: 'lead' }, axeR: { s: 'shred', gain: 0.37, pan: 0.4, room: 0.12, rel: 0.02, to: 'lead' },
    stabs: { s: 'brass', gain: 0.382, pan: 0.25, room: 0.3, rel: 0.05 }, horns: { s: 'horn', gain: 0.317, pan: -0.35, room: 0.3, rel: 0.05 }, bright: { s: 'brass', gain: 0.566, pan: 0.3, room: 0.25, rel: 0.05 },
    trombone: { s: 'trombone', gain: 0.298, pan: -0.1, room: 0.2, rel: 0.04 }, yow: { s: 'brass', gain: 0.444, room: 0.3, rel: 0.05 },
    bass: { s: 'bass', gain: 0.565, rel: 0.03, to: 'bass' },
    openL: { s: 'drive', gain: 0.155, pan: -0.8, room: 0.06, rel: 0.03, to: 'gl' }, openR: { s: 'drive', gain: 0.155, pan: 0.8, room: 0.06, rel: 0.03, to: 'gr' },
    muteL: { s: 'mute', gain: 0.341, pan: -0.8, room: 0.05, rel: 0.015, hard: 0.8, to: 'gl' }, muteR: { s: 'mute', gain: 0.341, pan: 0.8, room: 0.05, rel: 0.015, hard: 0.8, to: 'gr' },
    pick: { s: 'clean', gain: 0.276, room: 0.25, rel: 0.04 }, strings: { s: 'strings', gain: 0.132, room: 0.4, rel: 0.1 }, riser: { s: 'reverse', gain: 0.408, room: 0.2, rel: 0.01 },
    sob: { s: 'strings', gain: 0.5, room: 0.5, rel: 0.12, to: 'lead' }, moan: { s: 'trombone', gain: 0.42, pan: -0.1, room: 0.4, rel: 0.06, to: 'lead' },
    kick: { s: 'power', gain: 0.584, rel: 0.05, hard: 0.6, to: 'drums' }, snare: { s: 'power', gain: 0.775, room: 0.18, rel: 0.05, hard: 0.85, to: 'drums' }, clap: { s: 'power', gain: 0.363, pan: 0.1, room: 0.18, rel: 0.05, to: 'drums' },
    toms: { s: 'power', gain: 0.585, room: 0.18, rel: 0.1, to: 'drums' }, boom: { s: 'power', gain: 1.328, room: 0.3, rel: 0.12, to: 'drums' }, thump: { s: 'power', gain: 1.328, room: 0.12, rel: 0.1, to: 'drums' }, hats: { s: 'power', gain: 0.297, pan: 0.25, room: 0.04, rel: 0.05, hard: 0.65, to: 'drums' },
    crash: { s: 'power', gain: 0.391, pan: -0.2, room: 0.2, rel: 0.4, hard: 1, to: 'drums' }, ride: { s: 'power', gain: 0.09, pan: -0.2, room: 0.2, rel: 0.4, to: 'drums' },
  },
  console90s: {
    lead: { s: 'trumpet', gain: 0.651, room: 0.2, rel: 0.024, to: 'lead' }, soft: { s: 'trumpet', gain: 0.651, room: 0.2, rel: 0.024, to: 'lead' },
    square: { s: 'square', gain: 0.294, room: 0.25, rel: 0.045, to: 'lead' },
    low: { s: 'horn', gain: 0.17, pan: -0.2, room: 0.25, rel: 0.05, to: 'lead' }, high: { s: 'glock', gain: 0.304, pan: 0.25, room: 0.3, rel: 0.25, to: 'lead' },
    axe: { s: 'shred', gain: 0.52, pan: -0.12, room: 0.16, rel: 0.02, to: 'lead' },
    axeL: { s: 'shred', gain: 0.37, pan: -0.4, room: 0.12, rel: 0.02, to: 'lead' }, axeR: { s: 'shred', gain: 0.37, pan: 0.4, room: 0.12, rel: 0.02, to: 'lead' },
    stabs: { s: 'brass', gain: 0.306, pan: 0.2, room: 0.25, rel: 0.05 }, orch: { s: 'orch', gain: 0.186, pan: -0.1, room: 0.25, rel: 0.1 }, horns: { s: 'accordion', gain: 0.248, pan: -0.4, room: 0.2, rel: 0.02 }, bright: { s: 'organ', gain: 0.147, pan: 0.35, room: 0.2, rel: 0.015 },
    trombone: { s: 'trombone', gain: 0.305, pan: -0.1, room: 0.2, rel: 0.04 }, yow: { s: 'brass', gain: 0.395, room: 0.3, rel: 0.05 },
    bass: { s: 'slap', gain: 0.492, rel: 0.012, to: 'bass' },
    openL: { s: 'drive', gain: 0.155, pan: -0.8, room: 0.06, rel: 0.03, to: 'gl' }, openR: { s: 'drive', gain: 0.155, pan: 0.8, room: 0.06, rel: 0.03, to: 'gr' },
    muteL: { s: 'mute', gain: 0.315, pan: -0.7, room: 0.08, rel: 0.015, hard: 0.8, to: 'gl' }, muteR: { s: 'mute', gain: 0.315, pan: 0.7, room: 0.08, rel: 0.015, hard: 0.8, to: 'gr' },
    pick: { s: 'marimba', gain: 0.182, room: 0.3, rel: 0.15 }, strings: { s: 'slow', gain: 0.14, room: 0.4, rel: 0.12 }, riser: { s: 'reverse', gain: 0.363, room: 0.25, rel: 0.01 },
    sob: { s: 'slow', gain: 0.52, room: 0.5, rel: 0.12, to: 'lead' }, moan: { s: 'trombone', gain: 0.42, pan: -0.1, room: 0.4, rel: 0.06, to: 'lead' },
    kick: { s: 'standard', gain: 0.604, rel: 0.05, hard: 0.6, to: 'drums' }, snare: { s: 'standard', gain: 0.532, room: 0.2, rel: 0.05, hard: 0.85, to: 'drums' }, clap: { s: 'standard', gain: 0.363, pan: 0.1, room: 0.2, rel: 0.05, to: 'drums' },
    toms: { s: 'standard', gain: 0.412, room: 0.2, rel: 0.1, to: 'drums' }, boom: { s: 'standard', gain: 0.831, room: 0.3, rel: 0.12, to: 'drums' }, thump: { s: 'standard', gain: 0.831, room: 0.1, rel: 0.1, to: 'drums' }, hats: { s: 'standard', gain: 0.344, pan: 0.25, room: 0.05, rel: 0.05, hard: 0.65, to: 'drums' },
    crash: { s: 'standard', gain: 0.3, pan: -0.2, room: 0.25, rel: 0.4, hard: 1, to: 'drums' }, ride: { s: 'standard', gain: 0.075, pan: -0.2, room: 0.25, rel: 0.4, to: 'drums' },
    perc: { s: 'standard', gain: 0.218, pan: -0.35, room: 0.2, rel: 0.05, to: 'drums' },
  },
};
/** Who plays the tune in console90s; the other set has one lead for all of it. */
export type Solo = 'lead' | 'square';

/* ---------- the desk: same inputs as the synths' (Bus in band.ts), with a room, a tilt and a soft limiter of its own ---------- */
/** `level` drives the limiter, `out` brings the set up to the synths' loudness. */
const DESK = { soundfont: { level: 0.87, out: 3.54, room: 1.1, top: 2, cut: 18000 }, console90s: { level: 1, out: 3.85, room: 0.55, top: 0.5, cut: 11500 } };
/** The fight's own mix, on top of VOICES: dB of level, below 160 Hz, above 3 kHz, and round 350 Hz, where everything piles up. All of it goes 2.5 dB lower into the limiter, so the
    drums keep their edge. The gym keeps its own balance. */
const FIGHT: Record<string, [number, number, number, number?]> = {
  openL: [8.5, -4, 2, -4], openR: [8.5, -4, 2, -4], muteL: [4, -3, 2, -3], muteR: [4, -3, 2, -3], axe: [1, -6, -2, -2], axeL: [2, -6, -2, -2], axeR: [2, -6, -2, -2], lead: [-2.5, 0, 1], square: [-1.5, 0, 0], stabs: [1.5, -3, 2, -4], bright: [1, -3, 1, -2], horns: [0, -3, 0, -4], strings: [-1, -6, 0, -4],
  kick: [3, -4, 8, -4], snare: [5.5, 1, 4], clap: [7, 0, 2], thump: [-1.5, -3, 5, -3], boom: [5, 2, -4], toms: [4.5, -1, 4, -2], hats: [5, 0, 0], crash: [5.5, 0, 0], bass: [-1, -4, 5, -3],
};
export type Rack = { kit: Sampled; solo: Solo; fight: boolean; strips: Map<string, AudioNode> };
export function sampledBus(c: BaseAudioContext, out: AudioNode, kit: Sampled): Bus {
  const d = DESK[kit], one = () => amp(c, 1), pre = amp(c, d.level), clip = c.createWaveShaper(), post = amp(c, d.out);
  // straight up to 0.55, then a soft knee to 0.83 (before `out`). The shaper only takes -1 to 1, so it works at a quarter of the level
  clip.curve = curve((x) => { const a = Math.abs(x * 4); return Math.sign(x) * (a < 0.55 ? a : 0.55 + 0.28 * Math.tanh((a - 0.55) / 0.28)); });
  chain(pre, filt(c, 'highpass', 32, -3), filt(c, 'highpass', 32, -3), filt(c, 'lowshelf', 130, 0.7, 3.5), filt(c, 'highshelf', 3500, 0.7, d.top), filt(c, 'lowpass', d.cut, 0), filt(c, 'lowpass', d.cut, 0), amp(c, 0.25), clip, post, out);
  const music = one(), drums = one(), bass = one(), verb = one(), conv = c.createConvolver(), lag = Math.floor(c.sampleRate * 0.012), len = Math.floor(c.sampleRate * d.room), ir = c.createBuffer(2, lag + len, c.sampleRate);
  let seed = 20591; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647) * 2 - 1; };
  for (let ch = 0; ch < 2; ch++) { const a = ir.getChannelData(ch); let lp = 0, sum = 0; for (let i = 0; i < len; i++) { const x = i / len; lp += (rnd() - lp) * 0.45; const v = lp * (1 - x) ** 2 * Math.exp(-4.5 * x) * Math.min(1, i / 300); a[lag + i] = v; sum += v * v; } for (let i = 0; i < a.length; i++) a[i] /= Math.sqrt(sum); }
  conv.normalize = false; conv.buffer = ir;
  chain(verb, conv, amp(c, 0.5), music, pre); drums.connect(pre); bass.connect(pre);
  const band = one(), wet = one(), gl = one(), gr = one(), lead = one();
  for (const n of [band, gl, gr, lead]) n.connect(music); wet.connect(verb);
  return { music, drums, bass, sub: one(), gl, gr, lead, band, wet, to: { band: music, wet: verb, gl: music, gr: music, lead: music }, verb, echo: one(), dl: c.createDelay(1), dr: c.createDelay(1), rack: { kit, solo: 'lead', fight: false, strips: new Map() } };
}

/* ---------- one note ---------- */
/** A voice's channel: level, place and reverb, made once. fallOut() drops them with the inputs they play into. */
function strip(c: BaseAudioContext, b: Bus, name: string) {
  const had = b.rack!.strips.get(name); if (had) return had;
  const { gain, pan: side = 0, room = 0, to } = VOICES[b.rack!.kit][name], g = amp(c, gain);
  const mix = b.rack!.fight && (FIGHT[name] ?? [0, 0, 0]), tone: AudioNode[] = mix ? [filt(c, 'lowshelf', 160, 0.7, mix[1]), filt(c, 'highshelf', 3000, 0.7, mix[2]), ...(mix[3] ? [filt(c, 'peaking', 350, 0.8, mix[3])] : []), amp(c, 10 ** ((mix[0] - 2.5) / 20))] : [], eq = tone.at(-1) ?? g;
  chain(g, ...tone, pan(c, side), b[to ?? 'band']); if (room) chain(eq, amp(c, room), to === 'drums' ? b.verb : b.wet);
  b.rack!.strips.set(name, g); return g;
}
/** Plays `m` for `len` seconds, then lets go. `bend`: cents off pitch, `x` seconds into the note. */
function note(c: BaseAudioContext, b: Bus, name: string, m: number, t: number, len: number, v: number, bend?: (x: number) => number, cents = 0, s = '') {
  const { s: own, rel, hard = 0.5 } = VOICES[b.rack!.kit][name], z = zoneOf(own + s, m), tape = tapes.get(z.part); if (!tape) return;
  const src = c.createBufferSource(), g = c.createGain(), rate = 2 ** ((m - z.m) / 12 + cents / 1200), pk = v ** hard, drum = VOICES[b.rack!.kit][name].to === 'drums'; src.buffer = tape.buf; src.playbackRate.value = rate; chain(src, g, strip(c, b, name));
  if (bend) { const a = new Float32Array(Math.max(2, Math.ceil(len / 0.006))); for (let i = 0; i < a.length; i++) a[i] = rate * 2 ** (bend(len * i / (a.length - 1)) / 1200); src.playbackRate.setValueCurveAtTime(a, t, len); }
  // never past the end of the sample, which fades out by itself
  const room = z.len / rate, end = t + Math.min(len, room - 0.005), stop = Math.min(end + rel * 7, t + room);
  if (drum) g.gain.setValueAtTime(pk, t); else { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(pk, t + 0.002); }
  g.gain.setTargetAtTime(0, end, rel); src.start(t, tape.zero + z.at); src.stop(stop);
}
/** A drum plays out by itself. */
const drum = (c: BaseAudioContext, b: Bus, name: string, key: number, t: number, v: number) => note(c, b, name, key, t, 9, v);

/* ---------- the instruments, as band.ts calls them ---------- */
const retro = (b: Bus) => b.rack!.kit === 'console90s';
export const kick = (c: BaseAudioContext, b: Bus, t: number, v: number) => drum(c, b, 'kick', 36, t, v);
export function snare(c: BaseAudioContext, b: Bus, t: number, v: number) { drum(c, b, 'snare', 38, t, v); if (retro(b)) drum(c, b, 'perc', 63, t, v * 0.7); }
export const clap = (c: BaseAudioContext, b: Bus, t: number, v: number) => drum(c, b, 'clap', 39, t, v);
export function thump(c: BaseAudioContext, b: Bus, t: number, v: number) { drum(c, b, 'thump', 41, t, v); if (retro(b)) drum(c, b, 'perc', 64, t, v * 0.7); }
/** The floor falling away: the big drum an octave down, sinking. */
export const boom = (c: BaseAudioContext, b: Bus, t: number, v: number, len: number) => note(c, b, 'boom', 41, t, len, v, (x) => -900 - 700 * Math.min(1, x / 0.5));
export function tom(c: BaseAudioContext, b: Bus, t: number, f: number, v: number) {
  const key = f >= 200 ? 48 : f >= 160 ? 47 : f >= 140 ? 45 : f >= 100 ? 43 : 41;
  drum(c, b, 'toms', key, t, v); if (retro(b)) drum(c, b, 'perc', key >= 45 ? 60 : 61, t, v * 0.7);
}
/** The hisses: hats, crashes, and the air under the held chords (a soft ride). */
export function hiss(c: BaseAudioContext, b: Bus, t: number, v: number, dec: number, f: number, to: AudioNode) {
  if (to !== b.drums) drum(c, b, 'ride', 59, t, 1); else if (f < 5000) drum(c, b, 'crash', 49, t, v / 0.4); else drum(c, b, 'hats', dec > 0.05 ? 46 : 42, t, v / 0.33);
}
export const bassNote = (c: BaseAudioContext, b: Bus, m: number, t: number, len: number, v: number) => note(c, b, 'bass', m, t, len * 0.86, v);
/** Whole power chords, one a side: with (`8`) or without (`5`) the octave. The right hand is a hair late, which is what makes them wide. */
export function guitar(c: BaseAudioContext, b: Bus, root: number, t: number, e: number, hits: [number, number, number, number][], _big: boolean) {
  for (const [p, l, open, v] of hits) for (const side of ['L', 'R']) note(c, b, (open ? 'open' : 'mute') + side, low(root), t + p * e + (side === 'R' ? 0.004 : 0), l * e * (open ? 0.93 : 0.8), v, undefined, 0, takeOf(side, p));
}
export function chug(c: BaseAudioContext, b: Bus, root: number, t: number, len: number, v: number, _octave: boolean) {
  for (const side of ['L', 'R']) note(c, b, `open${side}`, low(root), t + (side === 'R' ? 0.005 : 0), len * 0.88, v, undefined, 0, takeOf(side, Math.round(t * 8)));
}
/** The recorded chords go from the low E up to D sharp; anything higher is played down there too. */
const low = (root: number) => (root > 51 ? root - 12 : root);
/** Two takes of every chord, one a side. They swap sides from hit to hit, so no hit repeats the one before it. */
const takeOf = (side: string, n: number) => ((side === 'R') !== (n % 2 === 1) ? 'B' : 'A');
/** A reversed cymbal over the four taps of the sweep, its peak on the end of the last. Each tap plays its own stretch, so it holds when the tempo changes. */
export function riser(c: BaseAudioContext, b: Bus, t: number, len: number, n: number) {
  const z = zoneOf('reverse', 60), tape = tapes.get(z.part), from = z.len - (4 - n) * len, skip = Math.max(0, -from); if (!tape || skip >= len) return;
  const src = c.createBufferSource(), g = c.createGain(), at = t + skip; src.buffer = tape.buf; chain(src, g, strip(c, b, 'riser'));
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1, at + 0.003); g.gain.setValueAtTime(1, t + len); g.gain.linearRampToValueAtTime(0, t + len + 0.003);
  src.start(at, tape.zero + z.at + from + skip); src.stop(t + len + 0.004);
}
export function brass(c: BaseAudioContext, b: Bus, ms: number[], t: number, len: number, v: number, bright: number) {
  const who = Math.max(...ms) < 58 && ms.length < 3 ? 'trombone' : ms.length > 2 ? 'stabs' : bright <= 0.55 || ms.length === 2 && bright < 0.8 ? 'horns' : 'bright';
  for (const m of ms) note(c, b, who, m, t, len, v / 1.15);
  if (retro(b) && who === 'stabs' && len < 0.45) note(c, b, 'orch', Math.min(...ms), t, Math.min(len, 0.3), v / 1.15);
}
/** The tune: slides in from the last note or scoops up to its own, and shakes a little once it's held. */
export function sing(c: BaseAudioContext, b: Bus, m: number, t: number, len: number, v: number, full: boolean, up: boolean, from?: number) {
  const glide = from !== undefined ? (from - m) * 100 : len > 0.3 ? -70 : 0, over = from !== undefined ? 0.045 : 0.055, shake = len > 0.5;
  const bend = glide || shake ? (x: number) => glide * Math.max(0, 1 - x / over) + (shake && x > 0.18 ? 17 * Math.min(1, (x - 0.18) / 0.32) * Math.sin(2 * Math.PI * 5.6 * x) : 0) : undefined;
  const solo = retro(b) ? b.rack!.solo : 'lead', who = solo === 'lead' && !full ? 'soft' : solo;
  note(c, b, who, m, t, len * 0.94, v, bend); if (full) note(c, b, 'low', m - 12, t, len * 0.94, v, bend); if (up) note(c, b, 'high', m + 12, t, len * 0.94, v, bend);
}
/** The distorted lead: slides from note to note, and shakes a little once it's held. */
export function shred(c: BaseAudioContext, b: Bus, m: number, t: number, len: number, v: number, from?: number, who = 'axe', take = Math.round(t * 16) % 2 ? 'B' : 'A') {
  const glide = from !== undefined ? (from - m) * 100 : 0, shake = len > 0.35;
  note(c, b, who, m, t, len * 0.96, v, glide || shake ? (x) => glide * Math.max(0, 1 - x / 0.05) + (shake && x > 0.14 ? 18 * Math.min(1, (x - 0.14) / 0.3) * Math.sin(2 * Math.PI * 5.4 * x) : 0) : undefined, 0, take);
}
export function twin(c: BaseAudioContext, b: Bus, m: number, t: number, len: number, v: number, from?: number) { shred(c, b, m, t, len, v, from, 'axeL', 'A'); shred(c, b, m, t + 0.007, len, v, from, 'axeR', 'B'); }
export const pick = (c: BaseAudioContext, b: Bus, m: number, t: number, v: number) => note(c, b, 'pick', m, t, 0.22, v);
/** "Yow": the section holds the note, then falls off it. */
export function yow(c: BaseAudioContext, b: Bus, ms: number[], t: number, len: number, v: number) {
  const long = len > 0.8, turn = long ? len * 0.62 : 0.07, fall = long ? -900 : -500;
  for (const m of ms) note(c, b, 'yow', m, t, len, v / 1.25, (x) => (x < turn ? 0 : fall * Math.min(1, (x - turn) / Math.max(len - turn, 0.01))));
}
/** One player whose note goes limp: held, then sagging `fall` cents by its end. */
export const droop = (c: BaseAudioContext, b: Bus, who: 'sob' | 'moan', m: number, t: number, len: number, v: number, fall: number) => note(c, b, who, m, t, len, v, (x) => -fall * sag(x / len) + (len > 0.5 && x > 0.2 ? 14 * Math.sin(2 * Math.PI * 4.6 * x) : 0));
/** How far a limp note has sunk, 0 to 1, `u` of the way through it. */
export const sag = (u: number) => Math.min(1, Math.max(0, (u - 0.35) / 0.65)) ** 1.6;
export const strings = (c: BaseAudioContext, b: Bus, ms: number[], t: number, len: number, v: number) => { for (const m of ms) note(c, b, 'strings', m, t, len, v / 1.1); };
