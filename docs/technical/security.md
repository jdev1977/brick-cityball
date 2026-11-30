# Security

**Audience:** developers assessing Brick CityBall for use in their game, and
maintainers handling security reports.
**Date:** 2026-11-29

Brick CityBall has a very small security surface. It is a set of pure
functions with no network access, no file access, no storage, no
authentication and no runtime dependencies. The things worth knowing are how
it handles bad input, the fact that plugins run with full trust, and what is
and is not in the published package. To report a problem, follow
[SECURITY.md](../../SECURITY.md).

## Contents

- [What the engine does not do](#what-the-engine-does-not-do)
- [Authentication and permissions](#authentication-and-permissions)
- [Input handling](#input-handling)
- [Plugins run with full trust](#plugins-run-with-full-trust)
- [Data the engine holds](#data-the-engine-holds)
- [Supply chain](#supply-chain)
- [Known limits](#known-limits)
- [Reporting](#reporting)

## What the engine does not do

The source in `src/` makes no network requests, reads and writes no files,
uses no storage (no `localStorage`, no cookies), reads no environment
variables, starts no timers and evaluates no code from strings. It uses only
built-in JavaScript (`Math`, `Number`, `Set`, arrays and objects).

## Authentication and permissions

There are none. The engine has no users, sessions or tokens. Anyone holding a
`Game` object can dispatch any action for either player; if your game is
networked, deciding which player a connection may control is up to your
server.

## Input handling

- `createGame` checks its options and throws a `TypeError` for bad court
  sizes, a bad `pointsToWin` and duplicate player ids.
- `move`, `swing` and `serve` check their payloads: an unknown player, or a
  value that is not a number (or is `NaN`), throws a `TypeError`. Numbers out
  of range are clamped. A thrown action changes nothing.
- Unknown action types are ignored by the engine (only the step counter
  moves), so arbitrary actions from a network cannot reach engine code paths
  beyond that.
- Error messages include the value received. If you show them to players,
  remember they echo input back.

If actions arrive from untrusted clients, validate them on your side as well:
check the `type` against the ones you allow and the `player` against the
connection, and wrap `dispatch` in `try`/`catch`.

## Plugins run with full trust

A plugin is ordinary JavaScript running in your game. Its hooks see every
state and every action, can change or cancel any action (the bots' included),
and can replace the whole state. A hook that throws stops the action; a hook
that returns nothing breaks the game (see
[troubleshooting](../user/troubleshooting.md#cannot-read-properties-of-undefined)).
Only add plugins whose code you trust, as you would any other dependency.

## Data the engine holds

Only the game state: positions, the score, the phase, the seed, player ids and
names, and whatever plugins put in `state.ext`. Nothing is sent anywhere or
kept after the page or process ends. Player names are stored as given and
never read by the engine; escape them when you put them into HTML.

## Supply chain

- No runtime dependencies, so installing the package adds only its own files.
- Development dependencies (TypeScript, Vitest) are not installed by users.
  See [dependencies](dependencies.md).
- The published files are `dist/`, `src/` without tests, `README.md`,
  `LICENSE` and `package.json`. Check any release with
  `npm pack --dry-run` or by looking at the files tab on npmjs.com.
- Releases go through npm's staged publishing, approved by a maintainer with a
  second factor. See the [release process](deployment-guide.md).

## Known limits

- **No protection against heavy work.** A very large `pointsToWin`, or a game
  ticked in a tight loop, keeps running for as long as it is asked to. Cap
  loops in your own code.
- **No re-entrancy protection.** A listener or hook that calls `dispatch`
  runs a nested action; from `afterAction` the nested result is lost. See
  [edge cases](../qa/edge-cases.md#listeners-and-re-entrant-calls).
- **States are frozen only by type.** `readonly` is a TypeScript check;
  plain JavaScript can still change a state object in place, which breaks the
  engine's guarantees. Freeze states yourself in development if you need to
  catch this.

## Reporting

Report vulnerabilities privately, as described in
[SECURITY.md](../../SECURITY.md). Supported versions are listed there too.
