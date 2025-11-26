# Repository Guidelines

## Project Structure & Module Organization
- `src/` React + TypeScript app; `components/` UI pieces (layout splitters, panels, upload/preview), `pages/` views, `lib/` domain modules for audio/export/render/state/hooks/storage/templates, `styles/` global UnoCSS tokens, `services/` network or worker wiring, `assets/` static media.
- `tests/` with `unit/`, `integration/`, `e2e/`, `contract/`, and `fixtures/`; `tests/setup.ts` supplies DOM/Audio/Canvas mocks.
- `specs/` contains feature specs; root `vite.config.ts`, `tsconfig*.json`, `uno.config.ts`, and `index.html` configure the toolchain.

## Build, Test, and Development Commands
- `pnpm install` to restore deps (Node 18+, pnpm 8).
- `pnpm dev` starts Vite dev server on http://localhost:5173.
- `pnpm build` runs type-checking then Vite build output to `dist/`; `pnpm preview` serves it.
- `pnpm lint` / `pnpm lint:fix` run ESLint with TypeScript + React rules.
- `pnpm format` / `pnpm format:check` run Prettier with repo settings.
- `pnpm typecheck` runs `tsc --noEmit`.
- `pnpm test`, `pnpm test:ui`, `pnpm test:coverage` run Vitest; `pnpm e2e` / `pnpm e2e:ui` run Playwright.

## Coding Style & Naming Conventions
- Spaces with 2-space indent, LF endings, final newline (`.editorconfig`); Prettier uses single quotes, no semicolons, trailing commas where valid, width 100.
- Prefer functional components and hooks; React components in PascalCase (`ExportPanel.tsx`), utilities camelCase.
- Keep promise handling explicit; ESLint flags unused vars unless prefixed `_`, and disallows floating/misused promises.
- Co-locate feature helpers under `src/lib/<domain>`; shared UI stays in `src/components`.

## Testing Guidelines
- Unit/feature tests live next to the domain under `tests/unit`, `tests/integration`, `tests/templates`, etc., named `*.test.ts(x)`.
- Vitest runs with jsdom and custom mocks from `tests/setup.ts`; import new globals there if you add APIs.
- Write Playwright specs in `tests/e2e`; reuse fixtures in `tests/fixtures` for consistent audio/sample data.
- Add coverage-focused cases for new logic paths and canvas/audio edge cases; prefer RTL for component behavior over snapshot-only checks.

## Commit & Pull Request Guidelines
- Follow Conventional-Commit style seen in history (`feat: ...`, optional scope: `feat(tests): ...`, `fix: ...`); write imperative, concise subjects.
- PRs should include a short summary, linked issue or spec, screenshots/video for UI or rendering changes, and a checklist of tests run (lint, typecheck, unit, e2e when relevant).
- Keep commits scoped and ordered (setup, feature, tests) to ease reviews; avoid committing build artifacts or large media beyond dedicated fixtures.

## Environment & Assets
- Use the included `test.m4a` for local playback/export checks; avoid committing new large binaries without need.
- Configure any secrets or API keys via environment variables; do not hardcode them in `src/` or tests.
