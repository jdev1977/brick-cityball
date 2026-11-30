# Edge cases

**Audience:** testers and contributors looking for the boundaries of Brick
CityBall's behaviour.
**Date:** 2026-11-29

This page lists, feature by feature, the boundary values, empty and missing
inputs, very large and very small values, re-entrant and repeated calls, and
unusual but valid inputs for the Brick CityBall engine, with what the engine
actually does in each case. Each result was read from the source in `src/`
and, where marked "checked", run against the built package. The engine is
single-threaded and keeps no shared state between games, so "concurrent
access" here means re-entrant calls (a listener or hook that dispatches) and
several games side by side.

## Contents

- [createGame options](#creategame-options)
- [Action payloads](#action-payloads)
- [Serve](#serve)
- [Swing and reach](#swing-and-reach)
- [The rules](#the-rules)
- [Movement](#movement)
- [stepBall](#stepball)
- [Plugins](#plugins)
- [Listeners and re-entrant calls](#listeners-and-re-entrant-calls)
- [Bots](#bots)
- [random and seeds](#random-and-seeds)
- [Several games](#several-games)
- [Related docs](#related-docs)

## createGame options

| Input | Result |
|-------|--------|
| No options, or `{}` | The default game. |
| `court: {}` | All defaults. |
| `court.width: 0`, `-1`, `NaN`, `Infinity`, `"12"` | `TypeError` naming `court.width` (the same for `depth` and `wallHeight`). |
| A very small court, such as width and depth 0.5 | Accepted. The players' starting spots are fixed, so they start (and serve from) outside the lines (checked). |
| A very large court | Accepted. Starting spots stay near the left of the court, part-way back. |
| `pointsToWin: 1` | The first point ends the game (checked). |
| `pointsToWin: 0`, `2.5`, `-3`, `NaN` | `TypeError` naming `pointsToWin`. |
| `pointsToWin: Infinity` | Refused (not an integer). |
| `pointsToWin` very large | Accepted; the game simply never reaches `"over"` in practice. |
| Two players with the same `id` | `TypeError` naming `players`. |
| Player ids that differ only by case (`"you"`, `"You"`) | Accepted: ids are compared exactly. |
| An empty string as a player id | Accepted: nothing refuses it, and it works like any other id. |
| `bot` left out | Treated as `null` (a person). |
| More than two players, from plain JavaScript | Not supported by the types. Creation fails with a plain JavaScript `TypeError` (`Cannot read properties of undefined`), not a named one, because the third player has no starting spot (checked). |
| One player, from plain JavaScript | Also fails with a plain `TypeError` about reading `id` (checked). |
| `seed: 0`, negative or fractional | Accepted; not validated. The generator works on whole 32-bit numbers, so a fraction is dropped on the first bot turn (checked: `seed: 2.5` plays like a whole seed). |
| `plugins: []` | No plugins. |

## Action payloads

| Input | Result |
|-------|--------|
| `{ type: "move" }` with no payload | `TypeError`: `move: player "undefined" is not in this game.` |
| Payload is a string or number | Treated as an empty object, so the same error. |
| `dx: -1`, `dx: 1` exactly | Kept. |
| `dx: -3`, `dx: 1.0001` | Clamped to -1 or 1. |
| `dx: Infinity` | A number, so clamped to 1. |
| `dx: NaN`, `dx: "1"`, `dx` missing | `TypeError` naming `dx`. |
| `aim: -1`, `aim: 1`, `power: 0`, `power: 1` | Kept; the slowest and fastest hit, and full left and right. |
| `power: -1`, `power: 2` | Clamped to 0 or 1. |
| Unknown player and bad number together | The player error is thrown first. |
| Unknown action type | Only `step` changes. Never an error. |
| `type: ""` | An unknown type: only `step` changes. |

## Serve

| Situation | Result |
|-----------|--------|
| The server serves twice | The second serve, now in a rally, only adds to `step` (checked). |
| The receiver serves | Only `step` changes. |
| Serve during `"point"` or `"over"` | Only `step` changes. |
| The server moved during the wait | The ball waits where the server stood when the pause ended, but the serve is hit from the server's current spot. |
| The server stands outside the lines | Allowed: there is no service line. |

## Swing and reach

| Situation | Result |
|-----------|--------|
| Ball exactly `REACH` away across and in depth | Can hit (the limits are inclusive). |
| Ball just beyond `REACH` in either direction | Cannot hit. |
| Ball diagonally away, within `REACH` on each axis | Can hit: reach is a square, not a circle. |
| Ball exactly at `REACH_HEIGHT` | Can hit; just above it, cannot. |
| Ball on the floor (z = 0) | Can hit; there is no lower limit. |
| Swing before the ball reaches the wall | Only `step` changes. |
| Swing by the player not due | Only `step` changes. |
| Bad `aim` when the swing would miss anyway | Still a `TypeError`: payloads are checked first. |

## The rules

| Situation | Result |
|-----------|--------|
| One floor bounce, then the wall | Fine; the bounce count starts again at the wall. |
| Two bounces before the wall | Point to the receiver (the hitter loses). |
| Two bounces after the wall | Point to the hitter (the receiver loses). |
| First bounce exactly on a side line or the back line | In. |
| Wall touch exactly at `x = 0`, `x = width` or `z = wallHeight` | In. |
| Wall touch just outside those | Out: the hitter loses. |
| A second bounce after the wall, far behind the back line | `"two-bounces"`, the hitter's point: never "out". |
| A floor bounce and a wall touch in the same step | Handled in the order they happened. |
| Two points' worth of events in one step | Only the first counts. |
| Rules applied outside a rally | `applyBallEvents` returns the very same state object. |
| The ball leaves the court sideways without bouncing | Nothing until it lands: there are no side walls. Gravity always brings it down, so a bounce always comes. |

## Movement

| Situation | Result |
|-----------|--------|
| Running toward the wall | Stopped at the wall (`y` never below 0). |
| Running past a side line or the back line | Allowed only up to `RUN_OFF` beyond it. |
| `move` in the `"over"` phase | `dx`, `dy` are stored, but nobody moves (checked). |
| `move` during the pause between points | Stored; the player starts moving when the wait to serve begins. |

## stepBall

| Input | Result |
|-------|--------|
| A ball at rest in the air | Falls by gravity; no events. |
| A ball fast enough to pass through the wall in one step | Still bounces and is put back on the wall. |
| A very large `dt` (seconds, not one step) | The ball is put back on the floor and one floor event is reported (checked). It is not split into smaller steps. |
| `dt: 0` | Nothing changes and no events, even for a ball resting on the floor (checked). |
| A ball moving away from the wall behind `y = 0` | Not possible from the engine itself; a plugin-made ball with negative `y` moving away is not bounced. |

## Plugins

| Situation | Result |
|-----------|--------|
| A plugin with no hooks | Accepted; does nothing. |
| Two plugins with the same `name` | `Error` from `use`. |
| A `beforeAction` that returns `undefined` | Not `null`, so not a cancel: the engine goes on with `undefined` and throws a plain `TypeError` about reading `payload` (checked). Always return the action or `null`. |
| An `afterAction` that returns nothing | The game's state becomes `undefined`, listeners receive `undefined`, and the next `dispatch` throws (checked). Always return a state. |
| A hook that changes the state in place | Not supported: breaks the "new object" guarantee other plugins and listeners rely on. |
| `use` after creation | `setup` runs; `onReset` waits for the next `reset()`. |
| A `beforeAction` that cancels ticks | The bots stop too; the state stays the same object. |
| A `beforeAction` that cancels swings | Bots cannot hit either. |

## Listeners and re-entrant calls

| Situation | Result |
|-----------|--------|
| The same function subscribed twice | Called once per change; one `stop()` removes it. |
| `stop()` called twice | Harmless. |
| A tick with a bot in a rally | Listeners are called once per bot action, then once for the tick (checked: twice against Gus). |
| A listener that throws | The error comes out of `dispatch` after the state was stored; later listeners are not called for that change. |
| A listener or a `beforeAction` hook that calls `dispatch` | The nested action runs at once and is kept (checked: a listener's nested dispatch counts). |
| An `afterAction` hook that calls `dispatch` | The nested action runs, but the outer action's result then replaces it, so the nested action is lost (checked). Avoid dispatching from `afterAction`. |

## Bots

| Situation | Result |
|-----------|--------|
| A bot is the server | It serves on the first tick of the wait. |
| A bot is not the server and the server is a person who waits | The bot keeps running in its last direction from the rally until it reaches the run-off limit, because it sends no `move` outside a rally (checked). |
| Both players are bots | The game plays itself to `"over"`. |
| Lefty on a court shallower than his home spot | His home spot is a fixed depth, not scaled to the court, so he waits behind the back line. |
| `botAction` for a person or an unknown id | `[]`. |

## random and seeds

| Input | Result |
|-------|--------|
| The same seed twice | The same value and next seed. |
| Any seed | `value` is at least 0 and below 1. |
| A long chain of seeds | Stays in range (tested for a thousand values). |

## Several games

Games share nothing: each `createGame` has its own state, plugins and
listeners. A plugin object can be added to several games; it is shared, so it
must keep its data in `state.ext`, not in its own variables.

## Related docs

- [Use cases](use-cases.md)
- [Test data](test-data.md)
- [Troubleshooting](../user/troubleshooting.md)
