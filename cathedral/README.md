# The cathedral (IWSDK app)

The WebXR prototype of the Truth Mines: a threshold you drift down, a round cathedral with twelve
doors, the number theory stretch behind one of them, and Trurl, a voice you talk to (captions only).
It is an [IWSDK](https://iwsdk.dev) app (Vite, `@iwsdk/core` 1.0.1) with its own `package.json`, apart from
the map app in `app/`. The design is `docs/vision.md`, `docs/experience-design.md` and
`docs/technical-design.md`.

The app only renders. Every dimension (hall, doors, pedestals, the threshold's path, rings and speed,
the vault) comes from `data/cathedral.json`, written by `pipeline/cathedral.py`; the pathways and their
gates from `data/pathways.json`; the number theory stretch from `data/plane-number-theory.json`. The
plane's geometry is built by `app/plane/`, reused through a Vite alias that points `three` at IWSDK's.

## Run it

```bash
npm install && npm run install:apps     # from the repo root; installs worker/ and cathedral/ too
npm run data                            # the pipeline writes data/*.json
cd cathedral
IWSDK_DEV_OPEN=false npx vite           # https://localhost:8081/cathedral.html (self-signed); see Notes
npm run dev                             # the IWSDK CLI's managed browser, for its agent tooling
```

Open the page, enter the Worker's address and the app secret once on the device (they stay in that
browser's storage and are never in the build), or choose "Continue without Trurl". Everything else
works without the Worker, with progress kept on the device.

- **Desktop**: drag to look, W A S D to walk, click or Enter on a door, V (held) to talk, T for the text box.
- **Headset**: open the page's network URL from `npx iwsdk dev status` on the Quest's browser (same
  Wi-Fi; accept the certificate warning once), press "Enter VR", which also asks for the microphone.
  Trigger begins and goes through a door, hold A (or X) to talk, B (or Y) steps back, thumbstick for
  teleport and the 30 degree snap turn. There is no smooth locomotion (CLAUDE.md rule 6).
- On a return visit a trigger or click during the drift fades straight to the dais. The first visit
  always plays in full.

## The sieve of light

`sieve.html` (`src/sieve/`) is a page of its own: the numbers 1 to 100 as pillars of woven light on dark water.
Touching one dissolves its multiples; after 2, 3, 5 and 7, touching 11 shows why nothing is left to take. It uses plain
three.js, not the IWSDK runtime. Where everything stands is `data/sieve-light.json` (`pipeline/sieve_light.py`); what falls,
wakes and calls is `core/sieveLight.ts`.

- **Two looks** (`look.ts`): `desk` ends in bloom; `headset` has its glow painted in, screen blending, a sky painted once,
  and detail by distance (`detail.ts`). `?look=headset` or `?look=desk` forces one on the flat page.
- **Headset**: trigger, pinch, or reaching into a pillar touches it. Stick forward aims a teleport, sideways snaps 30 degrees.
  On leaving VR the page says how smoothly it ran.
- `?multiview` draws both eyes at once. It is off because it has never been run on a real headset.
- Its lines in `src/copy.ts` (`sieve-*`) were approved by Dalton on Dec 23, 2026.

## The shore

`shore.html` (`src/shore/`) is two dark shores with places standing on the water as lights. Touch a light and its place comes to
you; what you have done stays done on that device. Plain three.js like the sieve, and it uses the sieve's headset code. (No list of
the places here, on purpose: finding them is the point. They are in `pipeline/shore.yaml`.)

- **The writing** (`reading.ts`, `ink.ts`): once a place is done, "In writing" lets its mathematics hang in the air, one line for each
  "And then?". The part of the figure a line names lights up. It stays where it was opened and fades on "Let it fade".
  All text is drawn from one sheet of glyph distances, `data/ink.json`, in one draw call for all of it.
- **Where things are**: `data/shore.json` (`pipeline/shore.py`, `shore.yaml`, `writing.py`) holds both shores, the order of the lights, the
  roots shared in the formal record, the pages and their figures. `core/shore.ts` holds the story's rules, `tale.ts` what is said when.
  The moving drawings inside a place are worked out in the app (`scenes/`), not exported: a second engine would have to redraw them.
- **Looks**: `?look=headset` and `?look=desk`, as for the sieve. The headset look draws in 7 to 18 calls and 48k to 235k triangles
  (36 calls while the sparse extras of the headset are up). Frame rate, comfort, sound and how easily the writing reads have not been
  checked on a real Quest 3.
- **Headset**: trigger or pinch touches and drags; sideways snaps 30 degrees. There is no teleport on the shore, because the places come to you;
  the sieve, inside it, keeps its own.
- Every word is Claude's draft (`reviewed: false` in `data/shore.json`, `shore-*` in `src/copy.ts`) and shows a small "draft" until a person approves it.
- `scenes/*.ts` were carried over from the approved prototypes and are not type-checked (`@ts-nocheck`); `e2e/shore-plays.ts` plays each to its end.

## Earning by doing

An idea is earned by doing, then explaining to Trurl, in the same visit (core/doing.ts holds the rules).
Without Trurl, the doing alone earns, and his question stays as a caption to think about.

- **The road**: a composite stack is veiled (one plain colour, its sign only its number). Look at it and say
  or type the primes that multiply to it ("2, 2, 3"); a right answer assembles it. Three stacks finish it.
- **The sieve**: name the next prime to strike (say it, type it, or point and pull the trigger), and say
  "done" when nothing more would fall.
- Then, and only then, Trurl asks his question (a caption from `pathways.json`, nothing sent). When he is
  awake, the Worker gets what was done as numbers and grants nothing unless it was done; the app checks
  again, and the doing is never saved, so a verdict can only follow a doing from this visit. When he is
  off, that same doing earns the moment's ideas on the device, and the question stays up to think about.
- While a moment is open nothing on screen says its answer: the plane shows the `*_open` lines, and the
  phrases in `never_show` (pipeline/config.yaml) are scanned for in the data and on the screen.

## Drafts

Prose written ahead of time (the app's own lines in `src/copy.ts`, the plane's texts, Trurl's questions) is
a draft until a person approves it, and a draft carries a small tag drawn by the style beside it (the
`data-draft` attribute in the page, a `DRAFT` tag on the headset panel), never inside the sentence. To approve
an app line add its id to `REVIEWED_LINES`; a plane text or a question, set its `reviewed` flag in the data's
source. Interface text (buttons, status, plain errors) is not content and has no tag.

Dalton Gadapee approved the app's lines, the plane's captions, Trurl's two questions, the readable statement
forms, and the two moment rubrics on Oct 11, 2026. Trurl's sleeping hint and the lost-thread line are not in
that set, and stay drafts.

## Checks

```bash
npm test                  # unit tests (vitest): flow, motion, door picking, storage, SSE, push-to-talk ...
npm run typecheck
npm run build             # production build; then `node ../scripts/check-no-secrets.mjs --client dist`
```

The end-to-end tests are at the repo root: `npx playwright test e2e/cathedral.spec.ts e2e/cathedral-headset.spec.ts --project=cathedral`.
They start this dev server themselves, mock the Worker on the same origin, and drive the IWSDK
emulator (IWER) for the headset. The emulator proves the wiring, not the feel or the frame rate: those
are measured on a Quest 3.

## Notes

- `IWSDK_DEV_OPEN=false` stops the dev plugin from launching (and downloading) its own browser, which
  a sandbox or CI cannot do.
- The scaffold's `@meta-quest/metavr` dependency (usage telemetry) is deliberately not installed.
- Snap turn and teleport are IWSDK's own systems, set up in `src/index.ts`; `SlideSystem` is not
  registered, sliding speed is 0 and jumping is off.
