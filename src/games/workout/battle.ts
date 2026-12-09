/* The meet as a battle: CHAD against his evil twin. Pure rules only, so the
   numbers can be checked without the UI.

   Cred is HP. Each round is rock-paper-scissors; the winner picks the weight
   or hands the pick to the other side. Both lift it. Both make it or both
   miss it: even. One misses: they lose the stake. Picking is the gamble:
   the picker loses 1.5x the stake if they're the one who misses, and wins
   back half the stake if they make it while the other side misses. */

import { openers } from './engine';

export const PLAYER = 'CHAD';
export const START_CRED = 100;

/** One rival per meet, every name rhymes with CHAD. Each is one of the
    owner's lifter drawings (a body stage, gold or not, or CHAD's own current
    sprite for the twin), mirrored and tinted by its CSS filter. After the
    World Meet the Opens cycle through them again. */
export type Rival = {
  name: string;
  tag: string;
  body: 'weakling' | 'normal' | 'strong' | 'twin';
  gold?: boolean;
  /** CSS filter for the sprite, and the colour of his name. */
  filter: string;
  ink: string;
};
export const RIVALS: Rival[] = [
  { name: 'SAD TAD', tag: 'Cries between sets.', body: 'weakling', ink: '#7fb4ff',
    filter: 'saturate(0.35) hue-rotate(190deg) brightness(0.95) drop-shadow(0 0 12px rgba(110, 160, 255, 0.7))' },
  { name: 'BRAD', tag: 'Films every rep.', body: 'normal', ink: '#ffa24d',
    filter: 'sepia(0.5) saturate(2.2) hue-rotate(-12deg) drop-shadow(0 0 12px rgba(255, 150, 60, 0.75))' },
  { name: 'THAD', tag: 'Bought the gold bar.', body: 'normal', gold: true, ink: '#ffd24a',
    filter: 'saturate(1.3) contrast(1.1) drop-shadow(0 0 14px rgba(255, 210, 70, 0.8))' },
  { name: 'PRATT', tag: 'Drops the bar. Stares at you.', body: 'strong', ink: '#7be08a',
    filter: 'hue-rotate(95deg) saturate(1.5) brightness(0.85) drop-shadow(0 0 12px rgba(90, 220, 120, 0.7))' },
  { name: 'VLAD', tag: 'Pre-workout for breakfast.', body: 'strong', gold: true, ink: '#c69bff',
    filter: 'hue-rotate(230deg) saturate(1.4) brightness(0.75) contrast(1.2) drop-shadow(0 0 14px rgba(170, 110, 255, 0.8))' },
  { name: 'MAD CHAD', tag: 'Your evil twin.', body: 'twin', ink: '#ff6b70',
    filter: 'hue-rotate(160deg) saturate(1.6) brightness(0.72) contrast(1.25) drop-shadow(0 0 12px rgba(229, 72, 77, 0.75))' },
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

/** Light, Heavy, Max: the old openers (90 / 100 / 105% of max) and their
    stakes. Sized so a battle runs about 5-7 rounds (simulated). */
export const TIERS = [
  { name: 'Light', stake: 20 },
  { name: 'Heavy', stake: 30 },
  { name: 'Max', stake: 50 },
] as const;
export type Tier = 0 | 1 | 2;
export const tierWeights = (max: number) => openers(max);

/** The twin is greedy: mostly Heavy or Max, and more so when he's ahead. */
export function foePick(cred: { you: number; foe: number }, r = Math.random()): Tier {
  const p = cred.foe > cred.you ? [0.05, 0.4] : [0.15, 0.45];
  return r < p[0] ? 0 : r < p[0] + p[1] ? 1 : 2;
}

/** His chance to make a tier, a little better each meet. */
export const foeOdds = (tier: Tier, meet: number) => Math.min(0.95, [0.85, 0.65, 0.45][tier] + 0.02 * Math.min(meet, 10));

/** His lift, rolled: whether he made it and the judges' white lights. */
export function foeLift(tier: Tier, meet: number, r1 = Math.random(), r2 = Math.random()) {
  const made = r1 < foeOdds(tier, meet);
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

export const applyCred = (cred: number, delta: number) => Math.max(0, Math.min(START_CRED, cred + delta));
