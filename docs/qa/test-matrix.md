# Test matrix

**Audience:** testers and contributors planning test coverage for Brick
CityBall.
**Date:** 2026-11-29

This matrix lists each feature of the engine against the usual test types
and marks each one required, recommended or N/A for this package. Brick
CityBall is a pure library with no user interface, no network and no stored
data, so accessibility does not apply and security testing is limited to
input handling and plugin trust. "Covered" notes which `src/*.test.ts` file
already tests the feature. All tests run with `npm test` (Vitest).

## Contents

- [The matrix](#the-matrix)
- [Notes](#notes)
- [Related docs](#related-docs)

## The matrix

| Feature | Smoke | Functional | Regression | Integration | Performance | Accessibility | Security | Covered in |
|---------|-------|------------|------------|-------------|-------------|---------------|----------|------------|
| `createGame` defaults and options (UC-1) | required | required | required | recommended | N/A | N/A | recommended (input validation) | `game.test.ts` |
| Option validation errors | recommended | required | required | N/A | N/A | N/A | recommended | `game.test.ts` |
| Serve (UC-2) | required | required | required | required | N/A | N/A | N/A | `game.test.ts` |
| Move and player running (UC-3) | recommended | required | required | recommended | N/A | N/A | N/A | `game.test.ts` (partly) |
| Swing and `canHit` (UC-4) | required | required | required | required | N/A | N/A | N/A | `game.test.ts`, `bots.test.ts` |
| Payload errors (NaN, unknown player) | N/A | required | required | N/A | N/A | N/A | recommended | `game.test.ts` |
| `stepBall` physics | recommended | required | required | N/A | recommended | N/A | N/A | `world.test.ts` |
| Rule 1: two bounces (UC-5) | required | required | required | required | N/A | N/A | N/A | `rules.test.ts`, `game.test.ts` |
| Rule 2: inside the lines (UC-6) | required | required | required | required | N/A | N/A | N/A | `rules.test.ts` |
| Pause between points and the wait to serve | recommended | required | required | recommended | N/A | N/A | N/A | `game.test.ts` |
| Winning the game (UC-7) | required | required | required | required | N/A | N/A | N/A | `rules.test.ts`, `game.test.ts` |
| `reset` (UC-8) | required | required | required | recommended | N/A | N/A | N/A | `game.test.ts` |
| Plugins: `use`, `setup`, order, `ext` (UC-9) | required | required | required | required | N/A | N/A | recommended (plugin trust) | `game.test.ts` |
| Cancelling and changing actions (UC-10) | recommended | required | required | required | N/A | N/A | N/A | `game.test.ts` |
| Bots: Gus and Lefty (UC-11) | recommended | required | required | required | recommended | N/A | N/A | `bots.test.ts`, `game.test.ts` |
| `subscribe` and listeners (UC-12) | recommended | required | required | recommended | N/A | N/A | N/A | `game.test.ts` |
| Custom action types (UC-13) | N/A | required | recommended | recommended | N/A | N/A | N/A | `game.test.ts` (one dispatch) |
| Pure functions on their own (UC-14) | N/A | required | required | N/A | N/A | N/A | N/A | all |
| Determinism (same seed and actions, same game) | required | required | required | required | N/A | N/A | N/A | `game.test.ts`, `random.test.ts`, `bots.test.ts` |
| `random` | N/A | required | required | N/A | N/A | N/A | N/A | `random.test.ts` |
| Build and type declarations | required | N/A | required | recommended | N/A | N/A | N/A | `npm run build`, `npx tsc --noEmit` |
| Published file list | required | N/A | required | N/A | N/A | N/A | recommended | `npm pack --dry-run` |

## Notes

- **Integration** here means the game object with plugins, bots and listeners
  together, rather than one pure function.
- **Performance** is only worth checking where work repeats every tick:
  `stepBall`, the bots, and a full bot-against-bot game, which should finish in
  well under a second in Node.
- **Security** is about input: options and payloads that are not numbers, and
  the fact that plugins run with full trust. See
  [security.md](../technical/security.md).
- **Gaps worth a test:** a bot's stale direction during the wait to serve
  (see [edge-cases.md](edge-cases.md#bots)), `use` after creation not running
  `onReset`, listeners called more than once per tick, and `move` in the
  `"over"` phase.

## Related docs

- [Use cases](use-cases.md)
- [Edge cases](edge-cases.md)
- [Test data](test-data.md)
