# Setup guide

**Audience:** contributors setting up Brick CityBall on their own machine.
**Date:** 2026-11-29

This guide takes you from a fresh machine to a working copy of the Brick
CityBall repository: the tools you need and which versions, how to install,
how to run the tests, the type check and the build, and the problems people
most often hit the first time. There are no environment variables, no
database and no services to start, so setup is short. The
[contributing guide](../../CONTRIBUTING.md) has the same commands in brief.

## Contents

- [Prerequisites](#prerequisites)
- [Install](#install)
- [Environment variables](#environment-variables)
- [Database](#database)
- [Run the tests](#run-the-tests)
- [Type check](#type-check)
- [Build](#build)
- [Try your change in a game](#try-your-change-in-a-game)
- [Project layout](#project-layout)
- [Common first-run problems](#common-first-run-problems)
- [Related docs](#related-docs)

## Prerequisites

| Tool | Version | Why |
|------|---------|-----|
| Node.js | 22.12 or later in the 22 line, or 24 or later | Vitest 5 (the test runner) needs it. The engine itself runs on any ES2022 runtime. |
| npm | the one that comes with Node | Installs the two development dependencies. |
| Git | any recent version | To clone and make branches. |

Check with:

```sh
node --version
npm --version
git --version
```

## Install

```sh
git clone https://github.com/jdev1977/brick-cityball.git
cd brick-cityball
npm ci
```

`npm ci` installs exactly what `package-lock.json` lists: TypeScript and
Vitest and their own dependencies. Use `npm install` instead only when you mean
to change the lock file.

## Environment variables

None. The engine and its tests read no environment variables.

## Database

None. The engine stores nothing.

## Run the tests

```sh
npm test
```

This runs `vitest run`, which finds every `src/*.test.ts` file and runs it
once. **Expect:** every test file passes, in well under a second of test time.

To re-run tests as you edit:

```sh
npx vitest
```

To run one file or one test by name:

```sh
npx vitest run src/rules.test.ts
npx vitest run -t "two bounces"
```

Tests sit next to the code they test: `world.test.ts` for `world.ts`, and so
on. The project's rule is a test that fails before your change and passes
after it; see [CONTRIBUTING.md](../../CONTRIBUTING.md).

## Type check

```sh
npx tsc --noEmit
```

Uses `tsconfig.json`: strict mode, ES2022, bundler-style module resolution.
**Expect:** no output and exit code 0. Note that `tsconfig.json` leaves the
test files out, so this checks the engine source only; Vitest checks nothing
about types.

## Build

```sh
npm run build
```

Compiles `src/` to `dist/` with `.d.ts` declarations and no source maps. The
test files are left out. `dist/` is git-ignored and is built again
automatically before every publish (`prepublishOnly`).

## Try your change in a game

To use your working copy in a game project of your own:

```sh
# in brick-cityball
npm run build
npm pack                    # makes brick-cityball-<version>.tgz

# in your game project
npm install ../brick-cityball/brick-cityball-0.1.2.tgz
```

A packed file behaves exactly like the published package, so this is the best
check before a release. The [getting started](../user/getting-started.md)
script makes a quick smoke test.

## Project layout

```text
src/            the engine: one module per concern, tests beside each
  index.ts      the public exports
  types.ts      every public type
  world.ts      constants and stepBall
  rules.ts      the two rules and the score
  bots.ts       canHit, Gus and Lefty
  game.ts       applyAction and createGame
  random.ts     the seeded generator
dist/           build output (git-ignored)
docs/           these docs (not published to npm)
.github/        issue and pull request templates
```

See [architecture](architecture.md) for how the modules fit together.

## Common first-run problems

| Symptom | Likely cause | Fix |
|---------|--------------|-----|
| `npm ci` warns `EBADENGINE` or Vitest fails to start | Node is older than Vitest 5 needs. | Install Node 22.12 or later (or 24 and later) and run `npm ci` again. |
| `npm ci` fails because the lock file and `package.json` disagree | `package.json` was edited without updating the lock. | Run `npm install` once and commit the updated lock file with your change. |
| `npx tsc` is not found or is a different version | Dependencies are not installed. | Run `npm ci` first; `npx` then uses the local TypeScript. |
| Tests pass but the type check fails | Vitest does not type-check. | Fix the reported types; both must pass before a pull request. |
| A test that loops never ends | A change broke a rule, so a bot game never reaches `"over"`. | The existing loops are capped; keep a cap in new ones so a broken change fails instead of hanging. |
| Line ending warnings on Windows (`LF will be replaced by CRLF`) | Git's line-ending setting. | Harmless for the build and tests. |

## Related docs

- [Release process](deployment-guide.md)
- [Dependencies](dependencies.md)
- [Contributing](../contributing.md)
