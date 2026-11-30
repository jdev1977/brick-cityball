# Data model

**Audience:** developers drawing a Brick CityBall game, writing plugins, or
saving and replaying games.
**Date:** 2026-11-29

Brick CityBall has no database. Its whole data model is one immutable `State`
object, which holds the court, the ball, exactly two players, the phase of
play, the score, the bots' seed and an `ext` area for plugin data. This page
describes every field of every type in `src/types.ts`, what values each can
take, how the engine sets them, and shows a complete example taken from a
real game.

## Contents

- [Units and axes](#units-and-axes)
- [Entity diagram](#entity-diagram)
- [State](#state)
- [Court](#court)
- [Ball](#ball)
- [Player](#player)
- [Phase and PointReason](#phase-and-pointreason)
- [lastPoint](#lastpoint)
- [ext: plugin data](#ext-plugin-data)
- [Action](#action)
- [BallEvent](#ballevent)
- [Example records](#example-records)
- [Related docs](#related-docs)

## Units and axes

- **Distances are in bricks**, speeds in bricks per second, and time moves on
  only in fixed steps, one per `tick` (see `DT` in the
  [configuration reference](configuration-reference.md#world-constants)).
- **x** runs across the court, from the left side line at `x = 0` to the right
  side line at `x = court.width`.
- **y** runs out from the wall: the wall is at `y = 0` and the back line at
  `y = court.depth`.
- **z** is up: the floor is at `z = 0` and the top of the wall at
  `z = court.wallHeight`.

Players have only `x` and `y`; the ball has all three.

## Entity diagram

```mermaid
erDiagram
  STATE ||--|| COURT : "court"
  STATE ||--|| BALL : "ball"
  STATE ||--|{ PLAYER : "players (exactly 2)"
  STATE ||--o| LAST_POINT : "lastPoint (or null)"
  STATE ||--o{ EXT_ENTRY : "ext (one per plugin name)"
  STATE }o--|| PLAYER : "server (by id)"
  STATE }o--|| PLAYER : "due (by id)"
  STATE ||--|{ SCORE_ENTRY : "score (one per player id)"
  LAST_POINT }o--|| PLAYER : "winner (by id)"

  STATE {
    number step
    Phase phase
    PlayerId server
    PlayerId due
    boolean wallSinceHit
    number floorBounces
    number pauseTicks
    number seed
  }
  COURT {
    number width
    number depth
    number wallHeight
  }
  BALL {
    number x
    number y
    number z
    number vx
    number vy
    number vz
  }
  PLAYER {
    PlayerId id
    string name
    number x
    number y
    number dx
    number dy
    BotName bot "gus, lefty or null"
  }
  LAST_POINT {
    PlayerId winner
    PointReason reason
  }
  SCORE_ENTRY {
    PlayerId player
    number points
  }
  EXT_ENTRY {
    string pluginName
    unknown data
  }
```

Every field of every type is `readonly`. The engine always returns a new
object rather than changing one, and plugins should do the same.

## State

| Field | Type | Set by the engine | Notes |
|-------|------|-------------------|-------|
| `step` | `number` | Starts at 0 on create and reset. Goes up by 1 for every action applied, including bot actions, unknown action types and actions that change nothing else. | A cancelled action (a `beforeAction` hook returned `null`) does not count. |
| `court` | [`Court`](#court) | From the `court` option, merged over the defaults. Never changed by the engine. | |
| `ball` | [`Ball`](#ball) | Moved on each tick during a rally; placed in the server's hand before each serve. | |
| `players` | `readonly [Player, Player]` | Exactly two, in the order given to `createGame`. | |
| `phase` | [`Phase`](#phase-and-pointreason) | `"serve"` at the start. | |
| `server` | `PlayerId` | The first player at the start; afterwards the winner of the last point. | Only this player's `serve` does anything. |
| `due` | `PlayerId` | Who must hit next. Set to the other player on each hit and serve. | Before the first serve it is the second player. |
| `wallSinceHit` | `boolean` | `false` after each hit or serve; `true` once the ball touches the wall. | A player can only swing once this is `true`. |
| `floorBounces` | `number` | Reset to 0 by a hit, a serve and a wall touch; up by 1 on each floor bounce. | Reaching 2 ends the point (the first rule). |
| `score` | `Record<PlayerId, number>` | One entry per player id, starting at 0. | |
| `lastPoint` | [`{ winner, reason }`](#lastpoint) or `null` | `null` until the first point ends. | |
| `pauseTicks` | `number` | Set when a point ends, counts down by 1 per tick in the `"point"` phase, then 0. | |
| `seed` | `number` | From the `seed` option. Moved on after each bot's turn in a tick. | Used only by the bots, and by any plugin that chooses to. |
| `ext` | `Record<string, unknown>` | `{}` at the start. The engine never reads or writes it. | See [ext](#ext-plugin-data). |

## Court

| Field | Type | Default | Constraint |
|-------|------|---------|------------|
| `width` | `number` | 12 | Finite and above 0, or `createGame` throws. |
| `depth` | `number` | 18 | Finite and above 0, or `createGame` throws. |
| `wallHeight` | `number` | 10 | Finite and above 0, or `createGame` throws. |

The court has one wall, at the front. There are no side walls or back wall: a
ball that leaves the lines simply keeps flying until the rules end the point.

## Ball

| Field | Type | Meaning |
|-------|------|---------|
| `x`, `y`, `z` | `number` | Position in bricks. `y` never goes below 0 (the wall) and `z` never below 0 (the floor). |
| `vx`, `vy`, `vz` | `number` | Velocity in bricks per second. Negative `vy` is toward the wall; positive `vz` is up. |

There is no spin: `vx` only changes when the ball is hit. Gravity changes `vz`
every step, the wall reverses and reduces `vy`, and the floor reverses and
reduces `vz`.

While waiting for a serve the ball sits still at the server's spot, a little
above the floor.

## Player

| Field | Type | Meaning |
|-------|------|---------|
| `id` | `PlayerId` (`string`) | From the `PlayerSpec`. The two ids must differ. |
| `name` | `string` | Display name, from the `PlayerSpec`. The engine never reads it. |
| `x`, `y` | `number` | Position on the floor in bricks. Players can run a little past the side lines and the back line, but never past the wall (`y` stays at 0 or more). |
| `dx`, `dy` | `number` | The direction the player is running in, each from -1 to 1, set by `move`. Kept until the next `move`. |
| `bot` | `"gus"`, `"lefty"` or `null` | Which built-in bot controls this player, if any. |

Both players start at fixed spots part-way back from the wall, the first
player at the smaller `x`, standing still. Players only move during the
`"serve"` and `"rally"` phases; between points and after the game they stand
still, even if their `dx` and `dy` are not 0.

## Phase and PointReason

```mermaid
stateDiagram-v2
  [*] --> serve: createGame / reset
  serve --> rally: the server serves
  rally --> point: a rule ends the point
  rally --> over: the point that wins the game
  point --> serve: the pause runs out (ticks)
  over --> serve: reset()
```

| `Phase` | Meaning |
|---------|---------|
| `"serve"` | Waiting for the server to serve. Players can move; the ball waits in the server's hand. |
| `"rally"` | The ball is in play. |
| `"point"` | A point has just ended; a short pause of ticks before the next serve. |
| `"over"` | Someone has reached `pointsToWin`. Nothing more happens until `reset()`. |

| `PointReason` | Meaning |
|---------------|---------|
| `"two-bounces"` | The ball bounced twice before someone hit it (the first rule). |
| `"out"` | A bounce or a wall touch was outside the lines (the second rule). |

## lastPoint

`{ winner: PlayerId, reason: PointReason }`, or `null` before the first point.
It keeps the most recent point's result until the next point ends, including
through the next rally.

## ext: plugin data

`state.ext` is a plain record keyed by plugin name. The engine creates it empty
and copies it forward unchanged on every action. A plugin keeps its own data
under its own `name`:

```ts
const count = (state.ext["rally-counter"] as number | undefined) ?? 0;
return { ...state, ext: { ...state.ext, "rally-counter": count + 1 } };
```

Values are typed `unknown`, so cast or check them when you read them. Keep them
plain data (numbers, strings, arrays, objects) if you want to save or compare
states.

## Action

| Field | Type | Meaning |
|-------|------|---------|
| `type` | `string` | `"tick"`, `"move"`, `"swing"`, `"serve"`, or any other string a plugin understands. |
| `payload` | `unknown`, optional | The action's data. For the built-in actions see the [API reference](api-reference.md#the-built-in-actions). |

`BuiltInAction` is the typed union of the four built-in actions.

## BallEvent

Returned by `stepBall`, not stored in the state.

| Field | Type | Meaning |
|-------|------|---------|
| `kind` | `"floor"` or `"wall"` | What the ball touched. |
| `x`, `y`, `z` | `number` | Where it touched: on the floor `z` is 0, on the wall `y` is 0. |

## Example records

The state of a new default game, straight from `createGame().getState()`:

```json
{
  "step": 0,
  "court": { "width": 12, "depth": 18, "wallHeight": 10 },
  "ball": { "x": 4, "y": 12, "z": 1, "vx": 0, "vy": 0, "vz": 0 },
  "players": [
    { "id": "you", "name": "You", "x": 4, "y": 12, "dx": 0, "dy": 0, "bot": null },
    { "id": "gus", "name": "Gus", "x": 8, "y": 12, "dx": 0, "dy": 0, "bot": "gus" }
  ],
  "phase": "serve",
  "server": "you",
  "due": "gus",
  "wallSinceHit": false,
  "floorBounces": 0,
  "score": { "you": 0, "gus": 0 },
  "lastPoint": null,
  "pauseTicks": 0,
  "seed": 1,
  "ext": {}
}
```

The same game after `you` serves and ten ticks pass. Gus has been chasing the
ball, and each of his ten `move` actions counted as a step, so `step` is 21
(one serve, ten moves, ten ticks):

```json
{
  "step": 21,
  "ball": { "x": 4, "y": 9.1667, "z": 1.6944, "vx": 0, "vy": -17, "vz": 2.6667 },
  "players": [
    { "id": "you", "name": "You", "x": 4, "y": 12, "dx": 0, "dy": 0, "bot": null },
    { "id": "gus", "name": "Gus", "x": 7.0713, "y": 11.6884, "dx": -0.6061, "dy": -0.4417, "bot": "gus" }
  ],
  "phase": "rally",
  "server": "you",
  "due": "gus",
  "wallSinceHit": false,
  "floorBounces": 0,
  "seed": 1135788947
}
```

(Numbers are rounded to four places, and unchanged fields are left out.)

## Related docs

- [Configuration reference](configuration-reference.md): the options that set
  these values.
- [API reference](api-reference.md): the functions that change them.
- [Architecture](architecture.md): how a state flows through the engine.
