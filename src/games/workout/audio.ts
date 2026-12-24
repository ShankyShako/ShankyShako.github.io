/* Every sound is synthesized here with WebAudio: no files, no licences. The
   context is made on the first sound after the player turns sound on (that
   click is the user gesture browsers want). */

import { release } from './band';
import { conductor, gymTap } from './gymTune';
import { meetTap } from './meetTune';

let ctx: AudioContext | null = null;

function ac(): AudioContext | null {
  try {
    if (!ctx) {
      const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!C) return null;
      ctx = new C();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

type Tone = { f: number; to?: number; t?: number; dur: number; type?: OscillatorType; gain?: number };

function tone(c: AudioContext, { f, to, t = 0, dur, type = 'sine', gain = 0.18 }: Tone) {
  const at = c.currentTime + t;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, at);
  if (to) o.frequency.exponentialRampToValueAtTime(to, at + dur);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(gain, at + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(c.destination);
  o.start(at);
  o.stop(at + dur + 0.02);
}

/* The streak climbs C5 D E F G A, then holds on A5 (880 Hz) however long
   it runs. Modelled on the site pet's combo chops, which climb six steps
   from about F5 to A#5 (~950 Hz) and then hold: the top stays under that,
   where the old two-octave climb ended up at C7 (2093 Hz) and shrill. */
const CLIMB = [0, 2, 4, 5, 7, 9];

export const sfx = {
  perfect(streak: number) {
    const c = ac();
    if (!c) return;
    const f = 523.25 * 2 ** (CLIMB[Math.min(Math.max(streak - 1, 0), CLIMB.length - 1)] / 12);
    tone(c, { f, dur: 0.32, type: 'triangle', gain: 0.2 });
    tone(c, { f: f * 2, dur: 0.16, gain: 0.045 });
  },
  /** Lockstep, on the off-beat: a soft metallic clank (two inharmonic partials, low and quiet). */
  clank() {
    const c = ac();
    if (!c) return;
    tone(c, { f: 310, to: 270, dur: 0.1, type: 'triangle', gain: 0.05 });
    tone(c, { f: 733, dur: 0.07, gain: 0.02 });
  },
  /** Lockstep broke: a short descending clatter. */
  clatter() {
    const c = ac();
    if (!c) return;
    [700, 560, 450, 360, 290].forEach((f, i) => {
      tone(c, { f, to: f * 0.85, t: i * 0.055, dur: 0.09, type: 'triangle', gain: 0.045 });
      tone(c, { f: f * 2.36, t: i * 0.055, dur: 0.05, gain: 0.014 });
    });
  },
  good() {
    const c = ac();
    if (c) tone(c, { f: 1800, to: 1200, dur: 0.04, type: 'square', gain: 0.04 });
  },
  off() {
    const c = ac();
    if (c) tone(c, { f: 140, to: 55, dur: 0.14, gain: 0.25 });
  },
  /** A streak of 5 or more just broke. */
  broke() {
    const c = ac();
    if (!c) return;
    tone(c, { f: 660, dur: 0.08, type: 'square', gain: 0.05 });
    tone(c, { f: 440, t: 0.09, dur: 0.12, type: 'square', gain: 0.05 });
  },
  buy() {
    const c = ac();
    if (!c) return;
    tone(c, { f: 784, dur: 0.07, type: 'triangle', gain: 0.12 });
    tone(c, { f: 1175, t: 0.07, dur: 0.12, type: 'triangle', gain: 0.12 });
  },
  light(white: boolean, i: number) {
    const c = ac();
    if (c) tone(c, { f: white ? 880 : 220, t: i * 0.16, dur: 0.12, type: white ? 'sine' : 'sawtooth', gain: white ? 0.14 : 0.06 });
  },
  /** The VS screen slams in: a falling growl under two hits. */
  vs() {
    const c = ac();
    if (!c) return;
    tone(c, { f: 180, to: 45, dur: 0.6, type: 'sawtooth', gain: 0.12 });
    tone(c, { f: 110, to: 40, dur: 0.35, gain: 0.3 });
    tone(c, { f: 392, t: 0.32, dur: 0.18, type: 'square', gain: 0.06 });
    tone(c, { f: 587.33, t: 0.44, dur: 0.3, type: 'square', gain: 0.06 });
  },
  /** Rock-paper-scissors reveal. */
  reveal() {
    const c = ac();
    if (!c) return;
    tone(c, { f: 660, dur: 0.06, type: 'square', gain: 0.05 });
    tone(c, { f: 990, t: 0.07, dur: 0.09, type: 'square', gain: 0.05 });
  },
  /** Someone lost cred. */
  hit() {
    const c = ac();
    if (!c) return;
    tone(c, { f: 160, to: 40, dur: 0.22, gain: 0.32 });
    tone(c, { f: 90, to: 30, dur: 0.3, type: 'square', gain: 0.05 });
  },
  /** Cred won back. */
  heal() {
    const c = ac();
    if (!c) return;
    [659.25, 830.61, 987.77].forEach((f, i) => tone(c, { f, t: i * 0.06, dur: 0.14, type: 'triangle', gain: 0.1 }));
  },
  /** A robot vented: a short hiss and a rising ding. */
  vent() {
    const c = ac();
    if (!c) return;
    tone(c, { f: 2400, to: 900, dur: 0.22, type: 'sawtooth', gain: 0.04 });
    tone(c, { f: 660, t: 0.05, dur: 0.1, type: 'triangle', gain: 0.12 });
    tone(c, { f: 990, t: 0.13, dur: 0.16, type: 'triangle', gain: 0.12 });
  },
  /** The Drop Set starts (true) or ends (false). */
  drop(on: boolean) {
    const c = ac();
    if (!c) return;
    if (on) {
      tone(c, { f: 110, to: 440, dur: 0.35, type: 'sawtooth', gain: 0.1 });
      tone(c, { f: 55, dur: 0.4, gain: 0.3 });
    } else tone(c, { f: 440, to: 110, dur: 0.3, type: 'sawtooth', gain: 0.08 });
  },
  /** The grind: a strained sawtooth hum that climbs for `ms`. Returns a stop function. */
  grind(ms: number) {
    const c = ac();
    if (!c) return () => {};
    const at = c.currentTime;
    const o = c.createOscillator();
    const lfo = c.createOscillator();
    const lg = c.createGain();
    const lp = c.createBiquadFilter();
    const g = c.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(70, at);
    o.frequency.linearRampToValueAtTime(190, at + ms / 1000);
    lfo.frequency.value = 13;
    lg.gain.value = 7;
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(500, at);
    lp.frequency.linearRampToValueAtTime(1400, at + ms / 1000);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(0.07, at + 0.05);
    lfo.connect(lg).connect(o.frequency);
    o.connect(lp).connect(g).connect(c.destination);
    o.start(at);
    lfo.start(at);
    let done = false;
    return () => {
      if (done) return;
      done = true;
      const t = c.currentTime;
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(Math.max(g.gain.value, 0.0001), t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
      o.stop(t + 0.08);
      lfo.stop(t + 0.08);
    };
  },
  /** The grind ended: locked out (true) or stuck (false). */
  grindEnd(ok: boolean) {
    const c = ac();
    if (!c) return;
    if (ok) {
      tone(c, { f: 523.25, dur: 0.1, type: 'triangle', gain: 0.14 });
      tone(c, { f: 783.99, t: 0.09, dur: 0.2, type: 'triangle', gain: 0.14 });
    } else tone(c, { f: 220, to: 70, dur: 0.3, type: 'sawtooth', gain: 0.1 });
  },
  /** Smelling salts: a sharp white-noise sniff, then a high ping. */
  salts() {
    const c = ac();
    if (!c) return;
    hit(c, c.destination, c.currentTime, 0.14, 0.22, 'highpass', 2500);
    tone(c, { f: 2093, t: 0.1, dur: 0.22, type: 'sine', gain: 0.12 });
  },
  podium() {
    const c = ac();
    if (!c) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(c, { f, t: i * 0.11, dur: 0.3, type: 'triangle', gain: 0.14 }));
  },
  /* ---------- Meet battle cues (2026-12-09 restyle) ---------- */
  /** One judge bulb lighting, staggered 0 / 130 / 260 ms: white is a 660 Hz blip, red a 220 Hz buzz. */
  judge(white: boolean, i: number) {
    const c = ac();
    if (c) tone(c, { f: white ? 660 : 220, t: i * 0.13, dur: white ? 0.1 : 0.14, type: white ? 'sine' : 'sawtooth', gain: white ? 0.14 : 0.06 });
  },
  /** Cred lost: a slide from 320 down to 140 Hz. */
  credLoss() {
    const c = ac();
    if (!c) return;
    tone(c, { f: 320, to: 140, dur: 0.22, type: 'triangle', gain: 0.2 });
    tone(c, { f: 160, to: 70, dur: 0.22, gain: 0.12 });
  },
  /** Cred won back: a two-note chime, G5 then B5. */
  credGain() {
    const c = ac();
    if (!c) return;
    tone(c, { f: 783.99, dur: 0.12, type: 'triangle', gain: 0.12 });
    tone(c, { f: 987.77, t: 0.09, dur: 0.18, type: 'triangle', gain: 0.12 });
  },
  /** One GRIND! mash: a short click a semitone higher each press. */
  mash(n: number) {
    const c = ac();
    if (!c) return;
    const f = 174.61 * 2 ** (Math.min(n, 24) / 12);
    tone(c, { f, to: f * 0.8, dur: 0.05, type: 'square', gain: 0.06 });
  },
  /** The result: C5-E5-G5-C6 for 1st, a three-note chime for 2nd or 3rd, G3-E3-C3 for no place. */
  place(place: number) {
    const c = ac();
    if (!c) return;
    if (place === 1) [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(c, { f, t: i * 0.12, dur: i === 3 ? 0.45 : 0.22, type: 'triangle', gain: 0.15 }));
    else if (place > 1) [659.25, 783.99, 987.77].forEach((f, i) => tone(c, { f, t: i * 0.1, dur: 0.24, type: 'triangle', gain: 0.12 }));
    else [196, 164.81, 130.81].forEach((f, i) => tone(c, { f, t: i * 0.16, dur: 0.26, type: 'triangle', gain: 0.14 }));
  },
};

/** Resumes the context on a user gesture (browsers start it suspended). */
export function wake() {
  if (ctx && ctx.state === 'suspended') void ctx.resume().catch(() => {});
}

let noise: AudioBuffer | null = null;
function noiseBuf(c: AudioContext) {
  if (!noise) {
    noise = c.createBuffer(1, c.sampleRate * 0.5, c.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noise;
}

function hit(c: AudioContext, out: AudioNode, at: number, dur: number, gain: number, filter: BiquadFilterType, freq: number) {
  const src = c.createBufferSource();
  src.buffer = noiseBuf(c);
  const f = c.createBiquadFilter();
  f.type = filter;
  f.frequency.value = freq;
  const g = c.createGain();
  g.gain.setValueAtTime(gain, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  src.connect(f).connect(g).connect(out);
  src.start(at);
  src.stop(at + dur + 0.02);
}

/** The beat clock the music follows: it can change (a Drop Set re-anchors it
    with a faster period), so the loop asks for it every tick. `id` changes
    whenever the clock was re-anchored. */
export type BeatClock = { t0: number; period: number; id: number; drop: boolean };
/** The clock, and the one that takes over at `next.t0` if a change is coming.
    The game swaps clocks a little after that beat, once its taps are in; the
    music has to know before it, to write that beat at the new speed. */
export type MusicClock = BeatClock & { next?: Omit<BeatClock, 'id'> };
const sameClock = (a: Omit<BeatClock, 'id'>, b?: Omit<BeatClock, 'id'>) => !!b && a.t0 === b.t0 && a.period === b.period;

/* ---------- The music ----------
   Two tunes, one band (band.ts). In the gym, gymTune.ts stays on the rep
   metronome: the kick lands exactly on each beat, so the music itself is a
   timing cue. In a meet, meetTune.ts takes over on its own clock, and speeds
   up when a fighter is nearly out of cred. */

/** Full is loud enough to carry with the dings still reading over it; low sits about 8 dB under that, in the background. */
const MUSIC_GAIN = { low: 0.045, full: 0.11 };
let volume = MUSIC_GAIN.low;

let timer = 0;
let master: GainNode | null = null;
/** How a meet sounds: `level` brings in the band like a streak does, `rush` is the fast version. */
export type MeetMusic = { level: number; rush: boolean };
let fight: MeetMusic | null = null;
const FIGHT_MS = { calm: 1000, rush: 800 };
/** How far ahead beats are scheduled. A tempo change needs to be known this long before its beat, plus one tick. */
const AHEAD_MS = 250;
const TICK_MS = 50;
export const TEMPO_NOTICE_MS = AHEAD_MS + TICK_MS;

export const music = {
  /** A meet's music, or null for the gym's. */
  meet(m: MeetMusic | null) {
    fight = m;
  },
  /** Sets how loud the tune plays, gliding there if it's already running. */
  level(l: 'low' | 'full') {
    volume = MUSIC_GAIN[l];
    if (master && ctx) master.gain.setTargetAtTime(volume, ctx.currentTime, 0.08);
  },
  /** Starts the loop on the beat clock (times are performance.now()). */
  start(clock: () => MusicClock, streak: () => number) {
    const c = ac();
    if (!c || timer) return;
    master = c.createGain();
    master.gain.value = volume;
    master.connect(c.destination);
    const out = master;
    let cur: Omit<BeatClock, 'id'> = clock();
    /* The last gym beat written, so a re-anchored clock never writes it twice. */
    let last = -Infinity;
    let k = Math.ceil((performance.now() - cur.t0) / cur.period);
    let part = conductor();
    /* The meet's own clock: when its next beat falls, and which one it is. */
    let bout: { next: number; k: number; rush: boolean } | null = null;
    /* Scheduled early by the output latency, so the kick is heard on the beat.
       A beat that can't be on time any more is skipped: null. */
    const when = (beat: number, now: number) => {
      const at = c.currentTime + (beat - now) / 1000 - (c.outputLatency || 0) - (c.baseLatency || 0);
      return c.state === 'running' && at >= c.currentTime - 0.005 ? Math.max(at, c.currentTime) : null;
    };
    timer = window.setInterval(() => {
      const now = performance.now();
      const ck = clock();
      if (!sameClock(cur, ck) && !sameClock(cur, ck.next)) {
        cur = ck;
        k = Math.ceil((Math.max(now, last + cur.period / 2) - cur.t0) / cur.period);
      }
      if (fight) {
        bout ??= { next: cur.t0 + k * cur.period, k: 0, rush: false };
        /* The fast version opens at the top, on the next beat. */
        if (fight.rush && !bout.rush) bout.k = 0;
        bout.rush = fight.rush;
        const period = fight.rush ? FIGHT_MS.rush : FIGHT_MS.calm;
        while (bout.next < now + AHEAD_MS) {
          const at = when(bout.next, now);
          if (at !== null) meetTap(c, out, at, bout.k++, fight.level, period, fight.rush);
          bout.next += period;
        }
        return;
      }
      if (bout) {
        /* Back in the gym: the tune starts over on the first beat not yet scheduled. */
        k = Math.ceil((now + AHEAD_MS - cur.t0) / cur.period);
        bout = null;
        part = conductor();
      }
      while (cur.t0 + k * cur.period < now + AHEAD_MS) {
        /* The beat where the tempo changes already belongs to the new clock. */
        if (ck.next && !sameClock(cur, ck.next) && cur.t0 + k * cur.period >= ck.next.t0 - 1) {
          cur = ck.next;
          k = 0;
        }
        last = cur.t0 + k * cur.period;
        const at = when(last, now);
        if (at !== null) {
          const n = streak();
          gymTap(c, out, at, part(n, cur.drop), n, cur.period, cur.drop);
        }
        k++;
      }
    }, TICK_MS);
  },
  stop() {
    window.clearInterval(timer);
    timer = 0;
    if (master && ctx) {
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
      const m = master;
      window.setTimeout(() => {
        m.disconnect();
        release(m);
      }, 400);
    }
    master = null;
  },
};

/** Close the audio context when the game unmounts, so leaving the page frees it. */
export function shutdown() {
  music.stop();
  const c = ctx;
  ctx = null;
  if (c && c.state !== 'closed') void c.close().catch(() => {});
}
