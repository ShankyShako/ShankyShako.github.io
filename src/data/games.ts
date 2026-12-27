/* The Games tab. A new game is one more entry here; the tab, its card and its
   /games/:slug page all come from this list. Titles are working names: the
   final ones get picked before a game ships. */

export type Game = {
  slug: string;
  title: string;
  /** One line on the card and the page's meta description. */
  pitch: string;
  /** Shown as "Unity · 2021". */
  engine: string;
  year: number;
  /** `reviving` shows the card and page without a Play button. */
  status: 'reviving' | 'playable';
  /** `react`: a component in src/games/registry.ts. `webgl`: a static build
      under /game-builds/<slug>/ (see vercel.json), shown in an iframe. */
  kind: 'react' | 'webgl';
  /** 16:10 art. A transparent sprite sits on the frame's paper. Without
      one, the frame shows the title instead. */
  image?: string;
  alt?: string;
  /** Keyboard and mouse only: phones get a note instead of the game. */
  desktopOnly?: boolean;
  controls?: string;
  /** Has the boards of api/scores.ts under it. */
  scores?: boolean;
  /** A text file with the credits other people's work asks for. */
  credits?: string;
  /** Paragraphs on the game's page. */
  about: string[];
};

export const games: Game[] = [
  {
    slug: 'workout-simulator',
    title: 'Workout Simulator',
    pitch: 'A clicker about getting stronger. Lift, hire robots to lift for you, then start over stronger.',
    engine: 'Unity',
    year: 2021,
    status: 'playable',
    kind: 'react',
    image: '/image/games/workout.webp',
    alt: 'Hand-drawn lifter bench-pressing a barbell next to a boxy robot helper',
    controls: 'Click, tap, Space or Enter on the beat',
    about: [
      'Every tap is a rep, and timing counts. Tap as the shrinking ring lands on the gold one for a Perfect rep, worth five times an off-beat one, and chain Perfects for a streak bonus. Gains buy equipment and techniques on a hex skill tree, and robots that lift on their own every five seconds. Turn the music on and the kick drum lands on the same beat.',
      'Earn enough and a meet opens: a Pokémon-style battle against a rival, where you throw rock-paper-scissors for the pick of weight and stop a needle in the green to make the lift. Medals from a meet stay when everything else starts over, and each one adds 10% to all Gains. Progress saves in your browser, and your robots keep lifting at half speed while you are away (three-quarter speed with the Night Shift medal perk).',
      'I made it in Unity in 2021. The original only ran on Windows and forgot your progress when you closed it. This browser version keeps the original drawings.',
    ],
  },
  {
    slug: 'natural-disaster-simulator',
    title: 'Natural Disaster Simulator',
    pitch: 'First-person survival on a small island. Seventeen disasters, about 12 seconds each, from a flood to Black Friday.',
    engine: 'Unity',
    year: 2021,
    status: 'playable',
    kind: 'webgl',
    image: '/image/games/natural-disaster.webp',
    alt: 'First-person view of a twister tearing up a small fenced island',
    desktopOnly: true,
    controls: 'WASD to move, Shift to run, Space to jump, mouse to look, hold click in The Virus',
    scores: true,
    credits: '/game-builds/natural-disaster-simulator/StreamingAssets/credits.txt',
    about: [
      'A round lasts about 12 seconds, and the game picks the disaster. Climb out of the flood, get behind a stone before the tsunami lands, hop across rocks that sink into the lava, run from ground that is about to break, or eat three dumplings before you starve. Not all of them are natural disasters: one is a dumpling police officer who caught you eating. The longer your streak, the likelier two, three or even four of them come at once.',
      'Every round you survive earns a coin and adds to your streak, and the disasters speed up as the streak grows. A round with several disasters pays more. Coins buy things on Black Friday: water wings for the next flood, insurance that pays for the first hit from an extra disaster, or a monocle that does nothing. Coins and your best streak save in your browser. Survive two rounds in a row and you can sign the high scores with three letters.',
      'I made it in Unity in 2021 with three disasters: a flood, a tsunami and acid rain. In this browser version the flood and the tsunami are rebuilt, and the other fifteen disasters are new. The first play downloads about 36 MB.',
    ],
  },
];

export const gameBySlug = (slug: string | undefined) => games.find((g) => g.slug === slug);
