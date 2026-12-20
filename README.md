# Chain of events (film)

A scroll-driven 3D film about cause and effect, told through Dune, in seven acts.

It is a Next.js app (App Router, TypeScript). The original single-file version is kept unchanged in
`prototype/index.html` as the reference; the app looks, sounds and behaves the same, with one deliberate
change: a card's "Read the notes" button also closes the notes when pressed again.

## Run it

Needs Node 20.9 or later.

    npm install
    npm run dev          # http://localhost:3000

Production build:

    npm run build
    npm start

Lint with `npm run lint` (`next build` checks types but does not lint).

If `npm install` hangs with nothing downloading, try making npm use IPv4 and fewer connections at once:

    NODE_OPTIONS=--dns-result-order=ipv4first npm install --maxsockets=4

On one network, plain `npm install` stalled for over ten minutes and this finished in seconds.

The build downloads Jost from Google Fonts once and serves it from the app, so the machine running the
build needs internet access. Visitors' browsers never contact Google.

To see the original, open `prototype/index.html` in a browser, or run `npx serve prototype`.

## Tech stack

- Next.js 16 and React 19. React renders the page's markup once; it does not drive the film.
- Picture: raw WebGL (WebGL 1). Three small shader programs: background haze, solid shapes
  (monolith and dominoes), and the hairline threads.
- Sound: Web Audio API. The score is synthesised live; there are no audio files.
- Font: Jost, through `next/font`.

## How it is organised

    app/page.tsx              the home page: renders <Film />
    app/layout.tsx            <html>, the page title and the Jost font
    app/globals.css           all the CSS
    components/film/Film.tsx  canvas, bars, cards, labels and notes markup; starts the engine
    content/acts.ts           all the text: cards, readouts, labels and notes
    lib/film/engine.ts        WebGL setup, camera, the frame loop, scroll, play, sound and notes handling
    lib/film/geometry.ts      the threads and solids for all seven acts
    lib/film/dominoes.ts      the domino chain solver
    lib/film/shaders.ts       the three shader programs
    lib/film/score.ts         the Web Audio score
    prototype/index.html      the original, for reference

1. Geometry (`geometry.ts`): each act builds its threads as line segments (`seg(...)`), tagged with a
   "kind" so each act can be revealed separately. The kinds are listed at the top of the file.
   - I: two Lorenz trajectories. II: ten dominoes (solids). III: binary tree.
     IV: 220 futures and the monolith. V: three rings. VI/VII: dead ends, gold thread, fraying.
   - The order segments are added in matters: threads are blended in that order.
2. Shaders (`shaders.ts`): `LINES`, `SOLIDS` and `BACKGROUND` (called `PL`, `PM` and `PB` in the prototype).
3. Camera: `KEYS` in `engine.ts` is the list of camera positions along the film. Each entry is
   [scroll position 0..1, camera position, look-at target].
4. `frame()` in `engine.ts`: runs every frame. Scroll position becomes `pS` (0..1), which drives the
   camera, how much of each act is revealed (`rev`), the text cards, readouts and labels.
5. Score (`score.ts`): `createScore()` builds the instruments; its `update(...)` is fed the same numbers
   as the picture each frame. Audio starts on the first press of Play or Sound.
6. Text (`content/acts.ts`): card copy, readouts, thread labels and the full notes for each act.
   Edit wording there.
7. Play/pause: auto-scrolls the page over `RUN` seconds (240), set in `engine.ts`.

## Working on it

- The frame loop runs outside React. `Film` renders once; after that the engine writes text,
  attributes and styles straight to the DOM. Don't put per-frame values in React state, and don't make
  `Film` re-render: a re-render would fight the engine's DOM writes.
- The engine finds elements by id: the readout values (`d1t`, `d2n`, …), the cards (`title`,
  `c1`–`c7`, `end`) and the thread labels (`data-at`). Readout ids and label keys are typed
  (`ReadoutId` and `TagKey` in `content/acts.ts`); keep the content and the engine in step when you add
  or remove one.
- Seven acts are built in: the engine's timing lists have one entry per act, so adding or removing an
  act means changing those too.
- `startFilm()` returns a cleanup function: it stops the loop, removes listeners, closes the
  AudioContext and frees the WebGL resources. In development React mounts the component twice, so
  anything new the engine sets up must be undone there as well.
- Keep the picture raw WebGL and the sound raw Web Audio: no three.js, react-three-fiber, GSAP,
  Tone.js or other 3D, animation or audio libraries.

## Things to tune

- Film length when played: `RUN` in `lib/film/engine.ts`.
- Scroll length: `#reel { height: 2200vh }` in `app/globals.css`.
- Act timing, in `lib/film/engine.ts`: `ACT_ENDS`, `CARDS`, `WIN`, `STARTS` and the `rev[...]` lines in
  `frame()`. The score keeps its own copy of the act boundaries (the `act` line in `update()` in
  `lib/film/score.ts`); change both together.
- Shot composition: `KEYS` in `lib/film/engine.ts`.
- Wording: `content/acts.ts`.

## Known limits

- The domino fall is a geometric model (each slab leans on the next and never passes through it), not a full physics simulation.
- Smoothness has not been tested on phones.
- Until the JavaScript has loaded, the page shows the bars and title over an empty background, and the
  film starts once it runs. On a slow connection that gap is visible. The prototype drew its first
  frame as the page appeared.
- Dune names are referenced in text only; all visuals are original.
