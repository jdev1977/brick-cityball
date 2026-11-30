# API reference

**Audience:** developers calling Brick CityBall from their own game, tests or
plugins.
**Date:** 2026-11-29

Brick CityBall has no HTTP API: its interface is the set of functions, types
and constants exported from the `brick-cityball` package. This page documents
every export. Part 1 covers creating a game, the game object, the built-in
actions and the pure functions underneath (`applyAction`, `stepBall`,
`applyBallEvents`, `inside`, `canHit`, `random`). Part 2 covers plugins,
`state.ext` and the bots. Every example below was run against the package,
and its output is shown as returned.

## Contents

- [Imports](#imports)
- **Part 1: the game and the rules**
  - [createGame](#creategame)
  - [The game object](#the-game-object)
    - [getState](#getstate)
    - [dispatch](#dispatch)
    - [reset](#reset)
    - [use](#use)
    - [subscribe](#subscribe)
  - [The built-in actions](#the-built-in-actions)
    - [tick](#tick)
    - [move](#move)
    - [swing](#swing)
    - [serve](#serve)
    - [Any other action type](#any-other-action-type)
    - [Action errors](#action-errors)
  - [applyAction](#applyaction)
  - [stepBall](#stepball)
  - [applyBallEvents](#applyballevents)
  - [inside](#inside)
  - [canHit](#canhit)
  - [random](#random)
  - [Constants](#constants)
  - [Types](#types)
- **Part 2: plugins and bots**
  - [Plugins](#plugins)
  - [botAction](#botaction)
  - [The bots: Gus and Lefty](#the-bots-gus-and-lefty)
- [Related docs](#related-docs)

## Imports

Everything is a named export of the package root. It is an ES module only.

```ts
import {
  createGame, applyAction, stepBall, applyBallEvents, inside, canHit, botAction, random,
  DT, GRAVITY, FLOOR_KEEP, WALL_KEEP, REACH, REACH_HEIGHT, RUN_OFF, PLAYER_SPEED,
  HIT_SPEED_MIN, HIT_SPEED_MAX, HIT_SPREAD, HIT_LIFT, POINT_PAUSE_TICKS,
  VERSION, RELEASE_MARKER,
  type State, type Game, type Plugin, type Action, type BallEvent,
} from "brick-cityball";
```

---

# Part 1: the game and the rules

## createGame

```ts
function createGame(options?: GameOptions): Game
```

Creates a game and returns its [game object](#the-game-object).

| Parameter | Type | Required | Default |
|-----------|------|----------|---------|
| `options.court` | `Partial<Court>` | No | width 12, depth 18, wallHeight 10 |
| `options.pointsToWin` | `number` | No | 11 |
| `options.players` | `[PlayerSpec, PlayerSpec]` | No | "you" (a person) against Gus |
| `options.seed` | `number` | No | 1 |
| `options.plugins` | `Plugin[]` | No | `[]` |

Every option is described in the
[configuration reference](configuration-reference.md#creategame-options).

**What it does, in order:**

1. Merges `court` over the defaults and checks the options.
2. Builds the starting state: both players at their starting spots, standing
   still; the ball in the first player's hand; phase `"serve"`; the first
   player serving; score 0 each; `step` 0; `ext` empty.
3. Adds each plugin in order, as `use` does (so each `setup` runs).
4. Passes the starting state through every plugin's `onReset`, in order. The
   first game starts from these hooks, exactly as after `reset()`.

Listeners cannot be attached yet, so nothing is emitted.

**Errors** (all `TypeError`, except the last):

| Message | Cause |
|---------|-------|
| `createGame: court.width must be a number above 0, got 0.` | `court.width`, `court.depth` or `court.wallHeight` is not a finite number above 0 (`NaN`, `Infinity`, 0, negative, not a number). |
| `createGame: pointsToWin must be a whole number of 1 or more, got 2.5.` | `pointsToWin` is not an integer, or is below 1. |
| `createGame: players need different ids; both are "you".` | The two players have the same `id`. |
| `use: a plugin named "rally-counter" is already added.` | Two plugins share a `name`. This one is a plain `Error`. |

**Example:**

```ts
const game = createGame({
  players: [{ id: "you", name: "You" }, { id: "lefty", name: "Lefty", bot: "lefty" }],
  pointsToWin: 7,
});
game.getState().phase;  // "serve"
game.getState().server; // "you"
game.getState().score;  // { you: 0, lefty: 0 }
```

## The game object

```ts
interface Game {
  getState(): State;
  dispatch(action: Action): State;
  reset(): State;
  use(plugin: Plugin): void;
  subscribe(listener: (state: State) => void): () => void;
}
```

### getState

```ts
getState(): State
```

Returns the current state. It is the same object until the next action or
reset; never change it.

### dispatch

```ts
dispatch(action: Action): State
```

Applies one action and returns the new state.

For any action other than `tick`:

1. The action goes through every plugin's `beforeAction`, in order. Each hook
   receives the action returned by the one before. If a hook returns `null`,
   the action is cancelled: the state is unchanged, `step` does not move on,
   no listener is called, and `dispatch` returns the current state.
2. Otherwise [`applyAction`](#applyaction) applies the built-in rules, with
   the game's `pointsToWin`.
3. The result goes through every plugin's `afterAction`, in order.
4. The result is stored, and every listener is called with it.

For `{ type: "tick" }`:

1. The tick goes through the `beforeAction` hooks first. If it is cancelled,
   nothing else happens: the bots do not act either.
2. Each bot player, in player order, gets its actions from
   [`botAction`](#botaction). Each of those actions goes
   through steps 1 to 4 above as a separate action. Then the seed moves on
   once for that bot, whether or not it acted.
3. The tick (as returned by the hooks) is applied with steps 2 to 4 above.

So one tick can call your listeners several times when bots are playing.

If a hook or a listener throws, the error comes out of `dispatch`. An error in
a listener is thrown after the new state has been stored.

**Example:**

```ts
const game = createGame();
const s = game.dispatch({ type: "serve", payload: { player: "you" } });
s.phase; // "rally"
s.due;   // "gus"
```

### reset

```ts
reset(): State
```

Goes back to a fresh starting state (built from the same options), passes it
through every plugin's `onReset` in order, calls every listener once, and
returns it. It works at any time: mid-rally, between points or after the game
is over. Plugins stay added and listeners stay subscribed. The seed goes back
to the `seed` option.

### use

```ts
use(plugin: Plugin): void
```

Adds a plugin after the ones already added, then calls its `setup(game)` if it
has one. Throws `Error("use: a plugin named \"<name>\" is already added.")` if a
plugin with the same `name` is already there.

A plugin added with `use` after `createGame` has returned starts working from
the next action. Its `onReset` is not applied to the current state; it first
runs on the next `reset()`.

### subscribe

```ts
subscribe(listener: (state: State) => void): () => void
```

Adds a listener and returns a function that removes it. The listener is not
called when you subscribe, only after each applied action (including bot
actions) and each reset. Listeners are held in a set, so subscribing the same
function twice still calls it once.

```ts
const stop = game.subscribe((state) => draw(state));
// later
stop();
```

## The built-in actions

```ts
type BuiltInAction =
  | { type: "tick" }
  | { type: "move"; payload: { player: PlayerId; dx: number; dy: number } }
  | { type: "swing"; payload: { player: PlayerId; aim: number; power: number } }
  | { type: "serve"; payload: { player: PlayerId } };
```

Every applied action adds 1 to `state.step`, even one that changes nothing
else.

### tick

`{ type: "tick" }`, no payload. Moves time on by one fixed step (`DT`).

- In the `"serve"` and `"rally"` phases, each player moves by their `dx` and
  `dy` at running speed. Players are kept between a little outside the side
  lines, the wall, and a little behind the back line (`RUN_OFF`).
- In the `"rally"` phase, the ball is moved with [`stepBall`](#stepball) and
  the rules are applied to what it touched with
  [`applyBallEvents`](#applyballevents). This is where points are scored.
- In the `"point"` phase, players stand still and the pause counts down by
  one. When it runs out, the phase becomes `"serve"` and the ball is placed,
  still, in the server's hand.
- In the `"over"` phase, nothing moves.

In a game, bots act at the start of each tick (see [dispatch](#dispatch)).

### move

`{ type: "move", payload: { player, dx, dy } }`

| Field | Type | Range | Notes |
|-------|------|-------|-------|
| `player` | `PlayerId` | an id in this game | |
| `dx` | `number` | -1 (left) to 1 (right) | Clamped into range. |
| `dy` | `number` | -1 (toward the wall) to 1 (back) | Clamped into range. |

Sets the direction the player runs in. The player does not move until the
next tick, and keeps running that way on every tick until the next `move`.
Send `dx: 0, dy: 0` to stop. A `move` is accepted in any phase.

```ts
game.dispatch({ type: "move", payload: { player: "you", dx: -3, dy: 0.5 } });
game.getState().players[0];
// { id: "you", name: "You", x: 4, y: 12, dx: -1, dy: 0.5, bot: null }
```

### swing

`{ type: "swing", payload: { player, aim, power } }`

| Field | Type | Range | Notes |
|-------|------|-------|-------|
| `player` | `PlayerId` | an id in this game | |
| `aim` | `number` | -1 (left) to 1 (right) | Clamped. 0 is straight at the wall. |
| `power` | `number` | 0 to 1 | Clamped. Sets the speed toward the wall, from slowest to fastest. |

Hits the ball if [`canHit(state, player)`](#canhit) is true: it is a rally,
it is this player's turn (`due`), the ball has touched the wall since the
last hit, and the ball is within reach. Otherwise the swing does nothing but
count the step.

A hit sets the ball's velocity toward the wall, sideways by `aim`, and upward
by the same amount for every hit. The ball keeps its position. Then `due`
becomes the other player, `wallSinceHit` becomes `false` and `floorBounces`
becomes 0.

```ts
// Lefty is due, the ball has reached the wall and is within his reach.
applyAction(state, { type: "swing", payload: { player: "lefty", aim: 0.3, power: 0.8 } });
// ball: { x: 8, y: 12, z: 1, vx: 1.8, vy: -21.2, vz: 6 }, due: "you",
// wallSinceHit: false, floorBounces: 0
```

The payload is checked before `canHit`, so a bad payload throws even when the
swing would have missed.

### serve

`{ type: "serve", payload: { player } }`

Starts a rally if the phase is `"serve"` and `player` is the server. The ball
is hit from the server's current spot, just above the floor, straight at the
wall at a fixed middling power. The phase becomes `"rally"`, `due` becomes the
other player, `wallSinceHit` becomes `false` and `floorBounces` 0.

At any other time, or from the other player, it does nothing but count the
step.

```ts
const s = game.dispatch({ type: "serve", payload: { player: "you" } });
// s.phase: "rally", s.due: "lefty", s.ball: { x: 4, y: 12, z: 1, vx: 0, vy: -17, vz: 6 }
```

### Any other action type

Any other `type`, for example `{ type: "power-up", payload: { kind: "speed" } }`,
changes nothing but `step`. Plugins give such actions meaning in their
`afterAction` hook (or turn them into other actions in `beforeAction`).

### Action errors

`move`, `swing` and `serve` check their payload and throw a `TypeError`:

| Message | Cause |
|---------|-------|
| `move: player "nobody" is not in this game.` | `payload.player` is not one of the two ids. A missing payload gives `player "undefined"`. |
| `move: dx must be a number, got NaN.` | A number field is missing, `NaN` or not a number (`got undefined`, `got left`, ...). |

The first word is the action type (`move`, `swing` or `serve`). The player is
checked first, then the fields in the order `dx`, `dy` or `aim`, `power`.
`Infinity` is a number, so it is clamped rather than refused. A thrown action
changes nothing: the state is not stored and no listener is called.

## applyAction

```ts
function applyAction(state: State, action: Action, pointsToWin?: number): State
```

The built-in rules for one action, as a pure function: it returns a new state
and never changes the one given. `pointsToWin` defaults to 11. It does not run
plugins, bots or listeners; use it for tests, replays or a game loop of your
own.

| Parameter | Type | Required | Default |
|-----------|------|----------|---------|
| `state` | `State` | Yes | |
| `action` | `Action` | Yes | |
| `pointsToWin` | `number` | No | 11 (not validated here) |

Returns the new state. Throws the [action errors](#action-errors).

```ts
const start = createGame().getState();
const next = applyAction(start, { type: "serve", payload: { player: "you" } });
start.phase; // "serve" (unchanged)
next.phase;  // "rally"
next.step;   // 1
```

## stepBall

```ts
function stepBall(ball: Ball, court: Court, dt: number): { ball: Ball; events: BallEvent[] }
```

Moves one ball for `dt` seconds, as a pure function. Use it to move extra
balls of your own the same way the engine moves its ball.

1. Gravity reduces the upward speed.
2. The position moves on by the velocity.
3. If the ball crossed the wall (`y = 0`) while moving toward it, it is put
   back on the wall and bounces: its speed away from the wall is a share of
   its speed into it (`WALL_KEEP`).
4. If it crossed the floor (`z = 0`) while falling, it is put back on the
   floor and bounces up with a share of its falling speed (`FLOOR_KEEP`).
5. Each bounce is reported as a [`BallEvent`](data-model.md#ballevent) at the
   spot where the ball crossed, and the events are listed in the order they
   happened within the step.

There is no spin and no side or back wall. A ball fast enough to pass right
through the wall in one step still bounces. `court` is accepted for plugins
that want it, but the wall and floor do not depend on its size.

```ts
stepBall({ x: 6, y: 0.1, z: 2, vx: 1, vy: -20, vz: 0 }, court, DT);
// {
//   ball: { x: 6.0167, y: 0, z: 1.9944, vx: 1, vy: 15, vz: -0.3333 },
//   events: [{ kind: "wall", x: 6.005, y: 0, z: 1.9983 }]
// }
```

## applyBallEvents

```ts
function applyBallEvents(state: State, events: readonly BallEvent[], pointsToWin: number): State
```

Applies the two rules to what the ball touched, as a pure function. It acts
only in the `"rally"` phase; at any other time it returns the same state
object. Events are handled in order, and once a point is scored the rest are
ignored. The hitter is the player who is not `due`.

For a **wall** event:

- If it is wide of either edge of the wall (`x` below 0 or above `width`) or
  above the top (`z` above `wallHeight`), the hitter loses the point:
  reason `"out"`.
- Otherwise `wallSinceHit` becomes `true` and `floorBounces` goes back to 0.

For a **floor** event:

- If this makes two bounces, the point ends with reason `"two-bounces"`. Before
  the wall, the hitter loses it; after the wall, the player who was due loses
  it. A second bounce is judged here wherever it lands, so a deep ball the
  receiver lets go is their point to lose, not "out".
- Otherwise, if the bounce is outside the lines ([`inside`](#inside) is
  false), the hitter loses the point: reason `"out"`.
- Otherwise `floorBounces` goes up by 1.

When a point ends, the winner's score goes up by 1, `lastPoint` records the
winner and the reason, the winner becomes the server, and the phase becomes
`"point"` with the pause set (or `"over"` if the winner has reached
`pointsToWin`). The ball, `due`, `wallSinceHit` and `floorBounces` are left as
they were; the next serve resets them.

```ts
// A rally where "you" hit and Lefty is due; the ball bounces twice before the wall.
applyBallEvents(rally, [
  { kind: "floor", x: 6, y: 9, z: 0 },
  { kind: "floor", x: 6, y: 7, z: 0 },
], 11).lastPoint;
// { winner: "lefty", reason: "two-bounces" }
```

## inside

```ts
function inside(court: Court, x: number, y: number): boolean
```

Whether a floor spot is inside the court: `x` from 0 to `width` and `y` from 0
to `depth`, both inclusive. On a line counts as in.

```ts
inside({ width: 12, depth: 18, wallHeight: 10 }, 12, 18);  // true
inside({ width: 12, depth: 18, wallHeight: 10 }, -0.1, 5); // false
```

## canHit

```ts
function canHit(state: State, player: PlayerId): boolean
```

Whether `player` may hit the ball now. All of these must hold:

- the player is in the game;
- the phase is `"rally"`;
- it is their turn (`state.due === player`);
- the ball has touched the wall since the last hit (`wallSinceHit`);
- the ball is within reach: no further than `REACH` from the player across and
  in depth (each measured separately, so the reach is a square, not a circle),
  and no higher than `REACH_HEIGHT`.

`swing` uses it, and so do the bots. Use it to show a "hit now" hint.

```ts
canHit(state, "lefty"); // true: Lefty is due and the ball is beside him
canHit(state, "you");   // false: not your turn
```

## random

```ts
function random(seed: number): { value: number; seed: number }
```

A small seeded random number generator (mulberry32), as a pure function. It
returns a `value` from 0 (inclusive) to 1 (exclusive) and the next seed to
pass in. The same seed always gives the same result.

```ts
const a = random(1);      // { value: 0.6270739405881613, seed: 1831565814 }
const b = random(a.seed); // { value: 0.002735721180215478, seed: 3663131627 }
```

To use it in a plugin and stay deterministic, keep your own seed in
`state.ext` and store the returned `seed` back each time. Do not reuse
`state.seed`: the game moves it on for the bots.

## Constants

The world constants (`DT`, `GRAVITY`, `FLOOR_KEEP`, `WALL_KEEP`, `REACH`,
`REACH_HEIGHT`, `RUN_OFF`, `PLAYER_SPEED`, `HIT_SPEED_MIN`, `HIT_SPEED_MAX`,
`HIT_SPREAD`, `HIT_LIFT`, `POINT_PAUSE_TICKS`) and the package constants
(`VERSION`, `RELEASE_MARKER`) are listed in the
[configuration reference](configuration-reference.md#world-constants).

## Types

All exported types are described field by field in the
[data model](data-model.md): `State`, `Court`, `Ball`, `Player`, `PlayerId`,
`Phase`, `PointReason`, `Action`, `BuiltInAction`, `BallEvent`, `BotName`,
`PlayerSpec`, `GameOptions`, `Game` and `Plugin`.

---

# Part 2: plugins and bots

## Plugins

```ts
interface Plugin {
  readonly name: string;
  setup?(game: Game): void;
  beforeAction?(state: State, action: Action): Action | null;
  afterAction?(state: State, action: Action): State;
  onReset?(state: State): State;
}
```

A plugin is a plain object. `name` is required and must be unique within a
game; it is used in the duplicate-name error and as the plugin's key in
`state.ext`. Every hook is optional. Hooks must be pure functions of their
arguments (no `Date`, no `Math.random`, no timers) or the game stops being
deterministic. Add plugins with the `plugins` option of
[`createGame`](#creategame) or with [`game.use`](#use). There is no way to
remove a plugin; build a new game instead.

| Hook | Called | Receives | Returns |
|------|--------|----------|---------|
| `setup(game)` | Once, when the plugin is added. | The game object. | Nothing. |
| `beforeAction(state, action)` | Before every action, bot actions and ticks included. | The current state, and the action as returned by the previous plugin's hook. | The action to apply (the same, a changed one, or a different one), or `null` to cancel it. |
| `afterAction(state, action)` | After every applied action. | The state from `applyAction` (or from the previous plugin's hook), and the action that was applied. | The state to keep: the same object if nothing changes. |
| `onReset(state)` | On every `reset()`, and once for the first game of `createGame`. | The starting state (or the previous plugin's result). | The starting state to use. |

### Order and timing

- Hooks run in the order plugins were added, for every hook.
- `beforeAction` hooks are a chain: once one returns `null`, the later ones
  are not called and the action is not applied.
- `afterAction` receives the action that was actually applied, after any
  `beforeAction` changes.
- For a `tick`, `beforeAction` is called once with the state before the bots
  act. Each bot action then goes through `beforeAction` and `afterAction` like
  any other action. Last, the tick's `afterAction` runs.
- `setup` runs before the first `onReset`, so a plugin given to `createGame`
  can subscribe or keep a reference to the game in `setup`.
- A plugin added later with `use` does not get `onReset` for the current
  state; its first `onReset` is at the next `reset()`.
- An error thrown by a hook comes out of `dispatch`, `reset`, `use` or
  `createGame`.

### state.ext

`state.ext` is `Readonly<Record<string, unknown>>`: one entry per plugin
name, empty at the start. The engine copies it forward unchanged and never
reads it. Write to it by returning a new state with a new `ext`:

```ts
return { ...state, ext: { ...state.ext, "rally-counter": count + 1 } };
```

Values are `unknown`; cast or check them when reading. Keep them plain data so
states stay easy to compare and save. The README's
[rally counter](../../README.md#plugins) is a complete example.

### Example: a pause

Custom action types (`pause`, `resume`) and a cancelled tick. Because the tick
is cancelled before the bots act, Gus freezes too.

```ts
import { createGame, type Plugin } from "brick-cityball";

const pause: Plugin = {
  name: "pause",
  beforeAction(state, action) {
    if (state.ext["pause"] === true && action.type !== "resume") return null;
    return action;
  },
  afterAction(state, action) {
    if (action.type === "pause") return { ...state, ext: { ...state.ext, pause: true } };
    if (action.type === "resume") return { ...state, ext: { ...state.ext, pause: false } };
    return state;
  },
};

const game = createGame({ plugins: [pause] });
game.dispatch({ type: "serve", payload: { player: "you" } });
game.dispatch({ type: "pause" });
const frozen = game.getState();
game.dispatch({ type: "tick" });
game.getState() === frozen; // true: nothing moved, no listener was called
game.dispatch({ type: "resume" });
```

### Example: changing an action

`beforeAction` can rewrite any action, including the bots'. This one softens
Gus's swings:

```ts
const gentleGus: Plugin = {
  name: "gentle-gus",
  beforeAction(state, action) {
    if (action.type !== "swing") return action;
    const p = action.payload as { player: string; aim: number; power: number };
    if (p.player !== "gus") return action;
    return { ...action, payload: { ...p, power: Math.min(p.power, 0.6) } };
  },
};
```

`action.payload` is typed `unknown`, so check or cast it first, as above.

## botAction

```ts
function botAction(state: State, player: PlayerId): Action[]
```

What a bot player does this tick, as a pure function. Returns an empty list
for a person (`bot: null`) or an id that is not in the game. The game calls it
for every bot on every tick and dispatches the actions it returns; you only
need it yourself if you run your own loop with `applyAction`.

| Phase | Returned actions |
|-------|------------------|
| `"serve"` | `[serve]` if this bot is the server, otherwise `[]`. A bot serves on the first tick it can. |
| `"rally"` | A `move`, then a `swing` if [`canHit`](#canhit) is true. |
| `"point"`, `"over"` | `[]` |

It reads `state.seed` for Gus's choices but never changes it. The game moves
the seed on once per bot per tick, so Gus's next choice differs.

A `move` toward a spot points straight at it, at the bot's pace, and becomes
`dx: 0, dy: 0` once the bot is very close to it.

Because a bot returns no `move` outside a rally, it keeps its last direction
through the pause and the wait for a serve. See
[troubleshooting](../user/troubleshooting.md) for what that looks like.

```ts
botAction(state, "gus");
// [{ type: "move", payload: { player: "gus", dx: -0.6061, dy: -0.4417 } }]
```

## The bots: Gus and Lefty

Choose a bot with `bot: "gus"` or `bot: "lefty"` in a
[`PlayerSpec`](configuration-reference.md#players). Each has one comic flaw.

| | Gus (`"gus"`) | Lefty (`"lefty"`) |
|-|---------------|-------------------|
| **Chases** | The ball, always, even when it is not his turn. | The ball only when it is his turn. Otherwise he heads back to a home spot in the middle of the court, part-way back. |
| **Speed** | A little slower than full running speed. | Full running speed. |
| **Swings** | When he can hit. | When he can hit. |
| **Aim** | Random, somewhere between half-left and half-right. | The same strong left aim every time. |
| **Power** | Random, from middling to full. | The same medium power every time. |
| **Randomness** | Two values from `random`, using `state.seed`. | None. |

Both bots are deterministic: the same state gives the same actions.

## Related docs

- [Data model](data-model.md)
- [Configuration reference](configuration-reference.md)
- [Architecture](architecture.md)
- [User guide](../user/user-guide.md)
