# Ilha completa Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Open the Torre dos Números, the Jardim das Cores and the Lago das Descobertas on the island, each with one 6-stop English unit, an interior, growth, a nest thread, stickers and memory cards — with a Vercel preview after each place.

**Architecture:** Generalise the Árvore's per-area pieces (area ids, access, level, threads, suggestion, return flow, ninho sections, memory, exit routes, area screen) from `farol | letras` to `farol | letras | numeros | cores | lago`, without changing the farol or the tree. Each new place is a "simple area": a bank (`content/areas/<area>/bank.json`) turned by one shared builder into one ordinary unit file (`content/units/<area>-1.json`) that passes the existing `unitSchema`, an interior SVG builder, and a generic area screen.

**Tech Stack:** Next.js 16.4 (App Router, `cacheComponents`), React 19, TypeScript strict, zod, Vitest/jsdom, Playwright, Python voice tools (`tools/audio/`).

**Spec:** `docs/superpowers/specs/2026-12-04-ilha-completa-design.md`

## Global Constraints

- Owner rules in `CLAUDE.md` bind every task: never re-record an approved line, never change the voice/model/generator settings, the approved visual, saved-data formats or access rules of existing places, never merge to `main`. New lines use the existing pipeline unchanged (`npm run audio:lines`, `tools/audio/.venv/bin/python tools/audio/generate_eleven.py --only <ids>`, `verify.py --only <ids>`; key from the proxy, never ask for secrets).
- NESTOY teaches English: learned content `en-US`, Nino's instructions `pt-BR`. Only Nino speaks (no second voice).
- The farol (`forest-animals`) and the tree (`letras-1..4`) keep their ids, behaviour and tests unchanged.
- Progress v3, settings v1 and profile v1 formats unchanged; new stops use ids `<area>-1/<slug>` with slugs `song, lesson-1, lesson-2, lesson-3, story, challenge`.
- Area colours: Números `#F5B12E`, Cores `#A57BEA`, Mundo/Lago `#2EB8A4`. Never red as error feedback; orange `#FF9F43` only on Nino; touch targets ≥ 64 px; reduced motion = media query OR `html[data-motion="reduzir"]`.
- Next.js 16: read `node_modules/next/dist/docs/` before touching Next APIs; Activity keeps hidden routes alive — reset transient UI on arrival.
- All checks green at each commit: `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build`, `npm run e2e -- --trace off` (kill stale `next-server`/`next start` first; Chromium preinstalled; never `playwright install`). Commits end with the session attribution lines; no model identifiers in repo files. Push to `origin/ilha-completa` only.

## Review Focus

- A child with tree/farol progress opens the island after the update: new places appear ready, nothing earned is lost, farol/tree suggestions unchanged when the new places have no current stop (test in Task 1).
- Replaying a finished stop of a new place: no growth or thread replay (test in Task 1).
- A new place's lesson memory round contains only that place's cards (test in Task 1).
- Every segment any new unit can play (all adaptive levels) has an MP3 (test per place in Tasks 2–4).
- Phone landscape (844×390) and tablet: new interiors and lessons fit without page scroll (captures in Tasks 2–4, `tools/visual/screens.cjs`).

---

### Task 1: Areas framework (no visible change)

**Files:**
- Modify: `src/domain/letras/area.ts` (becomes the area registry; keep its exports working), `src/domain/trail/schema.ts` (path `area` enum), `src/domain/nestoy/island-view.ts`, `src/components/island/{IslandScreen.tsx,flows.ts,return.ts}`, `src/components/trail/exit-target.ts`, `src/app/parada/[unitId]/[stopSlug]/StopScreen.tsx`, `src/components/ninho/NinhoScreen.tsx`, `src/components/trail/memory/MemoryHome.tsx`, `src/components/trail/kit/Backdrop.tsx`
- Create: `src/domain/areas/simple-bank.ts`, `src/domain/areas/simple-build.ts`, `src/components/area/AreaScreen.tsx`, `src/components/area/area.css`, `tools/content/build-areas.ts` (`npm run content:areas`)
- Test: `tests/domain/areas/*.test.ts`, `tests/domain/nestoy/island-view.test.ts`, `tests/components/area/AreaScreen.test.tsx`

**Interfaces:**
- Produces:
  - `type Area = "farol" | "letras" | "numeros" | "cores" | "lago"`; `type SimpleArea = "numeros" | "cores" | "lago"`; `areaOfUnit(unitId): Area`, `areaOfStop(stopId): Area` (existing letras/farol results unchanged); `AREA_HOME: Record<Area, string>` = `{ farol: "/farol", letras: "/arvore", numeros: "/torre", cores: "/jardim", lago: "/lago" }`; `AREA_COLOR` with the constraint colours; `THREAD_INDEX` = `{ farol: 0, letras: 1, numeros: 2, cores: 3, lago: 4 }`.
  - `placeLevel(p: Progress, unit: Unit): 1|2|3|4` (same thresholds as `farolLevel`: 0→1, ≥1→2, ≥3→3, 6/6→4) and `placeLevelBefore(p, unit, stopId)`.
  - `AreaUnits` gains optional `numeros?: Unit; cores?: Unit; lago?: Unit` (present only when `hasContent`); `wovenThreads`, `nestThreads`, `lastPlayedByArea`, `suggestedPlace` extend to them; `LAUNCH_STATES` stays a constant but each simple place is `"pronto"` iff its unit `hasContent` (new `islandStates(areas): IslandStates`).
  - Simple bank (zod): `{ area: SimpleArea, unit: { id, title, banner, lessons: [3 × { opening, itemIds }], song: {...as SongStop}, story: {...as StoryStop, scene: "tree-room"|<new scene id>}, challenge: { opening, itemIds, sticker } }, items: [{ id, en, pt, art: ArtId, say: Narration, ask: Narration, prompt?: Narration, answerArt?: ArtId }] }`; `buildSimpleUnit(bank): Unit` deterministic, using the existing exercise kinds and `adaptive` slots (2/3/4 options), passing `parseUnit`.
  - `AreaScreen({ area, interior: { build(): string; landings: {x,y}[]; door } })`: the `/arvore` pattern for a single unit (6 landings, stops sequential, suggested stop glows, "×" → `/`).
  - Exit: quit → `AREA_HOME[area]`; done → `/?volta=<stopId>`; replay of a done stop → `/`; locked → `AREA_HOME[area]`.
  - Lesson memory round already scoped by `unitId` — keep it; ninho shows one sticker section per area with content.
- [ ] **Step 1:** Tests: `areaOfStop("numeros-1/song") === "numeros"`, existing farol/letras cases unchanged; `placeLevel` thresholds; threads/suggestion with a fake `numeros` unit (least recently played among areas with a current stop; unchanged when it has no current stop); return plan for a first `numeros-1` stop → new thread, place focus; replay → no growth; `buildSimpleUnit` on a small test bank passes `parseUnit` with the 6-stop order and is byte-stable; AreaScreen renders 6 landings, opens the current stop, "×" goes `/`. Run → FAIL.
- [ ] **Step 2:** Implement. No `content/areas/*` bank exists yet, so the island and app look exactly as today.
- [ ] **Step 3:** All checks green. Commit `feat(areas): one framework for every place on the island`.

### Task 2: Torre dos Números → preview 1

**Files:**
- Create: `content/areas/numeros/bank.json`, `content/units/numeros-1.json` (generated), `src/world/torre-interior.ts`, `src/app/torre/page.tsx`, art for number cards `num-1`…`num-10` (glyph style, like letter cards) and count cards `count-1`…`count-10` (N small drawn objects, e.g. apples/stars, laid out in a tidy grid) in `src/art/`, island tower growth levels 1–4 in `src/world/island.ts`, `content/path.json` entry `numeros-1` (`area: "numeros"`, `hasContent: true`), voices (`public/audio/*.mp3`) and `public/audio/song-numeros-1.mp3`
- Test: `tests/domain/areas/numeros.test.ts`, `tests/world/torre-interior.test.ts`, `e2e/torre.spec.ts`

**Interfaces:**
- Consumes: Task 1 (`buildSimpleUnit`, `AreaScreen`, registry, `placeLevel`).
- Produces: unit `numeros-1` "Numbers 1–10" (one…ten). Lessons: L1 one–three, L2 four–six, L3 seven–ten; templates: hear-and-tap the number card ("Toque no" + "three"), count-and-tap ("How many apples?" over `count-N` → tap `num-N`), true/false ("Isso é" + "five"?), match number ↔ count. Song: counting chant one…ten. Story: 3 pages counting things on the tower. Challenge sticker: a picture id (e.g. `kite` or a new `star` if drawn). Interior: wooden-block tower, 6 platforms going up, door at the bottom; colours from the bible + `#F5B12E`.
- [ ] **Step 1:** Tests: bank parses; unit passes `parseUnit`; committed `numeros-1.json` equals builder output; content segments are `en-US`, instructions `pt-BR`; every segment has an MP3; interior has 6 landings, deterministic, bible colours only; island draws the tower `pronto` with level markers; e2e: seeded profile → island → tap tower → `/torre` → play `numeros-1/song` and `lesson-1` (one wrong, then right) → back on the island focused on the tower, a yellow thread in the nest. Run → FAIL.
- [ ] **Step 2:** Implement (art, bank, `npm run content:areas`, interior, island levels, place line "Essa é a Torre dos Números!" and arrival/grew lines wired like the tree's, voices + verify, song via `chant.py numeros-1`).
- [ ] **Step 3:** Captures 390×844, 1024×768, 844×390 of island, `/torre`, a lesson, closing; look; fix. All checks green. Commit `feat(torre): the Torre dos Números opens with Numbers 1–10`; push. **Preview 1.**

### Task 3: Jardim das Cores → preview 2

**Files:** as Task 2 for `cores`: `content/areas/cores/bank.json`, `content/units/cores-1.json`, `src/world/jardim-interior.ts`, `src/app/jardim/page.tsx`, art `color-<name>` splash cards for red, blue, yellow, green, orange, purple, pink, brown, black, white and coloured objects for "find the X ball" (`ball-<color>` drawn by recolouring one ball shape), island garden growth levels, path entry, voices, `song-cores-1.mp3`. Tests and e2e `e2e/jardim.spec.ts` as in Task 2.
- **Produces:** unit `cores-1` "Colors". Lessons: L1 red, blue, yellow; L2 green, orange, purple, pink; L3 brown, black, white + review; templates: hear-and-tap the colour splash ("Toque no" + "blue"), find the coloured ball ("Find the" + "blue ball"), true/false, match colour ↔ object. Interior: stone path between flower beds, 6 beds; `#A57BEA`.
- Colour splashes may use real red/black as content; feedback stays never-red.
- [ ] Steps as Task 2 (tests → implement → captures/fix/green → commit `feat(jardim): the Jardim das Cores opens with Colors`; push). **Preview 2.**

### Task 4: Lago das Descobertas → preview 3

**Files:** as Task 2 for `lago`: `content/areas/lago/bank.json`, `content/units/lago-1.json`, `src/world/lago-interior.ts`, `src/app/lago/page.tsx`, gesture art (`gesture-hello` waving hand, `gesture-goodbye`, `gesture-morning` sun rising, `gesture-night` moon, `gesture-thanks` heart, `gesture-please` joined hands, `gesture-name` child pointing to self with name tag, `gesture-fine` happy face), island lake growth levels, path entry, voices, `song-lago-1.mp3`. Tests and e2e `e2e/lago.spec.ts`.
- **Produces:** unit `lago-1` "Hello!". Phrases (en): hello, goodbye, good morning, good night, thank you, please, "What's your name?" / "My name is Nino.", "How are you?" / "I'm fine!". Templates: Nino says a situation in pt-BR + an English line, the child taps the gesture card that answers ("Nino diz" + "Hello!" → tap `gesture-hello`; "How are you?" → tap `gesture-fine`); hear-and-tap the phrase card; true/false. Only Nino speaks. Interior: stepping stones and a dock, 6 stones; `#2EB8A4`.
- [ ] Steps as Task 2 (… commit `feat(lago): the Lago das Descobertas opens with Hello!`; push). **Preview 3.**

### Task 5: Validation

- [ ] Production build journey (`npm run build`, `npx next start`): island with all five places ready → one stop in each new place → return → ninho sections → memory; videos at 390×844 and 1024×768 with and without reduced motion; axe-core on `/torre`, `/jardim`, `/lago` and one lesson each; no long task > 100 ms on place entry; `tools/visual/screens.cjs` updated with the three places; fix defects. All checks green. Commit `chore(ilha): validation fixes`; push. Then the final whole-branch review.
