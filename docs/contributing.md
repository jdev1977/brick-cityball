# Contributing: branches, commits and review

**Audience:** people sending changes to Brick CityBall.
**Date:** 2026-11-29

[CONTRIBUTING.md](../CONTRIBUTING.md) is the main guide: what kind of change
fits, the ground rules (deterministic, no dependencies, new state objects,
tests first, honest wording), how to set up and how to open a pull request.
This page only adds what it leaves out: how to name branches, how to write
commit messages, what a reviewer checks, how to run the tests in detail and
how to report a bug. The conventions are the ones the project's own history
already follows.

## Contents

- [Branch names](#branch-names)
- [Commit messages](#commit-messages)
- [Pull requests](#pull-requests)
- [Running the tests](#running-the-tests)
- [Code review](#code-review)
- [Reporting a bug](#reporting-a-bug)

## Branch names

Short, lower-case, words joined by hyphens, saying what the branch does:

```text
review-fixes
notice-wording
community-files
fix-deep-ball-bounce
lefty-home-on-small-courts
```

Branch from `main`. One topic per branch.

## Commit messages

- **Subject:** a short phrase in plain English, starting with a capital and
  with no full stop and no prefix such as `feat:`. Say what the change is,
  for example `The two rules and the score` or
  `Social card at 1280x640 with GitHub's safe area`.
- **Body** (when the change needs it): a blank line, then a short list of what
  changed and why, one point per line, starting with `- `.
- Keep each commit to one change that passes the tests on its own.

An example of the shape (not a real change):

```text
Lefty heads home on small courts

- His home spot was a fixed depth, so on a shallow court he waited behind
  the back line. It now stays inside the court.
- New test in bots.test.ts that failed before the change.
```

## Pull requests

- Open one against `main` and fill in the template (what changed and why, and
  how you checked it).
- Pull requests are merged with a merge commit (`Merge pull request #N from
  ...`), so keep the branch's own commits tidy.
- If the change alters behaviour, update the [README](../README.md) and the
  affected pages in these docs in the same pull request.

## Running the tests

```sh
npm ci              # once
npm test            # all tests, once
npx vitest          # watch mode while you work
npx vitest run src/rules.test.ts
npx tsc --noEmit    # the type check (Vitest does not check types)
npm run build       # check the build
```

More in the [setup guide](technical/setup-guide.md). The
[test data](qa/test-data.md) page has ready-made fixtures for new tests.

## Code review

A reviewer checks, in this order:

1. **The test.** There is a test that fails without the change and passes with
   it, beside the code it tests.
2. **The ground rules.** Still deterministic (no `Date`, `Math.random` or
   timers), no new dependencies, and every state still a new object.
3. **Scope.** The engine stays small. A new game feature is usually better as a
   plugin, and the reviewer may suggest that instead.
4. **Wording.** Comments, the README and these docs describe what the engine
   does, plainly, without claiming more than it does.
5. **Checks.** `npm test`, `npx tsc --noEmit` and `npm run build` pass.

Every change so far has reached `main` through a pull request; keep it that way,
even for small fixes.

## Reporting a bug

Open an issue and choose **Bug report**. Include:

- the version (`import { VERSION } from "brick-cityball"`);
- the options passed to `createGame`;
- the shortest list of actions that shows the problem (because the engine is
  deterministic, this reproduces it exactly);
- what you expected and what happened.

For a security problem, do not open an issue; follow
[SECURITY.md](../SECURITY.md).
