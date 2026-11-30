import { describe, expect, it } from "vitest";
import type { Ball, Court } from "./types.js";
import { DT, FLOOR_KEEP, GRAVITY, WALL_KEEP, stepBall } from "./world.js";

const court: Court = { width: 12, depth: 18, wallHeight: 10 };
const ball = (b: Partial<Ball>): Ball => ({ x: 6, y: 9, z: 5, vx: 0, vy: 0, vz: 0, ...b });

describe("stepBall", () => {
  it("pulls a ball at rest down by gravity", () => {
    const r = stepBall(ball({}), court, DT);
    expect(r.ball.vz).toBeCloseTo(-GRAVITY * DT, 10);
    expect(r.events).toEqual([]);
  });

  it("bounces off the floor, keeping FLOOR_KEEP of the vertical speed, and reports it", () => {
    const r = stepBall(ball({ z: 0.01, vz: -10 }), court, DT);
    const falling = 10 + GRAVITY * DT;
    expect(r.ball.vz).toBeCloseTo(falling * FLOOR_KEEP, 10);
    expect(r.ball.z).toBeGreaterThanOrEqual(0);
    expect(r.events).toEqual([{ kind: "floor", x: r.ball.x, y: r.ball.y, z: 0 }]);
  });

  it("bounces off the wall, keeping WALL_KEEP of the depth speed, and reports it", () => {
    const r = stepBall(ball({ y: 0.1, vy: -20 }), court, DT);
    expect(r.ball.vy).toBeCloseTo(20 * WALL_KEEP, 10);
    expect(r.ball.y).toBeGreaterThanOrEqual(0);
    expect(r.events.filter((e) => e.kind === "wall")).toHaveLength(1);
  });

  it("still bounces a ball fast enough to pass through the wall in one step", () => {
    const r = stepBall(ball({ y: 1, vy: -10000 }), court, DT);
    expect(r.events.some((e) => e.kind === "wall")).toBe(true);
    expect(r.ball.y).toBeGreaterThanOrEqual(0);
  });

  it("has no spin: sideways speed only changes when the ball touches something", () => {
    const r = stepBall(ball({ vx: 3, vy: 2 }), court, DT);
    expect(r.ball.vx).toBe(3);
    expect(r.ball.x).toBeCloseTo(6 + 3 * DT, 10);
  });
});

describe("stepBall: where a bounce happens", () => {
  it("reports the spot where the ball crossed the floor, not where the step ended", () => {
    const r = stepBall(ball({ y: 17.9, z: 0.05, vy: 12, vz: -6 }), court, DT);
    const f = r.events.find((e) => e.kind === "floor")!;
    expect(f.y).toBeCloseTo(17.9 + 12 * DT * (0.05 / ((6 + GRAVITY * DT) * DT)), 6);
    expect(f.y).toBeLessThan(18);
  });

  it("lists the bounces in the order they happened within a step", () => {
    const r = stepBall(ball({ y: 0.1, z: 0.02, vy: -12, vz: -6 }), court, DT);
    expect(r.events.map((e) => e.kind)).toEqual(["floor", "wall"]);
  });
});
