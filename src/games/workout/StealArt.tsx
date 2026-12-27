import { useEffect, useId, useState } from 'react';
import type { State } from './engine';
import { bodyStage } from './engine';
import type { Rival } from './battle';
import { LOOKS, rivalBody, skinLook } from './rivalArt';
import { matrix } from './RivalSprite';

/* The picture after a won meet: CHAD takes the beaten rival's shoes, or has a
   protein shake over him. The owner's drawing in layers (art/steal/, made by
   assets-src/games/workout/shoe/src/steal_layers.py), with the rival's body,
   colours and shoes as in the battle. CHAD wears the pair picked in the Locker,
   and what he isn't holding is still on the rival's feet. Head and item are
   plain random.
   After a lost meet the roles swap: the rival kneels there in his own colours
   and shoes with CHAD's pair, and CHAD cries on the bench in what he had on.
   Only clothes and shoes change, and DAD's hair is white; both heads stay
   the owner's. */

const W = 1040;
const H = 720;
const ART = import.meta.glob('./art/steal/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
const src = (name: string) => ART[`./art/steal/${name}.webp`];

const HEADS = ['yellow-flat-top', 'giga-flat-top'] as const;
const ITEMS = ['shake', 'one-shoe', 'two-shoes'] as const;
export type Steal = { head: (typeof HEADS)[number]; item: (typeof ITEMS)[number] };

const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];
const rollSteal = (): Steal => ({ head: pick(HEADS), item: pick(ITEMS) });

/** `at`: x, y and width of a small sprite; the rest cover the whole picture. */
type Layer = { name: string; tint?: string; at?: readonly [number, number, number] };

/** Where a shoe sits on his far and near foot (printed by steal_layers.py). */
const ON = {
  weakling: { far: [463.4, 264.6, 101.2], near: [487.4, 291.8, 101.2] },
  normal: { far: [460.2, 267.4, 101.2], near: [484.2, 298.6, 101.2] },
  strong: { far: [460.2, 267.0, 101.2], near: [488.2, 308.6, 101.2] },
} as const;

/** CHAD's own shirt and shorts, as drawn. */
const CHAD_LOOK = { shirt: '#6570de', shorts: '#081062' };

/** The lost meet, back to front. */
function lossLayers(rival: Rival, s: State, head: Steal['head']): Layer[] {
  const look = LOOKS[rival.skin ?? rival.name] ?? {};
  const mine = skinLook(s);
  const stage = bodyStage(s);
  const body = stage === 'weakling' || stage === 'normal' ? stage : 'strong';
  const shoe = look.boots ?? 'brad';
  const taken = mine?.boots ?? 'chad';
  const giga = head.startsWith('giga');
  const own = { name: `head-${head}${look.hair ? '-white' : ''}` };
  return [
    { name: 'back' },
    !look.plates && rivalBody(rival, s).gold ? { name: 'weight-gold' } : { name: 'weight', tint: look.plates ?? '#a2a2aa' },
    { name: `body-${body}` },
    { name: `far-${body}` },
    { name: `near-${body}` },
    { name: 'shorts', tint: mine?.shorts ?? CHAD_LOOK.shorts },
    { name: body === 'strong' ? 'cry-strong' : 'cry' },
    { name: 'shirt', tint: mine?.shirt ?? CHAD_LOOK.shirt },
    { name: `${taken}-high` },
    { name: `${taken}-low` },
    ...(giga ? [] : [own]),
    ...(shoe === 'brad' || shoe === 'dad' ? [{ name: 'socks' }] : []),
    { name: 'chad' },
    { name: 'jacket', tint: look.shirt },
    { name: 'trousers', tint: look.shorts },
    { name: 'shine' },
    ...(giga ? [own] : []),
    { name: `wear-${shoe}` },
  ];
}

/** The won meet, back to front. */
function layersFor(rival: Rival, s: State, { head, item }: Steal): Layer[] {
  const look = LOOKS[rival.skin ?? rival.name] ?? {};
  const { stage, gold } = rivalBody(rival, s);
  /* The twin of a robot CHAD: there is no crying robot. */
  const body = stage === 'weakling' || stage === 'normal' ? stage : 'strong';
  const shoe = look.boots ?? 'brad';
  const mine = skinLook(s)?.boots;
  const foot = (side: 'far' | 'near', shod: boolean): Layer =>
    shod ? { name: `on-${shoe}`, at: ON[body][side] } : { name: `${side}-${body}` };
  const giga = head.startsWith('giga');
  return [
    { name: 'back' },
    !look.plates && gold ? { name: 'weight-gold' } : { name: 'weight', tint: look.plates ?? '#a2a2aa' },
    { name: `body-${body}` },
    /* One shoe left: on the far foot, so the bare one is in front. */
    foot('far', item !== 'two-shoes'),
    foot('near', item === 'shake'),
    { name: 'shorts', tint: look.shorts },
    { name: look.hair ? 'cry-dad' : body === 'strong' ? 'cry-strong' : 'cry' },
    { name: 'shirt', tint: look.shirt },
    ...(item === 'shake' ? [] : [{ name: `${shoe}-high` }]),
    ...(item === 'two-shoes' ? [{ name: `${shoe}-low` }] : []),
    /* The drawn heads go under his collar, the photo ones over it. */
    ...(giga ? [] : [{ name: `head-${head}` }]),
    ...(mine === 'brad' || mine === 'dad' ? [{ name: 'socks' }] : []),
    { name: 'chad' },
    ...(item === 'shake' ? [{ name: 'shake' }] : []),
    ...(giga ? [{ name: `head-${head}` }] : []),
    { name: mine ? `wear-${mine}` : 'boots' },
  ];
}

const altFor = (foe: string, item: Steal['item']) =>
  item === 'shake'
    ? `CHAD kneels with a protein shake in a wine glass while ${foe} lies on the bench with his shoes on, crying.`
    : `CHAD kneels and holds up ${item === 'one-shoe' ? `${foe}'s shoe` : `both of ${foe}'s shoes`} while ${foe} lies ${item === 'one-shoe' ? 'with one bare foot' : 'barefoot'} on the bench, crying.`;

/** One roll per meet, with its layers loaded ahead so the picture appears whole. */
export function useSteal(rival: Rival, s: State, on: boolean): Steal {
  const [steal] = useState(rollSteal);
  useEffect(() => {
    if (on) for (const l of [...layersFor(rival, s, steal), ...lossLayers(rival, s, steal.head)]) new Image().src = src(l.name);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on]);
  return steal;
}

export function StealArt({ rival, s, steal, lost = false }: { rival: Rival; s: State; steal: Steal; lost?: boolean }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const layers = lost ? lossLayers(rival, s, steal.head) : layersFor(rival, s, steal);
  const alt = lost ? `${rival.name} kneels and holds up both of CHAD's shoes while CHAD lies barefoot on the bench, crying.` : altFor(rival.name, steal.item);
  return (
    <svg className="wk-steal" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={alt}>
      <defs>
        {layers.map((l) =>
          l.tint ? (
            <filter key={l.name} id={`${uid}-${l.name}`} colorInterpolationFilters="sRGB" x="0" y="0" width="1" height="1">
              <feColorMatrix type="matrix" values={matrix(l.tint)} />
            </filter>
          ) : null,
        )}
      </defs>
      {layers.map((l, i) => (
        <image key={i} href={src(l.name)} x={l.at?.[0]} y={l.at?.[1]} width={l.at?.[2] ?? W} height={l.at?.[2] ?? H} filter={l.tint ? `url(#${uid}-${l.name})` : undefined} />
      ))}
    </svg>
  );
}
