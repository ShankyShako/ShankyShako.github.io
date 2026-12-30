import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { AnimationEvent, KeyboardEvent, PointerEvent, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { Bulk, Judge, MeetResult, MedalId, MusicLevel, NodeId, State } from './engine';
import {
  BEAT_MS,
  bodyStage,
  buyMedalPerk,
  buyNode,
  buyRobot,
  equipBonus,
  fmt,
  fmtRate,
  fmtTime,
  FORFEIT,
  fresh,
  hasGold,
  GOOD_MS,
  judgeTap,
  LOCKSTEP_AT,
  lockstepAt,
  robotMult,
  robotCycleS,
  surgePayout,
  MIRROR_WINDOW_MS,
  LOCKSTEP_STEP,
  maxLb,
  medalMult,
  meetName,
  meetOpen,
  meetReq,
  MEDAL_PERKS,
  MODEL_S_AT,
  MODEL_S_MULT,
  isModelS,
  tierOut,
  newRun,
  offline,
  offlineCapS,
  nodeCost,
  nodeName,
  PERKS,
  REP_MS,
  repBase,
  restore,
  rep,
  robotBulk,
  robotCost,
  robotCount,
  robotPayout,
  robotRate,
  ROBOTS,
  robotVisible,
  SAVE_KEY,
  streakBonus,
  tapesUnlocked,
  TREE,
  treeNode,
  treeReady,
} from './engine';
import { music, sfx, shutdown, tempoNotice, wake } from './audio';
import { atBeach } from './MeetBackdrop';
import type { BeatClock, MusicClock } from './audio';
import {
  ACTIVE_MS,
  burstActive,
  burstMult,
  DROP_MS,
  DROP_MS_LONG,
  VENT_MS,
  VENT_MS_OVERCLOCKED,
  DROP_PERFECT_MULT,
  DROP_WINDOW,
  dropPeriodMs,
  heatDelayMs,
  HEAT_COOL_MS,
  makeBurst,
  pickHot,
  cloudCovers,
  CLOUD_DRAIN,
  PUMP_PERFECTS,
  pumpAfter,
  pumpFull,
  pumpPlus,
  MOMENTUM_MS,
  MOMENTUM_MAX_MS,
  SURGE_EVERY,
  STEAM_PERFECTS,
  FRESH_AWAY_MS,
  FRESH_PERFECTS,
  FRESH_REPS,
  FRESH_MULT,
} from './fever';
import type { Burst } from './fever';
import { Meet } from './Meet';
import { PosterButton } from './PosterButton';
import { Daily } from './Daily';
import { parseDaily, withDaily } from './dailyRival';
import { rivalFor } from './battle';
import { ChadSprite } from './RivalSprite';
import { Locker, LockerProp } from './Locker';
import { unlockSkin } from './rivalArt';
import { GymBackdrop } from './GymBackdrop';
import { GymTV } from './GymTV';
import { SkillTree } from './SkillTree';
import { layoutBots } from './field';
import type { Stage } from './field';
import { createFx } from './fx';
import type { Fx } from './fx';
import './workout.css';
import './icons.css';

/* The game's own type: Bungee for big numbers and headers, Space Grotesk for
   labels. Loaded once, only when the game mounts. */
const FONTS = 'https://fonts.googleapis.com/css2?family=Bungee&family=Space+Grotesk:wght@500;600;700&display=swap';
function loadFonts() {
  if (typeof document === 'undefined' || document.getElementById('wk-fonts')) return;
  const l = document.createElement('link');
  l.id = 'wk-fonts';
  l.rel = 'stylesheet';
  l.href = FONTS;
  document.head.appendChild(l);
}

const icon = import.meta.glob('./art/icons/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
const iconSet = (n: string) => ({ src: icon[`./art/icons/${n}.webp`], srcSet: `${icon[`./art/icons/${n}@2x.webp`]} 2x` });

/* The owner's 2021 drawings, cropped and shrunk by
   assets-src/games/tools/workout_sprites.py. */
const art = import.meta.glob('./art/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
const sprite = (name: string) => art[`./art/${name}.webp`];
const lifterSrc = (s: State, frame: 1 | 2) => sprite(`${hasGold(s) ? 's' : ''}${bodyStage(s)}-${frame}`);
const BULKS: Bulk[] = [1, 10, 'max'];
/** Where the lifter stands by layout, whatever is animating: the middle of his floor line, and his width. */
const lifterBox = (el: HTMLElement) => ({ x: el.offsetLeft, y: el.offsetTop + el.offsetHeight, w: el.offsetWidth });

/* Every tier turns into the yellow Model S drawing at MODEL_S_AT copies. */
const robotSrc = (s: State, frame: 1 | 2, tier = 0) => sprite(`${isModelS(s, tier) ? 's' : ''}robot-${frame}`);

/** Set by load(): the save was last seen 30+ min ago (Fresh Arms). */
let longAway = false;

function load(): State {
  let s = fresh();
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      s = withDaily(restore(saved), parseDaily(saved?.daily));
    }
  } catch {
    /* No storage (private mode, blocked): the game runs without saving. */
  }
  const now = Date.now();
  longAway = now - s.lastSeen >= FRESH_AWAY_MS;
  /* Reloaded mid-meet: the meet counts as no lift, so it can't be re-rolled. */
  if (s.inMeet) s = newRun(s, FORFEIT);
  const away = s.away ?? offline(s, now);
  return { ...s, streak: 0, away, lastSeen: now };
}

/* One tab plays at a time. Each tab that opens the game writes its id here;
   the tab it replaces saves once and steps aside, and the new tab picks up
   that save. Without this, two tabs saving every 5 s overwrite each other. */
const TAB_KEY = 'workout-sim:tab';
/** How long after taking over a tab still picks up the old tab's last save. */
const ADOPT_MS = 3000;

function persist(s: State) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ ...s, streak: 0, lastSeen: Date.now() }));
  } catch {
    /* Full or blocked storage: keep playing. */
  }
}

/* Where the particles start, as fractions of the sprite box: the hands on the
   bar in frame 2, the lifter's head, and a robot's antenna tip. */
const HANDS = [
  { x: 0.61, y: 0.27 },
  { x: 0.72, y: 0.22 },
];
const HEAD = { x: 0.7, y: 0.36 };
const ANTENNA = { x: 0.45, y: 0.03 };
/** The antenna point on a robot sprite, mirrored for robots that face left. */
const antennaOf = (el: Element | null | undefined) => (el?.classList.contains('is-flip') ? { ...ANTENNA, x: 1 - ANTENNA.x } : ANTENNA);
const SWEAT_AT = LOCKSTEP_AT;
/** The longest robot cycle: random phases span it so they cover both cycle lengths. */
const ROBOT_CYCLE_MAX = 5;

const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

type Floater = { id: number; text: string; kind: 'perfect' | 'good' | 'off' | 'robot'; x: number };
const STAMP: Record<Judge, string> = { perfect: 'PERFECT!', good: 'GOOD', off: 'MISS' };
type Tab = 'robots' | 'tree' | 'meet' | 'locker';
type Hot = { idx: number; tier: number; until: number };

/** The first beat at or after `t`. */
const nextBeat = (ck: BeatClock, t: number) => ck.t0 + Math.ceil((t - ck.t0) / ck.period) * ck.period;

export default function WorkoutGame({ siteMusic = false }: { siteMusic?: boolean }) {
  const [run, setRun] = useState(0);
  const [elsewhere, setElsewhere] = useState(false);
  const displaced = useCallback(() => setElsewhere(true), []);
  const reload = useCallback(() => setRun((n) => n + 1), []);
  if (elsewhere) {
    return (
      <Elsewhere
        onPlay={() => {
          setElsewhere(false);
          reload();
        }}
      />
    );
  }
  /* A new key remounts the game, so it loads the save afresh. */
  return <Game key={run} siteMusic={siteMusic} onDisplaced={displaced} onStale={reload} />;
}

function Elsewhere({ onPlay }: { onPlay: () => void }) {
  return (
    <div className="wk-root">
      <div className="wk-scene">
        <GymBackdrop />
      </div>
      <div className="wk-overlay">
        <div className="wk-away" role="dialog" aria-modal="true" aria-labelledby="wk-elsewhere">
          <p className="wk-meet-kicker" id="wk-elsewhere">
            Open in another tab
          </p>
          <p className="wk-meet-note">The game is running in another tab, so this one paused to keep your save safe.</p>
          <button type="button" className="btn btn-solid wk-big" onClick={onPlay} autoFocus>
            Play here
          </button>
        </div>
      </div>
    </div>
  );
}

function Game({ siteMusic, onDisplaced, onStale }: { siteMusic: boolean; onDisplaced: () => void; onStale: () => void }) {
  const [s, setS] = useState<State>(load);
  const sRef = useRef(s);
  /* False once another tab has the game: this one must not save again. */
  const live = useRef(true);
  const commit = useCallback((next: State, save = false) => {
    sRef.current = next;
    setS(next);
    if (save && live.current) persist(next);
  }, []);

  useEffect(() => {
    const id = Math.random().toString(36).slice(2);
    const since = Date.now();
    try {
      localStorage.setItem(TAB_KEY, `${id}:${since}`);
    } catch {
      return;
    }
    /* Storage events only reach the other tabs, never the one that wrote. */
    const on = (e: StorageEvent) => {
      if (!live.current || !e.newValue) return;
      if (e.key === TAB_KEY && !e.newValue.startsWith(`${id}:`)) {
        persist(sRef.current);
        live.current = false;
        onDisplaced();
      } else if (e.key === SAVE_KEY && Date.now() - since < ADOPT_MS) {
        /* The old tab's last save. Write it back before reloading, in case this
           tab saved its older copy over it in the meantime. */
        live.current = false;
        try {
          localStorage.setItem(SAVE_KEY, e.newValue);
        } catch {
          /* Blocked storage: reload from what is there. */
        }
        onStale();
      }
    };
    window.addEventListener('storage', on);
    return () => window.removeEventListener('storage', on);
  }, [onDisplaced, onStale]);

  const [lowered, setLowered] = useState(false);
  const [stamp, setStamp] = useState<{ id: number; judge: Judge } | null>(null);
  const [shock, setShock] = useState<{ id: number; judge: Judge } | null>(null);
  const [floaters, setFloaters] = useState<Floater[]>([]);
  const [panel, setPanel] = useState<Tab | null>(null);
  const lifterAt = useRef<ReturnType<typeof lifterBox> | null>(null);
  const [bulk, setBulk] = useState<Bulk>(1);
  const [fs, setFs] = useState(false);
  const [meet, setMeet] = useState<{ max: number } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [said, setSaid] = useState('');
  const [hot, setHotState] = useState<Hot | null>(null);
  const [burst, setBurstState] = useState<{ b: Burst; idx: number } | null>(null);
  const [dropOn, setDropOn] = useState(false);
  const [, tick] = useState(0);

  /* The beat clock. A Drop Set swaps it for a faster one (new `id`), and the
     music and the ring follow. Not saved. */
  const clock = useRef<BeatClock>({ t0: performance.now(), period: BEAT_MS, id: 0, drop: false });
  const pending = useRef<{ at: number; next: Omit<BeatClock, 'id'>; oldBeat: number } | null>(null);
  const pump = useRef(0);
  const dropStart = useRef(0);
  const dropEnd = useRef(0);
  /** Drop Set Momentum: ms already added to this Drop Set. */
  const dropBonus = useRef(0);
  /** Syncopated Surge: Perfects counted while in Lockstep. */
  const surgeN = useRef(0);
  /** Fresh Arms: reps of x2 tap Gains left, and whether this mount applied the load-time flag. */
  const freshLeft = useRef(0);
  const freshApplied = useRef(false);
  /** Recent streaks for Robot Mirroring (best of the last 60 s). */
  const streakLog = useRef<{ t: number; streak: number }[]>([]);
  const lastStrobe = useRef(0);
  const hotRef = useRef<Hot | null>(null);
  const burstRef = useRef<Burst | null>(null);
  const botsRef = useRef<{ tier: number }[]>([]);
  /* Lockstep: robot sprites that count (not the red one), whether it's on, and the beat it last clanked on. */
  const syncN = useRef(0);
  const syncedRef = useRef(false);
  const syncClock = useRef(-1);
  const lastClank = useRef(-1);
  const fieldEl = useRef<HTMLDivElement>(null);
  const nextHeat = useRef(performance.now() + heatDelayMs(Math.random()));
  const pumpBar = useRef<HTMLSpanElement>(null);
  const strobe = useRef<HTMLDivElement>(null);
  const lastBeat = useRef(-1);
  const busy = useRef(false);
  const buffered = useRef<number | null>(null);
  const repTimers = useRef<number[]>([]);
  const lastTap = useRef(-1e9);
  const nextPay = useRef(performance.now() + robotCycleS(s) * 1000);
  const recent = useRef<{ t: number; g: number }[]>([]);
  const ids = useRef(0);
  const gestured = useRef(false);
  const meetRef = useRef(false);
  meetRef.current = meet !== null;

  const root = useRef<HTMLDivElement>(null);
  const gainsEl = useRef<HTMLSpanElement>(null);
  const target = useRef<HTMLDivElement>(null);
  const gym = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<Stage | null>(null);
  const shake = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLSpanElement>(null);
  const fxLayer = useRef<HTMLDivElement>(null);
  const fx = useRef<Fx | null>(null);
  const lastSpark = useRef(0);
  /* Each robot on the turf gets its own random phase, kept across renders. */
  const phases = useRef<number[]>([]);

  /* A point on an element, as px inside the particle layer. */
  const at = (el: Element | null | undefined, p: { x: number; y: number }) => {
    const box = fxLayer.current?.getBoundingClientRect();
    const r = el?.getBoundingClientRect();
    if (!box || !r) return null;
    return { x: r.left - box.left + r.width * p.x, y: r.top - box.top + r.height * p.y };
  };

  const announce = useCallback((msg: string) => setSaid((p) => (p === msg ? `${msg} ` : msg)), []);

  /* ---------- Overheating robots and the Drop Set (fever.ts) ---------- */

  const setHot = useCallback((h: Hot | null) => {
    hotRef.current = h;
    setHotState(h);
  }, []);

  /** Swap the beat clock for `next`, anchored on a beat of the old clock, once
      taps for that beat are all in. */
  const retime = useCallback((anchor: number, next: Omit<BeatClock, 'id' | 't0'>) => {
    const old = clock.current;
    pending.current = {
      at: anchor + GOOD_MS + 20,
      next: { ...next, t0: anchor },
      oldBeat: Math.round((anchor - old.t0) / old.period),
    };
  }, []);

  /** The beat clock for the music, with any tempo change that's coming. The end
      of a Drop Set is known before it's queued. */
  const musicClock = useCallback((): MusicClock => {
    const ck = clock.current;
    if (pending.current) return { ...ck, next: pending.current.next };
    if (ck.drop && dropEnd.current) return { ...ck, next: { t0: nextBeat(ck, dropEnd.current), period: BEAT_MS, drop: false } };
    return ck;
  }, []);

  /** After a meet the metronome picks up the music's beat, so the song never skips. */
  const rejoin = useCallback((beat: number) => {
    clock.current = { ...clock.current, ...pending.current?.next, t0: beat, id: clock.current.id + 1 };
    pending.current = null;
    lastBeat.current = -1e9;
  }, []);

  /** Back to the plain beat at once, with no Drop Set and no hot robot. */
  const cancelFever = useCallback(() => {
    /* The music may have written a beat of a Drop Set that's only just due. */
    const due = pending.current !== null;
    pending.current = null;
    pump.current = 0;
    dropStart.current = 0;
    dropEnd.current = 0;
    const ck = clock.current;
    if (ck.drop || due) clock.current = { t0: music.beat() ?? (ck.drop ? performance.now() : ck.t0), period: BEAT_MS, id: ck.id + 1, drop: false };
    lastBeat.current = -1e9;
    setDropOn(false);
    setHot(null);
  }, [setHot]);

  /** Best streak of the last 60 s, or the current one if higher (Robot Mirroring). */
  const mirrorBest = () => {
    const now = performance.now();
    const log = streakLog.current;
    while (log.length && now - log[0].t > MIRROR_WINDOW_MS) log.shift();
    return log.reduce((m, e) => Math.max(m, e.streak), sRef.current.streak);
  };

  /** Start a Drop Set on the beat at `anchor`. */
  const startDrop = useCallback(
    (cur: State, anchor: number) => {
      pump.current = 0;
      dropStart.current = anchor;
      dropEnd.current = anchor + (cur.tech.includes('longdrop') ? DROP_MS_LONG : DROP_MS);
      dropBonus.current = 0;
      retime(anchor, { period: dropPeriodMs(BEAT_MS), drop: true });
      setDropOn(true);
      announce(`Drop Set! The beat is faster and Perfect reps pay double for ${(dropEnd.current - anchor) / 1000} seconds.`);
      const { period } = clock.current;
      if (cur.sound) sfx.dropIn(anchor, period);
      music.windUp(anchor, period, cur.streak);
    },
    [retime, announce],
  );

  /** Vent the hot robot: by hand, or (Auto-Vent) by itself at half power. */
  const ventHot = useCallback(
    (h: Hot, auto: boolean) => {
      const cur = sRef.current;
      const ms = cur.tech.includes('overclock') ? VENT_MS_OVERCLOCKED : VENT_MS;
      const b = makeBurst(h.tier, isModelS(cur, 0), performance.now(), ms, cur.tech.includes('golden'), auto);
      burstRef.current = b;
      setBurstState({ b, idx: h.idx });
      setHot(null);
      if (!auto) wake();
      if (cur.sound) sfx.vent();
      const mult = Math.round(b.mult * 100) / 100;
      announce(
        `${auto ? 'Auto-vented at half power. ' : 'Vented. '}${b.all ? `All robots earn ×${mult}` : `${ROBOTS[b.tier].name}s earn ×${mult}`} for ${ms / 1000} seconds.`,
      );
      /* Steam-Powered Pump: a manual vent fills the Pump (outside a Drop Set). */
      if (!auto && cur.tech.includes('steam') && !clock.current.drop && dropEnd.current <= performance.now() && !pending.current) {
        pump.current = pumpPlus(pump.current, STEAM_PERFECTS);
        if (pumpFull(pump.current)) {
          const ck = clock.current;
          const t = performance.now();
          /* The next beat the music hasn't written yet. */
          const anchor = nextBeat(ck, t + tempoNotice());
          startDrop(cur, anchor);
        }
      }
    },
    [setHot, announce, startDrop],
  );

  /** Fresh Arms: back after 30+ min away, 12 of 15 Pump and x2 taps for a few reps. */
  const applyFresh = useCallback(() => {
    if (!sRef.current.tech.includes('fresharms') || dropEnd.current) return;
    pump.current = pumpPlus(0, FRESH_PERFECTS);
    freshLeft.current = FRESH_REPS;
    announce(`Fresh Arms. Pump starts at ${FRESH_PERFECTS} of 15, and your next ${FRESH_REPS} reps pay double.`);
  }, [announce]);

  const float = useCallback((text: string, kind: Floater['kind']) => {
    const id = ++ids.current;
    const x = kind === 'robot' ? 0 : Math.round((Math.random() - 0.5) * 40);
    setFloaters((f) => [...f.slice(-7), { id, text, kind, x }]);
    window.setTimeout(() => setFloaters((f) => f.filter((x) => x.id !== id)), 1000);
  }, []);

  /* ---------- Reps ---------- */

  const doRep = useCallback(
    (t: number) => {
      const cur = sRef.current;
      const ck = clock.current;
      const j = judgeTap(t, ck.t0, lastBeat.current, cur, ck.period, ck.drop ? DROP_WINDOW : 1);
      lastBeat.current = j.beat;
      const fresh2 = freshLeft.current > 0 && cur.tech.includes('fresharms');
      /* Chalk Cloud: 3 Pump pays for an off-beat. In a Drop Set the bar is the
         time left, so it pays with 3/15 of that, but never ends the set sooner
         than the music can follow. Moving both ends keeps the bar's scale. */
      const now = performance.now();
      const inDrop = dropEnd.current > now;
      const left = inDrop ? Math.min(1, (dropEnd.current - now) / (dropEnd.current - dropStart.current)) : pump.current;
      const shielded = j.judge === 'off' && cur.tech.includes('cloud') && cloudCovers(left);
      if (shielded && inDrop) {
        const pay = Math.min(((dropEnd.current - dropStart.current) * CLOUD_DRAIN) / PUMP_PERFECTS, dropEnd.current - now - tempoNotice());
        dropStart.current -= pay;
        dropEnd.current -= pay;
      }
      const r = rep(cur, j.judge, ck.drop ? DROP_PERFECT_MULT : 1, syncN.current, fresh2 ? FRESH_MULT : 1, shielded);
      if (fresh2) freshLeft.current--;
      commit(r.s);
      if (r.s.streak > 0) streakLog.current.push({ t: performance.now(), streak: r.s.streak });
      /* Drop Set Momentum: each Perfect in a Drop Set extends it. */
      if (ck.drop && j.judge === 'perfect' && dropEnd.current && cur.tech.includes('momentum') && dropBonus.current < MOMENTUM_MAX_MS) {
        const add = Math.min(MOMENTUM_MS, MOMENTUM_MAX_MS - dropBonus.current);
        dropBonus.current += add;
        dropEnd.current += add;
      }
      /* Syncopated Surge: while in Lockstep, every 5th Perfect is one bonus lift from the top robot. */
      if (j.judge === 'perfect' && syncedRef.current && cur.tech.includes('surge')) {
        if (++surgeN.current % SURGE_EVERY === 0) {
          const now2 = performance.now();
          const g = surgePayout(r.s, (tier) => burstMult(burstRef.current, tier, now2), mirrorBest());
          if (g > 0) {
            commit({ ...sRef.current, gains: sRef.current.gains + g, runGains: sRef.current.runGains + g });
            float(`+${fmt(g)}`, 'robot');
            const top = botsRef.current.reduce((m, b) => Math.max(m, b.tier), -1);
            const el = fieldEl.current?.querySelector<HTMLElement>(`.wk-bot.is-t${top}`);
            const p = at(el, antennaOf(el));
            if (p) fx.current?.spark(p.x, p.y);
            if (cur.sound) sfx.clank();
          }
        }
      } else if (!syncedRef.current) surgeN.current = 0;
      /* The Pump meter: only fills outside a Drop Set. */
      if (!ck.drop && !inDrop) {
        pump.current = pumpAfter(pump.current, j.judge, cur.tech.includes('cloud'));
        if (pumpFull(pump.current)) {
          let anchor = ck.t0 + (j.beat + 1) * ck.period;
          while (anchor < now) anchor += ck.period;
          startDrop(cur, anchor);
        }
      }
      recent.current.push({ t: performance.now(), g: r.gain });

      const id = ++ids.current;
      setStamp({ id, judge: j.judge });
      float(`+${fmt(r.gain)}`, j.judge);
      /* The ring answers the tap: a gold burst on Perfect, a white one on Good, a red shake on a miss. */
      if (j.judge !== 'off') setShock({ id, judge: j.judge });
      else
        target.current?.animate(
          reduced()
            ? [{ borderColor: 'var(--wk-red)' }, { borderColor: 'var(--wk-red)', offset: 0.7 }, {}]
            : [{ translate: '0 0', borderColor: 'var(--wk-red)' }, { translate: '-5px 0' }, { translate: '5px 0' }, { translate: '-3px 0', borderColor: 'var(--wk-red)' }, { translate: '0 0' }],
          { duration: 280 },
        );
      /* The Gains number pops on every rep, and flashes gold on a Perfect. */
      const pop: Keyframe[] = reduced() ? [{}, {}] : [{ transform: 'scale(1)' }, { transform: 'scale(1.18)', offset: 0.4 }, { transform: 'scale(1)' }];
      if (j.judge === 'perfect') {
        pop[0].color = 'var(--wk-gold)';
        pop[pop.length - 2].color = 'var(--wk-gold)';
      }
      gainsEl.current?.animate(pop, { duration: j.judge === 'perfect' ? 260 : 140, easing: 'ease-out' });
      if (j.judge === 'perfect') {
        fx.current?.chalk(HANDS.map((p) => at(gym.current, p)).filter((p) => p !== null));
        if (!reduced()) shake.current?.animate([{ transform: 'none' }, { transform: 'translateY(2px)' }, { transform: 'none' }], { duration: 140 });
      }
      /* Squash and stretch: the bar lands, the drawing gives a little and
         springs back. Only the sprites, so the timing ring stays true. */
      const give = j.judge === 'perfect' ? 0.04 : j.judge === 'good' ? 0.018 : 0;
      if (give && !reduced())
        shake.current?.querySelectorAll('img, .wk-look').forEach((img) =>
          img.animate(
            [{ scale: `${1 + give} ${1 - give}` }, { scale: `${1 - give / 4} ${1 + give / 4}`, offset: 0.55 }, { scale: '1 1' }],
            { duration: 180, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' },
          ),
        );
      if (r.s.streak >= SWEAT_AT) {
        const h = at(gym.current, HEAD);
        if (h) fx.current?.sweat(h.x, h.y, r.s.streak >= SWEAT_AT * 2 ? 2 : 1);
      }
      if (r.broke > 0 && pill.current) {
        /* A broken streak: the tag shakes and flashes red (a 5+ streak), or just dims. */
        const red = r.broke >= 5 ? { backgroundColor: 'var(--wk-red)', color: '#fff' } : {};
        pill.current.animate(
          reduced()
            ? [{ opacity: 1, ...red }, { opacity: 0.5, ...red }, { opacity: 1 }]
            : [{ translate: '0 0', ...red }, { translate: '-4px 0', ...red }, { translate: '4px 0', ...red }, { translate: '-2px 0' }, { translate: '0 0' }],
          { duration: r.broke >= 5 ? 320 : 200 },
        );
      }
      if (cur.sound) {
        if (j.judge === 'perfect') sfx.perfect(r.s.streak);
        else if (j.judge === 'good') sfx.good();
        else if (r.broke >= 5) sfx.broke();
        else sfx.off();
      }

      busy.current = true;
      setLowered(true);
      repTimers.current = [
        window.setTimeout(() => setLowered(false), REP_MS / 2),
        window.setTimeout(() => {
          busy.current = false;
          const b = buffered.current;
          buffered.current = null;
          if (b !== null && !meetRef.current) doRep(b);
        }, REP_MS),
      ];
    },
    [commit, float, startDrop, announce],
  );

  const onTap = (t: number) => {
    gestured.current = true;
    wake();
    if (meetRef.current || sRef.current.away) return;
    lastTap.current = performance.now();
    if (busy.current) {
      if (buffered.current === null) buffered.current = t;
      return;
    }
    doRep(t);
  };

  const onPointer = (e: PointerEvent) => {
    if (e.button !== 0) return;
    onTap(e.timeStamp);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== ' ' && e.key !== 'Enter') return;
    e.preventDefault();
    if (!e.repeat) onTap(e.timeStamp);
  };

  /* ---------- The frame loop: approach ring, idle fade, robot payouts ---------- */

  useEffect(() => {
    let raf = 0;
    const loop = (now: number) => {
      /* A queued beat-clock swap (Drop Set start or end). */
      const pd = pending.current;
      if (pd && now >= pd.at) {
        pending.current = null;
        clock.current = { ...pd.next, id: clock.current.id + 1 };
        lastBeat.current = lastBeat.current === pd.oldBeat ? 0 : -1e9;
      }
      const ck = clock.current;
      const ph = (((now - ck.t0) % ck.period) + ck.period) % ck.period / ck.period;
      if (ring.current && !meetRef.current) {
        ring.current.style.transform = `scale(${1 + 1.25 * (1 - ph)})`;
        ring.current.style.opacity = String(Math.min(1, ph * 3.5));
      }
      root.current?.classList.toggle('is-idle', now - lastTap.current > 3000);

      /* Lockstep: synced robots lift once a beat, phase-locked to the beat clock; a soft clank on the off-beat. */
      if (syncedRef.current && !meetRef.current) {
        if (syncClock.current !== ck.id) {
          syncClock.current = ck.id;
          fieldEl.current?.style.setProperty('--sync-dur', `${ck.period}ms`);
          fieldEl.current?.style.setProperty('--sync-delay', `${-(((now - ck.t0) % ck.period) + ck.period) % ck.period}ms`);
          lastClank.current = Math.floor((now - ck.t0) / ck.period);
        }
        const bi = Math.floor((now - ck.t0) / ck.period);
        if (ph >= 0.5 && bi !== lastClank.current) {
          lastClank.current = bi;
          if (sRef.current.sound) sfx.clank();
        }
      } else syncClock.current = -1;

      /* Fever and heat stop for a meet or the away card. */
      const paused = meetRef.current || sRef.current.away !== null;
      if (paused && (ck.drop || pending.current || dropEnd.current || hotRef.current)) cancelFever();
      if (!paused) {
        /* The Pump bar: the meter, or the Drop Set draining. */
        const inDrop = now >= dropStart.current && now < dropEnd.current;
        if (pumpBar.current) {
          const w = now < dropStart.current ? 1 : inDrop ? (dropEnd.current - now) / (dropEnd.current - dropStart.current) : pump.current;
          pumpBar.current.style.width = `${Math.max(0, Math.min(1, w)) * 100}%`;
        }
        if (dropEnd.current && now >= dropEnd.current) {
          /* The same beat musicClock promised, even if this frame came late. */
          const next = nextBeat(ck, dropEnd.current);
          dropEnd.current = 0;
          dropStart.current = 0;
          setDropOn(false);
          retime(next, { period: BEAT_MS, drop: false });
          announce('Drop Set over. The beat is back to normal.');
          if (sRef.current.sound) sfx.dropOut();
        }
        /* A faint flash on every Drop Set beat. */
        if (ck.drop && !reduced()) {
          const bi = Math.floor((now - ck.t0) / ck.period);
          if (bi !== lastStrobe.current) {
            lastStrobe.current = bi;
            strobe.current?.animate([{ opacity: 0.22 }, { opacity: 0 }], { duration: 260, easing: 'ease-out' });
          }
        }
        /* Overheat: one robot every 45 to 60 s while the player is active. */
        const h = hotRef.current;
        if (h) {
          if (now >= h.until || botsRef.current[h.idx]?.tier !== h.tier) {
            /* Auto-Vent (medal perk): an unvented robot vents itself at half power. */
            if (now >= h.until && botsRef.current[h.idx]?.tier === h.tier && sRef.current.mperks.includes('autovent')) ventHot(h, true);
            else {
              setHot(null);
              announce('The robot cooled off.');
            }
          }
        } else if (now >= nextHeat.current) {
          nextHeat.current = now + heatDelayMs(Math.random());
          const n = botsRef.current.length;
          if (n > 0 && robotCount(sRef.current) > 0 && now - lastTap.current < ACTIVE_MS) {
            const idx = pickHot(n, Math.random());
            setHot({ idx, tier: botsRef.current[idx].tier, until: now + HEAT_COOL_MS });
            announce('A robot is overheating. Vent it for a Gains burst.');
          }
        }
      }

      if (!meetRef.current && now >= nextPay.current) {
        const cycleMs = robotCycleS(sRef.current) * 1000;
        const cycles = Math.min(12, Math.floor((now - nextPay.current) / cycleMs) + 1);
        nextPay.current += cycles * cycleMs;
        const cur = sRef.current;
        if (robotCount(cur) > 0) {
          const g = robotPayout(cur, (tier) => burstMult(burstRef.current, tier, now), mirrorBest()) * cycles;
          commit({ ...cur, gains: cur.gains + g, runGains: cur.runGains + g });
          float(`+${fmt(g)}`, 'robot');
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const sec = window.setInterval(() => tick((n) => n + 1), 1000);
    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(sec);
    };
  }, [commit, float, cancelFever, retime, announce, setHot, ventHot]);

  /* ---------- Saving and offline time ---------- */

  useEffect(() => {
    const save = () => live.current && persist(sRef.current);
    let hiddenAt = 0;
    const vis = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAt = Date.now();
        save();
        return;
      }
      /* Under a minute hidden, the robot loop catches up on its own (up to
         12 cycles). Longer, and the time is paid by the away card instead. */
      const cur = sRef.current;
      if (hiddenAt && !cur.away) {
        const away = offline({ ...cur, lastSeen: hiddenAt }, Date.now());
        if (away) {
          nextPay.current = performance.now() + robotCycleS(cur) * 1000;
          commit({ ...cur, away }, true);
        }
        if (Date.now() - hiddenAt >= FRESH_AWAY_MS) applyFresh();
      }
    };
    const every = window.setInterval(save, 5000);
    document.addEventListener('visibilitychange', vis);
    window.addEventListener('pagehide', save);
    gym.current?.focus({ preventScroll: true });
    /* Show the sprites without a flash when the body or plates change. */
    Object.values(art).forEach((src) => {
      const img = new Image();
      img.src = src;
    });
    return () => {
      save();
      window.clearInterval(every);
      document.removeEventListener('visibilitychange', vis);
      window.removeEventListener('pagehide', save);
    };
  }, [commit, applyFresh]);

  /* Fresh Arms for a load after 30+ min away (once per mount). */
  useEffect(() => {
    if (freshApplied.current) return;
    freshApplied.current = true;
    if (longAway) {
      longAway = false;
      applyFresh();
    }
  }, [applyFresh]);

  /* Dev-only hook for the browser tests: read the beat clock, force an overheat. */
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    (window as unknown as { __wk?: unknown }).__wk = {
      clock: () => clock.current,
      heatNow: () => {
        nextHeat.current = 0;
      },
      pump: () => pump.current,
      dropLeft: () => Math.max(0, dropEnd.current - performance.now()),
    };
  }, []);

  useEffect(loadFonts, []);

  /* The particle pool lives for as long as the game does. */
  useEffect(() => {
    if (!fxLayer.current) return;
    const f = createFx(fxLayer.current);
    fx.current = f;
    return () => {
      f.destroy();
      fx.current = null;
    };
  }, []);

  /* A robot starts a lift each time its frame cycle wraps: sparks off its
     antenna, a few a second at most across the whole turf. */
  const onBotLift = (e: AnimationEvent) => {
    if (e.animationName !== 'wk-bot-down' || meetRef.current) return;
    const now = performance.now();
    if (now - lastSpark.current < 350) return;
    lastSpark.current = now;
    const bot = (e.target as HTMLElement).parentElement;
    const p = at(bot, antennaOf(bot));
    if (p) fx.current?.spark(p.x, p.y);
  };

  /* Leaving the page: drop pending rep timers and free the audio context. */
  useEffect(
    () => () => {
      repTimers.current.forEach((id) => window.clearTimeout(id));
      shutdown();
    },
    [],
  );

  /* ---------- Music: locked to the beat clock, after a gesture ---------- */

  /* Until the player picks a level, follow the rest of the site: low if they
     had its music playing when they pressed Play, otherwise off. */
  const musicLevel = s.music ?? (siteMusic ? 'low' : 'off');
  const musicOn = musicLevel !== 'off';
  useEffect(() => {
    if (musicLevel !== 'off') music.level(musicLevel);
  }, [musicLevel]);
  useEffect(() => {
    if (!musicOn) return;
    const start = () => music.start(musicClock, () => sRef.current.streak, rejoin, () => (clock.current.drop || pending.current ? 0 : Math.ceil((1 - pump.current) * PUMP_PERFECTS - 1e-3)));
    if (gestured.current) start();
    else {
      const first = () => {
        gestured.current = true;
        start();
      };
      window.addEventListener('pointerdown', first, { once: true });
      window.addEventListener('keydown', first, { once: true });
      return () => {
        window.removeEventListener('pointerdown', first);
        window.removeEventListener('keydown', first);
        music.stop();
      };
    }
    return () => music.stop();
  }, [musicOn]);
  /* The beach meet has its own instruments: load them once he can enter it. */
  const beachNext = meetOpen(s) && atBeach(s.meet);
  useEffect(() => {
    music.expect(beachNext ? 'console90s' : null);
  }, [beachNext]);

  /* ---------- Buying ---------- */

  const buy = (next: State | null, msg: string) => {
    if (!next) return;
    commit(next, true);
    if (next.sound) sfx.buy();
    announce(msg);
  };

  const buyTreeNode = (id: NodeId) => {
    const cur = sRef.current;
    const n = treeNode(id);
    const gear = n.kind === 'gear' || n.kind === 'repeat';
    const msg = gear
      ? `Bought ${nodeName(cur, id)}. Reps now worth ${fmt(repBase(cur) + equipBonus(cur.equip))} base.`
      : `Learned ${nodeName(cur, id)}.`;
    buy(buyNode(cur, id), msg);
  };

  const buyMedal = (id: MedalId) => {
    const cur = sRef.current;
    const next = buyMedalPerk(cur, id);
    buy(next, `Bought ${MEDAL_PERKS.find((m) => m.id === id)?.name ?? id}. It stays through every meet.`);
  };

  const closeTree = () => {
    setPanel(null);
    window.setTimeout(() => gym.current?.focus({ preventScroll: true }), 0);
  };

  const vent = () => {
    const h = hotRef.current;
    if (h) ventHot(h, false);
  };

  const buyRobots = (t: number) => {
    const cur = sRef.current;
    const next = buyRobot(cur, t, bulk);
    if (!next) return;
    const { name } = ROBOTS[t];
    const n = next.robots[t];
    const got = n - cur.robots[t];
    const bought = got === 1 ? `Bought a ${name}.` : `Bought ${got} × ${name}.`;
    buy(next, !isModelS(cur, t) && isModelS(next, t) ? `${bought} All ${n} are now ${name} Model S: each earns double.` : `${bought} You have ${n}.`);
  };

  const buyFirstRobot = () => buy(buyRobot(sRef.current, 0), 'Bought a Robo-Helper. You have 1.');

  const collect = () => {
    const cur = sRef.current;
    if (!cur.away) return;
    const g = cur.away.gains;
    commit({ ...cur, gains: cur.gains + g, runGains: cur.runGains + g, away: null }, true);
    nextPay.current = performance.now() + robotCycleS(cur) * 1000;
    announce(`Collected ${fmt(g)} Gains.`);
    gym.current?.focus({ preventScroll: true });
  };

  const finishMeet = (res: MeetResult, wear: boolean) => {
    /* A win puts the rival's look in the Locker, and on CHAD if he asked. */
    const beat = res.place > 0 ? rivalFor(sRef.current.meet).name : null;
    const ran = newRun(sRef.current, res);
    const next = beat ? { ...unlockSkin(ran, beat), ...(wear ? { skin: beat } : {}) } : ran;
    commit(next, true);
    setMeet(null);
    setPanel(null);
    burstRef.current = null;
    lastBeat.current = -1;
    nextPay.current = performance.now() + robotCycleS(next) * 1000;
    streakLog.current = [];
    freshLeft.current = 0;
    announce(`New run. ${next.medals} medals: +${Math.round((medalMult(next) - 1) * 100)}% to all Gains.${beat ? ` ${wear ? `You're wearing ${beat}'s shoes.` : `${beat}'s shoes are in the Locker.`}` : ''}`);
    window.setTimeout(() => gym.current?.focus({ preventScroll: true }), 0);
  };

  const enterMeet = () => {
    if (!meetOpen(sRef.current)) return;
    buffered.current = null;
    setMeet({ max: maxLb(sRef.current) });
    announce(`Entered the ${meetName(sRef.current.meet)}.`);
  };

  const resetSave = () => {
    const keep = sRef.current;
    commit({ ...fresh(), sound: keep.sound, music: keep.music }, true);
    setConfirmReset(false);
    burstRef.current = null;
    setMeet(null);
    setPanel(null);
    announce('Save erased. Starting fresh.');
  };

  /* ---------- Full screen ---------- */

  useEffect(() => {
    const on = () => setFs(document.fullscreenElement !== null);
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  }, []);
  const canFs = typeof document !== 'undefined' && document.fullscreenEnabled;
  const toggleFs = () => {
    const stage = root.current?.closest<HTMLElement>('.game-stage') ?? root.current;
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    else void stage?.requestFullscreen().catch(() => {});
  };

  /* The robots' turf: the stage, the lifter, and panels that sit on the floor. */
  useEffect(() => {
    const el = scene.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    let raf = 0;
    const measure = () => {
      const sc = el.getBoundingClientRect();
      const lf = gym.current;
      if (!lf || !sc.width) return;
      lifterAt.current = lifterBox(lf);
      const blocks = [...(root.current?.querySelectorAll<HTMLElement>('.wk-dock') ?? [])]
        .map((b) => b.getBoundingClientRect())
        .filter((r) => r.width && r.bottom > sc.bottom - 40)
        .map((r) => ({ l: r.left - sc.left, r: r.right - sc.left, top: r.top - sc.top }));
      const narrow = sc.width < 700;
      setStage({
        w: sc.width,
        h: sc.height,
        lifterL: lf.offsetLeft - lf.offsetWidth / 2,
        lifterR: lf.offsetLeft + lf.offsetWidth / 2,
        blocks,
        rh: narrow ? Math.min(sc.height * 0.11, 84) : Math.min(sc.height * 0.15, 120),
        pad: Math.min(24, Math.max(12, sc.width * 0.02)),
      });
    };
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(measure);
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  /* The scene takes its new size beside a drawer in one step: resizing it a
     little every frame would lay the whole game out again each time. The lifter
     glides from where he stood. */
  useLayoutEffect(() => {
    const el = gym.current;
    const a = lifterAt.current;
    if (!el || !a) return;
    const b = lifterBox(el);
    lifterAt.current = b;
    if (reduced() || !b.w || (a.x === b.x && a.y === b.y && a.w === b.w)) return;
    el.animate([{ transform: `translate(${a.x - b.x}px, ${a.y - b.y}px) scale(${a.w / b.w})` }, { transform: 'none' }], {
      duration: 220,
      easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
    });
  }, [panel]);

  /* Escape closes an open shop panel. */
  useEffect(() => {
    if (!panel) return;
    const esc = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      /* A battle (the Daily runs inside the Meet drawer) handles its own keys. */
      if (root.current?.querySelector('.wk-overlay')) return;
      setPanel(null);
      /* Focus was inside the closed drawer: hand it back to the lifter. */
      if (!document.activeElement || document.activeElement === document.body || root.current?.querySelector('.wk-drawer')?.contains(document.activeElement))
        window.setTimeout(() => gym.current?.focus({ preventScroll: true }), 0);
    };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [panel]);

  /* ---------- Derived numbers ---------- */

  const now = performance.now();
  recent.current = recent.current.filter((r) => now - r.t < 5000);
  const tapRate = recent.current.reduce((a, r) => a + r.g, 0) / 5;
  const liveBurst = burst && burstActive(burst.b, now) ? burst : null;
  const cycleS = robotCycleS(s);
  const robRate = liveBurst ? robotPayout(s, (tier) => burstMult(liveBurst.b, tier, now), mirrorBest()) / cycleS : robotPayout(s, undefined, mirrorBest()) / cycleS;
  const perSec = tapRate + robRate;
  const req = meetReq(s.meet);
  const open = meetOpen(s);
  const progress = Math.min(1, s.runGains / req);
  const bonus = streakBonus(s);
  const bots = stage ? layoutBots(s.robots, stage) : [];
  botsRef.current = bots;
  const hotBot = hot ? bots[hot.idx] : undefined;
  const burstBot = liveBurst ? bots[liveBurst.idx] ?? bots[0] : undefined;
  const hasRobots = robotCount(s) > 0;
  /* Lockstep: from a streak of 15 (12 with Lockstep Drill), every visible robot but the overheating one lifts in unison. */
  const syncCount = bots.length - (hotBot ? 1 : 0);
  const synced = s.streak >= lockstepAt(s) && syncCount > 0 && !meet;
  const lockPct = Math.round(syncCount * LOCKSTEP_STEP * 100);
  syncN.current = syncCount;
  syncedRef.current = synced;
  const wasSynced = useRef(false);
  useEffect(() => {
    if (synced && !wasSynced.current) announce(`Lockstep. ${syncCount} ${syncCount === 1 ? 'robot lifts' : 'robots lift'} on your beat: plus ${lockPct} percent Gains.`);
    if (!synced && wasSynced.current && sRef.current.sound) sfx.clatter();
    wasSynced.current = synced;
    // Announce only when it starts; the count changing mid-run stays quiet.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [synced]);

  const ready = treeReady(s);
  const nextCost = TREE.filter((n) => n.kind !== 'root' && nodeCost(s, n.id) > s.gains).reduce((m, n) => Math.min(m, nodeCost(s, n.id)), Infinity);
  const canRobot = ROBOTS.some((_, t) => robotVisible(s, t) && s.gains >= robotCost(t, s.robots[t], s));

  const modelS = isModelS(s, 0);
  const tiles: { id: Tab; label: string; sub: string; dot: boolean; icon: ReactNode }[] = [
    {
      id: 'robots',
      label: 'Robots',
      sub: robotCount(s) ? `${robotCount(s)} · +${fmtRate(robotRate(s))}/s` : `First one ${robotCost(0, 0)}`,
      dot: canRobot,
      icon: <RoboHead src={sprite(modelS ? 'srobot-1' : 'robot-1')} />,
    },
    {
      id: 'tree',
      label: 'Skill Tree',
      sub: ready > 0 ? `${ready} ready` : Number.isFinite(nextCost) ? `Next at ${fmt(nextCost)}` : 'All learned',
      dot: ready > 0,
      icon: (
        <svg className="wk-tree-icon" viewBox="-14.5 -14.5 29 29" width="40" height="40">
          <polygon points="5,0 2.5,4.33 -2.5,4.33 -5,0 -2.5,-4.33 2.5,-4.33" transform="translate(0 -4.4)" />
          <polygon points="5,0 2.5,4.33 -2.5,4.33 -5,0 -2.5,-4.33 2.5,-4.33" transform="translate(-7.5 4.4)" />
          <polygon points="5,0 2.5,4.33 -2.5,4.33 -5,0 -2.5,-4.33 2.5,-4.33" transform="translate(7.5 4.4)" />
        </svg>
      ),
    },
    {
      id: 'meet',
      label: 'Meet',
      sub: open ? 'Ready to enter' : `${Math.floor(progress * 100)}% there`,
      dot: open,
      icon: <span className="wk-medal"><img {...iconSet('medal')} alt="" draggable={false} /><b>{s.medals}</b></span>,
    },
  ];
  const TITLES: Record<Tab, string> = { robots: 'Robots', tree: 'Skill Tree', meet: meetName(s.meet), locker: 'Locker' };
  const streakTier = synced ? ' is-lock' : s.streak >= 5 ? ' is-hot' : s.streak > 0 ? ' is-on' : '';

  /* Space lifts from anywhere in the game, so shopping in a drawer never
     stops the set; Enter still presses whatever button has focus. Text
     fields and the battle and away dialogs keep their own keys. */
  const onRootKey = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement;
    if (t.closest('input, textarea, select, [role="dialog"]')) return;
    if (t !== gym.current && t.closest('button, a')) {
      if (e.key !== ' ') return;
      e.preventDefault();
      if (!e.repeat) onTap(e.timeStamp);
      return;
    }
    onKey(e);
  };

  const meetProgress = (
    <>
      <span className="wk-meetbar-text">
        <strong>{meetName(s.meet)}</strong>
        <span>{open ? 'is open' : `${fmt(s.runGains)} / ${fmt(req)}`}</span>
      </span>
      <span className="wk-bar" aria-hidden="true">
        <span style={{ width: `${progress * 100}%` }} />
      </span>
    </>
  );

  return (
    <div
      ref={root}
      className={`wk-root${panel ? ` has-panel is-panel-${panel}` : ''}${fs ? ' is-fs' : ''}${dropOn ? ' is-drop' : ''}${meet ? ' is-meet' : ''}`}
      onKeyDown={onRootKey}
    >
      {/* The scene: the whole stage is the tap target. It shrinks beside (or
          above) an open drawer, so the lifter and the ring are never covered. */}
      <div className="wk-scene" ref={scene} onPointerDown={onPointer}>
        <GymBackdrop meets={s.meet} />
        <LockerProp s={s} open={panel === 'locker'} onOpen={() => setPanel((p) => (p === 'locker' ? null : 'locker'))} />
        <GymTV unlocked={tapesUnlocked(s)} interactive={s.reps > 0} paused={meet !== null} />
        <div
          ref={gym}
          className="wk-lifter"
          tabIndex={0}
          role="button"
          aria-label="Lift. Press Space or Enter on the beat, when the shrinking ring meets the gold ring."
        >
          <div className={`wk-ground${lowered ? ' is-down' : ''}`} aria-hidden="true" />
          <div className="wk-shake" ref={shake}>
            <ChadSprite s={s} frame={1} className={lowered ? '' : 'is-on'} />
            <ChadSprite s={s} frame={2} className={lowered ? 'is-on' : ''} />
            <div className="wk-target" ref={target} aria-hidden="true">
              <div className="wk-approach" ref={ring} />
              {shock && <div key={shock.id} className={`wk-shock is-${shock.judge}`} />}
            </div>
            {stamp && (
              <span key={stamp.id} className={`wk-stamp is-${stamp.judge}`} aria-hidden="true">
                {STAMP[stamp.judge]}
              </span>
            )}
            <div className="wk-floats" aria-hidden="true">
              {floaters
                .filter((f) => f.kind !== 'robot')
                .map((f) => (
                  <span key={f.id} className={`wk-float is-${f.kind}`} style={{ ['--x' as string]: `${f.x}px` }}>
                    {f.text}
                  </span>
                ))}
            </div>
          </div>
        </div>

        {!hasRobots ? (
          <div className="wk-robots is-ghost">
            <button
              type="button"
              className={`wk-ghost${s.gains >= robotCost(0, 0) ? ' is-ready' : ''}`}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => (s.gains >= robotCost(0, 0) ? buyFirstRobot() : setPanel('robots'))}
            >
              <span className="wk-robot">
                <img src={robotSrc(s, 1)} alt="" draggable={false} />
              </span>
              <span className="wk-ghost-pill">Robo-Helper · {robotCost(0, 0)} Gains</span>
            </button>
          </div>
        ) : (
          <div ref={fieldEl} className="wk-field" aria-hidden="true" style={{ ['--cycle' as string]: `${cycleS}s` }} onAnimationIteration={onBotLift}>
            {bots.map((b, i) => (
              <span
                key={i}
                className={`wk-bot is-t${b.tier}${isModelS(s, b.tier) ? ' is-s' : ''}${b.flip ? ' is-flip' : ''}${hot?.idx === i ? ' is-hot' : synced ? ' is-sync' : ''}`}
                style={{ left: b.x, bottom: b.bottom, height: b.height, zIndex: b.z, ['--delay' as string]: `${(phases.current[i] ??= -Math.random() * ROBOT_CYCLE_MAX).toFixed(2)}s` }}
              >
                <img className="wk-bot-up" src={robotSrc(s, 1, b.tier)} alt="" draggable={false} />
                <img className="wk-bot-down" src={robotSrc(s, 2, b.tier)} alt="" draggable={false} />
                {i === bots.length - 1 &&
                  floaters
                    .filter((f) => f.kind === 'robot')
                    .map((f) => (
                      <span key={f.id} className="wk-float is-robot">
                        {f.text}
                      </span>
                    ))}
              </span>
            ))}
          </div>
        )}
        {hotBot && (
          <button
            type="button"
            className="wk-vent"
            aria-label="Vent the overheating robot"
            style={{ left: hotBot.x, bottom: hotBot.bottom, height: hotBot.height, zIndex: 50 }}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={vent}
          >
            <i className="wk-steam" />
            <i className="wk-steam" />
            <i className="wk-steam" />
          </button>
        )}
        {liveBurst && burstBot && (
          <span className="wk-burst" aria-hidden="true" style={{ left: burstBot.x, bottom: burstBot.bottom + burstBot.height + 4, zIndex: 51 }}>
            ×{Math.round(liveBurst.b.mult * 100) / 100} · {Math.max(1, Math.ceil((liveBurst.b.until - now) / 1000))}s
          </span>
        )}
        {dropOn && <div className="wk-strobe" ref={strobe} aria-hidden="true" />}
        <div className="wk-fx" ref={fxLayer} aria-hidden="true" />
        {s.reps === 0 && <p className="wk-hint">Tap anywhere when the shrinking ring meets the gold one</p>}
      </div>

      {/* The HUD: one slim bar across the top. */}
      <section className="wk-hud" aria-label="Score">
        <Link to="/games" className="wk-exit" aria-label="Leave the game, back to all games">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M19 12H5M11 6l-6 6 6 6" />
          </svg>
          <span className="wk-exit-text">Games</span>
        </Link>
        <div className="wk-gains">
          <span className="wk-gains-row">
            <span className="visually-hidden">Gains: </span>
            <span className="wk-big-num" ref={gainsEl}>
              {fmt(s.gains)}
            </span>
            <svg className="wk-gains-icon" viewBox="0 0 32 16" width="28" height="14" aria-hidden="true">
              <rect x="1" y="3" width="5" height="10" rx="1.5" />
              <rect x="6" y="1" width="5" height="14" rx="1.5" />
              <rect x="11" y="6.5" width="10" height="3" />
              <rect x="21" y="1" width="5" height="14" rx="1.5" />
              <rect x="26" y="3" width="5" height="10" rx="1.5" />
            </svg>
          </span>
          <span className="wk-rate">+{fmtRate(perSec)}/s</span>
        </div>
        <div className="wk-hud-stats">
          <span>
            1RM <b>{maxLb(s)} lb</b>
          </span>
          <span className="wk-hud-medals" title="Medals">
            <img {...iconSet('medal')} alt="" draggable={false} />
            <b>{s.medals}</b>
            <span className="visually-hidden"> medals</span>
          </span>
        </div>

        <div className="wk-hud-mid">
          <span className="wk-streak-wrap">
            <span ref={pill} className={`wk-streak${streakTier}`}>
              <span className="wk-streak-label">Streak</span> <b>{s.streak}</b>
              <small> +{Math.round(bonus * 100)}%</small>
            </span>
            {synced && <span className="wk-lock">Lockstep +{lockPct}%</span>}
          </span>
          <div
            className={`wk-pump${dropOn ? ' is-drop' : ''}`}
            role="progressbar"
            aria-label="Pump meter"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={dropOn ? 100 : Math.round(pump.current * 100)}
            aria-valuetext={dropOn ? 'Drop Set on' : undefined}
          >
            <span className="wk-pump-label">{dropOn ? `Drop Set ×${DROP_PERFECT_MULT}!` : 'Pump'}</span>
            <span className="wk-pump-bar">
              <span className="wk-pump-fill" ref={pumpBar} />
              <span className="wk-pump-ticks" />
            </span>
          </div>
        </div>

        <button
          type="button"
          className={`wk-meetbar${open ? ' is-open' : ''}`}
          aria-label={`${meetName(s.meet)}: ${open ? 'open' : `${fmt(s.runGains)} of ${fmt(req)} Gains`}. Open the Meet tab.`}
          aria-expanded={panel === 'meet'}
          onClick={() => setPanel((p) => (p === 'meet' ? null : 'meet'))}
        >
          {meetProgress}
        </button>

        <div className="wk-controls">
          <Toggle on={musicOn} label="Music" state={musicLevel} onClick={() => commit({ ...s, music: NEXT_MUSIC[musicLevel] }, true)}>
            {musicLevel === 'low' ? (
              <>
                <path d="M12 18V4c0 4 6 4 6 9" />
                <circle cx="9" cy="18" r="3" />
              </>
            ) : (
              <>
                <path d="M9 18V5l11-2v13" />
                <circle cx="6" cy="18" r="3" />
                <circle cx="17" cy="16" r="3" />
              </>
            )}
            {!musicOn && <path d="M3 3l18 18" />}
          </Toggle>
          <Toggle on={s.sound} label="Sound effects" onClick={() => commit({ ...s, sound: !s.sound }, true)}>
            <path d="M11 5 6 9H2v6h4l5 4V5z" />
            {s.sound ? <path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" /> : <path d="m16 9 6 6m0-6-6 6" />}
          </Toggle>
          {canFs && (
            <Toggle on={fs} label="Full screen" onClick={toggleFs} className="wk-fs">
              {fs ? <path d="M9 3v6H3M15 3v6h6M9 21v-6H3M15 21v-6h6" /> : <path d="M3 9V3h6M21 9V3h-6M3 15v6h6M21 15v6h-6" />}
            </Toggle>
          )}
        </div>
      </section>

      {/* The shop: a dock bottom left (a tab bar on phones). */}
      <nav className="wk-dock" aria-label="Shop">
        {tiles.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`wk-tile is-${t.id}${panel === t.id ? ' is-open' : ''}${t.dot ? ' is-ready' : ''}`}
            aria-expanded={panel === t.id}
            aria-controls={t.id === 'tree' ? 'wk-tree' : 'wk-flyout'}
            onClick={() => setPanel((p) => (p === t.id ? null : t.id))}
          >
            <span className="wk-tile-icon" aria-hidden="true">
              {t.icon}
            </span>
            <span className="wk-tile-text">
              <span className="wk-tile-label">{t.label}</span>
              <span className="wk-tile-sub">{t.sub}</span>
            </span>
            {t.dot && <span className="wk-dot" aria-label={t.id === 'meet' ? ' (open)' : ' (can buy)'} />}
          </button>
        ))}
      </nav>

      {panel && panel !== 'tree' && (
        <section className="wk-drawer wk-flyout" id="wk-flyout" aria-label={TITLES[panel]}>
          <header className="wk-flyout-head">
            <h2>{TITLES[panel]}</h2>
            {panel === 'robots' && !meet && (
              <div className="wk-bulk" role="group" aria-label="How many to buy at once">
                {BULKS.map((b) => (
                  <button key={b} type="button" aria-pressed={bulk === b} onClick={() => setBulk(b)}>
                    {b === 'max' ? 'Max' : `×${b}`}
                  </button>
                ))}
              </div>
            )}
            <button type="button" className="wk-close" aria-label="Close" onClick={() => setPanel(null)}>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </header>
          <div className="wk-panel">
            {meet && <p className="wk-panel-lead wk-closed">The shop is closed during the meet. Everything here resets after it, except medals and perks.</p>}
            {!meet && panel === 'robots' && (
              <>
                <p className="wk-panel-lead">
                  Robots lift every {cycleS} s, even while you're away (at {s.mperks.includes('night') ? 'three-quarter' : 'half'} speed, up to {offlineCapS(s) / 3600} h). Now: <strong>{fmtRate(robotRate(s))}/s</strong>.
                </p>
                {ROBOTS.map((r, t) =>
                  robotVisible(s, t) ? (
                    <Card
                      key={r.name}
                      icon={<img className={`wk-card-robot is-t${t}${isModelS(s, t) ? ' is-s' : ''}`} src={sprite(isModelS(s, t) ? 'srobot-1' : 'robot-1')} alt="" />}
                      name={isModelS(s, t) ? `${r.name} Model S` : r.name}
                      owned={s.robots[t]}
                      effect={`+${fmt(Math.max(1, Math.round(tierOut(s, t) * robotMult(s))))} a lift${isModelS(s, t) ? '' : ` · Model S (×${MODEL_S_MULT}) at ${MODEL_S_AT}`}`}
                      cost={robotBulk(s, t, bulk).cost}
                      count={robotBulk(s, t, bulk).n}
                      gains={s.gains}
                      onBuy={() => buyRobots(t)}
                    />
                  ) : null,
                )}
              </>
            )}

            {!meet && panel === 'locker' && <Locker s={s} onPick={(skin) => commit({ ...sRef.current, skin }, true)} />}

            {!meet && panel === 'meet' && (
              <div className="wk-meet-tab">
                {/* On phones the HUD has no room for these: the Meet tab carries them. */}
                <div className={`wk-meet-progress${open ? ' is-open' : ''}`}>{meetProgress}</div>
                <p className="wk-panel-lead">
                  Opens at <strong>{fmt(req)}</strong> Gains this run. A Pokémon-style battle against this meet's rival: win the throw, pick the weight, stop the needle in the green.
                </p>
                <dl className="wk-facts">
                  <div>
                    <dt>Your max</dt>
                    <dd>{maxLb(s)} lb</dd>
                  </div>
                  <div>
                    <dt>Medals</dt>
                    <dd>
                      {s.medals} · +{Math.round((medalMult(s) - 1) * 100)}%
                    </dd>
                  </div>
                  {s.bestLift > 0 && (
                    <div>
                      <dt>Best meet lift</dt>
                      <dd>{s.bestLift} lb</dd>
                    </div>
                  )}
                </dl>
                <button type="button" className="btn btn-solid wk-big" disabled={!open} onClick={enterMeet}>
                  {open ? `Enter the ${meetName(s.meet)}` : `${fmt(Math.max(0, req - s.runGains))} Gains to go`}
                </button>
                <p className="wk-meet-note">
                  Entering ends this run: Gains, equipment, robots and technique reset. Medals stay, and each adds +10% to all Gains. Placing at the first meets unlocks perks.
                </p>
                {s.perks.length > 0 && (
                  <ul className="wk-owned">
                    {s.perks.map((p) => (
                      <li key={p}>{PERKS[p]}</li>
                    ))}
                  </ul>
                )}
                <Daily s={s} onSave={(rec) => commit(withDaily(sRef.current, rec), true)} announce={announce} />
                <PosterButton s={s} />
                <div className="wk-settings">
                  {confirmReset ? (
                    <>
                      <span>Erase all progress, medals included?</span>
                      <button type="button" className="btn wk-danger" onClick={resetSave}>
                        Erase
                      </button>
                      <button type="button" className="btn btn-quiet" onClick={() => setConfirmReset(false)}>
                        Cancel
                      </button>
                    </>
                  ) : (
                    <button type="button" className="btn btn-quiet" onClick={() => setConfirmReset(true)}>
                      Reset save
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {panel === 'tree' && !meet && <SkillTree s={s} lifter={lifterSrc(s, 1)} onBuy={buyTreeNode} onBuyMedal={buyMedal} onClose={closeTree} />}

      {meet && (
        <div className="wk-overlay is-battle">
          <div className="wk-overlay-card" role="dialog" aria-modal="true" aria-label={`${meetName(s.meet)}`}>
            <Meet
              s={s}
              max={meet.max}
              onDone={finishMeet}
              onLock={() => commit({ ...sRef.current, inMeet: true }, true)}
              onCancel={() => {
                setMeet(null);
                window.setTimeout(() => gym.current?.focus({ preventScroll: true }), 0);
              }}
              announce={announce}
            />
          </div>
        </div>
      )}

      {s.away && !meet && (
        <div className="wk-overlay">
          <div className="wk-away" role="dialog" aria-modal="true" aria-label="While you were away">
            <p className="wk-meet-kicker">While you were away</p>
            <p className="wk-away-gains">+{fmt(s.away.gains)} Gains</p>
            <p className="wk-meet-note">
              {fmtTime(s.away.seconds)} · your robots did {fmt(s.away.reps)} reps at {s.mperks.includes('night') ? 'three-quarter' : 'half'} speed
              {s.away.seconds >= offlineCapS(s) ? ` (capped at ${offlineCapS(s) / 3600} h)` : ''}.
            </p>
            <button type="button" className="btn btn-solid wk-big" onClick={collect} autoFocus>
              Collect
            </button>
          </div>
        </div>
      )}

      <p className="visually-hidden" aria-live="polite">
        {said}
      </p>
    </div>
  );
}

/* The Robots tab icon: the head of the robot drawing itself (Model S once
   owned), cropped and clipped in CSS so no body shows. */
function RoboHead({ src }: { src: string }) {
  return (
    <span className="wk-robohead">
      <img src={src} alt="" draggable={false} />
    </span>
  );
}

/** The music button steps through its levels. */
const NEXT_MUSIC: Record<MusicLevel, MusicLevel> = { off: 'low', low: 'full', full: 'off' };

/** On or off, or a named `state` for a button with more than two. */
function Toggle({ on, label, state, onClick, children, className }: { on: boolean; label: string; state?: string; onClick: () => void; children: ReactNode; className?: string }) {
  return (
    <button type="button" className={`wk-toggle${on ? ' is-on' : ''}${className ? ` ${className}` : ''}`} aria-pressed={state ? undefined : on} aria-label={state ? `${label}: ${state}` : label} title={`${label} ${state ?? (on ? 'on' : 'off')}`} onClick={onClick}>
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {children}
      </svg>
    </button>
  );
}

function Card({
  icon,
  name,
  effect,
  cost,
  gains,
  owned,
  count = 1,
  onBuy,
}: {
  icon: ReactNode;
  name: string;
  effect: string;
  cost: number;
  gains: number;
  owned?: number;
  /** How many the price buys. */
  count?: number;
  onBuy: () => void;
}) {
  const can = gains >= cost;
  return (
    <button
      type="button"
      className={`wk-card${can ? ' is-ready' : ''}`}
      aria-disabled={!can}
      onClick={() => can && onBuy()}
      style={{ ['--fill' as string]: `${Math.min(1, gains / cost) * 100}%` }}
    >
      <span className="wk-card-icon" aria-hidden="true">
        {icon}
      </span>
      <span className="wk-card-body">
        <span className="wk-card-name">
          {name}
          {owned ? <span className="wk-card-owned"> ×{owned}</span> : null}
          <span className="visually-hidden">,</span>
        </span>
        <span className="wk-card-effect">
          {effect}
          <span className="visually-hidden">,</span>
        </span>
      </span>
      <span className="wk-card-cost">
        {fmt(cost)} <small>{count > 1 ? `Gains for ${count}` : 'Gains'}</small>
      </span>
    </button>
  );
}
