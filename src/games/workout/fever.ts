/* Workout Simulator: the two timed bonuses, as plain numbers and pure
   functions so the pacing sim can import them in Node (erasable TypeScript
   only). Neither is saved: a reload starts both from nothing.

   1. Overheating robots: now and then one robot on the turf overheats.
      Tapping it vents it for a short Gains burst on robot income.
   2. Drop Set: a Pump meter fills with Perfect reps. When it is full the
      beat speeds up and Perfects pay double for a few seconds. */

import type { Judge } from './engine';

/* ---------- Overheating robots ---------- */

/** A robot overheats every 45 to 60 s while the player is active. */
export const HEAT_MIN_S = 45;
export const HEAT_MAX_S = 60;
/** Left alone this long, it cools off with no reward. */
export const HEAT_COOL_MS = 10_000;
/** The burst a vent pays, and how long it lasts. */
export const VENT_MS = 15_000;
/** Overclock: bursts last this long instead. */
export const VENT_MS_OVERCLOCKED = 25_000;
export const VENT_MULT = 3;
/** A Model S vent covers every tier, at a smaller multiplier (see the pacing note in DESIGN.md). */
export const VENT_MULT_ALL = 2;
/** Golden Chassis: a Model S vent pays this on all tiers. */
export const VENT_MULT_ALL_GOLD = 2.5;
/** Auto-Vent: half the bonus part of the multiplier (×3 gives ×2, ×2 gives ×1.5). */
export const halfPower = (m: number) => 1 + (m - 1) / 2;
/** Steam-Powered Pump: a manual vent fills this many Perfects' worth of Pump. */
export const STEAM_PERFECTS = 5;
/** Fresh Arms: returning after this long away. */
export const FRESH_AWAY_MS = 30 * 60_000;
export const FRESH_PERFECTS = 12;
export const FRESH_REPS = 15;
export const FRESH_MULT = 2;
/** "Active" means the player tapped within this long. */
export const ACTIVE_MS = 20_000;

/** Seconds until the next overheat, from a random number in [0, 1). */
export const heatDelayMs = (r: number) => (HEAT_MIN_S + r * (HEAT_MAX_S - HEAT_MIN_S)) * 1000;

/** Which of `n` drawn robots overheats, from a random number in [0, 1). */
export const pickHot = (n: number, r: number) => (n > 0 ? Math.min(n - 1, Math.floor(r * n)) : -1);

export type Burst = {
  /** Tier whose income is boosted. */
  tier: number;
  /** A Model S vent boosts every tier. */
  all: boolean;
  until: number;
  /** The multiplier it pays on its target (tier or all). */
  mult: number;
};

/** A vented robot of this tier: Model S (Robo-Helper with MODEL_S_AT or more) boosts all robots. */
export const makeBurst = (tier: number, modelS: boolean, now: number, ms = VENT_MS, golden = false, half = false): Burst => {
  const all = modelS && tier === 0;
  const m = all ? (golden ? VENT_MULT_ALL_GOLD : VENT_MULT_ALL) : VENT_MULT;
  return { tier, all, until: now + ms, mult: half ? halfPower(m) : m };
};

export const burstActive = (b: Burst | null, now: number): b is Burst => b !== null && now < b.until;

/** Multiplier for one tier's income at `now` (1 with no burst). */
export function burstMult(b: Burst | null, tier: number, now: number) {
  if (!burstActive(b, now)) return 1;
  if (b.all) return b.mult;
  return b.tier === tier ? b.mult : 1;
}

/* ---------- Drop Set ---------- */

/** Perfects (in a row, or a Good counted as half) that fill the Pump meter. */
export const PUMP_PERFECTS = 15;
export const DROP_MS = 10_000;
/** Longer Drop Sets: 50% longer. */
export const DROP_MS_LONG = 15_000;
/** The beat comes this much faster. */
export const DROP_TEMPO = 1.25;
/** Perfect and Good windows shrink to this share. */
export const DROP_WINDOW = 0.8;
/** A Perfect pays this much more, on top of its usual multiplier. */
export const DROP_PERFECT_MULT = 2;

export const dropPeriodMs = (beatMs: number) => beatMs / DROP_TEMPO;

/** Chalk Cloud: an off-beat drains this many Perfects' worth instead of emptying the meter,
    and while the meter holds that much, the streak is left alone. */
export const CLOUD_DRAIN = 3;

/** Whether `pump` (0 to 1) can pay for an off-beat. The slack covers the meter's rounding. */
export const cloudCovers = (pump: number) => pump >= CLOUD_DRAIN / PUMP_PERFECTS - 1e-4;

/** The Pump meter (0 to 1) after a rep: Perfect +1/15, Good +1/30, off-beat empties it
    (or, with Chalk Cloud, drains 3/15). */
export function pumpAfter(pump: number, j: Judge, cloud = false) {
  if (j === 'off') return cloud ? Math.max(0, Math.round((pump - CLOUD_DRAIN / PUMP_PERFECTS) * 1e6) / 1e6) : 0;
  const next = pump + (j === 'perfect' ? 1 : 0.5) / PUMP_PERFECTS;
  return Math.min(1, Math.round(next * 1e6) / 1e6);
}

/** Pump after `n` Perfects' worth is added at once (a Steam-Powered vent, Fresh Arms). */
export const pumpPlus = (pump: number, n: number) => Math.min(1, Math.round((pump + n / PUMP_PERFECTS) * 1e6) / 1e6);

/** Drop Set Momentum: each Perfect adds this long, up to a cap per Drop Set. */
export const MOMENTUM_MS = 300;
export const MOMENTUM_MAX_MS = 4500;
/** Syncopated Surge: every this-many Perfects in Lockstep. */
export const SURGE_EVERY = 5;

export const pumpFull = (pump: number) => pump >= 1;
