import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import * as pkg from "./index.js";

const root = join(import.meta.dirname, "..");

describe("what the package exports", () => {
  it("exports the game, its parts, and the release marker that matches package.json", () => {
    for (const name of ["createGame", "applyAction", "botAction", "canHit", "stepBall", "applyBallEvents", "random", "RELEASE_MARKER", "VERSION"])
      expect(pkg, name).toHaveProperty(name);
    const json = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as { releaseMarker: string; version: string };
    expect(pkg.RELEASE_MARKER).toBe(json.releaseMarker);
    expect(pkg.VERSION).toBe(json.version);
  });
});

describe("what npm ships", () => {
  it("leaves the test files out of the package", () => {
    const json = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as { files: string[] };
    expect(json.files).toContain("!src/**/*.test.ts");
  });
});
