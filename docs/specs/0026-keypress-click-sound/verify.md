# Verify: Keypress click sound for classic drills · spec 0026 · updated 2026-12-31

_Steps derived from spec 0026 acceptance criteria. `/check verify` runs these; `/test` locks the durable ones._

## UI / manual

- [x] Open a classic drill with Sound on. Press a correct key on the physical keyboard, then tap a correct key on the on screen board. Each press should play the soft click (`src/assets/sounds/click-soft.wav`) once. (AC-1) (value source: correct press detection from `expectedCode` match, sound decision from `ui.sound` plus correct result, click asset `click-soft.wav`)
- [ ] In the same drill with Sound on, press a wrong key and tap a wrong key. Each wrong press should play only the error beep, with no click added on top. (AC-2) (value source: wrong press detection, wrong press sound decision, error asset `error-beep.wav`)
- [ ] In the same drill, press Backspace. Then switch to free typing and type correct input. Then play the game and type input. None of these should play the click sound. (AC-3)
- [ ] Turn Sound off in Settings, go back to a classic drill, and try a correct press and a wrong press (physical and tap). Both should be silent. Turn Sound back on and confirm the saved setting still works as before. (AC-4) (value source: sound decision uses the saved `ui.sound` setting)
- [ ] With Sound on, press correct keys quickly several times in a row. You should hear one short click per press, with no layered or stuck sound. (AC-5) (value source: wrapper resets the current audio element before play)

## Commands

- [x] `npm test` → all tests pass, including the click sound wrapper and ClassicScreen sound tests. (AC-1, AC-2, AC-3, AC-4, AC-5)

## Acceptance criteria coverage

- AC-1: first UI step and command step.
- AC-2: second UI step and command step.
- AC-3: third UI step and command step.
- AC-4: fourth UI step and command step.
- AC-5: fifth UI step and command step.
