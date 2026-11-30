# Brick CityBall documentation

**Audience:** everyone: people building a game on Brick CityBall, testers,
contributors and maintainers.
**Date:** 2026-11-29

This is the index of the Brick CityBall docs. Brick CityBall is a small,
typed, deterministic wall-ball game engine for JavaScript and TypeScript,
with plugin hooks and two bots, Gus and Lefty. It does a few things and does
them properly, and leaves the look, the controls and your own modes to you.
The project [README](../README.md) is the place to start for install and a
first example; these pages go further, and are grouped by who they are for.

## Contents

- [Start here](#start-here)
- [Using the engine](#using-the-engine)
- [Technical reference](#technical-reference)
- [Testing](#testing)
- [Maintaining](#maintaining)
- [Contributing](#contributing)
- [What is not here, and why](#what-is-not-here-and-why)

## Start here

1. `npm install brick-cityball`
2. Follow [getting started](user/getting-started.md): a full game in Node in
   under ten minutes.
3. Read the [user guide](user/user-guide.md) for each thing you want to do.
4. Add your own rules with [plugins](technical/api-reference.md#plugins).

## Using the engine

| Doc | What it covers |
|-----|----------------|
| [Getting started](user/getting-started.md) | Install, one script, a complete game, and what each part did. |
| [User guide](user/user-guide.md) | Every feature by goal: the loop, input, drawing, bots, score, plugins, pause, replays. |
| [FAQ](user/faq.md) | Over twenty answers about the rules, swings, serves, bots and plugins. |
| [Troubleshooting](user/troubleshooting.md) | Every error message, and the common "it does nothing" cases. |
| [Glossary](user/glossary.md) | Game, engine and programming terms in plain words. |
| [Changelog](user/changelog.md) | What changed in each version. |

## Technical reference

| Doc | What it covers |
|-----|----------------|
| [Architecture](technical/architecture.md) | The modules, how an action flows through plugins and rules, and how bots act on a tick. |
| [Architecture decisions](technical/architecture-decisions.md) | Why it is built this way, with the tradeoffs. |
| [API reference](technical/api-reference.md) | Every exported function, action, hook and bot. |
| [Data model](technical/data-model.md) | Every field of the state, with an example. |
| [Configuration reference](technical/configuration-reference.md) | `createGame` options and the world constants. |
| [Dependencies](technical/dependencies.md) | None at run time; the two development tools. |
| [Setup guide](technical/setup-guide.md) | Working on the engine itself: install, test, type check, build. |
| [Release process](technical/deployment-guide.md) | Publishing to npm, verifying, rolling back. |
| [Security](technical/security.md) | The engine's small surface, input handling and plugin trust. |
| [Integrations](technical/integrations.md) | There are none; this page says so. |

## Testing

| Doc | What it covers |
|-----|----------------|
| [Use cases](qa/use-cases.md) | Fourteen use cases, from creating a game to running the rules on their own. |
| [Test matrix](qa/test-matrix.md) | Each feature against each type of test, and where it is covered. |
| [Edge cases](qa/edge-cases.md) | Boundaries and unusual inputs, with what the engine does. |
| [Test data](qa/test-data.md) | Fixtures, actions and expected values for each use case. |

## Maintaining

| Doc | What it covers |
|-----|----------------|
| [Runbook](ops/runbook.md) | Health check, releases, bad releases, dependency updates, triage, security reports. |
| [Onboarding](onboarding.md) | For new contributors: context, what to read first, first tasks. |

## Contributing

- [CONTRIBUTING.md](../CONTRIBUTING.md): what fits, the ground rules, set-up
  and pull requests.
- [docs/contributing.md](contributing.md): branch names, commit style and the
  review process.
- [CODE_OF_CONDUCT.md](../CODE_OF_CONDUCT.md), [SUPPORT.md](../SUPPORT.md) and
  [SECURITY.md](../SECURITY.md).

## What is not here, and why

Brick CityBall is a library with no server, database, configuration files,
users or network access, so some usual docs do not apply:

- **Monitoring and incident response** are left out: there is no running
  service to watch or to fail. Problems with a release are handled in the
  [runbook](ops/runbook.md#handle-a-bad-release).
- **Deployment** is the npm [release process](technical/deployment-guide.md).
- **Integrations** is a one-paragraph [page](technical/integrations.md) saying
  there are none.
- **Security** covers the engine's real surface and points to
  [SECURITY.md](../SECURITY.md) for reporting.

The `docs/` folder is not part of the npm package; it lives on GitHub only.
