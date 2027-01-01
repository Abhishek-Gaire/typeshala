# Typeshala

## Stack

- **Language / Runtime**: TypeScript, Node 20 min, Rust stable
- **Framework**: Tauri v2 latest, 2.11 line plus React plus Vite
- **Key dependencies**: `@tauri-apps/api`, `@tauri-apps/plugin-opener` (JS), Rust `tauri-plugin-store` plus `tauri-plugin-opener`, Tailwind CSS. Zustand is not installed (see the Zustand section below).
- **Package manager**: npm

## Build approach

Skateboard, thinnest usable whole first, then grow it.

## Commands

```bash
# Install
npm install

# Dev server
npm run tauri dev

# Build
npm run build
npm run tauri build

# Test
npm test
npm run typecheck

# Lint plus format
npm run lint
npm run format:check
```

## Docs

Build specs live in `docs/specs/`. Format: `docs/specs/NNNN-title.md` for short specs, or `docs/specs/NNNN-title/index.md` with `rationale.md` beside it for decided slices. Visual guides live in `docs/design/` with plain slugs (for example `docs/design/classic-practice-screens.md`). New screens need both or an explicit note why one is skipped.

Preeti typing truth lives in `src/domain/preeti.ts`. Chart disagreements, the reachability table, and the dead key caveats live in `preeti-keymap-differences.md`, with the chart transcription in `reference/preeti-keymap.ts` and the converter mirror in `reference/shuvayatra-preeti.ts`. Never type or judge a unit from a chart row alone: read the chart PNG and check the mirror, several chart rows are misreads.

## Rules

- Layers: `domain` holds typing rules, `application` holds use cases, `infrastructure` holds store plus Tauri bridge, `presentation` holds React views. Outer depends on inner, never reverse.
- Domain has zero framework imports. All bridge calls pass through a thin typed wrapper.
- Use cases stay thin. They call domain logic plus storage ports, never hold rules themselves.
- Entities guard their own truth, like WPM plus accuracy math. Plain objects, no ORM marks.
- Cross edge data uses plain objects. No store shapes leak into views.
- Strict types everywhere. No loose `any`. Fix type errors before commit.
- Group by feature under `src/features/`. Shared UI plus helpers live outside features.
- Document public APIs with short comments. One steady error shape across bridge plus UI.
- Validate settings at start with safe defaults. Keep UI usable by keyboard with large prompt text.
- Conventional commits. Messages like `feat: add lesson view`.
- Tooling installed: `eslint` plus `prettier`, `vitest` for unit plus integration.
- Before commit run lint plus format plus typecheck plus test.

## UI base (spec 0003)

- Tokens live in `src/styles/tokens.ts`, themes in `src/styles/themes.css`. Use short var classes like `text-(--color-ink)`.
- Fonts are bundled local assets, never a CDN or a bare system font name. Subset variable `woff2` files plus their OFL license texts live in `src/assets/fonts/`, the `@font-face` rules live in `src/styles/fonts.css`, and the stack is the `--font-sans` token in `src/styles/themes.css` (`Inter Variable`, then `Noto Sans Devanagari Variable`, then system sans). Add a family through those files and keep the offline rule.
- SVG files shown through `<img>` (the app icon and favicon) cannot use page `@font-face` rules. Outline their text glyphs from a bundled font instead of naming a family, as `public/typeshala_app_icon.svg` does for `क`.
- Strings live in `src/i18n/en.json` plus `ne.json`, typed keys in `src/i18n/keys.ts`, English fallback always.
- Shared parts live in `src/components/`, settings hook in `src/hooks/useUiSettings.ts`. Art direction lives in `design.md` plus `docs/design/`.
- The app version is read from the Tauri shell at runtime, never written into a bundle string. No `1.0.0` style literal belongs in `src/i18n/`.
- Classic shell chrome paints fixed Win95 colors (`bg-[#d4d0c8]` with `text-black`), so theme tokens do not reach inside it. Shared parts rendered there take the text color from the caller, as `VersionLine` does.

## Package conventions

### Tauri

- Keep the Rust side thin: commands only for storage, files, and OS work. Typing rules never cross into Rust.
- Every `invoke` goes through `src/infrastructure/tauriApi.ts`. Views import the wrapper, never `@tauri-apps/api/core` directly.
- One error shape: normalize every bridge failure to `BridgeError` at the wrapper, and surface it as a flat notice in the UI.
- A new command lands whole: Rust command plus model plus capability permission plus typed wrapper plus tests in one change.
- Least privilege in `src-tauri/capabilities/default.json`: add a permission only when a feature actually uses it.
- Offline by design: no network, telemetry, or update-server calls from the shell.
- One frontend for desktop and Android. Gate platform behavior at runtime, never fork a screen.
- Android native edits under `src-tauri/gen/android/` are tracked and curated. Do not rerun `tauri android init` without reviewing the four customized paths first (see the nested `AGENTS.md` there).

### React plus TypeScript

- Function components plus hooks only. No class components.
- Feature code under `src/features/<feature>/`, shared parts under `src/components/`, hooks under `src/hooks/`. Domain stays React free.
- Strict types: no `any`, no non-null `!`, no unchecked casts. Narrow `unknown` at the bridge and storage edges.
- Model variants as discriminated unions, not loose boolean bags (`View`, `VersionState` are the pattern).
- Every string rendered to the user comes from `src/i18n/` through a typed key. No literal copy in JSX.
- Keyboard first: every action reachable without a mouse, visible focus, roles plus labels on custom widgets.
- Derive during render. Effects only for outside systems (timers, listeners, bridge calls) and always return cleanup.
- Keep interaction logic in event handlers, not effects.

### Zustand

- No store without a real cross-screen need. Local state stays in `useState`; settings live in `useUiSettings` until a second unrelated surface needs them. Zustand is not installed yet, so these rules apply when the first store lands.
- One small store per concern, colocated with its feature, with named actions inside the store. No one global store.
- Subscribe narrow: `useStore((s) => s.value)`. Select objects or tuples through `useShallow`.
- Never mirror persisted state (settings, progress) in Zustand. The Tauri store is the source of truth; Zustand holds transient UI state only.
- No store shape leaks into views: map to plain objects at the edge.
- Functional `set((state) => ...)` when the next value depends on the current one. No direct mutation.
- Middleware only when earned: `devtools` in dev, `persist` only for state that must survive reloads, never for secrets.
- Stores are plain TypeScript: test actions directly, reset between tests, no React needed.

### Tailwind

- Tailwind v4 through `@tailwindcss/vite`. Theme lives in `src/styles/themes.css`, tokens in `src/styles/tokens.ts`. No JS config file.
- Use the design tokens, like `text-(--color-ink)`. Raw hex is a last resort and only for fixed art such as the Win95 chrome.
- Complete class names only. Never build a class with string interpolation; map variants to full literal strings.
- Utilities in JSX. Inline `style` only for values React must compute (game positions, key press animation).
- Mobile plus desktop: do not assume the 800px desktop floor inside new components; the shell already wraps plus scrolls.
- A repeated arbitrary value gets promoted to a token instead of copy pasted.

## Git

- integration: on
- branch prefix: `feat/`
- commit: per-milestone
- push: you push by hand, workflow only adds plus commits

## Release

- GitLab is source of truth, push mirrored to GitHub. CI runs on GitHub only.
- Release branch is `release`. Push `main` there to ship: `git push origin main:release`.
- Workflow `.github/workflows/release.yml` builds macOS arm64 plus x64, Ubuntu, Windows and a signed Android APK plus AAB, then opens a draft release. Review assets, paste the release body from `docs/release-notes/vX.Y.Z.md`, then publish by hand.
- Bump `package.json` plus `src-tauri/tauri.conf.json` plus `src-tauri/Cargo.toml` in lockstep per release, else the next push reuses the old draft.
- Main window launches maximized (`tauri.conf.json`). Swap to `fullscreen` only if chrome free kiosk mode is wanted.
- No in app updater. Users install by hand from the download page, reached through the About group in Settings. See spec 0023.

## Agent skills

- [tauri](.agents/skills/tauri/): `full-stack-skills/tauri-skills`, native shell plus bridge habits
- [tauri-app-creator](.agents/skills/tauri-app-creator/): `full-stack-skills/tauri-skills`, scaffold plus run checks
- [tauri-app-store](.agents/skills/tauri-app-store/): `full-stack-skills/tauri-skills`, local JSON save habits
- [vercel-react-best-practices](.agents/skills/vercel-react-best-practices/): `vercel-labs/agent-skills`, fast React patterns
- [typescript-advanced-types](.agents/skills/typescript-advanced-types/): `wshobson/agents`, firm typing patterns
- [zustand-state-management](.agents/skills/zustand-state-management/): `mindrally/skills`, small store habits
- [tailwindcss](.agents/skills/tailwindcss/): `hairyf/skills`, utility styling habits
- MCP servers: none wanted

## Context files

<!-- Nested AGENTS.md files are listed here as they are created -->

- [src-tauri/gen/android/AGENTS.md](src-tauri/gen/android/AGENTS.md): Android shell config, icons, immersive plus keyboard rules

_Drafted by /audit from the repo, worth a quick human pass. Edit freely: once a line stops matching this draft, later runs treat it as curated and will flag rather than overwrite it._
