# Design

source: spec 0003 plus Tailwind v4 setup
character: warm, calm study desk, amber brand on stone, generous spacing, large readable prompts
tokens live in: src/styles/tokens.ts plus src/styles/themes.css (Tailwind v4 CSS first)

## Build mandate

Use tokens only, never hard code colors or text — with one exception: the classic shell chrome (`src/components/ClassicShell.tsx`) paints fixed Win95 colors (`bg-[#d4d0c8]`, black text) by design, so theme tokens do not reach inside it (see `AGENTS.md`, UI base). Light and dark both first class via .dark class outside that chrome. Prompt stays large. Focus always visible. All strings through i18n bundles with English fallback. Full keyboard reach.
