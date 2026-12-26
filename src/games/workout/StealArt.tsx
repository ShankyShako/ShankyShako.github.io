import { useEffect, useId, useState } from 'react';
import type { State } from './engine';
import type { Rival } from './battle';
import { LOOKS, rivalBody } from './rivalArt';
import { matrix } from './RivalSprite';

/* The picture after a won meet: CHAD takes the beaten rival's shoes, or has a
   protein shake over him. The owner's drawing in layers (art/steal/, made by
   assets-src/games/workout/shoe/src/steal_layers.py), with the rival's body,
   colours and shoes as in the battle. Head and item are plain random. */

const W = 1040;
const H = 720;
const ART = import.meta.glob('./art/steal/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
const src = (name: string) => ART[`./art/steal/${name}.webp`];

const HEADS = ['yellow', 'yellow-flat-top', 'giga', 'giga-flat-top'] as const;
const ITEMS = ['shake', 'one-shoe', 'two-shoes'] as const;
export type Steal = { head: (typeof HEADS)[number]; item: (typeof ITEMS)[number] };

const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];
const rollSteal = (): Steal => ({ head: pick(HEADS), item: pick(ITEMS) });

type Layer = { name: string; tint?: string };

/** Back to front. */
function layersFor(rival: Rival, s: State, { head, item }: Steal): Layer[] {
  const look = LOOKS[rival.name] ?? {};
  const { stage, gold } = rivalBody(rival, s);
  /* The twin of a robot CHAD: there is no crying robot. */
  const body = stage === 'weakling' || stage === 'normal' ? stage : 'strong';
  const shoe = look.boots ?? 'brad';
  const giga = head.startsWith('giga');
  return [
    { name: 'back' },
    !look.plates && gold ? { name: 'weight-gold' } : { name: 'weight', tint: look.plates ?? '#a2a2aa' },
    { name: `body-${body}` },
    { name: 'shorts', tint: look.shorts },
    { name: look.hair ? 'cry-dad' : body === 'strong' ? 'cry-strong' : 'cry' },
    { name: 'shirt', tint: look.shirt },
    ...(item === 'shake' ? [] : [{ name: `${shoe}-high` }]),
    ...(item === 'two-shoes' ? [{ name: `${shoe}-low` }] : []),
    /* The drawn heads go under his collar, the photo ones over it. */
    ...(giga ? [] : [{ name: `head-${head}` }]),
    { name: 'chad' },
    ...(item === 'shake' ? [{ name: 'shake' }] : []),
    ...(giga ? [{ name: `head-${head}` }] : []),
    { name: 'boots' },
  ];
}

const altFor = (foe: string, item: Steal['item']) =>
  item === 'shake'
    ? `CHAD kneels with a protein shake in a wine glass while ${foe} lies barefoot on the bench, crying.`
    : `CHAD kneels and holds up ${item === 'one-shoe' ? `${foe}'s shoe` : `both of ${foe}'s shoes`} while ${foe} lies barefoot on the bench, crying.`;

/** One roll per meet, with its layers loaded ahead so the picture appears whole. */
export function useSteal(rival: Rival, s: State, on: boolean): Steal {
  const [steal] = useState(rollSteal);
  useEffect(() => {
    if (on) for (const l of layersFor(rival, s, steal)) new Image().src = src(l.name);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on]);
  return steal;
}

export function StealArt({ rival, s, steal }: { rival: Rival; s: State; steal: Steal }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const layers = layersFor(rival, s, steal);
  return (
    <svg className="wk-steal" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={altFor(rival.name, steal.item)}>
      <defs>
        {layers.map((l) =>
          l.tint ? (
            <filter key={l.name} id={`${uid}-${l.name}`} colorInterpolationFilters="sRGB" x="0" y="0" width="1" height="1">
              <feColorMatrix type="matrix" values={matrix(l.tint)} />
            </filter>
          ) : null,
        )}
      </defs>
      {layers.map((l) => (
        <image key={l.name} href={src(l.name)} width={W} height={H} filter={l.tint ? `url(#${uid}-${l.name})` : undefined} />
      ))}
    </svg>
  );
}
