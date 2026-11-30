# Getting started

**Audience:** developers trying Brick CityBall for the first time.
**Date:** 2026-11-29

In under ten minutes this page takes you from an empty folder to a complete
game of Brick CityBall running in Node: you install the package, write one
short script that plays you against the bot Gus with a simple automatic
controller, and see each point and the final score printed. Once that works
you know the whole loop (serve, move, swing, tick) and can swap the script's
controller for real keys and the printing for real drawing.

## Contents

- [1. Check Node](#1-check-node)
- [2. Make a project and install](#2-make-a-project-and-install)
- [3. Write the script](#3-write-the-script)
- [4. Run it](#4-run-it)
- [5. What just happened](#5-what-just-happened)
- [Next steps](#next-steps)

## 1. Check Node

```sh
node --version
```

Any current Node release works for using the package; it is plain ES2022
JavaScript with no dependencies. The script below uses ES modules (`import`).

## 2. Make a project and install

```sh
mkdir wall-game && cd wall-game
npm init -y
npm install brick-cityball
```

**Expect:** `npm` adds one package and no others, because Brick CityBall has
no dependencies.

## 3. Write the script

Save this as `play.mjs` (the `.mjs` ending tells Node it is an ES module):

```js
import { createGame, canHit } from "brick-cityball";

const game = createGame({ pointsToWin: 3 });

let lastScored = null;
for (let i = 0; i < 20_000 && game.getState().phase !== "over"; i++) {
  const s = game.getState();
  const you = s.players[0];

  // Serve when it is your turn to.
  if (s.phase === "serve" && s.server === "you") {
    game.dispatch({ type: "serve", payload: { player: "you" } });
  }

  // Run toward the ball, and swing when you can.
  if (s.phase === "rally") {
    const dx = s.ball.x - you.x;
    const dy = s.ball.y - you.y;
    const d = Math.hypot(dx, dy) || 1;
    game.dispatch({ type: "move", payload: { player: "you", dx: dx / d, dy: dy / d } });
    if (canHit(s, "you")) {
      game.dispatch({ type: "swing", payload: { player: "you", aim: 0.2, power: 0.7 } });
    }
  }

  game.dispatch({ type: "tick" });

  const p = game.getState().lastPoint;
  if (p && p !== lastScored) {
    lastScored = p;
    console.log(`Point to ${p.winner} (${p.reason}). Score:`, game.getState().score);
  }
}

console.log("Game over:", game.getState().phase, game.getState().score);
```

## 4. Run it

```sh
node play.mjs
```

**Expect** this output, exactly. The game is deterministic, so it is the same
on every machine and every run:

```text
Point to gus (two-bounces). Score: { you: 0, gus: 1 }
Point to you (two-bounces). Score: { you: 1, gus: 1 }
Point to you (two-bounces). Score: { you: 2, gus: 1 }
Point to you (two-bounces). Score: { you: 3, gus: 1 }
Game over: over { you: 3, gus: 1 }
```

If you see this, it worked. If you get an error instead, see
[troubleshooting](troubleshooting.md).

## 5. What just happened

- `createGame({ pointsToWin: 3 })` made a game of you against Gus, first to 3.
- Each loop is one moment of the game. Your "controls" ran toward the ball
  (`move`), hit it when the engine said you could (`canHit`, then `swing`), and
  served when it was your turn (`serve`).
- `tick` moved time on by one fixed step. On each tick Gus decided what to do
  by himself, then the ball moved and the two rules were applied: the ball
  must be hit before it bounces twice, and it must stay inside the lines.
- `lastPoint` told you who won each point and why.

In a real game you call `tick` about sixty times a second (for example from
`requestAnimationFrame`), send `move` and `swing` from the player's keys, and
draw the state in a listener from `game.subscribe`. The README's
[Use](../../README.md#use) section shows exactly that shape.

## Next steps

- [User guide](user-guide.md): every feature, by what you want to do.
- [Plugins](../technical/api-reference.md#plugins): add your own rules and
  modes.
- [FAQ](faq.md) and [glossary](glossary.md).
