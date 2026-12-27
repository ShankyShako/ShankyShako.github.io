import type { State } from './engine';
import { RIVALS } from './battle';
import { bootsSrc, LOOKS, skinLook } from './rivalArt';

/* The locker standing in the gym (LockerProp) and what's inside it (Locker):
   every pair in the game on metal shelves. The ones not won yet are black
   shapes with the meet that has them. Putting a pair on wears that rival's
   whole look (rivalArt.ts). */

/** Where the boots sit in their full-size layer (540 x 441): cropped square. */
const CROP = '162 153 134 134';

export function Boots({ name, x, y, size }: { name: string; x?: number; y?: number; size?: number }) {
  return (
    <svg className="wk-shoes" x={x} y={y} width={size} height={size} viewBox={CROP} aria-hidden="true" focusable="false">
      <image href={bootsSrc(name)} width="540" height="441" />
    </svg>
  );
}

const wearing = (s: State) => (skinLook(s) ? s.skin : undefined);

/** The metal locker, drawn like the rest of the gym: flat fills, one ink line.
    The open cubby shows the pair won last. On narrow scenes it is out of the
    picture and a small one hangs top left (workout.css). */
export function LockerProp({ s, open, onOpen }: { s: State; open: boolean; onOpen: () => void }) {
  const won = (s.skins ?? []).filter((n) => LOOKS[n]?.boots);
  const last = won[won.length - 1];
  return (
    <button
      type="button"
      className="wk-lockerprop"
      aria-label={`Locker: ${won.length} of ${RIVALS.length} pairs of shoes won`}
      aria-expanded={open}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={onOpen}
    >
      <svg viewBox="0 0 132 270" aria-hidden="true" focusable="false">
        <g stroke="#4c463f" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
          <path d="M16 254h14v13H16zM102 254h14v13h-14z" fill="#5f6b70" />
          <rect x="4" y="4" width="124" height="252" rx="3" fill="#8fa3a8" />
          <rect x="13" y="13" width="106" height="140" rx="2" fill="#a9bbbe" />
          <path d="M36 58h60M36 68h60M36 78h60" fill="none" />
          <path d="M104 98v22" strokeWidth="6" />
          <rect x="13" y="162" width="106" height="85" rx="2" fill="#66757b" />
        </g>
        <rect x="26" y="24" width="80" height="22" rx="1" fill="#f3ecdd" />
        <text x="66" y="41" textAnchor="middle" className="wk-lockerprop-tape">LOCKER</text>
        {last ? <Boots name={LOOKS[last].boots!} x={26} y={165} size={80} /> : <Boots name="chad" x={26} y={165} size={80} />}
      </svg>
    </button>
  );
}

/** The next meet that has this rival, counted from 1. */
const nextMeet = (i: number, meet: number) => i + 1 + RIVALS.length * Math.max(0, Math.ceil((meet - i) / RIVALS.length));

export function Locker({ s, onPick }: { s: State; onPick: (skin: string | undefined) => void }) {
  const won = new Set(s.skins ?? []);
  const on = wearing(s);
  return (
    <>
      <p className="wk-panel-lead">Beat a rival and his shoes go on the shelf. Put on a pair and CHAD wears his colours too.</p>
      <ul className="wk-shelves">
        {[undefined, ...RIVALS].map((r, i) => {
          const name = r?.name;
          const boots = name ? LOOKS[name].boots! : 'chad';
          const mine = !name || won.has(name);
          return (
            <li key={name ?? 'CHAD'}>
              {mine ? (
                <button type="button" className="wk-shelf" aria-pressed={on === name} aria-label={`${name ?? 'CHAD'}'s shoes`} onClick={() => onPick(name)}>
                  <Boots name={boots} />
                  <span>{name ?? 'CHAD'}</span>
                </button>
              ) : (
                <div className="wk-shelf is-dark">
                  <Boots name={boots} />
                  <span>Meet {nextMeet(i - 1, s.meet)}</span>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
