# Changelog

**Audience:** developers using Brick CityBall who want to know what changed
between versions.
**Date:** 2026-11-29

All notable changes to Brick CityBall are listed here, newest first, in the
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format, and versions
follow [semantic versioning](https://semver.org/). The repository has no
release tags yet, so the versions below are worked out from the version
number in `package.json` and the git history: 0.1.0 is the first published
release, and 0.1.1 is the version now set in the source.

## Contents

- [0.1.2 — 2026-11-30](#012--2026-11-30)
- [0.1.1](#011)
- [0.1.0 — 2026-11-29](#010--2026-11-29)

## 0.1.2 — 2026-11-30

The current release. Earlier versions are no longer on npm; install 0.1.2.

### Added

- These docs, in `docs/` (not published to npm).

### Changed

- The comment on the game state in `src/types.ts` now describes the shape
  and how plugins extend it through `ext`.

## 0.1.1

Published on 2026-11-30, and since withdrawn from npm in favour of 0.1.2.

### Changed

- The notice at the top of the README and in the package source now uses the
  owner's wording: Brick CityBall is a simplified model and a starter kit for
  people building their own product.
- The README was reworked for GitHub and npm: a light and a dark banner, a
  short answer-first opening, a screenshot of a game built on the engine, the
  actions and "how it behaves" sections folded into collapsible blocks, and a
  short FAQ.

### Added

- Community files: `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`,
  `SUPPORT.md`, and issue and pull request templates.
- A social card image for link previews.

## 0.1.0 — 2026-11-29

The first release, since withdrawn from npm in favour of 0.1.2.

### Added

- `createGame` with options for the court, `pointsToWin`, the two players,
  the seed and plugins; the game object with `getState`, `dispatch`, `reset`,
  `use` and `subscribe`.
- The built-in actions `tick`, `move`, `swing` and `serve`, and `applyAction`
  as a pure function.
- `stepBall`: gravity, a floor bounce and a wall bounce, with each bounce
  reported where it happened, in order.
- The two rules and the score: `applyBallEvents` and `inside`.
- The bots Gus and Lefty, with `botAction` and `canHit`.
- Plugins with `setup`, `beforeAction`, `afterAction` and `onReset` hooks, and
  `state.ext` for plugin data.
- `random`, a seeded generator, so every game can be repeated exactly.
- The world constants, `VERSION` and `RELEASE_MARKER` as exports, and the
  type declarations.

### Fixed (before release, from review)

- A second bounce after the wall is the receiver's point wherever it lands:
  the lines judge only a shot's first bounce, so a deep ball let go is not out.
- Bounces are reported at the spot the ball crossed, in the order they
  happened within a step.
- A plugin that cancels ticks pauses the bots too.
- The first game starts from each plugin's `onReset`, as after `reset()`.
- `createGame` refuses bad options (duplicate player ids, a `pointsToWin`
  below 1 or not whole, a court size that is not a number above 0) with a
  `TypeError` that names the option.
- Players stand still between points and after the game, and the ball waits
  in the server's hand before each serve.
- `applyAction` works with two arguments: `pointsToWin` defaults to 11.
- The README describes the wall bounce correctly: it keeps a share of the
  speed away from the wall, not of all the ball's speed.
- Test files are not published.
