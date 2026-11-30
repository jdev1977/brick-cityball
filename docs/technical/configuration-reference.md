# Configuration reference

**Audience:** developers setting up a Brick CityBall game.
**Date:** 2026-11-29

Brick CityBall has no environment variables and no config files. All of its
configuration is the `GameOptions` object you pass to `createGame`: the court
size, the points needed to win, the two players, the bots' seed and the
plugins. Everything else, such as gravity, bounce and reach, is a fixed world
constant exported from the package so your own code can read it. This page
lists every option and every constant.

## Contents

- [Environment variables and files](#environment-variables-and-files)
- [createGame options](#creategame-options)
  - [Court](#court)
  - [Scoring](#scoring)
  - [Players](#players)
  - [Randomness](#randomness)
  - [Plugins](#plugins)
- [Validation errors](#validation-errors)
- [World constants](#world-constants)
- [Package constants](#package-constants)
- [Related docs](#related-docs)

## Environment variables and files

None. The engine reads no environment variables and no files, at build time or
at run time.

## createGame options

```ts
import { createGame } from "brick-cityball";

const game = createGame({
  court: { width: 14 },            // depth and wallHeight keep their defaults
  pointsToWin: 7,
  players: [
    { id: "you", name: "You" },
    { id: "lefty", name: "Lefty", bot: "lefty" },
  ],
  seed: 42,
  plugins: [],
});
```

Every option is optional; `createGame()` with nothing gives you against Gus on
the default court, first to 11, seed 1.

### Court

| Option | Type | Default | Required | Description |
|--------|------|---------|----------|-------------|
| `court.width` | `number` | 12 | No | Distance between the side lines, in bricks. Must be finite and above 0. |
| `court.depth` | `number` | 18 | No | Distance from the wall to the back line, in bricks. Must be finite and above 0. |
| `court.wallHeight` | `number` | 10 | No | Height of the wall, in bricks. A ball that meets the wall above it is out. Must be finite and above 0. |

`court` is a partial object: any field you leave out keeps its default.

The court size changes where the lines are and how far players may run. It
does not move the players' starting spots, which are fixed; on a very small
court they can start outside the lines. That is intended: the first move or
serve brings them back into play.

### Scoring

| Option | Type | Default | Required | Description |
|--------|------|---------|----------|-------------|
| `pointsToWin` | `number` | 11 | No | The first player to this many points wins and the game moves to the `"over"` phase. Must be a whole number of 1 or more. There is no "win by two". |

### Players

| Option | Type | Default | Required | Description |
|--------|------|---------|----------|-------------|
| `players` | `[PlayerSpec, PlayerSpec]` | `[{ id: "you", name: "You", bot: null }, { id: "gus", name: "Gus", bot: "gus" }]` | No | Exactly two players. The first one serves first. |
| `players[n].id` | `string` | | Yes | Used in actions (`payload.player`), `server`, `due` and `score`. The two ids must differ. |
| `players[n].name` | `string` | | Yes | Display name. The engine stores it and never reads it. |
| `players[n].bot` | `"gus"`, `"lefty"` or `null` | `null` | No | Hand this player to a built-in bot. Both players may be bots. |

Examples:

```ts
// Against Lefty instead of Gus.
createGame({ players: [{ id: "you", name: "You" }, { id: "lefty", name: "Lefty", bot: "lefty" }] });

// Two people on one keyboard.
createGame({ players: [{ id: "ana", name: "Ana" }, { id: "ben", name: "Ben" }] });

// Gus against Lefty, to watch.
createGame({ players: [{ id: "gus", name: "Gus", bot: "gus" }, { id: "lefty", name: "Lefty", bot: "lefty" }] });
```

The types allow exactly two players. Passing more from plain JavaScript is not
supported.

### Randomness

| Option | Type | Default | Required | Description |
|--------|------|---------|----------|-------------|
| `seed` | `number` | 1 | No | Starting seed for the bots' random choices, stored in `state.seed`. The same seed and actions always give the same game. It is not validated. |

### Plugins

| Option | Type | Default | Required | Description |
|--------|------|---------|----------|-------------|
| `plugins` | `Plugin[]` | `[]` | No | Plugins to add, in order, as if by `game.use(plugin)`. Each plugin's `setup` runs as it is added; then the starting state goes through every `onReset` hook. |

See the [API reference](api-reference.md#plugins) for the hooks.

## Validation errors

`createGame` checks its options and throws a `TypeError` naming the option:

| Problem | Message |
|---------|---------|
| A court size that is not a finite number above 0 | `createGame: court.width must be a number above 0, got 0.` (or `court.depth`, `court.wallHeight`) |
| `pointsToWin` not a whole number of 1 or more | `createGame: pointsToWin must be a whole number of 1 or more, got 0.` |
| Two players with the same id | `createGame: players need different ids; both are "you".` |
| Two plugins with the same name | `use: a plugin named "rally-counter" is already added.` (an `Error`, from `use`) |

See [troubleshooting](../user/troubleshooting.md) for how to fix each one.

## World constants

These are fixed values exported from the package. They are not options: the
engine always uses its own values, and changing them means changing the
engine. Import them to keep your drawing or your own extra balls in step with
the engine:

```ts
import { DT, REACH, REACH_HEIGHT } from "brick-cityball";
```

| Constant | Unit | What it controls |
|----------|------|------------------|
| `DT` | seconds | The length of one `tick`. The engine is designed to be ticked this many times a second (sixty). |
| `GRAVITY` | bricks per second per second | How fast the ball's upward speed falls each step. |
| `FLOOR_KEEP` | share (0 to 1) | How much of its vertical speed the ball keeps when it bounces off the floor (half). |
| `WALL_KEEP` | share (0 to 1) | How much of its speed away from the wall the ball keeps when it bounces off the wall (three-quarters). |
| `REACH` | bricks | How far across and in depth from a player the ball may be for them to hit it. |
| `REACH_HEIGHT` | bricks | How high above the floor the ball may be for a player to hit it. |
| `RUN_OFF` | bricks | How far players may run past the side lines and the back line. |
| `PLAYER_SPEED` | bricks per second | How fast a player runs at full `dx` or `dy`. |
| `HIT_SPEED_MIN` | bricks per second | Speed toward the wall of a hit at `power: 0`. |
| `HIT_SPEED_MAX` | bricks per second | Speed toward the wall of a hit at `power: 1`. Power in between scales evenly. |
| `HIT_SPREAD` | bricks per second | Sideways speed of a hit at full `aim` (-1 or 1). |
| `HIT_LIFT` | bricks per second | Upward speed of every hit and serve. |
| `POINT_PAUSE_TICKS` | ticks | How many ticks the pause between a point and the next serve lasts. |

Notes:

- Every hit has the same upward speed; only the speed toward the wall and the
  sideways speed depend on `power` and `aim`.
- Every serve goes straight at the wall (no aim) at half power, from just
  above the floor at the server's spot.
- The current values are in `src/world.ts`; read them there or print them at
  run time rather than copying them, since they may change between versions.

## Package constants

| Constant | Type | Description |
|----------|------|-------------|
| `VERSION` | `string` | The package version, kept in step with `package.json`. |
| `RELEASE_MARKER` | `string` | A harmless value that identifies the release. It changes nothing about how the engine behaves. See the [README](../../README.md#release-marker). |

## Related docs

- [Data model](data-model.md): the state these options produce.
- [API reference](api-reference.md): `createGame` and the game object.
- [User guide](../user/user-guide.md): choosing options by goal.
