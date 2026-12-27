/* Rival looks: the owner's lifter drawings with per-part tints, each rival's
   own boots, and DAD's hair. Skin and bench are never tinted.

   Layers (src/games/workout/art/parts/, made by assets-src/games/tools/
   workout_parts.py and workout_hair.py from the source PNGs):
     <stage>-<frame>-shirt / -shorts   grey shading of the shirt and shorts
     <s?><stage>-<frame>-plates        grey shading of the bar and plates
     boot-patch                        the bench under CHAD's boots, boots painted out
     <stage>-<frame>-hair              DAD's white tuft
   A tint multiplies a shading layer, so the part's main tone becomes the tint
   and the rim, bar and outlines keep their shading.

   Boots (art/boots/<name>.webp): Gemini (Nano Banana) edits of CHAD's
   Timberland cut-out, at the owner's request, cut out and aligned to it;
   MAD CHAD's are CHAD's own cut-out recoloured red and black.

   A rival you beat at a meet unlocks his look (tints + boots) for CHAD in
   the Locker; the save keeps it in the optional `skins` / `skin` fields. */

import type { Body, State } from './engine';
import { bodyStage, hasGold } from './engine';
import type { Rival } from './battle';

export type Look = {
  shirt?: string;
  shorts?: string;
  plates?: string;
  /** File name in art/boots/. */
  boots?: string;
  hair?: boolean;
  /** Painted over the Strong drawing (parts/<name>-<frame>-armour and -emblem,
      made by workout_armour.py): the rival is always Strong in it. CHAD never wears it. */
  armour?: string;
};

export const LOOKS: Record<string, Look> = {
  'SAD TAD': { shirt: '#a7b3c4', shorts: '#7b8494', plates: '#9fb3cf', boots: 'sadtad' },
  DAD: { shirt: '#8db4dc', shorts: '#c2a878', boots: 'dad', hair: true },
  BRAD: { shirt: '#ff8a2a', shorts: '#26262c', plates: '#ff9a3c', boots: 'brad' },
  THAD: { shirt: '#26262c', shorts: '#e0b520', boots: 'thad' },
  PRATT: { shirt: '#4f7a3a', shorts: '#5a5f2c', plates: '#3f9a52', boots: 'pratt' },
  VLAD: { shirt: '#7440c4', shorts: '#2a2a30', boots: 'vlad' },
  /* The twin wears CHAD's own boot cut-out, recoloured (workout_twinboots.py). */
  'MAD CHAD': { shirt: '#c0242a', shorts: '#1c1c20', plates: '#b5262c', boots: 'madchad' },
  'NOT AN AD': { shirt: '#f4f1ee', shorts: '#e8407f', plates: '#ff7ab0', boots: 'notanad' },
  STEPDAD: { shirt: '#2f8f8a', shorts: '#6b5844', boots: 'stepdad' },
  NOMAD: { shirt: '#d9b98a', shorts: '#8a4a34', plates: '#c9a26a', boots: 'nomad' },
  GRAD: { shirt: '#232b58', shorts: '#232b58', boots: 'grad' },
  GLAD: { shirt: '#ffd21f', shorts: '#ff8a2a', plates: '#ffd84a', boots: 'glad' },
  /* Under the armour: a cream undershirt and grey hose. */
  GALAHAD: { shirt: '#e4dcc8', shorts: '#868b94', boots: 'galahad', armour: 'galahad' },
  'GENGHIS KHAD': { shirt: '#9e3426', shorts: '#5c3c24', boots: 'genghis', armour: 'genghis' },
  /* A poncho's worth of dusty brown over black. */
  'THE BAD': { shirt: '#7a5233', shorts: '#2b2826', plates: '#8c6a44', boots: 'bad' },
};

const ART = import.meta.glob('./art/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
const PARTS = import.meta.glob('./art/parts/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
const BOOTS = import.meta.glob('./art/boots/*.webp', { eager: true, import: 'default' }) as Record<string, string>;

export const baseSrc = (stage: Body, gold: boolean, frame: 1 | 2) => ART[`./art/${gold ? 's' : ''}${stage}-${frame}.webp`];
export const partSrc = (name: string) => PARTS[`./art/parts/${name}.webp`];
export const bootsSrc = (name: string) => BOOTS[`./art/boots/${name}.webp`];

/** The body a rival shows: his own stage, or CHAD's current one for the twin. */
export function rivalBody(r: Rival, s: State): { stage: Body; gold: boolean } {
  return r.body === 'twin' ? { stage: bodyStage(s), gold: hasGold(s) } : { stage: r.body, gold: !!r.gold };
}

/** The look CHAD wears: an unlocked rival's tints and boots, never the hair. */
export function skinLook(s: State): Look | null {
  const name = s.skin;
  if (!name || !s.skins?.includes(name) || !LOOKS[name]) return null;
  return { ...LOOKS[name], hair: false, armour: undefined };
}

/** After a win: his look goes in the Locker (no-op if it's already there). */
export function unlockSkin(s: State, name: string): State {
  if (!LOOKS[name] || s.skins?.includes(name)) return s;
  return { ...s, skins: [...(s.skins ?? []), name] };
}
