import { Fragment, Suspense, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useParams } from 'react-router-dom';
import { gameBySlug } from '../data/games';
import type { Game } from '../data/games';
import { gameComponents } from '../games/registry';
import { GameScores } from '../components/GameScores';
import { useAudio } from '../context/AudioContext';
import { isMirror } from '../lib/originProbe';
import { GameArt, gameStatus } from './Games';
import { NotFound } from './NotFound';

/* A phone or tablet with no mouse. A laptop with a touchscreen still has a
   fine pointer, so it keeps the game. */
const touchOnly = () =>
  window.matchMedia('(pointer: coarse)').matches && !window.matchMedia('(any-pointer: fine)').matches;

/** The site's music (the easter-egg player) would play over the game's own
    sound, so it goes quiet while a game runs and comes back after. */
function useQuietSiteMusic(active: boolean) {
  const { started, muted, toggleMute } = useAudio();
  const silenced = useRef(false);
  const toggle = useRef(toggleMute);
  const isMuted = useRef(muted);
  toggle.current = toggleMute;
  isMuted.current = muted;

  /* Muted once, when the game starts. If the visitor turns the music back on
     during the game, that's their call, so this doesn't fight it. */
  useEffect(() => {
    if (!active || !started || isMuted.current || silenced.current) return;
    silenced.current = true;
    toggle.current();
  }, [active, started]);

  useEffect(
    () => () => {
      if (silenced.current && isMuted.current) toggle.current();
    },
    [],
  );
}

/** A React game, once started, takes over the whole window: the stage is
    portalled to <body> (so no page transform can pin it) and fixed over the
    site nav and footer, and the page behind it stops scrolling. The game
    draws its own way out. */
function useTakeover(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const html = document.documentElement;
    html.classList.add('has-game-takeover');
    return () => html.classList.remove('has-game-takeover');
  }, [active]);
}

function Stage({ game: g, onStart }: { game: Game; onStart?: () => void }) {
  const [running, setRunning] = useState(false);
  const { started, muted, volume } = useAudio();
  /* Whether the site's music was playing at Play, before the game quiets it. */
  const siteMusic = useRef(false);
  useQuietSiteMusic(running);
  useTakeover(running && g.kind === 'react');

  if (g.status !== 'playable') {
    return (
      <div className="game-stage is-waiting">
        <GameArt game={g} />
        <p className="game-stage-note">Being revived. It will be playable here when it is done.</p>
      </div>
    );
  }

  if (g.desktopOnly && touchOnly()) {
    return (
      <div className="game-stage is-waiting">
        <GameArt game={g} />
        <p className="game-stage-note">This one needs a keyboard and mouse. Open it on a computer to play.</p>
      </div>
    );
  }

  /* GitHub Pages cannot send the header a compressed build needs. */
  if (g.kind === 'webgl' && isMirror()) {
    return (
      <div className="game-stage is-waiting">
        <GameArt game={g} />
        <p className="game-stage-note">
          This game only runs on the main site: <a href={`https://www.gmango.dev/games/${g.slug}`}>play it on gmango.dev</a>.
        </p>
      </div>
    );
  }

  /* Nothing loads until Play: a WebGL build is tens of megabytes. */
  if (!running) {
    return (
      <div className="game-stage is-waiting">
        <GameArt game={g} />
        <button
          type="button"
          className="btn btn-solid game-play"
          onClick={() => {
            siteMusic.current = started && !muted && volume > 0;
            setRunning(true);
            if (g.kind === 'react') onStart?.();
          }}
        >
          Play
        </button>
      </div>
    );
  }

  /* The build's own page has the Full screen button. */
  if (g.kind === 'webgl') {
    return (
      <div className="game-stage is-running">
        <iframe
          src={`/game-builds/${g.slug}/index.html`}
          title={g.title}
          allow="fullscreen; autoplay; gamepad"
        />
      </div>
    );
  }

  const Component = gameComponents[g.slug];
  return createPortal(
    <div className="game-stage is-running is-react is-full">
      <Suspense fallback={<p className="game-stage-note">Loading…</p>}>
        {Component ? <Component siteMusic={siteMusic.current} /> : <p className="game-stage-note">This game is missing.</p>}
      </Suspense>
    </div>,
    document.body,
  );
}

export function GamePlayer() {
  const { slug } = useParams();
  const g = gameBySlug(slug);
  /* A React game, once started, takes the top of the page; the title and
     about text move below it. Keyed siblings, so React moves the stage
     instead of remounting it. */
  /* Tracked per slug, so going Back or Forward to another game resets it. */
  const [fullSlug, setFullSlug] = useState<string | null>(null);
  if (!g) return <NotFound />;
  const full = fullSlug === g.slug;

  const head = (
    <Fragment key="head">
      <Link to="/games" className="game-back">← All games</Link>
      <h1>{g.title}</h1>
      <p className="game-meta game-meta-page">
        <span>{g.engine} · {g.year}</span>
        <span className={g.status === 'playable' ? 'game-status is-playable' : 'game-status'}>
          {g.status === 'playable' ? 'Playable' : gameStatus(g)}
        </span>
      </p>
    </Fragment>
  );
  const stage = <Stage key={g.slug} game={g} onStart={() => setFullSlug(g.slug)} />;

  return (
    <>
      {full ? [stage, head] : [head, stage]}
      {g.scores && !isMirror() && <GameScores />}

      <div className="game-about">
        {g.about.map((p) => (
          <p key={p}>{p}</p>
        ))}
        {g.controls && (
          <p className="game-controls">
            <span>Controls</span> {g.controls}
          </p>
        )}
        {g.credits && (
          <p>
            <a href={g.credits}>Credits and licenses</a>
          </p>
        )}
      </div>
    </>
  );
}
