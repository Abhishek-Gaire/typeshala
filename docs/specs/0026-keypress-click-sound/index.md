# 0026. Keypress click sound for classic drills

**Date**: 2026-12-31
**Status**: Accepted

## Summary

This spec adds a soft click sound when you press a correct key in a classic drill. It gives you a steady rhythm cue while you type, using the sound choice you already have in Settings. Wrong keys keep the error beep from issue #23, and turning Sound off keeps everything silent.

## Requirements

**User stories**:

- As a learner, I want a soft click when I type a correct key so that practice has a steady rhythm.
- As a learner, I want the Sound setting to control the click so that I can keep practice quiet when I need to.

**Acceptance criteria**:

- **AC-1**: In a classic drill, a correct char or space press plays the soft click sound (`src/assets/sounds/click-soft.wav`) when Sound is on. This works for both the physical keyboard path and the on screen tap path.
- **AC-2**: A wrong char or space press in a classic drill plays only the error beep from issue #23 (no click sound added on top).
- **AC-3**: Backspace, correct input in free typing, and game input do not play the click sound in this slice.
- **AC-4**: When Sound is off, correct key presses and wrong key presses are silent. The existing Sound on/off setting and its saved value keep working as they do now.
- **AC-5**: Rapid repeated key presses do not create layered or stuck sound artifacts. Each press triggers one short playback.

## Decision

**Chosen option**: Option 1: Add a correct key click in the existing sound wrapper.

Add a small correct key playback function in the existing infrastructure sound wrapper and call it from classic drill handlers on correct char or space presses when Sound is on.

**Implementation skills**: `vercel-react-best-practices` (`vercel-labs/agent-skills`, `.agents/skills/vercel-react-best-practices/`), `typescript-advanced-types` (`wshobson/agents`, `.agents/skills/typescript-advanced-types/`)

## Feature design

**Data model sketch**:

No new data model and no store shape change. The existing `Settings.sound` boolean (default `true`) remains the only control.

**State transitions** (if applicable):

Not applicable. Sound playback is a small side effect of an existing key press event.

**API surface**:

| Endpoint            | Method | Key inputs | Key outputs | Auth | Key errors |
| ------------------- | ------ | ---------- | ----------- | ---- | ---------- |
| No new API endpoint | n/a    | n/a        | n/a         | n/a  | n/a        |

Local wrapper functions in `src/infrastructure/sound.ts`:

| Function                | Inputs | Output | Notes                                                           |
| ----------------------- | ------ | ------ | --------------------------------------------------------------- |
| `playWrongKeySound()`   | none   | `void` | Existing behavior, plays `error-beep.wav` for wrong drill keys. |
| `playCorrectKeySound()` | none   | `void` | New behavior, plays `click-soft.wav` for correct drill keys.    |

**Value sourcing** (every value each action produces, computes, or displays names where it comes from; a required value with no named source is an undecided input, resolve it before this spec is done, do NOT leave the build to invent it):

| Action                                    | Value produced / displayed     | Source                                                                                        |
| ----------------------------------------- | ------------------------------ | --------------------------------------------------------------------------------------------- |
| Correct drill char/space press (physical) | Whether the press is correct   | `expectedCode !== "" && hitCode === expectedCode` in `ClassicScreen` (same rule used today).  |
| Correct drill char/space press (tap)      | Whether the press is correct   | `expectedCode !== "" && key.code === expectedCode` in `ClassicScreen` (same rule used today). |
| Correct drill press sound decision        | Play click or stay silent      | `sound` prop (from `ui.sound` setting) and the correct press result.                          |
| Wrong drill press sound decision          | Play error beep or stay silent | `sound` prop and the wrong press result (existing #23 rule).                                  |
| Click audio asset                         | Sound file to play             | Bundled asset `src/assets/sounds/click-soft.wav` imported by the infrastructure wrapper.      |
| Error audio asset                         | Sound file to play             | Bundled asset `src/assets/sounds/error-beep.wav` imported by the infrastructure wrapper.      |

**Key invariants**:

- Correct char or space in a classic drill plays at most one click sound for that press when Sound is on.
- Wrong char or space in a classic drill plays at most one error beep for that press when Sound is on, and no click.
- Backspace never plays click or error sound.
- Free typing and game do not play click sounds in this slice.
- Sound playback stays in infrastructure code; views do not create `Audio` objects directly.
- No network or telemetry calls are added.

**Security model**:

No auth, no user data, and no regulated data. The feature only plays a local bundled audio file. No new permissions or secrets.

**Configuration required**:

None.

**Critical test scenarios** (each maps to an acceptance criterion in ## Requirements):

- Happy path: in a classic drill with Sound on, a correct physical key press and a correct on screen tap each call `playCorrectKeySound()` once, verifies **AC-1**.
- Failure case: in a classic drill with Sound on, a wrong physical key press or wrong tap calls `playWrongKeySound()` and does not call `playCorrectKeySound()`, verifies **AC-2**.
- Silence cases: Backspace, free typing input, and game input do not call `playCorrectKeySound()`, and Sound off prevents both click and error playback in classic drills, verifies **AC-3** and **AC-4**.
- Repeated press case: the playback wrapper resets the current audio element before playing so a second press restarts playback instead of layering sounds, verifies **AC-5**.

## Build plan

- [x] 1. Add `playCorrectKeySound()` to `src/infrastructure/sound.ts` using `src/assets/sounds/click-soft.wav`, with the same single element and reset pattern used by `playWrongKeySound()`, satisfies **AC-1**, **AC-5**.
- [x] 2. Update `src/features/classic/ClassicScreen.tsx` to call `playCorrectKeySound()` on correct char or space presses in drill mode for both physical and tap paths, while keeping wrong presses on the error beep only and leaving Backspace, free typing, and game untouched, satisfies **AC-1**, **AC-2**, **AC-3**, **AC-4**.
- [x] 3. Add or update tests (mocking the sound wrapper) to cover correct press click, wrong press no click, Backspace silence, Sound off silence, and both input paths, satisfies **AC-1**, **AC-2**, **AC-3**, **AC-4**, **AC-5**.

## Consequences

**Positive**:

- Correct typing gives immediate rhythm feedback without looking away from the keyboard.
- The change is small, testable, and reuses the existing Sound setting and wrapper pattern.

**Negative / tradeoffs**:

- `src/infrastructure/sound.ts` becomes a slightly generic name for two sounds; renaming can wait until there is a third sound.
- No volume control or sound style choice in this slice.
- Free typing and game remain silent for clicks, which may feel inconsistent until a later slice.

**Neutral**:

- `click-soft.wav` and `click-mechanical.wav` are already present as local assets; this slice uses only `click-soft.wav`.
- Spec 0009's Sound setting keeps the same meaning and storage shape.

## Follow-up

- [ ] Consider a later slice for click sound in free typing and/or the game, if wanted.
- [ ] Consider volume control and sound style selection (would need a settings shape change in TypeScript and Rust).
- [x] Renamed `sound.ts` to a neutral audio wrapper name.
