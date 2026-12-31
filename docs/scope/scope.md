# Scope: Typeshala

Desktop typing tutor for English and Nepali that runs fully on device for self learners. It teaches touch typing through short lessons with live feedback and saved progress.

**Build approach:** Skateboard (thinnest usable tutor first, then grow it).
**Workflow:** Alpha (after develop, check verify on real app). The project default level of rigor. `/architect` is the recommended first stop for a feature with a real decision, but skippable when you already know the build. Any feature can carry its own tag (for example · Beta) to do more or less.

_These are recommendations to keep your build orderly, not requirements. Skip anything that does not fit: if you already know how to build a feature, use `/develop` and skip `/architect`. You decide when a feature is `done`._

## At a glance

| #   | Feature                                    | Phase       | Status      |
| --- | ------------------------------------------ | ----------- | ----------- |
| 1   | Stack and architecture                     | Foundation  | done        |
| 2   | Coding standards and tooling               | Foundation  | done        |
| 3   | Data model local store                     | Foundation  | done        |
| 4   | Design system and bilingual UI foundation  | Foundation  | done        |
| 5   | Smallest usable English tutor              | Release 1   | done        |
| 6   | Structured lessons and progression         | Release 2   | done        |
| 7   | Nepali Romanized layout                    | Release 3   | done        |
| 8   | Nepali Traditional Preeti layout           | Release 3   | done        |
| 9   | Progress trends and stats screen           | Release 4   | done        |
| 10  | Settings language and themes               | Release 4   | done        |
| 11  | Bonus Ramayana game                        | Release 5   | done        |
| 12  | Polish and packaging three systems         | Release 6   | done        |
| 13  | Classic practice screens                   | Release 7   | done        |
| 14  | Single line prompt paging                  | Release 7   | done        |
| 15  | Nepali Traditional drill content pattern   | Release 7   | done        |
| 16  | Android immersive plus touch board         | Release 8   | done        |
| 17  | Release pipeline with mirrored CI          | Release 9   | done        |
| 18  | Dynamic classic drill generation           | Release 10  | done        |
| 19  | Preeti map correction and lesson coverage  | Release 11  | done        |
| 20  | All own syllabus                           | Release 12  | done        |
| 21  | All drill feel from real use               | Release 13  | planned     |
| 22  | Preeti legacy conjunct gaps                | Release 14  | done        |
| 23  | Rare conjuncts score as one unit           | Release 15  | done        |
| 24  | Nepali Romanized classic access            | Release 16  | done        |
| 25  | Romanized typing in the bonus game         | Release 17  | done        |
| 26  | App version and update link                | Release 18  | done        |
| 27  | Unused results and progress cleanup        | Maintenance | in-progress |
| 28  | Android compact chrome and safe areas      | Release 19  | done        |
| 29  | Fluid settings and keyboard sequence hints | Release 19  | done        |
| 30  | Desktop chrome enlargement and status bar  | Release 19  | done        |
| 31  | User profiles                              | Release 20  | done        |
| 32  | English classic drill lines                | Release 21  | done        |
| 33  | Keypress click sound                       | Release 22  | done        |

## Foundations

### 1. Stack and architecture · done · Beta

Decide Tauri plus React shape and scaffold a runnable app so later slices build on real structure. Includes your light standards leanings folded in.
**Done when:** the stack lives in a spec and the empty scaffold boots locally and passes build.

- [x] Decide the stack (spec): `/architect stack and architecture`
- [x] Scaffold from the decision: `/develop stack and architecture`
      Spec [0001](../specs/0001-stack-and-architecture/index.md) · code in `src/`, `src-tauri/`, `vite.config.ts`

### 2. Coding standards and tooling · done

Capture conventions from the real scaffold then install lint, format, and hooks so later code stays tidy.
**Done when:** root `AGENTS.md` reflects the real stack, and lint plus format run clean.

- [x] Capture conventions plus tooling choices: `/audit`
      Code in `AGENTS.md`, `eslint.config.js`, `.prettierrc.json`, `vitest.config.ts`

### 3. Data model local store · done · Beta

Define lessons, session results, settings, and progress saved on device through JSON store so later slices share one shape.
**Done when:** entities and save shape support lessons, results, settings, and trends with no breaking redo later.

- [x] Design it (spec): `/architect data model local store`
- [x] Build it: `/develop data model local store`
  - [x] Store plugin plus typed bridge and commands (AC-1, AC-2, AC-3)
  - [x] Bundled lessons plus settings with defaults and version (AC-2, AC-3)
  - [x] Attempt save plus progress reads with derived bests (AC-1, AC-5)
  - [x] Corrupt store recovery with backup (AC-4)
- [x] Verify it: `/check verify data model local store`
- [x] Test it: `/test data model local store`
      Spec [0002](../specs/0002-data-model-local-store/index.md) · code in `src-tauri/src/`, `src/domain/`, `src/infrastructure/`, `src/data/lessons/`

### 4. Design system and bilingual UI foundation · done

Set type, color, spacing, base components, light dark themes, large prompt text, full keyboard use, and English plus Nepali UI strings so flows feel cohesive.
**Done when:** `design.md` covers tokens and components, and base screens handle focus and keyboard in both languages.

- [x] Design it (spec): `/architect design system and bilingual UI foundation`
- [x] Build it: `/develop design system and bilingual UI foundation`
  - [x] Tokens plus themes plus bilingual bundles (AC-1, AC-3, AC-5)
  - [x] Base components on tokens with keyboard focus (AC-1, AC-4)
  - [x] Saved theme plus locale plus prompt size with states (AC-2, AC-3, AC-4, AC-5)
- [x] Verify it: `/check verify design system and bilingual UI foundation`
      Spec [0003](../specs/0003-design-system-bilingual-ui.md) · code in `src/styles/`, `src/i18n/`, `src/components/`, `src/hooks/`

## Release 1: smallest usable whole

### 5. Smallest usable English tutor · done · Beta

Type one English lesson against a prompt with live WPM and accuracy, virtual keyboard plus finger guidance, and result saved locally. This is the thin usable whole you could use tomorrow.
**Done when:** you can pick a lesson, type it, see live score, see next key lit, and find your result after restart.

- [x] Design it (spec): `/architect smallest usable English tutor`
- [x] Build it: `/develop smallest usable English tutor`
  - [x] Domain scoring plus session state with locked formulas (AC-2, AC-3)
  - [x] Picker plus typing view with live scores plus lit key (AC-1, AC-2, AC-3)
  - [x] Save plus result view plus reload after restart (AC-4)
  - [x] Error states plus keyboard focus plus bilingual strings (AC-5, AC-6)
- [x] Verify it: `/check verify smallest usable English tutor` (live run: picker plus typing plus save plus restart proven; AC-5 error forcing skipped)
- [x] Test it: `/test smallest usable English tutor` (36 tests green, scoring plus key map locked)
      Spec [0004](../specs/0004-smallest-usable-english-tutor.md) · code in `src/domain/scoring.ts`, `src/domain/keymap.ts`, `src/features/lessons/`, `src/features/typing/`, `src/features/results/`, `src/App.tsx` (picker plus result screens since retired by the classic shell, spec 0012; domain scoring stays)

## Release 2: grow with structure

### 6. Structured lessons and progression · done

Grow the tutor with ordered lessons per row, words, sentences, best scores, and unlock rules so learning builds step by step.
**Done when:** learners move through lessons in order, see best scores, and unlock next steps by clear rules.

- [x] Design it (spec): `/architect structured lessons and progression`
- [x] Build it: `/develop structured lessons and progression`
  - [x] Ordered lessons plus progression selectors (AC-1, AC-2, AC-3)
  - [x] Picker groups plus result next button (AC-1, AC-3, AC-4)
  - [x] Empty plus corrupt fallback (AC-5, AC-6)
- [x] Verify it: `/check verify structured lessons and progression`
      Spec [0005](../specs/0005-structured-lessons-and-progression.md) · code in `src/domain/progression.ts`, `src/features/lessons/LessonPicker.tsx`, `src/features/results/ResultView.tsx`, `src/App.tsx` (picker plus result screens since retired by the classic shell, spec 0012; progression domain stays)

## Release 3: Nepali layouts

### 7. Nepali Romanized layout · done

Add Romanized Unicode typing on the same engine and keyboard so Nepali learners can start with familiar keys.
**Done when:** you can switch to Romanized, type Nepali prompts, and save results like English.

- [x] Design it (spec): `/architect Nepali Romanized layout`
- [x] Build it: `/develop Nepali Romanized layout`
  - [x] Bundled map plus Devanagari lessons with no conjuncts (AC-1, AC-5)
  - [x] Domain romanize step with pending state plus scoring reuse (AC-2, AC-5)
  - [x] Picker plus settings layout switch with bests plus unlocks (AC-1, AC-4)
  - [x] Typing view with lit key plus sequence hint plus save plus result (AC-2, AC-3, AC-4)
  - [x] Empty plus error states with retry in active language (AC-6)
- [x] Verify it: `/check verify Nepali Romanized layout`
      Spec [0006](../specs/0006-nepali-romanized-layout.md) · code in `src/domain/romanize.ts`, `src/features/typing/useRomanizedSession.ts`, `src/data/lessons/ne-romanized.json`, `src-tauri/src/commands/lessons.rs`, `src/App.tsx`

### 8. Nepali Traditional Preeti layout · done · Beta

Add Preeti key mapping over open Unicode Devanagari with conjunct and matra handling so traditional typists learn true sequences.
**Done when:** you can switch to Traditional, type conjuncts correctly, and guidance still points at physical keys.

- [x] Design it (spec): `/architect Nepali Traditional Preeti layout`
- [x] Build it: `/develop Nepali Traditional Preeti layout`
  - [x] Bundled map plus lessons plus domain sequencer (AC-1, AC-5)
  - [x] Picker plus settings switch plus typing view with hints (AC-1, AC-2, AC-3)
  - [x] Save plus result plus error states (AC-4, AC-6)
- [x] Verify it: `/check verify Nepali Traditional Preeti layout`
- [x] Test it: `/test Nepali Traditional Preeti layout`
      Spec [0007](../specs/0007-nepali-traditional-preeti-layout/index.md) · code in `src/domain/preeti.ts`, `src/data/lessons/ne-traditional.json`, `src/features/typing/useTraditionalSession.ts`, `src/features/typing/TypingView.tsx`, `src/App.tsx`, `src-tauri/src/commands/lessons.rs`

## Release 4: progress and settings

### 9. Progress trends and stats screen · done

Show WPM trend, accuracy trend, and lessons done from saved results so learning gain stays visible.
**Done when:** you can open progress and read trends over time plus per lesson bests.

- [x] Design it (spec): `/architect progress trends and stats screen`
      Spec [0008](../specs/0008-progress-trends-and-stats-screen.md)
- [x] Build it: `/develop progress trends and stats screen`
      Spec [0008](../specs/0008-progress-trends-and-stats-screen.md) · code in `src/domain/progress.ts`, `src/features/progress/ProgressView.tsx`, `src/App.tsx` (progress screen since retired by the classic shell, spec 0012; `progress.ts` cleanup pending in #27)
  - [x] Progress selectors plus trend points plus lessons done
  - [x] Progress view plus layout filter
  - [x] Nav plus loading plus empty plus error states
- [x] Verify it: `/check verify progress trends and stats screen` (build green, 150 tests green, bundle proof)

### 10. Settings language and themes · done

Let you pick layout, UI language, theme, sound, and prompt size with all choices saved on device.
**Done when:** you can change each setting, restart, and find it kept, in English or Nepali UI.

- [x] Build it: `/develop settings language and themes`
      Spec [0009](../specs/0009-settings-language-and-themes.md) · code in `src/features/settings/SettingsView.tsx`, `src/hooks/useUiSettings.ts`

## Release 5: fun plus parity

### 11. Bonus Ramayana game · done

Add a separate Ramayana themed typing game with falling words to type in time, built from own code and openly licensed art.
**Done when:** you can start the game, type falling words to clear them, and see score, with no effect on lessons.

- [x] Design it (spec): `/architect bonus Ramayana game`
      Spec [0010](../specs/0010-bonus-ramayana-game/index.md)
- [x] Build it: `/develop bonus Ramayana game`
  - [x] Domain game state plus spawn plus tick plus typing match from bundled vocab
  - [x] Game view with falling words plus live score plus lives plus level on tokens
  - [x] Start plus pause plus restart plus quit plus end screen, lesson store untouched
  - [x] Nav entry plus empty plus error states in active language with keyboard focus
        Code in `src/domain/game.ts`, `src/features/game/GameView.tsx`, `src/App.tsx`

## Release 6: ship it

### 12. Polish and packaging three systems · done

Tidy theming, copy in both languages, icons, and native installers for Windows, macOS, and Linux so others can install and learn.

**Done when:** clean installers run offline from first launch with lessons, progress, and settings intact.

- [x] Build it: `/develop polish and packaging three systems`
      Spec [0011](../specs/0011-polish-and-packaging-three-systems/index.md) · code in `src-tauri/tauri.conf.json`, `package.json`, `docs/release-notes/v1.0.md`

## Release 7: classic parity

### 13. Classic practice screens · done

Bring back the classic six screen shell (Home, Top, Bottom, All, Game, Free) with one shared toolbar, level switch, language switch, two line prompt, and full virtual keyboard, each drill screen covering its own key set.
**Done when:** each of Home, Top, Bottom, All drills its own set through the shared shell, Game runs the Ramayana game inside the shell, Free types with no save, and level plus language rules hold.

- [x] Design it (spec): `/architect classic practice screens`
- [x] Build it: `/develop classic practice screens`
  - [x] Domain layout plus difficulty validator plus bundled drills (AC-4, AC-5, AC-6)
  - [x] Prompt plus keyboard plus shell chrome on tokens (AC-1, AC-6, AC-7)
  - [x] Six screens composed with level plus language preserved (AC-1, AC-2, AC-3, AC-5)
  - [x] Save plus error plus empty states in active language (AC-8)
  - [x] English drill pattern per spec 0013 (AC-1 to AC-5 of spec 0013)
- [x] Traditional drill pattern per spec 0015 (retirement note added to spec 0012)
- [x] Verify it: `/check verify classic practice screens`
      Spec [0012](../specs/0012-classic-practice-screens/index.md) · code in `src/domain/classicLayout.ts`, `src/domain/classicDrills.ts`, `src/components/ClassicShell.tsx`, `src/components/ClassicKeyboard.tsx`, `src/components/ClassicPrompt.tsx`, `src/features/classic/ClassicScreen.tsx`, `src/App.tsx`

### 14. Single line prompt paging · done

Show the classic drill target as one page of whole groups at a time with a slide plus a line counter, keeping scoring plus keyboard plus save unchanged.
**Done when:** the active page shows only its target slice plus typed slice with no counter row, groups never split, page edge plus backspace plus restart behave, and slide respects reduced motion.

- [x] Design it (spec): `/architect single line prompt paging`
- [x] Build it: `/develop single line prompt paging`
  - [x] Chunk helper plus tests for whole groups, 8 per page (AC-2)
  - [x] Paged prompt view with remainder hidden and no counter (AC-1)
  - [x] Page wiring forward plus back plus restart in container (AC-4)
  - [x] Slide plus reduced motion plus announcement plus full suite (AC-3, AC-5)
- [x] Verify it: `/check verify single line prompt paging`
      Spec [0014](../specs/0014-single-line-prompt-paging/index.md) · code in `src/components/ClassicPrompt.tsx`, `src/features/classic/ClassicScreen.tsx`

### 15. Nepali Traditional drill content pattern · done

Add mirrored finger pair drills for Traditional layout on Home, Top, Bottom, All screens with correct Preeti matra combos, matching the English pattern from spec 0013.
**Done when:** you can switch to Traditional, pick Home/Top/Bottom/All at each level, and type drills with real finger pairs and matra combos.

- [x] Design it (spec): `/architect Nepali Traditional drill content pattern`
- [x] Build it: `/develop Nepali Traditional drill content pattern`
  - [x] Add 12 Traditional rows with mirrored pairs and matra combos (AC-1, AC-2, AC-3, AC-4)
  - [x] L2 same-hand and L3 mixed-hand groups with no repeats (AC-5, AC-6)
  - [x] Lint passes on all rebuilt rows (AC-9)
- [x] Verify it: `/check verify Nepali Traditional drill content pattern`
- [x] Test it: `/test Nepali Traditional drill content pattern`
      Spec [0015](../specs/0015-nepali-traditional-drill-pattern.md) · code in `src/domain/classicDrills.ts`

## Release 8: Android practice

### 16. Android immersive plus touch board · done

Run the classic tutor fullscreen on Android in landscape with the status bar hidden until swipe, the device keyboard kept down, and the app board handling touch so every tap types directly.
**Done when:** the app launches in landscape with bars hidden, board taps type with physical parity and no device keyboard, swipe reveals bars that auto hide, and rotation stays locked.

- [x] Design it (spec): `/architect android immersive input fixes`
- [x] Build it: `/develop android immersive input fixes`
  - [x] Native immersive shell: manifest lock plus sticky bars plus core pin (AC-2, AC-3, AC-4)
  - [x] Board tap path plus device keyboard suppressed (AC-1)
  - [x] Debug APK device test (AC-1, AC-2, AC-3, AC-4)
- [x] Verify it: `/check verify android immersive input fixes` (live device: hidden bars, transient swipe, sensor lock, no IME; web boot plus 176 tests green)
      Spec [0016](../specs/0016-android-immersive-input-fixes.md) · code in `src/components/ClassicKeyboard.tsx`, `src/features/classic/ClassicScreen.tsx`, `src-tauri/gen/android/`

## Release 9: release automation

### 17. Release pipeline with mirrored CI · done

Build desktop installers for all three systems on every push to the release branch through GitHub Actions, with GitLab as source of truth push mirrored to GitHub, so each release ships from a draft with all assets attached.
**Done when:** pushing to release turns green on all five jobs and yields a draft release holding the nine desktop installer assets plus the Android APK and AAB.

- [x] Build it: release workflow with four-leg desktop matrix (macOS arm64 plus x64, Ubuntu, Windows) on `tauri-action`, plus a signed Android APK/AAB job (`typeshala.apk`, `typeshala.aab`) that runs after them
- [x] Verify it: green CI run plus draft release with 11 assets plus AppImage smoke test on device host
      Code in `.github/workflows/release.yml`

## Release 10: drill generation

### 18. Dynamic classic drill generation · done · Beta

Generate classic drill prompts from screen key sets plus a level rule for English, and from compact token groups with corrected counts for Traditional, so the content stops drifting and future edits are small.
**Done when:** English rows build from the generators, Traditional rows hold clean counts, lint and the snapshot test pass, English Home uses true finger mirrors, and spec 0013 is superseded.

- [x] Design it (spec): `/architect dynamic classic drill generation`
      Spec [0017](../specs/0017-dynamic-drill-generation.md) · code in `src/domain/drillPattern.ts`, `src/domain/classicDrills.ts`
- [x] Build it: `/develop dynamic classic drill generation`
  - [x] Generators plus fail fast validation with unit tests (AC-1, AC-2, AC-3, AC-7, AC-9)
  - [x] English rows derived from the generators (AC-1, AC-2, AC-3, AC-5)
  - [x] Traditional rows as compact token groups with clean counts (AC-4, AC-5)
  - [x] Snapshot test plus suite update (AC-6, AC-9)
  - [x] Spec 0013 superseded note and spec 0015 correction note (AC-8, done at spec capture)
- [x] Verify it: `/check verify dynamic classic drill generation`
- [x] Test it: `/test dynamic classic drill generation`

## Release 11: traditional corrections

### 19. Preeti map correction and lesson coverage · done · Beta

Correct five Traditional map rows to genuine Preeti values (half भ and ध, composed ो and ौ, full ङ on comma) and close the course gap with three tail lessons, removing the punctuation lesson no prompt can complete.
**Done when:** the corrected keys type their genuine units, every new lesson prompt types end to end, the removed lesson leaves the unlock order intact, and lint, format, typecheck, and the suite pass.

- [x] Design it (spec): `/architect preeti map correction and lesson coverage`
- [x] Build it: `/develop preeti map correction and lesson coverage`
  - [x] Correct the five map rows plus header note (AC-1, AC-2, AC-3, AC-5)
  - [x] Update map tests plus the differences note (AC-1, AC-2, AC-4, AC-5, AC-6)
  - [x] Append three tail lessons plus remove nt-punctuation (lesson AC-1, AC-3, AC-4)
  - [x] Coverage tests plus progression gap test (lesson AC-2, AC-3)
  - [x] Full gate: lint, format, typecheck, suite (S3) (lint, typecheck, and 249 tests green; repo wide format check still red on 6 pre existing files outside this change)
- [x] Verify it: `/check verify preeti map correction and lesson coverage` (live run done in an earlier session)
- [x] Test it: `/test preeti map correction and lesson coverage`
      Spec [0018](../specs/0018-preeti-map-correction-lesson-coverage/index.md) · code in `src/domain/preeti.ts`, `src/domain/keymap.ts`, `src/data/lessons/ne-traditional.json`

## Release 12: all syllabus

### 20. All own syllabus · done

Give All level 1 and 2 their own cross row groups in both layouts, so the review screen stops replaying row content.
**Done when:** All level 1 and 2 prompts mix rows in English and Traditional, lint and the snapshot pass, and row local plus All level 3 prompts are byte identical.

- [x] Design it (spec): `/architect all own syllabus`
- [x] Build it: `/develop all own syllabus`
  - [x] English columns plus All rows rewired (AC-1, AC-2)
  - [x] Traditional tables plus all four rows rewired, suite green (AC-3, AC-4, AC-5, AC-7)
  - [x] Snapshot plus spec pointers, untouched rows byte identical (AC-6, AC-7, AC-8)
- [x] Verify it: `/check verify all own syllabus`
      Spec [0019](../specs/0019-all-own-syllabus.md)
      Code in `src/domain/drillPattern.ts`, `src/domain/classicDrills.ts`

## Release 13: all drill feel

### 21. All drill feel from real use

Revisit the 400 token All L1 length plus a mid row checkpoint, and the All L2 column difficulty, once real use reports back, so the review rows stay fair and steady.
**Done when:** real use gives a call on L1 length and L2 difficulty, and any agreed tune ships with lint plus snapshot green.

- [ ] Tune from use: `/develop all drill feel` (Needs spec: no, small tuning)

## Release 14: preeti reference truth

### 22. Preeti legacy conjunct gaps · done

The 13 rare conjuncts plus reph are all typeable today through halant and matra composition, so the map header that calls them unreachable gets corrected, the coverage claim becomes a test, and the chart transcription gets its errors fixed.
**Done when:** the header describes the real situation, one test locks every barakhadi letter plus the 14 composition rows, the reference files match the charts, and lint, format, typecheck, and the suite pass.

- [x] Design it (spec): `/architect preeti legacy conjunct gaps`
- [x] Build it: `/develop preeti legacy conjunct gaps`
  - [x] Header gap paragraph rewritten in `src/domain/preeti.ts` (AC-2)
  - [x] Coverage block for the alphabet and the 14 composition rows (AC-3)
  - [x] Transcription corrected: `ङ्ग` row gone, `द्घ`, `र्य`, `हृ` rows added (AC-4)
  - [x] Differences note updated with the reachability table and codepoint caveat (AC-5)
  - [x] Full gate: lint, format, typecheck, suite (AC-1, AC-6, AC-7) (lint and typecheck clean, 274 tests green; format check still red on 2 pre existing files outside this change)
- [x] Verify it: `/check verify preeti legacy conjunct gaps` (AC-1, AC-6, AC-7 proved by a 303 line before and after runtime dump, AC-3 proved by mutating the map, AC-4 and AC-5 by reading the charts, AC-2 by source text)
      Spec [0020](../specs/0020-preeti-legacy-conjunct-gaps.md)
      Code in `src/domain/preeti.ts`, `tests/domain/preeti.test.ts`, `reference/preeti-keymap.ts`, `preeti-keymap-differences.md`

## Release 15: rare conjunct scoring

### 23. Rare conjuncts score as one unit · done

The 13 rare conjuncts plus `रू` type today but score as two or three units each, so a learner who types one perfectly is credited for three letters while every other composed letter counts once. The map gains 14 rows spelled with the keys already pressed, and the letters reach the learner through the All level 1 Traditional drill row, which is one of the twelve rows a screen can open.
**Done when:** each of the 14 letters is one unit both when typed and when a prompt is cut, plain typing of `द` `ह` and `र` is unchanged, the All level 1 Traditional row carries `ट्ट`, `द्व`, and `हृ`, the reference note reads single unit, and lint, format, typecheck, and the suite pass.

- [x] Design it (spec): `/architect rare conjuncts score as one unit`
- [x] Build it: `/develop rare conjuncts score as one unit`
  - [x] Fourteen rows in `PREETI_MAP` plus the header exception paragraph (AC-1, AC-2)
  - [x] Two expectations updated, fourteen rows, plain typing, guidance, and the stuck buffer pinned (AC-2, AC-3, AC-4, AC-5, AC-6, AC-9)
  - [x] Rare conjunct tokens in All level 1, token counts updated, one row per slot guard added (AC-7)
  - [x] Reference note reads single unit for the fourteen (AC-10)
  - [x] Full gate: lint, format, typecheck, suite (AC-8)
- [x] Verify it: `/check verify rare conjuncts score as one unit`
      Spec [0021](../specs/0021-rare-conjuncts-as-one-unit/index.md) · code in `src/domain/preeti.ts`, `src/domain/classicDrills.ts`

## Release 16: romanized classic parity

### 24. Nepali Romanized classic access · done · from spec 0022

Bring the Romanized layout into the classic practice path so it works like English and Traditional: restored session engine on the shared shape, a third toolbar control, and twelve generated drill rows for every screen and level. No store change, spec 0006 stays the record of the map and engine rules.
**Done when:** you can switch to romanized from the practice toolbar, type any classic drill with roman keys while Devanagari guidance and live scores behave, and save results like the other two layouts.

- [x] Design it (spec): `/architect Nepali Romanized classic access`
      Spec [0022](../specs/0022-nepali-romanized-classic-access/index.md) · code in `src/features/typing/useRomanizedSession.ts`, `src/domain/classicDrills.ts`, `src/domain/classicLayout.ts`, `src/features/classic/ClassicScreen.tsx`, `src/components/ClassicShell.tsx`
- [x] Build it: `/develop Nepali Romanized classic access`
  - [x] Restored engine on the shared session shape with domain tests for flush, pending, error, backspace order (AC-3, AC-4, AC-6)
  - [x] Thin wiring: third toolbar control, pool plus session branches, next key derivation, interim level 1 rows (AC-1, AC-3)
  - [x] Twelve generated drill rows with first key bucketing, lint, and snapshot (AC-2)
  - [x] Guidance plus save parity: buffer aware lit key, roman finger hint, wrong key mark, save with layout romanized (AC-3, AC-4)
  - [x] Quality gate: bilingual titles, Free and Settings unchanged, store opens untouched, suite green (AC-5, AC-6)
- [x] Verify it: `/check verify Nepali Romanized classic access`

## Release 17: game roman access

### 25. Romanized typing in the bonus game · done · from spec 0022

The game matched raw keys against prompt chars, so the Devanagari prompts in its pool were unreachable in the Romanized layout. Shipped in `7839135` (v1.0.4): `typeGame` converts romanized key sequences to Devanagari for prompt matching when the layout is romanized; lesson data unchanged.
**Done when:** a Devanagari game prompt is typeable in the active layout, with lesson data unchanged.

- [ ] Decide it (spec): `/architect romanized bonus game` (skipped — built directly without a separate spec)
- [x] Build it: romanized layout field on game state plus conversion in `typeGame`, layout passed through `GameView`
      Code in `src/domain/game.ts`, `src/features/game/GameView.tsx`

## Release 18: version and updates

### 26. App version and update link · done

The About dialog claims version 1.0.0 while the shipped app is 1.0.1, because the number is written into both translation bundles and drifts at every release. Nothing in the app points a user toward a newer build. Spec 0023 reads the real version from the Tauri shell, shows it in Settings and the About dialog, and adds one button that opens the download page. No automatic updater, no signing key, no feed.
**Done when:** Settings and the About dialog both show the version the shell reports, the stale literal is gone from both bundles, and the button opens the download page through the existing opener plugin with no new dependency, capability, Rust, or CI change.

- [x] Design it (spec): `/architect app version and update link`
      Spec [0023](../specs/0023-app-version-and-update-link/index.md) · code in `src/infrastructure/tauriApi.ts`, `src/hooks/useUiSettings.ts`, `src/components/VersionLine.tsx`
- [x] Build it: `/develop app version and update link`
  - [x] Bridge constants plus version read plus open with error shape (AC-5, AC-11, AC-12)
  - [x] Bilingual keys plus stale literal removed from both bundles (AC-3, AC-4)
  - [x] Version state in the hook with pending, ready, and failed (AC-2, AC-6, AC-7)
  - [x] About group in Settings plus version line in the dialog (AC-1, AC-3, AC-9)
  - [x] Wiring plus the opener failure notice (AC-5, AC-8)
  - [x] Tests for bridge, hook, both views, and i18n (AC-2, AC-3, AC-4, AC-6, AC-7, AC-10, AC-11)
- [x] Verify it: `/check verify app version and update link`

## Release 19: post-1.0.3 polish

### 28. Android compact chrome and safe areas · done

Compact single-row classic chrome on Android with safe-area insets so practice fits one screen without scrolling, the Game toolbar button hidden on Android (physical keyboard only), and the Top toolbar icon rendered as a color emoji there. Shipped in `f5b7fe5`, `7776caa`, and `39c11c3` (v1.0.4).
**Done when:** Android practice fits one screen, the game button is absent, and key glyphs stay clear of the camera cutout.

- [x] Build it: compact chrome plus safe-area insets plus hidden game button plus color-emoji Top icon
      Code in `src/components/ClassicShell.tsx`, `src/components/ClassicKeyboard.tsx`, `src/App.tsx`

### 29. Fluid settings and keyboard sequence hints · done

Settings page follows the theme and fills wide screens instead of a narrow column, layout pickers show each script's glyph (`Aa` / `अ` / `क`), and multi-key sequences carry numbered badges on the keys still to press. Shipped in `5b4ce8c` (v1.0.4).
**Done when:** settings reads the same in both themes at any width, and every key still to press in a sequence is badged in order.

- [x] Build it: fluid settings page plus glyph layout pickers plus numbered sequence badges on the keyboard
      Code in `src/features/settings/SettingsView.tsx`, `src/components/ClassicKeyboard.tsx`

### 30. Desktop chrome enlargement and typing status bar · done

Enlarged desktop classic chrome and a live typing status bar under the practice area. Shipped in `74e6d5e` (v1.0.4).
**Done when:** the desktop shell scales up with the larger chrome and live speed/accuracy figures stay visible while typing.

- [x] Build it: enlarged desktop chrome plus typing status bar
      Code in `src/components/ClassicShell.tsx`, `src/features/classic/ClassicScreen.tsx`

## Release 20: user profiles

### 31. User profiles · done

Add up to five local learner profiles so people sharing one installation keep separate progress. Move existing attempts into the first profile, keep settings shared, and let learners select, create, rename, and reset profiles from the practice toolbar.
**Done when:** two learners keep separate progress, existing attempts survive upgrade and reset, and the profile flow works in English and Nepali by keyboard and touch.

- [x] Design it (spec): `/architect user profiles`
      Spec [0024](../specs/0024-user-profiles.md)
- [x] Build it: `/develop user profiles`
  - [x] Store migration, default profile, and profile aware commands (AC-1, AC-7, AC-10)
  - [x] Startup selection, toolbar management, and profile summaries (AC-2, AC-3, AC-8)
  - [x] Create, rename, validate, and reset profiles (AC-4, AC-5, AC-6)
  - [x] Bilingual accessible controls and shared settings (AC-9)
        Spec [0024](../specs/0024-user-profiles.md) · code in `src-tauri/src/commands/profiles.rs`, `src-tauri/src/models.rs`, `src/features/profiles/`, `src/components/ClassicShell.tsx`
- [x] Verify it: `/check verify user profiles`

## Release 21: English classic drill lines

### 32. English classic drill lines · in-progress

Replace the 12 English classic prompts with 43 exact lines each, shown one line at a time, while keeping cumulative results for one complete run.
**Done when:** every English drill displays its exact 43 lines one at a time, saves one cumulative attempt after line 43, and Traditional plus Romanized behavior stays unchanged.

- [x] Design it (spec): `/architect English classic drill lines`
      Spec [0025](../specs/0025-english-classic-drill-lines.md)
- [x] Build it: `/develop English classic drill lines`
  - [x] Bundle the exact English lines and cover their counts plus key rules (AC-1, AC-2, AC-6)
  - [x] Advance lines and save cumulative runs at the cycle boundary (AC-3, AC-4, AC-5)
  - [x] Keep Nepali behavior, responsive display, tests, and docs correct (AC-3, AC-7, AC-8)
- [x] Verify it: `/check verify English classic drill lines`

## Release 22: sound feedback

### 33. Keypress click sound · done · from issue #37

Play a soft click on correct key presses in classic drills so typing has a steady rhythm cue, while wrong keys keep the error beep and Sound off stays silent.
**Done when:** a correct char or space press in a classic drill plays the soft click on both physical and tap paths when Sound is on, wrong keys still play only the error beep, and Backspace, free typing, and the game stay silent.

- [x] Design it (spec): `/architect keypress click sound`
      Spec [0026](../specs/0026-keypress-click-sound/index.md)
- [x] Build it: `/develop keypress click sound`
      Code in [src/infrastructure/sound.ts](../../src/infrastructure/sound.ts) and [src/features/classic/ClassicScreen.tsx](../../src/features/classic/ClassicScreen.tsx)
  - [x] Add correct key click playback in the sound wrapper (AC-1, AC-5)
  - [x] Wire click into classic drill key and tap handlers, keep wrong key and silence rules (AC-1, AC-2, AC-3, AC-4)
  - [x] Cover click, silence, and both input paths in tests (AC-1, AC-2, AC-3, AC-4, AC-5)
- [x] Verify it: `/check verify keypress click sound`

## Maintenance

### 27. Unused results and progress cleanup · in-progress

Since the classic shell (spec 0012) stopped routing to the result and progress screens, `ResultView`, `ResultCard`, `src/domain/progress.ts`, and `getProgress` were reached only by tests. A scan also found dead token exports (`colors`, `radius`) and exports used only inside their own file. Partially shipped in `7839135` (v1.0.4): `ResultView`, `ResultCard`, and the dead `colors`/`radius` token exports are removed. Still open: `src/domain/progress.ts` and `getProgress` remain under `src/` reached only by tests, so the trends-screen decision (restore or remove) is not yet made.
**Done when:** the future of the trends screen is decided, nothing under `src/` is reached only by tests or not at all except intentional test surface, and every remaining export has a real consumer.

- [x] Remove `ResultView`, `ResultCard`, and dead `colors`/`radius` token exports (`7839135`)
- [ ] Decide whether `src/domain/progress.ts` plus `getProgress` go or the trends screen returns, then remove what stays unused
- [ ] Design it (spec): `/architect unused results and progress cleanup`

## Deferred

Out of scope for the current build pass, kept so the plan stays honest.

- **Cloud sync and accounts**: stays local only, no network calls, no sign in
- **Mobile port**: Android now in scope (row 16); desktop installers already shipped, iOS not started
- **Online leaderboards**: progress stays on device only
- **Free run history**: decided to save word counts; implementation waits on a save trigger design (spec 0012 follow-up)
- **Romanized spelling variants**: whether alternate roman spellings count as correct (spec 0006 follow-up)
- **Profile deletion or revisiting the five profile cap**: deferred from user profiles (spec 0024)

## Legend

**The decision box.** Every feature carries exactly one, the sub task whose label ends with `(spec)`. Its wording varies (`Design it (spec)` normally, `Decide the stack (spec)` on Stack and architecture), so skills locate it by that `(spec)` suffix, never by an exact label. Every other box is an execution box and `/architect` never ticks one.

**Feature lifecycle**: the scope updates as a feature moves; each row is what it shows and who sets it:

| State                        | Set by                                                                                 | The feature shows                                                                                                                                                                                                                        |
| ---------------------------- | -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `planned` · needs a decision | `/scope`                                                                               | one box: `Design it (spec): /architect <feature>`                                                                                                                                                                                        |
| `in-progress` (designed)     | **`/architect` at spec capture**                                                       | `Design it` ticked; spec linked; `Build it: /develop <feature>` + **2 to 5 milestones**; the tier closing boxes (`Verify it` Alpha and up, `Test it` Beta and up, `Review it` + `Document it` GA); any surfaced follow up enrolled       |
| `in-progress` (building)     | `/develop`                                                                             | milestone sub boxes tick one by one; code pointer filled                                                                                                                                                                                 |
| `in-progress` (verified)     | `/check verify`                                                                        | `Build it` + milestones ticked; `Verify it` ticked                                                                                                                                                                                       |
| `done`                       | **you, when you decide it is** (any skill sets it when you say so); `/sync` reconciles | boxes you ran ticked, skipped ones marked skipped; the tier last stage (`Prototype` after `/develop`; `Alpha` after `/check verify`; `Beta` and `GA` after `/test`) is the suggested point to call it done; `/sync` captures conventions |

- **Next step** = the first unticked box (always a command or a tracked milestone).
- **needs a decision** = run `/architect` first; otherwise straight to `/develop` (or `/audit` for standards and tooling). The tag drops once the spec is captured.
- **Atomic build tasks live in the spec `## Build plan`, not here**: the scope carries only the milestone rollup.
- **Status** `planned` to `in-progress` to `done`, plus `existing` (before workflow) and `dropped` (de scoped, kept for history).
- **Approach tag** beside a heading (for example · Facade) overrides the project default for that feature; no tag = inherits it.
- **Workflow tier tag** beside a heading (for example · GA, · Prototype) sets that one feature rigor above or below the project default; no tag inherits the default. It decides the feature check boxes and each skill next suggestion.
- **Workflow** (header line) is the project default, what runs after `/develop`: **Prototype** = nothing (trust develop own build time self check); **Alpha** = `/check verify`; **Beta** = `/check verify` then `/test`; **GA** = adds a fresh model `/check review` then `/document`. A feature built on an unratified decision (an `Assumed` spec) stays flagged, but that never blocks `done`.
- **Pointer line** (`spec <n> · code in <path>`): the spec link added by `/architect`, the code path by `/develop`.
