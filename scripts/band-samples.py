"""Makes the Workout band's samples: src/games/workout/samples/{shared,gym,beach}.mp3 and samples.json (played by sampler.ts).
Each MP3 is a row of single notes and drum hits from GeneralUser GS, only what the scores use (band-notes.mjs lists that), about one
per four semitones. It opens with a sync click; samples.json counts every place in the file from there: {part: {sample: [[midi, at, len]]}}.
Run: python -I scripts/band-samples.py <GeneralUser-GS.sf2> <folder with the guitar recordings, chords-amp and dist2>
Needs node, ffmpeg, and the pip packages tinysoundfont (--no-deps, 0.3.7) and numpy."""
import json, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np
import tinysoundfont

SR, SF2 = 44100, sys.argv[1]
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'src/games/workout/samples'
CLICK, FIRST, GAP, STEP, PEAK = 0.1, 0.35, 0.04, 4, 0.7
FIFTH, POWER = (0, 7), (0, 7, 12)
# sample: General MIDI program (from 0), and for the guitars the chord
PITCHED = {'trumpet': 56, 'horn': 60, 'trombone': 57, 'brass': 61, 'bass': 34,
           'clean': 27, 'strings': 48, 'square': 80, 'glock': 9, 'orch': 55, 'accordion': 21, 'organ': 16,
           'slap': 36, 'marimba': 12, 'slow': 49}
KITS = {'power': 16, 'standard': 0}
TOMS = {41, 43, 45, 47, 48}                                # keep their levels to each other; every other drum gets the file's full range
RATE = {'shared': SR, 'gym': SR, 'beach': 32000}              # the beach set is rolled off above 11.5 kHz anyway

synth = tinysoundfont.Synth(samplerate=SR); font = synth.sfload(SF2)
def render(prog, keys, seconds, drum=False, vel=104):
    ch = 9 if drum else 0
    synth.program_select(ch, font, 128 if drum else 0, prog, drum)
    for k in keys: synth.noteon(ch, k, vel)
    x = np.frombuffer(synth.generate(int(seconds * SR)), np.float32).reshape(-1, 2).mean(1).astype(float)
    for k in keys: synth.noteoff(ch, k)
    synth.generate(SR * 8)                                  # let it ring out before the next one
    return x

def trim(x, floor):
    """from the first sample above `floor` of the peak to where it has died away (-50 dB)"""
    a = np.abs(x); pk = a.max(); start = int(np.argmax(a > pk * floor)); end = len(a) - int(np.argmax(a[::-1] > pk * 0.00316))
    return x[start:end]

def fade(x, seconds):
    n = min(int(seconds * SR), len(x) // 3); x = x.copy(); x[-n:] *= 0.5 + 0.5 * np.cos(np.pi * np.arange(1, n + 1) / n); return x

def zones(used):
    """{centre: longest seconds needed at that pitch}, no key more than two semitones from its centre"""
    keys = sorted(used); mids = []; out = {}
    while keys:
        mine = [k for k in keys if k < keys[0] + STEP]; mids.append((mine[0] + mine[-1] + 1) // 2); keys = keys[len(mine):]
    for k, s in used.items():                               # sampler.ts plays the nearest one, the lower of two as near
        c = min(mids, key=lambda c: abs(c - k)); out[c] = max(out.get(c, 0), s * 2 ** ((k - c) / 12) / 0.98 + 0.03)
    return dict(sorted(out.items()))

# the guitars: real ones, recorded through an amp (sample: which take)
GUITARS = Path(sys.argv[2])
CHORDS = sorted((GUITARS / 'chords-amp/SampleData').glob('*.flac'))      # E2 to D#3, left and right takes: 24 held, then 24 muted
LEADS = {n: sorted(next(GUITARS.glob('dist2/*/samples/bridge')).glob(f'{f}_s6_0*.flac')) for n, f in {64: 'E4', 67: 'G4', 71: 'B4', 72: 'C5', 74: 'D5', 77: 'F5', 80: 'G#5', 82: 'A#5', 85: 'C#6'}.items()}
def recorded(name):
    take = 'AB'.index(name[-1])
    if name[:-1] == 'shred': return {n: f[take] for n, f in LEADS.items()}
    held = {int(re.match(r'Sample(\d+)', f.name)[1]): f for f in CHORDS}; first = 0 if name[:-1] == 'drive' else 25
    return {40 + i: held[first + 2 * i + take] for i in range(12)}
def play(f, s):
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
    x = trim(x, 0.03)[:int(s * SR)]; return x / np.sqrt((x ** 2).mean())      # every note as loud as the next
def guitar(name, used):
    files = recorded(name); need = {}
    for k, s in used.items(): z = min(files, key=lambda n: abs(n - k)); need[z] = max(need.get(z, 0), s * 2 ** ((k - z) / 12) / 0.98 + 0.03)
    with ThreadPoolExecutor(6) as pool: got = list(pool.map(lambda z: (z, play(files[z], need[z])), sorted(need)))
    return [(z, fade(x, 0.02), len(x) / SR) for z, x in got]

def samples(name, used):
    """[(midi, sound, length to list)]"""
    used = {int(k): v for k, v in used.items()}
    if name == 'reverse':                                   # a reversed cymbal, up to its peak (and a hair more, to fade on)
        x = render(119, [60], 3); peak = int(np.abs(x).argmax()); return [(60, x[:peak + SR // 100], peak / SR)]
    if name[:-1] in ('shred', 'mute', 'drive'): return guitar(name, used)
    if name in KITS:                                        # one hit each, cymbals faded by 2.6 s
        hits = {k: trim(render(KITS[name], [k], 5, True, 110), 0.03)[:int(2.6 * SR)] for k in sorted(used)}
        top = {k: max(np.abs(hits[j]).max() for j in (TOMS & hits.keys() if k in TOMS else {k})) for k in hits}
        return [(k, fade(x / top[k], 0.8), len(x) / SR) for k, x in hits.items()]
    prog, chord = PITCHED[name] if isinstance(PITCHED[name], tuple) else (PITCHED[name], (0,))
    got = [(c, trim(render(prog, [c + i for i in chord], s + 0.05), 0.01)[:int(s * SR)]) for c, s in zones(used).items()]
    return [(k, fade(x, 0.02), len(x) / SR) for k, x in got]

needed = json.loads(subprocess.run(['node', str(ROOT / 'scripts/band-notes.mjs')], capture_output=True, check=True, text=True).stdout)
OUT.mkdir(exist_ok=True); book = {}
for part, names in needed.items():
    row = np.zeros(int(FIRST * SR)); at = int(CLICK * SR); w = np.arange(-8, 9); row[at - 8:at + 9] = 0.9 * np.exp(-(w / 2.5) ** 2)
    book[part] = {}
    for name, used in names.items():
        got = samples(name, used); top = max(np.abs(x).max() for _, x, _ in got); book[part][name] = []
        for m, x, length in got:
            book[part][name].append([m, round(len(row) / SR - CLICK, 5), round(length, 4)])
            row = np.concatenate([row, x * PEAK / top, np.zeros(int(GAP * SR))])
    dst = OUT / f'{part}.mp3'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-ar', str(RATE[part]), '-c:a', 'libmp3lame', '-q:a', '5', '-map_metadata', '-1', str(dst)],
                   input=row.astype(np.float32).tobytes(), check=True)
    print(f"{part}: {len(row) / SR:.1f} s, {dst.stat().st_size / 1e3:.0f} KB,", {n: (len(z), round(sum(q[2] for q in z), 1)) for n, z in book[part].items()})
(OUT / 'samples.json').write_text(json.dumps(book, separators=(',', ':')) + '\n')
