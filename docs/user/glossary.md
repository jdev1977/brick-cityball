# Glossary

**Audience:** anyone reading the Brick CityBall docs or code.
**Date:** 2026-11-29

Plain definitions of every term you will meet in Brick CityBall: the game's
own words (rally, due, two bounces), the engine's words (tick, action,
plugin, state), and the general programming ideas the docs rely on
(deterministic, pure, clamp). Terms in `code` are names you will see in the
package.

## Contents

- [Game terms](#game-terms)
- [Engine terms](#engine-terms)
- [Programming terms](#programming-terms)

## Game terms

**Aim** (`aim`): Where a swing sends the ball sideways, from -1 (fully left)
through 0 (straight at the wall) to 1 (fully right).

**Back line**: The line at the far end of the court from the wall. A first
bounce behind it is out.

**Bot**: A player the engine controls. There are two: Gus and Lefty.

**Brick**: The unit of distance. Court sizes, positions and reach are all in
bricks.

**Court** (`court`): The playing area: its width (between the side lines), its
depth (from the wall to the back line) and the height of the wall.

**Due** (`due`): The player who must hit the ball next.

**Floor bounce**: The ball touching the floor. Two in a row without a hit
(counting again from the wall) lose the point.

**Gus**: The bot who chases the ball everywhere, even when it is not his turn,
a little slowly, and hits with a random aim and power.

**Hitter**: The player who hit the ball last, the one who is not due.

**In / out**: Whether the ball stayed inside the lines. On a line is in.

**Lefty**: The bot who only chases when it is his turn, waits in the middle
otherwise, and always aims to his left.

**Lines**: The side lines, the back line, and the edges and top of the wall.
The ball's first bounce after a hit, and every touch of the wall, must be
inside them.

**Phase** (`phase`): Where the game is: waiting for a serve (`"serve"`), in a
rally (`"rally"`), in the short pause after a point (`"point"`), or finished
(`"over"`).

**Point**: One rally's result. The winner scores one and serves next.

**Points to win** (`pointsToWin`): How many points end the game. The first
player to reach it wins.

**Power** (`power`): How hard a swing hits the ball toward the wall, from 0
(slowest) to 1 (fastest).

**Rally**: The play from a serve until a point ends.

**Reach**: How close the ball must be for a player to hit it: across, in
depth, and in height.

**Reason** (`reason`): Why a point ended: `"two-bounces"` (the first rule) or
`"out"` (the second rule).

**Run-off**: The strip just outside the side lines and the back line where
players may still run.

**Serve** (`serve`): The shot that starts a rally. Only the server can make
it, from wherever they stand, straight at the wall.

**Server** (`server`): The player who starts the next rally: the first player
at the start, then the winner of each point.

**Side lines**: The lines on the left and right of the court.

**Swing** (`swing`): Trying to hit the ball. It only hits when it is your
turn, the ball has reached the wall, and it is within reach.

**Two bounces** (`"two-bounces"`): The first rule: the ball must be hit before
it bounces twice. One bounce on the way to the wall is fine.

**Wall**: The single wall at the front of the court. Every shot must reach it
between its edges and below its top.

## Engine terms

**Action** (`Action`): A message telling the game something happened: an
object with a `type` and, often, a `payload`.

**Built-in action** (`BuiltInAction`): One of the four actions the engine
understands by itself: `tick`, `move`, `swing` and `serve`.

**Ball event** (`BallEvent`): A note of something the ball touched during a
step (the floor or the wall) and where.

**Dispatch** (`dispatch`): Sending an action to the game to be applied.

**Ext** (`state.ext`): The part of the state where plugins keep their own data,
one entry per plugin name.

**Game object** (`Game`): What `createGame` returns: `getState`, `dispatch`,
`reset`, `use` and `subscribe`.

**Hook**: A function on a plugin that the game calls at a set moment:
`setup`, `beforeAction`, `afterAction` or `onReset`.

**Listener**: A function you give to `subscribe`. It is called with the new
state after every applied action and every reset.

**Move** (`move`): The action that sets which way a player runs, with `dx`
(across) and `dy` (toward or away from the wall), each from -1 to 1.

**Payload** (`payload`): The data that comes with an action, such as which
player and how hard.

**Plugin** (`Plugin`): An object with a name and hooks that adds rules, modes or
characters to a game.

**Release marker** (`RELEASE_MARKER`): A harmless value that identifies a
release. It does not change how the engine behaves.

**Reset** (`reset`): Putting the game back to its starting state.

**Seed** (`seed`): The number the bots' random choices start from. The same
seed gives the same choices.

**State** (`State`): Everything about the game at one moment: the court, the
ball, the players, the phase, the score and more.

**Step** (`step`, `DT`): One fixed slice of time. `DT` is its length;
`state.step` counts how many actions have been applied.

**Tick** (`tick`): The action that moves time on by one step.

## Programming terms

**Clamp**: To pull a value back into its allowed range, for example turning an
`aim` of 5 into 1.

**Deterministic**: Always giving the same result from the same starting point
and the same inputs.

**ES module**: The `import` / `export` style of JavaScript module. Brick
CityBall is published only in this style.

**Immutable**: Never changed after it is made. Every Brick CityBall state is a
new object; old ones are never changed.

**Pure function**: A function whose result depends only on its arguments and
that changes nothing outside itself.

**Seeded random generator**: A function that produces numbers that look random
but come from a seed, so the same seed always gives the same numbers.
