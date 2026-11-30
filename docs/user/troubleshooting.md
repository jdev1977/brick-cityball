# Troubleshooting

**Audience:** developers whose Brick CityBall game throws an error or does
something unexpected.
**Date:** 2026-11-29

This page lists every error message the engine can throw, and the most common
"it does nothing" and "it does something odd" behaviours, each with the
symptom, the likely cause and the steps to fix it. The messages are quoted
exactly from the source; values in them (such as `0` or `"nobody"`) are
whatever your code passed.

## Contents

- [Error messages](#error-messages)
  - [createGame: court.width must be a number above 0](#creategame-courtwidth-must-be-a-number-above-0)
  - [createGame: pointsToWin must be a whole number of 1 or more](#creategame-pointstowin-must-be-a-whole-number-of-1-or-more)
  - [createGame: players need different ids](#creategame-players-need-different-ids)
  - [use: a plugin named "..." is already added](#use-a-plugin-named--is-already-added)
  - [move: player "..." is not in this game](#move-player--is-not-in-this-game)
  - [move: dx must be a number](#move-dx-must-be-a-number)
  - [Cannot read properties of undefined](#cannot-read-properties-of-undefined)
  - [No "exports" main defined (ERR_PACKAGE_PATH_NOT_EXPORTED)](#no-exports-main-defined-err_package_path_not_exported)
- [Unexpected behaviour](#unexpected-behaviour)
  - [Swings do nothing](#swings-do-nothing)
  - [Serve does nothing](#serve-does-nothing)
  - [Nothing moves](#nothing-moves)
  - [The game runs too fast or too slow](#the-game-runs-too-fast-or-too-slow)
  - [The listener is called several times per tick](#the-listener-is-called-several-times-per-tick)
  - [A bot drifts away while you wait to serve](#a-bot-drifts-away-while-you-wait-to-serve)
  - [Two games with the same seed play differently](#two-games-with-the-same-seed-play-differently)
  - [A plugin's onReset did not run](#a-plugins-onreset-did-not-run)
  - [An action dispatched from afterAction is lost](#an-action-dispatched-from-afteraction-is-lost)
  - [The score passed pointsToWin](#the-score-passed-pointstowin)
- [Still stuck](#still-stuck)

## Error messages

### createGame: court.width must be a number above 0

```text
TypeError: createGame: court.width must be a number above 0, got 0.
```

The same message names `court.depth` or `court.wallHeight`.

- **Cause:** a court size is 0, negative, `NaN`, `Infinity`, or not a number
  (often a string from a form or URL).
- **Fix:**
  1. Find the `court` option you pass to `createGame`.
  2. Convert inputs with `Number(...)` and check they are above 0.
  3. Or leave the field out to use the default.

### createGame: pointsToWin must be a whole number of 1 or more

```text
TypeError: createGame: pointsToWin must be a whole number of 1 or more, got 2.5.
```

- **Cause:** `pointsToWin` is a fraction, 0, negative, `NaN` or `Infinity`.
- **Fix:** pass a whole number such as `7` or `11`, or leave it out for 11.

### createGame: players need different ids

```text
TypeError: createGame: players need different ids; both are "you".
```

- **Cause:** both entries in `players` have the same `id`.
- **Fix:** give each player its own `id`. The `name` can be anything,
  including the same for both.

### use: a plugin named "..." is already added

```text
Error: use: a plugin named "rally-counter" is already added.
```

- **Cause:** two plugins share a `name`, either in `createGame({ plugins })`
  or by calling `game.use()` with a plugin already added (often from a hot
  reload or a second `useEffect` run).
- **Fix:**
  1. Give each plugin a unique `name`.
  2. Add each plugin once per game. To start over, create a new game rather
     than adding plugins again.

### move: player "..." is not in this game

```text
TypeError: move: player "nobody" is not in this game.
```

The first word is the action: `move`, `swing` or `serve`.

- **Cause:** `payload.player` does not match either player's `id`. If it says
  `player "undefined"`, the payload or its `player` field is missing.
- **Fix:**
  1. Check the ids in `game.getState().players`.
  2. Make sure the action has a `payload` object with `player`.

### move: dx must be a number

```text
TypeError: move: dx must be a number, got NaN.
TypeError: swing: aim must be a number, got undefined.
```

- **Cause:** `dx`, `dy`, `aim` or `power` is missing, `NaN`, or not a number.
  `NaN` often comes from dividing by zero when normalising a direction.
- **Fix:**
  1. Send every field: `move` needs `dx` and `dy`; `swing` needs `aim` and
     `power`.
  2. Avoid dividing by zero: `const d = Math.hypot(dx, dy) || 1;`.
  3. Values out of range are fine; they are clamped.

A swing's payload is checked even when the swing would have missed, so this
can appear at moments when nothing seems to be happening.

### Cannot read properties of undefined

```text
TypeError: Cannot read properties of undefined (reading 'payload')
TypeError: Cannot read properties of undefined (reading 'step')
TypeError: Cannot read properties of undefined (reading 'id')
```

These are not the engine's own messages, but they have common causes:

- **`reading 'payload'`:** a plugin's `beforeAction` returned nothing. Return
  the action to keep it, or `null` to cancel it.
- **`reading 'step'`:** a plugin's `afterAction` or `onReset` returned nothing,
  so the game's state became `undefined`. Always return a state, the same one
  if nothing changed.
- **`reading 'id'` or `reading '0'` from `createGame`:** `players` does not
  have exactly two entries.

### No "exports" main defined (ERR_PACKAGE_PATH_NOT_EXPORTED)

```text
Error [ERR_PACKAGE_PATH_NOT_EXPORTED]: No "exports" main defined in .../node_modules/brick-cityball/package.json
```

- **Cause:** the package is ES modules only and exports no `require` entry,
  and it is being loaded with `require("brick-cityball")`.
- **Fix:** use `import`. In Node, name your file `.mjs` or set
  `"type": "module"` in your `package.json`. From CommonJS, use
  `const { createGame } = await import("brick-cityball");`.

## Unexpected behaviour

### Swings do nothing

- **Symptom:** you dispatch `swing` and the ball does not change.
- **Causes**, in order of likelihood:
  1. The ball has not touched the wall since the last hit.
  2. It is the other player's turn (`state.due`).
  3. The ball is out of reach: too far across, too far in depth, or too high.
  4. The phase is not `"rally"`.
- **Fix:** check `canHit(game.getState(), "you")` before swinging; show it to
  the player as a hint. Move closer with `move`.

### Serve does nothing

- **Causes:** you are not `state.server`, or the phase is not `"serve"` (just
  after a point it is `"point"` for a short pause).
- **Fix:** wait for `phase === "serve"`, and serve with the id in
  `state.server`.

### Nothing moves

- **Causes:**
  1. No ticks are being dispatched.
  2. A plugin cancels ticks (a pause).
  3. The phase is `"point"` (a pause between points) or `"over"`.
  4. For a player: no `move` was sent, or its `dx` and `dy` are 0.
- **Fix:** log `game.getState().phase` and `step` once a second; `step` should
  climb with every tick.

### The game runs too fast or too slow

- **Cause:** each tick is one fixed step designed for sixty a second. Ticking
  once per screen refresh runs fast on a high-refresh screen and slow when the
  tab is busy.
- **Fix:** accumulate elapsed time and dispatch one tick per `DT` seconds:

  ```ts
  import { DT } from "brick-cityball";
  let last = performance.now(), spare = 0;
  function frame(now: number) {
    spare += (now - last) / 1000;
    last = now;
    while (spare >= DT) { game.dispatch({ type: "tick" }); spare -= DT; }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  ```

### The listener is called several times per tick

- **Cause:** with bots playing, each bot action is applied as its own action,
  and listeners are called after each one, then after the tick.
- **Fix:** this is expected. Draw from `requestAnimationFrame` using
  `game.getState()` instead of drawing in the listener, or ignore calls until
  the tick's own.

### A bot drifts away while you wait to serve

- **Symptom:** after a point you won, while you wait to serve, Gus or Lefty
  keeps walking in one direction to the edge of where players may run.
- **Cause:** bots only send `move` during a rally. Between points and while
  waiting for a person's serve, a bot keeps the direction it had when the
  point ended, and players do move while waiting for a serve.
- **Fix:** serve sooner, or add a plugin that stops bots outside a rally:

  ```ts
  const stillBots: Plugin = {
    name: "still-bots",
    afterAction(state) {
      if (state.phase === "rally") return state;
      const players = state.players.map((p) => (p.bot ? { ...p, dx: 0, dy: 0 } : p)) as unknown as State["players"];
      return { ...state, players };
    },
  };
  ```

### Two games with the same seed play differently

- **Causes:** different options (players, court, plugins, `pointsToWin`), a
  different list of actions (including ticks), or a plugin that uses
  `Math.random`, `Date` or timers.
- **Fix:** record and replay every action you dispatch, in order, with the same
  options and plugins. Keep plugins pure.

### A plugin's onReset did not run

- **Cause:** the plugin was added with `game.use()` after the game was created.
  Its `onReset` runs from the next `reset()`.
- **Fix:** pass it in `createGame({ plugins })`, or call `game.reset()` after
  `use`.

### An action dispatched from afterAction is lost

- **Cause:** when an `afterAction` hook calls `game.dispatch`, the nested
  action runs, but then the outer action's result is stored over it.
- **Fix:** do not dispatch from `afterAction`. Change the state you return
  instead, or turn the action into another one in `beforeAction`.

### The score passed pointsToWin

- **Cause:** a plugin added points itself. The engine only checks
  `pointsToWin` when it scores a point.
- **Fix:** in the plugin, set `phase: "over"` when the score reaches your
  target.

## Still stuck

See [SUPPORT.md](../../SUPPORT.md) for where to ask, and
[edge-cases.md](../qa/edge-cases.md) for more unusual inputs.
