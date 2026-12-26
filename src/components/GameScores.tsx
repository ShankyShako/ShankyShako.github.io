import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';

/**
 * The two boards under Natural Disaster Simulator (api/scores.ts). The game's
 * own page reports the wins and makes up the player's id (board.js in the
 * build); this page is on the same origin and reads that id, so it can mark the
 * player's row. Without the API nothing is drawn.
 */

type Row = { name: string; score: number };
type Boards = { streak: Row[]; rounds: Row[] };
type Me = { name: string | null; best: number; rounds: number; bestRank: number | null; roundsRank: number | null };

const ENDPOINT = '/api/scores';

function playerId(): string | null {
  try {
    const id = localStorage.getItem('nds-player');
    return id && /^[0-9a-f]{32}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

/** `null` for anything but an answer, `'refused'` for letters the board won't take. */
async function post(body: Record<string, string>): Promise<Me | 'refused' | null> {
  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (res.status === 422) return 'refused';
    return res.status === 200 ? ((await res.json()) as Me) : null;
  } catch {
    return null;
  }
}

function Board({ title, rows, mine, unit }: { title: string; rows: Row[]; mine: (Row & { rank: number }) | null; unit: string }) {
  return (
    <table className="score-board">
      <caption>{title}</caption>
      <thead className="visually-hidden">
        <tr><th scope="col">Place</th><th scope="col">Player</th><th scope="col">{unit}</th></tr>
      </thead>
      <tbody>
        {rows.map((r, i) => {
          const me = mine?.rank === i + 1;
          return (
            <tr key={i} className={me ? 'is-me' : undefined}>
              <td>{i + 1}</td>
              <td>{r.name}{me && <span> you</span>}</td>
              <td>{r.score}</td>
            </tr>
          );
        })}
        {mine && mine.rank > rows.length && (
          <tr className="is-me is-below">
            <td>{mine.rank}</td>
            <td>{mine.name}<span> you</span></td>
            <td>{mine.score}</td>
          </tr>
        )}
      </tbody>
    </table>
  );
}

function Letters({ name, onSaved }: { name: string | null; onSaved: (me: Me) => void }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  if (!open) {
    return (
      <button type="button" className="btn btn-quiet" onClick={() => { setValue(name ?? ''); setNote(''); setOpen(true); }}>
        {name ? 'Change your letters' : 'Put your letters on the boards'}
      </button>
    );
  }

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const id = playerId();
    if (!id || busy) return;
    if (value.length < 3) { setNote('It takes three letters.'); return; }
    setBusy(true);
    const answer = await post({ id, name: value });
    setBusy(false);
    if (answer === 'refused') setNote('Nice try, choose another combo.');
    else if (!answer) setNote('The boards did not answer. Try again in a moment.');
    else { setOpen(false); onSaved(answer); }
  };

  return (
    <form className="score-letters" onSubmit={save} autoComplete="off">
      <label htmlFor="score-letters">Three letters</label>
      <input
        id="score-letters"
        value={value}
        maxLength={3}
        spellCheck={false}
        autoFocus
        aria-describedby="score-note"
        onChange={(e) => setValue(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))}
      />
      <button type="submit" className="btn btn-solid" disabled={busy}>Save</button>
      <button type="button" className="btn btn-quiet" onClick={() => setOpen(false)}>Cancel</button>
      <p id="score-note" role="status">{note}</p>
    </form>
  );
}

export function GameScores() {
  const [boards, setBoards] = useState<Boards | null>(null);
  const [me, setMe] = useState<Me | null>(null);

  /* `fresh` goes around the ten seconds the answer is cached for, so that a
     player sees the round just won. */
  const load = useCallback(async (fresh: boolean) => {
    const id = playerId();
    const [all, own] = await Promise.all([
      fetch(fresh ? `${ENDPOINT}?t=${Date.now()}` : ENDPOINT)
        .then((r) => (r.status === 200 ? (r.json() as Promise<Boards>) : null))
        .catch(() => null),
      id ? post({ id }) : null,
    ]);
    if (Array.isArray(all?.streak) && Array.isArray(all?.rounds)) setBoards(all);
    if (own && own !== 'refused') setMe(own);
  }, []);

  useEffect(() => {
    void load(false);
    const onMessage = (e: MessageEvent) => {
      if (e.origin === window.location.origin && e.data?.game === 'scores') void load(true);
    };
    const onFocus = () => void load(false);
    window.addEventListener('message', onMessage);
    window.addEventListener('focus', onFocus);
    return () => {
      window.removeEventListener('message', onMessage);
      window.removeEventListener('focus', onFocus);
    };
  }, [load]);

  if (!boards) return null;
  const row = (score: number, rank: number | null) => (me?.name && rank ? { name: me.name, score, rank } : null);

  return (
    <section className="game-scores" aria-labelledby="scores-title">
      <h2 id="scores-title">High scores</h2>
      {boards.streak.length === 0 ? (
        <p className="game-scores-note">Nobody is on the boards yet. Survive two rounds in a row and the game asks for your three letters.</p>
      ) : (
        <div className="score-boards">
          <Board title="Longest streak" unit="Rounds in a row" rows={boards.streak} mine={me && row(me.best, me.bestRank)} />
          <Board title="Rounds survived" unit="Rounds" rows={boards.rounds} mine={me && row(me.rounds, me.roundsRank)} />
        </div>
      )}
      {me && me.rounds > 0 && (
        <>
          {!me.name && (
            <p className="game-scores-note">
              Your best streak is {me.best}, with {me.rounds} {me.rounds === 1 ? 'round' : 'rounds'} survived in all.
            </p>
          )}
          <Letters name={me.name} onSaved={(answer) => { setMe(answer); void load(true); }} />
        </>
      )}
    </section>
  );
}
