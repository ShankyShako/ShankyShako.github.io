/* The conductor: one count for the whole game. It goes up by one on every beat and never back, in the gym and in a meet alike.
   The game only changes what is played on a beat, never which beat it is, so the song has no top to go back to. */
import { fallOut, seat } from './band';
import { gymTap, tierOf } from './gymTune';
import type { GymPart } from './gymTune';
import { SCENES, meetTap, playedAs, vsChord } from './meetTune';
import type { MeetPart, Scene } from './meetTune';
import type { Kit, Sampled, Solo } from './sampler';

/** What a fight sounds like now: the scene, the round, who has more Cred (1 the player, -1 the rival), a Cred bar in the red, who won.
    `kit`: the instruments of the venue. */
export type Fight = { kit?: Sampled; scene: Scene; round: number; ahead: number; rush: boolean; won: boolean };
/** The instruments for each tune: as soon as a set is loaded, but only ever from a bar line. */
export type Kits = { gym: Kit; meet: Kit };
export type Now = { streak: number; drop: boolean; fight: Fight | null; kits: Kits };
/** One beat: its place in the song, and what each tune plays on it. `cut`: other bars or another key from here on, so notes still
    ringing from the last beat stop. */
export type Plan = { k: number; streak: number; drop: boolean; cut?: boolean; gym?: GymPart; meet?: MeetPart; kits: Kits };

/** Call it once per beat. The gym hands over to a meet across a bar line: its tune thins out, the riff comes in over its drums and
    bass, then the meet takes the drums too. On the way back the meet's drums run to the next bar line. */
export function conductor() {
  let k = -1, tier = 0, mode: 'gym' | 'out' | 'in' | 'meet' | 'back' = 'gym', from = 0, dropping = false, last: Fight | null = null, since = 0, playing = '', kits: Kits = { gym: 'synth', meet: 'synth' };
  /* The fight's part on this beat. A knockout plays its three beats even if the scorecard is already up. */
  const scene = (f: Fight): MeetPart => {
    const now = last?.scene === 'ko' && since < 2 ? last : f, hit = now.rush && !last?.rush;
    since = last && now.scene === last.scene ? since + 1 : 0;
    last = now;
    return { ...now, since, hit };
  };
  const beat = ({ streak, drop, fight, kits: loaded }: Now): Plan => {
    k++;
    const line = k % 2 === 0;
    /* After a meet its own set still plays the last bar. */
    if (line) kits = { gym: loaded.gym, meet: fight ? loaded.meet : kits.meet };
    const plan = { k, streak, drop, kits };
    if (fight && (mode === 'gym' || mode === 'back')) { mode = 'out'; from = k; last = null; }
    else if (mode === 'out' && line) { mode = 'in'; from = k; }
    else if (mode === 'in' && line) mode = 'meet';
    if (!fight && mode !== 'gym') mode = line ? 'gym' : 'back';

    if (mode === 'meet') return { ...plan, meet: scene(fight!) };
    if (mode === 'back' && last) return { ...plan, meet: { ...last, scene: last.scene === 'ko' ? 'end' : last.scene, since: ++since, only: 'rhythm' } };
    if (mode === 'in') return { ...plan, gym: { only: 'rhythm', over: vsChord }, meet: { scene: 'vs', since: k - from, round: 1, ahead: 0, rush: false, won: false, only: 'tune' } };
    if (mode !== 'gym') return { ...plan, gym: { tier, only: line && k === from ? 'soft' : 'rhythm' } };

    /* A landmark waits for the bar line; losing it doesn't. */
    const was = tier, to = tierOf(streak);
    if (to < tier || line) tier = to;
    const hit = tier > was || drop && !dropping;
    dropping = drop;
    last = null;
    return { ...plan, gym: { tier, hit } };
  };
  return (now: Now): Plan => {
    const p = beat(now), was = playing;
    playing = p.meet ? `${playedAs(p.meet)} ${p.meet.rush} ${kits.meet}` : `gym ${tier} ${kits.gym}`;
    return { ...p, cut: was !== '' && was !== playing };
  };
}

/** How loud the band is in each round: the later, the fuller. */
const levelOf = (m: MeetPart) => (m.scene === 'vs' ? 3 : m.scene === 'end' ? 0 : m.round > 2 ? 15 : m.round * 5);

/** Who has the tune in the beach set: steel drums, a square lead for the long theme, a trumpet for the big moments. */
const soloOf = (m: MeetPart): Solo => { const [bar] = SCENES[playedAs(m)]; return m.rush || m.scene === 'ko' || m.scene === 'win' || bar > 15 ? 'lead' : bar > 7 ? 'square' : 'steel'; };

/** Writes one beat at `at`, audio time. */
export function play(c: BaseAudioContext, out: AudioNode, at: number, period: number, { k, streak, drop, cut, gym, meet, kits }: Plan) {
  if (cut) fallOut(c, out, at);
  if (gym) seat(out, kits.gym);
  if (gym) gymTap(c, out, at, k, streak, period, drop, gym);
  if (meet) seat(out, kits.meet, soloOf(meet));
  if (meet) meetTap(c, out, at, k, levelOf(meet), period, false, meet);
}
