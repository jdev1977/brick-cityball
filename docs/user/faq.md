# FAQ

**Audience:** developers using Brick CityBall, and anyone deciding whether to.
**Date:** 2026-11-29

Answers to the questions people are most likely to have about Brick
CityBall, taken from the places in the code where its behaviour is easy to
misread: when a swing counts, why nothing moves, what the rules really are,
how bots and plugins interact, and what the engine does not do. The README
has a short [FAQ](../../README.md#faq) of its own about what the package is
for; this one goes into how it behaves.

## Contents

- [The rules](#the-rules)
- [Playing](#playing)
- [Bots](#bots)
- [Plugins](#plugins)
- [Drawing, timing and the package](#drawing-timing-and-the-package)

## The rules

**1. What are the rules, exactly?**
Two. The ball must be hit before it bounces twice, and it must stay inside the
lines. A bounce on the way to the wall is fine. See the README's
[rules](../../README.md#the-rules).

**2. Is a ball on the line in or out?**
In. That goes for the side lines, the back line, the wall's edges and the top
of the wall.

**3. Who loses the point on two bounces?**
It depends on whether the ball reached the wall. Two bounces before the wall:
the hitter loses. Two bounces after the wall: the player who had to hit it
loses.

**4. A deep ball bounced once inside, then a second time far behind the back line. Why is that not "out"?**
Only a shot's first bounce is judged by the lines. The second bounce is judged
by the first rule wherever it lands, so a ball you let go past you is your
point to lose, as `"two-bounces"`.

**5. Is there "win by two"?**
No. The first player to `pointsToWin` wins, even at 11 to 10.

**6. Are there side walls or a back wall?**
No, just the one wall at the front. A ball that flies off sideways keeps
going until it lands, and the rules judge that bounce: a first bounce outside
the lines is "out", a second bounce is "two-bounces".

## Playing

**7. Why does my swing do nothing?**
A swing only hits when all of these hold: it is a rally, it is your turn
(`state.due`), the ball has touched the wall since the last hit, and the ball
is within reach across, in depth and in height. Otherwise it is ignored
without an error. `canHit(state, "you")` tells you in advance.

**8. Why can't I hit the ball straight after serving?**
After any hit or serve, the next hit is the other player's, and only once the
ball has touched the wall.

**9. Why does my serve do nothing?**
Only the server can serve (`state.server`: the winner of the last point, or
the first player at the start), and only in the `"serve"` phase. Right after
a point there is a short pause, in the `"point"` phase, before you can.

**10. Why are the players not moving?**
Players move on ticks, only in the `"serve"` and `"rally"` phases, in the
direction their last `move` set. Check that you are dispatching ticks, and
that you sent a `move` with a non-zero `dx` or `dy`.

**11. Why does `step` go up when nothing happened?**
`step` counts every applied action, including ignored swings, unknown action
types and the bots' actions. Only an action a plugin cancels does not count.

**12. Can the server serve from anywhere?**
Yes. There is no service line; the serve is hit from wherever the server
stands, straight at the wall.

## Bots

**13. How do I choose a bot?**
Set `bot: "gus"` or `bot: "lefty"` on a player in `createGame({ players })`.
See the [configuration reference](../technical/configuration-reference.md#players).

**14. Is Gus random? Will he play the same every time?**
Gus makes small random choices, but from a seeded generator, so the same
`seed` and the same actions give the same Gus. Change `seed` for a different
game.

**15. Why did the bot keep running while I was getting ready to serve?**
A bot only sends `move` during a rally. Between points and while waiting for
your serve it keeps the last direction it had, so it can drift to the edge of
where players may run. Serve to start it chasing again. See
[troubleshooting](troubleshooting.md#a-bot-drifts-away-while-you-wait-to-serve).

**16. Do plugins see what the bots do?**
Yes. Every bot action goes through the same plugin hooks as yours, so a plugin
that changes or cancels swings changes or cancels the bots' swings too.

## Plugins

**17. Why does my plugin's `onReset` not run?**
If you added the plugin with `game.use()` after creating the game, its
`onReset` first runs on the next `game.reset()`. Pass it in
`createGame({ plugins })` to have it shape the first game.

**18. Why is `action.payload` typed `unknown`?**
Because any plugin can send any action type with any payload. Check its shape
or cast it before you use it.

**19. My plugin added a point, but the game did not end. Why?**
The engine checks `pointsToWin` only when it scores a point itself. If your
plugin changes the score, also set `phase: "over"` when your rule says the
game is won.

**20. Can I use `Math.random` in a plugin?**
You can, but the game stops being repeatable. Use the package's `random`
function with a seed kept in `state.ext` instead.

## Drawing, timing and the package

**21. Why is my listener called twice per tick?**
Each bot action is an action of its own, and your listener is called after
each. Against one bot in a rally, that is once for its move and once for the
tick.

**22. Why does the game run too fast on my screen?**
Each tick is a fixed step designed for sixty ticks a second. If you tick once
per screen refresh on a faster screen, the game speeds up. Tick from a
fixed-rate timer instead.

**23. Does it work with CommonJS (`require`)?**
The package is ES modules only. Use `import`, a dynamic `import()`, or a
bundler.

**24. Does it make network requests or store anything?**
No. See [security](../technical/security.md).

## Related docs

- [Troubleshooting](troubleshooting.md)
- [User guide](user-guide.md)
- [Glossary](glossary.md)
