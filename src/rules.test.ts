import { describe, expect, it } from "vitest";
import { applyBallEvents, inside } from "./rules.js";
import type { State } from "./types.js";
import { POINT_PAUSE_TICKS, type BallEvent } from "./world.js";

const court = { width: 12, depth: 18, wallHeight: 10 };
/** A rally where "you" just hit, so Gus is due. */
function rally(over: Partial<State> = {}): State {
  return {
    step: 0,
    court,
    ball: { x: 6, y: 9, z: 1, vx: 0, vy: 0, vz: 0 },
    players: [
      { id: "you", name: "You", x: 4, y: 12, dx: 0, dy: 0, bot: null },
      { id: "gus", name: "Gus", x: 8, y: 12, dx: 0, dy: 0, bot: "gus" },
    ],
    phase: "rally",
    server: "you",
    due: "gus",
    wallSinceHit: false,
    floorBounces: 0,
    score: { you: 0, gus: 0 },
    lastPoint: null,
    pauseTicks: 0,
    seed: 1,
    ext: {},
    ...over,
  };
}
const floor = (x = 6, y = 9): BallEvent => ({ kind: "floor", x, y, z: 0 });
const wall = (x = 6, z = 2): BallEvent => ({ kind: "wall", x, y: 0, z });

describe("applyBallEvents: rule 1, it must not bounce twice", () => {
  it("one bounce on the way, then the wall, is fine", () => {
    const s = applyBallEvents(rally(), [floor(), wall()], 11);
    expect(s.phase).toBe("rally");
    expect(s.wallSinceHit).toBe(true);
    expect(s.floorBounces).toBe(0);
  });

  it("two bounces before the wall: the hitter loses, so the point goes to the player due", () => {
    const s = applyBallEvents(rally(), [floor(), floor()], 11);
    expect(s.lastPoint).toEqual({ winner: "gus", reason: "two-bounces" });
  });

  it("two bounces after the wall: the player due loses, so the point goes to the hitter", () => {
    const s = applyBallEvents(rally(), [wall(), floor(), floor()], 11);
    expect(s.lastPoint).toEqual({ winner: "you", reason: "two-bounces" });
  });
});

describe("applyBallEvents: rule 2, it must stay inside the lines", () => {
  it("a floor bounce outside the lines, before or after the wall, loses it for the hitter", () => {
    expect(applyBallEvents(rally(), [floor(-0.5, 9)], 11).lastPoint).toEqual({ winner: "gus", reason: "out" });
    expect(applyBallEvents(rally(), [wall(), floor(6, 18.5)], 11).lastPoint).toEqual({ winner: "gus", reason: "out" });
  });

  it("a wall touch wide of the edges or over the top is out", () => {
    for (const e of [wall(-0.1), wall(12.1), wall(6, 10.1)]) expect(applyBallEvents(rally(), [e], 11).lastPoint?.reason).toBe("out");
  });

  it("a ball exactly on a line, the wall's edge or its top is in", () => {
    for (const e of [floor(0, 9), floor(12, 9), floor(6, 18), wall(0), wall(12), wall(6, 10)])
      expect(applyBallEvents(rally(), [e], 11).lastPoint).toBeNull();
    expect(inside(court, 0, 18)).toBe(true);
    expect(inside(court, 12.0001, 9)).toBe(false);
  });
});

describe("applyBallEvents: the score", () => {
  it("a point pauses play, scores the winner, makes them the server and records why", () => {
    const s = applyBallEvents(rally(), [floor(), floor()], 11);
    expect(s.phase).toBe("point");
    expect(s.pauseTicks).toBe(POINT_PAUSE_TICKS);
    expect(s.score).toEqual({ you: 0, gus: 1 });
    expect(s.server).toBe("gus");
  });

  it("the point that reaches pointsToWin ends the game", () => {
    const s = applyBallEvents(rally({ score: { you: 10, gus: 3 } }), [wall(), floor(), floor()], 11);
    expect(s.phase).toBe("over");
    expect(s.score.you).toBe(11);
  });

  it("does nothing outside a rally, and ignores events after a point", () => {
    const serving = rally({ phase: "serve" });
    expect(applyBallEvents(serving, [floor(), floor()], 11)).toBe(serving);
    const s = applyBallEvents(rally(), [floor(), floor(), floor(), floor()], 11);
    expect(s.score).toEqual({ you: 0, gus: 1 });
  });
});

describe("applyBallEvents: a second bounce after the wall", () => {
  it("is the receiver's point wherever it lands: a deep ball they let go is not out", () => {
    expect(applyBallEvents(rally(), [wall(), floor(6, 12), floor(6, 22.8)], 11).lastPoint).toEqual({ winner: "you", reason: "two-bounces" });
  });

  it("still makes a first bounce outside the lines out", () => {
    expect(applyBallEvents(rally(), [wall(), floor(6, 18.5)], 11).lastPoint).toEqual({ winner: "gus", reason: "out" });
  });
});
