# Release process

**Audience:** maintainers publishing a new version of Brick CityBall to npm.
**Date:** 2026-11-29

Brick CityBall is not deployed as a service; it is released as an npm
package. This guide covers the whole release: what the build produces, the
one difference between a working copy and a published package, the steps to
publish a version through npm's staged publishing (where a staged version is
approved on npmjs.com before it goes live), how to undo a bad release, and a
checklist to run after publishing. The day-to-day version of these steps is
in the [runbook](../ops/runbook.md).

## Contents

- [What gets built](#what-gets-built)
- [Environments](#environments)
- [Before a release](#before-a-release)
- [Publish](#publish)
- [After publishing: verification checklist](#after-publishing-verification-checklist)
- [Rolling back](#rolling-back)
- [Related docs](#related-docs)

## What gets built

- `npm run build` runs `tsc -p tsconfig.json`, turning `src/*.ts` (not the
  tests) into `dist/*.js` and `dist/*.d.ts`.
- `prepublishOnly` runs the build automatically before every publish, so a
  stale `dist/` is never published.
- The `files` field in `package.json` decides what is in the package:
  `dist/`, the TypeScript source in `src/` without its test files,
  `README.md` and `LICENSE`. npm adds `package.json` itself. `docs/`,
  `.github/` and the community files other than the README are not
  published.

Check the exact list at any time with:

```sh
npm pack --dry-run
```

## Environments

There is one environment: the npm registry. There is no staging server and no
production configuration. The differences between a working copy and a
published package are only:

| | Working copy | Published package |
|-|--------------|-------------------|
| `dist/` | Built on demand, git-ignored | Always freshly built |
| Test files | Present | Left out |
| `docs/` | Present | Left out |

The README is shown on both GitHub and npmjs.com. Its images use full
`raw.githubusercontent.com` addresses so they show on npm too; keep new images
that way.

## Before a release

1. Make sure `main` is up to date and every pull request for the release is
   merged.
2. Run the checks:

   ```sh
   npm ci
   npm test
   npx tsc --noEmit
   npm run build
   ```

3. Choose the version (semantic versioning: a patch for fixes and wording, a
   minor for new hooks or exports, a major for anything that changes existing
   behaviour). While the version is below 1.0, treat a minor as possibly
   breaking and say so in the changelog.
4. Set the version in **both** places, which must stay in step:
   - `package.json` → `"version"`
   - `src/index.ts` → `export const VERSION`
5. Add the version to the [changelog](../user/changelog.md), moving entries
   out of "Unreleased".
6. Leave the release marker as it is. Its comment in `src/index.ts` asks for it
   to stay.
7. Check the package contents with `npm pack --dry-run`: no test files, no
   `docs/`.
8. Merge the version change to `main` through a pull request.

## Publish

Brick CityBall is published with npm's staged publishing: the version is first
uploaded as a staged release, and only goes live once a maintainer approves it
on npmjs.com, with two-factor confirmation.

1. Sign in to npm on the command line (`npm login`) as a maintainer of the
   package.
2. From a clean checkout of `main`, stage the release:

   ```sh
   npx -y npm@latest stage publish
   ```

   `prepublishOnly` builds `dist/` first. Running it through `npx -y npm@latest`
   uses the newest npm, because older npm releases have no `stage` command.
   The release is staged, not live, until it is approved.
3. On npmjs.com, open the package's staged release, check its version and
   files, and approve it under **Staged Packages**. The approval asks for your
   passkey or second factor.
4. Tag the release in git so the history matches the registry:

   ```sh
   git tag v0.1.2
   git push origin v0.1.2
   ```

   (The repository has no tags yet; starting them makes future changelogs
   simpler.)

## After publishing: verification checklist

- [ ] `npm view brick-cityball version` shows the new version.
- [ ] The npm page shows the README with its images.
- [ ] In a new empty folder, `npm install brick-cityball` adds exactly one
      package.
- [ ] The [getting started](../user/getting-started.md) script runs and
      prints the expected output.
- [ ] `import { VERSION } from "brick-cityball"` gives the new version.
- [ ] TypeScript sees the types: hovering `createGame` in an editor shows its
      options.
- [ ] The git tag is pushed and the changelog on `main` lists the version.

## Rolling back

npm does not let a version number be reused, and unpublishing is limited, so
the usual way back is forward:

1. **Deprecate** the bad version, so installs warn:

   ```sh
   npm deprecate brick-cityball@0.1.1 "Broken serve; use 0.1.2 or later."
   ```

2. **Publish a fix** as the next patch version (or re-publish the previous
   code under a new patch number), following the steps above.
3. **Unpublish** only if the release must disappear (for example, it contains
   something that should never have been published). npm allows this only
   under its unpublish policy, mainly within the first days after
   publishing; check the policy on npmjs.com first.
4. Note what happened in the changelog under the fixed version.

## Related docs

- [Runbook](../ops/runbook.md)
- [Setup guide](setup-guide.md)
- [Changelog](../user/changelog.md)
