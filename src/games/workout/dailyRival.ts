/* The Daily Exhibition: one seeded rival per local calendar day, three
   rounds, same for everyone. Pure functions only (no UI, no storage), so the
   seeding can be checked from node. The UI is Daily.tsx (this file is dailyRival.ts: macOS treats daily.ts and Daily.tsx as one name); the battle is Meet.tsx. */

import type { Quirk, Rival } from './battle';
import { RIVALS } from './battle';
import type { State } from './engine';

/* ---------- Seeded random ---------- */

/** A string to a 32-bit seed (FNV-1a). */
export function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** mulberry32: a small seeded PRNG returning floats in [0, 1). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One value for one named event, so it doesn't depend on what came before it. */
export const keyedRandom = (seed: string, key: string) => mulberry32(hashSeed(`${seed}|${key}`))();

/** Local calendar day as YYYY-MM-DD. */
export function todayKey(d: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/* ---------- The remixed rival ---------- */

const RHYMES = ['GLAD', 'BAD', 'RAD', 'FAD', 'SAD', 'LAD', 'CAD', 'TRAD', 'PLAID', 'SHAD'];
const QUIRKS: Quirk[] = ['shaky', 'copycat', 'ego', 'stare', 'tempo', 'mirror', 'gold', 'ad', 'step', 'drift', 'study', 'cheer', 'armour', 'conquer', 'quick'];
/** The eight newer rivals join from this date, so no day already played changes its rival. */
const FULL_FROM = '2026-12-28';
const FIRST = 7;

/** The rival for a date: a base from RIVALS, a rhyming name, a seeded quirk
    (it may differ from the base's) and a seeded look (tint and boots) taken
    from one of the existing rivals. Same date, same rival. */
export function remixRival(date: string): Rival {
  const rnd = mulberry32(hashSeed(`rival|${date}`));
  const pick = <T,>(xs: readonly T[]) => xs[Math.min(xs.length - 1, Math.floor(rnd() * xs.length))];
  const n = date < FULL_FROM ? FIRST : RIVALS.length;
  const pool = RIVALS.slice(0, n);
  const base = pick(pool);
  const word = pick(RHYMES);
  let quirk = pick(QUIRKS.slice(0, n));
  let skin = pick(pool);
  /* The armour he wears is the armour that takes the hit: one never comes without the other. */
  const knight = RIVALS.find((r) => r.quirk === 'armour')!;
  if (quirk === 'armour') skin = knight;
  else if (skin === knight) quirk = 'armour';
  const hint = RIVALS.find((r) => r.quirk === quirk)!.hint;
  return {
    name: `${word} CHAD`,
    tag: 'Today only. Same for everyone.',
    body: base.body,
    gold: base.gold,
    filter: skin.filter,
    ink: skin.ink,
    quirk,
    hint,
    skin: skin.name,
  };
}

/* ---------- Result and recap ---------- */

export type RoundMark = 'win' | 'loss' | 'even';
export type DailyResult = 'W' | 'L' | 'D';

/* ---------- Streak (calendar days, never 24 h timestamps) ---------- */

export type DailyStats = {
  /** Consecutive finished days ending on `last`. */
  streak: number;
  best: number;
  /** Finished days that were a W. */
  wins: number;
  /** Local date (YYYY-MM-DD) of the last finished day, '' if none. */
  last: string;
};

export const NO_STATS: DailyStats = { streak: 0, best: 0, wins: 0, last: '' };

/** The calendar day before a YYYY-MM-DD key. Built from local y/m/d, so month ends and DST can't skew it. */
export function prevDay(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return todayKey(new Date(y, m - 1, d - 1));
}

/** A finished Daily (W, L or D) on `date`. Yesterday finished: streak + 1; otherwise it restarts at 1. */
export function advanceStats(st: DailyStats, date: string, result: DailyResult): DailyStats {
  if (st.last === date) return st;
  const streak = st.last === prevDay(date) ? st.streak + 1 : 1;
  return { streak, best: Math.max(st.best, streak), wins: st.wins + (result === 'W' ? 1 : 0), last: date };
}

/** The streak as shown on `today`: alive if the last finish was today or yesterday, else 0. */
export function liveStreak(st: DailyStats, today: string): number {
  return st.last === today || st.last === prevDay(today) ? st.streak : 0;
}

/** Poster stamps unlock at these best streaks. */
export const STAMP_AT = [3, 7, 14, 30] as const;
/** The highest stamp earned at this best streak (0 for none). */
export const stampFor = (best: number): number => STAMP_AT.reduce<number>((a, n) => (best >= n ? n : a), 0);

/** `walked` marks the record saved at the first judged lift: that day isn't finished, so it doesn't count. */
export type DailyRecord = { date: string; result: DailyResult; recap: string; walked?: boolean } & Partial<DailyStats>;

/** The round's mark from the two lifts: you made it and he missed, or the reverse. */
export const markFor = (youMade: boolean, foeMade: boolean): RoundMark => (youMade === foeMade ? 'even' : youMade ? 'win' : 'loss');

const SQUARE: Record<RoundMark, string> = { win: '🟩', loss: '🟥', even: '⬜' };

/** W or L by rounds, then by cred left; otherwise a draw. */
export function scoreDaily(marks: RoundMark[], cred: { you: number; foe: number }) {
  const wins = marks.filter((m) => m === 'win').length;
  const losses = marks.filter((m) => m === 'loss').length;
  const result: DailyResult = wins !== losses ? (wins > losses ? 'W' : 'L') : cred.you !== cred.foe ? (cred.you > cred.foe ? 'W' : 'L') : 'D';
  return { wins, losses, result };
}

export function recapFor(date: string, rival: Rival, marks: RoundMark[], cred: { you: number; foe: number }, url?: string, streak = 0): DailyRecord {
  const { wins, losses, result } = scoreDaily(marks, cred);
  const text =
    `Workout Daily ${date} vs ${rival.name} (${rival.quirk})\n` +
    `🏋️${marks.map((m) => SQUARE[m]).join('')} ${result} ${wins}-${losses}${streak >= 2 ? ` 🔥 ${streak}` : ''}` +
    (url ? `\n${url}` : '');
  return { date, result, recap: text };
}

/* ---------- The save field (optional: old saves have none) ---------- */

const count = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) && x >= 0 ? Math.min(100000, Math.floor(x)) : 0);
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function parseDaily(x: unknown): DailyRecord | undefined {
  if (!x || typeof x !== 'object') return undefined;
  const r = x as Record<string, unknown>;
  if (typeof r.date !== 'string' || typeof r.recap !== 'string') return undefined;
  if (r.result !== 'W' && r.result !== 'L' && r.result !== 'D') return undefined;
  const rec: DailyRecord = { date: r.date, result: r.result, recap: r.recap.slice(0, 400) };
  if (r.walked === true) rec.walked = true;
  /* Old saves have no streak fields: they count as no history. */
  if (typeof r.last === 'string' && DATE.test(r.last)) {
    rec.last = r.last;
    rec.streak = count(r.streak);
    rec.best = Math.max(count(r.best), rec.streak);
    rec.wins = count(r.wins);
  }
  return rec;
}

/** The streak numbers a record carries (none for an old save). */
export const statsOf = (rec: DailyRecord | undefined): DailyStats =>
  rec && rec.last ? { streak: rec.streak ?? 0, best: rec.best ?? 0, wins: rec.wins ?? 0, last: rec.last } : NO_STATS;

/* State (engine.ts) doesn't list `daily`, so these read and write it as an extra field. */
export const getDaily = (s: State): DailyRecord | undefined => parseDaily((s as State & { daily?: unknown }).daily);
export const withDaily = (s: State, daily: DailyRecord | undefined): State => (daily ? ({ ...s, daily } as State) : s);
