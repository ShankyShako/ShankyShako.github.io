/* The sound effects are synthesized here with WebAudio. The music is too, until
   its samples are loaded (sampler.ts, credits in samples/README.txt). The
   context is made on the first sound after the player turns sound on (that
   click is the user gesture browsers want). */

import { fallOut, release } from './band';
import yayUrl from './samples/yay.mp3?url';
import { best, load, unload } from './sampler';
import type { Sampled } from './sampler';
import { WIND } from './gymTune';
import { conductor, play, wind } from './song';
import type { Fight, Kits, Plan } from './song';

let yayBuf: Promise<AudioBuffer> | null = null;
let ctx: AudioContext | null = null;

/* A finger going down doesn't count as a gesture for sound, only one that
   lifts: iPhones keep the context suspended until a resume() in one of these. */
const GESTURES = ['pointerup', 'touchend', 'click', 'keydown'] as const;
/** On iPhones the ring/silent switch mutes WebAudio, unless the page says it plays media (iOS 16.4 on). */
function session(type: 'playback' | 'auto') {
  const a = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
  if (a) a.type = type;
}

function ac(): AudioContext | null {
  if (asleep) return null;
  try {
    if (!ctx) {
      const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!C) return null;
      ctx = new C();
      session('playback');
      for (const e of GESTURES) window.addEventListener(e, lifted, true);
      document.addEventListener('visibilitychange', seen);
      if (TOUCH && !pulse) {
        ticked = Date.now();
        pulse = window.setInterval(beatHeart, PULSE_MS);
      }
    }
    wake();
    return ctx;
  } catch {
    return null;
  }
}

type Tone = { f: number; to?: number; t?: number; dur: number; type?: OscillatorType; gain?: number };

function tone(c: AudioContext, { f, to, t = 0, dur, type = 'sine', gain = 0.18 }: Tone) {
  /* The clock stands still while the page is hidden: these would all sound at once on coming back. */
  if (asleep) return;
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
  /** The Pump is full: a boom on the Drop Set's first beat, at `beat` (performance.now() time). The music calls it in (`music.windUp`);
      without it, a drum taps the same line. */
  dropIn(beat: number, period: number) {
    const c = ac();
    if (!c || asleep) return;
    const wait = (beat - performance.now()) / 1000 - latency(c);
    if (!timer) for (const [w, steps, loud] of WIND) {
      const t = wait - ((1 - w) * period) / 1000;
      if (t < 0) continue;
      hit(c, c.destination, c.currentTime + t, 0.07, 0.09 * loud, 'highpass', 1500);
      tone(c, { f: 220 * 2 ** (-(steps * 2) / 12), t, dur: 0.1, type: 'triangle', gain: 0.16 * loud });
    }
    tone(c, { f: 55, t: Math.max(0, wait), dur: 0.4, gain: 0.3 });
  },
  /** The Drop Set is over. */
  dropOut() {
    const c = ac();
    if (c) tone(c, { f: 440, to: 110, dur: 0.3, type: 'sawtooth', gain: 0.08 });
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
  /** Fetches the cheer ahead, so it lands with the picture. */
  loadYay() {
    const c = ac();
    if (!c || yayBuf) return;
    const got = fetch(yayUrl).then((r) => r.arrayBuffer()).then((b) => new OfflineAudioContext(1, 1, c.sampleRate).decodeAudioData(b));
    yayBuf = got;
    got.catch(() => (yayBuf = null));
  },
  /** A won meet: a school full of kids cheers. */
  yay() {
    const c = ac();
    if (!c) return;
    this.loadYay();
    void yayBuf
      ?.then((buf) => {
        const src = c.createBufferSource();
        const g = c.createGain();
        src.buffer = buf;
        g.gain.value = 0.6;
        src.connect(g).connect(c.destination);
        src.start();
      })
      .catch(() => {});
  },
};

/** Resumes the context on a user gesture. Browsers start it suspended, and a call or another app leaves it "interrupted" on iPhones. */
export function wake() {
  if (asleep) return;
  if (ctx && ctx.state !== 'running' && ctx.state !== 'closed') void ctx.resume().catch(() => {});
}

/* No sound while the page is hidden: a page that says it plays media goes on
   playing on a locked iPhone. An iPhone's context can also stay silent for good
   after a lock: resume() does nothing, or it even says it's running. Contexts
   may share one output, so a new one beside the old can be just as silent. So
   on iPhones and iPads the old one is closed on the way out, and the first tap
   back makes a new one. Everywhere else it just pauses. */
const PHONE = 'audioSession' in navigator && navigator.maxTouchPoints > 1;
const TOUCH = PHONE || window.matchMedia('(pointer: coarse)').matches;
let asleep = false;
let pulse = 0;
let ticked = 0;
/** When the pulse asked for a frame that hasn't come (0: none is due), and how many pulses have passed since. */
let asked = 0;
let missed = 0;
/** When the pulse came late, in the last 10 s. */
let late: number[] = [];
/** When the timer came too late to write a beat, in the last 10 s. */
let starved: number[] = [];
const PULSE_MS = 250;
let check = 0;
function sleep() {
  asleep = true;
  if (!PHONE) {
    /* Back before the pause took hold: wake() saw it still running, so ask again. */
    void ctx?.suspend().then(wake).catch(() => {});
    return;
  }
  halt();
  const old = ctx;
  ctx = null;
  if (old) void old.close().catch(() => {});
  session('auto');
}
function seen() {
  if (document.visibilityState === 'hidden') sleep();
  else if (!PHONE) {
    asleep = false;
    wake();
  }
}
/* Not every phone browser says the page was hidden. Left alone, the music then
   stutters on a locked phone: timers slow to about one a second, so each one
   writes a beat or so and the sound runs dry before the next. Four things give
   a locked phone away: the timers stood still, they keep coming late, they keep
   missing beats (enough to stutter, though not late enough to count), or they
   run while no frame is drawn. One long hiccup makes a single late pulse, and
   its frame comes before the next one, so that doesn't count. */
function beatHeart() {
  const now = Date.now();
  const gap = now - ticked;
  ticked = now;
  late = late.filter((t) => now - t < 10000);
  starved = starved.filter((t) => now - t < 10000);
  if (gap > 900) late.push(now);
  if (asked) missed++;
  if (!asleep && (gap > 5000 || starved.length >= 3 || late.length >= 3 || (missed >= 2 && now - asked > 1000))) sleep();
  if (!asked) {
    asked = now;
    requestAnimationFrame(drawn);
  }
}
/** A frame came, so the page is in view, unless the timers are still late. Only iPhones have to wait for a tap. */
function drawn() {
  asked = missed = 0;
  if (asleep && !PHONE && pulse && late.length < 3 && starved.length < 3) seen();
}
/* A tap means the page is in view, whatever visibilityState says. */
function lifted() {
  if (PHONE) beatHeart();
  if (asleep) {
    asleep = false;
    late = [];
    starved = [];
    missed = 0;
    if (asked) asked = Date.now();
    if (!ctx) {
      ac();
      restart?.();
    }
  }
  wake();
  if (PHONE) listen();
}
/** If the context's clock isn't moving 1.5 s after a tap, the next tap makes a new one. */
function listen() {
  const c = ctx;
  if (!c || check) return;
  const t = c.currentTime;
  check = window.setTimeout(() => {
    check = 0;
    if (c === ctx && c.currentTime === t) sleep();
  }, 1500);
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

/* ---------- The music ----------
   One song for the whole game (song.ts), one beat after another without a
   break. In the gym the beats are the rep metronome's: the kick lands exactly
   on each one, so the music itself is a timing cue. In a meet the music keeps
   its own beat, faster once a fighter is nearly out of cred, and the
   metronome picks it up again from there afterwards. */

/** Full is loud enough to carry with the dings still reading over it; low sits about 8 dB under that, in the background. */
const MUSIC_GAIN = { low: 0.045, full: 0.11 };
let volume = MUSIC_GAIN.low;

let timer = 0;
let master: GainNode | null = null;
let fight: Fight | null = null;
/** A beat of the fight: 150 BPM from the bell, 170 in the red (the gym is 120). */
const FIGHT_MS = { calm: 800, rush: 706 };
/** How far ahead beats are scheduled, on top of what the speakers add (Bluetooth ones take 200 ms and more). */
const AHEAD_MS = 250;
const TICK_MS = 50;
const latency = (c: AudioContext) => (c.outputLatency || 0) + (c.baseLatency || 0);
const ahead = () => AHEAD_MS + (ctx ? Math.min(500, latency(ctx) * 1000) : 0);
/** A tempo change needs to be known this long before its beat. */
export const tempoNotice = () => ahead() + TICK_MS;

/** The song's place outlives a stop: turned off and on, it carries on from there. */
const song = conductor();
/** When the next beat that isn't written yet falls, and the last one that is. */
let upcoming: number | null = null;
let written: Plan | null = null;
let writtenAt = 0;
/** The first beat of the clock that comes after `last`, by its new tempo if that has begun by then. */
const beatAfter = (last: number, ck: MusicClock): [number, Omit<BeatClock, 'id'>] => {
  const on = (c: Omit<BeatClock, 'id'>) => c.t0 + Math.ceil((last + c.period / 2 - c.t0) / c.period) * c.period;
  const beat = on(ck);
  return ck.next && beat >= ck.next.t0 - 1 ? [Math.max(ck.next.t0, on(ck.next)), ck.next] : [beat, ck];
};
let handBack: (beat: number) => void = () => {};
/** Starts the music again as it was last started, or null while it's off. */
let restart: (() => void) | null = null;
/** The best set of instruments loaded so far for each tune. */
const kits = (): Kits => ({ gym: best('soundfont'), meet: best(fight?.kit ?? 'soundfont') });
/** The set for a meet he can enter next, if it isn't the usual one. */
let expected: Sampled | null = null;
/** Loads what the fight, or the next one, is played on, but only while the music is on. */
const fetchKit = () => { const kit = fight?.kit ?? expected; if (timer && ctx && kit) void load(ctx, kit); };

export const music = {
  /** The fight the music follows, or null for the gym. */
  meet(f: Fight | null) {
    const over = fight && !f, begins = !fight && f;
    fight = f;
    if (begins) fetchKit();
    if (over && upcoming !== null) handBack(upcoming);
  },
  /** The next beat still to be written (performance.now() time), or null while the music is off. */
  beat: () => upcoming,
  /** A meet with its own instruments is open (null: it isn't): loads them now, or once the music starts. */
  expect(kit: Sampled | null) {
    expected = kit;
    fetchKit();
  },
  /** The Pump is full: the band calls in the Drop Set that lands on `beat`, `period` ms after the one before it. */
  windUp(beat: number, period: number, streak: number) {
    if (!timer || !ctx || !master || ctx.state !== 'running' || fight || !written) return;
    const land = ctx.currentTime + (beat - performance.now()) / 1000 - latency(ctx);
    if (land > ctx.currentTime) wind(ctx, master, land, period, Math.round((beat - writtenAt) / period), streak, written);
  },
  /** Sets how loud the tune plays, gliding there if it's already running. */
  level(l: 'low' | 'full') {
    volume = MUSIC_GAIN[l];
    if (master && ctx) master.gain.setTargetAtTime(volume, ctx.currentTime, 0.08);
  },
  /** Starts the loop on the beat clock (times are performance.now()). After a meet, `back` gets the beat the clock has to carry on from.
      `left`: the Perfects missing from a full Pump. */
  start(clock: () => MusicClock, streak: () => number, back: (beat: number) => void, left: () => number) {
    restart = () => music.start(clock, streak, back, left);
    const c = ac();
    if (!c || timer) return;
    master = c.createGain();
    master.gain.value = volume;
    master.connect(c.destination);
    const out = master;
    handBack = back;
    /* Scheduled early by the output latency, so the kick is heard on the beat.
       A beat that can't be on time any more is skipped: null. */
    const when = (beat: number, now: number) => {
      const at = c.currentTime + (beat - now) / 1000 - latency(c);
      return c.state === 'running' && at >= c.currentTime - 0.005 ? Math.max(at, c.currentTime) : null;
    };
    void load(c, 'soundfont');
    let was = streak();
    written = null;
    timer = window.setInterval(() => {
      const now = performance.now();
      const ck = clock();
      const n = streak();
      /* The streak broke: the band falls out now, mid-beat, and only the drums and bass carry on. */
      if (n < was && was >= 3 && !fight && written?.gym && !written.gym.only) fallOut(c, out, c.currentTime);
      was = n;
      if (upcoming === null) writtenAt = now - ck.period / 2;
      let dry = false;
      for (;;) {
        /* The beat where the tempo changes already belongs to the new clock. Worked out afresh every time: a Perfect can still
           push the end of a Drop Set back after its beat is written. */
        const [beat, cur] = beatAfter(writtenAt, ck);
        if (upcoming === null || !fight || !written?.meet) upcoming = beat;
        if (upcoming >= now + ahead()) break;
        /* A skipped beat still counts, so the song is always where it should be. */
        written = song({ streak: n, left: left(), drop: cur.drop, fight, kits: kits() });
        const period = fight && written.meet ? (written.meet.rush ? FIGHT_MS.rush : FIGHT_MS.calm) : cur.period;
        const at = when(upcoming, now);
        if (at !== null) play(c, out, at, period, written);
        else if (c.state === 'running') dry = true;
        writtenAt = upcoming;
        upcoming += period;
      }
      /* However many beats one hiccup costs, it counts once. */
      if (dry) starved.push(Date.now());
    }, TICK_MS);
    fetchKit();
  },
  stop() {
    restart = null;
    halt();
  },
};

/** Stops the loop, but `restart` can still start it again. */
function halt() {
  window.clearInterval(timer);
  timer = 0;
  upcoming = null;
  if (master && ctx) {
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
    const m = master;
    window.setTimeout(() => {
      m.disconnect();
      release(m);
    }, 400);
  }
  master = null;
}

/** Close the audio context when the game unmounts, so leaving the page frees it. */
export function shutdown() {
  music.stop();
  unload();
  const c = ctx;
  ctx = null;
  asleep = false;
  window.clearInterval(pulse);
  window.clearTimeout(check);
  pulse = check = 0;
  late = [];
  starved = [];
  for (const e of GESTURES) window.removeEventListener(e, lifted, true);
  document.removeEventListener('visibilitychange', seen);
  session('auto');
  if (c && c.state !== 'closed') void c.close().catch(() => {});
}
