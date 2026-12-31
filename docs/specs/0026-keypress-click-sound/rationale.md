# 0026. Keypress click sound for classic drills (rationale)

This file holds the decision history for [0026](./index.md).

## Context

Classic drills already give visual feedback for key presses, and issue #23 added an error beep for wrong char or space presses. Correct typing is still silent, so long practice sessions have no positive sound cue. The Sound setting already exists in Settings and in the saved store (see spec 0009), and the app already has a small sound playback wrapper in `src/infrastructure/sound.ts` plus bundled sound files in `src/assets/sounds/`.

This feature is small and local to the typing UI. It must not add network calls, telemetry, new dependencies, or a new settings shape. The same frontend runs on desktop and Android, so the sound must work through the same path on both.

## Options considered

### Option 1: Add a correct key click in the existing sound wrapper (recommended)

Add a `playCorrectKeySound()` function beside `playWrongKeySound()` in `src/infrastructure/sound.ts`, using `click-soft.wav`. Call it from the classic drill press handlers only when the press is a correct char or space and Sound is on.

**Pros**:

- Smallest change that fits the current code and the issue #23 pattern.
- Keeps all playback in one infrastructure wrapper, which is easy to test by mocking one module.
- No settings or store change.

**Cons**:

- The wrapper file name (`sound.ts`) becomes a bit narrow once it holds more than error sounds.
- Uses one shared browser audio element per sound, which is simple but not a full audio system.

### Option 2: Create a general audio service with volume and sound variants now

Build a small audio service that supports click and error sounds, volume, and future sound selection.

**Pros**:

- Gives one place for future click styles and volume control.
- Could cover game and free typing later with less follow up work.

**Cons**:

- Larger than the need right now and adds choices the user did not ask for.
- Volume would require a TypeScript and Rust settings shape change, which this slice avoids.

### Option 3: Use WebAudio tones instead of the wav asset

Generate a short click with WebAudio instead of playing `click-soft.wav`.

**Pros**:

- No asset import for the click.
- Easy to tune pitch and length in code.

**Cons**:

- Ignores the asset the user already chose.
- Sounds different from the selected `click-soft.wav` and would need tuning.

## Rationale

This is the thinnest useful slice. The user already chose `click-soft.wav`, the Sound setting already exists, and issue #23 already proved the wrapper pattern for wrong key audio. Adding the click in the same wrapper keeps playback out of views and keeps the change easy to test with the same mock pattern.

Option 2 would solve future volume and sound selection, but it adds store and UI work that is not needed for the first click feedback. Option 3 would avoid using the chosen asset. The selected option gives the learner the rhythm cue now and leaves room for a later volume or sound style feature.
