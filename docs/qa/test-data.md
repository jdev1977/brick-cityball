# Test data

**Audience:** testers and contributors writing tests for Brick CityBall.
**Date:** 2026-11-29

Brick CityBall stores nothing, so test data means the options, states and
actions a test starts from. This page gives ready-made data for each use case
in [use-cases.md](use-cases.md): the game options to create, the state to
build when a test needs to start mid-rally, the exact actions to dispatch, and
the values to expect. All of it follows the patterns the existing tests in
`src/*.test.ts` already use, and runs with `npm test`.

## Contents

- [Setting up](#setting-up)
- [Fixtures](#fixtures)
- [Data per use case](#data-per-use-case)
- [Ball events for the rules](#ball-events-for-the-rules)
- [Bad input](#bad-input)
- [Related docs](#related-docs)

## Setting up

- No environment, database or network is needed. Import from the source in
  tests (`./game.js`, `./rules.js` and so on, as the existing tests do) or from
  the package root.
- Keep tests deterministic: pass a `seed` when bots are involved, and never use
  `Date` or `Math.random` in a test plugin.
- To start mid-rally, build a `State` by spreading over a fresh game's state,
  as below. Every field is plain data, so this is safe.

## Fixtures

### Two people, no bots

Use this when a test drives both players itself, so no bot acts on ticks:

```ts
const people = () =>
  createGame({ players: [{ id: "you", name: "You" }, { id: "gus", name: "Gus" }] });
```

### Gus is due and can hit

The ball has reached the wall and sits beside the second player's starting
spot, within reach:

```ts
function gusToHit(): State {
  const s = people().getState();
  return { ...s, phase: "rally", due: "gus", wallSinceHit: true, ball: { x: 8, y: 12, z: 1, vx: 0, vy: 0, vz: 0 } };
}
```

### A rally where "you" just hit

For `applyBallEvents` tests, with Gus due and nothing bounced yet:

```ts
const court = { width: 12, depth: 18, wallHeight: 10 };
function rally(over: Partial<State> = {}): State {
  return {
    step: 0, court,
    ball: { x: 6, y: 9, z: 1, vx: 0, vy: 0, vz: 0 },
    players: [
      { id: "you", name: "You", x: 4, y: 12, dx: 0, dy: 0, bot: null },
      { id: "gus", name: "Gus", x: 8, y: 12, dx: 0, dy: 0, bot: "gus" },
    ],
    phase: "rally", server: "you", due: "gus",
    wallSinceHit: false, floorBounces: 0,
    score: { you: 0, gus: 0 }, lastPoint: null,
    pauseTicks: 0, seed: 1, ext: {},
    ...over,
  };
}
```

### Two bots

For whole games, determinism and plugins that should see bot actions:

```ts
const botsOnly = (seed = 1) =>
  createGame({
    players: [{ id: "gus", name: "Gus", bot: "gus" }, { id: "lefty", name: "Lefty", bot: "lefty" }],
    seed,
  });
// Loop with a cap, so a broken change fails instead of hanging:
for (let i = 0; i < 200_000 && g.getState().phase !== "over"; i++) g.dispatch({ type: "tick" });
```

## Data per use case

| Use case | Start from | Dispatch | Expect |
|----------|-----------|----------|--------|
| UC-1 Create | `createGame()` | nothing | `phase: "serve"`, `server: "you"`, `score: { you: 0, gus: 0 }`, `step: 0`, `ext: {}` |
| UC-1 Options | `createGame({ court: { width: 14 }, pointsToWin: 7, seed: 42 })` | nothing | `court: { width: 14, depth: 18, wallHeight: 10 }`, `seed: 42` |
| UC-2 Serve | `createGame()` | `{ type: "serve", payload: { player: "you" } }` | `phase: "rally"`, `due: "gus"`, `ball.vy < 0`, `ball.vx === 0` |
| UC-2 Wrong server | `createGame()` | `{ type: "serve", payload: { player: "gus" } }` | only `step` is 1 higher |
| UC-2 Reaches the wall | after the serve | up to 120 ticks, stopping when `wallSinceHit` | `wallSinceHit: true` |
| UC-3 Move | `people()` | `{ type: "move", payload: { player: "you", dx: -3, dy: 0.5 } }` | `players[0]`: `dx: -1`, `dy: 0.5`, `x` unchanged |
| UC-3 Run | after the move | one `tick` | `players[0].x` lower by `PLAYER_SPEED * DT` |
| UC-4 Swing | `gusToHit()` | `applyAction(s, { type: "swing", payload: { player: "gus", aim: 0, power: 1 } })` | `ball.vy === -HIT_SPEED_MAX`, `due: "you"`, `wallSinceHit: false` |
| UC-4 Clamped | `gusToHit()` | swing with `aim: 5, power: -1` | `ball.vx === HIT_SPREAD`, `ball.vy === -HIT_SPEED_MIN` |
| UC-4 Missed | `gusToHit()` with `ball.x: 0`, or `wallSinceHit: false`, or `phase: "serve"` | the same swing | equals the input with `step + 1` |
| UC-5 Two bounces after the wall | `rally()` | `applyBallEvents(s, [wall(), floor(), floor()], 11)` | `lastPoint: { winner: "you", reason: "two-bounces" }` |
| UC-5 Two bounces before | `rally()` | `[floor(), floor()]` | `lastPoint: { winner: "gus", reason: "two-bounces" }`, `phase: "point"`, `server: "gus"` |
| UC-5 Pause ends | `people().getState()` with `phase: "point"`, `pauseTicks: 1`, `server: "gus"` | one `tick` | `phase: "serve"`, ball still at Gus's spot |
| UC-6 Out wide | `rally()` | `[floor(-0.5, 9)]` | `lastPoint: { winner: "gus", reason: "out" }` |
| UC-6 Over the wall | `rally()` | `[wall(6, 10.1)]` | `reason: "out"` |
| UC-6 On the line | `rally()` | `[floor(0, 9)]`, `[floor(12, 9)]`, `[floor(6, 18)]`, `[wall(0)]`, `[wall(12)]`, `[wall(6, 10)]` | `lastPoint: null` |
| UC-7 Win | `rally({ score: { you: 10, gus: 3 } })` | `[wall(), floor(), floor()]` with `pointsToWin` 11 | `phase: "over"`, `score.you: 11` |
| UC-7 Bots finish | `botsOnly(1)` | ticks until `"over"` | `phase: "over"`, one score equals 11 |
| UC-8 Reset | `createGame({ seed: 5, plugins: [r] })`, serve, 30 ticks | `reset()` | equals `r.onReset(createGame({ seed: 5 }).getState())`; one listener call |
| UC-9 Add | `createGame({ plugins: [a, b] })`, each pushing its name in `afterAction` | `{ type: "anything" }` | order `["a", "b"]` |
| UC-9 Duplicate | | `createGame({ plugins: [{ name: "x" }, { name: "x" }] })` | throws, message contains `x` |
| UC-10 Cancel | `createGame({ plugins: [noServe] })`, one listener | serve | `phase: "serve"`, 0 listener calls |
| UC-10 Cancel swings | `createGame({ plugins: [noSwings] })` | serve, then up to 600 ticks | `lastPoint.winner: "you"` (Gus cannot return) |
| UC-10 Cancel ticks | `botsOnly()` with a tick-cancelling plugin | one `tick` | state equals the state before |
| UC-11 Gus chases | a rally state with Gus and Lefty, as built in `src/bots.test.ts`, with `due: "lefty"` | `botAction(s, "gus")` | a `move` toward the ball, at less than full pace |
| UC-11 Lefty waits | the same, with `due: "gus"` and Lefty far left | `botAction(s, "lefty")` | a `move` with `dx > 0` (back toward the middle) |
| UC-12 Listen | `createGame()`, `stop = subscribe(fn)` | tick, `stop()`, tick | `fn` called before `stop`, not after |
| UC-13 Custom type | a game with the pause plugin | `pause`, `tick` | the state object is unchanged by the tick |
| UC-14 Pure | `createGame().getState()` | `applyAction(start, serve)` | `start.phase` still `"serve"` |

`wall(x = 6, z = 2)` and `floor(x = 6, y = 9)` are the event helpers below.

## Ball events for the rules

```ts
import type { BallEvent } from "brick-cityball";

const floor = (x = 6, y = 9): BallEvent => ({ kind: "floor", x, y, z: 0 });
const wall = (x = 6, z = 2): BallEvent => ({ kind: "wall", x, y: 0, z });
```

Useful spots on the default court (width 12, depth 18, wall 10 high):

| Spot | Event | Expect |
|------|-------|--------|
| Middle of the court | `floor(6, 9)` | in |
| On the left line | `floor(0, 9)` | in |
| Just past the right line | `floor(12.0001, 9)` | out |
| On the back line | `floor(6, 18)` | in |
| Behind the back line | `floor(6, 18.5)` | out (as a first bounce) |
| Wall, middle | `wall(6, 2)` | in |
| Wall, left edge | `wall(0)` | in |
| Wall, just wide | `wall(-0.1)` or `wall(12.1)` | out |
| Wall, at the top | `wall(6, 10)` | in |
| Wall, over the top | `wall(6, 10.1)` | out |

## Bad input

| Call | Expect |
|------|--------|
| `createGame({ court: { width: Number.NaN } })` | `TypeError`, message contains `width` |
| `createGame({ court: { depth: -1 } })` | message contains `depth` |
| `createGame({ court: { wallHeight: 0 } })` | message contains `wallHeight` |
| `createGame({ pointsToWin: 0 })`, `createGame({ pointsToWin: 2.5 })` | message contains `pointsToWin` |
| `createGame({ players: [{ id: "a", name: "A" }, { id: "a", name: "B" }] })` | message contains `players` |
| swing with `aim: Number.NaN` | message contains `aim` |
| swing with `player: "nobody"` | message contains `player` |
| move with `dx` missing | `move: dx must be a number, got undefined.` |

## Related docs

- [Use cases](use-cases.md)
- [Edge cases](edge-cases.md)
- [Test matrix](test-matrix.md)
- [Setup guide](../technical/setup-guide.md) for running the tests
