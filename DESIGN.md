# DESIGN.md

Design decisions for gmango.dev that are expensive to reverse. Each entry is dated; later entries may supersede earlier ones and must say so.

## Home hero (2026-10-21)

**Decision.** The home hero is a statement, not a bio. Small Playfair name (`h1`, 1.5rem, the site's white-to-gold gradient), the statement "I build machine learning into products people use." (white up to "learning", then "into products people use." in `var(--accent)` so the outcome carries the colour; 2.5rem/650, 22ch, balanced wrap; 1.875rem under 620px), one supporting line (1.125rem, 52ch) naming only Geometry Health, LegacyScribe and Georgia Tech, then three actions in this order: View résumé (solid gold, the only element with depth), Get in touch (outline), Experience (quiet). Three stats sit under the portrait on desktop, stacked and left-aligned to the photo's edge; under 940px they become a row of three after the buttons, with shorter phone wording under 620px. No title label above the name, and no entrance motion beyond the existing route fade.

Why: the old hero was ~120 words of jargon before the first button and read like an interview answer to new visitors. "Software Engineer" was dropped from the hero and from the home title/description because the owner is aiming at both founding-engineer and ML-engineer roles; the title is now "Genova Mongalo | ML Engineer & Founding Engineer", which keeps both search terms.

Colour: superseded by "Palette B" below.

## Palette B: warm ink with a ruby accent (2026-10-24)

**Decision.** Supersedes the red-gradient/gold palette sitewide (`global.css` tokens; for Elmo mode see "Elmo mode: the red room"). Canvas `--canvas-top` #1c1513 to `--canvas-bottom` #0f0b0a. Text `--text-light` #f5efe9, `--text-muted`/`--text-soft` #c9b8b1, `--text-faint`/`--text-caption` #a8968f. Ruby comes in two tokens: `--accent` #ef6b62 for text and small marks on the canvas (hover `--accent-strong` #f58e86), and `--accent-fill` #b3172a for solid backgrounds with white `--on-accent` text (hover `--accent-fill-strong` #c42236). On the home hero the accent appears only in "into products people use." and the View résumé button. The active nav tab, outline buttons and all `h1`s are neutral (no gold, no gradient). The only glow is a faint ruby one in the bottom-right (`--glow`).

Why: the old full-bleed saturated red left nothing able to stand out, and gold appeared in five places on the home hero, so the headline accent and the primary button competed. Option B was picked over "oxblood" (same red, darker) and "cream editorial" (light theme) because it reads most like an engineering portfolio.

Contrast (measured): text-light 15.8:1 on #1c1513; text-muted 9.4:1; text-faint 6.4:1 on #1c1513 and 6.9:1 on #0f0b0a; accent 6.0:1 on #1c1513 and 5.3:1 on #2a1f1c; white on accent-fill 6.8:1, on accent-fill-strong 5.8:1.

## Hero finishing (2026-10-24)

**Decision.** Option B of three. The portrait ring is two neutral concentric hairlines (border 1px `--border-strong`, outline 1px `--border` at 6px offset) instead of the ruby band. The page's one glow sits behind the portrait (`.hero .profile-container::before`, `--portrait-glow` rgba(179,23,42,0.3); transparent in Elmo mode, where the red ring already marks it), and the corner glow is dropped on the home page (`body:has(.hero)::before`). The nav glass now bleeds to the window edges at every width.

Why: the ruby band read as muddy brown on the ink canvas, and the corner glow belonged to nothing; anchored to the photo, it groups the photo with the stats. Rejected: A, an "Open to founding-engineer and ML roles" status line, because any role label on the site narrows which roles recruiters bring (same reason as no title label in "Home hero"); C, stats in Playfair, because it competes with the name.

States: buttons keep hover (lift, lighter fill), active (scale 0.985) and the global `:focus-visible` ring (2px `--accent`, 3px offset, 6.0:1 on the canvas), checked by keyboard. The hero has no disabled, loading, empty or error states: it is static links.

## Elmo mode: the red room (2026-10-24)

**Decision.** Elmo mode (right-click or long-press the portrait) is the inversion of Palette B. In Palette B, ruby is a small accent on a dark room; in Elmo mode, red is the room and Elmo's nose orange is the accent. Tokens are in `:root[data-theme='elmo']` in `global.css`:
- Canvas: `--canvas-top` #b00e20 to `--canvas-bottom` #6e0913.
- Orange: `--accent` #ffcf70 for text, `--accent-fill` #ffc24d for fills, which always carry dark `--on-accent` #2a0a00.
- Text: white, with `--text-muted`/`--text-soft` #ffe3de and `--text-faint`/`--text-caption` #ffd3cc.
- Surfaces and borders: white at low alpha; shadows: a deep red-black.
- The portrait gets a bright red ring: `--elmo-ring` #ff2d2d, 6px solid plus a 16px halo at 28%.
- `h1` is a white-to-orange gradient.

Why: Palette B took Elmo's old black-and-red as the everyday look, so the old Elmo palette was no longer a change of atmosphere. The user picked option 1 ("Elmo red") with option 3's red ring, over "lights on" (a light theme, too much work) and "spotlight" (still dark next to Palette B).

Contrast (measured): white 7.2:1 on #b00e20; `--accent` 4.9:1 there; soft text 5.9:1; captions 5.3:1; `--on-accent` on the fill 10.5:1.

## Education, Skills, Projects, Research: featured + index (2026-10-24)

**Decision.** All four pages share one structure, option A of three ("featured + index"): a page leads with its two or three strongest items given room, and everything else is a compact index row (title, years, first sentence) that opens in place to the full write-up. Picks:
- **Projects:** LegacyScribe (large, with its product-page link), AWS DeepRacer and Care Beyond featured; the other nine are index rows. The tag filter stays, quieter, above the index.
- **Research:** the publications featured; the research projects are index rows.
- **Education:** the two degrees featured; in-progress and graduate courses are index rows; undergraduate stays as area lines. The single card that wrapped the page goes.
- **Skills:** ML & Data and Specialized Skills featured; the rest are compact rows.

Rules for all four:
- Balanced density, as on the résumé section.
- Palette B, with ruby only on links and the one primary action. Section headings, labels and bullets go neutral.
- Cards never stretch to a taller neighbour.
- A chat-bot deep link (`#anchor`) opens its row.

Rejected: "grouped by theme" (the strongest argument, but it merges Skills into Projects and changes the nav) and a one-column ledger by year (calm, but features nothing).

Why: every item was weighted the same (LegacyScribe got the same card as the phonebook app), write-ups ran 40–300 words with no line to scan, and the accent was on every heading, label and bullet.

### Build spec (2026-10-24)

**Shared pieces** (new files; `ProjectCard` is imported only inside `Projects.tsx`, so it is deleted, not kept).
- `src/lib/firstSentence.ts`: `firstSentence(text)` returns `text.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? text`. Decimal points ("5.3%", "0.809") are followed by a digit, so they survive. Never hand-written copy.
- `src/components/Featured.tsx`: `<Featured as='h2'|'h3' id? title meta? large?>children</Featured>` → `<article class="feat" id>` with the title as the given heading level (`.feat-title`, font-ui 18px/600 `--text-light`), `.feat-meta` 14px `--text-faint` tabular, then children. No `href` on the title: links live in a `.links` row.
- `src/components/IndexRow.tsx`: `<IndexList>` = `<ul class="idx">`; `<IndexRow id? title meta? summary>children</IndexRow>` = `<li class="idx-row" id>` holding one `<button type="button" class="idx-toggle" aria-expanded aria-controls>` whose contents are `<h3 class="idx-title">`, `.idx-meta`, `.idx-summary` (`-webkit-line-clamp: 2`), and `.idx-more` text "More"/"Less"; then `<div id=… class="idx-panel" hidden={!open}>children</div>`. Initial `open` = `useLocation().hash === '#'+id`; an effect re-opens the row when the hash changes to it. No expand animation; colour transitions only.
- `.links`: 14px/600 `--accent` (hover `--accent-strong` underline), gap `--sp-4`. Labels: "GitHub", "Product page →", "DOI", "Preprint (arXiv)", "Copy citation", "Live site" for Care Beyond.
- Tags: existing `.tag-static` (12px, `--text-faint`), gap `--sp-2`.

**Type and spacing** (Balanced scale). Section `h2.fx-heading`: Playfair 24px/1.2 `--text-light`, left-aligned, margin `--sp-6 0 --sp-4`, with an optional `<small>` 14px `--text-faint` (term, school line). Featured blurb 16px/26px `--text-muted`. Row title 16px/600; summary, meta, More/Less and expanded blurb 14px/22px; tags 12px. `.feat` padding `--sp-5`, `--surface`, 1px `--border`, `--r-md`, `--shadow-sm`, no hover lift or border tint. `.feat-grid`: `repeat(auto-fit, minmax(min(360px,100%),1fr))`, gap `--sp-5`, `align-items: start`; `.feat.is-large { grid-column: 1 / -1 }`. Rows: padding `--sp-3 0`, `border-top: 1px solid var(--border)`, last row also border-bottom; the button fills the row, min-height 44px, `text-align: left`; head grid desktop `"title meta" / "summary more"` with `minmax(0,1fr) auto`. Panel padding `0 0 --sp-4`; blurb, then links (margin-top `--sp-3`), then tags (margin-top `--sp-3`). Pages wrap their content in `<div class="fx">`; `components.css` adds `.fx h2, .fx h3 { color: var(--text-light) }`, `.fx ul.bullet-list > li::before { background: var(--text-faint) }`, `.fx ul.sub-bullet li::before { background: var(--border-strong) }`. `global.css` is not edited.

**Per page.**
- *Projects:* `featured?: true` on LegacyScribe, DeepRacer, Care Beyond in `projects.ts`. Order: h1, intro, `.feat-grid` (LegacyScribe `large`, h2 titles), `h2.fx-heading` "All projects", tag row, `IndexList` of the non-featured nine in data order (h3 rows). Filter: `.tag-row` left-aligned, 12px, padding 4px 10px, gap 6px; active chip keeps `--accent-fill`/`--on-accent` (the page's one solid). With a tag active the featured block stays as is and the index lists *every* match, featured included, so the count is honest and nothing above the chips moves. Hash still clears the filter.
- *Research:* h2 "Publications" → `Featured as='h3'` per paper (authors, venue, blurb, links DOI/Preprint/Copy citation, tags). h2 "Research projects" → rows.
- *Education:* `.feat-grid` of the two degrees (h2 school; degree 16px `--text-light`, not ruby; date 14px faint; note 14px muted under a hairline). h2 "In progress" `<small>`=`inProgressTerm`, h2 "Graduate coursework" `<small>`="Georgia Tech, M.S. Computer Science, AI emphasis": rows with `summary = points[0]`, panel = both points as `ul.bullet-list`. h2 "Undergraduate coursework": area `h3` 14px/600 `--text-light` (no uppercase), course line 14px muted, single column. The `.content-card` wrapper goes.
- *Skills:* `featured?: true` on ML & Data and Specialized Skills (replace `wide`); each a `Featured as='h2'` with items as `ul.bullet-list`. The other five are a `<dl class="skill-rows">`: desktop grid `160px 1fr`, `dt` 14px/600 `--text-light`, `dd` 14px muted items joined by " · ", hairline between rows. No expand.

**Deep links.** `useHashHighlight` (App) keeps scrolling and flashing; change the selector at `components.css` ~1677 from `.project-item[id]` to `.feat[id], .idx-row[id]` (scroll-margin-top 5.5rem). Rows open themselves (above); featured items carry the same `anchors.*` id, so every key the bot can emit lands.

**≤620px.** One column everywhere; `.feat` padding `--sp-4`; `fx-heading` 20px; row head grid `"title more" / "meta meta" / "summary summary"`, summary clamp 3; `.skill-rows` stacks `dt` over `dd`; tag row wraps left.

**Motion.** One `Reveal` per section, no per-card delay. No hover lift anywhere on these pages. Reduced motion needs nothing new: `.reveal`, `.is-target` and `scrollIntoView` already honour it.

**Removed from `components.css`:** `.skills-grid*`, `.is-wide*`, `.skill-card*`, `.project-grid*`, `.project-item*`, `.project-head`, `.project-title`, `.project-years`, `.project-tags`, `.section-heading`, `.pub-item > p:last-of-type`, `.degree-grid`, `.degree-card*`, `.course-grid*`, `.section-head*`; `.course-groups h3` loses uppercase and ruby. Kept: `.pub-authors`, `.pub-venue`, `.pub-links` (restyled as `.links`), `.tag*`, `.empty-note`.

**Acceptance.**
1. `npm run typecheck` and `npm run build` pass; `ProjectCard` no longer exists.
2. Each page: ruby appears only on `.links`, the active filter chip, and focus rings. Headings, bullets, degree names, area labels are neutral.
3. Side-by-side cards end at their own content (DeepRacer taller than Care Beyond).
4. Every index summary equals `firstSentence(blurb)` or `points[0]`; no text in the DOM that is not in `src/data`, apart from "More", "Less", "All projects", link labels.
5. Keyboard: Tab reaches each row button, Enter/Space toggles, `aria-expanded` flips, panel content is hidden when collapsed.
6. `/projects#unbound-family-portal`, `/research#cognitive-load-aware-conversational`, `/research#securing-virtual-reality` open the row (or land on the featured card), scroll under the nav, and flash once.
7. Clicking "Reinforcement Learning" lists DeepRacer, LunarLander, Overcooked as rows while the featured block does not move; "All" restores nine rows.
8. Heading order per page is h1 → h2 → h3 with no skips (axe or Lighthouse ≥ 95).
9. At 390px: no horizontal scroll, row buttons ≥ 44px tall.
10. Reduce Motion: no transitions on open/close, flash is the static ring.

**As built (2026-10-24), changes from the spec:**
- **Index rows** follow the accordion pattern: `h3 > button`, not a button holding the heading (that is invalid HTML and flattens the heading for screen readers). The button's `::after` covers the row, so anywhere on it toggles, and the focus ring outlines the whole row.
- **Featured projects and publications** show their first two sentences (`leadSentences`) with a More/Less toggle. The full write-ups (132–166 words) rebuilt the walls of text the change was meant to remove, and two papers side by side need to balance.
- **Publications** (2026-10-24): an accepted paper is listed once, at its latest stage. Its meta reads "2026 · Accepted", the venue line says "to appear", and its earlier presentation sits on a line inside the entry (`history`), not in a second entry. There is no DOI link until it has one, and the citation drops the DOI. The home stat reads "2 IEEE papers / 2025, and one accepted for 2026"; switch it to "2025 and 2026" once the paper is out in December 2026.
- **Education course rows** are static, with both points inline joined by " · ". A toggle that revealed one more line was more cost than content (the risk the spec named).
- The filter's first chip reads "All (9)", counting the index it filters. Tag hover is neutral.
- The real anchor for the conversational-design study is `#cognitive-load-aware`.

**Verify (2026-10-25).** The diagnostic scored 10/10 after these fixes:
- Elmo links and tag text moved a step lighter on the cards (they were 4.42:1 and 4.18:1).
- Links and More reach a 24px target.
- `.feat` lost its glass blur and shadow, keeping the hairline only.
- Featured, row and skill prose is capped at `--measure` (it ran to about 130 characters).

Measured by script on all four pages in both themes:
- Lowest contrast 4.71:1 (normal) and 4.68:1 (Elmo).
- One `h1` per page, no skipped heading levels, no load errors.
- No horizontal scroll at 390px; expandable rows are 99px+ tall there.

Blur and grayscale tests were run on Projects. The row-title buttons measure under 24px on their own, but their `::after` covers the whole row, so the target is the row.

## Shop (2026-10-25)

**Decision.**
- **New piece:** "Not My Problem (Digital Collage, 1 of 1)", $999, sold out like the rest. It's the owner's photo of themself walking away from a burning car with an ice cream. Its square crop centres right (`focus: '84% 50%'`) so the subject isn't cut off. It lives only here, where the shop's sold-out joke gives it context, not anywhere a visitor meets it cold.
- **Featured lot:** The Whole Collection leads the page as a wide card (art 3fr, text 2fr) with "All eight pieces, in one lot." The eight singles sit below in a 4 × 2 grid (2 × 4 on phones), with rows of equal height.
- **"Sold out" moved off the art** onto the price line ("~~$120~~ · Sold out"), since the art is the content. The click stamp stays as the payoff. The resting dim eased from grayscale 40% / brightness 0.76 to 15% / 0.9.
- **Tagline** is neutral (`--text-muted`), since ruby is for links and the primary action.
- **Card titles** are spans, not headings, because the card is a button.

Measured: lowest contrast 5.54:1 (normal theme) and 4.73:1 (Elmo), no horizontal scroll at 390px.

**Addition (2026-11-08).** Ninth piece, "Gyro (Digital Fan Art)", closes the page as a second wide card below the grid (`closing: true`). It is landscape, and a ninth single would leave an orphan in the 4 × 2. The lot's note now says nine. The served JPG is a 4:3 crop of `assets-src/art/gyro-flat.svg`, the figure alone in the owner's flat colors; the stock photo and its watermark from the original are gone, so don't reintroduce them.

**Gyro fist ink (2026-11-08).** Traced paths stay (the owner prefers the reference's real line paths), but the fist is rendered at contour weight, not the neck's crease weight: at the owner's direction, three finger lines and the split under the thumb, all routed along the reference's own ink (the owner's markup only chose which lines, and its strokes are not drawn): the pointing/middle line stopped at y 846 before its heavy end, the middle/ring line, the last-finger line, and a thick black gap under the thumb (up to 12 px) that splits into a line up to the thumb tip and a short lower branch. Finger lines use the measured width, 3-6 px. The hand silhouette and fills do not change, apart from a small skin fill under the traced thumb line. Why: hairline strokes floating inside the fill read as scratches on a lump; the reference carries the fist with bold contours and solid wedges, as do the owner's own eye strokes.

**Gyro jaw and fist contours (2026-11-08).** The jaw stroke now follows the boundary of the neck-shadow fill (`flats-6`) with only light smoothing, so the line and the color change coincide. Six more hand lines from the owner's second markup are in `hand-contours`, located by the markup and shaped by the reference panel: top of the thumb, the band's continuation to the last-finger line, the fingertip contour, the knuckle line, and three outer-edge contours. The outer-edge contours take the panel's shape but are seated on the art's silhouette (the panel's edge sits up to 6 px inside it), so no skin sliver shows outside the line. Built by `assets-src/art/tools/hand7.py`.

**Sketches (2026-11-23).** Eight drawings (seven 2018 sketch photos and one later portrait) fill two more grid rows, making 4 × 4 (2 × 8 on phones), so the lot's note now says seventeen: Surfin' ($65), Jailbreak ($85), Under the Arches ($110), Daydream ($220), Mr. Knot ($250), Ice Age ($320), Round Glasses ($400) and Lion ($600). They're placed so prices climb and the grid still ends on Not My Problem. The whiteboard pieces carry "Since Erased" in their titles, which is true and fits the sold-out joke. Mr. Knot is an invented persona. Daydream's and Round Glasses' sitters are unnamed and unidentifiable, so don't add names. The owner rejected "Feet Up" as a title. The photos are cleaned by `assets-src/art/tools/clean_sketches.py` from the originals in `assets-src/art/sketches/`: each is divided by its own paper or whiteboard (which removes glare, sun and the yellow cast), levelled to white paper and dark marks, and padded with white to a square rather than cropped through the drawing. Lion gets only a smooth vignette fit, because local flattening washes out its broad graphite shading. Daydream's faint contour is thickened by 1 px. Tape on the portrait is whited out. Add or remove grid singles four at a time.

**Frog, whole (2026-11-23).** The old `kermit.png` was a crop showing only the body, straw and glass. The owner wants the whole frog. The card is now `kermit.jpg`, built by `assets-src/art/tools/kermit_card.py` from the full painting (`assets-src/art/kermit-full.png`): head to glass, centred on a blurred, dimmed extension of the painting, since a tall piece can't fill a square any other way.

**Gyro, original (2026-11-23).** At the owner's request, `gyro.jpg` is now the owner's original 2021 flat art (`assets-src/art/gyro-original.png`), built by `assets-src/art/tools/gyro_original.py`. The traced linework, finger lines and hand contours from 2026-11-08 are gone from the card (the SVGs stay in `assets-src/art/` but are not used). The stock photo, plank and jar are painted out with the background red, and the crop matches the old card. Don't bring back the finger lines or the stock photo.

## Games (2026-11-23)

**Decision.** A Games tab after Shop: `/games` is a 2-up card grid (1-up under 560px), and `/games/:slug` is a player page. Games are entries in `src/data/games.ts`, so adding one means adding one entry. React games register a lazy component in `src/games/registry.ts`. Unity WebGL builds are static files in `public/game-builds/<slug>/`. They are not in `public/games/`, because `/games/*` is a React route and the Vercel rewrite has to leave the builds alone.
- **Cards are links, not buttons.** The whole card goes to the player page. There's no Play button on the card, so the grid has no second click target and no "Play" that does nothing while a game is still being revived.
- **Paper frame.** The art sits on a `--light-cream` paper backdrop. The recovered 2021 sprites have transparent backgrounds and dark outlines that would disappear on the site's dark ground. A game with no art yet shows its title, set in Playfair on the same paper.
- **Play gate.** The player page loads nothing heavy until the visitor presses Play. A WebGL build then loads in an iframe with a Full screen button, and a React game mounts its lazy chunk. A game that isn't playable shows its art and a "being revived" note. A `desktopOnly` game on a touch-only device shows a note instead of a Play button.
- **Site music.** When a game starts, the site's easter-egg music is muted once, and it's restored when the visitor leaves the page if it's still muted then. If the visitor turns it back on during play, the page leaves it on.

Rejected: a Play button on each card (two targets per card, and a dead button while a game is being revived) and putting builds under `public/games/` (it collides with the route).

**Workout Simulator (phase 2).** A React game in `src/games/workout/`, laid out full-bleed like the 2021 original rather than in a card: the scene fills the page, the lifter is centred, the score panel is top-left, the shop tiles run down the left (a bottom bar on phones), and sound sits bottom-right. The player page switches to this full-bleed path through `.game-stage.is-full`.
- **Meets are the rebirth.** Each meet resets Gains, equipment, robots and technique. Medals (+10% each) and perks stay. Each meet needs ×3 the Gains of the one before.
- **A meet is a battle (2026-11-24).** The owner asked for a Pokémon-style fight in place of three attempts. A full-stage VS screen (CHAD vs that meet's rival) slams in for about 2 s; a tap skips it. On portrait stages the diagonal runs across the screen. In the battle, the rival stands top right with his card top left, CHAD stands bottom left with his card on the right, and a paper text box along the bottom narrates and holds the buttons. The box has a fixed minimum height, so the fighters don't resize between phases. Each rival is one of the lifter drawings, mirrored, in his own look (see "Rival looks and boots"). Rules live in `battle.ts`:
  - Cred is HP, and both sides start at 100. Each round opens with rock-paper-scissors (ties replay). The winner picks Light, Heavy or Max (90 / 100 / 105% of max; stakes 20 / 30 / 50) or hands the pick to the other side. The rival is greedy: mostly Heavy or Max, and more so when he's ahead.
  - Both lift the same weight. CHAD uses the needle meter. The rival's lift is a roll: about 85 / 65 / 45% success, +2% per meet. Both make it or both miss it: no change. One misses: they lose the stake. The picker carries the risk: they lose 1.5× if they're the one who misses, and win back half the stake if they make it while the other side misses. The stakes were sized by simulation so a battle runs about 5 to 7 rounds.
  - **Rivals rhyme with CHAD (2026-12-09).** The owner asked for rhyming names in place of DAHC, set in `RIVALS` in `battle.ts`, in meet order: SAD TAD (Local; weak body, washed-out blue), DAD (County; normal, pale grey-white), BRAD (State; normal, orange), PRATT (Regional; strong, green), VLAD (National; strong, gold bar, purple), MAD CHAD (World; CHAD's own current sprite, the red evil twin) and THAD (Open #1; normal, gold bar). The Opens cycle through all seven again. Each has one gameplay quirk, set in `battle.ts` and shown as a hint in the round-1 line: SAD TAD never goes Max and, when he wins the throw, half the time hands you the pick; DAD throws what you threw last round (from round 2); BRAD always goes Max; PRATT narrows your green zone 15% on the lift after one he makes; VLAD sweeps your needle 25% faster on Heavy and Max; MAD CHAD counters you if you throw the same move twice in a row; THAD always goes Heavy and has +10% make odds (cap 95%). Round 1 opens with his name, a one-line tag and the hint. Everything else (stakes, odds, rules) is the same for all of them.
  - **Rival looks and boots (2026-12-09).** The owner asked for natural skin and a look per rival, so the one CSS filter over the whole sprite is gone. Each rival is drawn as layers cut from the same drawings (`assets-src/games/tools/workout_parts.py`): the sprite as drawn (skin and bench untouched, only a soft glow in his colour), his tints on the shirt, the shorts and the bar and plates (grey shading layers multiplied by the tint, so rims and outlines keep their shading), and his own boots on top. The boots are Gemini (Nano Banana) edits of CHAD's Timberland cut-out, at the owner's request, cut off white and aligned to CHAD's boot box: SAD TAD grey canvas high-tops, DAD plain white dad sneakers (no logos), BRAD neon runners, THAD gold sneakers, PRATT black combat boots, VLAD red-and-black lifting shoes. MAD CHAD wears CHAD's own Timberland cut-out recoloured deep red and black (a baked recolour, no generation), so the twin is in CHAD's boots. DAD also has a white tuft of hair on the crown, drawn flat with a black outline and kept behind the arm and the near plate. Looks live in `rivalArt.ts`; `RivalSprite.tsx` draws them. A rival beaten at a meet leaves his look (tints and boots, not the hair) in the Locker on the Meet tab, where CHAD can wear it; the save keeps it in the optional `skins` / `skin` fields.
  - The battle ends when either side reaches 0 cred. A win with at least 60 cred left is 1st, at least 30 is 2nd, anything else is 3rd. A loss pays 1 medal. Medals use the old formula, with made lifts capped at three. The meet locks after the first judged lift, so a reload forfeits. "Not yet, keep training" is offered only on the round-1 throw.
- **Overheating robots (2026-12-09).** Every 45 to 60 s, while the player has tapped in the last 20 s and owns a robot, one robot on the turf turns red, jitters and steams. It's a real button ("Vent the overheating robot"); tapping it never counts as a rep. Venting gives a 15 s burst on that tier's income at ×3, or on all robots at ×2 if it was a Model S, shown as a timer chip over the robot. Ignored for 10 s, it cools with no reward. Not saved. Numbers live in `fever.ts`. Sim: ~7 to 10% faster meets with an 80% catch rate.
- **Drop Set (2026-12-09).** A slim Pump meter under the streak pill fills with Perfects (15 for full, Good counts half, off-beat empties it). Full starts a 10 s Drop Set: the beat is 25% faster, Perfect and Good windows are 20% tighter, Perfects pay ×2 more, the stage flashes on the beat (off under Reduce Motion) and the music gains a sub-bass layer. Start and end are announced. Not saved. Sim: ~8 to 12% faster for good and expert players, ~0 for casual; both bonuses together stay near 15%.
- **Whole-number scoring, no formula readout.** Perfect ×5, Good ×2, off-beat ×1, plus a streak bonus. The playtest rejected showing a per-rep formula.
- **Gym TV.** It plays the owner's Flipnote videos muted (youtube-nocookie) on a set hung from the ceiling in the top-right corner and turned toward the room, so it reads as part of the gym rather than as UI for the player. There's no caption; "Watch on YouTube" appears only on hover or focus. It loads only after the first rep and never counts as a tap. Three tapes are unlocked at the start and one more after each meet. While a tape loads, and for about half a second on every tape change, the screen shows grey static, as if the set were changing channel (still static under Reduce Motion).
- **Skill tree.** Equipment and Technique are one hex-grid "Skill Tree" with the lifter at the centre. Gear winds around it in order, then a repeatable Plates hex; technique hangs off the outer ring. Owned hexes are lit, buyable ones show their cost, the next step out is a "?" fog hex, and anything further is hidden. Hover or focus shows the exact stat change; on touch, a first tap shows it with a Buy button. Costs and effects match the old shops, and saves are unchanged.
- **Robot station is always visible.** Before the first robot is bought, a faded Robo-Helper button buys one or opens the Robots shop. On wide stages it sits bottom-right, clear of the shop flyout.
- **Robots spread over the turf.** `field.ts` places bought robots on the turf to the left and right of the lifter in two zig-zag rows, keeping them above floor panels (the sound controls, the phone tab bar). Back-row robots are smaller, and each tier is bigger than the last (×0.78, ×0.94, ×1.10, ×1.28). Every owned tier gets at least one sprite, with at most 10 sprites; the Robots tile shows the full count. Phones have no room beside the lifter, so robots stand in one row in front of it. Only Robo-Helpers turn into the yellow Model S. A robot lift is a hard cut between its two frames, so both are never shown at once.
- **Art and sound.** Only the owner's drawings plus flat UI. All sound is WebAudio (no audio files), muted by default. The Perfect ding climbs C5 D E F G A with the streak, then holds at A5 (880 Hz). It's modelled on the site pet's combo chops, which climb six semitone steps from about F5 to A♯5 (~950 Hz) and then hold. The earlier two-octave climb topped out at C7 and was too shrill.
- **Juice (2026-12-09).** Weight and light from CSS and DOM only, on the same drawings. On a Perfect rep the lifter's sprites squash from the floor (1.04 × 0.96, then settle, 180 ms; Good is smaller). Soft elliptical ground shadows sit under the bench and each robot and tighten while the bar is up. Robots lift on random phases, except in Lockstep (below). `fx.ts` keeps a pool of 16 particle divs (transform and opacity only, no pointer events): chalk off the hands on Perfect, sweat at streak 15+, antenna sparks when a robot lifts (one burst per 350 ms at most). The meet hall is dimmed, with a blurred, screen-blended spotlight cone on each fighter, a warm-white rim on CHAD that pulses while the needle sweeps, and a rim in the rival's `--bt-ink`. Reduced motion turns off the particles, the squash, the shadow motion and the pulse.
- **PR poster (2026-12-09).** A Share button on the Meet tab (under the Locker) draws a 1080×1350 PNG on an offscreen canvas (`poster.ts`): CHAD in his equipped look, an auto-title built from the save (meet tier + lift + noun, e.g. "Regional Bar Problem", the same for the same save), medals, best meet lift and the highest rival beaten. Where `navigator.canShare` accepts files it opens the share sheet; otherwise it downloads `chad-pr.png`. Cancelling the share sheet is silent.
- **Daily Exhibition (2026-12-09).** One per local date, on the Meet tab. `dailyRival.ts` seeds a PRNG from the date and remixes a rival: a rhyming name (e.g. PLAID CHAD), a quirk and another rival's look (`Rival.skin`). The battle runs 3 rounds in the normal `Meet.tsx` via its optional `exhibition` prop. All of the rival's draws (throws, picks, lifts) come from the seed, and his odds are fixed at meet 3, so everyone faces the same rival; only CHAD's own play differs. It never calls the meet lock, ends the run, or touches medals or perks. One try a day: the first judged lift saves a "walked out" record, so a reload can't replay the seeded rival, and the result replaces it. The optional `daily` save field stores the date, the W/L/D result and an emoji recap with a Copy button (a selectable textarea when the clipboard is blocked).
- **Daily streak and poster stamps (2026-12-09).** Finishing a Daily Exhibition with a W, L or D on local date D makes the streak one higher if the last finish was D-1 and resets it to 1 otherwise; dates are compared as local YYYY-MM-DD keys (`prevDay` in `dailyRival.ts`), never as 24 h gaps. A "walked out" day is not a finish. The optional `daily` field gains `streak`, `best`, `wins` and `last` (the last finished date), all parsed defensively, so old saves count as no history. The streak shown is live: 0 if neither today nor yesterday was finished. The Daily card shows 7 pips (filled = min(streak, 7)) and "N-day streak", hidden at 0. The poster draws only the highest stamp earned by best streak, flat on the canvas: 3 days a red outlined "3-DAY STREAK", 7 a "7-DAY RAT", 14 gold corner brackets plus "14-DAY STREAK", 30 a gold "30-DAY IRON" plate. It sits low left over the bench leg, clear of CHAD's head and the title. The recap adds "🔥 N" from a streak of 2. Daily still never touches medals, perks or the meet lock. Check: `dailyRival.check.ts`.
- **Robot Lockstep (2026-12-09).** While the streak is 15 or more (the sweat threshold), every visible robot sprite except the overheating one lifts in unison, once a beat, phase-locked to the beat clock (a hard frame cut, so it also runs under Reduce Motion). Each synced sprite adds +2% to manual tap Gains (at most 10 sprites, so +20%), added to the streak bonus and not multiplied with Drop Set's ×2 Perfects. A "Lockstep +N%" chip sits under the streak pill and is announced once through the live region. With sound on, a quiet metallic clank plays on each off-beat. When an off-beat tap drops the streak below 15, the robots go back to random phases with a short descending clatter. Robots with no sprite on screen add nothing. Not saved.
- **Icons from the drawings (2026-12-09).** The Meet tile's medal is a gold plate and the Robots tile shows a robot head, both cropped from `art/srobot-1.webp` into `art/icons/` (1× and 2×). On phones, the bottom tab bar shows them as small leading icons (`icons.css`). The flyout sheet sits above the robot field (z-index 3), so robots no longer walk over it on phones.
- **One tab plays at a time (2026-12-09).** Two open tabs used to overwrite each other's save every 5 s. Now each tab that starts the game writes its id to `workout-sim:tab`. The tab it replaces saves once, stops saving and shows "Open in another tab" with a Play here button over the backdrop. The new tab picks up that last save (for 3 s after it starts) and reloads from it. Play here takes the game back the same way. A meet that was running in the old tab counts as a forfeit, as a reload does.
- **Grinder (2026-12-09).** The band just outside the green (0.05 of the meter on each side, the old 1-white-light stop) is now amber. A stop that scores exactly 1 white freezes the needle and swaps Press for a big GRIND! button with a fill bar and a draining clock: 6 / 8 / 10 presses for Light / Heavy / Max within 1.8 s (pointer, Space or Enter; key repeat ignored). Locking out is a made lift with 2 white and 1 red, and CHAD pays 5 cred for the ugly rep with that round's settle (never below 1 from the penalty alone); time out is no lift with 1 white, as before. A strained rising sawtooth hum plays while grinding (WebAudio), and CHAD's sprite jitters (transform only, off under Reduce Motion). The meet lock still fires on the first stop, and it works in the Daily Exhibition. Rules in `battle.ts`.
- **Smelling Salts (2026-12-09).** One use per battle, in the normal meet and the Daily Exhibition. A "Salts ×1" pill sits beside Press during the lift. Tapping it (never a press) slows that lift's needle ×1.25 and widens the green ×1.2, continuing the sweep from where the needle is; amber stays 0.05 outside the new edge. Sniff-and-ping sound. Then the pill reads "Salts used". Not saved, and hidden under Raw.
- **Open circuit stipulations (2026-12-09).** From meet 6 (the Opens), never in the exhibition. Before the VS screen a Rules phase offers Standard rules plus 2 of 4 stipulations, rolled from the meet number so a reload shows the same two: Sudden Death (both start at 50 cred, medals ×1.25), Ego Lifting (no Light for either side, ×1.25), Blind Spot (needle hidden in 0.3 to 0.7, ×1.5), Raw (no Salts, no Grinder, amber hidden, green ×0.9, ×1.5). The multiplier applies, rounded, only on 1st or 2nd place. The place thresholds are 60% / 30% of the starting cred, so Sudden Death can still earn 1st. The back-out is offered on the Rules phase too. The stipulation shows on the round-1 line, in the round header and on the result card; stipulations won at 1st or 2nd are saved in the optional `stips` field and stamped as small red badges on the PR poster.
- **Robot tiers 5 to 7 (2026-12-09).** Hydraulic Colossus (91,000, +4,096 per cycle), Forge Engine (1,040,000, +32,768) and Orbital Spotter (11,900,000, +262,144) follow Titan Frame: output ×8 and base cost about ×11.4 per tier, price growth still 1.15 per copy. `robots` holds 7 counts; an old 4-entry save loads with the new tiers at 0, and Crew still starts a run with 3 Robo-Helpers only. **Placeholder art:** there is one robot drawing, and Titan's 1.28 scale is the biggest that fits the turf, so tiers 5 to 7 reuse it at 1.28 and differ by a flat CSS tint (teal, violet, orange; sepia first, then hue-rotate, because the sprite is grey) on `.wk-bot.is-t4/5/6` and on the same tier's Robots tab icon. An overheating one still turns red. Replace with the owner's own drawings when they exist.
- **Skill tree: robot, rhythm and meet-prep nodes (2026-12-09).** Nine one-time technique nodes, bought with Gains, reset each meet, each with its exact numbers on hover or tap. Robot branch, off Robot Mirroring and needing a robot: Oil Change (1,500, robot income +25%, also offline), Overclock (3,000, vent bursts 25 s not 15 s), Assembly Line (3,500, price growth 1.15 to 1.12, after Oil Change) and Night Shift (2,000, offline robots earn 75% not 50%, after Oil Change). Rhythm branch, off Timing Drills: Second Wind (1,200, an off-beat halves the streak, rounded down, instead of zeroing it; `broke` now reports the streak lost, so the pill shake and the 5-plus "broke" sound fire on a loss of 5 or more), Lockstep Drill (2,200, after Second Wind: robots join your beat at streak 12, not 15; the sweat threshold stays 15) and Longer Drop Sets (3,000, Drop Set lasts 15 s, not 10 s). Meet prep, off Endurance Sets: Extra Salts (4,000, 2 charges, each applying its own ×1.25 slower needle and ×1.2 wider green, so two stack) and Grinder Grip (3,000, grind window 1.8 s to 2.5 s). Prices sit between the old 150 and 6,000 steps. The meet-prep nodes count in the normal meet only: the Daily Exhibition is the same for everyone, so it ignores them. Grinder, Salts and stipulation numbers are otherwise untouched.
- **Skill tree layout for 21 hexes (2026-12-09).** The map is now sized to the nodes (their bounding box plus one hex) instead of a fixed radius-2 honeycomb, with faint background cells out to radius 3. Hexes shrink to fit down to a 28 px circumradius, then the box scrolls. At 375 px wide the hexes are about 65 px across and everything fits with no scroll; on a 1280 × 800 desktop they are about 51 px and fit too. Fog and hidden rules are unchanged.
- **Settled with the owner (2026-12-09).** The name stays Workout Simulator. The order the Flipnote tapes unlock doesn't matter. The old questions about the rhythm game's early edge and Explosive Press needing Wraps or the Belt are dropped; both stay as they are. Still to come from the owner: a hand-drawn gym backdrop, and maybe more traits for the meet rivals (e.g. tears for SAD TAD).

## Contact (2026-10-25)

**Decision.** Option A of three, email first.
- **Layout:** one column, 34rem wide. The address is the focal element (30px, 24px on phones), with "Email me" as the one solid button and "Copy address" as the outline button (it confirms "Copied" in place).
- **Links:** LinkedIn and GitHub links with their marks (`SocialIcon`, Simple Icons paths, CC0) and the phone number sit in a quiet row with no labels.
- **Form:** after a hairline, an `h2` "Or send a message" and the form. Its labels are sentence case, and Send is an outline button (the paper plane is unchanged).
- **Copy:** the intro drops "Open to AI/ML engineering and research roles", since no role labels go on the site (see `site-positioning`).

Rejected: side by side, rebalanced (it stacks into this on phones anyway), and form first (it contradicts "email is the fastest way").

Density: Balanced, the site standard.

**Icons (Gate 3, option B of three):** a ruby `--accent-fill` tile (26px, 8px corners) around a 14px mark in `--on-accent`, which is white normally and near-black on Elmo's orange. The marks themselves keep brand-allowed colours; LinkedIn's and GitHub's guidelines ask that the logos not be recoloured. Hover deepens the tile to `--accent-fill-strong`. Mark contrast is 6.8:1 normally and 11.5:1 on Elmo. Rejected: neutral marks (no custom colour) and recoloured ruby marks (against both guidelines).

**Phone number:** it stays public. It's a Google Voice number, so it has spam filtering and is easy to replace.

## Experience (2026-10-25)

**Fix route, not a redesign.** The deck (desktops ≥ 900px with a mouse and motion allowed) and the timeline (everyone else) are both kept. The check scored about 6/10 before these fixes:
- Role headings are `h2` in both versions (they skipped from `h1` to `h3`).
- Role titles go from ruby to `--text-light`, with the organisation in `--text-muted`. The Elmo role title had been 4.42:1.
- The deck's organisation line and bullets are neutral.
- Timeline dots are `--text-faint`. Ruby marks only "where you are": the current role (`.is-current`), the linked or hovered card (a ring, no glow), and the rail's active year.
- The timeline cards lost their glass blur and shadow (hairline only, as on the featured cards).
- Text sizes are on the scale (1rem, 0.875rem, 0.75rem and 1.125rem), and paragraphs are capped at `--measure`.
- The 2024 REU entry now says the work was presented at IEEE Big Data 2024 and accepted for publication at IEEE Big Data 2026. The bot knowledge was rebuilt.

Measured after the fixes: lowest contrast 5.54:1 (normal) and 4.73:1 (Elmo) across the deck, the reduced-motion timeline and the phone timeline. No heading skips, no errors, no overflow; rail buttons are 30px.

## LegacyScribe page (2026-10-17)

**Decision.** `/LegacyScribe` is a standalone light product page in the SPA, not a portfolio page: hero option A's look (white, SF stack, system blue, no Playfair, no red/gold), rendered without the portfolio nav, chat widget or pet, tied back to the portfolio by one "← gmango.dev" link. Eight sections, six of them with a small demo that plays once on scroll-in and is static under Reduce Motion. Every number comes from `docs/bench-results.md` or `CLAUDE.md` in the LegacyScribe repo and is labelled "on my voice, on an M5"; the release version and zip size are read live from the GitHub releases API, never typed in.

Why not the site theme: the live site is a red gradient with gold accents (`global.css`), which reads as a personal portfolio; the audience here (testers, judges, people leaving Wispr Flow or Superwhisper) needs a page that reads as a Mac app's. Why off-nav: the nav is the portfolio's segmented control; the page is linked from Projects instead, as decided.

Fixed inputs: `/Users/shankyshako/Documents/Homework/AI/LegacyScribe/.claude/site-mock/render.html` (frame A is the hero, frame C's table is the comparison), `README.md`, `PRIVACY.md`, `install.sh` in the same repo.

### Sections, in order

1. **Hero** (A). Left: `h1` "Talk, and it's typed. On your Mac."; sub-line as in A ("Hold Right ⌥, say it, let go. LegacyScribe writes what you meant into whatever app you're in, with the ums and false starts taken out. Speech recognition and the AI run on your Mac. Free and open source."); install block (item 9); Download button + note; facts row "Free, MIT licence · Works offline · No account". Right: `HeroDemo`.
2. **Modes.** Eyebrow "Three ways to paste"; `h2` "One dictation, three results." `ModesDemo`. One line under: "Switch with ⌃⌥, like ⌘-Tab. Clean is the default."
3. **Compare.** `h2` "We do it, <s>but like</s> better." Sub-line: "Wispr Flow and Superwhisper dictate too. The crutch word is struck out because LegacyScribe's Speech Coach would count it." Then frame C's table (rows Price, Speech recognition, AI clean-up, Source code, Meeting notes; LegacyScribe column first and tinted) and the source line "From each app's website, 17 October 2026." No rows beyond C's five: nothing unverified about competitors.
4. **Speech Coach.** Eyebrow "The better part"; `h2` "Hear your own habits." `CoachDemo`. Copy: "Off by default. It listens to your own History recordings on your Mac and counts fillers, crutch words, hedges, restarts, pace and pauses, with clips of you saying them next to a clean sentence of yours."
5. **Numbers.** `h2` "Measured on my voice, on an M5." `Numbers`: WER bars + facts. Footnote: "20 of my own clips, 3 warm runs. Method and every table: docs/bench-results.md" (link to the file on GitHub).
6. **Private mode.** `h2` "Nothing leaves the Mac unless you say so." `PrivateDemo` + three facts from PRIVACY.md: speech recognition, Notes and the coach always run on the Mac; text goes out only if you choose a cloud AI with your own key; no account, analytics or crash reporting. Link "Everything stored, read and sent: PRIVACY.md".
7. **More** (static grid, six cards, one line each, from README copy): Spoken instructions ("Legacy, make this friendlier" rewrites the selection); Notes (tap once, talk for up to 2 hours, speaker labels, trim a tangent out of the notes); Fits the sentence (lowercases mid-sentence, fixes spacing); Nothing lost (Esc has Undo for 30 s, failed dictations are kept with Retry); Code talk ("slash review" reaches the assistant as `/review`); Read-aloud practice (280 sentences covering all 39 English sounds).
8. **Get it** (footer). Install block again, Download button + Open Anyway note, FAQ (four `<details>`: "Why does macOS block the download?", "What does it need?" (Apple Silicon, macOS 26; Cohere is a 1.4 GB download and ~2 GB of memory while loaded, unloaded after each dictation; the recommended 4B rewrite model wants a 16 GB Mac, the 1.7B runs on 8 GB; Apple Speech and Parakeet take under 100 MB), "What is sent where?", "Who made it?"). Credit line: "LegacyScribe is a fork of Hex by Kit Langton (MIT). Built by Genova Mongalo; entered in UMKC Hack-A-Roo, 13 November 2026." Links: GitHub, Privacy, Changelog, Report a problem (GitHub issues), "← gmango.dev" (to `/projects`).

Cut from the candidate list: a Notes demo (two chips appearing is not a demo anyone reads; one card in §7 carries it), a separate Legacy-instructions demo (same), a separate open-source section (folded into §8), vocabulary/practice detail.

### Demos: exactly what each shows

Shared hook `usePlayOnce(ref)` → `{ phase: 'idle' | 'playing' | 'done', reduced: boolean }`. `reduced` = `prefers-reduced-motion: reduce`; when true `phase` is `'done'` from the first render and nothing animates. Otherwise an IntersectionObserver (threshold 0.4) flips `idle → playing` once and disconnects; the component schedules its steps with `setTimeout`s cleared on unmount. The hero starts 400 ms after mount instead (it is on screen). Each demo is a fixed script with no randomness. After `done`, a small text button "Replay" (13 px, muted) appears under the demo; it re-runs the script. All motion is `opacity` and `transform` only.

- **HeroDemo** (frame A's window, ~4.6 s): the field is empty; capsule bars scale in height on a 120 ms loop while "recording"; caption words appear one every 170 ms from the list `so um let's move the demo to friday no thursday at two and uh I'll bring the poster`, the newest word at 55 % opacity, earlier ones solid. Then the capsule stops and tints blue for 500 ms (transcribing) and purple for 500 ms (rewriting); the caption fades out (200 ms); "Let's move the demo to Thursday at 2. I'll bring the poster." fades into the field with the blue highlight, which fades out over 600 ms. End state = frame A exactly, caption shown static beneath with the label "What you said, as the live caption showed it". Reduced motion shows the end state at once.
- **ModesDemo**: a mode bar of three pills (Raw · Clean · Prompt) with a sliding selection (transform, 220 ms); left column "You said" with the raw text, right column "Pasted as <mode>". Text for the three: Raw `okay so um I need the login page to remember the email no actually remember the whole form and uh can we also add a test for the empty email case`; Clean `I need the login page to remember the whole form. Can we also add a test for the empty email case?`; Prompt `1. Make the login page remember the whole form, not only the email.` / `2. Can we also add a test for the empty-email case?`. On play it steps Raw → Clean → Prompt, 1.6 s each, text crossfading (180 ms); then the pills are clickable. Reduced motion: Clean selected, pills clickable, instant swap.
- **Compare strike**: `<s>` with `text-decoration: none` and an `::after` line 2 px, `transform: scaleX(0)` → `scaleX(1)`, origin left, 450 ms, starting 250 ms after the heading's `.reveal` fires; the struck words go to the muted colour at the same time. Reduced motion: drawn.
- **CoachDemo** (3 s): transcript line `so um I think we should like move the meeting to uh Thursday`; a word-by-word highlight passes left to right (each word 100 % → 60 % opacity as the "playhead" leaves it); when it passes um/uh/like each gets an orange underline mark and the counters tick: Fillers 0 → 2, Crutch words 0 → 1. Beside it a card "A clean sentence of yours": `Let's move the meeting to Thursday.` (static). Reduced motion: end state.
- **Numbers**: three bars, lower is better, labelled with the value: Cohere Transcribe 5.3 %, Parakeet v3 8.8 %, Apple Speech 8.8 % (word error rate, 20 clips). Bars `scaleX` from 0 over 600 ms on reveal; reduced motion: full. Facts under the bars: Cohere ~320 ms per 10 s of audio; Parakeet v3 ~73 ms; on-device rewrite (Qwen3 4B, 4-bit) 0.4–1.5 s for a dictation of up to 55 words, 2.9 s for 107; live caption first word a median 0.74 s after you start speaking (5 clips, in-app test). No other numbers.
- **PrivateDemo** (3 s): a toggle "Private mode" slides on (knob transform, 250 ms); a lock appears on a small menu-bar icon (opacity); four stage labels Recording → Transcribing → Rewriting → Pasted light up in turn (opacity), while the line "Network connections opened: 0" stays 0 throughout. Caption: "Checked by a test that samples the app's sockets every 10 ms during a real dictation." Reduced motion: toggle on, "Pasted" lit, 0.

### Motion rules (impeccable-slop)

Purposeful only: every animation shows a thing the app does. Transform and opacity only; no colour-cycling, pulsing dots, glows, marquees, parallax, hover lifts, or counters that run for decoration. Each demo plays once on scroll-in; the only repeat is the user's Replay. Durations 150–600 ms per step, easing `var(--ease)` from `global.css`. `prefers-reduced-motion: reduce` → every demo renders its end state, the strike is drawn, bars are full, `Reveal` already handles itself. Nothing autoplays sound. Section reveals reuse the existing `Reveal` component (one per section, no per-card stagger).

### Visual system

White `#fff` page, text `#1d1d1f`, secondary `#3a3a3c`, muted `#6e6e73`, hairlines `#d2d2d7`, panel `#f5f5f7`, button `#0071e3` (hover `#0077ed`), check green `#1a7f37`, orange marks `#c25400`, caption/code block `#1d1d1f` with `#f5f5f7` text. Type: `var(--font-ui)`, 16 px/1.5; `h1` 52 px/1.08 (36 px under 640 px), `h2` 34 px/1.15 (28 px), eyebrow 13 px uppercase tracked. Radii 8/10/12 px; one soft shadow on windows (`0 1px 3px rgba(0,0,0,.18)`). `.key` as in the mock-up. All page CSS is scoped under `.ls-page` and overrides the global `h1`/`h2`/`a`/`:focus-visible` styles there (no gradient text, left-aligned, focus ring `#0071e3`). Content width 1120 px (`--content-w`), section padding 72 px / 20 px on mobile. Elmo mode has no effect on this page.

### Global chrome on this route

In `App.tsx`'s `Shell`, `const product = /^\/legacyscribe\/?$/i.test(pathname)`. When `product`: render `<main key={pathname} className="route-enter">` with the `Routes` and no `.container`/`Nav`; still render `<AudioBar />` (its decks must stay mounted; the bar only shows if the visitor started the music themselves) and `<DesktopPet />` (add `'/LegacyScribe'` to `BANISHED` in `DesktopPet.tsx`, lowercase-insensitively: change the `Set.has` checks to a helper that lowercases); do not render `<ChatWidget />`. An effect sets `document.documentElement.dataset.page = 'legacyscribe'` and removes it on cleanup; `legacyscribe.css` uses `:root[data-page='legacyscribe'] body { background: #fff; color: #1d1d1f; } :root[data-page='legacyscribe'] body::before { display: none; }`. The route's own top bar: icon + "LegacyScribe" (not a link), anchors "Compare", "Privacy", "GitHub", and "← gmango.dev" right-aligned; not sticky.

### Install line, Download, Open Anyway

- Short install: `curl -fsSL https://gmango.dev/LegacyScribe/install | bash`. `vercel.json` gets, in the existing `routes` array (that array already coexists with `rewrites`, so use the same mechanism rather than a new `redirects` key): `{ "src": "/[Ll]egacy[Ss]cribe/install", "status": 307, "headers": { "Location": "https://raw.githubusercontent.com/ShankyShako/LegacyScribe/main/install.sh" } }` and `{ "src": "/legacyscribe", "status": 308, "headers": { "Location": "/LegacyScribe" } }`. Add `LegacyScribe/install|legacyscribe/install|` to the rewrite's negative lookahead as a second guard. curl's `-L` follows the 307.
- `InstallBlock` (used in §1 and §8): dark code block with a non-selectable `$ ` prefix, the command wraps on narrow screens (`overflow-wrap: anywhere`, no horizontal scroll), Copy button → "Copied" for 1.6 s via `navigator.clipboard.writeText`.
- `useLatestRelease()`: `fetch('https://api.github.com/repos/ShankyShako/LegacyScribe/releases/latest', { headers: { Accept: 'application/vnd.github+json' } })` with a 4 s AbortController; pick the asset whose `name` matches `/^LegacyScribe-.*\.zip$/`; return `{ url, version: tag_name without the leading v, sizeMB: Math.round(size / 1e6) }` or `null`. Download button: with data, `href = url`, note "LegacyScribe <version> · Apple Silicon, macOS 26 or later · <sizeMB> MB"; without (pending or failed), `href = https://github.com/ShankyShako/LegacyScribe/releases/latest`, note "Apple Silicon, macOS 26 or later". No spinner, no layout shift (reserve the note's line).
- Open Anyway note under every Download button: "The app isn't notarized yet, so macOS blocks a browser download the first time: open it once, then System Settings → Privacy & Security → Open Anyway. The curl line checks the signature itself and skips that step."

### Files

New: `src/pages/legacyscribe/LegacyScribe.tsx` (page, composes sections), `HeroDemo.tsx`, `ModesDemo.tsx`, `CoachDemo.tsx`, `PrivateDemo.tsx`, `Compare.tsx`, `Numbers.tsx`, `InstallBlock.tsx`, `usePlayOnce.ts`, `useLatestRelease.ts`, `legacyscribe.css` (imported by the page only); `public/image/legacyscribe-icon.png` (copy of `.claude/site-mock/icon.png`, 256 px); `public/image/legacyscribe-og.png` (1200×630: icon, "LegacyScribe", "Talk, and it's typed. On your Mac.", "Free · Open source · Runs on your Mac"; produced by the head agent from a static `src/pages/legacyscribe/og.html` the builder writes; until the PNG exists the route keeps the site's default image).

Edited: `src/App.tsx` (route `<Route path="/LegacyScribe" element={<LegacyScribe />} />`, product shell, meta lookup over `nav` and `extraRoutes`); `src/data/site.ts` (new `export const extraRoutes: NavItem[]` with one entry `{ path: '/LegacyScribe', label: 'LegacyScribe', title: 'LegacyScribe | Free, open-source dictation for your Mac', description: 'Hold a key, talk, let go: clean text in any app. Speech recognition and the AI run on your Mac. Free, MIT, Apple Silicon.' }`, formatted exactly like the `nav` entries so `prerender-meta.mjs`'s regex picks it up unchanged); `src/hooks/useSeo.ts` (optional `image` argument, default `site.ogImage`, upserting `og:image` and `twitter:image`); `scripts/prerender-meta.mjs` (a `const OG_IMAGES = { '/LegacyScribe': ORIGIN + '/image/legacyscribe-og.png' }` map applied to `og:image`/`twitter:image` when present); `src/components/DesktopPet.tsx` (BANISHED); `src/components/ChatWidget.tsx` (not rendered on the route; done in `App.tsx`, no change needed if the shell omits it); `src/data/projects.ts` (optional `page?: string` on `Project`, set to `/LegacyScribe` on the LegacyScribe entry) and `src/pages/Projects.tsx` (`ProjectCard` renders a `<Link to={project.page}>Product page →</Link>` after the blurb when set); `vercel.json` (above).

Not touched: `global.css` tokens, `components.css`, `Nav.tsx`, `index.html`.

### Mobile

One column everywhere under 900 px; the hero demo window sits under the copy; the mode pills and the comparison table scroll horizontally inside their own wrapper (first table column sticky), never the page; `h1` 36 px; tap targets ≥ 44 px; the Replay button is a real button. Checked at 390 and 768 px wide.

### Done-checklist for the reviewer

1. `npm run typecheck` and `npm run build` pass; `dist/LegacyScribe/index.html` exists with the page's title, description, canonical and (if the PNG exists) og:image; `sitemap.xml` lists `/LegacyScribe`; no other route's meta changed.
2. `npm run dev`: `/LegacyScribe` and `/legacyscribe` both render the page; no portfolio tab bar, no chat bubble, no pet; the body is white with no red bleed at the edges or behind the footer; navigating back to `/projects` restores the red theme, nav and pet.
3. Hero demo plays once on load and ends as frame A; Replay re-runs it; with "Reduce motion" on (System Settings → Accessibility → Display) every demo is static and the strike is drawn.
4. Modes, strike, coach, bars and private demos each start only when scrolled to and run exactly once; no animation changes anything other than `opacity`/`transform`.
5. Install block: Copy copies the exact short line; `curl -fsSL http://localhost:<port>/LegacyScribe/install` cannot be tested locally, so verify the `vercel.json` entries by review, and after deploy run `curl -fsSIL https://gmango.dev/LegacyScribe/install | grep -i location` → the raw install.sh URL.
6. Download: with network, the button links to the versioned zip and the note shows version and size from the API; with the API blocked (devtools offline), it links to the releases page and the note has no version; no layout shift between the two.
7. Every number on the page appears in `docs/bench-results.md` or `CLAUDE.md` with the same value, and each is labelled "on my voice, on an M5" or sits under that heading; no number is typed for version or zip size.
8. The comparison table has only C's five rows and the dated source line.
9. Lighthouse (desktop) accessibility ≥ 95: headings in order (one `h1`), the `<s>` heading reads sensibly, colour contrast passes for muted text (`#6e6e73` on white is 4.5:1 or larger), all buttons labelled.
10. Projects page shows "Product page →" on the LegacyScribe card and the link works.
11. Nothing is pushed: the user sees the local dev build first (push deploys).

### Risks

- Vercel may reject `status`/`headers` entries in `routes` next to `rewrites`; if `vercel build` complains, move the redirects to a `redirects` key and, if that is also refused alongside `routes`, replace the transform route with an `api/` edge function and keep `redirects`. Check with `npx vercel build` before pushing.
- GitHub's unauthenticated API allows 60 requests an hour per IP; a demo table of judges on one network could hit it. The fallback link covers it, so no change unless it shows.
- Competitor cells go stale; the dated line is the honesty mechanism. Re-check both sites on the day of publishing and change the date.

### Review of the build (2026-10-17)

- Dropped the `/legacyscribe` → `/LegacyScribe` 308 from `vercel.json`: Vercel's route matching may be case-insensitive and would loop; the SPA matches both spellings and `useSeo` gets `route.path`, so the canonical is `/LegacyScribe` either way. The rewrite's lookahead stays as the second guard for the install route.
- `useDevtoolsTrap` and `useImageGuard` are off on this route (an open-source product page must not bounce a developer who opens the inspector); they stay on everywhere else.
- Accepted as built: hero highlight settles at frame A's 12 % tint instead of fading out; marked fillers in the coach demo stay at full opacity; no Replay under Reduce Motion; §7 `h2` "A few more things."; struck words transition `color` (the spec asked for it); hero script runs ~5 s, not 4.6.
- Copy fixes: "Who made it?" uses the README's words (no job title); "Apple Speech and Parakeet use under 100 MB of memory" (the download is larger).

## Résumé section: what it is made of (2026-10-24)

**Decision.** The `/resume` personalizer keeps these pieces and only these:
1. A one-line promise above the field: what you get ("rewritten for your role, still one page, ready as a PDF"), not how it works.
2. Example queries that stay visible after typing, so roles can be compared with one click.
3. Changes marked on the page: a margin bar beside each reworded bullet, a dotted one beside a bullet whose rewrite was rejected; hovering a marked bullet shows the original wording.
4. A two-way switch, **Original | Tailored**, shown once a query is active. Never echo the query or a role in the label.
5. The lifting chips, with the heap made smaller so it no longer outsizes the page.
7. A "nothing invented" line: every fact comes from the published résumé, and code rejects a rewrite that drops a number, adds a tool or claims more.
8. The four steps (Match, Fit, Reword, Check) with real counts, folded behind "How this works".
9. Download stays the one solid button and names no role ("Download this version" / "Download PDF").

Rejected: a match score (a visitor typing a role the owner doesn't fit would see the site grade its owner low), a shareable `?for=` link (rewording re-runs on open and depends on the bot being up), and "For <role>" on the switch or the button (puts a role label on the site; see "Home hero" and `site-positioning`).

Why: the section worked but gave no reason to start and no proof it had done anything. The pieces split into invite (1, 2), reward (3, 4, 5), trust (7, 8) and take-away (9).

**Layout (2026-10-24).** Option A of three: on desktop, the controls sit in the left column in this order: promise, field, examples, lifted chips, status line + "How this works", a smaller heap, then the trust line. The Original | Tailored switch and Download sit in a toolbar directly above the page on the right. Rejected B (all controls on the left, so the eye crosses over to act on the page) and C (field across the top, page centred, which needs a scroll to see the page change). Phone order for any option: promise, field, examples, chips, toolbar, page, trust line. Built (2026-10-24): the heap fills whatever height the left column has left and sinks out of sight when "How this works" is open; the open steps make the section taller instead of scrolling in a box, and the page keeps its size. Lifted chips are capped at two rows, left-aligned with the field.

**Density (2026-10-24).** Chosen: Balanced, with Compact's example chips. Promise `h2` 30px (24px under 620px); sub-line 16px on a 28px line; field text 20px on a 28px line (18px on phones); status, "How this works", switch and trust line 14px, step tags 12px. Example chips are 12px with 4px/10px padding and a 6px gap, so they sit on two rows instead of three. Spacing: promise to field 24px, field to chips 12px, chips to lifted row 16px; grid gaps 24px between rows and 32px between columns. Rejected: Compact overall (12px text everywhere reads as an admin tool) and Generous (the left column fills up and the heap sinks out of sight on a 1440×1000 screen).

**Heap (2026-10-24).** Chosen: "Quiet" with less tilt. Resting heap pieces are solid and dim:
- Skill chips: #2b221f with a #3a2f2b edge and #8a7a73 labels.
- Number blobs: #4d161c with #c9a7a2 labels.
- Loose letters: #3d322e.

Solid fills, so overlapping pieces hide one another instead of muddying. A chip turns paper (and a number turns ruby) only when it lifts, so brightness means "relevant to this role". The colours crossfade over `--dur`. Tilt is ±7° (it was ±28°). Every piece and the loose letters stay. The tokens are `--heap-*` on `.tailor`, with darker-red values under Elmo. The heap is `aria-hidden`, so its labels are decoration and need no text contrast. Rejected: "Tidy" alone (it calms the shape but stays the loudest thing on the left) and "Quiet + tidy" with the loose letters removed (it reads as a list, not a pile).

**States and finishing (2026-10-24).**
- **State fixes.** The field placeholder is #75665c (5.2:1 on the paper; it is the field's only visible label). A selected example chip gets a ✓, brighter text and a `--text-faint` edge (6.4:1), so it differs from hover by more than colour. The unselected half of Original | Tailored lights up on hover.
- **Change marks.** Reworded bullets get a ruby bar (`--paper-mark` #b3172a, 6.8:1 on the paper); kept bullets keep a dotted grey one (`--paper-mark-kept` #6b655f), so shape differs as well as colour.
- **Tooltip** (option C of three). Hovering or tapping a reworded bullet shows "Changed from the original" with a word-level diff (`src/lib/resume/diff.ts`): struck words were dropped, tinted words are new. Below that, a "Checked:" line lists the bullet's figures and named tools (`extractNumbers`, `technologiesOf`) as still present, plus "no new tools · no bigger claims". That line restates checks `verify.ts` already passed and never comes from the model. Kept bullets keep their one-line reason.
  - Contrast: struck words 8.7:1, new words 11.1:1, label and facts 8.7:1.
  - Rejected: a model-written "why it was reworded" note, because it can't be verified, would undercut "nothing invented", and would add latency.
- **Download while rewording.** The button becomes the progress bar: "Rewording N of M…", with an `--accent-fill` fill over `--accent-track` (#4a1518; Elmo #ffe3ad) and full opacity instead of the faded disabled look. The status line still announces progress.
- **Rejected:** a change count on the switch ("Tailored · 11"), because the marks already show it.

**Verify (2026-10-24).** The diagnostic scored 10/10 after these fixes:
- Field radius 22px → `--r-lg`.
- Panel radius 36px → 24px, so it nests with the page (8px corner + 16px padding).
- Raw 12px and 16px gaps → spacing tokens.
- 4rem of bottom room on the stacked layout, so the chat bubble no longer covers the trust line at the end of the page.

Accepted, with reasons:
- Example chips are 12px and 29px tall on phones (user's choice; above WCAG 2.5.8's 24px, below the 44px platform guideline).
- Heap tile sizes (15/16/34px) are decorative and `aria-hidden`.
- The panel keeps its faint top-left highlight inside the shade pool, the one "soft spotlight" item the slop pass flags. It is the panel's light-from-above, and removing it flattens the pool.
