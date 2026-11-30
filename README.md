# Brick CityBall

This is Brick CityBall, a simplified model written for people building their own product. It is not the same model more advanced games use, but it is a starter kit that gets you on your way.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/jdev1977/brick-cityball/main/docs/images/banner-dark.svg">
  <img src="https://raw.githubusercontent.com/jdev1977/brick-cityball/main/docs/images/banner-light.svg" alt="Brick CityBall: a small, deterministic wall-ball game engine with plugin hooks.">
</picture>

**Brick CityBall is a small, typed, deterministic wall-ball game engine for
JavaScript and TypeScript, with plugin hooks for building your own game: one
wall, one ball, two rules, and bots to play against.** It does a few things
and does them properly: same actions in, same state out, every time. It has
no dependencies and draws nothing, so you choose how your game looks.
Published by Jason Carter.

<!-- Your voice goes here, after the notice: a line or two about why the
simple model is fun to build on. Real stories only; nothing invented. -->

![A game built on Brick CityBall: the Brick CityBall kit, with a red brick wall at the far end of a pale court, a player in dark blue and the bot Gus in purple, and the teal ball in the air near the wall.](https://raw.githubusercontent.com/jdev1977/brick-cityball/main/docs/images/screenshot-classic.png)

*Built on it: the [Brick CityBall kit](https://github.com/jdev1977/brick-cityball-kit), a 3D game drawn with a plain canvas.*

## Install

```sh
npm install brick-cityball
```

## Use

```ts
import { createGame } from "brick-cityball";

const game = createGame(); // you against Gus, first to 11
game.subscribe((state) => draw(state)); // draw it however you like: canvas, 3D, text

game.dispatch({ type: "serve", payload: { player: "you" } });

// 60 times a second:
game.dispatch({ type: "tick" });

// From your controls:
game.dispatch({ type: "move", payload: { player: "you", dx: -1, dy: 0 } });
game.dispatch({ type: "swing", payload: { player: "you", aim: 0.3, power: 0.8 } });
```

The package is the game's engine only. It draws nothing and reads no input:
that part is yours.

## The rules

1. **The ball must not bounce twice.** One bounce on the way to the wall is
   fine. Two bounces before it reaches the wall, and the hitter loses the
   point. After the wall, the next player must hit it in the air or after one
   bounce, or they lose the point.
2. **It must stay inside the lines.** Every bounce must land inside the side
   lines and the back line, and the ball must meet the wall between its
   edges and below its top. If not, the hitter loses the point. On a line
   is in.

Players take turns. The winner of each point serves next, and the first to
`pointsToWin` (default 11) wins.

<details>
<summary><strong>Actions: every built-in action and its payload</strong></summary>

| Action | Payload | What it does |
|--------|---------|--------------|
| `tick` | none | Moves everything one step (1/60 of a second) and applies the rules. Bots act here too. |
| `move` | `{ player, dx, dy }`, each from -1 to 1 | Sets which way that player is running. |
| `swing` | `{ player, aim, power }`, aim from -1 (left) to 1 (right), power from 0 to 1 | Hits the ball toward the wall, if it is that player's turn, the ball has reached the wall, and it is within reach. Otherwise nothing happens. |
| `serve` | `{ player }` | Starts a rally, from the server, between points. |
| anything else | anything | Only the step moves on; plugins give it meaning. |


</details>

<details>
<summary><strong>How it behaves: units, physics, listeners, reset and types</strong></summary>

- **The world is 3D**, in bricks: x across, y out from the wall (the wall is
  at y = 0), z up. The court is 12 wide and 18 deep, and the wall is 10
  high; change it with `createGame({ court: { width, depth, wallHeight } })`.
- **Simple physics**: gravity, a floor bounce that keeps half the ball's
  upward speed, a wall bounce that keeps three-quarters of its speed away
  from the wall, and no spin. The numbers are exported (`GRAVITY`, `FLOOR_KEEP`, `WALL_KEEP`…).
- **Deterministic**: the same options and actions give the same game. Bots
  use a seeded generator (`seed` option, default 1).
- **Every state is a new object.** The engine never changes a state in place.
- **Listeners** are not called when you subscribe, only after each action
  and each reset. `subscribe` returns a function that stops listening.
- **`reset()`** goes back to the start and runs every `onReset` hook. The
  first game starts from them too.
- **Bad input**: out-of-range numbers are clamped; `NaN` or an unknown player
  throws a `TypeError` that says which field. Bad `createGame` options (two
  players with the same id, a `pointsToWin` below 1, a court size that is
  not a number above 0) throw a `TypeError` that names the option.
- **Between points and after the game** players stand still, and before each
  serve the ball waits in the server's hand.
- **`action.payload` is `unknown`.** Check its shape, or cast it, before you
  use it in a plugin.
- **`stepBall(ball, court, dt)`** is the function that moves the ball. Use
  it to move extra balls of your own.


</details>

## Plugins

Plugins are how you grow it. Every hook is optional and pure:

| Hook | When | Returns |
|------|------|---------|
| `setup(game)` | once, when the plugin is added | nothing |
| `beforeAction(state, action)` | before each action, the bots' included | the action to apply, or `null` to cancel it |
| `afterAction(state, action)` | after each action | the state to keep |
| `onReset(state)` | after each reset | the starting state |

Hooks run in the order the plugins were added. A plugin keeps its own data in
`state.ext`, under its own name:

```ts
import { createGame, type Plugin } from "brick-cityball";

// Count the rallies played.
const rallyCounter: Plugin = {
  name: "rally-counter",
  afterAction(state, action) {
    if (action.type !== "serve" || state.phase !== "rally") return state;
    const count = (state.ext["rally-counter"] as number | undefined) ?? 0;
    return { ...state, ext: { ...state.ext, "rally-counter": count + 1 } };
  },
};

const game = createGame({ plugins: [rallyCounter] });
```

## Bots

- **Gus** chases the ball everywhere, even when it is not his turn, and he is
  a little slow getting there.
- **Lefty** only chases when it is his turn, and always aims to his left.

Play against one with `players: [{ id: "you", name: "You" }, { id: "lefty", name: "Lefty", bot: "lefty" }]`,
or let them play each other.

## Make it yours

Brick CityBall keeps its model small: it does a few things, and does them
properly. Everything else is yours to invent. Add your own rules, modes and
characters with plugins: the hooks above are the way in, and any action type
the engine does not know is yours to give meaning to.

## Want something running now?

Start from the kit, a small demo built on this package: https://github.com/jdev1977/brick-cityball-kit

## FAQ

**What can I build with it?**
Any wall-ball game you can think of: the engine runs the court, the ball,
the two rules, the score and the bots, and you add the look, the controls
and your own modes through plugins. The
[Brick CityBall kit](https://github.com/jdev1977/brick-cityball-kit) is a
complete example.

**Does it need a game engine or a 3D library?**
No. It has no dependencies, and it draws nothing. Draw the state however you
like: a plain canvas, SVG, text, or anything else.

**How do I change the rules?**
With a plugin. `beforeAction` can change or cancel any action, and
`afterAction` can change the state that follows, including the score.
Plugins keep their own data in `state.ext`.

**Is it deterministic?**
Yes. There is no clock and no `Math.random`: the same options and actions
always give the same game, which makes it easy to test and to replay.

**Can I use it in my own game?**
Yes. It is MIT licensed. Give your game its own name, art and sound.

## Release marker

Each release carries a harmless marker, `brick-cityball-0.1.0-699635c5`, exported as
`RELEASE_MARKER`. It changes nothing about how the engine behaves.

## Licence

MIT. See `LICENSE`.
