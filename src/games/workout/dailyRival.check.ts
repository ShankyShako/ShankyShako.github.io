/* Quick check for dailyRival.ts: npx tsx src/games/workout/dailyRival.check.ts */
import assert from 'node:assert';
import { hashSeed, markFor, mulberry32, recapFor, remixRival } from './dailyRival';

const a = remixRival('2026-12-09');
assert.deepStrictEqual(a, remixRival('2026-12-09'), 'same date, same rival');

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

console.log(a);
console.log(`60 dates: ${names.size} names, ${combos.size} distinct rivals`);
console.log(recapFor('2026-12-09', a, [markFor(true, false), markFor(false, true), markFor(true, false)], { you: 80, foe: 50 }).recap);
console.log('OK');
