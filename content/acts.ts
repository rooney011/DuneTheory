// Every piece of text in the film. Components and the engine render from this file;
// edit wording here. Timing (when cards, tags and acts appear) lives in lib/film/engine.ts.

/** Anchor keys for the labels that hang off the threads. Positions and windows are in the engine. */
export type TagKey = 's' | 'split' | 'd0' | 'd5' | 'd9' | 'paul' | 'war' | 'plant' | 'fulfil' | 'gold' | 'siona';

/** Ids of the readout values the engine rewrites every frame. */
export type ReadoutId =
  | 'd1t' | 'd1g' | 'd2n' | 'd3c' | 'd3f' | 'd4n' | 'd4w' | 'd4p' | 'd5d' | 'd5s' | 'd6e' | 'd6a' | 'd7w';

export interface Readout {
  label: string;
  /** The value as first shown. Readouts with an id are updated live by the engine. */
  value: string;
  id?: ReadoutId;
}

export interface NoteBlock {
  heading: string;
  /** One paragraph. An array is one paragraph with a line break between items. */
  text: string | readonly string[];
}

export interface Notes {
  lead: string;
  blocks: readonly NoteBlock[];
}

export interface Act {
  /** Roman numeral shown large on the card and on the notes tab. */
  num: string;
  /** Card heading. "num · title" is the act's name in the top bar, the notes heading and the tab label. */
  title: string;
  /** Card copy. */
  body: string;
  readouts: readonly Readout[];
  notes: Notes;
}

export const actName = (act: Act): string => `${act.num} · ${act.title}`;

export const UI = {
  brand: 'Chain of events',
  canvasLabel:
    'Threads of time hanging in desert haze. One thread splits into two that trace a butterfly-shaped curve. Later, hundreds of threads fan out and all pass through a slit in a towering black monolith.',
  noWebGL: 'This film needs WebGL, which this browser has turned off.',
  prologue: 'Prologue',
  notes: 'Notes',
  play: 'Play',
  pause: 'Pause',
  soundOff: 'Sound off',
  soundOn: 'Sound on',
  timecode: '00:00',
  hint: 'Scroll or play',
  readNotes: 'Read the notes',
  notesLabel: 'Notes',
  chooseAct: 'Choose an act',
  aboutTab: '·',
  close: 'Close',
  watchAct: 'Watch this act',
} as const;

export const TITLE_CARD = {
  kicker: 'An atlas of cause, chance and fate · told through Dune',
  title: 'Chain of events',
  body: 'Scroll to move through time, and back to reverse it. Or press play and watch. Best with sound.',
} as const;

export const END_CARD = {
  kicker: 'End of reel',
  body: 'Scroll back to run it in reverse, or press play to watch again.',
} as const;

/** The notes tab before act I. */
export const ABOUT = {
  title: 'About this film',
  notes: {
    lead: 'Seven ideas about how one thing leads to another',
    blocks: [
      {
        heading: 'How to use it',
        text: 'Scroll or press play to move through time. Each act shows one idea through a moment from Dune. Open these notes in any act for the science behind it, where it shows up in the real world, and how other stories use it.',
      },
      {
        heading: 'The seven acts',
        text: [
          'I · The butterfly effect: tiny differences grow.',
          'II · Causal chains: each event tips the next.',
          'III · Branching: every choice multiplies the futures.',
          'IV · Canon events: some things happen on almost every path.',
          'V · Loops: effects that become their own causes.',
          'VI · Path dependence: early steps close later doors.',
          'VII · Free will: what, if anything, is left open.',
        ],
      },
      {
        heading: 'One picture underneath',
        text: 'Every idea here is one of four shapes: a chain, a branch, a convergence or a loop. The film draws all of them with the same threads.',
      },
    ],
  } satisfies Notes,
} as const;

export const ACTS: readonly Act[] = [
  {
    num: 'I',
    title: 'The butterfly effect',
    body: 'Jessica was told to bear a daughter. She chose a son. Two futures begin one thousandth apart and obey the same law.',
    readouts: [
      { label: 'TIME', value: '0.00', id: 'd1t' },
      { label: 'SEPARATION', value: '0.001', id: 'd1g' },
      { label: 'LAW', value: 'LORENZ 1963 · σ 10 · ρ 28 · β 8/3' },
    ],
    notes: {
      lead: 'Tiny differences at the start grow until two futures share nothing',
      blocks: [
        {
          heading: 'In Dune',
          text: "The Bene Gesserit ordered Jessica to bear the Duke a daughter. Out of love she bore a son, Paul. That single private choice pulled a breeding plan generations long off course and brought its goal a generation early, outside anyone's control.",
        },
        {
          heading: 'The idea',
          text: 'In a chaotic system the rules are fixed and nothing is random, yet a difference too small to measure grows exponentially. The system is deterministic but cannot be predicted far ahead. The formal name is sensitive dependence on initial conditions.',
        },
        {
          heading: 'In the real world',
          text: 'In 1961 the meteorologist Edward Lorenz re-ran a weather simulation, typing in 0.506 where the computer had held 0.506127. The new forecast soon bore no resemblance to the old one. This is why weather forecasts lose their skill after about two weeks. The curve in this act is drawn from his 1963 equations. A double pendulum shows the same thing on a desk: release it twice from almost the same position and the two swings quickly part ways.',
        },
        {
          heading: 'Related ideas',
          text: 'Counterfactuals: asking what would have happened if one thing had gone differently. Decision points, also called points of divergence: the moment where two histories split.',
        },
      ],
    },
  },
  {
    num: 'II',
    title: 'Causal chains',
    body: 'The Emperor offers Arrakis. Duke Leto accepts. A doctor is broken, a shield is lowered, a great house falls. Each step only has to tip the next.',
    readouts: [
      { label: 'FALLEN', value: '0 OF 10', id: 'd2n' },
      { label: 'EACH ONE', value: '1.5 × THE LAST' },
      { label: 'FIRST TO LAST', value: '38 × TALLER' },
    ],
    notes: {
      lead: 'Each event only has to tip the next one',
      blocks: [
        {
          heading: 'In Dune',
          text: "The Emperor, afraid of Duke Leto's popularity, hands him Arrakis as a trap. Leto accepts. The Harkonnens break Doctor Yueh by holding his wife. Yueh lowers the house shields. House Atreides falls in a night.",
        },
        {
          heading: 'The idea',
          text: "A causal chain is a line of events where each one brings about the next. It helps to separate the proximate cause, the last link before the outcome (Yueh at the shield controls), from the root cause, the first link that set the others moving (the Emperor's fear). It also helps to separate necessary causes from sufficient ones: a match is necessary for a fire but not sufficient without oxygen.",
        },
        {
          heading: 'In the real world',
          text: 'A domino can knock over another about one and a half times its own size. The physicist Lorne Whitehead showed in 1983 that a row of thirteen, each larger than the last, turns a fingertip push into a crash with roughly two billion times the energy. The old proverb says the same: for want of a nail the shoe was lost, then the horse, the rider, the battle and the kingdom.',
        },
        {
          heading: 'Related ideas',
          text: 'The domino effect: one event triggers a row of similar ones. The ripple effect: one event spreads outward to touch many things. The snowball effect: something small grows as it goes. A chain reaction: each step is caused by the one before.',
        },
      ],
    },
  },
  {
    num: 'III',
    title: 'Branching',
    body: "Spice opens Paul's sight. Every choice splits the future in two, and every half splits again.",
    readouts: [
      { label: 'CHOICES', value: '0', id: 'd3c' },
      { label: 'FUTURES', value: '1', id: 'd3f' },
    ],
    notes: {
      lead: 'Every choice multiplies the futures',
      blocks: [
        {
          heading: 'In Dune',
          text: 'Spice gives Paul prescience. He does not see one future. He sees the whole spread of them, shifting each time anyone chooses. Guild Navigators use the same sight to pick the one safe course through folded space.',
        },
        {
          heading: 'The idea',
          text: 'If each choice has two outcomes, seven choices make 128 futures and thirty make more than a billion. A probability tree puts a likelihood on every branch. A Markov chain is the simplest model of moving through one: the next step depends only on where you are now, not on how you got there.',
        },
        {
          heading: 'In the real world',
          text: "Chess shows how fast branches grow: after each player has made just three moves there are about 119 million possible games. In physics, Hugh Everett's many-worlds interpretation (1957) proposes that every possible outcome of a quantum event really happens, each in its own branch of the universe.",
        },
        {
          heading: 'In other stories',
          text: 'Loki pictures time as one trunk with branches that are pruned. Spider-Verse and Everything Everywhere All at Once treat each branch as a full universe.',
        },
      ],
    },
  },
  {
    num: 'IV',
    title: 'Canon events',
    body: 'Paul sees every future at once. He turns and turns to escape the holy war. Every thread passes through it.',
    readouts: [
      { label: 'FUTURES', value: '220', id: 'd4n' },
      { label: 'WIDTH OF POSSIBILITY', value: '0.00', id: 'd4w' },
      { label: 'THROUGH THE SLIT', value: '0 OF 220', id: 'd4p' },
    ],
    notes: {
      lead: 'Some things happen on almost every path',
      blocks: [
        {
          heading: 'In Dune',
          text: 'Paul sees a holy war fought across the universe in his name, and sees it in nearly every future. He tries path after path to avoid it. He even sees that his own death would not stop it: the legend would carry on without him.',
        },
        {
          heading: 'The idea',
          text: 'An attractor is a state that a system is drawn back to from almost any starting point, like a marble settling at the bottom of a bowl. Equifinality is the same thought seen from the end: many different routes, one outcome. It is the opposite of the butterfly effect. There, small differences explode. Here, large differences are erased.',
        },
        {
          heading: 'In the real world',
          text: 'Convergent evolution: eyes evolved independently dozens of times, and wings at least four times. Simultaneous invention: Newton and Leibniz each built calculus, and Alexander Graham Bell and Elisha Gray filed telephone papers at the same patent office on the same day, 14 February 1876. When the conditions are ready, the event tends to arrive.',
        },
        {
          heading: 'In other stories',
          text: 'Across the Spider-Verse gave the idea its popular name: canon events are moments every Spider-Person must live through. Loki has the Sacred Timeline and the nexus events that threaten it. Doctor Who has fixed points in time. Steins;Gate is the most exact: world lines are bundled into attractor fields, and certain convergence points happen on every line in the bundle.',
        },
      ],
    },
  },
  {
    num: 'V',
    title: 'Loops',
    body: 'Long before Paul, the Bene Gesserit plant a legend on Arrakis: a saviour will come. Paul arrives and fulfils it. However far the thread travels, it comes back to where it began.',
    readouts: [
      { label: 'DISTANCE FROM ORIGIN', value: '0.00', id: 'd5d' },
      { label: 'RETURNS TO ORIGIN', value: '0 OF 3', id: 'd5s' },
    ],
    notes: {
      lead: 'Effects that become their own causes',
      blocks: [
        {
          heading: 'In Dune',
          text: "Centuries before Paul, the Bene Gesserit's Missionaria Protectiva seeded Arrakis with a legend of an off-world saviour, as a tool for any Sister who might one day need shelter there. Paul and Jessica arrive, fit the legend, and use it. The prophecy comes true because it was told.",
        },
        {
          heading: 'The idea',
          text: 'In a feedback loop the result of a process feeds back into its own cause. A reinforcing loop amplifies itself. A balancing loop corrects itself, the way a thermostat does. A self-fulfilling prophecy, named by the sociologist Robert Merton in 1948, is a belief that causes the behaviour that makes it true.',
        },
        {
          heading: 'In the real world',
          text: "Merton's own example was a bank run: a false rumour that a bank is failing makes people withdraw their money, and the bank fails. Placebo effects, market bubbles and a teacher's expectations of a pupil work the same way.",
        },
        {
          heading: 'Time-loop paradoxes',
          text: 'The grandfather paradox: change the past and you remove your reason to go back. The bootstrap paradox: an object or idea with no origin, passed around a loop forever. The predestination paradox: trying to prevent an event is what causes it. The Novikov self-consistency principle answers all three by saying the past cannot be changed, only fulfilled.',
        },
        {
          heading: 'In other stories',
          text: 'Dark is built entirely on closed loops. Tenet, Arrival and Interstellar each hinge on an effect that reaches back to become its own cause.',
        },
      ],
    },
  },
  {
    num: 'VI',
    title: 'Path dependence',
    body: 'Leto II searches the futures. Almost every one ends in extinction. He finds one that does not, and holds humanity to it for 3,500 years.',
    readouts: [
      { label: 'FUTURES SEARCHED', value: '171' },
      { label: 'ENDED', value: '0', id: 'd6e' },
      { label: 'STILL ALIVE', value: '171', id: 'd6a' },
    ],
    notes: {
      lead: 'Early steps close later doors',
      blocks: [
        {
          heading: 'In Dune',
          text: "Paul's son Leto II searches the futures and finds that nearly all of them end in humanity's extinction. One narrow route does not: the Golden Path. To hold the species to it he gives up his own humanity and rules as a tyrant for 3,500 years.",
        },
        {
          heading: 'The idea',
          text: 'Path dependence means that where you can go next depends on the route you took to get here. Early choices, even small or accidental ones, lock in. After enough steps, switching to a better option costs more than staying with a worse one.',
        },
        {
          heading: 'In the real world',
          text: 'The QWERTY keyboard layout dates from the 1870s and is still under your fingers, because everyone learned on it. Standard railway gauge and the side of the road a country drives on are locked in the same way.',
        },
        {
          heading: 'Related ideas',
          text: "A tipping point is the moment a system crosses a threshold and cannot easily go back. A black swan, Nassim Taleb's term, is a rare event with huge consequences that people only call predictable afterwards.",
        },
      ],
    },
  },
  {
    num: 'VII',
    title: 'Free will',
    body: 'The Golden Path ends with Siona, the first human no oracle can see. Past her, sight frays into nothing. The future cannot be read. Keep scrolling: it can only be written.',
    readouts: [
      { label: 'VISIBLE FUTURES', value: '0' },
      { label: 'WRITTEN BY YOU', value: '0.00', id: 'd7w' },
    ],
    notes: {
      lead: 'What, if anything, is left open',
      blocks: [
        {
          heading: 'In Dune',
          text: "The Golden Path ends with Siona, bred across generations to be invisible to prescience. Her descendants cannot be seen or steered by any oracle. Leto's whole purpose was to make a future that nobody, himself included, could foresee.",
        },
        {
          heading: 'The idea',
          text: 'Determinism says every event follows necessarily from what came before. In 1814 Pierre-Simon Laplace imagined an intellect that knew the position of every particle and every force, and could therefore compute the entire future. Quantum mechanics replies that some events are only ever probable. Compatibilism takes a third road: even in a determined world, you act freely when you act on your own reasons and not under compulsion.',
        },
        {
          heading: 'In the real world',
          text: 'Chains of events look far more inevitable afterwards than they were. Hindsight bias is the feeling that you knew it all along. The narrative fallacy is the habit of stringing separate facts into a tidy story of cause and effect. Both should make you suspicious of any neat chain, including the ones in this film.',
        },
        {
          heading: 'The last thread',
          text: 'In the film, the final line is only drawn as far as you scroll. It is the one thread nobody has already seen.',
        },
      ],
    },
  },
];

/** The labels that hang off the threads, in page order. */
export const TAGS: readonly { at: TagKey; label: string }[] = [
  { at: 's', label: 'One thread' },
  { at: 'split', label: 'Two futures' },
  { at: 'd0', label: 'Leto accepts Arrakis' },
  { at: 'd5', label: 'Yueh lowers the shield' },
  { at: 'd9', label: 'House Atreides' },
  { at: 'paul', label: 'Paul · now' },
  { at: 'war', label: 'The holy war' },
  { at: 'plant', label: 'A legend is planted' },
  { at: 'fulfil', label: 'The legend is fulfilled' },
  { at: 'gold', label: 'The Golden Path' },
  { at: 'siona', label: 'Siona' },
];

/** The act name in the top bar, in order: the prologue, then acts I to VII. */
export const ACT_NAMES: readonly string[] = [UI.prologue, ...ACTS.map(actName)];
