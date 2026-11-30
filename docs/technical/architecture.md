# Architecture

**Audience:** developers building a game on Brick CityBall, and contributors
changing the engine.
**Date:** 2026-11-29

Brick CityBall is a small, simplified wall-ball engine written as a handful of
pure TypeScript modules. A game is a single `State` object. Every change to it
goes through one path: an action is passed through the plugins' `beforeAction`
hooks, applied by the built-in rules in `applyAction`, passed through the
plugins' `afterAction` hooks, and then handed to listeners. The engine draws
nothing, reads no input, has no clock and makes no network calls, so the same
options and the same actions always produce the same game.

## Contents

- [The modules](#the-modules)
- [How the pieces fit](#how-the-pieces-fit)
- [Data flow: one action](#data-flow-one-action)
- [Data flow: one tick with bots](#data-flow-one-tick-with-bots)
- [Key design decisions](#key-design-decisions)
- [What the engine leaves to you](#what-the-engine-leaves-to-you)
- [Related docs](#related-docs)

## The modules

All source is in `src/`. The package entry point is `src/index.ts`, which only
re-exports from the other modules.

| Module | Responsibility | Depends on |
|--------|----------------|------------|
| `types.ts` | Every public type: `State`, `Ball`, `Player`, `Court`, `Action`, `BuiltInAction`, `Plugin`, `Game`, `GameOptions`, `PlayerSpec`, `Phase`, `PointReason`, `BotName`, `PlayerId`. No code. | nothing |
| `random.ts` | `random(seed)`: a small seeded generator that returns a value and the next seed. | nothing |
| `world.ts` | The world's fixed numbers (step length, gravity, bounce keep, reach, hit speeds and so on) and `stepBall`, which moves one ball for one step and reports what it touched. | `types.ts` |
| `rules.ts` | The two rules and the score: `inside` and `applyBallEvents`, which turn the events from `stepBall` into bounce counts, points and the end of the game. | `types.ts`, `world.ts` |
| `bots.ts` | `canHit` (whether a player may swing now) and `botAction` (what Gus or Lefty does this tick). | `types.ts`, `world.ts`, `random.ts` |
| `game.ts` | `applyAction` (the built-in actions `tick`, `move`, `swing`, `serve`) and `createGame` (plugins, listeners, bots, reset). | all of the above |
| `index.ts` | The public surface, plus `VERSION` and `RELEASE_MARKER`. | all of the above |

```mermaid
graph TD
  index[index.ts] --> game[game.ts]
  index --> bots[bots.ts]
  index --> rules[rules.ts]
  index --> world[world.ts]
  index --> random[random.ts]
  game --> bots
  game --> rules
  game --> world
  game --> random
  bots --> world
  bots --> random
  rules --> world
  world --> types[types.ts]
  rules --> types
  bots --> types
  game --> types
```

## How the pieces fit

There are two layers:

1. **The pure core.** `applyAction(state, action, pointsToWin)` takes a state
   and an action and returns a new state. It knows the four built-in actions
   and treats any other action type as "only the step counter moves on". On a
   `tick` during a rally it calls `stepBall` to move the ball and
   `applyBallEvents` to apply the rules to what happened. Nothing in this layer
   keeps state between calls.
2. **The game object.** `createGame(options)` holds the current state, the
   list of plugins and the set of listeners. It exposes `getState`,
   `dispatch`, `reset`, `use` and `subscribe`. On each `tick` it also asks
   every bot player for its actions and runs them through the same plugin
   hooks as a person's actions.

You can use the core on its own (for example in tests, replays or a server
that keeps its own state), or use the game object and never touch the core.
See the [API reference](api-reference.md) for every function.

## Data flow: one action

This is what happens when you call `game.dispatch(action)` with anything other
than `tick`, for example
`{ type: "swing", payload: { player: "you", aim: 0.3, power: 0.8 } }`.

```mermaid
flowchart LR
  A[dispatch action] --> B{each plugin's<br/>beforeAction,<br/>in order}
  B -- returns null --> X[cancelled:<br/>state unchanged,<br/>listeners not called]
  B -- returns an action --> C[applyAction:<br/>built-in rules]
  C --> D[each plugin's<br/>afterAction,<br/>in order]
  D --> E[new state stored]
  E --> F[every listener<br/>called with it]
```

- Each `beforeAction` hook receives the action returned by the hook before it,
  so plugins can change an action step by step. The first hook that returns
  `null` stops the chain and nothing is applied.
- Each `afterAction` hook receives the state returned by the hook before it.
- `dispatch` returns the state after all of this.

## Data flow: one tick with bots

A `tick` follows the same path, but bots act first.

```mermaid
sequenceDiagram
  participant You as Your code
  participant G as Game
  participant P as Plugins
  participant B as Bots
  participant R as applyAction
  You->>G: dispatch({ type: "tick" })
  G->>P: beforeAction(state, tick)
  alt a plugin returns null
    G-->>You: same state (bots do not act)
  else tick goes ahead
    loop each bot player, in player order
      G->>B: botAction(state, botId)
      B-->>G: actions (move, swing or serve)
      G->>P: each bot action through before / apply / after
      G->>G: move the seed on
    end
    G->>R: applyAction(state, tick)
    R-->>G: players moved, ball stepped, rules applied
    G->>P: afterAction(state, tick)
    G->>You: listeners called, new state returned
  end
```

Because the tick's own `beforeAction` runs first, a plugin that cancels ticks
(a pause, say) also stops the bots.

Each bot action is a full action of its own: it adds one to `state.step`, and
listeners are called after it. So in a game with a bot, one `tick` can call
your listeners more than once: once per bot action that was not cancelled,
then once for the tick itself.

## Key design decisions

These are explained in full, with their tradeoffs, in
[architecture-decisions.md](architecture-decisions.md). In short:

- **Pure functions and new objects.** Every state is a new object; nothing is
  changed in place. This makes undo, replay and comparison cheap, at the cost
  of some copying on every step.
- **A fixed step.** Every `tick` moves time on by the same fixed amount, no
  matter how often you call it. Your game decides how often to tick.
- **Deterministic randomness.** The only randomness is the seeded generator in
  `random.ts`, and its seed lives in the state.
- **Plugins instead of options.** The engine has very few options. New rules,
  modes and characters are meant to be plugins, using the four hooks and
  `state.ext`.
- **A deliberately small state.** `State` holds what the engine does and
  nothing else. Larger features are built around it, through plugins and
  `state.ext`, not squeezed into it.

## What the engine leaves to you

- Drawing: the state has positions in bricks; draw them however you like.
- Input: turn keys, touches or a gamepad into `move` and `swing` actions.
- Timing: call `dispatch({ type: "tick" })` as often as your game needs, for
  example from `requestAnimationFrame`.
- Sound, menus, saving and networking.

## Related docs

- [Data model](data-model.md): every field of the state.
- [Configuration reference](configuration-reference.md): `createGame` options
  and the world constants.
- [API reference](api-reference.md): every exported function and type.
- [Architecture decisions](architecture-decisions.md) and
  [dependencies](dependencies.md).
- The project [README](../../README.md) for install and a first example.
