# Sieve of light on the Quest 3: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox syntax.

**Goal:** the trial scene, `prototypes/sieve-of-light.html`, playable on a Quest 3 from its own page without losing its look.

**Architecture:** the pipeline writes every number's place, height, strands, colour and note. `core/` holds the rules
with time passed in. `cathedral/sieve.html` draws them in one of two looks: `desk` (the trial, with bloom) and `headset`
(glow painted in, detail by distance). Both looks read one state texture.

**Tech stack:** Python pipeline, TypeScript, the cathedral's super-three 0.181, WebXR, Web Audio, Playwright with IWER.

**Spec:** `docs/superpowers/specs/2026-12-23-sieve-of-light-quest-design.md`

**Execution:** native, in this session. Dalton waived further review ("make it however you see fit").

## Global constraints

- 72 fps on the Quest 3; under 100 draw calls and 500k triangles (CLAUDE.md); target at most 200k triangles in the headset look.
- `core/` imports no three.js. Layout lives in the pipeline. No hand edits in `data/`.
- Teleport and a 30-degree snap turn only. Nothing else moves the visitor or turns the view.
- Written lines go through `cathedral/src/copy.ts` and stay drafts until Dalton approves the wording.
- No secrets and no network calls besides the page's own files.

## One change from the design

Multiview stays off unless the address has `?multiview`. The scene has about 20 draw calls, so drawing both eyes at once
saves little, and that path cannot be run on this machine. It should not make its first appearance on Dalton's face.

## Review focus

1. The headset comes off, or the system menu ends the session mid-scene: the page carries on where it was. (Task 5)
2. A number is touched while it is still growing, or twice: nothing happens the second time. (Task 2)
3. Numbers are touched in an odd order, 11 first included: it still ends with the 25 primes and the proof. (Task 2)
4. VR is entered halfway through: the same numbers are standing. (Task 5)
5. Audio is blocked or missing: the scene plays silently. (Task 4)

## Tasks

### Task 1: data
Files: create `pipeline/sieve_light.py`, `docs/schemas/sieve-light.schema.json`, `pipeline/tests/test_sieve_light.py`; modify
`pipeline/config.yaml` (`sieve_light`), `pipeline/__main__.py` (stage `sieve`), `pipeline/schema.py` (`SIEVE_LIGHT_SCHEMA_VERSION = 1`).
Produces `data/sieve-light.json`: `{schema_version, conventions, count, beyond, base_hz, wave_speed, roam_radius, start{pos,yaw},
numbers[{n,pos[x,z],height,factors,hz}], colours{prime: "#rrggbb"}}`.
- [ ] Tests: factors by trial division; `|pos| = 2.6 sqrt(n)`; squares on +X; height `1.75 ln n` (0.55 for 1); `hz = 55 n`; 101 entries
  ending at 121; schema valid; two builds are byte-identical. See them fail, implement, pass, commit.

### Task 2: rules
Files: create `core/sieveLight.ts`, `core/tests/sieveLight.test.ts`.
Produces `parseSieveLight(json): SieveLightFile`; `class SieveLight(file)` with `birth/death/touched: Float64Array`, `taker: Int16Array`,
`begin(now)`, `touch(n, now): SieveEvent[]`, `standing(n)`, `calling(now): number`, `lineAt`, `finaleAt`, `cleared`;
`SieveEvent = {kind: 'ring'|'fall'|'wake'|'beyond'|'again', n, at, by}`.
- [ ] Tests: 2, 3, 5, 7 leave 50, 34, 28, 25 standing; 11 then drops nothing and wakes 22..99 with their takers 2,3,2,5,2,7,2,3;
  121 is born after the ripple reaches it; review focus 2 and 3; 1 restores 99. Fail, implement, pass, commit.

### Task 3: the two looks
Files: create `cathedral/sieve.html`, `cathedral/src/sieve/{glsl,look,detail,state}.ts`, `detail.test.ts`; modify `cathedral/vite.config.ts`.
Produces `buildLook(kind: 'desk'|'headset', file, shared): Look {group, place(eye), dispose()}`; `threadsFor(distance): {threads, segments}`.
- [ ] Test the triangle total of `threadsFor` from the start and from 200 seeded spots: at most 200k. Build; compare pictures with the trial.

### Task 4: sound, words, desktop
Files: create `cathedral/src/sieve/{sound,words,desk,pick,main}.ts`, `pick.test.ts`; modify `copy.ts`, `cathedral/package.json` (two fonts).
- [ ] Test `pick(ray, numbers, standing)`: the pillar under the ray, nearest in angle, nothing beyond reach, never a fallen one.

### Task 5: headset
Files: create `cathedral/src/sieve/{headset,frames}.ts`, `frames.test.ts`, `e2e/cathedral-sieve.spec.ts`.
- [ ] Test `FrameLog`: average fps and share of frames over 1.5 times the target.
- [ ] End to end, desktop and emulated Quest: the full path; 30-degree snap; a held stick does not slide; review focus 1 and 4; calls and triangles.

### Task 6: finish
- [ ] README, CLAUDE.md, HANDOFF.md; full checks; side-by-side pictures; one fresh review of the branch; push.
