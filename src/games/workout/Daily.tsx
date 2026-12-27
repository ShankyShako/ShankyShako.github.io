import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { site } from '../../data/site';
import type { State } from './engine';
import { maxLb } from './engine';
import { music, sfx } from './audio';
import type { Rival } from './battle';
import { Confetti, Meet } from './Meet';
import { RivalSprite } from './RivalSprite';
import { StealArt, useSteal } from './StealArt';
import type { Steal } from './StealArt';
import { advanceStats, getDaily, liveStreak, recapFor, scoreDaily, remixRival, statsOf, todayKey } from './dailyRival';
import type { DailyRecord, RoundMark } from './dailyRival';
import './daily.css';

const ROUNDS = 3;
const RESULT_LINE = { W: 'You won today.', L: 'He won today.', D: 'A draw today.' };

type Props = {
  s: State;
  /** Stores today's result in the save (the optional `daily` field). */
  onSave: (r: DailyRecord) => void;
  announce: (msg: string) => void;
};

/** The Daily Exhibition entry for the Meet tab: one seeded rival a day, three
    rounds in the normal Meet screen. It never ends the run or touches medals. */
export function Daily({ s, onSave, announce }: Props) {
  const date = todayKey();
  const rival = useMemo(() => remixRival(date), [date]);
  const stored = getDaily(s);
  const played = stored && stored.date === date ? stored : undefined;
  const stats = statsOf(stored);
  const streak = liveStreak(stats, date);

  const [playing, setPlaying] = useState(false);
  /* True from the first judged lift until the result: the saved walk-out mustn't end the battle. */
  const [live, setLive] = useState(false);
  const [host, setHost] = useState<Element | null>(null);
  const wrap = useRef<HTMLElement>(null);
  const steal = useSteal(rival, s, playing);

  const start = () => {
    setHost(wrap.current?.closest('.wk-root') ?? null);
    setPlaying(true);
    announce(`Daily Exhibition against ${rival.name}.`);
  };

  /* Spend today's try as soon as it counts, so a reload can't replay the seeded rival. */
  const lock = () => {
    setLive(true);
    /* Walked out: carries the old streak numbers but doesn't count as a finished day. */
    onSave({ ...stats, date, result: 'L', walked: true, recap: `Workout Daily ${date} vs ${rival.name} (${rival.quirk})\n🏋️ walked out\n${site.url}/games/workout-simulator` });
  };

  const finish = (r: { marks: RoundMark[]; cred: { you: number; foe: number } }) => {
    const { result } = scoreDaily(r.marks, r.cred);
    const next = advanceStats(stats, date, result);
    const rec = { ...recapFor(date, rival, r.marks, r.cred, `${site.url}/games/workout-simulator`, next.streak), ...next };
    setLive(false);
    onSave(rec);
    announce(`${RESULT_LINE[rec.result]} ${rec.recap.split('\n')[1] ?? ''}`);
  };

  /* Once today's result is saved, the battle gives way to the result card. */
  const card = played && !live ? <Result rec={played} rival={rival} s={s} steal={steal} onClose={() => setPlaying(false)} /> : null;

  const overlay = playing ? (
    <div className="wk-overlay is-battle">
      <div className="wk-overlay-card" role="dialog" aria-modal="true" aria-label="Daily Exhibition">
        {card ?? (
          <Meet
            s={s}
            max={maxLb(s)}
            onDone={() => {}}
            onLock={() => {}}
            onCancel={() => setPlaying(false)}
            announce={announce}
            exhibition={{ rival, rounds: ROUNDS, seed: date, onLock: lock, onDone: finish }}
          />
        )}
      </div>
    </div>
  ) : null;

  return (
    <section className="wk-daily" aria-label="Daily Exhibition" ref={wrap}>
      <p className="wk-locker-title">Daily Exhibition</p>
      {streak > 0 && (
        <p className="wk-daily-streak">
          <span className="wk-pips" aria-hidden="true">
            {Array.from({ length: 7 }, (_, i) => (
              <i key={i} className={i < Math.min(streak, 7) ? 'is-on' : ''} />
            ))}
          </span>
          <span>{streak}-day streak</span>
        </p>
      )}
      {played ? (
        <Recap rec={played} />
      ) : (
        <>
          <div className="wk-daily-rival">
            <span className="wk-daily-thumb" aria-hidden="true">
              <RivalSprite rival={rival.skin ? { ...rival, name: rival.skin } : rival} s={s} />
            </span>
            <p className="wk-meet-note">
              <strong>{rival.name}</strong> today. {rival.hint} Three rounds, one try a day. It never ends your run or touches your medals.
            </p>
          </div>
          <button type="button" className="btn wk-big" onClick={start}>
            Play today's exhibition
          </button>
        </>
      )}
      {host && overlay ? createPortal(overlay, host) : null}
    </section>
  );
}

/** The recap text with a Copy button; if the clipboard is blocked, a textarea to select from. */
function Recap({ rec, focus, splash }: { rec: DailyRecord; focus?: boolean; /** Under the big picture, which already says who won. */ splash?: boolean }) {
  const [state, setState] = useState<'idle' | 'copied' | 'manual'>('idle');
  const area = useRef<HTMLTextAreaElement>(null);
  const btn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (focus) btn.current?.focus({ preventScroll: true });
  }, [focus]);
  useEffect(() => {
    if (state === 'manual') area.current?.select();
  }, [state]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(rec.recap);
      setState('copied');
    } catch {
      setState('manual');
    }
  };

  const tomorrow = 'Come back tomorrow for a new rival.';
  const status = state === 'copied' ? 'Copied.' : state === 'manual' ? 'Copy blocked here. Select the text and copy it.' : '';

  return (
    <div className="wk-daily-recap">
      {/* Under the picture the copy status takes this line's place, so nothing moves on a short screen. */}
      {splash ? (
        <p className="wk-meet-note" role="status" aria-live="polite">
          {status || tomorrow}
        </p>
      ) : (
        <p className="wk-meet-note">
          {RESULT_LINE[rec.result]} {tomorrow}
        </p>
      )}
      {state === 'manual' ? (
        <textarea ref={area} className="wk-daily-text" readOnly rows={4} value={rec.recap} aria-label="Recap to copy" onFocus={(e) => e.currentTarget.select()} />
      ) : (
        <pre className="wk-daily-pre">{rec.recap}</pre>
      )}
      <button ref={btn} type="button" className={splash ? 'btn' : 'btn btn-solid'} onClick={copy}>
        Copy recap
      </button>
      {!splash && (
        <p className="wk-meet-note" role="status" aria-live="polite">
          {status}
        </p>
      )}
    </div>
  );
}

/** Won or lost: the same picture, tune and cheer as after a meet. A draw keeps the plain card. */
function Result({ rec, rival, s, steal, onClose }: { rec: DailyRecord; rival: Rival; s: State; steal: Steal; onClose: () => void }) {
  const { result } = rec;
  const won = result === 'W';
  useEffect(() => {
    if (result === 'D') return;
    music.meet({ scene: won ? 'win' : 'lose', round: ROUNDS, ahead: won ? 1 : -1, rush: false, won });
    if (s.sound) {
      sfx.place(won ? 1 : 0);
      if (won) sfx.yay();
    }
    return () => music.meet(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (result !== 'D') {
    return (
      <div className="wk-result">
        <div className="wk-podium-card wk-score is-daily">
          <div className="wk-score-head">
            <span>Daily Exhibition</span>
            <b>Result</b>
          </div>
          <StealArt rival={rival} s={s} steal={steal} lost={!won} />
          <div className="wk-score-info">
            <p className={`wk-place is-p${won ? 1 : 0}`}>{won ? 'You win' : 'You lose'}</p>
            <p className="wk-score-verdict">{won ? `You beat ${rival.name}.` : `${rival.name} beat you.`}</p>
            <Recap rec={rec} focus splash />
          </div>
          <button type="button" className="btn btn-solid wk-big" onClick={onClose}>
            Back to the gym
          </button>
        </div>
        {won && <Confetti />}
      </div>
    );
  }
  return (
    <div className="wk-meet">
      <div className="wk-podium-card wk-daily-result">
        <p className="wk-meet-kicker">Daily Exhibition · result</p>
        <Recap rec={rec} focus />
        <button type="button" className="btn btn-quiet" onClick={onClose}>
          Back to the gym
        </button>
      </div>
    </div>
  );
}
