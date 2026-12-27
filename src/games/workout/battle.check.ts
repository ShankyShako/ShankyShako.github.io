/* Quick check for the newer rivals' rules: npx tsx src/games/workout/battle.check.ts */
import assert from 'node:assert';
import type { Quirk, Side, Tier } from './battle';
import { adSpan, AMBER, applyCred, armourHit, CHEER_CRED, driftTo, favourite, foeLift, foePick, foeThrow, landAfter, landWidth, LAND_MAX, resolve, rivalFor, RIVALS, rps, SALTS_ZONE, START_CRED, stepTier, randomThrow, zoneWidthFor } from './battle';
import { judgeLights, pressMeter } from './engine';

assert.strictEqual(new Set(RIVALS.map((r) => r.name)).size, 15);
assert.strictEqual(new Set(RIVALS.map((r) => r.quirk)).size, 15, 'every rival has his own trick');

/* Every zone the game can place, at every meet and weight. */
for (let meet = 0; meet <= 30; meet++)
  for (const w of [90, 100, 105]) {
    const { width } = pressMeter(w, 100, meet);
    const lo = width / 2 + 0.06;
    for (let i = 0; i <= 50; i++) {
      const c = lo + (i / 50) * (1 - 2 * lo);
      const ad = adSpan(c, width);
      const half = (width * SALTS_ZONE) / 2 + AMBER;
      assert(ad.from >= 0 && ad.to <= 1 && ad.to - ad.from > 0.2, `ad too thin at ${c}, ${width}`);
      assert(ad.to <= c - half || ad.from >= c + half, 'the ad covers the green or its amber');
      for (const r of [0, 0.3, 0.7, 0.999]) {
        const to = driftTo(c, width, r);
        assert(to >= lo - 1e-9 && to <= 1 - lo + 1e-9, 'the green leaves the meter');
        assert(Math.abs(to - c) >= 0.15, `the green barely moves: ${to - c}`);
      }
    }
  }

assert.deepStrictEqual([0, 1, 2].map((t) => stepTier(t as Tier, false, 0.1)), [1, 2, 1]);
assert.strictEqual(stepTier(1, true, 0.9), 2, 'no Light under Ego Lifting');
assert.strictEqual(favourite(['rock', 'paper', 'rock']), 'rock');
assert.strictEqual(rps('rock', foeThrow('study', 'rock', 2, undefined, undefined, 0, ['rock'])), 'foe', 'GRAD counters your favourite');
assert.strictEqual(armourHit(-45), -23);
assert.strictEqual(landAfter(LAND_MAX, 'foe'), LAND_MAX);
assert.strictEqual(landAfter(0, 'you'), 0);

/* Whole battles, for a loose, a decent and a sharp player: `spread` is how far
   from the green's middle they can stop. */
function battle(quirk: Quirk, meet: number, spread: number, cheer = CHEER_CRED) {
  let cred = { you: START_CRED as number, foe: START_CRED as number };
  let land = 0;
  let armour = true;
  for (let round = 1; round <= 200; round++) {
    let w: Side | 'tie' = 'tie';
    while (w === 'tie') w = rps(randomThrow(), randomThrow());
    const by: Side = w;
    let tier: Tier = by === 'you' ? 1 : foePick(cred, Math.random(), quirk);
    if (by === 'you' && quirk === 'step') tier = stepTier(tier, false);
    const m = pressMeter([90, 100, 105][tier], 100, meet);
    const you = judgeLights(0.5 + (Math.random() + Math.random() - 1) * spread, 0.5, zoneWidthFor(m.width, false) * landWidth(land)) >= 2;
    const foe = foeLift(tier, meet, Math.random(), Math.random(), quirk).made;
    const d = resolve(tier, by, you, foe);
    if (quirk === 'armour' && armour && d.foe < 0) (d.foe = armourHit(d.foe)), (armour = false);
    if (quirk === 'cheer' && you && foe) d.you = d.foe = cheer;
    if (quirk === 'conquer') land = landAfter(land, you === foe ? null : you ? 'you' : 'foe');
    cred = { you: applyCred(cred.you, d.you), foe: applyCred(cred.foe, d.foe) };
    if (cred.you <= 0 || cred.foe <= 0) return { round, won: cred.foe <= 0 };
  }
  return { round: 200, won: false };
}
for (const spread of [0.2, 0.13, 0.05]) {
  const run = (meet: number, quirk: Quirk) => {
    const n = 4000;
    const games = Array.from({ length: n }, () => battle(quirk, meet, spread));
    return { rounds: games.reduce((a, g) => a + g.round, 0) / n, won: Math.round((games.filter((g) => g.won).length / n) * 100) };
  };
  for (const meet of [11, 12, 13]) {
    const { name, quirk } = rivalFor(meet);
    const plain = run(meet, 'mirror');
    const r = run(meet, quirk);
    console.log(`spread ${spread}, ${name}: ${r.rounds.toFixed(1)} rounds, won ${r.won}% (without his trick ${plain.rounds.toFixed(1)}, ${plain.won}%)`);
    assert(r.rounds < plain.rounds * 1.6, `${name}'s battles drag`);
  }
}
console.log('battle checks pass');
