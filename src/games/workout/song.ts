/* The conductor: one count for the whole game. It goes up by one on every beat and never back, in the gym and in a meet alike.
   The game only changes what is played on a beat, never which beat it is, so the song has no top to go back to. */
import { fallOut, seat } from './band';
import { gymTap, tierOf, windUp } from './gymTune';
import type { GymPart } from './gymTune';
import { answerTo, bell, meetTap, tapsIn } from './meetTune';
import type { MeetPart, Phrase, Scene } from './meetTune';
import type { Kit, Sampled, Solo } from './sampler';

/** What a fight sounds like now: the scene, the round, who has more Cred (1 the player, -1 the rival), a Cred bar in the red, who won.
    `kit`: the instruments of the venue. */
export type Fight = { kit?: Sampled; scene: Scene; round: number; ahead: number; rush: boolean; won: boolean };
/** The instruments for each tune: as soon as a set is loaded, but only ever from a bar line. */
export type Kits = { gym: Kit; meet: Kit };
/** `left`: the Perfects still missing from a full Pump, this beat's own included. */
export type Now = { streak: number; left?: number; drop: boolean; fight: Fight | null; kits: Kits };
/** One beat: its place in the song, and what each tune plays on it. `cut`: other bars or another key from here on, so notes still
    ringing from the last beat stop. */
export type Plan = { k: number; streak: number; drop: boolean; cut?: boolean; bell?: 0 | 1 | 2; gym?: GymPart; meet?: MeetPart; kits: Kits };

/** Call it once per beat. The gym hands over to a meet across a bar line: its tune thins out, the riff comes in over its drums and
    bass, then the meet takes the drums too. The fight is one song from there: whole phrases, one after another. Only a Cred bar in the red
    (from the next bar line, over a bar that builds up to it) and a knockout (on the next bar line) step in. On the way back the meet's drums run to the next bar line. */
export function conductor() {
  let k = -1, tier = 0, mode: 'gym' | 'out' | 'in' | 'meet' | 'back' = 'gym', from = 0, dropping = false, last: MeetPart | null = null, playing = '', kits: Kits = { gym: 'synth', meet: 'synth' };
  let missing = 0, filling = 0, idle = 0;
  let phrase: Phrase = 'riff', pos = 0, red = false, fell = false;
  const top = () => { phrase = 'riff'; pos = 0; };
  /* One tap further through the song. `hit`: the first one in the red. */
  const step = (f: Fight, line: boolean) => {
    const turned = phrase === 'turn' && pos === 1;
    if (++pos >= tapsIn(phrase)) { phrase = answerTo(phrase, f.ahead); pos = 0; }
    if (turned) red = true;
    if (line && f.rush && !red && phrase !== 'turn') { phrase = 'turn'; pos = 0; }
    if (line && f.scene === 'end' && red) { red = false; top(); }
    return turned;
  };
  /* The fight's part on this beat. A knockout waits for the bar line, then plays its beats even if the scorecard is already up. */
  const scene = (f: Fight, line: boolean): MeetPart => {
    const down = last?.scene === 'ko', left = down && last!.since < (f.scene === 'end' ? 3 : 2);
    if (f.scene === 'ko' && !down) fell = true;
    const now = left || down && f.scene === 'ko' ? { ...f, scene: 'ko' as const } : fell ? { ...f, scene: line ? 'ko' as const : last?.scene ?? 'throw' } : f;
    const own = now.scene === 'ko' || now.scene === 'win' || now.scene === 'lose';
    if (now.scene === 'ko' && !down) { fell = false; if (phrase === 'turn') red = true; }
    if (down && !own) { red = false; top(); pos = -1; }
    const hit = !own && step(now, line);
    return last = { ...now, phrase, pos, rush: red, hit, since: last && now.scene === last.scene ? last.since + 1 : 0 };
  };
  const beat = ({ streak, left, drop, fight, kits: loaded }: Now): Plan => {
    k++;
    /* The build-up is for a Pump being filled now: two taps running, with one beat's grace. Parked, however full, it is just the song. */
    if (left && left < missing) { filling++; idle = 0; } else if (++idle > 1 || !left || left > missing) filling = 0;
    missing = left ?? 0;
    const line = k % 2 === 0;
    /* After a meet its own set still plays the last bar. */
    if (line) kits = { gym: loaded.gym, meet: fight ? loaded.meet : kits.meet };
    const plan = { k, streak, drop, kits };
    if (fight && (mode === 'gym' || mode === 'back')) { mode = 'out'; from = k; last = null; top(); red = fell = false; }
    else if (mode === 'out' && line && k > from) { mode = 'in'; from = k; }
    else if (mode === 'in' && line) mode = 'meet';
    if (!fight && mode !== 'gym') mode = line ? 'gym' : 'back';

    if (mode === 'meet') return { ...plan, meet: scene(fight!, line) };
    if (mode === 'back' && last) return { ...plan, meet: { ...scene({ ...last, scene: last.scene === 'ko' ? 'end' : last.scene }, line), only: 'rhythm' } };
    if (mode === 'in') {
      pos = k - from;
      return { ...plan, meet: { phrase, pos, scene: 'vs', since: pos, round: 1, ahead: 0, rush: false, won: false, only: 'tune' } };
    }
    if (mode !== 'gym') return { ...plan, bell: line ? 0 : k > from ? 1 : 2, gym: { tier, only: 'rhythm' } };

    /* A landmark waits for the bar line; losing it doesn't. */
    const was = tier, to = tierOf(streak);
    if (to < tier || line) tier = to;
    const land = drop && !dropping, hit = tier > was || land;
    dropping = drop;
    last = null;
    return { ...plan, gym: { tier, hit, land, left: filling > 1 ? left : 0 } };
  };
  return (now: Now): Plan => {
    const p = beat(now), was = playing;
    playing = p.meet ? `${['ko', 'win', 'lose'].includes(p.meet.scene) ? p.meet.scene : p.meet.rush || p.meet.phrase === 'turn' ? 'red' : 'fight'} ${kits.meet}` : `gym ${tier} ${kits.gym}`;
    return { ...p, cut: was !== '' && (was !== playing || p.bell === 0 || p.bell === 2) };
  };
}

/** How full the band is: all of it from the bell, with more on top each round. */
const levelOf = (m: MeetPart) => (m.scene === 'end' ? 0 : m.scene === 'vs' || m.round < 2 ? 10 : m.round > 2 ? 15 : 12);

/** Who plays the tune with the guitar in the beach set: a trumpet, a square lead for the long theme. */
const soloOf = (m: MeetPart): Solo => (m.phrase === 'theme' && !m.rush && m.scene !== 'ko' && m.scene !== 'win' ? 'square' : 'lead');

/** The Pump is full and a Drop Set lands at `land`, `beats` after the beat in `last`: the whole section runs the tune into it, over a band that plays on. */
export function wind(c: BaseAudioContext, out: AudioNode, land: number, period: number, beats: number, streak: number, last: Plan) {
  if (!last.gym || last.gym.only) return;
  const k = last.k + beats, from = Math.max(c.currentTime, land - period / 1000);
  seat(out, last.kits.gym);
  windUp(c, out, from, land, k, period, streak, k % 2 === 0 ? tierOf(streak) : last.gym.tier ?? 0);
}

/** Writes one beat at `at`, audio time. */
export function play(c: BaseAudioContext, out: AudioNode, at: number, period: number, { k, streak, drop, cut, bell: rung, gym, meet, kits }: Plan) {
  if (cut) fallOut(c, out, at);
  if (gym) seat(out, kits.gym);
  if (gym && rung === undefined) gymTap(c, out, at, k, streak, period, drop, gym);
  if (rung !== undefined) { seat(out, kits.gym, 'lead', true); bell(c, out, at, period, rung); }
  if (meet) seat(out, kits.meet, soloOf(meet), true);
  if (meet) meetTap(c, out, at, k, levelOf(meet), period, meet);
}
