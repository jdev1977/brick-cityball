# Contributing to Brick CityBall

Brick CityBall is a small, deterministic wall-ball game engine, and
contributions that keep it small, honest and easy to read are welcome.

## What fits

- **Fixes**: a rule that misfires, a bug in the bounce, a plugin hook that
  does not behave as the README says.
- **Clarity**: better names, comments, README sections and examples.
- **Hooks and helpers** that let people build more in their own plugins,
  without growing the engine itself.

New game features usually belong in a plugin or in your own game, not in the
engine. If you are not sure, open an issue first and ask.

## Ground rules

- **Deterministic.** No `Date`, no `Math.random`, no timers. The same options
  and actions must always give the same game.
- **No dependencies.** The package has none, and stays that way.
- **Every state is a new object.** Never change a state in place.
- **Tests first.** Every change comes with a test that failed before it.
- **Honest wording.** Describe what the engine does; never call it standard,
  official or realistic.

## Set up

```sh
npm install
npm test          # the tests
npx tsc --noEmit  # the type check
npm run build     # the build in dist/
```

## Pull requests

1. Fork the repo and make a branch for your change.
2. Write the failing test, then the change, then run `npm test`.
3. Fill in the pull request template: what changed, why, and how you checked.

By contributing you agree that your work is released under the
[MIT licence](LICENSE) and that you follow the [code of conduct](CODE_OF_CONDUCT.md).
