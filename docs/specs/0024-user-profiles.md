# 0024. User profiles

**Date**: 2026-12-27
**Status**: Accepted

## Summary

Profiles let up to five learners share one installation while keeping their lesson progress separate. Existing progress moves into the first profile, and settings remain shared. The app keeps profile data in its current local store, with a toolbar dialog to select, create, rename, and reset learners.

## Context

Typeshala currently stores attempts together and has one temporary name field in the practice toolbar. Multiple learners on one device therefore share progress, while the name does not survive restart. The app is designed to work offline and already stores settings and attempts in a versioned local file.

The profile feature must preserve saved attempts during upgrade, keep each new attempt attached to the learner who started its lesson, and keep reset history recoverable. The profile names are labels, not accounts. They do not authenticate learners or protect one learner's information from another person using the same operating system account.

## Requirements

**User stories**:

- As a learner, I want my lesson progress kept separate from other learners so that we can share one installation.
- As a learner, I want my existing progress to remain available after the app adds profiles.
- As a learner, I want to choose, create, rename, and reset a profile from the practice screen.

**Acceptance criteria**:

- **AC-1**: On a fresh install, the app creates one localized `Learner 1` profile. On upgrade from the existing store format, treated as legacy version 1, it creates one profile, assigns every existing attempt to it, sets its progress start time to the earliest attempt time or migration time when there are no attempts, keeps settings unchanged, and selects it as active.
- **AC-2**: Profile initialization completes before the app shows learner progress. Startup uses the saved active profile without opening a dialog, regardless of the number of profiles. The toolbar opens profile management, where OK activates the selection and Cancel keeps the current active profile.
- **AC-3**: The toolbar opens profile management between lessons. The list shows profiles in creation order, their names, and their average speed. Selecting a profile and pressing OK changes the active profile. Cancel leaves the active profile unchanged and discards pending creation or rename changes. The manager is unavailable during an active lesson.
- **AC-4**: A learner can create up to five profiles. A new profile is created and activated only when OK is pressed. Cancel does not persist it. The name is trimmed, required, at most 40 Unicode characters, and unique after trimming and Unicode lowercase conversion. New profiles suggest the next available localized `Learner N` name. At the limit, adding is disabled with an explanation.
- **AC-5**: A learner can rename a profile without changing its progress. The same name validation rules apply.
- **AC-6**: After separate confirmation, reset advances the selected profile's progress start time, keeps its name and all saved attempts, and removes earlier attempts from its current progress and average. A confirmed reset is saved immediately and is not undone by Cancel in the profile manager. Reset is unavailable during an active lesson.
- **AC-7**: Every saved attempt belongs to the profile captured when its lesson starts. Progress reads filter by profile and by its progress start time. Profiles cannot read or change another profile's progress through the UI.
- **AC-8**: Average speed is derived as the arithmetic mean of completed attempt WPM values for that profile since its progress start time. It shows no numeric value before a completed attempt exists. The toolbar keeps live session WPM separate from the historical profile average.
- **AC-9**: App settings remain shared across profiles. Profile labels and controls use the English and Nepali string bundles and are usable by keyboard, touch, and screen readers.
- **AC-10**: A failed profile migration leaves the original store intact, reports an error, and retries on the next launch. If the saved active profile id is invalid, the app selects and saves the first profile and shows a notice. Invalid profile requests and store failures return the standard bridge error and do not appear successful.

## Options considered

### Option 1: Profiles linked to the shared attempt collection

Store profile records together and add a profile id to each attempt. Continue deriving best scores and averages from saved attempts.

**Pros**:

- Preserves the existing append only attempt collection and read patterns.
- Keeps profile ownership explicit and allows progress to be derived without duplicate saved totals.
- Supports a single migration that assigns current attempts to the first profile.

**Cons**:

- Every progress read must filter by profile and progress start time.
- The schema migration must update every legacy attempt before the new profile id becomes required.

### Option 2: Nested attempt collections per profile

Store each profile's attempts inside its profile record or in a separate collection keyed by profile.

**Pros**:

- Profile ownership follows the data container.
- Reading one profile's history can avoid filtering a shared collection.

**Cons**:

- Reworks existing save and progress paths.
- A partial migration could leave attempts split between old and new storage shapes.

### Option 3: Separate store files per profile

Keep one profile index and create an independent store file for each learner.

**Pros**:

- Each profile's data is separated at the file level.
- A profile can be backed up or moved independently in a future feature.

**Cons**:

- Adds file lifecycle, recovery, and synchronization work without a current export or privacy requirement.
- Makes shared settings and profile migration more complicated.

## Decision

**Chosen option**: Option 1: Profiles linked to the shared attempt collection

Use the existing Tauri store and typed command bridge. Add profiles and active profile metadata, add a required profile id to attempts, and derive each profile's progress and average from its attempts.

**Implementation skills**: `tauri` (`full-stack-skills/tauri-skills`, `.agents/skills/tauri/`) · `tauri-app-store` (`full-stack-skills/tauri-skills`, `.agents/skills/tauri-app-store/`) · `typescript-advanced-types` (`wshobson/agents`, `.agents/skills/typescript-advanced-types/`) · `vercel-react-best-practices` (`vercel-labs/agent-skills`, `.agents/skills/vercel-react-best-practices/`) · `tailwindcss` (`hairyf/skills`, `.agents/skills/tailwindcss/`)

## Rationale

The current store already keeps attempts as append only records, and best scores derive from those records. A profile id extends that source of truth with the least disruption. Nested histories and separate files would add more migration and recovery paths without meeting a requirement that the existing store cannot serve.

The profile limit is five and profile deletion is out of scope, as requested. This means reaching five profiles permanently prevents creating another profile, even after resetting one. A later change may need profile deletion or a different limit.

## Feature design

**Data model sketch**:

- `Profile`: `id: string` required and assigned by the backend; `name: string` required; `createdAt: string` required ISO time; `progressStartedAt: string` required ISO time. Profiles are stored under the `profiles` key and ordered by `createdAt` ascending, with id as a stable tie breaker. Names are unique after trimming and Unicode lowercase conversion.
- `Attempt`: keep the existing fields and add `profileId: string` required, referring to `Profile.id`. Attempts remain append only under the `attempts` key.
- `meta`: introduce store metadata with `schemaVersion: number`, `createdAt: string`, `updatedAt: string`, and `activeProfileId: string` after initialization. The current implementation has no store level metadata key, so an existing file without `meta` is treated as legacy version 1 after its settings and attempts validate. The store schema advances to version 2. Settings keep their separate schema version and remain unchanged by profile migration.
- `ProfileState`: derived bridge response containing the ordered `profiles` list and `activeProfileId`.
- `ProfileSummary`: derived in TypeScript from a profile's completed attempts since `progressStartedAt`; contains the profile and `averageWpm: number | null`, with `null` when no completed attempts qualify.
- Cardinality: one profile has zero or more attempts; each attempt belongs to exactly one profile. Store metadata points to exactly one existing active profile.
- Maximum: five profiles. Profiles cannot be deleted in this feature.

**State transitions**:

- First launch: no profiles to one persisted default profile, active.
- Migration: schema version 1 to schema version 2, with one default profile and all existing attempts assigned to it.
- New profile dialog: unpersisted draft to persisted and active only on OK; Cancel discards the draft.
- Rename dialog: pending name change to persisted only on the profile manager's OK; Cancel discards the pending change.
- Profile selection: current active profile to selected existing profile only on OK; Cancel preserves the current selection.
- Reset: after its own confirmation, progress start time advances to the current time immediately; profile name and attempt records remain unchanged.

**API surface**:

| Endpoint                 | Method  | Key inputs                                                                                              | Key outputs                                                          | Auth        | Key errors                                                               |
| ------------------------ | ------- | ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------ |
| `initialize_profiles`    | command | none                                                                                                    | `ProfileState` after an idempotent first run setup or migration      | none, local | migration failed, store read failed, store write failed                  |
| `get_profiles`           | command | none                                                                                                    | ordered `Profile[]` and `activeProfileId`                            | none, local | store read failed                                                        |
| `create_profile`         | command | `name: string` required                                                                                 | created `Profile` and updated `ProfileState`; profile becomes active | none, local | validation failed, name taken, profile limit reached, store write failed |
| `rename_profile`         | command | `profileId: string`, `name: string` required                                                            | updated `Profile`                                                    | none, local | not found, validation failed, name taken, store write failed             |
| `set_active_profile`     | command | `profileId: string` required                                                                            | updated `ProfileState`                                               | none, local | not found, store write failed                                            |
| `reset_profile_progress` | command | `profileId: string` required                                                                            | updated `Profile` with new `progressStartedAt`                       | none, local | not found, store write failed                                            |
| `save_result`            | command | existing attempt fields plus `profileId: string` required, captured when lesson starts                  | saved `Attempt` with `profileId`                                     | none, local | profile not found, invalid attempt, store write failed                   |
| `get_progress`           | command | existing optional `lessonId`, `layout`, and `limit`; optional `profileId`, defaulting to active profile | attempts and bests for that profile since `progressStartedAt`        | none, local | profile not found, store read failed                                     |

`initialize_profiles` runs before progress is read or practice is shown. It creates the default profile on a fresh install and migrates the existing file shape, which has settings and attempts but no store metadata key, as legacy version 1. Migration validates existing settings and attempts before changing the store, prepares the new data before replacing the old state, and keeps a recoverable copy of the original until the new state is saved. Any migration or save failure returns an error and leaves the original store available for retry. Unknown store versions fail explicitly. An invalid `activeProfileId` is repaired to the first profile in creation order and surfaced as a notice.

**Value sourcing**:

| Action                        | Value produced or displayed                     | Source                                                                                                                                                                       |
| ----------------------------- | ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Initialize on a fresh install | Default profile name                            | Localized `Learner 1` string for the current UI language                                                                                                                     |
| Initialize on upgrade         | Default profile id and name                     | Backend generated id and localized `Learner 1` string                                                                                                                        |
| Initialize the store          | Store metadata `createdAt` and `updatedAt`      | Backend current time                                                                                                                                                         |
| Initialize on upgrade         | Profile `createdAt`                             | Migration time from the backend clock                                                                                                                                        |
| Initialize on upgrade         | Profile `progressStartedAt`                     | Earliest existing attempt `startedAt`, or migration time when no attempts exist                                                                                              |
| Initialize on upgrade         | Legacy attempt ownership                        | New default profile id assigned to every parsed schema version 1 attempt                                                                                                     |
| Initialize profiles           | Active profile id                               | First default profile on migration or fresh install; saved `meta.activeProfileId` afterward                                                                                  |
| Open the picker or manager    | Profile order and names                         | `profiles`, sorted by `createdAt` ascending and then id                                                                                                                      |
| Open the picker or manager    | Per profile average WPM                         | Arithmetic mean of completed attempts' `wpm` where `attempt.profileId` matches and `attempt.startedAt >= profile.progressStartedAt`                                          |
| Open the picker or manager    | Active profile selection                        | `meta.activeProfileId`, repaired to the first profile if it does not identify a stored profile                                                                               |
| Create a profile              | Suggested name                                  | Next available localized `Learner N` name, searching upward from the next profile number                                                                                     |
| Create or rename a profile    | Persisted name                                  | User input after trim and validation for nonempty value, 40 Unicode characters maximum, and uniqueness after Unicode lowercase conversion; rename is committed by manager OK |
| Successful store mutation     | Store metadata `updatedAt`                      | Backend current time                                                                                                                                                         |
| Save a lesson result          | Attempt owner                                   | `profileId` captured from the active profile when the lesson starts                                                                                                          |
| Read progress                 | Attempt set                                     | Attempts matching the requested profile, or the active profile if omitted, and `startedAt >= progressStartedAt`, followed by existing lesson, layout, and limit filters      |
| Read progress                 | Best scores                                     | Existing `deriveBests` behavior applied to the filtered attempt set                                                                                                          |
| Reset progress                | New progress start time                         | Backend current time after reset confirmation; previous attempts remain stored but are excluded from current progress                                                        |
| Display live WPM              | Current session speed                           | Existing active typing session calculation, displayed separately from historical profile average                                                                             |
| Display settings              | Layout, theme, sound, prompt size, and language | Existing shared settings record, unchanged by profile selection                                                                                                              |

**Key invariants**:

- Every persisted attempt references one existing profile.
- The active profile id always identifies one existing profile after initialization.
- Profile ids are stable and never reused.
- The profile count is between one and five after initialization.
- Profile names are nonempty after trimming, no longer than 40 Unicode characters, and unique after Unicode lowercase conversion.
- New profile creation and activation happen together only after OK. Cancel does not persist a profile.
- Attempts are never edited or deleted by profile reset. Reset only advances `progressStartedAt`.
- Progress and historical average use only attempts owned by that profile and at or after its progress start time.
- Best scores and averages are derived at read time, not stored as duplicate values.
- Settings are shared and are not changed by profile operations.
- A lesson attempt uses the profile id captured when that lesson began. Profile management is disabled during an active lesson.
- A failed schema migration cannot silently replace attempts with an empty history.

**Security model**:

The app remains a single operating system user application with no network access, account authentication, or profile lock. A profile name only selects which local progress records the app reads and writes. Anyone with access to the operating system account can read all profile data in the store.

**Configuration required**:

None. The feature adds no external credentials or environment variables.

**Critical test scenarios**:

- Happy path: migrate existing attempts, select a profile, complete a lesson, restart, and confirm its attempt and average stay with that profile, verifies **AC-1**, **AC-2**, **AC-7**, and **AC-8**
- Separation: create a second profile and verify its progress and average are separate from the first profile, verifies **AC-3**, **AC-4**, and **AC-7**
- Reset: confirm reset and verify the name remains, old attempts remain stored, and progress and average are empty until a later completion, verifies **AC-6**
- Failure case: force migration persistence to fail and verify the original store remains readable and migration retries at the next launch, verifies **AC-10**
- Recovery: provide an invalid active profile id and verify the first profile is selected, persisted, and announced, verifies **AC-10**
- Accessibility and localization: operate profile selection and management by keyboard and touch in English and Nepali, verifies **AC-9**

## Build plan

1. Add the profile and attempt data shapes, separate store schema version 2 from the settings schema version, migrate the existing file format as legacy version 1, initialize the default profile, and add store level tests. Keep legacy data until the complete migrated state is saved. This establishes the safe data foundation, satisfies **AC-1** and **AC-10**.
2. Add typed profile commands and profile aware attempt save and progress reads. Preserve current filters and derive bests from the profile filtered attempt set. Add command tests for isolation, invalid profile ids, and shared settings, satisfies **AC-7**, **AC-9**, and **AC-10**.
3. Add startup initialization and the toolbar profile manager. Use the saved active profile without opening a dialog at startup. Support profile selection through the manager with OK and Cancel, name and speed summaries, and separate live WPM. Add the required English and Nepali strings and keyboard and touch behavior, satisfies **AC-2**, **AC-3**, **AC-8**, and **AC-9**.
4. Add profile creation, rename, five profile limit, suggested names, and validation, with focused domain and UI tests, satisfies **AC-4** and **AC-5**.
5. Add confirmed progress reset using the progress start time, preserve attempts, disable profile management during a lesson, and test that later results remain owned by the profile that started the lesson, satisfies **AC-6**, **AC-7**, and **AC-10**.

## Migration plan

**Strategy**: One time versioned local store migration from schema version 1 to schema version 2.

**Phases**:

1. Read and validate the existing settings and attempt records without changing the saved store.
2. Build the first profile, attach each legacy attempt to it, preserve settings, and write the complete schema version 2 state. Set the profile start time to the earliest attempt or migration time.
3. Set the migration complete only after the new state is safely saved. On later launches, load profiles without repeating the migration.

**Rollback**: Keep the original version 1 store available until the complete version 2 state is saved. On any failure, return an explicit error and retry from the unchanged version 1 store on the next launch.

**Risks**: A malformed attempt that cannot be assigned safely must stop migration instead of being dropped. The app must not enter practice with a partially migrated state.

## Consequences

**Positive**:

- Multiple learners can use one installation without mixing progress.
- Existing attempts stay available after upgrade and reset.
- The current local store and derived progress model remain the source of truth.

**Negative / tradeoffs**:

- A five profile limit with no deletion means the limit cannot be freed after it is reached.
- Profile filtered progress reads scan the shared attempt list.
- A local profile is not a private account and provides no protection from other people using the same operating system account.

**Neutral**:

- The stored attempt shape changes and requires a one time migration.
- Profile management is available between lessons, not during active typing.
- Live session WPM remains separate from the historical profile average.

## Follow-up

- [ ] Revisit profile deletion or the five profile limit before users can become permanently unable to add a learner.
