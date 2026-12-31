import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import type { MeetResult, State, StipId } from './engine';
import { battleResult, judgeLights, meetName, PERKS, pressMeter, tapesUnlocked } from './engine';
import type { Side, Throw, Tier } from './battle';
import { AD_SKIP_S, adSpan, armourHit, CHEER_CRED, drawFuse, DRIFT_AT, driftTo, landAfter, landWidth, stepTier, AMBER, AMMONIA_CRED, applyCred, UGLY_COST, egoTier, foeLift, foePick, GRIND_MS, GRIND_MS_GRIP, GRIND_NEED, SALTS_SWEEP, SALTS_ZONE, startCredFor, STIPS, stipsFor, uglyCred, foeThrow, handsPick, randomThrow, PLAYER, resolve, sweepFor, zoneWidthFor, rivalFor, rps, START_CRED, THROWS, TIERS, tierWeights } from './battle';
import { music, sfx } from './audio';
import type { Scene } from './meetTune';
import { MeetBackdrop, atBeach } from './MeetBackdrop';
import { ChadSprite, RivalSprite } from './RivalSprite';
import { StealArt, useSteal } from './StealArt';
import type { Rival } from './battle';
import { LOOKS } from './rivalArt';
import { Boots } from './Locker';
import { keyedRandom, markFor } from './dailyRival';
import type { RoundMark } from './dailyRival';

type Props = {
  s: State;
  /** The lifter's max when the meet was entered: it sets every weight. */
  max: number;
  /** `wear`: he asked to put the won shoes on. */
  onDone: (res: MeetResult, wear: boolean) => void;
  onCancel: () => void;
  /** Called when the first lift is judged: from then on the meet counts. */
  onLock: () => void;
  announce: (msg: string) => void;
  /** The Daily Exhibition (Daily.tsx): a fixed rival and round count, his picks
      and throws drawn from the seed, nothing locked, no medals. Without it this
      is the normal meet. */
  exhibition?: {
    rival: Rival;
    rounds: number;
    seed: string;
    /** The first judged lift: from then on today's try is spent, even on a reload. */
    onLock?: () => void;
    onDone: (r: { marks: RoundMark[]; cred: Cred }) => void;
  };
};

type Phase = 'rules' | 'intro' | 'grind' | 'throw' | 'reveal' | 'choose' | 'foePick' | 'lift' | 'judged' | 'foeLift' | 'outcome' | 'done';
type Cred = Record<Side, number>;
/* How the music plays each phase (meetTune.ts). */
const SCENE: Record<Phase, Scene> = { rules: 'vs', intro: 'vs', throw: 'throw', reveal: 'throw', choose: 'pick', foePick: 'pick', lift: 'lift', grind: 'grind', judged: 'judged', foeLift: 'judged', outcome: 'outcome', done: 'end' };
const PLACE = ['No place', '1st place', '2nd place', '3rd place'];
const THROW_NAME: Record<Throw, string> = { rock: 'Rock', paper: 'Paper', scissors: 'Scissors' };
const INTRO_MS = 1900;
/* At this share of his starting Cred or less, a fighter's bar is red. */
const LOW_CRED = 0.3;
/** At this much Cred or less, on either side, the music turns to its fast, tense part. */
const TENSE_CRED = 50;
/* Phases with no buttons: the narration gets the box. */
const TALK: Phase[] = ['reveal', 'foePick', 'foeLift', 'outcome'];
/* A Cred pop over a fighter card: a loss, a gain, or the Ammonia Rush. */
type Pop = { id: number; side: Side; text: string; kind: 'loss' | 'gain' | 'ammo'; delay: number };
const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/* Phases that show the weight and who carries the risk. */
const STAKES: Phase[] = ['foePick', 'lift', 'grind', 'judged', 'foeLift', 'outcome'];

/** The meet as a battle: CHAD against this meet's rival, round after round of
    rock-paper-scissors for the pick, then both lift it. Rules: battle.ts. */
export function Meet({ s, max, onDone, onCancel, onLock, announce, exhibition }: Props) {
  /* The Open circuit (meet 6+): two stipulations to pick from before the VS screen. */
  const offered = exhibition ? [] : stipsFor(s.meet);
  const [phase, setPhase] = useState<Phase>(offered.length ? 'rules' : 'intro');
  const [stip, setStip] = useState<StipId | null>(null);
  const [round, setRound] = useState(1);
  const [cred, setCred] = useState<Cred>({ you: START_CRED, foe: START_CRED });
  const [saltsUsed, setSaltsUsed] = useState(0);
  const [grindN, setGrindN] = useState(0);
  const [throws, setThrows] = useState<Partial<Record<Side, Throw>>>({});
  const [tier, setTier] = useState<Tier>(1);
  const [lights, setLights] = useState<Cred>({ you: -1, foe: -1 });
  const [fx, setFx] = useState<{ side: Side; kind: 'hit' | 'heal'; n: number } | null>(null);
  const [msg, setMsg] = useState(offered.length ? 'Open circuit: standard rules, or take a stipulation for bonus medals at 1st or 2nd.' : '');
  const [zone, setZone] = useState({ c: 0.5, width: 0.3, sweepS: 1 });
  const [result, setResult] = useState<MeetResult | null>(null);
  /* Presentation only: Cred pops, the round ledger, the grind lockout banner
     and the KO flash. None of these feed back into the rules. */
  const [pops, setPops] = useState<Pop[]>([]);
  const [ledger, setLedger] = useState<Cred | null>(null);
  const [lockFx, setLockFx] = useState<number | null>(null);
  const [ko, setKo] = useState<Side | null>(null);
  /** His lift has started: the bar comes down to his chest while CHAD's lights show. */
  const [foeGo, setFoeGo] = useState(false);
  /** GALAHAD's armour is off (after the first hit he takes). */
  const [bare, setBare] = useState(false);
  /** NOT AN AD's pop-up on the meter, and the seconds until it can be skipped. */
  const [ad, setAd] = useState<{ from: number; to: number; left: number } | null>(null);
  const [wear, setWear] = useState(false);
  /** THE BAD's fuse: a new key restarts its bar. */
  const [fuse, setFuse] = useState(0);
  const popId = useRef(0);

  const credRef = useRef(cred);
  credRef.current = cred;
  const made = useRef<number[]>([]);
  const locked = useRef(false);
  const needle = useRef<HTMLDivElement>(null);
  const sweep = useRef<Animation | null>(null);
  const pos = useRef(0);
  const started = useRef(0);
  const stopped = useRef(false);
  const press = useRef<HTMLButtonElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const picker = useRef<Side>('you');
  const lastThrow = useRef<Throw | undefined>(undefined);
  const lastRound = useRef<Throw | undefined>(undefined);
  const stared = useRef(false);
  const past = useRef<Throw[]>([]);
  const land = useRef(0);
  const grindRef = useRef({ n: 0, need: 0, whites: 0, on: false });
  const grindTimer = useRef(0);
  const grindStop = useRef<() => void>(() => {});
  const lastKey = useRef(0);
  const ugly = useRef(false);
  const saltsRef = useRef(0);
  /** Ammonia Rush: Salts were sniffed during this lift. */
  const saltsLift = useRef(false);
  /** Scouting Tape: his first round-1 throw is rolled up front so a tell can show it. */
  const scout = useRef(Math.random());
  /* Meet prep from the skill tree (not in the Daily Exhibition, which is the same for everyone). */
  const saltsMax = 1 + (!exhibition && s.tech.includes('salts') ? 1 : 0);
  const tape = !exhibition && s.mperks.includes('tape');
  const ammonia = !exhibition && s.tech.includes('ammonia');
  const grindMs = !exhibition && s.tech.includes('grip') ? GRIND_MS_GRIP : GRIND_MS;
  const startCred = startCredFor(stip);
  const raw = stip === 'raw';
  const sound = s.sound;
  const weights = tierWeights(max);
  const rival = exhibition ? exhibition.rival : rivalFor(s.meet);
  /* The sprite looks up his tints and boots by name: a remixed rival wears another's. */
  const spriteRival = rival.skin ? { ...rival, name: rival.skin } : rival;
  const FOE = rival.name;
  const steal = useSteal(rival, s, !exhibition);
  const title = exhibition ? 'Daily Exhibition' : meetName(s.meet);
  /* The meet number scales his odds: fixed in the exhibition so it's the same for everyone. */
  const foeMeet = exhibition ? 3 : s.meet;
  const marks = useRef<RoundMark[]>([]);
  const throwN = useRef(0);
  /* His randomness: seeded per event in the exhibition, Math.random otherwise. */
  const draw = (kind: string, k = 0) => (exhibition ? keyedRandom(exhibition.seed, `${kind}:${round}:${k}`) : Math.random());

  const later = (ms: number, f: () => void) => {
    timers.current.push(window.setTimeout(f, ms));
  };
  useEffect(
    () => () => {
      timers.current.forEach((t) => window.clearTimeout(t));
      window.clearTimeout(grindTimer.current);
      grindStop.current();
    },
    [],
  );

  const say = (m: string) => {
    setMsg(m);
    announce(m);
  };

  /* ---------- Music ---------- */
  /* The music plays the fight: the phase, the round, who has more Cred. Once either fighter is down to 50 Cred it speeds
     up, and stays that way to the end, even if the Cred comes back. */
  const rushed = useRef(false);
  const fighting = phase !== 'rules' && phase !== 'intro' && phase !== 'done';
  if (fighting && Math.min(cred.you, cred.foe) <= TENSE_CRED) rushed.current = true;
  const rush = fighting && rushed.current;
  const ahead = Math.sign(cred.you - cred.foe);
  const won = cred.foe <= 0;
  const scene = phase === 'outcome' && Math.min(cred.you, cred.foe) <= 0 ? 'ko' : phase === 'done' && !exhibition ? (won ? 'win' : 'lose') : SCENE[phase];
  /* The Daily is at the home gym, so it keeps the usual instruments. */
  const kit = !exhibition && atBeach(s.meet) ? 'console90s' : undefined;
  useEffect(() => {
    music.meet({ scene, round, ahead, rush, won, kit });
  }, [scene, round, ahead, rush, won, kit]);
  useEffect(() => () => music.meet(null), []);

  /* ---------- Intro: the VS screen ---------- */
  const startIntro = () => {
    if (sound) sfx.vs();
    later(INTRO_MS, () => startRound(1));
  };
  useEffect(() => {
    if (phase === 'intro') startIntro();
  }, []);

  /* The rules phase: pick Standard or one stipulation, then the VS screen. */
  const pickRules = (id: StipId | null) => {
    if (phase !== 'rules') return;
    setStip(id);
    const c = startCredFor(id);
    setCred({ you: c, foe: c });
    setPhase('intro');
    startIntro();
  };

  const skipIntro = () => {
    if (phase !== 'intro') return;
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    startRound(1);
  };

  /* ---------- A round ---------- */
  const startRound = (n: number) => {
    setRound(n);
    throwN.current = 0;
    lastRound.current = lastThrow.current;
    setThrows({});
    setLights({ you: -1, foe: -1 });
    setFx(null);
    setPops([]);
    setLedger(null);
    setLockFx(null);
    setFoeGo(false);
    setPhase('throw');
    say(
      n === 1
        ? `${FOE}. ${rival.tag} ${rival.hint}${stip ? ` Rules: ${STIPS[stip].name}.` : ''}${tape ? ` Tape: his hand keeps drifting toward ${THROW_NAME[randomThrow(scout.current)]}.` : ''} He wants your cred. Rock, paper, scissors: the winner picks the weight.`
        : `Round ${n}. Throw!`,
    );
  };

  const throwHand = (you: Throw) => {
    if (phase !== 'throw') return;
    const first = !exhibition && round === 1 && throwN.current === 0;
    const foe = foeThrow(rival.quirk, you, round, lastRound.current, lastThrow.current, first ? scout.current : draw('throw', throwN.current), past.current);
    lastThrow.current = you;
    past.current.push(you);
    const tryN = throwN.current++;
    const w = rps(you, foe);
    setThrows({ you, foe });
    setPhase('reveal');
    if (sound) sfx.reveal();
    say(`You threw ${THROW_NAME[you]}. ${FOE} threw ${THROW_NAME[foe]}.`);
    later(1200, () => {
      if (w === 'tie') {
        setThrows({});
        setPhase('throw');
        say('A tie. Throw again!');
      } else if (w === 'you') {
        setPhase('choose');
        say(`You won the throw. Pick the weight, or let ${FOE} pick.`);
      } else if (handsPick(rival.quirk, draw('hand', tryN))) {
        setPhase('choose');
        say(rival.quirk === 'step' ? `${FOE} won the throw. "You pick, champ. I'll just help."` : `${FOE} can't decide. He hands you the pick.`);
      } else {
        foeChooses(false);
      }
    });
  };

  /** He picks: he won the throw, or you handed him the pick. */
  const foeChooses = (handed: boolean, drew = false) => {
    const t = egoTier(foePick(credRef.current, draw('pick'), rival.quirk), stip);
    picker.current = 'foe';
    setTier(t);
    setPhase('foePick');
    say(
      drew
        ? `${FOE} drew first. He picks ${TIERS[t].name}: ${weights[t]} lb.`
        : handed
        ? `You hand ${FOE} the pick. He goes ${TIERS[t].name}: ${weights[t]} lb. His risk now.`
        : `${FOE} won the throw. He picks ${TIERS[t].name}: ${weights[t]} lb.`,
    );
    later(1700, () => beginLift(t, 'foe'));
  };

  /* THE BAD: a fuse on every throw. It starts over when a hidden page comes back. */
  const fuseS = drawFuse(round === 1 && throwN.current === 0);
  const drawFirst = useRef(() => {});
  drawFirst.current = () => foeChooses(false, true);
  useEffect(() => {
    if (phase !== 'throw' || rival.quirk !== 'quick') return;
    let t = 0;
    const light = () => {
      window.clearTimeout(t);
      if (document.hidden) return;
      setFuse((n) => n + 1);
      t = window.setTimeout(() => drawFirst.current(), fuseS * 1000);
    };
    light();
    document.addEventListener('visibilitychange', light);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener('visibilitychange', light);
    };
    // fuseS is set by the round and the throw, which both pass through another phase first.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  /** You pick. STEPDAD then moves it one step. */
  const youPick = (t: Tier) => {
    if (rival.quirk !== 'step') return beginLift(t, 'you');
    const to = stepTier(t, stip === 'ego', draw('step'));
    picker.current = 'you';
    setTier(to);
    setPhase('foePick');
    say(`You pick ${TIERS[t].name}. ${FOE}: "Let's do ${TIERS[to].name}, champ." ${weights[to]} lb, still your risk.`);
    later(1900, () => beginLift(to, 'you'));
  };

  const beginLift = (t: Tier, by: Side) => {
    picker.current = by;
    setTier(t);
    const m = pressMeter(weights[t], max, s.meet);
    const width = zoneWidthFor(m.width, stared.current && rival.quirk === 'stare') * (raw ? 0.9 : 1) * landWidth(land.current);
    const lo = width / 2 + 0.06;
    const c = lo + Math.random() * (1 - 2 * lo);
    setZone({ ...m, width, sweepS: sweepFor(m.sweepS, t, rival.quirk), c });
    setAd(stared.current && rival.quirk === 'ad' ? { ...adSpan(c, width), left: AD_SKIP_S } : null);
    stared.current = false;
    stopped.current = false;
    ugly.current = false;
    started.current = performance.now();
    setPhase('lift');
    say(`Your lift: ${weights[t]} lb. Stop the needle in the green.`);
  };

  /* The needle sweeps back and forth until it's stopped. It is an animation the
     browser moves by itself, so a busy page or a phone saving power can't make
     it stutter; where it is comes from that animation's own clock. */
  useEffect(() => {
    const run = needle.current;
    if (phase !== 'lift' || !run) return;
    const timing: KeyframeAnimationOptions = { duration: zone.sweepS * 1000, iterations: Infinity, direction: 'alternate' };
    const at = performance.now() - started.current;
    const move = run.animate([{ transform: 'translateX(0%)' }, { transform: 'translateX(100%)' }], timing);
    move.currentTime = at;
    sweep.current = move;
    /* Blind Spot: the needle vanishes in the middle 40%. */
    const hide =
      stip === 'blind'
        ? run.firstElementChild?.animate(
            [
              { opacity: 1, offset: 0 },
              { opacity: 1, offset: 0.3 },
              { opacity: 0, offset: 0.3 },
              { opacity: 0, offset: 0.7 },
              { opacity: 1, offset: 0.7 },
              { opacity: 1, offset: 1 },
            ],
            timing,
          )
        : undefined;
    if (hide) hide.currentTime = at;
    return () => {
      sweep.current = null;
      move.cancel();
      hide?.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, zone.sweepS]);

  /** How far into its there-and-back the needle is: 0 to 1 going right, 1 to 2 coming back. */
  const sweepAt = () => (Number(sweep.current?.currentTime ?? 0) / 1000 / zone.sweepS) % 2;

  /* NOMAD: the green moves once, a little into the lift. */
  useEffect(() => {
    if (phase !== 'lift' || rival.quirk !== 'drift') return;
    const t = window.setTimeout(() => {
      if (!stopped.current) setZone((z) => ({ ...z, c: driftTo(z.c, z.width) }));
    }, zone.sweepS * DRIFT_AT * 1000);
    return () => window.clearTimeout(t);
    // Once per lift: Salts changing the sweep must not start it again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  /* NOT AN AD: count down to the skip. */
  useEffect(() => {
    if (phase !== 'lift' || !ad || ad.left <= 0) return;
    const t = window.setTimeout(() => setAd((a) => a && { ...a, left: a.left - 1 }), 1000);
    return () => window.clearTimeout(t);
  }, [phase, ad]);

  /* Smelling Salts: slower needle, wider green, from where the needle is now. */
  const sniffSalts = () => {
    if (phase !== 'lift' || stopped.current || saltsRef.current >= saltsMax || raw) return;
    saltsRef.current += 1;
    saltsLift.current = true;
    const u = sweepAt();
    const sweepS = zone.sweepS * SALTS_SWEEP;
    started.current = performance.now() - u * sweepS * 1000;
    setZone({ ...zone, sweepS, width: zone.width * SALTS_ZONE });
    setSaltsUsed(saltsRef.current);
    if (sound) sfx.salts();
    say('Smelling salts! The needle slows and the green widens.');
    press.current?.focus({ preventScroll: true });
  };

  const stop = () => {
    if (phase !== 'lift' || stopped.current) return;
    stopped.current = true;
    const u = sweepAt();
    pos.current = u < 1 ? u : 2 - u;
    /* The needle stops on screen first, in a frame of its own. Drawing the next
       scene is slow on a phone, and the browser keeps moving the needle until
       that is done, so a stop drawn with it looks like a missed tap. */
    const run = needle.current;
    if (run) {
      run.style.transform = `translateX(${pos.current * 100}%)`;
      run.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    }
    const whites = judgeLights(pos.current, zone.c, zone.width);
    let went = false;
    const go = () => {
      if (went || !root.current) return;
      went = true;
      afterStop(whites);
    };
    requestAnimationFrame(() => requestAnimationFrame(go));
    /* A hidden page draws no frames. */
    later(120, go);
  };

  /** What the stop scored: the grind for one white light, the verdict for the rest. */
  const afterStop = (whites: number) => {
    if (!locked.current) {
      locked.current = true;
      if (exhibition) exhibition.onLock?.();
      else onLock();
    }
    if (whites === 1 && !raw) {
      /* A sticking point: the needle freezes and CHAD grinds it out. */
      const need = GRIND_NEED[tier];
      grindRef.current = { n: 0, need, whites, on: true };
      setGrindN(0);
      setPhase('grind');
      if (sound) grindStop.current = sfx.grind(grindMs);
      say(`Sticking point! Mash GRIND! ${need} times in ${grindMs / 1000} seconds.`);
      grindTimer.current = window.setTimeout(() => endGrind(false), grindMs);
      return;
    }
    judge(whites, false);
  };

  /** One press on the GRIND button. */
  const grindPress = () => {
    const g = grindRef.current;
    if (!g.on) return;
    g.n++;
    setGrindN(g.n);
    if (sound) sfx.mash(g.n);
    /* Each mash punches the button (scale 1.05); under Reduce Motion a colour flash. */
    press.current?.animate(
      reducedMotion() ? [{ filter: 'brightness(1.25)' }, { filter: 'none' }] : [{ transform: 'scale(1.05)' }, { transform: 'scale(1)' }],
      { duration: 110, easing: 'ease-out' },
    );
    if (g.n >= g.need) endGrind(true);
  };

  const endGrind = (ok: boolean) => {
    const g = grindRef.current;
    if (!g.on) return;
    g.on = false;
    window.clearTimeout(grindTimer.current);
    grindStop.current();
    grindStop.current = () => {};
    if (sound) sfx.grindEnd(ok);
    if (ok) setLockFx(Math.min(UGLY_COST, Math.max(0, credRef.current.you - 1)));
    ugly.current = ok;
    judge(ok ? 2 : 1, ok);
  };

  /** The judges' verdict on the stop (or the grind), then his lift. */
  const judge = (whites: number, grinded: boolean) => {
    const youMade = whites >= 2;
    if (youMade) made.current.push(weights[tier]);
    setLights({ you: whites, foe: -1 });
    setPhase('judged');
    if (sound) [0, 1, 2].forEach((i) => sfx.judge(i < whites, i));
    say(
      grinded
        ? `Locked out! An ugly rep: ${whites} of 3 white lights, and it costs you 5 cred. Now ${FOE}.`
        : `${youMade ? 'Good lift!' : 'No lift.'} ${whites} of 3 white lights. Now ${FOE}.`,
    );

    later(550, () => setFoeGo(true));
    later(1300, () => {
      const foe = foeLift(tier, foeMeet, draw('lift', 1), draw('lift', 2), rival.quirk);
      setLights({ you: whites, foe: foe.whites });
      setPhase('foeLift');
      if (sound) [0, 1, 2].forEach((i) => sfx.judge(i < foe.whites, i));
      say(`${FOE}: ${foe.made ? 'good lift' : 'no lift'}, ${foe.whites} of 3 white lights.`);
      later(1300, () => settle(youMade, foe.made));
    });
  };

  const settle = (youMade: boolean, foeMade: boolean) => {
    const by = picker.current;
    stared.current = foeMade;
    const d = resolve(tier, by, youMade, foeMade);
    /* The newer rivals' quirks on the round's result. */
    let extra = '';
    if (rival.quirk === 'armour' && !bare && d.foe < 0) {
      d.foe = armourHit(d.foe);
      later(450, () => setBare(true));
      extra = ' His armour takes half and falls off!';
    }
    if (rival.quirk === 'cheer' && youMade && foeMade) {
      d.you = d.foe = CHEER_CRED;
      extra = ` ${FOE} is thrilled: up to ${CHEER_CRED} cred back each.`;
    }
    if (rival.quirk === 'conquer') {
      const was = land.current;
      land.current = landAfter(was, youMade === foeMade ? null : youMade ? 'you' : 'foe');
      if (land.current > was) extra = ' He takes some of your green.';
      else if (land.current < was) extra = ' You win some green back.';
    }
    const next = { you: applyCred(credRef.current.you, d.you, startCred), foe: applyCred(credRef.current.foe, d.foe, startCred) };
    /* The ugly rep (a grinded lift) costs CHAD 5 cred, never taking him below 1. */
    const before = next.you;
    if (ugly.current) next.you = uglyCred(next.you);
    const uglyLoss = before - next.you;
    ugly.current = false;
    /* Ammonia Rush: a lift made on Salts restores cred, up to the starting cred. */
    let ammoGain = 0;
    if (ammonia && saltsLift.current && youMade) {
      const healed = Math.min(startCred, next.you + AMMONIA_CRED);
      ammoGain = healed - next.you;
      next.you = healed;
    }
    saltsLift.current = false;
    const prev = credRef.current;
    setCred(next);
    setPhase('outcome');
    const net = { you: next.you - prev.you, foe: next.foe - prev.foe };
    setLedger(net);
    const loser: Side | null = d.you < 0 ? 'you' : d.foe < 0 ? 'foe' : null;
    /* The pops: the loss now, a win-back half a second later (as the heal), Ammonia after. */
    const list: Pop[] = [];
    const pop = (side: Side, n: number, delay: number, kind?: Pop['kind'], label = '') => {
      if (n !== 0) list.push({ id: ++popId.current, side, text: `${label}${n > 0 ? '+' : '−'}${Math.abs(n)}`, kind: kind ?? (n > 0 ? 'gain' : 'loss'), delay });
    };
    (['you', 'foe'] as Side[]).forEach((side) => {
      const n = side === 'you' ? net.you - ammoGain : net.foe;
      pop(side, n, n > 0 && loser ? 500 : 0);
    });
    if (ammoGain > 0) pop('you', ammoGain, 800, 'ammo', 'AMMONIA ');
    setPops(list);
    if (loser) {
      setFx({ side: loser, kind: 'hit', n: round });
      if (sound) sfx.credLoss();
      const healer: Side = loser === 'you' ? 'foe' : 'you';
      if (d[healer] > 0) later(500, () => {
        setFx({ side: healer, kind: 'heal', n: round });
        if (sound) sfx.credGain();
      });
    } else if (ammoGain > 0 && sound) later(800, () => sfx.credGain());
    /* A knockout: a 450 ms hit-stop, then the loser's card flashes red and tilts. */
    const out: Side | null = next.you <= 0 ? 'you' : next.foe <= 0 ? 'foe' : null;
    if (out) later(450, () => setKo(out));
    if (sound && (out === 'foe' || (exhibition && round === exhibition.rounds))) sfx.loadYay();
    say(outcomeLine(FOE, youMade, foeMade, by, d) + extra + (uglyLoss > 0 ? ` The ugly rep costs you ${uglyLoss} cred.` : '') + (ammoGain > 0 ? ` Ammonia rush: +${ammoGain} cred.` : ''));
    marks.current.push(markFor(youMade, foeMade));
    later(2000, () => {
      if (exhibition) {
        if (next.you > 0 && next.foe > 0 && round < exhibition.rounds) startRound(round + 1);
        else {
          setPhase('done');
          exhibition.onDone({ marks: marks.current, cred: next });
        }
        return;
      }
      if (next.you > 0 && next.foe > 0) {
        startRound(round + 1);
        return;
      }
      const won = next.foe <= 0;
      const res = battleResult(s, won, next.you, made.current, startCred, stip ? { id: stip, mult: STIPS[stip].mult } : undefined);
      setResult(res);
      setPhase('done');
      if (sound) {
        sfx.place(res.place);
        if (won) sfx.yay();
      }
      announce(
        `${won ? `You beat ${FOE} with ${next.you} cred left` : `${FOE} took all your cred`}. ${PLACE[res.place]} at the ${meetName(s.meet)}. ${res.medals} medal${res.medals === 1 ? '' : 's'} won.`,
      );
    });
  };

  /* Keep focus inside the battle: buttons come and go between phases. */
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    if (phase === 'intro') el.querySelector<HTMLElement>('.wk-vs')?.focus({ preventScroll: true });
    else if (phase === 'lift' || phase === 'grind') press.current?.focus({ preventScroll: true });
    else if (phase === 'done') el.querySelector<HTMLElement>('.wk-podium-card .btn')?.focus({ preventScroll: true });
    else {
      const b = el.querySelector<HTMLElement>('.wk-bt-actions button');
      (b ?? el.querySelector<HTMLElement>('.wk-bt-box'))?.focus({ preventScroll: true });
    }
  }, [phase]);

  if (exhibition && phase === 'done') return <div className="wk-meet" ref={root} />;

  const done = phase === 'done' && !!result;
  const nameOf = (side: Side) => (side === 'you' ? PLAYER : FOE);
  const bulbs = (n: number, key: string) =>
    [0, 1, 2].map((i) => (
      <span
        key={`${key}-${n < 0 ? 'off' : 'on'}-${i}`}
        className={`wk-bulb${n < 0 ? '' : i < n ? ' is-white' : ' is-red'}`}
        style={{ animationDelay: `${i * 130}ms` }}
      />
    ));

  /* The bar comes down (frame 2) for each lift: CHAD's while the needle
     sweeps and he grinds, his once CHAD's lights are in. A made lift goes back
     up; a missed one stays pinned through the outcome, and so does a knockout. */
  const pinned = (n: number) => n >= 0 && n < 2 && (phase === 'judged' || phase === 'foeLift' || phase === 'outcome');
  const down: Record<Side, boolean> = {
    you: ko === 'you' || phase === 'lift' || phase === 'grind' || pinned(lights.you),
    foe: ko === 'foe' || (phase === 'judged' && foeGo) || (phase !== 'judged' && pinned(lights.foe)),
  };
  /* Still pushing: the bar is down and the lift isn't judged yet. */
  const strain: Record<Side, boolean> = { you: phase === 'lift' || phase === 'grind', foe: phase === 'judged' && foeGo };
  const frames = (side: Side) =>
    ([1, 2] as const).map((f) => {
      const cls = `wk-bt-sprite${down[side] === (f === 2) ? ' is-on' : ''}`;
      return side === 'foe' ? <RivalSprite key={f} rival={spriteRival} s={s} frame={f} bare={bare} className={cls} /> : <ChadSprite key={f} s={s} frame={f} className={cls} />;
    });

  const fighter = (side: Side) => (
    <div
      key={fx && fx.side === side ? `${side}-${fx.kind}-${fx.n}` : side}
      className={`wk-bt-fighter is-${side}${fx && fx.side === side ? ` is-${fx.kind}` : ''}${ko === side ? ' is-ko' : ''}`}
    >
      <div className="wk-bt-pad">
        <span className="wk-bt-plat" aria-hidden="true" />
        <div className={`wk-bt-frames${strain[side] ? ' is-strain' : ''}`}>
          {frames(side)}
          {/* His brighter rim light, faded in and out over him during a lift. */}
          {side === 'you' && <ChadSprite s={s} frame={2} className="wk-bt-sprite wk-bt-rim" />}
        </div>
      </div>
      {side === 'you' && phase === 'judged' && lockFx !== null && (
        <span className="wk-bt-lockout" aria-hidden="true">
          LOCKED OUT! <small>(−{lockFx} CRED)</small>
        </span>
      )}
    </div>
  );

  const card = (side: Side) => {
    const c = cred[side];
    const pct = (c / startCred) * 100;
    const level = pct > 60 ? 'is-high' : pct > LOW_CRED * 100 ? 'is-mid' : 'is-low';
    const hit = fx && fx.side === side && fx.kind === 'hit';
    const heal = fx && fx.side === side && fx.kind === 'heal';
    return (
      <div className={`wk-bt-card is-${side}${hit ? ' is-hit' : ''}${heal ? ' is-heal' : ''}${ko === side ? ' is-ko' : ''}`}>
        <div className="wk-bt-head">
          <p className={`wk-bt-name${nameOf(side).length > 9 ? ' is-long' : ''}`}>{nameOf(side)}</p>
          <div
            className="wk-bt-lights"
            role="img"
            aria-label={lights[side] < 0 ? 'Judge lights off' : `${lights[side]} white, ${3 - lights[side]} red`}
          >
            {bulbs(lights[side], `${round}-${side}`)}
          </div>
        </div>
        <div className="wk-bt-bar" role="meter" aria-label={`${nameOf(side)} cred`} aria-valuemin={0} aria-valuemax={startCred} aria-valuenow={c}>
          <span className="wk-bt-track">
            <span className="wk-bt-ghost" style={{ width: `${pct}%` }} />
            <span className={`wk-bt-fill ${level}`} style={{ width: `${pct}%` }} />
          </span>
        </div>
        <p className="wk-bt-num">
          <span className="wk-bt-label">Cred</span>
          <b>{c}</b>
          <span> / {startCred}</span>
          {STAKES.includes(phase) && picker.current === side && <span className="wk-bt-tag">Pick</span>}
        </p>
        {pops
          .filter((p) => p.side === side)
          .map((p) => (
            <span key={p.id} className={`wk-bt-pop is-${p.kind}`} style={{ animationDelay: `${p.delay}ms` }} aria-hidden="true">
              {p.text}
            </span>
          ))}
      </div>
    );
  };

  /* The round ledger: each side's lights, the call and (at the outcome) the Cred change. */
  const ledgerRow = (side: Side) => {
    const n = lights[side];
    const d = ledger ? ledger[side] : null;
    return (
      <div className={`wk-ledger-row is-${side}`}>
        <span className="wk-ledger-name">{nameOf(side)}</span>
        <span className="wk-ledger-bulbs" aria-hidden="true">
          {bulbs(n, `l-${round}-${side}`)}
        </span>
        <span className="wk-ledger-call">{n < 0 ? 'Up next' : n >= 2 ? 'Good lift' : 'No lift'}</span>
        {d !== null && <b className={`wk-ledger-delta${d < 0 ? ' is-loss' : d > 0 ? ' is-gain' : ''}`}>{d === 0 ? '±0' : `${d > 0 ? '+' : '−'}${Math.abs(d)}`}</b>}
      </div>
    );
  };

  const youWin = throws.you && throws.foe ? rps(throws.you, throws.foe) : null;
  /* The crowd goes up for any good lift, his too, and for a place at the end. */
  const cheer = (phase === 'judged' && lights.you >= 2) || (phase === 'foeLift' && lights.foe >= 2) || (phase === 'done' && !!result && result.place > 0);
  const canLeave = !locked.current && (phase === 'throw' || phase === 'rules');
  const stakeLine =
    picker.current === 'you'
      ? `Your pick: miss and lose ${Math.round(TIERS[tier].stake * 1.5)}; make it while he misses for +${Math.round(TIERS[tier].stake / 2)}.`
      : `${FOE}'s pick: he loses ${Math.round(TIERS[tier].stake * 1.5)} if he misses.`;

  return (
    <div
      className={`wk-battle${done ? ' is-done' : ''}`}
      ref={root}
      data-phase={phase}
      data-cheer={cheer || undefined}
      style={{ '--bt-evil': rival.filter, '--bt-ink': rival.ink } as CSSProperties}
    >
      {phase === 'intro' && (
        <button type="button" className="wk-vs" onClick={skipIntro} aria-label={`${PLAYER} versus ${FOE}. Start the battle.`}>
          <span className="wk-vs-half is-you" aria-hidden="true">
            <ChadSprite s={s} frame={1} />
            <span className="wk-vs-name">
              <strong>{PLAYER}</strong>
            </span>
          </span>
          <span className="wk-vs-half is-foe" aria-hidden="true">
            <RivalSprite rival={spriteRival} s={s} />
            <span className="wk-vs-name">
              <strong>{FOE}</strong>
              <em className="wk-vs-quirk">{rival.hint}</em>
            </span>
          </span>
          <span className="wk-vs-seam" aria-hidden="true" />
          <span className="wk-vs-mark" aria-hidden="true">
            VS
          </span>
          <span className="wk-vs-meet" aria-hidden="true">
            {title}
            {stip && <b>{STIPS[stip].name}</b>}
          </span>
          <span className="wk-vs-skip" aria-hidden="true">
            Tap to start
          </span>
        </button>
      )}

      <header className="wk-bt-top" aria-hidden={done || undefined}>
        <div className="wk-bt-top-l">
          <strong className="wk-bt-title">{title}</strong>
          <span className="wk-bt-round">
            {phase === 'rules' ? 'Rules' : <>Round {round}{exhibition ? `/${exhibition.rounds}` : ''}</>}
          </span>
          {stip && phase !== 'rules' && <span className="wk-bt-stipb">{STIPS[stip].name}</span>}
        </div>
        {STAKES.includes(phase) && (
          <p className="wk-bt-chip" title={stakeLine}>
            {TIERS[tier].name} · {weights[tier]} lb · {picker.current === 'you' ? 'Your' : `${FOE}'s`} pick
            <span className="visually-hidden"> {stakeLine}</span>
          </p>
        )}
        {canLeave && (
          <button type="button" className="wk-exit wk-back-out" onClick={onCancel}>
            <span aria-hidden="true">←</span> Keep training
          </button>
        )}
      </header>

      <div className="wk-bt-arena" aria-hidden={done || undefined}>
        <MeetBackdrop meet={exhibition ? null : s.meet} />
        <div className="wk-bt-field">
          {card('foe')}
          {fighter('foe')}
          {fighter('you')}
          {card('you')}
          {phase === 'reveal' && throws.you && throws.foe && (
            <div className={`wk-clash is-${youWin === 'tie' ? 'tie' : youWin === 'you' ? 'win' : 'lose'}`} aria-hidden="true">
              <span className="wk-clash-tile is-you">
                <small>{PLAYER}</small>
                {THROW_NAME[throws.you]}
              </span>
              <b className="wk-clash-vs">VS</b>
              <span className="wk-clash-tile is-foe">
                <small>{FOE}</small>
                {THROW_NAME[throws.foe]}
              </span>
              <em className="wk-clash-stamp">{youWin === 'tie' ? 'Tie!' : youWin === 'you' ? 'You win!' : `${FOE} wins!`}</em>
            </div>
          )}
          {phase === 'judged' && lockFx !== null && <span className="wk-bt-flash" aria-hidden="true" />}
        </div>
      </div>

      <div className="wk-bt-meterslot" aria-hidden="true">
        {(phase === 'lift' || phase === 'grind' || phase === 'judged') && (
          <div className={`wk-meter${phase === 'grind' ? ' is-grind' : ''}`}>
            <div className="wk-meter-track">
              {!raw && (
                <>
                  <div className="wk-amber" style={{ left: `${(zone.c - zone.width / 2 - AMBER) * 100}%`, width: `${AMBER * 100}%` }} />
                  <div className="wk-amber" style={{ left: `${(zone.c + zone.width / 2) * 100}%`, width: `${AMBER * 100}%` }} />
                </>
              )}
              <div key={rival.quirk === 'drift' ? zone.c : 'zone'} className={`wk-zone${rival.quirk === 'drift' ? ' is-drift' : ''}`} style={{ left: `${(zone.c - zone.width / 2) * 100}%`, width: `${zone.width * 100}%` }} />
              {stip === 'blind' && (
                <div className="wk-meter-blind">
                  <span>?</span>
                </div>
              )}
              <span className="wk-meter-ticks" />
            </div>
            {ad && phase === 'lift' && (
              <div className="wk-ad" style={{ left: `${ad.from * 100}%`, width: `${(ad.to - ad.from) * 100}%` }}>
                <b>Not an ad</b>
                {/* Pointer only, like the rest of the hidden meter: the green is never under it. */}
                <button type="button" tabIndex={-1} disabled={ad.left > 0} onClick={() => { setAd(null); press.current?.focus({ preventScroll: true }); }}>
                  {ad.left > 0 ? `Skip in ${ad.left}` : 'Skip ×'}
                </button>
              </div>
            )}
            <div className="wk-needle-run" ref={needle} style={{ transform: `translateX(${pos.current * 100}%)` }}>
              <div className="wk-needle" />
            </div>
          </div>
        )}
      </div>

      <div className={`wk-bt-box${TALK.includes(phase) ? ' is-talk' : ''}`} tabIndex={-1} data-phase={phase} aria-hidden={done || undefined}>
        <div className="wk-bt-say">
          <p className="wk-bt-msg">{msg}</p>
          {phase === 'choose' && (
            <p className="wk-bt-rule">The picker takes the risk: miss your own pick and lose 1.5× the stake. Make it while he misses and win back half.</p>
          )}
        </div>

        <div className="wk-bt-act">
          {phase === 'rules' && (
            <div className="wk-bt-actions wk-bt-rules">
              {offered.map((id) => (
                <button key={id} type="button" className="wk-bt-btn wk-bt-stip" onClick={() => pickRules(id)}>
                  <strong>
                    {STIPS[id].name} <em>{STIPS[id].bonus}</em>
                  </strong>
                  <span>{STIPS[id].rule}</span>
                </button>
              ))}
              <button type="button" className="wk-bt-btn wk-bt-std" onClick={() => pickRules(null)}>
                Standard rules
              </button>
            </div>
          )}

          {phase === 'throw' && (
            <div className="wk-bt-actions wk-bt-three">
              {rival.quirk === 'quick' && <i key={fuse} className="wk-fuse" style={{ animationDuration: `${fuseS}s` }} aria-hidden="true" />}
              {THROWS.map((t) => (
                <button key={t} type="button" className="wk-bt-btn wk-bt-throwbtn" onClick={() => throwHand(t)}>
                  {THROW_NAME[t]}
                </button>
              ))}
            </div>
          )}

          {phase === 'choose' && (
            <div className="wk-bt-actions wk-bt-three wk-bt-four">
              {TIERS.map((t, i) => (
                <button
                  key={t.name}
                  type="button"
                  className="wk-bt-btn wk-bt-weight"
                  disabled={stip === 'ego' && i === 0}
                  onClick={() => youPick(i as Tier)}
                  aria-label={`${t.name}, ${weights[i]} lb, stake ${t.stake}`}
                >
                  <strong>
                    {t.name} · {t.stake}
                  </strong>
                  <span>{weights[i]} lb</span>
                </button>
              ))}
              <button type="button" className="wk-bt-btn wk-bt-hand" onClick={() => foeChooses(true)}>
                Let {FOE} pick
              </button>
            </div>
          )}

          {(phase === 'lift' || phase === 'judged') && (
            <div className="wk-bt-actions wk-press-row">
              <button
                ref={press}
                type="button"
                className={`btn btn-solid wk-big wk-press${phase === 'judged' ? (lights.you >= 2 ? ' is-good' : ' is-miss') : ''}`}
                disabled={phase !== 'lift'}
                aria-label={phase === 'lift' ? `Press ${weights[tier]} lb` : undefined}
                onPointerDown={(e) => {
                  if (e.button === 0) stop();
                }}
                onKeyDown={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    e.preventDefault();
                    stop();
                  }
                }}
                onClick={stop}
              >
                {phase === 'lift' ? (
                  <>
                    <span className="wk-press-main">Press!</span>
                    <span className="wk-press-sub">{weights[tier]} lb</span>
                  </>
                ) : (
                  <span className="wk-press-main">{lights.you >= 2 ? 'Good lift!' : 'No lift'}</span>
                )}
              </button>
              {phase === 'lift' && !raw && (
                <button
                  type="button"
                  className={`wk-salts${saltsUsed >= saltsMax ? ' is-used' : ''}`}
                  disabled={saltsUsed >= saltsMax}
                  onClick={sniffSalts}
                  aria-label={saltsUsed >= saltsMax ? 'Salts used' : `Smelling salts, ${saltsMax - saltsUsed} left`}
                >
                  <span>Salts</span>
                  {saltsUsed < saltsMax && <small>×{saltsMax - saltsUsed}</small>}
                </button>
              )}
            </div>
          )}

          {phase === 'grind' && (
            <div className="wk-bt-actions wk-press-row">
              <button
                ref={press}
                type="button"
                className="btn btn-solid wk-big wk-press wk-grind"
                aria-label={`Grind! ${grindN} of ${grindRef.current.need} presses. Press repeatedly.`}
                onPointerDown={(e) => {
                  if (e.button === 0) grindPress();
                }}
                onKeyDown={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    e.preventDefault();
                    lastKey.current = performance.now();
                    if (!e.repeat) grindPress();
                  }
                }}
                onClick={(e) => {
                  /* Pointer and key presses are counted above; this is assistive tech. */
                  if (e.detail === 0 && performance.now() - lastKey.current > 500) grindPress();
                }}
              >
                <span
                  className={`wk-grind-fill${grindN / grindRef.current.need > 0.75 ? ' is-hot' : ''}`}
                  style={{ transform: `scaleX(${Math.min(1, grindN / grindRef.current.need)})` }}
                />
                <span className="wk-grind-clock" style={{ animationDuration: `${grindMs}ms` }} />
                <span className="wk-grind-text">
                  Grind! <small>{grindN}/{grindRef.current.need}</small>
                </span>
              </button>
            </div>
          )}

          {phase === 'reveal' && throws.you && throws.foe && (
            <div className="wk-callout">
              <span>
                {THROW_NAME[throws.you]} <i>vs</i> {THROW_NAME[throws.foe]}
              </span>
              <b>{youWin === 'tie' ? 'Tie' : youWin === 'you' ? 'Your pick' : `${FOE} wins it`}</b>
            </div>
          )}

          {phase === 'foePick' && (
            <div className="wk-callout">
              <span>{picker.current === 'you' ? `${FOE} moves it to` : `${FOE} picks`}</span>
              <b>
                {TIERS[tier].name} · {weights[tier]} lb
              </b>
              <small>Stake {TIERS[tier].stake}</small>
            </div>
          )}

          {(phase === 'foeLift' || phase === 'outcome') && (
            <div className="wk-ledger">
              {ledgerRow('you')}
              {ledgerRow('foe')}
            </div>
          )}
        </div>
      </div>

      {done && result && (
        <div className="wk-result">
          <div className="wk-podium-card wk-score">
            <div className="wk-score-head">
              <span>{meetName(s.meet)}</span>
              <b>Result</b>
            </div>
            <StealArt rival={rival} s={s} steal={steal} lost={cred.foe > 0} />
            <div className="wk-score-info">
              {tapesUnlocked({ ...s, meet: s.meet + 1 }) > tapesUnlocked(s) && <span className="wk-score-sticker">New tape</span>}
              <p className={`wk-place is-p${result.place}`}>{PLACE[result.place]}</p>
              <p className="wk-score-verdict">{cred.foe <= 0 ? `Beat ${FOE} with ${cred.you} cred left.` : `${FOE} took all your cred.`}</p>
              <p className="wk-medals-won">
                <b>
                  +{result.medals} medal{result.medals === 1 ? '' : 's'}
                </b>
                <span>(+{result.medals * 10}% Gains)</span>
              </p>
              {(result.stip || result.best > 0 || result.perk) && (
                <ul className="wk-score-lines">
                  {result.stip && (
                    <li className="is-stip">
                      Won under {STIPS[result.stip].name}: medals ×{STIPS[result.stip].mult}
                    </li>
                  )}
                  {result.best > 0 && (
                    <li>
                      Best lift <b>{result.best} lb</b> on a {max} lb max
                    </li>
                  )}
                  {result.perk && <li className="is-perk">New perk: {PERKS[result.perk]}</li>}
                </ul>
              )}
              <p className="wk-score-foot">Gains reset; medals &amp; perks stay</p>
              {cred.foe <= 0 && LOOKS[FOE] && s.skin !== FOE && (
                <button type="button" className={`btn wk-wear${wear ? ' is-on' : ''}`} aria-pressed={wear} onClick={() => setWear(!wear)}>
                  <Boots name={LOOKS[FOE].boots!} />
                  {wear ? 'Wearing them next run' : 'Wear his shoes'}
                </button>
              )}
            </div>
            <button type="button" className="btn btn-solid wk-big" onClick={() => onDone(result, wear)}>
              Start the next run
            </button>
          </div>
          {cred.foe <= 0 && <Confetti />}
        </div>
      )}
    </div>
  );
}

const CONFETTI = ['var(--wk-gold)', 'var(--wk-buy)', 'var(--wk-green)', '#4f8fe0', '#ff8a2a', '#8f5bff'];

/** Paper confetti from the top of a won result: two falls, then it's gone. */
export function Confetti() {
  const [bits] = useState(() =>
    Array.from({ length: 90 }, (_, i) => {
      const r = Math.random;
      return {
        left: `${(i / 90) * 100 + r() * 2 - 1}%`,
        background: CONFETTI[i % CONFETTI.length],
        '--dx': `${r() * 16 - 8}cqw`,
        '--spin': `${(r() < 0.5 ? -1 : 1) * (360 + r() * 720)}deg`,
        '--tilt': r().toFixed(2),
        animationDuration: `${(2.6 + r() * 2).toFixed(2)}s`,
        animationDelay: `${(r() * 1.6).toFixed(2)}s`,
      } as CSSProperties;
    }),
  );
  return (
    <div className="wk-confetti" aria-hidden="true">
      {bits.map((style, i) => (
        <i key={i} style={style} />
      ))}
    </div>
  );
}

/** The narration for a round's cred change. */
function outcomeLine(FOE: string, youMade: boolean, foeMade: boolean, by: Side, d: Cred) {
  if (youMade === foeMade) return youMade ? 'Both made it. Dead even.' : 'Both missed. Dead even.';
  if (!youMade) {
    const own = by === 'you' ? ' on your own pick' : '';
    return `You missed${own}: −${-d.you} cred.${d.foe > 0 ? ` ${FOE} wins back ${d.foe}.` : ''}`;
  }
  const own = by === 'foe' ? ' on his own pick' : '';
  return `${FOE} missed${own}! −${-d.foe} cred to him.${d.you > 0 ? ` You win back ${d.you}.` : ''}`;
}
