# The sieve of light on the Quest 3

Dec 23, 2026. Status: approved by Dalton on Dec 23, 2026, and built. Not yet tried on a real headset.

## Intent

Dalton walked the trial scene (`prototypes/sieve-of-light.html`) on a computer and called it awesome;
the 11 moment made sense to him. This brings that scene to the Quest 3 without losing how it looks.
It matters because earlier versions worked but felt "clicky" and "off-putting". Beauty is the test,
and a smooth frame rate is part of beauty in a headset.

**Goal.** Dalton puts on the headset, stands on the dark water among the numbers, plays from 2 to 121,
and it is as beautiful as on the computer, at a steady 72 frames a second.

**Not in this piece.** The cathedral, doors, saved progress, live conversation with Trurl, other numbers
or planes, Unreal.

**It fails if** it looks like a cut-down copy, stutters, makes him queasy, or grows panels and buttons.

## Approaches

| | What it means | Trade-off |
|---|---|---|
| A. Turn VR on in the trial page | Quickest | It draws about 900k triangles before the second eye and depends on screen-wide glow passes, which are the costliest thing to do on a headset. It would stutter |
| **B. Its own page in the cathedral project, plain three.js (picked)** | Reuses the three.js copy, build, emulator and publishing the cathedral already has. No IWSDK runtime, no old hall code | We write teleport and pointing ourselves (small, and `app/plane/xr.ts` shows how) |
| C. Inside the current cathedral app | Doors and progress come free | Ties the new look to the hall it is meant to replace |

Dalton left the how to Claude ("up to you"). B is Claude's pick: `cathedral/sieve.html`, published beside the
cathedral. When the cathedral is rebuilt in this light, the scene becomes the place behind the number theory door.

## What the visitor meets

1. A dark page with one invitation: enter. On a computer the scene also plays right there, as now.
2. In the headset: standing on the water, floor at their real floor, facing 2. The numbers grow out of the
   water from 1 outward.
3. **Pointing.** A soft wisp of light sits where the controller points, with no laser beam. What it rests on
   glows and shows its number. Trigger touches it, with a small buzz in the hand. A pinch does the same when
   hands are tracked. A pillar within arm's reach can simply be touched.
4. **Moving.** Thumbstick forward to teleport (a ring of light on the water shows where), sideways for a
   30-degree snap turn. Nothing else moves the visitor.
5. **Sound comes from the pillars.** The calling light is heard from where it stands, so turning to find 11 is natural.
6. **Words** (the first hint, the direction hint, Trurl's line) float low and faint about two metres ahead, stay
   put in the world while shown, then fade.
7. The rules and timing are the trial's: 2, 3, 5, 7 call in turn; then 11; nothing falls; its multiples wake in
   the colours of their takers; 121 lights past the edge; Trurl's line; the primes rise; 1 begins again.

## Keeping the look within the budget

Budget (CLAUDE.md): 72 fps, under 100 draw calls, under 500k triangles. Target here: about 15 draw calls and
at most 200k triangles, so there is room to spare.

| In the trial | On the Quest |
|---|---|
| Glow from full-screen bloom | Glow drawn into the scene: a soft halo per pillar, wider soft-edged threads, pools on the water |
| Bright areas clip to white | Screen-style blending, so overlapping light saturates gently and keeps its colour |
| Sky computed for every pixel, every frame | The same sky painted once at load into a cube texture |
| 40 threads of 56 segments for every pillar | Full detail for the nearest pillars, fewer threads and segments with distance, chosen again after a teleport |
| Full reflection of every thread | Reflections at half the threads; none for far pillars |
| 620 sparks per falling number | Fewer and slightly larger, set by measurement |
| Both eyes drawn separately | Multiview, which the cathedral's three.js copy supports, with a fallback; foveation on |

The computer keeps the bloom version. Both use the same data, rules, colours and motion.

**If it misses 72 fps**, cut in this order and look again after each: spark count, reflections, water detail, render
scale. Thread quality on nearby pillars goes last, because it is the look.

## Parts

- `pipeline/sieve_light.py` writes `data/sieve-light.json`: each number's place, height, prime factors, colour and
  note, plus 121, the thread's path, and where the visitor starts (rules 3, 9 and 10). Schema in `docs/schemas/`,
  tests in `pipeline/tests/`.
- `core/sieveLight.ts` holds the rules with no graphics: what stands, what falls and when, who took what, what calls
  next, when the proof and the finale happen. Time is passed in, so it is fully testable.
- `cathedral/src/sieve/`: scene (sky, water, threads, sparks, numerals), sound, headset input, desktop input, words.
- Text goes through `cathedral/src/copy.ts` and stays marked as a draft there until Dalton approves it.

## Testing

- Pipeline: factors, positions and notes checked for every number; output identical on every run.
- Rules: strikes in any order always end with the 25 primes; 11 drops nothing once 2, 3, 5 and 7 are struck; each woken
  multiple carries its true taker; restart returns to 99 standing.
- End to end, on desktop and the emulated Quest 3: the full path by mouse and by controller, a snap turn of exactly
  30 degrees, no movement from a held stick, draw calls and triangles under target.
- Side-by-side pictures of the trial and the headset version, judged by eye before Dalton is asked to put it on.
- **On the real headset, only Dalton can check** frame rate, comfort and beauty. The page records frame times during
  the session and shows one line on leaving VR (average fps, share of slow frames) for him to read back.

## Getting it onto the headset

WebXR needs a proper https page. The published site (https://dgadapee00.github.io/truth-mines/) is one, and it updates only
from `main`. So the first headset visit needs Dalton to approve merging. The cathedral stays the front page; the
sieve gets its own address, `/sieve.html`. The site is public, so anyone with the address could open it.

## Claude's calls, for Dalton to check

- Controllers first; pinch works, but is not tuned.
- The visitor stands at their real height, lower than the computer's view, so the pillars will feel taller.
- No link from the cathedral to the sieve yet.
- The trial page stays in `prototypes/` as the reference for the look.
