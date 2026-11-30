# User guide

**Audience:** developers building a game on Brick CityBall.
**Date:** 2026-11-29

This guide is organised by what you want to do: start a game, drive it from a
loop, take input, draw it, play against a bot, keep score, add your own rules,
pause, replay, and test. Each section says what the feature does, how to use
it, what the result looks like, and tips. For the full detail of every
function see the [API reference](../technical/api-reference.md); for a first
run, see [getting started](getting-started.md).

## Contents

- [Start a game](#start-a-game)
- [Run the game loop](#run-the-game-loop)
- [Turn input into actions](#turn-input-into-actions)
- [Draw the game](#draw-the-game)
- [Play against a bot, or watch two](#play-against-a-bot-or-watch-two)
- [Follow the score and the rules](#follow-the-score-and-the-rules)
- [Start again](#start-again)
- [Add your own rules and modes](#add-your-own-rules-and-modes)
- [Pause the game](#pause-the-game)
- [Move extra balls](#move-extra-balls)
- [Replay or test a game](#replay-or-test-a-game)
- [Related docs](#related-docs)

## Start a game

```ts
import { createGame } from "brick-cityball";

const game = createGame(); // you against Gus, first to 11
```

Pass options to change the court, the points to win, the players, the seed or
the plugins:

```ts
const game = createGame({
  court: { width: 14 },
  pointsToWin: 7,
  players: [{ id: "you", name: "You" }, { id: "lefty", name: "Lefty", bot: "lefty" }],
});
```

**What you get:** a game in the `"serve"` phase with the ball in the first
player's hand.

**Tips:**
- The first player in `players` serves first.
- Every option, with its default, is in the
  [configuration reference](../technical/configuration-reference.md).
- Bad options throw at once, with a message naming the option.

## Run the game loop

Time only moves when you dispatch a tick:

```ts
function frame() {
  game.dispatch({ type: "tick" });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
```

**What it does:** each tick moves time on by one fixed step (`DT`). Players
run, the ball flies and bounces, the rules are checked, the pause between
points counts down, and the bots act.

**Tips:**
- The engine is designed for sixty ticks a second. On a screen that refreshes
  faster, tick from a fixed-rate timer or count elapsed time and tick that
  many times, or the game runs fast.
- To slow the game for a tutorial, tick less often. The outcome of each shot
  does not change, only how fast it plays.

## Turn input into actions

```ts
// Arrow keys or a stick: each from -1 to 1.
game.dispatch({ type: "move", payload: { player: "you", dx: -1, dy: 0 } });

// A swing: aim from -1 (left) to 1 (right), power from 0 to 1.
game.dispatch({ type: "swing", payload: { player: "you", aim: 0.3, power: 0.8 } });

// Between points, when it is your serve.
game.dispatch({ type: "serve", payload: { player: "you" } });
```

**What they do:**
- `move` sets the direction a player runs in, from the next tick, until the
  next `move`. Send `dx: 0, dy: 0` to stop.
- `swing` hits the ball only if it is your turn, the ball has touched the wall
  since the last hit, and it is within reach. Otherwise nothing happens.
- `serve` starts a rally, if you are the server and play is waiting for a
  serve.

**Tips:**
- Values out of range are clamped, so an analogue stick that reports a little
  over 1 is fine.
- Use `canHit(game.getState(), "you")` to light up a "swing now" hint.
- `dy: -1` runs toward the wall; `dy: 1` runs back.

## Draw the game

```ts
game.subscribe((state) => {
  drawCourt(state.court);
  for (const p of state.players) drawPlayer(p.x, p.y, p.name);
  drawBall(state.ball.x, state.ball.y, state.ball.z);
  drawScore(state.score);
});
```

**What you get:** a listener called with the new state after every applied
action and every reset. Positions are in bricks: `x` across, `y` out from the
wall (the wall is at `y = 0`), `z` up. See the
[data model](../technical/data-model.md) for every field.

**Tips:**
- Listeners are not called when you subscribe. Draw `game.getState()` once
  yourself to show the first frame.
- With a bot playing, one tick can call your listener more than once. If you
  draw on every call, draw from `requestAnimationFrame` instead and read
  `game.getState()` there.
- `subscribe` returns a function that stops listening.

## Play against a bot, or watch two

```ts
createGame({ players: [{ id: "you", name: "You" }, { id: "gus", name: "Gus", bot: "gus" }] });
createGame({ players: [{ id: "you", name: "You" }, { id: "lefty", name: "Lefty", bot: "lefty" }] });
createGame({ players: [{ id: "gus", name: "Gus", bot: "gus" }, { id: "lefty", name: "Lefty", bot: "lefty" }] });
```

**What they do:**
- **Gus** chases the ball everywhere, even when it is not his turn, a little
  slowly, and hits with a random aim and power.
- **Lefty** only chases when it is his turn, waits in the middle otherwise,
  and always aims to his left.
- A bot serves by itself as soon as it is its serve.

**Tips:**
- Change `seed` for a different Gus; keep it for the same Gus every time.
- Two bots make a good "attract mode" for a title screen.
- Two people with no bot is fine too: give neither player a `bot`.

## Follow the score and the rules

The engine applies exactly two rules:

1. The ball must be hit before it bounces twice. A bounce before the wall is
   fine, and the count starts again at the wall.
2. The ball must stay inside the lines: its first bounce, and where it meets
   the wall. On a line is in.

The README's [rules](../../README.md#the-rules) section has the full wording.

```ts
const s = game.getState();
s.score;      // { you: 4, gus: 2 }
s.lastPoint;  // { winner: "you", reason: "two-bounces" } or { ..., reason: "out" }
s.phase;      // "serve", "rally", "point" or "over"
s.due;        // who must hit next
```

**Tips:**
- Watch for `phase` turning to `"point"` to show "Point to Gus!", and to
  `"over"` to show the winner.
- `lastPoint` keeps the last result until the next point, so compare it with
  the previous one (it is a new object for each point) rather than checking
  it is set.
- The winner of each point serves the next.

## Start again

```ts
game.reset();
```

**What it does:** puts the game back to its starting state from the same
options, runs every plugin's `onReset`, and calls your listeners once. Plugins
and listeners stay.

## Add your own rules and modes

Write a plugin: an object with a `name` and any of four hooks.

```ts
import { createGame, type Plugin } from "brick-cityball";

// Double points for a win by "out" in a "hot shots" mode.
const hotShots: Plugin = {
  name: "hot-shots",
  afterAction(state, action) {
    if (action.type !== "tick") return state;
    const before = (state.ext["hot-shots"] as object | null | undefined) ?? null;
    const p = state.lastPoint;
    if (!p || p === before || p.reason !== "out") return { ...state, ext: { ...state.ext, "hot-shots": p } };
    const score = { ...state.score, [p.winner]: state.score[p.winner]! + 1 };
    return { ...state, score, ext: { ...state.ext, "hot-shots": p } };
  },
};

const game = createGame({ plugins: [hotShots] });
```

**What the hooks do:**
- `beforeAction` sees every action first and can change it or cancel it.
- `afterAction` sees the new state and can change it, the score included.
- `onReset` sets up the starting state.
- `setup` runs once, when the plugin is added.

**Tips:**
- Keep your plugin's data in `state.ext` under its name.
- Any action type the engine does not know (for example `"power-up"`) is
  yours to give meaning to.
- Hooks must be pure. For randomness, use the package's `random` function
  with a seed kept in `state.ext`.
- An extra point added in `afterAction` does not end the game by itself: the
  engine only checks `pointsToWin` when it scores a point. Check it yourself
  and set `phase: "over"` if your mode needs that.
- The full rules for hooks are in the
  [API reference](../technical/api-reference.md#plugins).

## Pause the game

Cancel ticks in a plugin. Cancelling the tick stops the bots too. The
[pause example](../technical/api-reference.md#example-a-pause) is complete and
uses `pause` and `resume` actions.

Or simply stop calling `tick`.

## Move extra balls

`stepBall(ball, court, DT)` moves any ball the way the engine moves its own,
and tells you what it touched:

```ts
import { stepBall, DT } from "brick-cityball";

const { ball, events } = stepBall(extraBall, state.court, DT);
// events: [{ kind: "floor", x, y, z: 0 }] when it bounced
```

Keep extra balls in `state.ext` and step them in a plugin's `afterAction` on
each tick. Apply your own rules to their events.

## Replay or test a game

Because the same options and actions always give the same game, a replay is
just a list of actions:

```ts
const log: Action[] = [];
// record: push every action you dispatch (not the bots'; they replay themselves)
// replay:
const replay = createGame(sameOptions);
for (const a of log) replay.dispatch(a);
```

**Tips:**
- Record ticks as well as moves and swings, in order.
- Use the same plugins in the replay; they are part of the game.
- For tests without the game object, `applyAction(state, action)` is pure. See
  [test data](../qa/test-data.md).

## Related docs

- [Getting started](getting-started.md)
- [FAQ](faq.md)
- [Troubleshooting](troubleshooting.md)
- [Glossary](glossary.md)
- [API reference](../technical/api-reference.md)
