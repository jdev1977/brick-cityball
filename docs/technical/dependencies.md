# Dependencies

**Audience:** developers adding Brick CityBall to a project, and anyone
reviewing what it brings with it.
**Date:** 2026-11-29

Brick CityBall has no runtime dependencies: installing it adds only its own
compiled code, its TypeScript source and its type declarations. Two
development dependencies, TypeScript and Vitest, are used to build and test it
and are never installed by people who use the package.

## Runtime dependencies

None. `package.json` has no `dependencies` or `peerDependencies`, and the
source imports nothing outside `src/`. The engine uses only built-in
JavaScript (`Math`, `Number`, `Set`, `Array`).

## Development dependencies

| Package | Range in `package.json` | Locked version | Licence | Used for |
|---------|------------------------|----------------|---------|----------|
| `typescript` | `^6.0.0` | 6.0.3 | Apache-2.0 | `npm run build` (compiles `src/` to `dist/` with declarations) and the type check `npx tsc --noEmit`. |
| `vitest` | `^5.0.0` | 5.1.2 | MIT | `npm test` (`vitest run`), for the `src/*.test.ts` files. |

Locked versions are from `package-lock.json` on 2026-11-29.

## Usage notes

- **Node version.** The engine itself needs only an ES2022 runtime. To work on
  it, use a Node version that the locked Vitest supports: Vitest 5.1.2 asks
  for Node 22.12 or later in the 22 line, or 24 and later. See the
  [setup guide](setup-guide.md).
- **ES modules only.** The package exports an `import` entry and no `require`
  entry. See [ADR-9](architecture-decisions.md#adr-9-no-runtime-dependencies-es-modules-only).
- **What is published.** The `files` field publishes `dist/`, `src/` without
  its test files, `README.md` and `LICENSE` (npm adds `package.json` itself).
  `docs/` is not published.

## Related docs

- [Architecture](architecture.md)
- [Setup guide](setup-guide.md)
- [Release process](deployment-guide.md)
