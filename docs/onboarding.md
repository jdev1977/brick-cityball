# Onboarding

**Audience:** new contributors and maintainers joining Brick CityBall.
**Date:** 2026-11-29

Welcome. Brick CityBall is a small, simplified wall-ball engine of about
six hundred and fifty lines of TypeScript, plus tests, so you can read all of it in an afternoon.
This page gives you the context in a few paragraphs, a reading order for the
code and the docs, who looks after what, and some good first tasks, several
of them real gaps found while these docs were written.

## Contents

- [The project in brief](#the-project-in-brief)
- [Get running in fifteen minutes](#get-running-in-fifteen-minutes)
- [Read these first](#read-these-first)
- [Who owns what](#who-owns-what)
- [Things that surprise people](#things-that-surprise-people)
- [Suggested first tasks](#suggested-first-tasks)
- [Related docs](#related-docs)

## The project in brief

- **What it is:** an npm package that runs a wall-ball game: one wall, one
  ball, two players, two rules (hit it before it bounces twice; keep it inside
  the lines), a score, and two bots, Gus and Lefty. It draws nothing and reads
  no input; the games built on it do that.
- **Who uses it:** developers making their own game, who add the look, the
  controls and their own modes through plugins. The
  [Brick CityBall kit](https://github.com/jdev1977/brick-cityball-kit) is a
  complete example.
- **What matters most:** determinism (same actions, same game), purity (every
  state a new object), no dependencies, and honest wording about how small the
  engine is. These are the ground rules in
  [CONTRIBUTING.md](../CONTRIBUTING.md).
- **Where it is:** version 0.1.2 is on npm and in the source. See the
  [changelog](user/changelog.md).

## Get running in fifteen minutes

```sh
git clone https://github.com/jdev1977/brick-cityball.git
cd brick-cityball
npm ci
npm test
npx tsc --noEmit
```

Then run the [getting started](user/getting-started.md) script against your
working copy (see
[try your change in a game](technical/setup-guide.md#try-your-change-in-a-game))
to watch a whole game play out.

## Read these first

In this order; each builds on the last.

1. [`README.md`](../README.md): what the package promises users.
2. `src/types.ts`: the whole state and every public type. Short, and
   everything else is written around it.
3. `src/world.ts`: the constants and `stepBall`, the physics in one function.
4. `src/rules.ts`: the two rules, in one function.
5. `src/bots.ts`: `canHit`, Gus and Lefty.
6. `src/game.ts`: `applyAction` and `createGame`, where plugins, bots and
   listeners meet. Read [architecture](technical/architecture.md) alongside it.
7. The tests beside each file, which double as examples.

Then skim the [API reference](technical/api-reference.md) and
[edge cases](qa/edge-cases.md).

## Who owns what

| Area | Looked after by |
|------|-----------------|
| The engine (`src/`), releases to npm, and the npm package | The repository owner, who publishes and approves every release. |
| Reviews and merges | The repository owner. |
| Security reports | The repository owner, through GitHub's private reporting ([SECURITY.md](../SECURITY.md)). |
| Docs in `docs/` | Whoever changes the behaviour they describe, in the same pull request. |
| The kit and other games built on it | Their own repositories. |

## Things that surprise people

- One tick can call listeners several times when bots play: each bot action is
  an action of its own.
- `step` counts actions, not ticks.
- A swing only works after the ball has touched the wall, and only for the
  player who is due.
- A plugin added with `use` after creation does not get `onReset` until the
  next `reset()`.
- A second bounce far behind the back line is "two-bounces", never "out".

## Suggested first tasks

Each is small, needs a test first, and touches one file.

1. **Bots drift while waiting for a person's serve.** A bot sends no `move`
   outside a rally, so it keeps its last direction and walks to the edge of
   where players may run while you wait to serve
   ([troubleshooting](user/troubleshooting.md#a-bot-drifts-away-while-you-wait-to-serve)).
   Have `botAction` send a stop, or have bots stand still outside a rally.
2. **Lefty's home spot on small courts.** His home spot's depth is fixed, not
   scaled to the court, so on a shallow court he waits behind the back line.
3. **Starting spots on small courts.** The players' starting spots are fixed
   too, so on a very small court they start outside the lines.
4. **Clearer errors for the wrong number of players.** From plain JavaScript,
   one or three players fail with a generic `TypeError` rather than a message
   naming `players`.
5. **Docs:** add a question you had to the [FAQ](user/faq.md).

## Related docs

- [Docs index](README.md)
- [Contributing](contributing.md)
- [Setup guide](technical/setup-guide.md)
- [Runbook](ops/runbook.md)
