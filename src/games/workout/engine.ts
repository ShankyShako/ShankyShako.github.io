/* Workout Simulator: the rules and numbers, with no React and no DOM, so the
   pacing simulation can import this file in Node as is. Keep it to erasable
   TypeScript (no enums), so Node can strip the types. */

export type MusicLevel = 'off' | 'low' | 'full';

export const SAVE_KEY = 'workout-sim:v1';
/** One beat of the approach ring. */
export const BEAT_MS = 1000;
/** A rep's animation: lowered, then pressed. Taps inside it are buffered. */
export const REP_MS = 180;
/** Robots pay out once per cycle, as the 2021 Robo-Helper did. */
export const ROBOT_CYCLE_S = 5;
/** Oil Change: a shorter lift cycle. */
export const ROBOT_CYCLE_S_OILED = 4;
export const robotCycleS = (s: State) => (s.tech.includes('oil') ? ROBOT_CYCLE_S_OILED : ROBOT_CYCLE_S);
/** Robot Mirroring copies your best streak bonus from this long ago. */
export const MIRROR_WINDOW_MS = 60_000;

export const GOOD_MS = 150;
const PERFECT_MS = 70;
const PERFECT_MS_DRILLED = 100;
const GOOD_MULT = 2;
/* Whole numbers only, so a rep reads as a plain count: off-beat ×1, Good ×2,
   Perfect ×5 (×7 with Explosive Press). A masher at ~5 taps a second still
   earns well under a rhythm player (see the pacing sim). */
export const OFF_MULT = 1;
const STREAK_STEP = 0.1;
const MEDAL_BONUS = 0.1;
const OFFLINE_RATE = 0.5;
const OFFLINE_RATE_NIGHT = 0.75;
/** Share of robot income earned while away; Night Shift raises it. */
export const offlineRate = (s: State) => (s.mperks.includes('night') ? OFFLINE_RATE_NIGHT : OFFLINE_RATE);

export type Judge = 'perfect' | 'good' | 'off';
export type TechId =
  | 'window' | 'mirror' | 'cap' | 'power' | 'oil' | 'line' | 'overclock' | 'wind' | 'drill' | 'longdrop' | 'salts' | 'grip'
  | 'steam' | 'cloud' | 'momentum' | 'surge' | 'ammonia' | 'golden' | 'fresharms';
export type MedalId = 'memory' | 'autovent' | 'tape' | 'night';
export type PerkId = 'chalk' | 'offline' | 'crew';

/** The Open circuit's stipulations (rules and numbers: battle.ts). */
export const STIP_IDS = ['sudden', 'ego', 'blind', 'raw'] as const;
export type StipId = (typeof STIP_IDS)[number];

export type Away = { seconds: number; reps: number; gains: number };

export type State = {
  v: 1;
  gains: number;
  /** Gains earned this run: sets the body stage and unlocks the next meet. */
  runGains: number;
  equip: number;
  /** Count per robot tier. */
  robots: number[];
  tech: TechId[];
  streak: number;
  medals: number;
  /** Index of the next meet on the ladder. */
  meet: number;
  perks: PerkId[];
  bestLift: number;
  reps: number;
  /** Sound effects, off by default. */
  sound: boolean;
  /** The player's music choice, or null until they make one. */
  music: MusicLevel | null;
  lastSeen: number;
  /** Offline gains waiting for the Collect button. */
  away: Away | null;
  /** Set once a meet's first attempt is judged. A reload mid-meet forfeits
      it (no lift) instead of letting the meet be re-rolled. */
  inMeet: boolean;
  /** Rival looks won at meets (rival names), and the one CHAD wears. */
  skins?: string[];
  skin?: string;
  /** Open-circuit stipulations (ids) won at 1st or 2nd place. */
  stips?: string[];
  /** Permanent medal perks bought, and the medals spent on them. `medals` is
      the count earned and keeps giving +10% each however many are spent. */
  mperks: MedalId[];
  spent: number;
};

export const fresh = (): State => ({
  v: 1,
  gains: 0,
  runGains: 0,
  equip: 0,
  robots: ROBOTS.map(() => 0),
  tech: [],
  streak: 0,
  medals: 0,
  meet: 0,
  perks: [],
  bestLift: 0,
  reps: 0,
  sound: false,
  music: null,
  lastSeen: Date.now(),
  away: null,
  inMeet: false,
  mperks: [],
  spent: 0,
});

const num = (x: unknown, d: number) => (typeof x === 'number' && Number.isFinite(x) && x >= 0 ? x : d);

/** A save from localStorage, checked field by field. Anything odd falls back. */
export function restore(raw: unknown): State {
  const s = fresh();
  if (!raw || typeof raw !== 'object') return s;
  const r = raw as Record<string, unknown>;
  if (r.v !== 1) return s;
  s.gains = num(r.gains, 0);
  s.runGains = num(r.runGains, 0);
  s.equip = Math.floor(num(r.equip, 0));
  if (Array.isArray(r.robots)) s.robots = ROBOTS.map((_, i) => Math.floor(num((r.robots as unknown[])[i], 0)));
  if (Array.isArray(r.tech)) s.tech = TECH.map((t) => t.id).filter((id) => (r.tech as unknown[]).includes(id));
  s.medals = Math.floor(num(r.medals, 0));
  s.meet = Math.floor(num(r.meet, 0));
  if (Array.isArray(r.perks)) s.perks = PERK_IDS.filter((id) => (r.perks as unknown[]).includes(id));
  s.bestLift = num(r.bestLift, 0);
  s.reps = Math.floor(num(r.reps, 0));
  s.streak = Math.floor(num(r.streak, 0));
  s.sound = r.sound === true;
  /* Older saves held true or false: on becomes low, about as loud as the old loop was. */
  s.music = r.music === 'low' || r.music === 'full' || r.music === 'off' ? r.music : r.music === true ? 'low' : r.music === false ? 'off' : null;
  s.lastSeen = num(r.lastSeen, Date.now());
  s.inMeet = r.inMeet === true;
  if (Array.isArray(r.skins)) s.skins = r.skins.filter((x): x is string => typeof x === 'string').slice(0, 32);
  if (typeof r.skin === 'string') s.skin = r.skin;
  if (Array.isArray(r.mperks)) s.mperks = MEDAL_PERKS.map((m) => m.id).filter((id) => (r.mperks as unknown[]).includes(id));
  s.spent = Math.min(s.medals, Math.floor(num(r.spent, 0)));
  if (Array.isArray(r.stips)) s.stips = STIP_IDS.filter((id) => (r.stips as unknown[]).includes(id));
  const a = r.away as Record<string, unknown> | null;
  if (a && typeof a === 'object') s.away = { seconds: num(a.seconds, 0), reps: num(a.reps, 0), gains: num(a.gains, 0) };
  return s;
}

/* ---------- Equipment: click power, a named ladder ---------- */

const EQUIP_NAMES = ['Chalk', 'Wrist Wraps', 'Lifting Belt', 'Knee Sleeves', 'Bench Shirt', 'Gold Plates'];
const EQUIP_BONUS = [1, 1, 2, 3, 5, 8];
/** Buying this one switches the lifter to the yellow-plate sprites. */
export const GOLD_INDEX = 5;

export const equipName = (i: number) => EQUIP_NAMES[i] ?? `Plate +${i - GOLD_INDEX}`;
export const equipBonus = (i: number) => EQUIP_BONUS[i] ?? Math.round(8 * 1.3 ** (i - GOLD_INDEX));
export const equipCost = (i: number) => Math.round((20 * 2.3 ** i) / 5) * 5;
export const hasGold = (s: State) => s.equip > GOLD_INDEX;

/** Base value of a rep before judgement, streak and medals. */
export function repBase(s: State) {
  let v = 1;
  for (let i = 0; i < s.equip; i++) v += equipBonus(i);
  return v;
}

/* ---------- Robots: idle Gains every 5 s ---------- */

export const ROBOTS = [
  { name: 'Robo-Helper', base: 5, out: 1 },
  { name: 'Spotter Bot', base: 60, out: 8 },
  { name: 'Rack Hauler', base: 700, out: 64 },
  { name: 'Titan Frame', base: 8000, out: 512 },
  { name: 'Hydraulic Colossus', base: 91000, out: 4096 },
  { name: 'Forge Engine', base: 1040000, out: 32768 },
  { name: 'Orbital Spotter', base: 11900000, out: 262144 },
];
/** At this many copies a robot tier becomes its Model S (the 2021 sprite swap,
    first only for Robo-Helpers, now for every tier). */
export const MODEL_S_AT = 10;
/** A Model S tier pays this much per robot. */
export const MODEL_S_MULT = 2;
export const isModelS = (s: Pick<State, 'robots'>, tier: number) => s.robots[tier] >= MODEL_S_AT;
/** One robot of this tier's output per cycle, before medals: doubled once the tier is Model S. */
export const tierOut = (s: Pick<State, 'robots'>, tier: number) => ROBOTS[tier].out * (isModelS(s, tier) ? MODEL_S_MULT : 1);

/** Price growth per copy owned; Assembly Line lowers it. */
export const robotGrowth = (s?: State) => (s?.tech.includes('line') ? 1.12 : 1.15);
export const robotCost = (tier: number, owned: number, s?: State) => Math.ceil(ROBOTS[tier].base * robotGrowth(s) ** owned);
export const robotCount = (s: State) => s.robots.reduce((a, b) => a + b, 0);

/** Gains per robot cycle, before medals and streak mirroring. */
const robotBase = (s: State) => s.robots.reduce((a, n, t) => a + n * tierOut(s, t), 0);

export const medalMult = (s: State) => 1 + MEDAL_BONUS * s.medals;
/** Robot income: medals. */
export const robotMult = (s: State) => medalMult(s);

/** Gains one robot cycle pays, with the streak mirror if learned. The mirror
    copies the best streak of the last 60 s (`mirrorStreak`), not the current one.
    `only` limits it to one robot of one tier (Syncopated Surge). */
export function robotPayout(s: State, boost: (tier: number) => number = () => 1, mirrorStreak = s.streak, only = -1) {
  const mirror = s.tech.includes('mirror') ? 0.25 * streakBonus(s, mirrorStreak) : 0;
  /* `boost` is a per-tier multiplier (a vented robot's burst, see fever.ts). */
  const base = s.robots.reduce((a, n, t) => a + (only < 0 ? n : t === only ? 1 : 0) * tierOut(s, t) * boost(t), 0);
  return base ? Math.max(1, Math.round(base * robotMult(s) * (1 + mirror))) : 0;
}
export const robotRate = (s: State) => robotPayout(s) / robotCycleS(s);

/** Syncopated Surge: one robot cycle from the highest tier you own (a bonus lift),
    doubled if that tier is Model S. */
export function surgePayout(s: State, boost: (tier: number) => number = () => 1, mirrorStreak = s.streak) {
  let top = -1;
  s.robots.forEach((n, t) => {
    if (n > 0) top = t;
  });
  if (top < 0) return 0;
  return robotPayout(s, boost, mirrorStreak, top);
}

/* ---------- Technique: one-time buys, this run only ---------- */

export const TECH: { id: TechId; name: string; effect: string; cost: number }[] = [
  { id: 'window', name: 'Timing Drills', effect: 'Perfect window ±70 → ±100 ms', cost: 150 },
  { id: 'mirror', name: 'Robot Mirroring', effect: 'Robots copy 25% of your best streak bonus from the last 60 s', cost: 900 },
  { id: 'cap', name: 'Endurance Sets', effect: 'Streak cap 10 → 15 (up to +150%)', cost: 2500 },
  { id: 'power', name: 'Explosive Press', effect: 'Perfect reps ×5 → ×7', cost: 6000 },
  { id: 'oil', name: 'Oil Change', effect: 'Robots lift every 4 s instead of 5 s', cost: 1500 },
  { id: 'overclock', name: 'Overclock', effect: 'Vent bursts last 25 s instead of 15 s', cost: 3000 },
  { id: 'line', name: 'Assembly Line', effect: 'Robot price growth 1.15 → 1.12 per copy', cost: 3500 },
  { id: 'wind', name: 'Second Wind', effect: 'An off-beat halves your streak instead of resetting it', cost: 1200 },
  { id: 'drill', name: 'Lockstep Drill', effect: 'Robots join your beat at streak 12 instead of 15', cost: 2200 },
  { id: 'longdrop', name: 'Longer Drop Sets', effect: 'Drop Set lasts 15 s instead of 10 s', cost: 3000 },
  { id: 'grip', name: 'Grinder Grip', effect: 'Grind window 1.8 s → 2.5 s', cost: 3000 },
  { id: 'salts', name: 'Extra Salts', effect: '+1 Smelling Salts charge in the meet', cost: 4000 },
  { id: 'steam', name: 'Steam-Powered Pump', effect: 'Venting a robot adds +5 Pump', cost: 1200 },
  { id: 'cloud', name: 'Chalk Cloud', effect: 'An off-beat drains 3 Pump and leaves your streak alone', cost: 1800 },
  { id: 'momentum', name: 'Drop Set Momentum', effect: 'Each Perfect in a Drop Set adds 0.3 s, up to 4.5 s', cost: 4500 },
  { id: 'surge', name: 'Syncopated Surge', effect: 'In Lockstep, every 5th Perfect makes your best robot lift once more', cost: 5000 },
  { id: 'ammonia', name: 'Ammonia Rush', effect: 'A lift made on Smelling Salts restores 10 Cred', cost: 4000 },
  { id: 'golden', name: 'Golden Chassis', effect: 'Robo-Helper Model S vents pay ×2.5 instead of ×2', cost: 2200 },
  { id: 'fresharms', name: 'Fresh Arms', effect: 'After 30+ min away: 12/15 Pump and ×2 tap Gains for 15 reps', cost: 1500 },
];

/* ---------- Medal perks: permanent, bought with medals, kept through meets ---------- */

export const MEDAL_PERKS: { id: MedalId; name: string; effect: string; cost: number }[] = [
  { id: 'memory', name: 'Muscle Memory', effect: 'Every run after a meet starts with Chalk and Timing Drills owned', cost: 3 },
  { id: 'night', name: 'Night Shift', effect: 'Offline robots earn ¾ of their rate instead of ½', cost: 4 },
  { id: 'autovent', name: 'Auto-Vent', effect: 'An overheating robot left alone vents itself at half power', cost: 5 },
  { id: 'tape', name: 'Scouting Tape', effect: 'In Round 1 of a meet, a tell shows his first throw', cost: 8 },
];
export const medalsLeft = (s: State) => Math.max(0, s.medals - s.spent);
export const canBuyMedalPerk = (s: State, id: MedalId) => {
  const m = MEDAL_PERKS.find((x) => x.id === id);
  return !!m && !s.mperks.includes(id) && medalsLeft(s) >= m.cost;
};
/** Spending medals never lowers `medals`, so the +10% each stays. */
export function buyMedalPerk(s: State, id: MedalId): State | null {
  if (!canBuyMedalPerk(s, id)) return null;
  const m = MEDAL_PERKS.find((x) => x.id === id)!;
  return { ...s, spent: s.spent + m.cost, mperks: [...s.mperks, id] };
}
/** A drill shows in the shop once this run has earned this share of its cost. */
export const TECH_REVEAL = 0.4;

export const perfectWindow = (s: State) => (s.tech.includes('window') ? PERFECT_MS_DRILLED : PERFECT_MS);
export const streakCap = (s: State) => (s.tech.includes('cap') ? 15 : 10);
export const perfectMult = (s: State) => (s.tech.includes('power') ? 7 : 5);
export const streakBonus = (s: State, streak = s.streak) => Math.min(streak, streakCap(s)) * STREAK_STEP;

/* ---------- A rep ---------- */

/** Judges a tap at time `t` against the beat clock that started at `t0`.
    Each beat can be hit once: a second tap on a beat already hit is off-beat. */
export function judgeTap(
  t: number,
  t0: number,
  lastBeat: number,
  s: State,
  /* A Drop Set runs a faster beat with tighter windows (fever.ts). */
  period = BEAT_MS,
  windowScale = 1,
): { judge: Judge; beat: number } {
  const k = Math.round((t - t0) / period);
  const off = Math.abs(t - t0 - k * period);
  if (k === lastBeat || off > GOOD_MS * windowScale) return { judge: 'off', beat: lastBeat };
  return { judge: off <= perfectWindow(s) * windowScale ? 'perfect' : 'good', beat: k };
}

export const judgeMult = (s: State, j: Judge) => (j === 'perfect' ? perfectMult(s) : j === 'good' ? GOOD_MULT : OFF_MULT);

/** Robot Lockstep: from this streak, the robots on the turf lift on the player's beat. */
export const LOCKSTEP_AT = 15;
export const LOCKSTEP_AT_DRILLED = 12;
export const lockstepAt = (s: State) => (s.tech.includes('drill') ? LOCKSTEP_AT_DRILLED : LOCKSTEP_AT);
/** Each synced robot sprite adds this to manual tap Gains (max 10 sprites: +20%). */
export const LOCKSTEP_STEP = 0.02;
export const lockstepBonus = (streak: number, synced: number, at = LOCKSTEP_AT) => (streak >= at ? synced * LOCKSTEP_STEP : 0);

/** Applies one rep. `broke` is the streak that was lost (0 if none): all of
    it, or with Second Wind the half that went.
    `perfectBoost` multiplies a Perfect's pay only (the Drop Set's ×2).
    `synced` is how many robot sprites are in Lockstep: added to the streak bonus, not multiplied.
    `tapMult` multiplies the whole rep (Fresh Arms' x2).
    `shielded`: Chalk Cloud paid for this off-beat, so the streak stays. */
export function rep(s: State, j: Judge, perfectBoost = 1, synced = 0, tapMult = 1, shielded = false): { s: State; gain: number; broke: number } {
  let streak = s.streak;
  let broke = 0;
  if (j === 'perfect') streak += 1;
  else if (j === 'off' && !shielded) {
    streak = s.tech.includes('wind') ? Math.floor(streak / 2) : 0;
    broke = s.streak - streak;
  }
  const boost = j === 'perfect' ? perfectBoost : 1;
  const gain = Math.max(1, Math.round(repBase(s) * judgeMult(s, j) * boost * (1 + streakBonus(s, streak) + lockstepBonus(streak, synced, lockstepAt(s))) * medalMult(s) * tapMult));
  return {
    s: { ...s, streak, gains: s.gains + gain, runGains: s.runGains + gain, reps: s.reps + 1 },
    gain,
    broke,
  };
}

/* ---------- Buying ---------- */

export function buyEquip(s: State): State | null {
  const c = equipCost(s.equip);
  if (s.gains < c) return null;
  return { ...s, gains: s.gains - c, equip: s.equip + 1 };
}

export type Bulk = 1 | 10 | 'max';

/** What a bulk buy of this tier gets and costs. Ten needs the price of all ten;
    Max is as many as the Gains cover, or the price of one when that is none. */
export function robotBulk(s: State, tier: number, bulk: Bulk): { n: number; cost: number } {
  const owned = s.robots[tier];
  let n = 1;
  let cost = robotCost(tier, owned, s);
  for (;;) {
    const more = cost + robotCost(tier, owned + n, s);
    if (bulk === 'max' ? more > s.gains : n >= bulk) return { n, cost };
    cost = more;
    n += 1;
  }
}

export function buyRobot(s: State, tier: number, bulk: Bulk = 1): State | null {
  const { n, cost } = robotBulk(s, tier, bulk);
  if (s.gains < cost) return null;
  const robots = s.robots.slice();
  robots[tier] += n;
  return { ...s, gains: s.gains - cost, robots };
}

export function buyTech(s: State, id: TechId): State | null {
  const t = TECH.find((x) => x.id === id);
  if (!t || s.tech.includes(id) || s.gains < t.cost) return null;
  return { ...s, gains: s.gains - t.cost, tech: [...s.tech, id] };
}

/** A robot tier shows once the one before it is owned (the first always shows). */
export const robotVisible = (s: State, tier: number) =>
  tier === 0 || s.robots[tier - 1] > 0 || s.runGains >= ROBOTS[tier].base * 0.5;

/* ---------- Body stage and the lifter's max ---------- */

export type Body = 'weakling' | 'normal' | 'strong';
/** The 2021 rule: below half the meet's requirement, at half, at full. */
export function bodyStage(s: State): Body {
  const req = meetReq(s.meet);
  return s.runGains >= req ? 'strong' : s.runGains >= req / 2 ? 'normal' : 'weakling';
}

const round5 = (x: number) => Math.round(x / 5) * 5;
const round25 = (x: number) => Math.round(x / 2.5) * 2.5;

/** The lifter's 1RM in lb: equipment, medals and this run's Gains. */
export const maxLb = (s: State) =>
  round5(95 + 10 * s.equip + 5 * s.medals + 15 * Math.log10(1 + s.runGains));

/* ---------- Skill tree: equipment and technique on one hex map ----------
   Same upgrades, costs and effects as the old Equipment and Technique
   shops; the tree only adds prerequisites. Gear is still a count
   (`s.equip`), so gear nodes go in order; technique is still `s.tech`.
   Hex coordinates are axial (q, r) for flat-top hexes, the lifter at 0,0:
   the gear ring winds clockwise around the lifter from the top, technique
   hangs off it on the outer ring. */

export type NodeId = 'lifter' | 'chalk' | 'wraps' | 'belt' | 'sleeves' | 'shirt' | 'gold' | 'plates' | TechId;
export type NodeKind = 'root' | 'gear' | 'tech' | 'repeat';
export type TreeNode = {
  id: NodeId;
  kind: NodeKind;
  q: number;
  r: number;
  requires: NodeId[];
  /** Gear: its index on the equipment ladder. */
  gear?: number;
  /** Also needs at least one robot owned. */
  robot?: boolean;
};

export const TREE: TreeNode[] = [
  { id: 'lifter', kind: 'root', q: 0, r: 0, requires: [] },
  { id: 'chalk', kind: 'gear', gear: 0, q: 0, r: -1, requires: ['lifter'] },
  { id: 'wraps', kind: 'gear', gear: 1, q: 1, r: -1, requires: ['chalk'] },
  { id: 'belt', kind: 'gear', gear: 2, q: 1, r: 0, requires: ['wraps'] },
  { id: 'sleeves', kind: 'gear', gear: 3, q: 0, r: 1, requires: ['belt'] },
  { id: 'shirt', kind: 'gear', gear: 4, q: -1, r: 1, requires: ['sleeves'] },
  { id: 'gold', kind: 'gear', gear: GOLD_INDEX, q: -1, r: 0, requires: ['shirt'] },
  { id: 'plates', kind: 'repeat', q: -2, r: 1, requires: ['gold'] },
  { id: 'window', kind: 'tech', q: 1, r: -2, requires: ['chalk'] },
  { id: 'power', kind: 'tech', q: 2, r: -2, requires: ['window', 'wraps'] },
  { id: 'mirror', kind: 'tech', q: 2, r: -1, requires: ['belt'], robot: true },
  { id: 'cap', kind: 'tech', q: -1, r: 2, requires: ['sleeves'] },
  /* Robot branch, off Robot Mirroring. */
  { id: 'oil', kind: 'tech', q: 2, r: 0, requires: ['mirror'], robot: true },
  { id: 'overclock', kind: 'tech', q: 3, r: -1, requires: ['mirror'], robot: true },
  { id: 'line', kind: 'tech', q: 3, r: 0, requires: ['oil'], robot: true },
  { id: 'steam', kind: 'tech', q: 3, r: -2, requires: ['overclock'], robot: true },
  { id: 'golden', kind: 'tech', q: 2, r: 1, requires: ['line'], robot: true },
  /* Rhythm branch, off Timing Drills. */
  { id: 'wind', kind: 'tech', q: 0, r: -2, requires: ['window'] },
  { id: 'drill', kind: 'tech', q: -1, r: -1, requires: ['wind'] },
  { id: 'longdrop', kind: 'tech', q: 2, r: -3, requires: ['window'] },
  { id: 'cloud', kind: 'tech', q: -1, r: -2, requires: ['wind'] },
  { id: 'momentum', kind: 'tech', q: 3, r: -3, requires: ['longdrop'] },
  { id: 'surge', kind: 'tech', q: -2, r: -1, requires: ['drill'], robot: true },
  { id: 'fresharms', kind: 'tech', q: -2, r: 0, requires: ['chalk'] },
  /* Meet prep, off Endurance Sets. */
  { id: 'salts', kind: 'tech', q: 0, r: 2, requires: ['cap'] },
  { id: 'grip', kind: 'tech', q: -2, r: 2, requires: ['cap'] },
  { id: 'ammonia', kind: 'tech', q: 1, r: 1, requires: ['salts'] },
];

export type NodeState = 'owned' | 'available' | 'locked' | 'hidden';

export const treeNode = (id: NodeId) => TREE.find((n) => n.id === id) as TreeNode;
const techOf = (id: NodeId) => TECH.find((t) => t.id === id);
/** Extra plates bought past Gold Plates. */
export const plateLevel = (s: State) => Math.max(0, s.equip - GOLD_INDEX - 1);

function isOwned(s: State, n: TreeNode) {
  if (n.kind === 'root') return true;
  if (n.kind === 'gear') return s.equip > (n.gear as number);
  if (n.kind === 'repeat') return plateLevel(s) > 0;
  return s.tech.includes(n.id as TechId);
}

/** Technique keeps the old shop's rule: it shows once this run has earned
    TECH_REVEAL of its cost. */
const revealed = (s: State, n: TreeNode) => n.kind !== 'tech' || s.runGains >= (techOf(n.id)?.cost ?? 0) * TECH_REVEAL;
const reqsOwned = (s: State, n: TreeNode) => n.requires.every((r) => isOwned(s, treeNode(r)));
const reqsMet = (s: State, n: TreeNode) => reqsOwned(s, n) && (!n.robot || robotCount(s) > 0);

/** owned: lit. available: buyable now (cost permitting). locked: a fog hex
    one step past what is available (or waiting on Gains or a robot).
    hidden: further out. The repeatable Plates node stays available. */
export function nodeState(s: State, id: NodeId): NodeState {
  const n = treeNode(id);
  if (n.kind === 'repeat') {
    if (reqsMet(s, n)) return 'available';
  } else if (isOwned(s, n)) return 'owned';
  if (reqsMet(s, n) && revealed(s, n)) return 'available';
  const near = n.requires.every((r) => {
    const st = nodeState(s, r);
    return st === 'owned' || st === 'available';
  });
  return near ? 'locked' : 'hidden';
}

export function nodeCost(s: State, id: NodeId) {
  const n = treeNode(id);
  if (n.kind === 'gear') return equipCost(n.gear as number);
  if (n.kind === 'repeat') return equipCost(Math.max(s.equip, GOLD_INDEX + 1));
  return techOf(id)?.cost ?? 0;
}

export const canBuy = (s: State, id: NodeId) => nodeState(s, id) === 'available' && s.gains >= nodeCost(s, id);

export function buyNode(s: State, id: NodeId): State | null {
  if (!canBuy(s, id)) return null;
  const n = treeNode(id);
  if (n.kind === 'gear' || n.kind === 'repeat') return buyEquip(s);
  return buyTech(s, id as TechId);
}

/** Nodes affordable right now: the shop tile's "3 ready". */
export const treeReady = (s: State) => TREE.filter((n) => canBuy(s, n.id)).length;

export function nodeName(s: State, id: NodeId) {
  const n = treeNode(id);
  if (n.kind === 'root') return 'Lifter';
  if (n.kind === 'gear') return equipName(n.gear as number);
  if (n.kind === 'repeat') return plateLevel(s) > 0 ? `Plates +${plateLevel(s)}` : 'Plates';
  return techOf(id)?.name ?? id;
}

export type NodeInfo = {
  id: NodeId;
  kind: NodeKind;
  name: string;
  state: NodeState;
  cost: number;
  /** What it does, in numbers for the current state. */
  lines: string[];
  /** Why it can't be bought yet, if locked. */
  need: string | null;
};

/** A Perfect rep's Gains at the current streak (the streak it would reach). */
const perfectRep = (s: State) =>
  Math.max(1, Math.round(repBase(s) * perfectMult(s) * (1 + streakBonus(s, s.streak + 1)) * medalMult(s)));

export function nodeInfo(s: State, id: NodeId): NodeInfo {
  const n = treeNode(id);
  const state = nodeState(s, id);
  const lines: string[] = [];
  const pct = (x: number) => `+${Math.round(x * 100)}%`;
  if (n.kind === 'root') {
    lines.push(`Rep base ${fmt(repBase(s))} before multipliers`);
    lines.push(`Perfect ×${perfectMult(s)} · Good ×${GOOD_MULT} · off-beat ×${OFF_MULT}`);
    lines.push(`Streak cap ${streakCap(s)} (up to ${pct(streakCap(s) * STREAK_STEP)}) · 1RM ${maxLb(s)} lb`);
  } else if (n.kind === 'gear' || n.kind === 'repeat') {
    const i = n.kind === 'gear' ? (n.gear as number) : Math.max(s.equip, GOLD_INDEX + 1);
    const b = equipBonus(i);
    if (state === 'owned') lines.push(`+${b} to every rep (owned)`);
    else if (i === s.equip) {
      lines.push(`Rep base ${fmt(repBase(s))} → ${fmt(repBase(s) + b)}`);
      lines.push(`1RM ${maxLb(s)} → ${maxLb({ ...s, equip: s.equip + 1 })} lb`);
    } else lines.push(`+${b} to every rep`);
    if (n.kind === 'repeat') lines.unshift(`Plates +${plateLevel(s)} → +${plateLevel(s) + 1}, buy again and again`);
    if (i === GOLD_INDEX) lines.push('Gold plates on the bar');
  } else if (id === 'window') {
    lines.push(`Perfect window ±${PERFECT_MS} → ±${PERFECT_MS_DRILLED} ms`);
    lines.push(`Good window stays ±${GOOD_MS} ms`);
  } else if (id === 'cap') {
    lines.push('Streak cap 10 → 15');
    lines.push(`Top streak bonus ${pct(10 * STREAK_STEP)} → ${pct(15 * STREAK_STEP)}`);
  } else if (id === 'power') {
    const has = s.tech.includes('power');
    const without = { ...s, tech: s.tech.filter((t) => t !== 'power') };
    lines.push('Perfect ×5 → ×7');
    lines.push(`A Perfect rep now: ${fmt(perfectRep(without))} → ${fmt(perfectRep({ ...without, tech: [...without.tech, 'power'] }))}${has ? ' (owned)' : ''}`);
  } else if (id === 'mirror') {
    lines.push(`Robots copy 25% of your best streak bonus from the last 60 s`);
    if (robotCount(s) > 0) {
      const full = { ...s, streak: streakCap(s), tech: s.tech.filter((t) => t !== 'mirror') };
      lines.push(`At a full streak: ${fmt(robotPayout(full))} → ${fmt(robotPayout({ ...full, tech: [...full.tech, 'mirror'] }))} every ${robotCycleS(s)} s`);
    }
  } else if (id === 'oil') {
    lines.push(`Robots lift every ${ROBOT_CYCLE_S_OILED} s instead of ${ROBOT_CYCLE_S} s (+25% income, also while away)`);
    if (robotCount(s) > 0) {
      const base = { ...s, tech: s.tech.filter((t) => t !== 'oil') };
      lines.push(`Now: ${fmtRate(robotRate(base))} → ${fmtRate(robotRate({ ...base, tech: [...base.tech, 'oil'] }))} Gains/s`);
    }
  } else if (id === 'line') {
    lines.push('Robot price growth 1.15 → 1.12 per copy');
    const cheap = ROBOTS.findIndex((_, t) => robotVisible(s, t) && s.robots[t] > 0);
    const t = cheap < 0 ? 0 : cheap;
    const base = { ...s, tech: s.tech.filter((x) => x !== 'line') };
    lines.push(`Next ${ROBOTS[t].name}: ${fmt(robotCost(t, s.robots[t], base))} → ${fmt(robotCost(t, s.robots[t], { ...base, tech: [...base.tech, 'line'] }))}`);
  } else if (id === 'overclock') {
    lines.push('Vent bursts last 25 s instead of 15 s');
    lines.push('Same ×3 on that tier (×2 on all for a Robo-Helper Model S)');
  } else if (id === 'steam') {
    lines.push('Venting an overheating robot adds +5 Pump');
    lines.push('A Drop Set fills at 15, so a vent is a third of one');
  } else if (id === 'cloud') {
    lines.push('Off-beats cost 3 Pump, not streak');
    lines.push('Works in a Drop Set too: 3 off the bar ends it sooner');
    lines.push('With under 3 left, your streak is hit as before');
  } else if (id === 'momentum') {
    lines.push('Each Perfect in a Drop Set adds 0.3 s to it');
    lines.push('Up to +4.5 s per Drop Set');
  } else if (id === 'surge') {
    lines.push('In Robot Lockstep, every 5th Perfect makes your highest-tier robot lift once more');
    lines.push('That lift pays one robot cycle from that tier');
  } else if (id === 'ammonia') {
    lines.push('Make a lift while Smelling Salts is active: +10 Cred');
    lines.push('Capped at the Cred you started the battle with');
  } else if (id === 'golden') {
    lines.push('Robo-Helper Model S vents pay ×2.5 on all robots instead of ×2');
    lines.push('Only the vent multiplier changes; you still need 10 Robo-Helpers');
  } else if (id === 'fresharms') {
    lines.push('Back after 30+ min away: Pump starts at 12 of 15');
    lines.push('And your tap Gains are ×2 for the first 15 reps');
  } else if (id === 'wind') {
    lines.push('An off-beat halves your streak (rounded down) instead of resetting it to 0');
    lines.push(`From a streak of ${Math.max(streakCap(s), 10)}: 0 → ${Math.floor(Math.max(streakCap(s), 10) / 2)}`);
  } else if (id === 'drill') {
    lines.push(`Robots join your beat at streak ${LOCKSTEP_AT_DRILLED} instead of ${LOCKSTEP_AT}`);
    lines.push(`Each synced robot sprite adds +${LOCKSTEP_STEP * 100}% to your tap Gains (up to +20%)`);
  } else if (id === 'longdrop') {
    lines.push('Drop Set lasts 15 s instead of 10 s');
    lines.push('Same faster beat, tighter windows and ×2 Perfects');
  } else if (id === 'salts') {
    lines.push('+1 Smelling Salts charge in the meet: 1 → 2');
    lines.push('Each charge: needle ×1.25 slower, green ×1.2 wider');
  } else if (id === 'grip') {
    lines.push('Grind window 1.8 s → 2.5 s');
    lines.push('The same presses to finish: 6 / 8 / 10');
  }
  let need: string | null = null;
  if (state === 'locked' || state === 'hidden') {
    const missing = n.requires.filter((r) => !isOwned(s, treeNode(r))).map((r) => nodeName(s, r));
    if (n.robot && robotCount(s) === 0) missing.push('a robot');
    if (missing.length) need = `Needs ${missing.join(' and ')}`;
    else if (!revealed(s, n)) need = `Opens after ${fmt(Math.ceil(nodeCost(s, id) * TECH_REVEAL))} Gains this run`;
  }
  return { id, kind: n.kind, name: nodeName(s, id), state, cost: nodeCost(s, id), lines, need };
}

/* ---------- Gym TV tapes: the owner's Flipnotes, one more per meet ---------- */

export const TAPES = [
  'Ei9tXoreNMQ',
  'Ln_TDGKcK6o',
  'uyNAC5RpPKM',
  'vXC0QB45ntw',
  'iKox0rqKU7w',
  'lLiFBqxT8bE',
  '9CYdax6VG6w',
  'Jd02GBTYWzI',
  'w8rX0aPw3js',
];
export const tapesUnlocked = (s: State) => Math.min(TAPES.length, 3 + s.meet);

/* ---------- Meets (prestige) ---------- */

const MEET_NAMES = ['Local', 'County', 'State', 'Regional', 'National', 'World'];
export const meetName = (i: number) => (i < MEET_NAMES.length ? `${MEET_NAMES[i]} Meet` : `Open #${i - MEET_NAMES.length + 1}`);

const MEET_REQ0 = 500000;
const MEET_GROWTH = 3;
/** Gains this run needed to enter meet `i`, rounded to two significant figures. */
export function meetReq(i: number) {
  const r = MEET_REQ0 * MEET_GROWTH ** i;
  const p = 10 ** (Math.floor(Math.log10(r)) - 1);
  return Math.round(r / p) * p;
}

export const meetOpen = (s: State) => s.runGains >= meetReq(s.meet);

/** The battle's three weights: Light, Heavy, Max (90 / 100 / 105% of max). */
export const openers = (max: number) => [0.9, 1, 1.05].map((k) => round25(max * k));

/** The press meter for a weight: a narrower zone and a faster needle the
    heavier it is against your max, and a bit of both per meet tier. */
export function pressMeter(weight: number, max: number, meet: number) {
  const r = weight / max;
  const d = 1 + 0.06 * Math.min(meet, 15);
  const width = Math.min(0.34, Math.max(0.07, 0.34 - (r - 0.9) * 1.4)) / d;
  const sweepS = Math.min(1.3, Math.max(0.5, 1.25 - (r - 0.9) * 3)) / d;
  return { width, sweepS };
}

/** White lights for a stop at `pos` with the zone centred on `centre`. Two or
    three whites is a good lift. */
export function judgeLights(pos: number, centre: number, width: number) {
  const d = Math.abs(pos - centre);
  const half = width / 2;
  return d <= half * 0.55 ? 3 : d <= half ? 2 : d <= half + 0.05 ? 1 : 0;
}

const PERK_IDS: PerkId[] = ['chalk', 'offline', 'crew'];
export const PERKS: Record<PerkId, string> = {
  chalk: 'Start each run with Chalk',
  offline: 'Offline cap +2 h',
  crew: 'Start each run with 3 Robo-Helpers',
};
/** Placing at the first three meets unlocks one perk each. */
const MEET_PERK: (PerkId | undefined)[] = ['chalk', 'offline', 'crew'];

export type MeetResult = { place: 0 | 1 | 2 | 3; medals: number; perk: PerkId | null; best: number; stip?: StipId };

/** A battle's result: the cred you kept sets the place (60% / 30% of the
    cred you started with); a loss still pays one medal. Made lifts count up
    to three, as in the old three attempts. A stipulation's medal multiplier
    applies only at 1st or 2nd place. */
export function battleResult(
  s: State,
  won: boolean,
  credLeft: number,
  made: number[],
  start = 100,
  stip?: { id: StipId; mult: number },
): MeetResult {
  const best = made.reduce((m, w) => Math.max(m, w), 0);
  const place = !won ? 0 : credLeft >= start * 0.6 ? 1 : credLeft >= start * 0.3 ? 2 : 3;
  const base = [0, 3, 2, 1][place];
  let medals = place === 0 ? 1 : (base + Math.min(3, made.length)) * (1 + s.meet);
  const bonus = stip && (place === 1 || place === 2);
  if (bonus) medals = Math.round(medals * stip.mult);
  const p = MEET_PERK[s.meet];
  const perk = place > 0 && p && !s.perks.includes(p) ? p : null;
  return { place: place as MeetResult['place'], medals, perk, best, ...(bonus ? { stip: stip.id } : {}) };
}

/** A meet left mid-way (a reload): scored as no lift. */
export const FORFEIT: MeetResult = { place: 0, medals: 1, perk: null, best: 0 };

/** A new run after a meet. Medals and perks stay; the rest goes to 0. */
export function newRun(s: State, res: MeetResult): State {
  const perks = res.perk ? [...s.perks, res.perk] : s.perks;
  return {
    ...s,
    gains: 0,
    runGains: 0,
    equip: perks.includes('chalk') || s.mperks.includes('memory') ? 1 : 0,
    robots: ROBOTS.map((_, i) => (i === 0 && perks.includes('crew') ? 3 : 0)),
    tech: s.mperks.includes('memory') ? ['window'] : [],
    streak: 0,
    medals: s.medals + res.medals,
    meet: s.meet + 1,
    perks,
    bestLift: Math.max(s.bestLift, res.best),
    inMeet: false,
    ...(res.stip && !(s.stips ?? []).includes(res.stip) ? { stips: [...(s.stips ?? []), res.stip] } : {}),
  };
}

/* ---------- Offline ---------- */

export const offlineCapS = (s: State) => (4 + (s.perks.includes('offline') ? 2 : 0)) * 3600;

/** Robots keep lifting at half rate (¾ with the Night Shift medal perk) while you're away, up to the cap. */
export function offline(s: State, now: number): Away | null {
  const gone = (now - s.lastSeen) / 1000;
  const n = robotCount(s);
  if (gone < 60 || n === 0) return null;
  const cycles = Math.floor(Math.min(gone, offlineCapS(s)) / robotCycleS(s));
  return {
    seconds: Math.min(gone, offlineCapS(s)),
    reps: cycles * n,
    gains: Math.round(cycles * robotBase(s) * robotMult(s) * offlineRate(s)),
  };
}

/* ---------- Numbers ---------- */

/** 950, 1.2K, 34K, 5.6M, 7.8B, then 1.2e12. */
export function fmt(n: number) {
  if (n < 1000) return String(Math.floor(n));
  if (n >= 1e12) return n.toExponential(1).replace('e+', 'e');
  const units = ['K', 'M', 'B'];
  let u = -1;
  while (n >= 1000 && u < 2) {
    n /= 1000;
    u++;
  }
  const s = n >= 100 ? String(Math.floor(n)) : (Math.floor(n * 10) / 10).toFixed(1).replace(/\.0$/, '');
  return s + units[u];
}

/** Like fmt, with one decimal under 10 (rates and small rep values). */
export const fmtRate = (n: number) => (n < 10 && !Number.isInteger(n) ? (Math.floor(n * 10) / 10).toFixed(1).replace(/\.0$/, '') : fmt(n));

export function fmtTime(sec: number) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return h > 0 ? `${h} h ${m} min` : `${Math.max(1, m)} min`;
}
