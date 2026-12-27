/* Quick check for dailyRival.ts: npx tsx src/games/workout/dailyRival.check.ts */
import assert from 'node:assert';
import { advanceStats, hashSeed, liveStreak, markFor, mulberry32, NO_STATS, parseDaily, prevDay, recapFor, remixRival, stampFor, statsOf } from './dailyRival';

const a = remixRival('2026-12-09');
assert.deepStrictEqual(a, remixRival('2026-12-09'), 'same date, same rival');

for (let d = 0; d < 400; d++) {
  const r = remixRival(new Date(Date.UTC(2026, 11, 28 + d)).toISOString().slice(0, 10));
  assert.strictEqual(r.quirk === 'armour', r.skin === 'GALAHAD', 'armour and its trick go together');
}

const names = new Set<string>();
const combos = new Set<string>();
for (let d = 1; d <= 60; d++) {
  const r = remixRival(`2026-${d <= 30 ? '11' : '12'}-${String((d % 30) + 1).padStart(2, '0')}`);
  assert(r.name.endsWith(' CHAD'));
  names.add(r.name);
  combos.add(`${r.name}|${r.quirk}|${r.skin}|${r.body}`);
}
assert(names.size > 5 && combos.size > 30, `too little variety: ${names.size} names, ${combos.size} combos`);

const m1 = mulberry32(hashSeed('x'));
const m2 = mulberry32(hashSeed('x'));
assert.deepStrictEqual([m1(), m1()], [m2(), m2()]);

/* Streak: calendar days. */
assert.strictEqual(prevDay('2026-03-01'), '2026-02-28', 'month boundary');
assert.strictEqual(prevDay('2026-01-01'), '2025-12-31', 'year boundary');
assert.strictEqual(prevDay('2028-03-01'), '2028-02-29', 'leap day');
let st = advanceStats(NO_STATS, '2026-11-30', 'W');
assert.deepStrictEqual(st, { streak: 1, best: 1, wins: 1, last: '2026-11-30' }, 'first finish');
st = advanceStats(st, '2026-12-01', 'L');
st = advanceStats(st, '2026-12-02', 'D');
assert.deepStrictEqual(st, { streak: 3, best: 3, wins: 1, last: '2026-12-02' }, 'consecutive days over a month boundary');
assert.strictEqual(advanceStats(st, '2026-12-02', 'W'), st, 'one finish per day');
const gap = advanceStats(st, '2026-12-04', 'W');
assert.deepStrictEqual(gap, { streak: 1, best: 3, wins: 2, last: '2026-12-04' }, 'a gap resets the streak, keeps best');
/* A walked-out day is saved with the old numbers and isn't a finish, so the next finish sees a gap. */
const walked = statsOf(parseDaily({ date: '2026-12-03', result: 'L', recap: 'x', walked: true, ...st }));
assert.deepStrictEqual(walked, st, 'walked-out record carries the old stats');
assert.strictEqual(advanceStats(walked, '2026-12-04', 'W').streak, 1, 'walked-out day breaks the streak');
assert.strictEqual(liveStreak(st, '2026-12-02'), 3, 'finished today');
assert.strictEqual(liveStreak(st, '2026-12-03'), 3, 'finished yesterday, still alive');
assert.strictEqual(liveStreak(st, '2026-12-04'), 0, 'two days quiet: 0');
assert.strictEqual(liveStreak(NO_STATS, '2026-12-04'), 0);
assert.deepStrictEqual(statsOf(parseDaily({ date: '2026-12-01', result: 'W', recap: 'old save' })), NO_STATS, 'old save: no history');
assert.deepStrictEqual(statsOf(parseDaily({ date: 'x', result: 'W', recap: 'r', streak: 'a', last: 'nope' })), NO_STATS, 'junk is ignored');
assert.deepStrictEqual([2, 3, 6, 7, 13, 14, 29, 30, 90].map(stampFor), [0, 3, 3, 7, 7, 14, 14, 30, 30], 'stamps by best');

console.log(a);
console.log(`60 dates: ${names.size} names, ${combos.size} distinct rivals`);
console.log(recapFor('2026-12-09', a, [markFor(true, false), markFor(false, true), markFor(true, false)], { you: 80, foe: 50 }).recap);
console.log('OK');
