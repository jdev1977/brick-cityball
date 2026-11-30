# Documentation Plan

## Project summary

`brick-cityball` is a small, typed, deterministic wall-ball game engine
published to npm, with plugin hooks and two bots (Gus and Lefty). It is about
900 lines of TypeScript in seven source modules, with Vitest tests next to
each one. It has no runtime dependencies, draws nothing and makes no network
calls. Its only development dependencies are TypeScript and Vitest.

## Scope notes (read before the chunks)

- **Already written, so link rather than repeat:** `README.md` (the
  npm/GitHub page), `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`
  and `SUPPORT.md`. `docs/contributing.md` will point to `CONTRIBUTING.md`
  and only add what it lacks (branch names, commit style, review).
- **Specs that do not apply to a library like this:** there is no HTTP API,
  database, environment configuration, deployed service, authentication,
  monitoring or incidents. These are **left out, not padded**:
  - `deployment-guide.md` becomes the **npm release process**;
  - `runbook.md` becomes the **release and maintenance runbook**;
  - `monitoring.md` and `incident-response.md` are dropped, and the drop is
    noted in `docs/README.md`;
  - `integrations.md` is one short page saying there are none;
  - `security.md` covers the engine's real surface (pure functions, no I/O,
    plugin trust) and points to `SECURITY.md`.
- **`api-reference.md` covers every exported function and type,** using
  function signatures in place of HTTP paths.
- **Public wording rules:** no product names other than Brick CityBall.
  Describe the engine honestly as small and simplified. Every doc is
  reviewed before it is committed.
- **`docs/` is not published to npm,** because the `files` field leaves it
  out.

## Chunks

### Chunk 1 — Architecture and design decisions
Source files to read: `package.json`, `tsconfig.json`, `src/index.ts`,
`src/types.ts` (structure only), and a quick skim of `src/game.ts`.
Docs to produce: `technical/architecture.md` (with a Mermaid data-flow
diagram from action to plugin to rules to new state),
`technical/architecture-decisions.md`, and `technical/dependencies.md`.
Dependencies: none.

### Chunk 2 — State, world and options
Source files to read: `src/types.ts`, `src/world.ts`, `src/world.test.ts`.
Docs to produce: `technical/data-model.md` (state, player, ball, plugin
data, and an ER-style Mermaid diagram) and
`technical/configuration-reference.md` (`createGame` options and the world
constants).
Dependencies: Chunk 1.

### Chunk 3 — The game loop and the rules
Source files to read: `src/game.ts`, `src/rules.ts`, `src/random.ts`, plus
their tests.
Docs to produce: `technical/api-reference.md`, part 1 (`createGame`, the
game object, `applyAction`, the actions, `stepBall`, `canHit`,
`applyBallEvents`, `inside`, `random`).
Dependencies: Chunk 2.

### Chunk 4 — Plugins and bots
Source files to read: `src/bots.ts`, `src/bots.test.ts`, and the plugin
types in `src/types.ts`.
Docs to produce: `technical/api-reference.md`, part 2 (the plugin hooks,
`state.ext`, `botAction`, and Gus and Lefty).
Dependencies: Chunk 3.

### Chunk 5 — QA
Source files to read: the `src/*.test.ts` files for the engine modules.
Docs to produce: `qa/use-cases.md` (UC-1 onwards: create a game, serve,
move, swing, score a point, win, reset, add a plugin, cancel an action,
play a bot), `qa/test-matrix.md`, `qa/edge-cases.md` and `qa/test-data.md`.
Dependencies: Chunks 3 and 4.

### Chunk 6 — User docs
Source files to read: `README.md`, the docs finished so far, and the
`throw` and error messages in `src/`.
Docs to produce: `user/getting-started.md`, `user/user-guide.md`,
`user/faq.md` (at least 15 questions), `user/troubleshooting.md` and
`user/glossary.md`.
Dependencies: Chunks 1 to 4.

### Chunk 7 — Setup, release, security and history
Source files to read: `package.json`, `tsconfig.json`, `.gitignore`,
`SECURITY.md`, and the git log.
Docs to produce: `technical/setup-guide.md`, `technical/deployment-guide.md`
(the npm staged release), `technical/security.md`,
`technical/integrations.md`, `ops/runbook.md` and `user/changelog.md`
(0.1.0 and 0.1.1, from the git history, since there are no tags).
Dependencies: none.

### Chunk 8 — Project root
Source files to read: every finished doc, `CONTRIBUTING.md` and `README.md`.
Docs to produce: `docs/README.md` (an index of every doc, including what was
left out and why), `docs/contributing.md` and `docs/onboarding.md`.
Dependencies: all others.

## Chunk execution order

1, 2, 3, 4, 5, 6, 7, 8, then a final pass: check every cross-link, run the
wording review over `docs/`, and list any remaining `[TODO: verify]`
items.

## Status log

Chunk 1 — Architecture and design decisions [DONE — 2026-11-29]

Chunk 2 — State, world and options [DONE — 2026-11-29]

Chunk 3 — The game loop and the rules [DONE — 2026-11-29]

Chunk 4 — Plugins and bots [DONE — 2026-11-29]

Chunk 5 — QA [DONE — 2026-11-29]

Chunk 6 — User docs [DONE — 2026-11-29]

Chunk 7 — Setup, release, security and history [DONE — 2026-11-29]

Chunk 8 — Project root [DONE — 2026-11-29]

Final pass — links, wording review and TODO list [DONE — 2026-11-29]
