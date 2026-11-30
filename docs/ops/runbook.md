# Release and maintenance runbook

**Audience:** maintainers of the Brick CityBall package.
**Date:** 2026-11-29

Brick CityBall is a library, not a running service: there is nothing to start,
stop, scale, migrate or clear. This runbook therefore covers the routine
tasks a maintainer actually does: checking the package is healthy, cutting a
release, handling a bad release, updating the development dependencies,
triaging issues, and handling a security report. Each procedure is a short
list of steps with the exact commands. The full release reasoning is in the
[release process](../technical/deployment-guide.md).

## Contents

- [Health check](#health-check)
- [Cut a release](#cut-a-release)
- [Handle a bad release](#handle-a-bad-release)
- [Update the development dependencies](#update-the-development-dependencies)
- [Triage a new issue](#triage-a-new-issue)
- [Review a pull request](#review-a-pull-request)
- [Handle a security report](#handle-a-security-report)
- [Not applicable to this package](#not-applicable-to-this-package)

## Health check

Run on `main` before any release, and whenever something seems off:

```sh
git switch main && git pull
npm ci
npm test
npx tsc --noEmit
npm run build
npm pack --dry-run
```

All five must succeed. In the `npm pack --dry-run` list, check there are no
`*.test.ts` files and nothing under `docs/`.

## Cut a release

1. Run the [health check](#health-check).
2. On a branch, set the new version in `package.json` and in `VERSION` in
   `src/index.ts`. They must match.
3. Update [the changelog](../user/changelog.md).
4. Open a pull request, get it reviewed, merge it.
5. From a clean `main`, stage and approve the release as in
   [Publish](../technical/deployment-guide.md#publish).
6. Tag it: `git tag v<version> && git push origin v<version>`.
7. Work through the
   [verification checklist](../technical/deployment-guide.md#after-publishing-verification-checklist).

## Handle a bad release

1. Confirm the problem with a failing test on `main`.
2. Deprecate the bad version so new installs warn:
   `npm deprecate brick-cityball@<bad> "<what is wrong>; use <fixed> or later."`
3. Fix it with a pull request (the test first, then the fix).
4. Release the fix as the next patch version.
5. Record both versions in the changelog.

Only unpublish when the release must disappear, within npm's unpublish
policy; see [rolling back](../technical/deployment-guide.md#rolling-back).

## Update the development dependencies

The package has no runtime dependencies, so updates only affect contributors.

1. `npm outdated` to see what is behind.
2. Update one at a time: `npm install -D vitest@latest` (or `typescript`).
3. Run the [health check](#health-check).
4. If Vitest's Node requirement changed, update the
   [setup guide](../technical/setup-guide.md#prerequisites) and
   [dependencies](../technical/dependencies.md).
5. Commit `package.json` and `package-lock.json` together in a pull request.

Never add a runtime dependency; the package has none on purpose.

## Triage a new issue

Issues come in through the templates in `.github/ISSUE_TEMPLATE/` (bug report,
feature request, question).

1. **Bug report:** reproduce it with a short script or a test. If it is real,
   label it and write the failing test.
2. **Feature request:** ask whether it can be a plugin. New game features
   usually belong in a plugin or in the requester's own game; see
   [CONTRIBUTING.md](../../CONTRIBUTING.md#what-fits).
3. **Question:** answer it, and if the docs did not cover it, add it to the
   [FAQ](../user/faq.md).
4. **Security problem raised in public:** thank the reporter, ask them to use
   private reporting, and hide or edit the details if needed.

## Review a pull request

Check the pull request template's boxes are true:

- [ ] A test that failed before the change now passes.
- [ ] `npm test` and `npx tsc --noEmit` pass.
- [ ] Still deterministic: no `Date`, `Math.random` or timers.
- [ ] No new dependencies.
- [ ] The README, and these docs, match the change.

Also check that every state is still a new object, and that the wording stays
honest about how small the engine is. More in
[contributing](../contributing.md).

## Handle a security report

1. Reports arrive privately through GitHub's **Report a vulnerability**
   ([SECURITY.md](../../SECURITY.md)).
2. Reply within a week.
3. Reproduce it in a private fork or a draft security advisory.
4. Fix it, release the fix, then publish the advisory with credit if the
   reporter wants it.
5. Deprecate affected versions.

## Not applicable to this package

Starting and stopping, scaling, database migrations and cache clearing do not
apply: the engine runs inside other people's games and holds no data of its
own. For the same reason there are no monitoring or incident-response guides;
see the [docs index](../README.md).
