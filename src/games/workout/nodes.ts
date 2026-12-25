/* Small WebAudio helpers shared by the synths (band.ts) and the samples (sampler.ts). */
export const curve = (f: (x: number) => number) => { const a = new Float32Array(2049); for (let i = 0; i < a.length; i++) a[i] = f(i / 1024 - 1); return a; };
export function filt(c: BaseAudioContext, type: BiquadFilterType, f: number, q = 0.7, gain = 0) {
  const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.gain.value = gain; return n;
}
export function amp(c: BaseAudioContext, v: number) { const g = c.createGain(); g.gain.value = v; return g; }
export function chain(...n: AudioNode[]) { for (let i = 1; i < n.length; i++) n[i - 1].connect(n[i]); }
export function pan(c: BaseAudioContext, v: number) { const p = c.createStereoPanner(); p.pan.value = v; return p; }
