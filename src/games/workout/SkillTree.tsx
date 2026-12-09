/* The skill tree: equipment and technique on one hex map, the lifter in the
   middle. Owned hexes are lit, available ones are outlined with their cost
   (and glow when affordable), the next step out is a "?" fog hex, and the
   rest stays hidden. Hover or focus shows a node's numbers in the stat card;
   a mouse click buys. On touch the first tap selects, and tapping the
   selected hex again (or the card's Buy button) buys it. It opens as a
   drawer beside the stage (a half-sheet on phones), so the lift goes on.
   The rules live in engine.ts (TREE, nodeState, buyNode, nodeInfo). */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import type { MedalId, NodeId, NodeState, State } from './engine';
import { canBuy, canBuyMedalPerk, fmt, MEDAL_PERKS, medalsLeft, nodeInfo, nodeState, TREE, treeNode } from './engine';

const SQ3 = Math.sqrt(3);
/* Flat-top hexes, axial coordinates, in units of the hex's circumradius. */
const at = (q: number, r: number) => ({ x: 1.5 * q, y: SQ3 * (r + q / 2) });
/* The map is sized to the nodes: a box one hex wider than the outermost
   hexes, so the tree never carries empty rim. Background cells fill the
   rest of that box (out to radius 3). Hexes shrink to fit, down to S_MIN (a 42 px tall hex),
   and the box scrolls beyond that. */
const RADIUS = 3;
const pts = TREE.map((n) => at(n.q, n.r));
const MIN_X = Math.min(...pts.map((p) => p.x));
const MAX_X = Math.max(...pts.map((p) => p.x));
const MIN_Y = Math.min(...pts.map((p) => p.y));
const MAX_Y = Math.max(...pts.map((p) => p.y));
const W_U = MAX_X - MIN_X + 2;
const H_U = MAX_Y - MIN_Y + SQ3;
const X0 = MIN_X - 1;
const Y0 = MIN_Y - SQ3 / 2;
/** Drawn hex size against its grid cell: the gap shows the connectors. */
const K = 0.88;
const S_MIN = 28;
const S_MAX = 64;
/** Below this box width (the phone half-sheet) the map fits the width only. */
const NARROW = 560;

const CELLS: { q: number; r: number }[] = [];
for (let q = -RADIUS; q <= RADIUS; q++)
  for (let r = Math.max(-RADIUS, -q - RADIUS); r <= Math.min(RADIUS, -q + RADIUS); r++)
    if (!TREE.some((n) => n.q === q && n.r === r)) {
      const p = at(q, r);
      if (p.x >= MIN_X - 0.1 && p.x <= MAX_X + 0.1 && p.y >= MIN_Y - 0.1 && p.y <= MAX_Y + 0.1) CELLS.push({ q, r });
    }

const hexPoints = (cx: number, cy: number, R: number) =>
  [0, 1, 2, 3, 4, 5]
    .map((i) => {
      const a = (Math.PI / 3) * i;
      return `${(cx + R * Math.cos(a)).toFixed(2)},${(cy + R * Math.sin(a)).toFixed(2)}`;
    })
    .join(' ');

const SHORT: Record<NodeId, string> = {
  lifter: 'Lifter',
  chalk: 'Chalk',
  wraps: 'Wraps',
  belt: 'Belt',
  sleeves: 'Sleeves',
  shirt: 'Shirt',
  gold: 'Gold',
  plates: 'Plates',
  window: 'Timing',
  power: 'Explosive',
  mirror: 'Mirroring',
  cap: 'Endurance',
  oil: 'Oil',
  line: 'Assembly',
  overclock: 'Overclock',
  steam: 'Steam',
  golden: 'Golden',
  cloud: 'Cloud',
  momentum: 'Momentum',
  surge: 'Surge',
  fresharms: 'Fresh Arms',
  ammonia: 'Ammonia',
  wind: '2nd Wind',
  drill: 'Drill',
  longdrop: 'Long Drop',
  salts: 'Salts',
  grip: 'Grip',
};

/* Simple flat glyphs, 24×24, stroked in the node's colour. */
const GLYPH: Record<NodeId, ReactNode> = {
  lifter: null,
  chalk: (
    <>
      <path d="M5 10h14v8H5z" />
      <path d="M8 10V7m4 3V5m4 5V7" />
    </>
  ),
  wraps: (
    <>
      <rect x="6" y="4" width="12" height="16" rx="3" />
      <path d="M6 10l12-3M6 16l12-3" />
    </>
  ),
  belt: (
    <>
      <rect x="2.5" y="8" width="19" height="8" rx="2" />
      <rect x="9" y="9.5" width="6" height="5" rx="1" />
    </>
  ),
  sleeves: (
    <>
      <path d="M8 4h8l-1 16H9z" />
      <path d="M8.4 10h7.2M8.8 15h6.4" />
    </>
  ),
  shirt: <path d="M9 4 4 7l2 4 2-1v10h8V10l2 1 2-4-5-3c-.5 1.4-1.6 2.2-3 2.2S9.5 5.4 9 4z" />,
  gold: (
    <>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="2.5" />
    </>
  ),
  plates: (
    <>
      <circle cx="10" cy="12" r="7" />
      <circle cx="10" cy="12" r="2" />
      <path d="M19.5 8v6M16.5 11h6" />
    </>
  ),
  window: (
    <>
      <circle cx="12" cy="13.5" r="7" />
      <path d="M12 13.5V10M10 3h4M12 3v3.5" />
    </>
  ),
  cap: <path d="M2.5 12.5h4.5l2-5 4 10 2-5h6.5" />,
  power: <path d="M13.5 2.5 5 14h6.5l-1 7.5L19 10h-6.5z" />,
  mirror: (
    <>
      <rect x="5.5" y="8" width="13" height="11" rx="2.5" />
      <path d="M12 8V4.5M9.5 13h.01M14.5 13h.01" />
    </>
  ),
  oil: <path d="M12 3.5c3.2 4 5.5 6.6 5.5 10a5.5 5.5 0 0 1-11 0c0-3.4 2.3-6 5.5-10z" />,
  line: (
    <>
      <path d="M3 15h18" />
      <circle cx="7" cy="18" r="1.5" />
      <circle cx="17" cy="18" r="1.5" />
      <rect x="8" y="8" width="8" height="7" rx="1.5" />
    </>
  ),
  overclock: (
    <>
      <path d="M4 17a8 8 0 1 1 16 0" />
      <path d="M12 17l4-6" />
    </>
  ),
  steam: (
    <>
      <path d="M6 18h12M8 18v-4h8v4" />
      <path d="M9 11c-1-1.5 1-2.5 0-4m3 4c-1-1.5 1-2.5 0-4m3 4c-1-1.5 1-2.5 0-4" />
    </>
  ),
  golden: (
    <>
      <rect x="6" y="6" width="12" height="11" rx="2.5" />
      <path d="M12 6V3.5M9.5 11.5h.01M14.5 11.5h.01M9 20h6" />
      <path d="M3.5 12h2M18.5 12h2" />
    </>
  ),
  cloud: (
    <>
      <path d="M7 17a4 4 0 0 1-.5-7.9A5 5 0 0 1 16 8.5a3.8 3.8 0 0 1 1 7.5z" />
      <path d="M9 20.5h6" />
    </>
  ),
  momentum: (
    <>
      <path d="M6 4v13M3.5 14.5 6 17.5l2.5-3" />
      <path d="M13 8h8M13 13h5M13 18h8" />
      <path d="M19.5 11l2 2-2 2" />
    </>
  ),
  surge: (
    <>
      <rect x="5" y="10" width="14" height="9" rx="2" />
      <path d="M12 10V7M9 4.5l3 2.5 3-2.5" />
    </>
  ),
  fresharms: (
    <>
      <path d="M5 19c0-5 3-8 7-8h4a3 3 0 0 0 0-6h-2" />
      <path d="M9 19h-4" />
    </>
  ),
  ammonia: (
    <>
      <path d="M12 4v10M7.5 8l9 2M7.5 12l9-2" />
      <path d="M6 19h12" />
    </>
  ),
  wind: (
    <>
      <path d="M3 9h11a3 3 0 1 0-3-3" />
      <path d="M3 15h14a3 3 0 1 1-3 3" />
    </>
  ),
  drill: (
    <>
      <rect x="4" y="10" width="4" height="4" />
      <rect x="10" y="10" width="4" height="4" />
      <rect x="16" y="10" width="4" height="4" />
    </>
  ),
  longdrop: (
    <>
      <path d="M6 4v13M3.5 14.5 6 17.5l2.5-3" />
      <path d="M13 8h8M13 13h8M13 18h8" />
    </>
  ),
  salts: (
    <>
      <path d="M9 3h6v4l2 3v9a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-9l2-3z" />
      <path d="M9 13h6" />
    </>
  ),
  grip: (
    <>
      <path d="M7 11V6.5a1.5 1.5 0 0 1 3 0V10m0-1V5.5a1.5 1.5 0 0 1 3 0V10m0-.5V6.5a1.5 1.5 0 0 1 3 0V12" />
      <path d="M7 11v2a5 5 0 0 0 5 5h1a4 4 0 0 0 4-4v-2" />
    </>
  ),
};

/* The permanent medal layer: four hexes in the middle of the same map. */
const MEDAL_AT: Record<MedalId, { q: number; r: number }> = {
  memory: { q: 0, r: -1 },
  night: { q: 1, r: -1 },
  autovent: { q: 0, r: 0 },
  tape: { q: 1, r: 0 },
};
const MEDAL_GLYPH: Record<MedalId, ReactNode> = {
  memory: (
    <>
      <path d="M5 12a7 7 0 1 1 3 5.7" />
      <path d="M5 12H2.5M5 12l2-2.2M12 8v4l3 2" />
    </>
  ),
  night: <path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z" />,
  autovent: (
    <>
      <path d="M4 17a8 8 0 1 1 16 0" />
      <path d="M12 17l4-6M7 21h10" />
    </>
  ),
  tape: (
    <>
      <rect x="3.5" y="6" width="17" height="12" rx="2" />
      <circle cx="8.5" cy="12" r="2" />
      <circle cx="15.5" cy="12" r="2" />
    </>
  ),
};
const MEDAL_SHORT: Record<MedalId, string> = { memory: 'Memory', night: 'Night', autovent: 'Auto-Vent', tape: 'Scouting' };

const KIND_LABEL = { root: 'You', gear: 'Gear', tech: 'Technique', repeat: 'Gear · repeatable' } as const;
const STATE_LABEL: Record<NodeState, string> = { owned: 'owned', available: 'available', locked: 'locked', hidden: 'hidden' };
const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

type Props = {
  s: State;
  lifter: string;
  onBuy: (id: NodeId) => void;
  onBuyMedal: (id: MedalId) => void;
  onClose: () => void;
};

export function SkillTree({ s, lifter, onBuy, onBuyMedal, onClose }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [hover, setHover] = useState<NodeId | null>(null);
  /** The last hex focused, clicked or tapped; hover shows over it. */
  const [pick, setPick] = useState<NodeId | null>(null);
  const [layer, setLayer] = useState<'main' | 'medals'>('main');
  const [mpick, setMpick] = useState<MedalId>('memory');
  const lastPtr = useRef('mouse');
  /** The hex shown in the card when this touch started: a second tap on it buys. */
  const armed = useRef<string | null>(null);
  const els = useRef(new Map<NodeId, HTMLButtonElement>());

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const states = Object.fromEntries(TREE.map((n) => [n.id, nodeState(s, n.id)])) as Record<NodeId, NodeState>;
  const visible = TREE.filter((n) => states[n.id] !== 'hidden');

  /* Reveal: hexes that just came out of hiding fade and scale in, one after
     another; a node just bought gives a small pop. */
  const prev = useRef(states);
  useLayoutEffect(() => {
    const was = prev.current;
    prev.current = states;
    const calm = reduced();
    let k = 0;
    for (const n of TREE) {
      const el = els.current.get(n.id);
      if (!el || was[n.id] === states[n.id]) continue;
      if (was[n.id] === 'hidden') {
        el.animate(calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'scale(0.55)' }, { opacity: 1, transform: 'none' }], {
          duration: 360,
          delay: 120 + 90 * k++,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'backwards',
        });
      } else if (states[n.id] === 'owned' && !calm) {
        el.animate([{ transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
      } else if (states[n.id] === 'available') {
        el.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 300, delay: 120 + 90 * k++, fill: 'backwards' });
      }
    }
  });

  /* Open on the cheapest thing you can buy, else the cheapest available. */
  const ranked = visible.filter((n) => states[n.id] === 'available').sort((a, b) => nodeInfo(s, a.id).cost - nodeInfo(s, b.id).cost);
  const fallback = (ranked.find((n) => canBuy(s, n.id)) ?? ranked[0])?.id ?? 'lifter';
  const shown = [hover, pick].find((id): id is NodeId => id !== null && states[id] !== 'hidden') ?? fallback;
  const info = nodeInfo(s, shown);

  /* Move focus into the map when it opens. */
  useEffect(() => {
    els.current.get(fallback)?.focus({ preventScroll: true });
    // Only on open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* The phone sheet is short: there the map fits the width (so labels stay
     legible) and scrolls up and down; elsewhere it fits the box. */
  /* Once the map has its real size, scroll that hex into view (the phone
     sheet's map scrolls). Only the map's own box scrolls. */
  const scrolled = useRef(false);
  useLayoutEffect(() => {
    if (scrolled.current || !size.w) return;
    scrolled.current = true;
    const el = els.current.get(pick ?? fallback);
    const b = box.current;
    const map = el?.offsetParent as HTMLElement | null;
    if (!el || !b || !map) return;
    b.scrollTop = map.offsetTop + el.offsetTop + el.offsetHeight / 2 - b.clientHeight / 2;
    b.scrollLeft = map.offsetLeft + el.offsetLeft + el.offsetWidth / 2 - b.clientWidth / 2;
    // Once, when the box is first measured.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.w]);

  const S = Math.max(S_MIN, Math.min(S_MAX, size.w / W_U, size.w < NARROW ? Infinity : size.h / H_U));
  const px = (q: number, r: number) => {
    const p = at(q, r);
    return { x: (p.x - X0) * S, y: (p.y - Y0) * S };
  };
  const mapW = W_U * S;
  const mapH = H_U * S;

  const activate = (id: NodeId) => {
    const touch = lastPtr.current === 'touch' || lastPtr.current === 'pen';
    const again = armed.current === id;
    armed.current = null;
    setPick(id);
    if ((!touch || again) && canBuy(s, id)) onBuy(id);
  };

  const onArrow = (e: KeyboardEvent) => {
    const dirs: Record<string, [number, number]> = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const d = dirs[e.key];
    const from = (e.target as HTMLElement).dataset.node as NodeId | undefined;
    if (!d || !from) return;
    e.preventDefault();
    const a = treeNode(from);
    const pa = at(a.q, a.r);
    let best: { id: NodeId; score: number } | null = null;
    for (const n of visible) {
      if (n.id === from) continue;
      const p = at(n.q, n.r);
      const vx = p.x - pa.x;
      const vy = p.y - pa.y;
      const len = Math.hypot(vx, vy);
      const cos = (vx * d[0] + vy * d[1]) / len;
      if (cos < 0.4) continue;
      const score = len * (2 - cos);
      if (!best || score < best.score) best = { id: n.id, score };
    }
    if (best) els.current.get(best.id)?.focus();
  };

  const ready = TREE.filter((n) => canBuy(s, n.id)).length;
  const isMedals = layer === 'medals';
  const medal = MEDAL_PERKS.find((m) => m.id === mpick) ?? MEDAL_PERKS[0];
  const medalOwned = s.mperks.includes(medal.id);
  const medalCan = canBuyMedalPerk(s, medal.id);

  return (
    <section className={`wk-drawer wk-tree${isMedals ? ' is-medals' : ''}`} id="wk-tree" aria-label="Skill tree">
      <header className="wk-flyout-head wk-tree-head">
        <div className="wk-tree-title">
          <h2>Skill Tree</h2>
          <button type="button" className="wk-tree-pill" aria-pressed={isMedals} onClick={() => setLayer(isMedals ? 'main' : 'medals')}>
            Medals
          </button>
          <p className={`wk-tree-sub${isMedals ? '' : ' wk-tree-legend'}`}>
            {isMedals ? (
              <>
                <span>
                  <b className="wk-tree-gains">{medalsLeft(s)}</b> medals to spend
                </span>
                <span>Permanent: kept through every meet. Spending never lowers your +10% each.</span>
              </>
            ) : (
              <>
                <span>
                  <b className="wk-tree-gains">{fmt(s.gains)}</b> Gains
                </span>
                <span className="wk-key is-gear">Gear</span>
                <span className="wk-key is-tech">Technique</span>
                <span>{ready > 0 ? `${ready} ready` : 'Earn Gains to buy the next'}</span>
              </>
            )}
          </p>
        </div>
        <button type="button" className="wk-close" aria-label="Close the skill tree" onClick={onClose}>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </header>

      <div className="wk-tree-body">
        <div className="wk-tree-box" ref={box}>
          <div className="wk-tree-map" style={{ width: mapW, height: mapH }} onKeyDown={isMedals ? undefined : onArrow} onPointerLeave={() => setHover(null)}>
            <svg className="wk-tree-grid" width={mapW} height={mapH} aria-hidden="true" focusable="false">
              {CELLS.map((c) => {
                const p = px(c.q, c.r);
                return <polygon key={`${c.q},${c.r}`} className="wk-cell" points={hexPoints(p.x, p.y, S * K)} />;
              })}
              {(isMedals ? [] : visible).flatMap((n) =>
                n.requires
                  .filter((r) => states[r] !== 'hidden')
                  .map((r) => {
                    const a = px(treeNode(r).q, treeNode(r).r);
                    const b = px(n.q, n.r);
                    const st = states[n.id];
                    const cls = states[r] === 'owned' && st === 'owned' ? 'is-lit' : states[r] === 'owned' && st === 'available' ? 'is-open' : 'is-fog';
                    return <line key={`${r}-${n.id}`} className={`wk-link ${cls} is-${n.kind}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />;
                  }),
              )}
            </svg>

            {isMedals &&
              MEDAL_PERKS.map((m) => {
                const p = px(MEDAL_AT[m.id].q, MEDAL_AT[m.id].r);
                const w = 2 * S * K;
                const h = SQ3 * S * K;
                const owned = s.mperks.includes(m.id);
                const afford = canBuyMedalPerk(s, m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    data-medal={m.id}
                    className={`wk-hex is-medalnode is-${owned ? 'owned' : 'available'}${afford ? ' is-afford' : ''}${mpick === m.id ? ' is-shown' : ''}`}
                    style={{ left: p.x - w / 2, top: p.y - h / 2, width: w, height: h, ['--hs' as string]: `${S}px` }}
                    aria-label={`${m.name}, permanent, ${owned ? 'owned' : `${m.cost} medals${afford ? ', can buy' : ''}`}`}
                    aria-describedby={mpick === m.id ? 'wk-tree-card' : undefined}
                    onPointerDown={(e) => {
                      lastPtr.current = e.pointerType;
                      armed.current = mpick === m.id ? m.id : null;
                    }}
                    onPointerEnter={(e) => e.pointerType === 'mouse' && setMpick(m.id)}
                    onFocus={() => setMpick(m.id)}
                    onClick={(e) => {
                      if (e.detail === 0) lastPtr.current = 'keyboard';
                      const touch = lastPtr.current === 'touch' || lastPtr.current === 'pen';
                      const again = armed.current === m.id;
                      armed.current = null;
                      setMpick(m.id);
                      if ((!touch || again) && afford) onBuyMedal(m.id);
                    }}
                  >
                    <svg className="wk-hex-shape" viewBox="-1 -0.866 2 1.732" aria-hidden="true" focusable="false">
                      <polygon points={hexPoints(0, 0, 0.97)} />
                      <polygon className="wk-hex-ring" points={hexPoints(0, 0, 0.85)} />
                    </svg>
                    <span className="wk-hex-in" aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        {MEDAL_GLYPH[m.id]}
                      </svg>
                      <span className="wk-hex-name">{MEDAL_SHORT[m.id]}</span>
                      {!owned && <span className="wk-hex-cost">{m.cost}</span>}
                    </span>
                  </button>
                );
              })}

            {(isMedals ? [] : visible).map((n) => {
              const st = states[n.id];
              const p = px(n.q, n.r);
              const w = 2 * S * K;
              const h = SQ3 * S * K;
              const ni = nodeInfo(s, n.id);
              const afford = canBuy(s, n.id);
              const fog = st === 'locked';
              const level = n.kind === 'repeat' && ni.name !== 'Plates' ? ni.name.replace('Plates ', '') : null;
              const label =
                n.kind === 'root'
                  ? `Lifter: rep base and multipliers`
                  : `${ni.name}, ${KIND_LABEL[n.kind].toLowerCase()}, ${STATE_LABEL[st]}${st === 'available' ? `, ${fmt(ni.cost)} Gains${afford ? ', can buy' : ''}` : ''}${fog && ni.need ? `. ${ni.need}` : ''}`;
              return (
                <button
                  key={n.id}
                  ref={(el) => {
                    if (el) els.current.set(n.id, el);
                    else els.current.delete(n.id);
                  }}
                  type="button"
                  data-node={n.id}
                  className={`wk-hex is-${n.kind} is-${st}${afford ? ' is-afford' : ''}${shown === n.id ? ' is-shown' : ''}`}
                  style={{ left: p.x - w / 2, top: p.y - h / 2, width: w, height: h, ['--hs' as string]: `${S}px` }}
                  aria-label={label}
                  aria-describedby={shown === n.id ? 'wk-tree-card' : undefined}
                  onPointerDown={(e) => {
                    lastPtr.current = e.pointerType;
                    armed.current = shown === n.id ? n.id : null;
                    if (e.pointerType !== 'mouse') setHover(null);
                  }}
                  onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(n.id)}
                  onFocus={() => setPick(n.id)}
                  onClick={(e) => {
                    /* A keyboard click has no pointer: treat it as a mouse. */
                    if (e.detail === 0) lastPtr.current = 'keyboard';
                    activate(n.id);
                  }}
                >
                  <svg className="wk-hex-shape" viewBox="-1 -0.866 2 1.732" aria-hidden="true" focusable="false">
                    <polygon points={hexPoints(0, 0, 0.97)} />
                    <polygon className="wk-hex-ring" points={hexPoints(0, 0, 0.85)} />
                  </svg>
                  {n.kind === 'root' ? (
                    <img className="wk-hex-lifter" src={lifter} alt="" draggable={false} />
                  ) : fog ? (
                    <span className="wk-hex-q" aria-hidden="true">
                      ?
                    </span>
                  ) : (
                    <span className="wk-hex-in" aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        {GLYPH[n.id]}
                      </svg>
                      <span className="wk-hex-name">{SHORT[n.id]}{level ? ` ${level}` : ''}</span>
                      {st === 'available' && <span className="wk-hex-cost">{fmt(ni.cost)}</span>}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {isMedals ? (
          <div className="wk-tree-card is-medal" id="wk-tree-card">
            <p className="wk-tree-kind">Permanent{medalOwned ? ' · owned' : ''}</p>
            <h3 className="wk-tree-name">{medal.name}</h3>
            <p className="wk-tree-line">{medal.effect}</p>
            <ul className="wk-tree-stats">
              <li>{medal.effect}</li>
              <li>Stays through every meet. Your medals still give +10% each.</li>
            </ul>
            {!medalOwned && (
              <div className="wk-tree-buy">
                <span className="wk-tree-cost">
                  {medal.cost} <small>medals</small>
                </span>
                <button
                  type="button"
                  className={`btn btn-solid wk-buy${medalCan ? '' : ' is-short'}`}
                  aria-disabled={!medalCan}
                  onClick={() => medalCan && onBuyMedal(medal.id)}
                >
                  {medalCan ? (
                    <>
                      <span className="wk-buy-cost">{medal.cost}</span>
                      <span>Buy</span>
                      <span className="wk-buy-name">{medal.name}</span>
                    </>
                  ) : (
                    `${medal.cost - medalsLeft(s)} more medal${medal.cost - medalsLeft(s) === 1 ? '' : 's'}`
                  )}
                </button>
              </div>
            )}
          </div>
        ) : (
        <div className={`wk-tree-card is-${info.kind} is-${info.state}`} id="wk-tree-card">
          <p className="wk-tree-kind">
            {KIND_LABEL[info.kind]}
            {info.state === 'owned' && info.kind !== 'root' ? ' · owned' : ''}
            {info.state === 'locked' ? ' · locked' : ''}
          </p>
          <h3 className="wk-tree-name">{info.name}</h3>
          {/* Phones: one line under the name, beside the Buy button. */}
          <p className="wk-tree-line">{info.state === 'locked' && info.need ? info.need : info.lines.join(' · ')}</p>
          <ul className="wk-tree-stats">
            {info.lines.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
          {info.need && <p className="wk-tree-need">{info.need}</p>}
          {info.state === 'available' && (
            <div className="wk-tree-buy">
              <span className="wk-tree-cost">
                {fmt(info.cost)} <small>Gains</small>
              </span>
              <button
                type="button"
                className={`btn btn-solid wk-buy${canBuy(s, info.id) ? '' : ' is-short'}`}
                aria-disabled={!canBuy(s, info.id)}
                onClick={() => canBuy(s, info.id) && onBuy(info.id)}
              >
                {canBuy(s, info.id) ? (
                  <>
                    <span className="wk-buy-cost">{fmt(info.cost)}</span>
                    <span>Buy</span>
                    <span className="wk-buy-name">{info.name}</span>
                  </>
                ) : (
                  `${fmt(info.cost - s.gains)} more`
                )}
              </button>
            </div>
          )}
        </div>
        )}
      </div>
    </section>
  );
}
