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
const QUIRKS: Quirk[] = ['shaky', 'copycat', 'ego', 'stare', 'tempo', 'mirror', 'gold'];

/** The rival for a date: a base from RIVALS, a rhyming name, a seeded quirk
    (it may differ from the base's) and a seeded look (tint and boots) taken
    from one of the existing rivals. Same date, same rival. */
export function remixRival(date: string): Rival {
  const rnd = mulberry32(hashSeed(`rival|${date}`));
  const pick = <T,>(xs: readonly T[]) => xs[Math.min(xs.length - 1, Math.floor(rnd() * xs.length))];
  const base = pick(RIVALS);
  const word = pick(RHYMES);
  const quirk = pick(QUIRKS);
  const skin = pick(RIVALS);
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
export type DailyRecord = { date: string; result: DailyResult; recap: string };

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

export function recapFor(date: string, rival: Rival, marks: RoundMark[], cred: { you: number; foe: number }, url?: string): DailyRecord {
  const { wins, losses, result } = scoreDaily(marks, cred);
  const text =
    `Workout Daily ${date} vs ${rival.name} (${rival.quirk})\n` +
    `🏋️${marks.map((m) => SQUARE[m]).join('')} ${result} ${wins}-${losses}` +
    (url ? `\n${url}` : '');
  return { date, result, recap: text };
}

/* ---------- The save field (optional: old saves have none) ---------- */

export function parseDaily(x: unknown): DailyRecord | undefined {
  if (!x || typeof x !== 'object') return undefined;
  const r = x as Record<string, unknown>;
  if (typeof r.date !== 'string' || typeof r.recap !== 'string') return undefined;
  if (r.result !== 'W' && r.result !== 'L' && r.result !== 'D') return undefined;
  return { date: r.date, result: r.result, recap: r.recap.slice(0, 400) };
}

/* State (engine.ts) doesn't list `daily`, so these read and write it as an extra field. */
export const getDaily = (s: State): DailyRecord | undefined => parseDaily((s as State & { daily?: unknown }).daily);
export const withDaily = (s: State, daily: DailyRecord | undefined): State => (daily ? ({ ...s, daily } as State) : s);
