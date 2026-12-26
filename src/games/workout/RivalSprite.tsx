import { useId } from 'react';
import type { CSSProperties } from 'react';
import type { Body, State } from './engine';
import { bodyStage, hasGold } from './engine';
import type { Rival } from './battle';
import type { Look } from './rivalArt';
import { baseSrc, bootsSrc, LOOKS, partSrc, rivalBody, skinLook } from './rivalArt';

const W = 540;
const H = 441;
const PARTS = ['shirt', 'shorts', 'plates'] as const;

/* A tint as a colour matrix: each channel of the grey shading layer is
   multiplied by the tint's, so the part's main tone becomes the tint. */
export function matrix(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => (c / 255).toFixed(3));
  return `${r} 0 0 0 0 0 ${g} 0 0 0 0 0 ${b} 0 0 0 0 0 1 0`;
}

type ArtProps = {
  stage: Body;
  gold: boolean;
  frame: 1 | 2;
  look: Look;
  mirror?: boolean;
  className?: string;
  style?: CSSProperties;
};

/** One lifter drawing as stacked layers: the sprite (skin and bench as
    drawn), the bench patch under new boots, the hair, the tinted shirt,
    shorts and plates, and the boots on top. Layers: rivalArt.ts. */
export function LifterArt({ stage, gold, frame, look, mirror, className, style }: ArtProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const boots = look.boots ? bootsSrc(look.boots) : undefined;
  const hair = look.hair ? partSrc(`${stage}-${frame}-hair`) : undefined;
  const layer = (part: (typeof PARTS)[number]) => partSrc(`${part === 'plates' && gold ? 's' : ''}${stage}-${frame}-${part}`);
  return (
    <svg
      className={`wk-look${className ? ` ${className}` : ''}`}
      style={style}
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMax meet"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        {boots && (
          /* CHAD's boots stick out past the bench: cut them off the sprite there. */
          <mask id={`${uid}-cut`} maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
            <rect width={W} height={H} fill="#fff" />
            <image href={partSrc('boot-cut')} width={W} height={H} />
          </mask>
        )}
        {PARTS.map((p) =>
          look[p] ? (
            <filter key={p} id={`${uid}-${p}`} colorInterpolationFilters="sRGB" x="0" y="0" width="1" height="1">
              <feColorMatrix type="matrix" values={matrix(look[p]!)} />
            </filter>
          ) : null,
        )}
      </defs>
      <g transform={mirror ? `matrix(-1 0 0 1 ${W} 0)` : undefined}>
        <image href={baseSrc(stage, gold, frame)} width={W} height={H} mask={boots ? `url(#${uid}-cut)` : undefined} />
        {boots && <image href={partSrc('boot-patch')} width={W} height={H} />}
        {hair && <image href={hair} width={W} height={H} />}
        {PARTS.map((p) => (look[p] ? <image key={p} href={layer(p)} width={W} height={H} filter={`url(#${uid}-${p})`} /> : null))}
        {boots && <image href={boots} width={W} height={H} />}
      </g>
    </svg>
  );
}

/** The meet's rival: his body stage, his look, mirrored. His glow (the only
    filter over the whole sprite) is in workout.css, in his --bt-ink.
    Frame 2 is the bar lowered to his chest. */
export function RivalSprite({ rival, s, frame = 1, className }: { rival: Rival; s: State; frame?: 1 | 2; className?: string }) {
  const { stage, gold } = rivalBody(rival, s);
  return (
    <LifterArt
      stage={stage}
      gold={gold}
      frame={frame}
      look={LOOKS[rival.name] ?? {}}
      mirror
      className={`is-rival${className ? ` ${className}` : ''}`}
    />
  );
}

/** CHAD himself, in the look picked in the Locker (or as drawn). */
export function ChadSprite({ s, frame, className }: { s: State; frame: 1 | 2; className?: string }) {
  return <LifterArt stage={bodyStage(s)} gold={hasGold(s)} frame={frame} look={skinLook(s) ?? {}} className={className} />;
}

/** The Locker: looks of the rivals CHAD has beaten. One tap equips one. */
export function Locker({ s, onPick }: { s: State; onPick: (skin: string | undefined) => void }) {
  const owned = (s.skins ?? []).filter((n) => LOOKS[n]);
  const current = skinLook(s) ? s.skin : undefined;
  return (
    <section className="wk-locker" aria-label="Locker">
      <p className="wk-locker-title">Locker</p>
      {owned.length === 0 ? (
        <p className="wk-locker-note">Beat a rival at a meet to take his look.</p>
      ) : (
        <div className="wk-locker-list">
          {[undefined, ...owned].map((name) => {
            const boots = name ? LOOKS[name].boots : undefined;
            const on = current === name;
            return (
              <button key={name ?? 'CHAD'} type="button" className={`wk-locker-item${on ? ' is-on' : ''}`} aria-pressed={on} onClick={() => onPick(name)}>
                <span className="wk-locker-swatch" aria-hidden="true" style={{ background: name ? LOOKS[name].shirt : '#6570de' }}>
                  {boots && <img src={bootsSrc(boots)} alt="" draggable={false} />}
                </span>
                {name ?? 'CHAD'}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
