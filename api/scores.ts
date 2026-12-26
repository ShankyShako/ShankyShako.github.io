import { createHash } from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';

/**
 * The two boards of Natural Disaster Simulator: longest streak, and rounds
 * survived in all.
 *
 * GET  /api/scores                 → { streak: [{ name, score }], rounds: […] }, the top ten of each
 * POST /api/scores { id }          → that player: { name, streak, best, rounds, bestRank, roundsRank }
 * POST /api/scores { id, won: n }  → a round was won, the nth in a row; the same answer
 * POST /api/scores { id, name }    → puts three letters on the boards; 422 when they are not allowed
 *
 * `id` is a random number the player's browser made up. It works like a
 * password for that player's row, so the public answer never contains it.
 *
 * The client never sends a score. It says "won", and the count is kept here:
 * at most one win every few seconds, and a streak can only grow by one. That
 * stops made-up numbers, not a script with patience, which is fine for an
 * arcade board.
 *
 * Same Upstash Redis as stats.ts, same variables. Without them it answers 204
 * and the boards stay off the page. Self-contained on purpose, see the note in
 * contact.ts.
 */

const BOARD = { streak: 'nds:board:streak', rounds: 'nds:board:rounds' };
const player = (id: string) => `nds:player:${id}`;
const TOP = 10;
/** Rows kept on each board. */
const KEEP = 1000;
/** The quickest a round can be won and the next one won too, in ms. */
const MIN_GAP = 5000;
/** Requests from one address in ten minutes. A won round sends one. */
const MAX_REQUESTS = 600;
/** A player without a name is forgotten after this long, in seconds. */
const NAMELESS_TTL = 60 * 60 * 24 * 90;
const MAX_BODY = 256;

/* Three letters that are not going on a public board: slurs, hate groups,
   sexual and scatological words, and telling people to die. */
const BLOCKED = new Set(
  (
    'ANL ARS ASS AZZ BCH BJS CLT CNT COC COK COQ CUK CUM CUN DCK DIC DIE DIK DKE DYK FAG FAP FCK FGT ' +
    'FKN FKU FUC FUK FUQ FUX FVK GEY GOK GOY GYP HJS HOE HOR JAP JEW JIZ JZZ KIK KKK KMS KNT KOC KOK ' +
    'KOX KUM KUN KYK KYS NAZ NGA NGE NGG NGR NIG NIP NUD NZI PCP PDO PEE PIS PKI PNS POO PRN PSS PUS ' +
    'PUZ RAP RPE SEX SHT SLT SMD SOB SPC SPK SPZ SUC SUK SXE TIT TRD TWT UFU VAG VJJ WAP WHR WOG WOP ' +
    'WTF XXX YID'
  ).split(' '),
);

const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;

/** Run a pipeline of Redis commands and return the results. Null on any failure. */
async function pipeline(cmds: string[][]): Promise<unknown[] | null> {
  if (!REDIS_URL || !REDIS_TOKEN) return null;
  try {
    const res = await fetch(`${REDIS_URL}/pipeline`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${REDIS_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(cmds),
    });
    if (!res.ok) return null;
    const data: unknown = await res.json();
    if (!Array.isArray(data) || data.some((row) => row?.error)) return null;
    return data.map((row) => (row as { result?: unknown }).result ?? null);
  } catch {
    return null;
  }
}

const num = (v: unknown): number => {
  const n = Number(v ?? 0);
  return Number.isFinite(n) ? n : 0;
};

/* Whoever got there first stands higher: the time makes up the part of the
   score behind the point, and the earlier it is the larger. */
const withTime = (score: number) => String(score + (4e9 - Math.floor(Date.now() / 1000)) / 1e10);

type Player = { name: string; streak: number; best: number; rounds: number; at: number };
const FIELDS = ['name', 'streak', 'best', 'rounds', 'at'];
const toPlayer = (row: unknown): Player => {
  const v = Array.isArray(row) ? row : [];
  return { name: typeof v[0] === 'string' ? v[0] : '', streak: num(v[1]), best: num(v[2]), rounds: num(v[3]), at: num(v[4]) };
};

/** Only pages of this deployment may write. The game page is on the same
    origin, so there is no CORS to answer. */
function sameOrigin(req: VercelRequest): boolean {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    return new URL(origin).host === req.headers.host;
  } catch {
    return false;
  }
}

/** A counter key for the caller's address, which itself is not stored. */
function addressKey(req: VercelRequest): string {
  const forwarded = req.headers['x-real-ip'] ?? req.headers['x-forwarded-for'] ?? '';
  const ip = (Array.isArray(forwarded) ? forwarded[0] : forwarded).split(',')[0].trim();
  const hash = createHash('sha256').update(`${REDIS_TOKEN}${ip}`).digest('hex').slice(0, 20);
  return `nds:from:${hash}:${Math.floor(Date.now() / 600000)}`;
}

async function boards(res: VercelResponse) {
  const top = await pipeline([
    ['ZRANGE', BOARD.streak, '0', String(TOP - 1), 'REV', 'WITHSCORES'],
    ['ZRANGE', BOARD.rounds, '0', String(TOP - 1), 'REV', 'WITHSCORES'],
  ]);
  if (!top) return res.status(502).json({ error: 'scores unavailable' });
  const rows = top.map((flat) => {
    const v = Array.isArray(flat) ? flat.map(String) : [];
    return v.filter((_, i) => i % 2 === 0).map((id, i) => ({ id, score: Math.floor(num(v[i * 2 + 1])) }));
  });
  const ids = [...new Set(rows.flat().map((r) => r.id))];
  const names = ids.length ? await pipeline(ids.map((id) => ['HGET', player(id), 'name'])) : [];
  if (!names) return res.status(502).json({ error: 'scores unavailable' });
  const nameOf = new Map(ids.map((id, i) => [id, String(names[i] ?? '???')]));
  const [streak, rounds] = rows.map((list) => list.map((r) => ({ name: nameOf.get(r.id), score: r.score })));
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=10, stale-while-revalidate=30');
  return res.status(200).json({ streak, rounds });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!REDIS_URL || !REDIS_TOKEN) {
    res.setHeader('Cache-Control', 'public, max-age=300');
    return res.status(204).end();
  }
  if (req.method === 'GET') return boards(res);
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'method not allowed' });
  }
  res.setHeader('Cache-Control', 'no-store');
  if (!sameOrigin(req)) return res.status(403).json({ error: 'forbidden' });

  let body: unknown = req.body;
  if (typeof body === 'string') {
    if (body.length > MAX_BODY) return res.status(413).json({ error: 'too large' });
    try { body = JSON.parse(body); } catch { return res.status(400).json({ error: 'bad json' }); }
  }
  const { id, won, name } = (body ?? {}) as { id?: unknown; won?: unknown; name?: unknown };
  if (typeof id !== 'string' || !/^[0-9a-f]{32}$/.test(id)) return res.status(400).json({ error: 'bad request' });

  const from = addressKey(req);
  const first = await pipeline([['INCR', from], ['EXPIRE', from, '1200'], ['HMGET', player(id), ...FIELDS]]);
  if (!first) return res.status(502).json({ error: 'scores unavailable' });
  if (num(first[0]) > MAX_REQUESTS) return res.status(429).json({ error: 'too many requests' });

  const p = toPlayer(first[2]);
  const before = { ...p };
  const cmds: string[][] = [];
  const now = Date.now();

  if (name !== undefined) {
    const letters = typeof name === 'string' ? name.toUpperCase() : '';
    if (!/^[A-Z]{3}$/.test(letters)) return res.status(422).json({ error: 'three letters' });
    if (BLOCKED.has(letters)) return res.status(422).json({ error: 'not allowed' });
    p.name = letters;
  } else if (won !== undefined) {
    const n = Math.floor(num(won));
    if (n < 1) return res.status(400).json({ error: 'bad request' });
    if (now - p.at >= MIN_GAP) {
      /* The game's own count starts over after a loss or a reload, so 1 always
         starts a new streak and nothing has to report a loss. */
      p.streak = Math.min(n, p.streak + 1);
      p.best = Math.max(p.best, p.streak);
      p.rounds += 1;
      p.at = now;
    }
  }

  if (p.at !== before.at || p.name !== before.name) {
    cmds.push(['HSET', player(id), ...FIELDS.flatMap((f) => [f, String(p[f as keyof Player])])]);
    cmds.push(p.name ? ['PERSIST', player(id)] : ['EXPIRE', player(id), String(NAMELESS_TTL)]);
    if (p.name) {
      const joins = !before.name;
      if (p.best > 0 && (joins || p.best > before.best)) cmds.push(['ZADD', BOARD.streak, withTime(p.best), id]);
      if (p.rounds > 0 && (joins || p.rounds > before.rounds)) cmds.push(['ZADD', BOARD.rounds, withTime(p.rounds), id]);
      cmds.push(['ZREMRANGEBYRANK', BOARD.streak, '0', String(-KEEP - 1)], ['ZREMRANGEBYRANK', BOARD.rounds, '0', String(-KEEP - 1)]);
    }
  }
  /* Where the player stands, or would stand with a name. Someone with the same
     score who was there first stands higher. */
  const wait = cmds.length;
  if (p.name) cmds.push(['ZREVRANK', BOARD.streak, id], ['ZREVRANK', BOARD.rounds, id]);
  else cmds.push(['ZCOUNT', BOARD.streak, String(p.best), '+inf'], ['ZCOUNT', BOARD.rounds, String(p.rounds), '+inf']);
  const rows = await pipeline(cmds);
  if (!rows) return res.status(502).json({ error: 'scores unavailable' });
  const rank = (row: unknown, score: number) => (score > 0 && row !== null ? num(row) + 1 : null);

  return res.status(200).json({
    name: p.name || null,
    streak: p.streak,
    best: p.best,
    rounds: p.rounds,
    bestRank: rank(rows[wait], p.best),
    roundsRank: rank(rows[wait + 1], p.rounds),
  });
}
