import { describe, expect, it } from "vitest";
import { random } from "./random.js";

describe("random", () => {
  it("gives the same value and next seed for the same seed", () => {
    expect(random(1)).toEqual(random(1));
  });

  it("keeps 1,000 chained values inside [0, 1)", () => {
    let seed = 1;
    for (let i = 0; i < 1000; i++) {
      const r = random(seed);
      expect(r.value).toBeGreaterThanOrEqual(0);
      expect(r.value).toBeLessThan(1);
      seed = r.seed;
    }
  });

  it("gives different values for different seeds", () => {
    expect(random(1).value).not.toBe(random(2).value);
  });
});
