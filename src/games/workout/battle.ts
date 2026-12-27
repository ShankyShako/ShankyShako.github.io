/* The meet as a battle: CHAD against his evil twin. Pure rules only, so the
   numbers can be checked without the UI.

   Cred is HP. Each round is rock-paper-scissors; the winner picks the weight
   or hands the pick to the other side. Both lift it. Both make it or both
   miss it: even. One misses: they lose the stake. Picking is the gamble:
   the picker loses 1.5x the stake if they're the one who misses, and wins
   back half the stake if they make it while the other side misses. */

import { openers, STIP_IDS } from './engine';
import type { StipId } from './engine';

export const PLAYER = 'CHAD';
export const START_CRED = 100;

/** One rival per meet, every name rhymes with CHAD. Each is one of the
    owner's lifter drawings (a body stage, gold or not, or CHAD's own current
    sprite for the twin), mirrored and tinted by its CSS filter. After the
    World Meet the Opens cycle through them again. */
export type Quirk = 'shaky' | 'copycat' | 'ego' | 'stare' | 'tempo' | 'mirror' | 'gold' | 'ad' | 'step' | 'drift' | 'study' | 'cheer' | 'armour' | 'conquer' | 'quick';
export type Rival = {
  name: string;
  tag: string;
  body: 'weakling' | 'normal' | 'strong' | 'twin';
  gold?: boolean;
  /** CSS filter for the sprite, and the colour of his name. */
  filter: string;
  ink: string;
  /** His gameplay quirk, and the short player-facing hint for it. */
  quirk: Quirk;
  hint: string;
  /** Daily Exhibition only: the name of the rival whose look (tints, boots) he wears. */
  skin?: string;
};
export const RIVALS: Rival[] = [
  { name: 'SAD TAD', tag: 'Cries between sets.', body: 'weakling', ink: '#7fb4ff', quirk: 'shaky', hint: 'Never goes Max.',
    filter: 'saturate(0.35) hue-rotate(190deg) brightness(0.95) drop-shadow(0 0 12px rgba(110, 160, 255, 0.7))' },
  { name: 'DAD', tag: 'Mows the lawn in those sneakers. Knows a guy.', body: 'normal', ink: '#e8e8f0', quirk: 'copycat', hint: 'Copies your last throw.',
    filter: 'saturate(0.85) drop-shadow(0 0 12px rgba(220, 225, 240, 0.7))' },
  { name: 'BRAD', tag: 'Films every rep.', body: 'normal', ink: '#ffa24d', quirk: 'ego', hint: 'Always goes Max.',
    filter: 'sepia(0.5) saturate(2.2) hue-rotate(-12deg) drop-shadow(0 0 12px rgba(255, 150, 60, 0.75))' },
  { name: 'PRATT', tag: 'Drops the bar. Stares at you.', body: 'strong', ink: '#7be08a', quirk: 'stare', hint: 'Make a lift and he stares you down.',
    filter: 'hue-rotate(95deg) saturate(1.5) brightness(0.85) drop-shadow(0 0 12px rgba(90, 220, 120, 0.7))' },
  { name: 'VLAD', tag: 'Pre-workout for breakfast.', body: 'strong', gold: true, ink: '#c69bff', quirk: 'tempo', hint: 'Fast tempo on heavy lifts.',
    filter: 'hue-rotate(230deg) saturate(1.4) brightness(0.75) contrast(1.2) drop-shadow(0 0 14px rgba(170, 110, 255, 0.8))' },
  { name: 'MAD CHAD', tag: 'Your evil twin.', body: 'twin', ink: '#ff6b70', quirk: 'mirror', hint: 'Punishes repeat throws.',
    filter: 'hue-rotate(160deg) saturate(1.6) brightness(0.72) contrast(1.25) drop-shadow(0 0 12px rgba(229, 72, 77, 0.75))' },
  { name: 'THAD', tag: 'Bought the gold bar.', body: 'normal', gold: true, ink: '#ffd24a', quirk: 'gold', hint: 'Gold bar. Always Heavy.',
    filter: 'saturate(1.3) contrast(1.1) drop-shadow(0 0 14px rgba(255, 210, 70, 0.8))' },
  /* The Open circuit's own rivals (2026-12-26). */
  { name: 'NOT AN AD', tag: 'Nobody paid him to say that.', body: 'normal', ink: '#ff7ab0', quirk: 'ad', hint: 'Make a lift and he pops up on your meter.',
    filter: 'hue-rotate(100deg) saturate(1.4) drop-shadow(0 0 12px rgba(255, 110, 170, 0.75))' },
  { name: 'STEPDAD', tag: 'Not trying to replace your spotter.', body: 'normal', ink: '#5fd6cf', quirk: 'step', hint: 'Moves your pick one step.',
    filter: 'hue-rotate(-50deg) saturate(1.1) drop-shadow(0 0 12px rgba(80, 210, 200, 0.7))' },
  { name: 'NOMAD', tag: 'Never trains at the same gym twice.', body: 'strong', ink: '#e8c48c', quirk: 'drift', hint: 'Your green moves once per lift.',
    filter: 'sepia(0.6) saturate(1.3) drop-shadow(0 0 12px rgba(232, 196, 140, 0.7))' },
  { name: 'GRAD', tag: 'Wrote his thesis on you.', body: 'weakling', ink: '#93a4ff', quirk: 'study', hint: 'Studies your favourite throw.',
    filter: 'brightness(0.8) saturate(0.8) drop-shadow(0 0 12px rgba(140, 160, 255, 0.7))' },
  { name: 'GLAD', tag: 'So happy for you.', body: 'normal', ink: '#ffe066', quirk: 'cheer', hint: 'Both make it? You both get cred back.',
    filter: 'sepia(0.5) saturate(2.4) hue-rotate(8deg) drop-shadow(0 0 12px rgba(255, 224, 100, 0.75))' },
  { name: 'GALAHAD', tag: 'Chalks up with holy water.', body: 'strong', ink: '#d5deee', quirk: 'armour', hint: 'Armour halves your first hit.',
    filter: 'grayscale(0.8) brightness(1.15) drop-shadow(0 0 12px rgba(213, 222, 238, 0.8))' },
  { name: 'GENGHIS KHAD', tag: 'Conquered every rack from here to the sea.', body: 'strong', ink: '#ff8f5e', quirk: 'conquer', hint: 'Every round he wins shrinks your green.',
    filter: 'sepia(0.5) saturate(2) hue-rotate(-25deg) drop-shadow(0 0 14px rgba(255, 130, 80, 0.8))' },
  { name: 'THE BAD', tag: 'The Good called in sick.', body: 'strong', ink: '#e0a45e', quirk: 'quick', hint: 'Quick draw. Throw fast or he picks.',
    filter: 'sepia(0.7) saturate(1.2) brightness(0.85) drop-shadow(0 0 12px rgba(224, 164, 94, 0.75))' },
];
export const rivalFor = (meet: number) => RIVALS[meet % RIVALS.length];

export type Side = 'you' | 'foe';
export type Throw = 'rock' | 'paper' | 'scissors';
export const THROWS: Throw[] = ['rock', 'paper', 'scissors'];
const BEATS: Record<Throw, Throw> = { rock: 'scissors', paper: 'rock', scissors: 'paper' };

export function rps(you: Throw, foe: Throw): Side | 'tie' {
  if (you === foe) return 'tie';
  return BEATS[you] === foe ? 'you' : 'foe';
}

export const randomThrow = (r = Math.random()): Throw => THROWS[Math.min(2, Math.floor(r * 3))];
/** What beats a throw. */
export const counterOf = (t: Throw): Throw => THROWS.find((x) => BEATS[x] === t)!;

/** His throw. DAD copies your previous round's throw (from round 2 on); MAD
    CHAD counters you if you repeat the throw you just made; GRAD counters the
    throw you've made most (from round 2 on). Else random. */
export function foeThrow(quirk: Quirk, you: Throw, round: number, lastRound?: Throw, lastThrow?: Throw, r = Math.random(), past: Throw[] = []): Throw {
  if (quirk === 'copycat' && round >= 2 && lastRound) return lastRound;
  if (quirk === 'mirror' && lastThrow && you === lastThrow) return counterOf(you);
  if (quirk === 'study' && round >= 2 && past.length) return counterOf(favourite(past));
  return randomThrow(r);
}

/** The throw made most often; of equals, the one made last. */
export function favourite(past: Throw[]): Throw {
  const n = (t: Throw) => past.filter((x) => x === t).length;
  return [...past].reverse().reduce((a, t) => (n(t) > n(a) ? t : a));
}

/** SAD TAD and STEPDAD, having won the throw, hand you the pick half the time. */
export const handsPick = (quirk: Quirk, r = Math.random()) => (quirk === 'shaky' || quirk === 'step') && r < 0.5;

/** THE BAD: the seconds you have to throw before he draws and takes the pick.
    Longer for the first throw, while you read his card. */
export const drawFuse = (first: boolean) => (first ? 7 : 4);

/** STEPDAD moves your pick one step: Light and Max to Heavy, Heavy either way
    (only up where Light is banned). */
export const stepTier = (t: Tier, noLight: boolean, r = Math.random()): Tier => (t !== 1 ? 1 : noLight || r < 0.5 ? 2 : 0);

/** Light, Heavy, Max: the old openers (90 / 100 / 105% of max) and their
    stakes. Sized so a battle runs about 5-7 rounds (simulated). */
export const TIERS = [
  { name: 'Light', stake: 20 },
  { name: 'Heavy', stake: 30 },
  { name: 'Max', stake: 50 },
] as const;
export type Tier = 0 | 1 | 2;
export const tierWeights = (max: number) => openers(max);

/** The twin is greedy: mostly Heavy or Max, and more so when he's ahead.
    Quirks: BRAD always Max, SAD TAD never Max, THAD only Heavy. */
export function foePick(cred: { you: number; foe: number }, r = Math.random(), quirk?: Quirk): Tier {
  if (quirk === 'ego') return 2;
  if (quirk === 'gold') return 1;
  const p = cred.foe > cred.you ? [0.05, 0.4] : [0.15, 0.45];
  const t: Tier = r < p[0] ? 0 : r < p[0] + p[1] ? 1 : 2;
  if (quirk === 'shaky' && t === 2) return 1;
  return t;
}

/** His chance to make a tier, a little better each meet. THAD: +10%. */
export const foeOdds = (tier: Tier, meet: number, quirk?: Quirk) =>
  Math.min(0.95, [0.85, 0.65, 0.45][tier] + 0.02 * Math.min(meet, 10) + (quirk === 'gold' ? 0.1 : 0));

/** Your needle's sweep time: VLAD makes it 25% faster on Heavy and Max. */
export const sweepFor = (sweepS: number, tier: Tier, quirk?: Quirk) => (quirk === 'tempo' && tier >= 1 ? sweepS / 1.25 : sweepS);

/** Your green zone's width: PRATT's stare narrows it 15% after he made a lift. */
export const zoneWidthFor = (width: number, stared: boolean) => (stared ? width * 0.85 : width);

/** GENGHIS KHAD's land: each round he wins takes 10% of your green, up to four
    times; each round you win takes one back. */
export const LAND_MAX = 4;
export const landAfter = (land: number, won: Side | null) => (won === 'foe' ? Math.min(LAND_MAX, land + 1) : won === 'you' ? Math.max(0, land - 1) : land);
export const landWidth = (land: number) => 1 - 0.1 * land;

/** NOMAD: where the green goes, always a clear jump from where it was. */
export function driftTo(c: number, width: number, r = Math.random()): number {
  const lo = width / 2 + 0.06;
  const hi = 1 - lo;
  const gap = Math.min(0.25, (hi - lo) / 2);
  const left = Math.max(0, c - gap - lo);
  const right = Math.max(0, hi - (c + gap));
  if (left + right <= 0) return c - lo > hi - c ? lo : hi;
  const at = r * (left + right);
  return at < left ? lo + at : c + gap + (at - left);
}
/** The green moves this long into the lift, in sweeps of the needle. */
export const DRIFT_AT = 1.3;

/** NOT AN AD's pop-up: the stretch of meter it covers, on the roomier side of
    the green. It never touches the green or its amber, even widened by Salts. */
export function adSpan(c: number, width: number): { from: number; to: number } {
  const half = (width * SALTS_ZONE) / 2 + AMBER + 0.02;
  const [a, b] = [Math.max(0, c - half), Math.min(1, c + half)];
  return a >= 1 - b ? { from: Math.max(0, a - 0.45), to: a } : { from: b, to: Math.min(1, b + 0.45) };
}
export const AD_SKIP_S = 3;

/** GLAD: cred each side gets back when both make the lift. */
export const CHEER_CRED = 5;
/** GALAHAD: his armour halves the first hit he takes. */
export const armourHit = (delta: number) => -Math.ceil(-delta / 2);

/** His lift, rolled: whether he made it and the judges' white lights. */
export function foeLift(tier: Tier, meet: number, r1 = Math.random(), r2 = Math.random(), quirk?: Quirk) {
  const made = r1 < foeOdds(tier, meet, quirk);
  const whites = made ? (r2 < 0.5 ? 3 : 2) : r2 < 0.5 ? 1 : 0;
  return { made, whites };
}

/** Cred changes for a round (negative is a loss). */
export function resolve(tier: Tier, picker: Side, youMade: boolean, foeMade: boolean): Record<Side, number> {
  const d = { you: 0, foe: 0 };
  if (youMade === foeMade) return d;
  const stake = TIERS[tier].stake;
  const loser: Side = youMade ? 'foe' : 'you';
  const winner: Side = youMade ? 'you' : 'foe';
  d[loser] = -Math.round(stake * (loser === picker ? 1.5 : 1));
  if (winner === picker) d[winner] = Math.round(stake / 2);
  return d;
}

/** Cred after a change, kept between 0 and the cred the battle started with (50 under Sudden Death). */
export const applyCred = (cred: number, delta: number, cap = START_CRED) => Math.max(0, Math.min(cap, cred + delta));

/* ---------- Grinder: the sticking-point save ---------- */

/** A stop within this of the green's edge is one white light: amber on the meter. */
export const AMBER = 0.05;
/** Presses needed to grind a lift out (Light / Heavy / Max), and the time allowed. */
export const GRIND_NEED = [6, 8, 10] as const;
export const GRIND_MS = 1800;
/** Grinder Grip: a longer window. */
export const GRIND_MS_GRIP = 2500;
/** The ugly rep costs CHAD this much cred; never below 1 from the penalty alone. */
export const UGLY_COST = 5;
export const uglyCred = (cred: number) => (cred > 0 ? Math.max(1, cred - UGLY_COST) : 0);

/* ---------- Smelling Salts: one use per battle ---------- */

export const SALTS_SWEEP = 1.25;
export const SALTS_ZONE = 1.2;
/** Ammonia Rush: a lift made on Salts restores this much cred (up to the starting cred). */
export const AMMONIA_CRED = 10;

/* ---------- Open circuit stipulations (meets 6 and up) ---------- */

export type Stip = { id: StipId; name: string; rule: string; bonus: string; mult: number };
export const STIPS: Record<StipId, Stip> = {
  sudden: { id: 'sudden', name: 'Sudden Death', rule: 'Both start at 50 cred.', bonus: 'Medals ×1.25', mult: 1.25 },
  ego: { id: 'ego', name: 'Ego Lifting', rule: 'No Light, for either of you.', bonus: 'Medals ×1.25', mult: 1.25 },
  blind: { id: 'blind', name: 'Blind Spot', rule: 'The needle hides in the middle 40%.', bonus: 'Medals ×1.5', mult: 1.5 },
  raw: { id: 'raw', name: 'Raw', rule: 'No Salts, no Grinder, green ×0.9.', bonus: 'Medals ×1.5', mult: 1.5 },
};
export const STIP_FIRST_MEET = 6;

/** The two stipulations on offer at a meet, the same on every reload. */
export function stipsFor(meet: number): StipId[] {
  if (meet < STIP_FIRST_MEET) return [];
  const h = Math.imul(meet + 1, 2654435761) >>> 0;
  const a = h % 4;
  const b = (a + 1 + ((h >>> 8) % 3)) % 4;
  return [STIP_IDS[Math.min(a, b)], STIP_IDS[Math.max(a, b)]];
}

export const startCredFor = (stip: StipId | null) => (stip === 'sudden' ? 50 : START_CRED);
/** Ego Lifting: his Light picks become Heavy. */
export const egoTier = (t: Tier, stip: StipId | null): Tier => (stip === 'ego' && t === 0 ? 1 : t);
