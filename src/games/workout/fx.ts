/* Particles for the gym: chalk off the hands, sweat off a hot streak, sparks
   off the robots' antennae. A fixed pool of plain divs in one layer over the
   scene, moved with transform and opacity only (Web Animations). Nothing
   here takes pointer events, and nothing runs under prefers-reduced-motion. */

const POOL = 16;

type Kind = 'chalk' | 'sweat' | 'spark';
type Slot = { el: HTMLDivElement; anim: Animation | null; until: number };

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const still = () => typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export type Fx = {
  /** A few chalk puffs at each point (layer px). */
  chalk: (pts: { x: number; y: number }[]) => void;
  /** Sweat drops arcing off a point, to either side. */
  sweat: (x: number, y: number, n: number) => void;
  /** A small burst of sparks at a robot's antenna tip. */
  spark: (x: number, y: number) => void;
  destroy: () => void;
};

export function createFx(layer: HTMLElement): Fx {
  const slots: Slot[] = Array.from({ length: POOL }, () => {
    const el = document.createElement('div');
    el.className = 'wk-p';
    el.style.opacity = '0';
    layer.appendChild(el);
    return { el, anim: null, until: 0 };
  });

  /* A free slot, or none: a busy pool skips the particle rather than cut one short. */
  const take = (kind: Kind, x: number, y: number, ms: number) => {
    const now = performance.now();
    const s = slots.find((p) => p.until <= now);
    if (!s) return null;
    s.anim?.cancel();
    s.until = now + ms;
    s.el.className = `wk-p is-${kind}`;
    s.el.style.left = `${Math.round(x)}px`;
    s.el.style.top = `${Math.round(y)}px`;
    return s;
  };

  const run = (s: Slot, frames: Keyframe[], ms: number, easing: string) => {
    s.anim = s.el.animate(frames, { duration: ms, easing, fill: 'forwards' });
  };

  return {
    chalk(pts) {
      if (still()) return;
      pts.forEach(({ x, y }) => {
        for (let i = 0; i < 3; i++) {
          const ms = rnd(420, 620);
          const s = take('chalk', x + rnd(-6, 6), y + rnd(-4, 4), ms);
          if (!s) return;
          const dx = rnd(-34, 34);
          const dy = rnd(-38, -12);
          const k = rnd(1.4, 2.2);
          run(
            s,
            [
              { transform: 'translate(-50%, -50%) scale(0.35)', opacity: 0.95 },
              { opacity: 0.8, offset: 0.45 },
              { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(${k})`, opacity: 0 },
            ],
            ms,
            'cubic-bezier(0.2, 0.7, 0.3, 1)',
          );
        }
      });
    },

    sweat(x, y, n) {
      if (still()) return;
      for (let i = 0; i < n; i++) {
        const ms = rnd(520, 700);
        const s = take('sweat', x + rnd(-8, 8), y, ms);
        if (!s) return;
        const dir = Math.random() < 0.5 ? -1 : 1;
        const dx = dir * rnd(22, 48);
        const up = rnd(18, 34);
        const fall = rnd(40, 70);
        /* A parabola sampled in five steps: up and out, then down. */
        const frames: Keyframe[] = [0, 0.25, 0.5, 0.75, 1].map((t) => {
          const px = dx * t;
          const py = -up * 4 * t * (1 - t) + fall * t * t;
          const tilt = dir * (20 + 50 * t);
          return {
            transform: `translate(calc(-50% + ${px.toFixed(1)}px), calc(-50% + ${py.toFixed(1)}px)) rotate(${tilt.toFixed(0)}deg)`,
            opacity: t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3,
          };
        });
        run(s, frames, ms, 'linear');
      }
    },

    spark(x, y) {
      if (still()) return;
      for (let i = 0; i < 3; i++) {
        const ms = rnd(260, 380);
        const s = take('spark', x, y, ms);
        if (!s) return;
        const a = rnd(-Math.PI * 0.9, -Math.PI * 0.1);
        const r = rnd(10, 22);
        run(
          s,
          [
            { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
            { transform: `translate(calc(-50% + ${(Math.cos(a) * r).toFixed(1)}px), calc(-50% + ${(Math.sin(a) * r).toFixed(1)}px)) scale(0.3)`, opacity: 0 },
          ],
          ms,
          'cubic-bezier(0.1, 0.8, 0.3, 1)',
        );
      }
    },

    destroy() {
      slots.forEach((s) => {
        s.anim?.cancel();
        s.el.remove();
      });
    },
  };
}
