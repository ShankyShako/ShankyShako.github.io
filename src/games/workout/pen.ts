/* The pen for the drawn backdrops (GymBackdrop.tsx, MeetBackdrop.tsx): SVG paths
   with a slightly unsteady outline, to sit with the owner's ink drawings. */

export type P = readonly [number, number];

/** Soft brown ink: softer than the sprites' black, so they stay in front. */
export const INK = '#80756a';

const n = (v: number) => Math.round(v * 10) / 10;

/** A pen with a fixed seed: the same wobble on every load. */
export function makePen(seed: number) {
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed / 2147483647) * 2 - 1;
  };

  /** A line through the points, each stretch bowed a little, as if drawn by hand. */
  function line(pts: P[], amp = 1.8): string {
    let d = `M${n(pts[0][0])} ${n(pts[0][1])}`;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1];
      const [x1, y1] = pts[i];
      const len = Math.hypot(x1 - x0, y1 - y0) || 1;
      const steps = Math.ceil(len / 150);
      const nx = -(y1 - y0) / len;
      const ny = (x1 - x0) / len;
      const a = Math.min(amp, len / 22);
      for (let s = 1; s <= steps; s++) {
        const mid = (s - 0.5) / steps;
        const end = s / steps;
        const bow = rnd() * a * 1.6;
        const off = s === steps ? 0 : rnd() * a * 0.5;
        d += `Q${n(x0 + (x1 - x0) * mid + nx * bow)} ${n(y0 + (y1 - y0) * mid + ny * bow)} ${n(x0 + (x1 - x0) * end + nx * off)} ${n(y0 + (y1 - y0) * end + ny * off)}`;
      }
    }
    return d;
  }
  const shape = (pts: P[], amp?: number) => `${line([...pts, pts[0]], amp)}Z`;
  const box = (x: number, y: number, w: number, h: number, amp?: number) =>
    shape([[x, y], [x + w, y + rnd()], [x + w + rnd(), y + h], [x, y + h]], amp);
  /** A round that isn't quite round. */
  function disc(cx: number, cy: number, r: number, ry = r): string {
    const k = 8;
    const pt = Array.from({ length: k }, (_, i): P => {
      const a = (i / k) * Math.PI * 2;
      const j = 1 + rnd() * 0.02;
      return [cx + Math.cos(a) * r * j, cy + Math.sin(a) * ry * j];
    });
    const at = (i: number) => pt[(i + k) % k];
    let d = `M${n(pt[0][0])} ${n(pt[0][1])}`;
    for (let i = 0; i < k; i++) {
      const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      d += `C${n(b[0] + (c[0] - a[0]) / 6)} ${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (e[0] - b[0]) / 6)} ${n(c[1] - (e[1] - b[1]) / 6)} ${n(c[0])} ${n(c[1])}`;
    }
    return `${d}Z`;
  }

  return { rnd, line, shape, box, disc };
}
