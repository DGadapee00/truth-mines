/**
 * Every line of prose the app writes itself for the visitor: what a place says about itself, what a
 * door says, the feedback of the activity. (Not the plane's texts and Trurl's questions, which come from
 * the data with their own review flags, and not Trurl's live replies, which are not written ahead of time.)
 * A line is a draft until a person has approved its exact wording and added its id to REVIEWED_LINES.
 * The screen marks a draft with a tag drawn by the style beside it (ui/style.css, data-draft), never
 * in the words, so a draft is plainly a draft and never reads as finished content.
 *
 * What is not here is interface, not content: button and field labels, the sync status, and the plain
 * error messages (no microphone, secret not accepted). Those carry no voice and say no mathematics.
 */
export interface Line {
  id: string;
  text: string;
  draft: boolean;
}

/**
 * Ids Dalton Gadapee approved on Oct 11, 2026, and the sieve of light's six on Dec 23, 2026. A line whose id is not here is still a draft.
 * Trurl's sleeping hint and the lost-thread line are not in this file, and stay drafts.
 */
export const REVIEWED_LINES: ReadonlySet<string> = new Set<string>([
  'road-look-first', 'road-right', 'road-again', 'road-not-prime', 'road-product', 'road-nothing',
  'sieve-gone', 'sieve-not-next', 'sieve-range', 'sieve-struck', 'sieve-early', 'sieve-stop', 'sieve-start',
  'place-threshold', 'place-cathedral', 'place-plane',
  'door-open', 'door-dim', 'door-sealed', 'door-not-open', 'door-unbuilt',
  'xr-ready', 'xr-skip', 'xr-look', 'xr-point', 'xr-road', 'xr-plaza', 'xr-overlook', 'xr-talk',
  'intro-gate', 'intro-ready',
  'sieve-look', 'sieve-look-vr', 'sieve-left', 'sieve-right', 'sieve-behind', 'sieve-who',
]);

/** For tests only: pretend a person approved these ids, as editing the set above would */
export const approveForTest = (...ids: string[]): void => ids.forEach((id) => (REVIEWED_LINES as Set<string>).add(id));

export const line = (id: string, text: string): Line => ({ id, text, draft: !REVIEWED_LINES.has(id) });

/** What the activity says back. None of it names the answer to what Trurl will ask. */
export const activity = {
  lookFirst: () => line('road-look-first', 'Look at a stack first, then say the primes that multiply to it.'),
  rightStack: (label: string) => line('road-right', `Yes. ${label}.`),
  alreadyApart: (label: string) => line('road-again', `You took that one apart already: ${label}.`),
  notPrime: (value: number) => line('road-not-prime', value === 1 ? '1 is not a prime. Try again.' : `${value} is not a prime: it can be split further. Try again.`),
  wrongProduct: (got: number, n: number) => line('road-product', `Those multiply to ${got}, not ${n}. Try again.`),
  nothing: () => line('road-nothing', 'Say the primes that multiply to it, like "2, 3".'),
  gone: (n: number) => line('sieve-gone', `${n} has already crumbled.`),
  notNext: () => line('sieve-not-next', 'Not that one. Look at what is still standing.'),
  outOfRange: () => line('sieve-range', 'The grid runs from 2 to 100.'),
  alreadyStruck: (n: number) => line('sieve-struck', `${n} is already struck.`),
  stopEarly: () => line('sieve-early', 'Not yet: something standing would still fall.'),
  stopRight: () => line('sieve-stop', 'Yes. Nothing more would fall.'),
  neverStarted: () => line('sieve-start', 'Strike something first.'),
};

/** What a place says about itself */
export const places = {
  threshold: () => line('place-threshold', 'Look around. The way ahead is self-similar all the way down.'),
  cathedral: () => line('place-cathedral', 'Twelve doors. The ones that glow are open to you.'),
  plane: () => line('place-plane', 'A road of integers.'),
};

/** What a door says when it is looked at */
export const doors = {
  open: (name: string, how: string) => line('door-open', `${name}: open. ${how} to go through.`),
  dim: (name: string) => line('door-dim', `${name}: dim. It rests on ideas you have not reached yet.`),
  sealed: (name: string) => line('door-sealed', `${name}: sealed. Nothing on your map leads here yet.`),
  notOpen: (name: string) => line('door-not-open', `${name} is not open to you yet.`),
  unbuilt: (name: string) => line('door-unbuilt', `Behind ${name} nothing is built yet. It will be.`),
};

/** What the headset panel says to do */
export const hints = {
  ready: () => line('xr-ready', 'Pull the trigger to begin.'),
  skip: () => line('xr-skip', 'Pull the trigger to skip.'),
  look: () => line('xr-look', 'Look around. Nothing will turn you.'),
  point: () => line('xr-point', 'Point at a glowing door and pull the trigger. Hold A to talk to Trurl.'),
  road: () => line('xr-road', 'Point at a stack, hold A and say the primes that multiply to it. B goes back.'),
  plaza: () => line('xr-plaza', 'Point at the next prime and pull the trigger, or hold A and say it. Say "done" when nothing more would fall. B goes back.'),
  overlook: () => line('xr-overlook', 'B goes back. Hold A to talk to Trurl.'),
  talk: () => line('xr-talk', 'Hold A to talk to Trurl.'),
};

/** The first screens */
export const intro = {
  gate: () => line('intro-gate', 'A cathedral of mathematics, built from the formal record. You will cross a threshold, choose a door, and earn ideas by doing them and then explaining them to Trurl.'),
  ready: () => line('intro-ready', 'Press begin to cross the threshold. You can look around the whole way; nothing turns your view for you.'),
};

/** The sieve of light. Dalton approved the wording on Dec 23, 2026. */
export const sieve = {
  look: () => line('sieve-look', 'Drag to look around. Touch a light.'),
  lookVr: () => line('sieve-look-vr', 'Look around. Point at a light, and pull the trigger.'),
  left: () => line('sieve-left', 'Something is calling, to your left.'),
  right: () => line('sieve-right', 'Something is calling, to your right.'),
  behind: () => line('sieve-behind', 'Something is calling, behind you.'),
  who: () => line('sieve-who', 'Well, well. Who got there first?'),
};

/** The shore: what is said between one place and the next. Drafts by Claude until a person approves them, like the places' own words. */
export const shore = {
  first: () => line('shore-first', 'There is a light on the water. Touch it.'),
  firstVr: () => line('shore-first-vr', 'There is a light on the water. Point at it, and pull the trigger.'),
  another: () => line('shore-another', 'Another shore, and another light. Touch it.'),
  waiting: () => line('shore-waiting', 'A light is waiting for you.'),
  woken: () => line('shore-woken', 'A light has woken.'),
  left: () => line('shore-left', 'Look to your left.'),
  right: () => line('shore-right', 'Look to your right.'),
  go: () => line('shore-go', 'Then go and see.'),
  roots: () => line('shore-roots', 'Those threads are its roots: every idea it rests on, down to the ones at your feet.'),
  writing: () => line('shore-writing', 'Why it is true can be written out for you, one line at a time. Touch the words “in writing”, up on the left.'),
  writingVr: () => line('shore-writing-vr', 'Why it is true can be written out for you, one line at a time. The words “in writing” hang at your left hand.'),
  lies: (lights: string, ideas: number, all: boolean) => line('shore-lies', `${lights} lights now. ${ideas} ideas lie beneath ${all ? 'every one of them' : 'all but the sky'}.`),
  last: () => line('shore-last', 'That was the last light. Look down.'),
  held: (ideas: number) => line('shore-held', `Every thought you had here was held up by others: ${ideas} of them, down to the ones that nobody proves, only grants.`),
  rest: () => line('shore-rest', 'It is all still up there. Go back to any light you like.'),
  restOther: () => line('shore-rest-other', 'It is all still up there. And there is another shore.'),
  sky: () => line('shore-sky', 'And the sky that no list can hold was beneath all the rest.'),
  one: () => line('shore-one', 'It was never eight things. It was one, seen from eight places on the shore.'),
  behind: () => line('shore-behind', 'There is another shore. It has been dark until now.'),
  behindVr: () => line('shore-behind-vr', 'Behind you there is another shore. It has been dark until now.'),
  turning: () => line('shore-turning', 'Look who is among them. The turning light, from the other shore. The far view and the crowded year both rest on it.'),
  falling: () => line('shore-falling', 'And the falling light from this shore was already there on the other one, beneath the lighthouses, the turning light and the still point.'),
  deep: () => line('shore-deep', 'There were never two shores. There is one thing, and it is very deep, and you have only begun to walk along its edge.'),
  proved: () => line('shore-proved', 'Everything here is proved in full, step by step, down to the bottom. What nobody knows yet is farther out, where it is still dark.'),
};
