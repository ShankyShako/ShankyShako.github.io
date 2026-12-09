/* The Share poster: a PNG drawn on an offscreen canvas from the save. CHAD is
   layered the same way as LifterArt in RivalSprite.tsx (base sprite, boot cut
   and patch, tinted shirt/shorts/plates, boots); skin and bench are never tinted. */

import type { State } from './engine';
import { bodyStage, hasGold, meetName } from './engine';
import { RIVALS, STIPS } from './battle';
import { getDaily, stampFor } from './dailyRival';
import { baseSrc, bootsSrc, partSrc, skinLook } from './rivalArt';

const W = 1080;
const H = 1350;
const SW = 540;
const SH = 441;

const PAPER = '#f5f1e8';
const GOLD = '#f4b400';
const BG_TOP = '#1c1513';
const BG_BOT = '#2a211e';

const TIERS = ['Local', 'County', 'State', 'Regional', 'National', 'World', 'Open'];
const LIFTS = ['Bench', 'Press', 'Bar', 'Rep'];
const NOUNS = ['Menace', 'Enjoyer', 'Goblin', 'Legend', 'Problem', 'Hazard', 'Wizard', 'Threat'];

/** Deterministic for a given save: same numbers, same title. */
export function posterTitle(s: State): string {
  const tier = TIERS[Math.min(Math.max(s.meet - 1, 0), TIERS.length - 1)];
  let h = 7;
  for (const n of [s.medals, s.bestLift, s.meet, s.reps]) h = (Math.imul(h, 31) + Math.floor(n || 0)) >>> 0;
  return `${tier} ${LIFTS[h % LIFTS.length]} ${NOUNS[(h >>> 8) % NOUNS.length]}`;
}

/** The highest rival on the ladder whose look CHAD has won, else null. */
export function topRival(s: State): string | null {
  let best = -1;
  for (const n of s.skins ?? []) best = Math.max(best, RIVALS.findIndex((r) => r.name === n));
  return best >= 0 ? RIVALS[best].name : null;
}

const load = (src: string) =>
  new Promise<HTMLImageElement>((res, rej) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => rej(new Error('image'));
    im.src = src;
  });

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** A shading layer times a tint: each channel multiplied, alpha kept. */
function tinted(img: HTMLImageElement, hex: string) {
  const c = canvas(SW, SH);
  const g = c.getContext('2d')!;
  g.drawImage(img, 0, 0, SW, SH);
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = hex;
  g.fillRect(0, 0, SW, SH);
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(img, 0, 0, SW, SH);
  return c;
}

async function chad(s: State): Promise<HTMLCanvasElement> {
  const stage = bodyStage(s);
  const gold = hasGold(s);
  const look = skinLook(s) ?? {};
  const c = canvas(SW, SH);
  const g = c.getContext('2d')!;
  const boots = look.boots ? await load(bootsSrc(look.boots)) : null;
  const base = await load(baseSrc(stage, gold, 1));
  if (boots) {
    const b = canvas(SW, SH);
    const bg = b.getContext('2d')!;
    bg.drawImage(base, 0, 0, SW, SH);
    bg.globalCompositeOperation = 'destination-out';
    bg.drawImage(await load(partSrc('boot-cut')), 0, 0, SW, SH);
    g.drawImage(b, 0, 0);
    g.drawImage(await load(partSrc('boot-patch')), 0, 0, SW, SH);
  } else g.drawImage(base, 0, 0, SW, SH);
  for (const p of ['shirt', 'shorts', 'plates'] as const) {
    const hex = look[p];
    if (!hex) continue;
    const img = await load(partSrc(`${p === 'plates' && gold ? 's' : ''}${stage}-1-${p}`));
    g.drawImage(tinted(img, hex), 0, 0);
  }
  if (boots) g.drawImage(boots, 0, 0, SW, SH);
  return c;
}

function fit(g: CanvasRenderingContext2D, text: string, max: number, size: number, font: string, weight: string) {
  let z = size;
  g.font = `${weight} ${z}px ${font}`;
  while (g.measureText(text).width > max && z > 20) {
    z -= 2;
    g.font = `${weight} ${z}px ${font}`;
  }
}

/** The Daily streak stamp for the best streak (3 / 7 / 14 / 30 days), drawn flat: only the highest one
    earned. It sits low on the left over the bench leg, clear of CHAD's head (right of centre) and the title. */
function drawStreakStamp(g: CanvasRenderingContext2D, best: number, fonts: { display: string; ui: string }) {
  const tier = stampFor(best);
  if (!tier) return;
  const RED = '#d8402e';
  g.save();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  if (tier >= 14) {
    /* Gold corner brackets just inside the border. */
    g.strokeStyle = GOLD;
    g.lineWidth = 8;
    g.lineCap = 'square';
    const m = 62;
    const L = 90;
    for (const [x, y, dx, dy] of [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]] as const) {
      g.beginPath();
      g.moveTo(x + dx * L, y);
      g.lineTo(x, y);
      g.lineTo(x, y + dy * L);
      g.stroke();
    }
  }
  g.translate(255, 880);
  g.rotate(-0.17);
  const label = tier >= 30 ? '30-DAY IRON' : tier >= 14 ? '14-DAY STREAK' : tier >= 7 ? '7-DAY RAT' : '3-DAY STREAK';
  const col = tier >= 14 ? GOLD : RED;
  const w = 380;
  const h = 100;
  if (tier >= 30) {
    g.fillStyle = GOLD;
    g.fillRect(-w / 2, -h / 2, w, h);
    g.strokeStyle = BG_TOP;
    g.lineWidth = 4;
    g.strokeRect(-w / 2 + 9, -h / 2 + 9, w - 18, h - 18);
    g.fillStyle = BG_TOP;
  } else {
    g.fillStyle = 'rgba(28, 21, 19, 0.72)';
    g.fillRect(-w / 2, -h / 2, w, h);
    g.strokeStyle = col;
    g.lineWidth = 7;
    g.strokeRect(-w / 2, -h / 2, w, h);
    g.lineWidth = 2;
    g.strokeRect(-w / 2 + 12, -h / 2 + 12, w - 24, h - 24);
    g.fillStyle = col;
  }
  fit(g, label, w - 56, 54, fonts.display, '700');
  g.fillText(label, 0, 4);
  g.restore();
}

export async function drawPoster(s: State, fonts: { display: string; ui: string }): Promise<HTMLCanvasElement> {
  try {
    await Promise.all([document.fonts.load(`700 60px ${fonts.display}`), document.fonts.load(`600 30px ${fonts.ui}`)]);
  } catch {
    /* fall back to whatever is loaded */
  }
  const sprite = await chad(s);
  const c = canvas(W, H);
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, BG_TOP);
  grad.addColorStop(1, BG_BOT);
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  g.strokeStyle = GOLD;
  g.lineWidth = 6;
  g.strokeRect(36, 36, W - 72, H - 72);

  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  g.fillStyle = GOLD;
  g.font = `600 30px ${fonts.ui}`;
  g.fillText('WORKOUT SIMULATOR', W / 2, 112);

  const title = posterTitle(s);
  g.fillStyle = PAPER;
  fit(g, title, W - 160, 92, fonts.display, '700');
  g.fillText(title, W / 2, 220);

  const sw = 860;
  const sh = (sw * SH) / SW;
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(sprite, (W - sw) / 2, 270, sw, sh);

  const stats: [string, string][] = [
    ['Medals', String(s.medals)],
    ['Best lift', s.bestLift > 0 ? `${s.bestLift} lb` : 'None yet'],
    ['Top rival beaten', topRival(s) ?? 'None yet'],
  ];
  const y0 = 270 + sh + 30;
  const bw = 290;
  const gap = 20;
  const x0 = (W - (bw * 3 + gap * 2)) / 2;
  stats.forEach(([label, value], i) => {
    const x = x0 + i * (bw + gap);
    g.fillStyle = 'rgba(245, 241, 232, 0.08)';
    g.fillRect(x, y0, bw, 190);
    g.strokeStyle = 'rgba(245, 241, 232, 0.25)';
    g.lineWidth = 2;
    g.strokeRect(x, y0, bw, 190);
    g.fillStyle = 'rgba(245, 241, 232, 0.7)';
    g.font = `600 22px ${fonts.ui}`;
    g.fillText(label.toUpperCase(), x + bw / 2, y0 + 56);
    g.fillStyle = i === 0 ? GOLD : PAPER;
    fit(g, value, bw - 30, 60, fonts.display, '700');
    g.fillText(value, x + bw / 2, y0 + 133);
  });

  drawStreakStamp(g, getDaily(s)?.best ?? 0, fonts);

  g.fillStyle = 'rgba(245, 241, 232, 0.6)';
  g.font = `600 26px ${fonts.ui}`;
  g.fillText(s.meet > 0 ? `${meetName(s.meet - 1)} done` : 'No meets yet', W / 2, H - 80);
  stampBadges(g, s, fonts.ui);
  return c;
}

/** Won stipulations as small stamped, rotated outline labels in the strip above the footer. */
function stampBadges(g: CanvasRenderingContext2D, s: State, font: string) {
  const names = (s.stips ?? []).filter((id): id is keyof typeof STIPS => id in STIPS).map((id) => STIPS[id].name.toUpperCase());
  if (names.length === 0) return;
  g.save();
  g.font = `700 22px ${font}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const pad = 14;
  const ws = names.map((n) => g.measureText(n).width + pad * 2);
  const gap = 18;
  let x = (W - (ws.reduce((a, b) => a + b, 0) + gap * (names.length - 1))) / 2;
  names.forEach((n, i) => {
    g.save();
    g.translate(x + ws[i] / 2, 1222);
    g.rotate(((i % 2 ? 2.5 : -2.5) * Math.PI) / 180);
    g.strokeStyle = '#e5484d';
    g.fillStyle = '#e5484d';
    g.lineWidth = 3;
    g.strokeRect(-ws[i] / 2, -18, ws[i], 36);
    g.fillText(n, 0, 1);
    g.restore();
    x += ws[i] + gap;
  });
  g.restore();
}

export const toBlob = (c: HTMLCanvasElement) => new Promise<Blob | null>((res) => c.toBlob(res, 'image/png'));
