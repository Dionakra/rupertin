# AGENTS.md — PipeCalc

Instructions for any AI coding agent (Claude Code, Codex, etc.) working in
this repository. See `SYSTEM.md` for the product/domain spec — read it first
if you haven't; the formulas and glossary there are the source of truth.

## Tech stack

- **Vue 3** (Composition API, `<script setup>`) + **TypeScript** (strict mode)
- **Vite** for build/dev
- **Pinia** for state management
- **Vitest** for unit tests, **@vue/test-utils** for component tests
- **Vue Router** for navigation
- Package manager: npm (use `npm ci` in CI, `npm install` locally)

## Commands

```bash
npm install        # install deps
npm run dev        # local dev server
npm run build      # production build
npm run test       # run unit tests (Vitest)
npm run test:watch # watch mode
npm run lint       # eslint
npm run typecheck  # vue-tsc --noEmit
```

Run `npm run test` and `npm run typecheck` before considering any change
complete. A calculation change without a passing test is not done.

## Project structure

```
src/
  calculations/     # pure TS functions — no Vue, no DOM. One file per module
                     # from SYSTEM.md §3 (offset.ts, rollingOffset.ts, etc.)
  data/              # static reference data (pipe schedules, fitting dims)
  components/        # Vue components (presentational + form inputs)
  views/              # route-level pages
  stores/             # Pinia stores
  units/              # unit conversion + formatting (imperial/metric)
tests/
  calculations/       # unit tests mirroring src/calculations/, one-to-one
```

## Non-negotiable rules for this codebase

1. **All math lives in `src/calculations/`, as plain TypeScript functions with
   no Vue/DOM dependencies.** Components call these functions; they never
   embed formulas inline. This keeps the math independently testable and
   reviewable by a non-programmer (the domain expert) if needed.

2. **Every calculation function needs a unit test with a real, known-correct
   worked example** — not just an arbitrary input/output pair invented on the
   spot. When adding or changing a formula:
   - State the formula and its source (see SYSTEM.md §3) in a comment above
     the function.
   - Add at least one test case that matches a textbook/reference pipefitting
     example (e.g. standard 45° offset tables, a known rolling-offset result).
   - If you cannot find or verify a reference value, say so explicitly in the
     PR/commit message and flag it for the domain expert (the user's father)
     to check — do not invent a "plausible" expected value.

3. **Never silently round intermediate values.** Convert to a display unit
   only at the final formatting step (see `src/units/`). Internal math is
   always in millimeters as floats.

4. **Do not introduce new formulas or approximations not listed in
   SYSTEM.md** without flagging it clearly in your response — pipefitting
   math has established standards (ASME B36.10M/B36.19M, ANSI B16.9); don't
   substitute a "close enough" derivation.

5. **Angle and unit conventions:**
   - Angles in degrees at the UI/API boundary; convert to radians only inside
     calculation functions that need `Math.sin`/`Math.cos`/etc.
   - Imperial fractional display defaults to nearest 1/16", configurable.
   - Always label which unit a number is in — never return a bare number from
     a calculation function without a paired unit or a documented convention.

6. **Every result the UI shows should be able to display "how we got this"**
   — the inputs and formula used — per SYSTEM.md §6. Don't build calculators
   that only show a final number with no way to check the work.

7. **Offline-first**: don't add a runtime dependency on a network call for
   any core calculation or reference data lookup. Reference data (schedules,
   fitting dimensions) ships in the bundle.

## Code style

- `<script setup lang="ts">` everywhere; no Options API.
- Strict TypeScript — no `any` in `src/calculations/` or `src/units/`.
- Name things using the glossary in SYSTEM.md §2 (`offset`, `travel`, `run`,
  `takeOff`, `trueOffset`, `rollingAngle`, etc.) so domain terms map 1:1 to
  code — don't invent synonyms.
- Keep components small; push logic out to `calculations/` and `stores/`.

## Commit / PR conventions

- Reference which SYSTEM.md section a change implements or modifies, e.g.
  `feat(calc): implement rolling offset per SYSTEM.md §3.2`.
- If a change touches a formula, the diff should make the test change visible
  alongside the implementation change — don't update one without the other.

## When unsure about domain math

This app's whole value proposition is correctness. If a formula, standard
value, or edge case (e.g. non-standard fitting, unusual schedule) isn't
covered in SYSTEM.md and you're not certain of the correct approach:
- Implement the parts you're confident about.
- Explicitly flag the uncertain part in your response rather than guessing.
- Suggest it be verified against a pipefitter's reference book or the
  domain expert before shipping.
