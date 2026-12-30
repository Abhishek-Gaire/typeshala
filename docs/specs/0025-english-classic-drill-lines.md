# 0025. English classic drill lines

**Date**: 2026-12-28
**Status**: Accepted

## Summary

The 12 English classic drills will use 43 exact lines each, shown one at a time. Completing a line moves directly to the next, and completing line 43 saves one attempt before a fresh run starts at line 1. Nepali drills keep their current behavior.

## Context

English classic prompts are currently generated as one long string. The existing screen divides that string into pages of groups, so it cannot preserve the supplied line boundaries or advance at each line.

The supplied `english-practice-lines.md` file contains new English text, not the original Typshala text. It is an input for this change and must not be committed. The checked in application data must contain an exact copy of its 12 sets of lines. Existing attempts use the same lesson IDs and save only when a drill is finished.

## Requirements

**User stories**:

- As a learner, I want to type one English drill line at a time so that I can focus on a manageable prompt.
- As a learner, I want my speed and accuracy to cover the full drill run so that results reflect all 43 lines.

**Acceptance criteria**:

- **AC-1**: Each of the 12 English classic drills has exactly 43 ordered lines copied exactly from `english-practice-lines.md`, including spaces and punctuation. The lines are stored as bundled drill data, not generated from key rules. The source Markdown file is not committed.
- **AC-2**: The selected English drill uses the line data for its existing lesson ID. Nepali Traditional and Romanized drills do not use or depend on the English line data.
- **AC-3**: The screen shows only the active logical line and its typed text. Completing the last character advances immediately to the next line without requiring an extra space or newline. Backspace, restart, key highlighting, error handling, and keyboard display continue to work. Long lines soft wrap within narrow Android screens, preserve their spaces, and do not cause horizontal overflow.
- **AC-4**: Completing line 43 saves one completed attempt using the existing attempt shape, then starts a fresh run at line 1. A run that is restarted or abandoned before line 43 is not saved.
- **AC-5**: WPM and accuracy accumulate across all 43 lines in one run. WPM uses the existing correct character and elapsed time formula. Accuracy uses all key presses and error hits in the run. Advancing a line does not reset either score.
- **AC-6**: English letters in Home drills use only Home row letter keys. English letters in Top drills use only Home and Top row letter keys. Punctuation is allowed in both checks, including the quotation marks in Home Level 3. Source text remains unchanged.
- **AC-7**: Traditional and Romanized prompt content, typing behavior, score behavior, and snapshots remain unchanged.
- **AC-8**: Tests cover all 12 drill IDs, 43 lines per drill, exact copied content, row key constraints, line advance, line 43 wrap, attempt saving at the cycle boundary, and unchanged Nepali behavior. The English portion of the classic drill documentation is updated.

## Options considered

### Option 1: Ordered line data with one saved run

Keep one ordered line array for each English lesson ID. Treat its 43 lines as one typing run and save once after the last line.

**Pros**:

- Preserves every source line and its boundaries.
- Keeps one cumulative score and one saved result for a complete run.
- Leaves the shared lesson and saved attempt shapes unchanged.

**Cons**:

- The English screen needs line aware rendering in addition to the existing prompt paging behavior.
- Old English best scores describe different prompt content.

### Option 2: Keep one prompt string and parse it in the screen

Put all lines in one prompt string and recover the lines while rendering.

**Pros**:

- Reuses the current prompt field and typing session.
- Avoids a separate lookup from lesson ID to line data.

**Cons**:

- Parsing and whitespace handling can lose the exact boundaries and spacing that are part of the source.
- The prompt string becomes the content source instead of ordered drill data.

### Option 3: Save each line as its own attempt

Finish and save an attempt after every line, resetting scores before the next line.

**Pros**:

- Each saved result is short and bounded.
- A learner can leave between lines without losing a saved result.

**Cons**:

- It breaks the requested cumulative WPM and accuracy for the 43 line drill.
- It records 43 results where the selected behavior expects one complete drill attempt.

## Decision

**Chosen option**: Option 1: Ordered line data with one saved run

Store the lines in a dedicated English only table keyed by the existing English lesson IDs. Treat all 43 lines as one attempt, save it after line 43, and then begin a fresh run at line 1.

**Implementation skills**: `vercel-react-best-practices` (`vercel-labs/agent-skills`, `.agents/skills/vercel-react-best-practices/`) · `tailwindcss` (`hairyf/skills`, `.agents/skills/tailwindcss/`)

## Rationale

The source is already organized as exact ordered lines, so storing those lines directly is safer than generating prompts or splitting a flattened string. One attempt per 43 line cycle matches the chosen cumulative scoring behavior and the app's existing rule of saving completed drills. The English table stays separate from the shared lesson shape, so the Nepali data and saved store schema do not need to change.

## Feature design

**Data model sketch**:

- `ENGLISH_CLASSIC_DRILL_LINES`: a bundled, read only record keyed by the 12 existing English lesson IDs. Each value is an ordered array of exactly 43 strings.
- Each English lesson ID relates to one line array. The arrays are application data only. They are not written to the local store.
- `Lesson`, `NewAttempt`, and the saved attempt model do not gain fields. Existing attempts continue to be saved through the current `onDone` and local store path.
- The source Markdown file is not part of the shipped data. Its exact text is copied into the bundled TypeScript data.

**State transitions**:

- An idle run becomes active on the first key, as it does today.
- The active line is derived from the typed character cursor and the lengths of preceding lines. Line boundaries do not require a key press.
- Completing a line advances to the next line while retaining the same run timer, correct character count, key press count, and error count.
- Completing line 43 saves one attempt, resets the run state, and returns to line 1.
- Restart clears the current run and returns to line 1. It does not save a partial run.

**API surface**:

- `ENGLISH_CLASSIC_DRILL_LINES` is a pure bundled domain constant, with lesson ID lookup and no bridge calls.
- `ClassicScreen` selects line data using the already selected English `lesson.id`. It uses the existing typing input, keyboard, attempt callback, and local persistence interfaces.
- No Rust command, storage migration, network call, or new user facing string is required.

**Value sourcing**:

| Action                            | Value produced or displayed            | Source                                                                                |
| --------------------------------- | -------------------------------------- | ------------------------------------------------------------------------------------- |
| Build bundled English content     | 12 ordered arrays with 43 strings each | Exact lines in `english-practice-lines.md`, copied into `ENGLISH_CLASSIC_DRILL_LINES` |
| Select the drill                  | Existing English lesson ID             | Existing `lessonsForClassic` selection by layout, screen, and level                   |
| Select the active line            | One line and its typed portion         | Current typing cursor and cumulative line lengths from the selected array             |
| Show the next key and error state | Existing keyboard cues and typed state | Current line character at the global cursor and the existing QWERTY key mapping       |
| Calculate WPM and accuracy        | Cumulative run scores                  | Existing typing session formulas over the run's actual characters and key presses     |
| Save the completed run            | One `NewAttempt` after line 43         | Existing attempt builder and `onDone` path                                            |
| Fit the prompt on Android         | Wrapped target and typed line          | Existing prompt area width, with wrapping that preserves source spaces                |

**Key invariants**:

- Each English lesson ID has exactly 43 source lines, in source order.
- Line text is never rewritten. Spaces and punctuation remain exact.
- The active line is a presentation boundary, not a saved attempt boundary.
- No separator character is typed between lines. WPM counts the actual source characters, and accuracy counts every key press, including errors.
- Only a completed 43 line run is saved. The next run starts with fresh score state.
- Nepali Traditional and Romanized line selection, prompt content, input, and scoring are unchanged.

**Security model**:

The feature uses bundled local text and the existing local attempt store. It adds no remote access, user data fields, permissions, or security boundary.

**Critical test scenarios**:

- Read every English lesson's bundled line data and verify 43 lines per ID plus exact source order and content, verifies **AC-1**, **AC-2**.
- Check Home and Top letter key sets while permitting punctuation, verifies **AC-6**.
- Type through a line and confirm immediate advance without an extra key, then backspace and restart, verifies **AC-3**.
- Type through all 43 lines, confirm one saved attempt with cumulative WPM and accuracy, then confirm line 1 starts a fresh run, verifies **AC-4**, **AC-5**.
- Verify a long line wraps without horizontal overflow and keeps repeated spaces, verifies **AC-3**.
- Compare Traditional and Romanized snapshots and exercise their existing typing paths, verifies **AC-7**.

## Build plan

1. Add the exact 12 English line arrays keyed by existing lesson ID. Add tests for line counts, source order, key constraints, and unchanged non English snapshots, satisfies **AC-1**, **AC-2**, **AC-6**, **AC-7**.
2. Connect the selected English lesson to its ordered lines and derive the active line from the cumulative cursor. Keep input errors, key cues, and run scoring cumulative, satisfies **AC-2**, **AC-3**, **AC-5**.
3. Save once after line 43, reset to line 1, and verify restart and wrap behavior, satisfies **AC-4**, **AC-5**.
4. Update the prompt presentation to preserve spaces and wrap long lines on narrow Android screens. Update the English documentation and focused tests, satisfies **AC-3**, **AC-8**.

## Consequences

**Positive**:

- Learners see manageable lines while their results still represent a full drill.
- The bundled source is explicit and reviewable. The exact lines no longer depend on generation rules.
- Nepali data and the saved attempt format remain unchanged.

**Negative / tradeoffs**:

- Existing English best scores use different content and are not directly comparable to the new runs.
- A full 43 line run must finish before its result is saved.

**Neutral**:

- Existing lesson IDs and attempt history are retained.
- No database migration or source Markdown file is needed in the shipped app.
