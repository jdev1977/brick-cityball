# Use cases

**Audience:** testers and contributors writing or reviewing tests for Brick
CityBall.
**Date:** 2026-11-29

This page describes every primary flow of the Brick CityBall engine as a
testable use case: who starts it, the exact starting state, each step with
the engine's response, the other paths and the error paths, and the rules
that apply. The "actor" is always code: your game calling the package, or a
built-in bot acting on a tick. The expected results come from the source in
`src/` and the tests next to it. Test data for each case is in
[test-data.md](test-data.md); boundary values are in
[edge-cases.md](edge-cases.md).

## Contents

- [UC-1: Create a game](#uc-1-create-a-game)
- [UC-2: Serve](#uc-2-serve)
- [UC-3: Move a player](#uc-3-move-a-player)
- [UC-4: Swing at the ball](#uc-4-swing-at-the-ball)
- [UC-5: Score a point by two bounces](#uc-5-score-a-point-by-two-bounces)
- [UC-6: Score a point by out](#uc-6-score-a-point-by-out)
- [UC-7: Win the game](#uc-7-win-the-game)
- [UC-8: Reset the game](#uc-8-reset-the-game)
- [UC-9: Add a plugin](#uc-9-add-a-plugin)
- [UC-10: Cancel or change an action in a plugin](#uc-10-cancel-or-change-an-action-in-a-plugin)
- [UC-11: Play against a bot](#uc-11-play-against-a-bot)
- [UC-12: Listen for state changes](#uc-12-listen-for-state-changes)
- [UC-13: Handle a custom action type](#uc-13-handle-a-custom-action-type)
- [UC-14: Run the rules without a game object](#uc-14-run-the-rules-without-a-game-object)

## UC-1: Create a game

```
Use Case ID: UC-1
Name: Create a game
Actor(s): Game code
Preconditions: The package is installed and imported. No game exists.

Primary Success Path:
  1. Game code calls createGame() with no options.
     → A Game object is returned with getState, dispatch, reset, use and subscribe.
  2. Game code calls game.getState().
     → phase "serve", step 0, server "you", due "gus", score { you: 0, gus: 0 },
       lastPoint null, pauseTicks 0, seed 1, ext {}. Court width 12, depth 18,
       wallHeight 10. Players "you" (bot null) and "gus" (bot "gus") at their
       starting spots, dx and dy 0. The ball is still, in "you"'s hand.

Alternative Paths:
  1a. Options are given ({ court: { width: 14 }, pointsToWin: 7, seed: 42, players: [...] })
      → The state reflects them; court fields not given keep their defaults.
  1b. Plugins are given
      → Each plugin's setup runs in order, then the starting state goes
        through every onReset in order before createGame returns.

Exception / Error Paths:
  1c. court.width, depth or wallHeight is 0, negative, NaN, Infinity or not a number
      → TypeError "createGame: court.<field> must be a number above 0, got <value>."
  1d. pointsToWin is 0 or 2.5
      → TypeError "createGame: pointsToWin must be a whole number of 1 or more, got <value>."
  1e. Both players have id "a"
      → TypeError "createGame: players need different ids; both are "a"."
  1f. Two plugins named "x"
      → Error "use: a plugin named "x" is already added."

Postconditions: A game in phase "serve"; no listener has been called.
Business Rules: Exactly two players. The first player serves first.
  Options are validated once, at creation.
```

## UC-2: Serve

```
Use Case ID: UC-2
Name: Serve
Actor(s): Game code (for a person) or a bot on a tick
Preconditions: phase "serve"; the actor's player is state.server.

Primary Success Path:
  1. Game code dispatches { type: "serve", payload: { player: "you" } }.
     → phase "rally"; due becomes the other player ("gus"); wallSinceHit false;
       floorBounces 0; step +1. The ball starts from the server's spot just above
       the floor, moving straight toward the wall (vx 0, vy negative) and up.
  2. Game code dispatches ticks.
     → The ball travels to the wall. When it touches the wall inside the
       edges and below the top, wallSinceHit becomes true.

Alternative Paths:
  1a. The server is a bot
      → On the next tick the bot serves by itself; no serve action is needed.
  1b. A bounce on the way to the wall
      → Allowed: floorBounces becomes 1 and play goes on.

Exception / Error Paths:
  1c. The other player serves ("gus" when "you" is server)
      → Nothing changes except step +1. phase stays "serve".
  1d. Serve outside phase "serve" (in a rally, between points, after the game)
      → Nothing changes except step +1.
  1e. payload.player is "bob", or the payload is missing
      → TypeError "serve: player "bob" is not in this game." (or "undefined").
        State is unchanged; no listener called.

Postconditions: A rally is in progress with the receiver due.
Business Rules: Only the server can serve, only in phase "serve". Every serve
  has the same fixed power and no aim.
```

## UC-3: Move a player

```
Use Case ID: UC-3
Name: Move a player
Actor(s): Game code, or a bot on a tick
Preconditions: A game exists. Any phase.

Primary Success Path:
  1. Game code dispatches { type: "move", payload: { player: "you", dx: -1, dy: 0 } }.
     → That player's dx is -1 and dy 0; their x and y are unchanged; step +1.
  2. Game code dispatches a tick during phase "serve" or "rally".
     → The player moves left by one step's worth of running speed.
  3. Further ticks without a new move.
     → The player keeps moving the same way, until stopped at the limit a
       little past the side line.

Alternative Paths:
  1a. dx 0, dy 0
      → The player stops on the next tick.
  1b. dx -3, dy 0.5
      → Stored as dx -1, dy 0.5 (clamped).
  2a. The tick is in phase "point" or "over"
      → No player moves, though dx and dy are kept.

Exception / Error Paths:
  1c. dx is NaN or missing
      → TypeError "move: dx must be a number, got NaN." (or "undefined").
  1d. player "nobody"
      → TypeError "move: player "nobody" is not in this game."

Postconditions: The player's direction is stored and applies on every
  following tick of play.
Business Rules: dx and dy are each clamped to -1..1. Players never go past the
  wall (y below 0), and only a little past the side lines and back line.
```

## UC-4: Swing at the ball

```
Use Case ID: UC-4
Name: Swing at the ball
Actor(s): Game code, or a bot on a tick
Preconditions: phase "rally"; the player is due; wallSinceHit true; the ball
  is within reach across, in depth and in height.

Primary Success Path:
  1. Game code dispatches { type: "swing", payload: { player: "gus", aim: 0, power: 1 } }.
     → The ball keeps its position and gets a new velocity: toward the wall at
       the fastest hit speed (vy equals -HIT_SPEED_MAX), no sideways speed,
       and the fixed upward speed. due becomes "you"; wallSinceHit false;
       floorBounces 0; step +1.

Alternative Paths:
  1a. aim 0.3, power 0.8
      → vx is positive (to the right), vy between the slowest and fastest hit.
  1b. aim 5, power -1
      → Clamped to aim 1, power 0: vx equals HIT_SPREAD, vy equals -HIT_SPEED_MIN.

Exception / Error Paths:
  1c. Not the player's turn, ball not yet at the wall, ball out of reach,
      or phase not "rally"
      → Nothing changes except step +1. No error.
  1d. aim or power NaN
      → TypeError "swing: aim must be a number, got NaN." even when the swing
        would have missed.
  1e. player "nobody"
      → TypeError "swing: player "nobody" is not in this game."

Postconditions: The ball heads for the wall and the other player is due.
Business Rules: canHit decides. Reach is checked separately across and in
  depth (a square), plus a height limit. The ball must touch the wall between
  hits.
```

## UC-5: Score a point by two bounces

```
Use Case ID: UC-5
Name: Score a point by two bounces
Actor(s): The engine, on a tick
Preconditions: phase "rally"; "you" has just hit, so "gus" is due.

Primary Success Path:
  1. The ball touches the wall inside the lines, then bounces on the floor once.
     → wallSinceHit true; floorBounces 1.
  2. Nobody hits it, and it bounces again.
     → Point to "you" (the hitter): score.you +1; lastPoint
       { winner: "you", reason: "two-bounces" }; server "you"; phase "point";
       pauseTicks set to POINT_PAUSE_TICKS.
  3. Ticks pass.
     → Players stand still; pauseTicks counts down by one per tick. When it
       runs out, phase "serve", pauseTicks 0, and the ball waits still in the
       server's hand.

Alternative Paths:
  1a. The ball bounces twice before reaching the wall
      → Point to "gus" (the hitter loses), reason "two-bounces".
  2a. The second bounce after the wall lands far outside the lines
      → Still "two-bounces" and still the hitter's point: a deep ball the
        receiver lets go is not out.

Exception / Error Paths:
  2b. Several events in one step after the point
      → Only the first point counts; later events in the step are ignored.

Postconditions: The winner has one more point and serves next.
Business Rules: Rule 1: the ball must be hit before it bounces twice. The
  count starts again at the wall.
```

## UC-6: Score a point by out

```
Use Case ID: UC-6
Name: Score a point by out
Actor(s): The engine, on a tick
Preconditions: phase "rally"; "you" has just hit, so "gus" is due.

Primary Success Path:
  1. The ball's first bounce after the hit lands outside the side lines or
     behind the back line (before or after the wall).
     → Point to "gus": lastPoint { winner: "gus", reason: "out" }; phase "point".

Alternative Paths:
  1a. The ball meets the wall wide of either edge, or above its top
      → Point to "gus", reason "out".
  1b. The ball lands exactly on a line, or meets the wall exactly at its edge
      or top
      → In: play goes on.

Exception / Error Paths: none.

Postconditions: As in UC-5.
Business Rules: Rule 2: the ball must stay inside the lines. On a line is in.
  A second bounce is judged by rule 1, not by the lines.
```

## UC-7: Win the game

```
Use Case ID: UC-7
Name: Win the game
Actor(s): The engine, on a tick
Preconditions: phase "rally"; "you" has pointsToWin - 1 points (10 of 11).

Primary Success Path:
  1. "you" wins a point (UC-5 or UC-6).
     → score.you reaches pointsToWin; phase "over"; lastPoint records it.
  2. Ticks, moves, swings and serves are dispatched.
     → Nothing moves; step still goes up; move still stores dx and dy; serve
       and swing do nothing.

Alternative Paths:
  1a. pointsToWin 1
      → The first point ends the game.
  1b. Gus against Lefty, nobody touching the controls
      → The game reaches "over" by itself.

Exception / Error Paths: none.

Postconditions: phase "over" until reset().
Business Rules: First to pointsToWin wins; there is no "win by two".
```

## UC-8: Reset the game

```
Use Case ID: UC-8
Name: Reset the game
Actor(s): Game code
Preconditions: A game in any phase, possibly with plugins and listeners.

Primary Success Path:
  1. Game code calls game.reset().
     → The state equals a new game's starting state from the same options
       (step 0, seed back to the seed option), passed through each plugin's
       onReset in order. Every listener is called once. reset() returns it.

Alternative Paths:
  1a. Reset mid-rally or after "over"
      → Same result.
  1b. A plugin was added with use() after creation
      → Its onReset runs now, for the first time.

Exception / Error Paths:
  1c. An onReset hook throws
      → The error comes out of reset(); the state is not replaced.

Postconditions: A fresh game; plugins and listeners are kept.
Business Rules: The first game also starts from the onReset hooks.
```

## UC-9: Add a plugin

```
Use Case ID: UC-9
Name: Add a plugin
Actor(s): Game code
Preconditions: A game exists, or is being created.

Primary Success Path:
  1. Game code calls game.use(rallyCounter).
     → The plugin is added after the others; its setup(game) runs.
  2. Game code dispatches actions.
     → Its hooks run on every action, after the earlier plugins' hooks.

Alternative Paths:
  1a. The plugin is given in createGame({ plugins: [rallyCounter] })
      → As above, and its onReset also runs on the first state.

Exception / Error Paths:
  1b. A plugin with the same name is already added
      → Error "use: a plugin named "rally-counter" is already added."; the
        plugin list is unchanged.

Postconditions: The plugin runs on every later action.
Business Rules: Names are unique. Hooks run in the order plugins were added.
  A plugin's data lives in state.ext under its name.
```

## UC-10: Cancel or change an action in a plugin

```
Use Case ID: UC-10
Name: Cancel or change an action in a plugin
Actor(s): A plugin's beforeAction hook
Preconditions: A game with a plugin whose beforeAction returns null for
  "serve" ("no-serve").

Primary Success Path:
  1. Game code dispatches a serve.
     → beforeAction returns null: state unchanged, step unchanged, phase
       still "serve", no listener called.

Alternative Paths:
  1a. The hook returns a changed action (Gus's power capped)
      → The changed action is applied, and afterAction hooks receive it.
  1b. The hook cancels "tick"
      → The tick and all bot actions for it are skipped; the state is the same
        object as before.
  1c. The hook cancels "swing"
      → Bots cannot hit either, so a bot due to hit loses the point.

Exception / Error Paths:
  1d. The hook throws
      → The error comes out of dispatch; the state is unchanged.

Postconditions: Only the actions the plugins allow are applied.
Business Rules: The first null stops the chain; later beforeAction hooks are
  not called.
```

## UC-11: Play against a bot

```
Use Case ID: UC-11
Name: Play against a bot
Actor(s): A bot (Gus or Lefty), acting on each tick
Preconditions: createGame with a player whose bot is "gus" or "lefty".

Primary Success Path:
  1. Game code dispatches a tick in a rally.
     → Before the tick moves anything, each bot's actions are dispatched
       through the plugins: a move, and a swing if canHit is true. Then
       state.seed moves on once per bot. Then the tick is applied.
  2. Gus is not due.
     → Gus still moves toward the ball, a little slower than full speed.
  3. Lefty is not due.
     → Lefty moves toward his home spot in the middle; when due, he chases
       the ball at full speed and swings with the same left aim and power.

Alternative Paths:
  1a. The bot is the server in phase "serve"
      → It serves on that tick.
  1b. Both players are bots
      → The game plays itself to "over".

Exception / Error Paths:
  1c. A plugin cancels the tick
      → The bots do nothing.

Postconditions: Bot actions count in step and are seen by plugins and listeners.
Business Rules: Bots are pure and deterministic: the same state and seed give
  the same actions.
```

## UC-12: Listen for state changes

```
Use Case ID: UC-12
Name: Listen for state changes
Actor(s): Game code
Preconditions: A game exists.

Primary Success Path:
  1. Game code calls const stop = game.subscribe(draw).
     → draw is not called yet.
  2. Game code dispatches an action.
     → draw is called with the new state.
  3. Game code calls stop(), then dispatches again.
     → draw is not called.

Alternative Paths:
  2a. A tick in a rally against Gus
      → draw is called twice: after Gus's move and after the tick.
  2b. reset()
      → draw is called once.

Exception / Error Paths:
  2c. The action is cancelled by a plugin
      → draw is not called.
  2d. draw throws
      → The error comes out of dispatch, after the new state was stored.

Postconditions: The listener sees every applied action until stopped.
Business Rules: Subscribing the same function twice registers it once.
```

## UC-13: Handle a custom action type

```
Use Case ID: UC-13
Name: Handle a custom action type
Actor(s): Game code and a plugin
Preconditions: A game with a plugin that handles "pause" and "resume" in
  afterAction (see the API reference example).

Primary Success Path:
  1. Game code dispatches { type: "pause" }.
     → The engine changes only step; the plugin's afterAction sets
       ext.pause to true.
  2. Ticks are dispatched.
     → The plugin cancels them; nothing moves.
  3. Game code dispatches { type: "resume" }.
     → ext.pause false; ticks run again.

Alternative Paths:
  1a. No plugin handles the type
      → Only step changes.

Exception / Error Paths: none from the engine.

Postconditions: The plugin's own state is in ext.
Business Rules: Unknown action types are never an error.
```

## UC-14: Run the rules without a game object

```
Use Case ID: UC-14
Name: Run the rules without a game object
Actor(s): Test code or a replay tool
Preconditions: A State (for example from createGame().getState()).

Primary Success Path:
  1. Test code calls applyAction(state, { type: "serve", payload: { player: "you" } }).
     → A new state in phase "rally" is returned; the given state is unchanged.
  2. Test code calls applyAction(next, { type: "tick" }) repeatedly.
     → The ball moves and the rules apply, with pointsToWin defaulting to 11.

Alternative Paths:
  2a. A third argument, pointsToWin 3
      → The game ends at 3 points.

Exception / Error Paths:
  1a. Bad payload
      → The same TypeErrors as dispatch.

Postconditions: No plugins, bots or listeners have run.
Business Rules: applyAction, stepBall, applyBallEvents, canHit, botAction,
  inside and random are all pure.
```

## Related docs

- [Test matrix](test-matrix.md)
- [Edge cases](edge-cases.md)
- [Test data](test-data.md)
- [API reference](../technical/api-reference.md)
