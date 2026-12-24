/* Backdrop art as a picture. The browser redraws every path of an inline SVG
   whenever it moves or changes size, and these drawings have hundreds. So the
   SVG is drawn once onto a canvas and taken out of the page: from then on it is
   one flat image, cheap to move and resize. Until the canvas is ready (or if it
   can't be made) the SVG itself shows, and the two look the same. */

import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';

type Props = {
  /** Changes when the art does. */
  id: string;
  /** Height of the 1600-wide box that fills the stage, cropped from the top and sides. */
  box: number;
  /** The part to paint, in the box's units; it may run past the box. */
  from?: number;
  to?: number;
  /** Sharpest scale worth keeping in memory. */
  max?: number;
  className?: string;
  children: ReactNode;
  /** Live parts, laid over the picture. */
  over?: ReactNode;
};

export function Painted({ id, box, from = 0, to = box, max = 2, className = '', children, over }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scale = useRef(0);
  const [painted, setPainted] = useState('');
  const [size, setSize] = useState(0);
  const key = `${id}/${size}`;
  const fresh = painted === key;

  /* A window that grew (or went full screen) needs a sharper picture. */
  useEffect(() => {
    let t = 0;
    const on = () => {
      window.clearTimeout(t);
      t = window.setTimeout(() => {
        if (scale.current && wanted(wrap.current, max) > scale.current * 1.15) setSize((n) => n + 1);
      }, 300);
    };
    window.addEventListener('resize', on);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('resize', on);
    };
  }, [max]);

  useEffect(() => {
    const el = svg.current;
    if (fresh || !el) return;
    let live = true;
    const k = wanted(wrap.current, max);
    const w = Math.round(1600 * k);
    const h = Math.round((to - from) * k);
    const copy = el.cloneNode(true) as SVGSVGElement;
    copy.setAttribute('width', String(w));
    copy.setAttribute('height', String(h));
    const img = new Image();
    img.onload = () => {
      const c = canvas.current;
      const ctx = c?.getContext('2d');
      if (!live || !c || !ctx) return;
      c.width = w;
      c.height = h;
      ctx.drawImage(img, 0, 0, w, h);
      scale.current = k;
      setPainted(key);
    };
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
    return () => {
      live = false;
    };
  }, [fresh, key, from, to, max]);

  return (
    <div ref={wrap} className={`wk-paint ${className}`} style={{ '--box': box, '--from': from, '--to': to } as CSSProperties} aria-hidden="true">
      <canvas ref={canvas} />
      {!fresh && (
        <svg ref={svg} viewBox={`0 ${from} 1600 ${to - from}`} preserveAspectRatio="none" focusable="false">
          {children}
        </svg>
      )}
      {over}
    </div>
  );
}

const wanted = (el: HTMLElement | null, max: number) => Math.min(max, Math.max(0.5, ((el?.clientWidth ?? 1600) / 1600) * window.devicePixelRatio));
