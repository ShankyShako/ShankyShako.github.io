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
  /** His armour has fallen off. */
  bare?: boolean;
  className?: string;
  style?: CSSProperties;
};

/** One lifter drawing as stacked layers: the sprite (skin and bench as
    drawn), the bench patch under new boots, the hair, the tinted shirt,
    shorts and plates, and the boots on top. Layers: rivalArt.ts. */
export function LifterArt({ stage, gold, frame, look, mirror, bare, className, style }: ArtProps) {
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
        {look.armour && (
          <>
            <image href={partSrc(`${look.armour}-${frame}-emblem`)} width={W} height={H} />
            <image className={`wk-armour${bare ? ' is-off' : ''}`} href={partSrc(`${look.armour}-${frame}-armour`)} width={W} height={H} />
          </>
        )}
        {boots && <image href={boots} width={W} height={H} />}
      </g>
    </svg>
  );
}

/** The meet's rival: his body stage, his look, mirrored. His glow (the only
    filter over the whole sprite) is in workout.css, in his --bt-ink.
    Frame 2 is the bar lowered to his chest. */
export function RivalSprite({ rival, s, frame = 1, bare, className }: { rival: Rival; s: State; frame?: 1 | 2; bare?: boolean; className?: string }) {
  const look = LOOKS[rival.name] ?? {};
  /* The armour is painted on the Strong drawing, whatever body a Daily gives him. */
  const { stage, gold } = look.armour ? { stage: 'strong' as const, gold: false } : rivalBody(rival, s);
  return (
    <LifterArt
      stage={stage}
      gold={gold}
      frame={frame}
      look={look}
      mirror
      bare={bare}
      className={`is-rival${className ? ` ${className}` : ''}`}
    />
  );
}

/** CHAD himself, in the look picked in the Locker (or as drawn). */
export function ChadSprite({ s, frame, className }: { s: State; frame: 1 | 2; className?: string }) {
  return <LifterArt stage={bodyStage(s)} gold={hasGold(s)} frame={frame} look={skinLook(s) ?? {}} className={className} />;
}
