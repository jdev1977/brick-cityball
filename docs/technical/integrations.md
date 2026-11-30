# Integrations

**Audience:** developers and reviewers checking what external services Brick
CityBall talks to.
**Date:** 2026-11-29

Brick CityBall integrates with no third-party service or external API. It
makes no network calls, sends and receives no data, and so has no
configuration, failure behaviour or rate limits to describe. This page exists
so that the answer is written down.

## What there is instead

- **npm** is where the package is published. That is a release step, not
  something the engine does at run time; see the
  [release process](deployment-guide.md).
- **GitHub** hosts the source, issues and pull requests; see
  [SUPPORT.md](../../SUPPORT.md).
- **Your game** is the only thing the engine works with. It hands you a state
  to draw and takes actions from your controls. Anything external (a server,
  analytics, saving) belongs in your game or in a plugin you write; see the
  [user guide](../user/user-guide.md).

## Related docs

- [Security](security.md)
- [Dependencies](dependencies.md)
