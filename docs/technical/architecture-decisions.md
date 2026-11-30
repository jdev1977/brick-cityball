# Architecture decisions

**Audience:** contributors, and developers deciding whether Brick CityBall
fits their game.
**Date:** 2026-11-29

These records explain the main choices behind Brick CityBall, in the usual
Context / Decision / Consequences form. They are inferred from the code, the
package manifest and the project's ground rules in
[CONTRIBUTING.md](../../CONTRIBUTING.md); where a reason is not written down in
the code, the record says what the code does and the tradeoff that follows
from it.

## Contents

- [ADR-1: Pure functions, new state objects](#adr-1-pure-functions-new-state-objects)
- [ADR-2: A fixed time step driven by `tick`](#adr-2-a-fixed-time-step-driven-by-tick)
- [ADR-3: A seeded generator whose seed lives in the state](#adr-3-a-seeded-generator-whose-seed-lives-in-the-state)
- [ADR-4: Plugins with four hooks, and `state.ext`](#adr-4-plugins-with-four-hooks-and-stateext)
- [ADR-5: Bot actions go through the plugin hooks](#adr-5-bot-actions-go-through-the-plugin-hooks)
- [ADR-6: A deliberately small state](#adr-6-a-deliberately-small-state)
- [ADR-7: Two rules only](#adr-7-two-rules-only)
- [ADR-8: Clamp what is out of range, throw on what is wrong](#adr-8-clamp-what-is-out-of-range-throw-on-what-is-wrong)
- [ADR-9: No runtime dependencies, ES modules only](#adr-9-no-runtime-dependencies-es-modules-only)
- [ADR-10: The world constants are exported](#adr-10-the-world-constants-are-exported)

## ADR-1: Pure functions, new state objects

**Context.** A game engine that games, tests and replays all build on needs
to be easy to reason about.

**Decision.** `applyAction`, `stepBall`, `applyBallEvents`, `botAction`,
`canHit`, `inside` and `random` are pure: they read their arguments and return
new values. Every state is a new object; the engine never changes one in place.
Every field in `State` is `readonly` in the types.

**Consequences.**
- Keeping old states is safe, so undo, replay and "compare before and after"
  are simple.
- Each action copies the state's top level and anything it changes, which is
  cheap at this size but is work a mutable engine would not do.
- Plugins must follow the same rule: return a new state from `afterAction` and
  `onReset` rather than editing the one they were given.

## ADR-2: A fixed time step driven by `tick`

**Context.** Physics that depends on how long a frame took gives different
results on different machines.

**Decision.** Time only moves on when you dispatch `{ type: "tick" }`, and each
tick moves it on by the same fixed step (`DT`). There is no clock inside the
engine.

**Consequences.**
- The same actions give the same game on any machine.
- Your game decides how often to tick. Ticking more or less often than the
  step intends makes the game run faster or slower; it does not change its
  outcome.
- Smooth drawing between ticks, if you want it, is yours to add.

## ADR-3: A seeded generator whose seed lives in the state

**Context.** The bots need small random choices, but `Math.random` would make
games impossible to repeat.

**Decision.** `random(seed)` returns a value and the next seed. The seed is part
of `State` (`state.seed`), set by the `seed` option. `botAction` reads the seed
but never changes it; the game moves it on after each bot's turn.

**Consequences.**
- The same `seed` and actions always give the same game, bots included.
- Plugins that want randomness can use the same `random` function, keep their
  own seed in `state.ext`, and stay deterministic.

## ADR-4: Plugins with four hooks, and `state.ext`

**Context.** People building on the engine want their own rules, modes and
characters without forking it.

**Decision.** A plugin is an object with a unique `name` and up to four
optional hooks: `setup`, `beforeAction`, `afterAction` and `onReset`. Hooks run
in the order plugins were added. Plugin data lives in `state.ext`, keyed by
plugin name. Action types the engine does not know are passed through
untouched, so plugins can give them meaning.

**Consequences.**
- Most new features need no engine change.
- Two plugins with the same name are refused, which keeps `state.ext` keys
  apart.
- Plugin order matters, and a plugin can see and change what earlier plugins
  did.
- `action.payload` is typed `unknown`, so plugins must check its shape.

## ADR-5: Bot actions go through the plugin hooks

**Context.** If bots changed the state directly, a plugin that changes how
people play (a slower swing, say) would not apply to them.

**Decision.** On every tick, each bot's actions are dispatched through the same
`beforeAction` / `applyAction` / `afterAction` path as a person's, before the
tick itself.

**Consequences.**
- Plugins treat bots and people the same.
- Cancelling the tick in `beforeAction` stops the bots too, which is how a
  pause works.
- Listeners can be called several times during one tick (see
  [architecture.md](architecture.md#data-flow-one-tick-with-bots)).

## ADR-6: A deliberately small state

**Context.** It is tempting to grow the state with every feature anyone might
want.

**Decision.** `State` holds only what the engine itself does. New rules,
modes and characters keep their own data under `state.ext` instead of adding
fields to the type.

**Consequences.**
- The engine stays small enough to read in one sitting.
- Bigger features belong in plugins (`state.ext`) or in your own game around
  the engine.

## ADR-7: Two rules only

**Context.** A wall-ball game can have many rules; each one adds code and edge
cases.

**Decision.** The engine enforces exactly two rules: the ball must be hit
before it bounces twice, and it must stay inside the lines. A bounce before the
ball reaches the wall is fine. Everything else, such as who serves next and
when the game ends, follows simply from points.

**Consequences.**
- The rules fit in one short module (`src/rules.ts`).
- Any further rule is a plugin.

## ADR-8: Clamp what is out of range, throw on what is wrong

**Context.** Input from controls is often slightly out of range; input from a
bug is often not a number at all.

**Decision.** Numbers in an action that are out of range (`dx`, `dy`, `aim`,
`power`) are clamped to their range. A value that is not a number, or is `NaN`,
and a player id that is not in the game, throw a `TypeError` that names the
field. Bad `createGame` options throw a `TypeError` that names the option.

**Consequences.**
- Analogue sticks and rounding never break a game.
- Real mistakes fail loudly and early. See
  [troubleshooting](../user/troubleshooting.md) for every message.

## ADR-9: No runtime dependencies, ES modules only

**Context.** An engine with dependencies brings their size, updates and
security notices into every game built on it.

**Decision.** The package has no runtime dependencies. It is published as ES
modules (`"type": "module"`, an `import` export only) with type declarations,
and is marked `sideEffects: false`.

**Consequences.**
- Nothing to audit beyond the engine itself; see
  [dependencies.md](dependencies.md).
- Bundlers can drop unused exports.
- CommonJS projects must use `import()` or a bundler; there is no `require`
  entry.

## ADR-10: The world constants are exported

**Context.** People want to know, and sometimes reuse, the numbers the engine
moves by.

**Decision.** The constants in `src/world.ts` (`DT`, `GRAVITY`, `FLOOR_KEEP`,
`WALL_KEEP`, `REACH`, `REACH_HEIGHT`, `RUN_OFF`, `PLAYER_SPEED`, `HIT_SPEED_MIN`,
`HIT_SPEED_MAX`, `HIT_SPREAD`, `HIT_LIFT`, `POINT_PAUSE_TICKS`) are exported
read-only values.

**Consequences.**
- Your drawing and your own extra balls can use the same numbers as the
  engine.
- Changing them means changing the engine (a fork); they are not options.
  Only the court size, the points to win, the players and the seed are options
  (see [configuration-reference.md](configuration-reference.md)).
