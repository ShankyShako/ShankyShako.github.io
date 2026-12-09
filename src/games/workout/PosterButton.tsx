import { useEffect, useRef, useState } from 'react';
import type { State } from './engine';
import { drawPoster, posterTitle, toBlob } from './poster';
import './poster.css';

/** Draws the PR poster and shares it (where the device can share files) or downloads it. */
export function PosterButton({ s }: { s: State }) {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const say = (t: string) => {
    setNote(t);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNote(''), 3000);
  };

  const go = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const css = getComputedStyle(document.documentElement);
      const pick = (v: string, d: string) => css.getPropertyValue(v).trim() || d;
      const canvas = await drawPoster(s, { display: pick('--font-display', 'Georgia, serif'), ui: pick('--font-ui', 'sans-serif') });
      const blob = await toBlob(canvas);
      if (!blob) throw new Error('blob');
      const file = new File([blob], 'chad-pr.png', { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: posterTitle(s) });
          say('Shared');
        } catch (e) {
          if (!(e instanceof DOMException && e.name === 'AbortError')) say('Could not share');
        }
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'chad-pr.png';
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 4000);
        say('Saved');
      }
    } catch {
      say('Could not make the poster');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="wk-poster">
      <button type="button" className="btn wk-poster-btn" onClick={go} disabled={busy} aria-label="Share your PR poster">
        {busy ? 'Drawing…' : 'Share'}
      </button>
      <span className="wk-poster-note" role="status" aria-live="polite">
        {note}
      </span>
    </div>
  );
}
