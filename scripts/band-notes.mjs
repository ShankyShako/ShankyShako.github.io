/* Lists every note the Workout music can ask of its samples, as JSON: {part: {sample: {midi: longest seconds}}}.
   It runs the real scores (every streak, scene and round) on a stand-in AudioContext with a pretend sample for every key.
   band-samples.py reads it to render only what is used. Run: node scripts/band-notes.mjs */
import { build } from 'esbuild';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DIR = fileURLToPath(new URL('../src/games/workout/', import.meta.url));
/** Which file each sample goes in: shared by both sets, gym (and the usual meets), or the beach meet. */
export const PARTS = {
  shared: ['trumpet', 'horn', 'trombone', 'brass', 'reverse', 'shredA', 'shredB', 'muteA', 'muteB', 'driveA', 'driveB'],
  gym: ['bass', 'clean', 'strings', 'power'],
  beach: ['square', 'glock', 'orch', 'accordion', 'organ', 'slap', 'marimba', 'slow', 'standard'],
};
const names = Object.values(PARTS).flat(), map = {};
for (const [part, list] of Object.entries(PARTS)) map[part] = Object.fromEntries(list.map((s) => [s, Array.from({ length: 128 }, (_, m) => [m, names.indexOf(s) * 100000 + m * 500, 400])]));

const { outputFiles } = await build({
  stdin: { contents: `export { play } from './song'; export { PHRASES, SCENES, tapsIn, vsChord } from './meetTune'; export { load, ready } from './sampler';`, resolveDir: DIR, loader: 'ts' },
  bundle: true, write: false, format: 'esm', logLevel: 'error',
  plugins: [{ name: 'pretend', setup(b) {
    b.onResolve({ filter: /samples\// }, (a) => ({ path: a.path, namespace: 'pretend' }));
    b.onLoad({ filter: /.*/, namespace: 'pretend' }, (a) => ({ contents: a.path.endsWith('.json') ? JSON.stringify(map) : JSON.stringify(a.path), loader: 'json' }));
  } }],
});
const bundle = join(mkdtempSync(join(tmpdir(), 'band-')), 'band.mjs'); writeFileSync(bundle, outputFiles[0].contents);
const { play, PHRASES, SCENES, tapsIn, vsChord, load, ready } = await import(pathToFileURL(bundle).href);

const longest = {};
const param = () => new Proxy({ value: 0 }, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
const node = () => { const ps = {}; return new Proxy({}, { get: (o, k) => o[k] ?? (k === 'connect' || k === 'disconnect' ? () => {} : ps[k] ??= param()), set: (o, k, v) => { o[k] = v; return true; } }); };
const source = () => {
  const s = node(); let from = 0, at = 0;
  s.start = (t, off = 0) => { from = t; at = off; };
  s.stop = (t) => { const i = Math.floor(at / 100000), m = Math.round((at % 100000) / 500 - (names[i] === 'reverse' ? 0.4 : 0)), l = (t - from) * s.playbackRate.value; (longest[names[i]] ??= {})[m] = Math.max(longest[names[i]][m] ?? 0, l); };
  return s;
};
const ctx = {
  sampleRate: 1000, currentTime: 0, createBufferSource: source,
  createPeriodicWave: () => ({}),
  createBuffer: (n, len) => ({ sampleRate: 1000, getChannelData: () => new Float32Array(len) }),
  decodeAudioData: async () => ({ sampleRate: 1000, copyFromChannel: (a) => { a[0] = 1; } }),
};
for (const k of ['Gain', 'BiquadFilter', 'StereoPanner', 'WaveShaper', 'Convolver', 'Delay', 'Oscillator']) ctx[`create${k}`] = node;
ctx.createOscillator = () => Object.assign(node(), { setPeriodicWave() {}, start() {}, stop() {} });
globalThis.OfflineAudioContext = function () { return ctx; }; // the sampler decodes on one of these
globalThis.fetch = async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(0) });
await load(ctx, 'soundfont'); await load(ctx, 'console90s');
if (!ready('soundfont') || !ready('console90s')) throw new Error('pretend samples did not load');

const SLOW = 1, out = { soundfont: node(), console90s: node() };
const beat = (kit, plan) => play(ctx, out[kit], 0, SLOW * 1000, { kits: { gym: 'soundfont', meet: kit }, streak: 0, drop: false, ...plan });
for (let k = 0; k < 128; k++) {
  for (const streak of [0, 3, 5, 10, 15, 25, 50, 100]) for (const drop of [false, true]) beat('soundfont', { k, streak, drop, gym: { tier: streak >= 100 ? 3 : streak >= 50 ? 2 : streak >= 25 ? 1 : 0, hit: true } });
  for (const kit of ['soundfont', 'console90s']) {
    for (const only of ['rhythm', 'soft']) for (const over of [undefined, vsChord]) for (const tier of [0, 3]) beat('soundfont', { k, streak: 12, gym: { tier, only, over } });
    if (k < 8) for (const phrase of Object.keys(PHRASES)) if (k < tapsIn(phrase)) for (const only of [undefined, 'rhythm', 'tune']) for (const scene of SCENES) if (scene !== 'win' && scene !== 'lose') for (const round of [1, 2, 3]) for (const ahead of [-1, 0, 1]) for (const rush of [false, true]) for (const won of [false, true])
      for (const since of [0, 1, 2, 3, 4, 8]) beat(kit, { k, meet: { phrase, pos: k, scene, round, ahead, rush, won, since, hit: true, only } });
  }
}
for (const kit of ['soundfont', 'console90s']) for (const scene of ['win', 'lose']) for (let since = 0; since < 52; since++) beat(kit, { k: since, meet: { scene, round: 3, ahead: 0, rush: false, won: scene === 'win', since } });
// either take of a guitar note may come up
for (const n of ['shred', 'mute', 'drive']) { const [a, b] = [longest[`${n}A`] ?? {}, longest[`${n}B`] ?? {}], both = {}; for (const m of Object.keys({ ...a, ...b })) both[m] = Math.max(a[m] ?? 0, b[m] ?? 0); longest[`${n}A`] = longest[`${n}B`] = both; }
const said = Object.fromEntries(Object.entries(PARTS).map(([p, list]) => [p, Object.fromEntries(list.map((s) => [s, Object.fromEntries(Object.entries(longest[s] ?? {}).map(([m, l]) => [m, Number(l.toFixed(3))]))]))]));
console.log(JSON.stringify(said));
