import { describe, expect, it } from "vitest";
import { botAction } from "./bots.js";
import type { Action, State } from "./types.js";

const court = { width: 12, depth: 18, wallHeight: 10 };
function game(over: Partial<State> = {}): State {
  return {
    step: 0,
    court,
    ball: { x: 2, y: 4, z: 1, vx: 0, vy: 5, vz: 0 },
    players: [
      { id: "gus", name: "Gus", x: 8, y: 12, dx: 0, dy: 0, bot: "gus" },
      { id: "lefty", name: "Lefty", x: 4, y: 12, dx: 0, dy: 0, bot: "lefty" },
    ],
    phase: "rally",
    server: "gus",
    due: "lefty",
    wallSinceHit: true,
    floorBounces: 0,
    score: { gus: 0, lefty: 0 },
    lastPoint: null,
    pauseTicks: 0,
    seed: 7,
    ext: {},
    ...over,
  };
}
const ofType = (as: Action[], type: string) => as.find((a) => a.type === type) as { type: string; payload: Record<string, number> } | undefined;

describe("Gus", () => {
  it("chases the ball even when it is not his turn, a little slowly", () => {
    const move = ofType(botAction(game(), "gus"), "move")!;
    expect(move.payload.dx).toBeLessThan(0);
    expect(move.payload.dy).toBeLessThan(0);
    expect(move.payload.dx ** 2 + move.payload.dy ** 2).toBeCloseTo(0.5625, 6);
  });

  it("swings when he is due and in reach, with aim in [-0.5, 0.5] and power in [0.5, 1]", () => {
    const s = game({ due: "gus", ball: { x: 8.5, y: 11.5, z: 1, vx: 0, vy: 5, vz: 0 } });
    const swing = ofType(botAction(s, "gus"), "swing")!;
    expect(swing.payload.aim).toBeGreaterThanOrEqual(-0.5);
    expect(swing.payload.aim).toBeLessThanOrEqual(0.5);
    expect(swing.payload.power).toBeGreaterThanOrEqual(0.5);
    expect(swing.payload.power).toBeLessThanOrEqual(1);
  });
});

describe("Lefty", () => {
  it("chases the ball only when he is due, and otherwise heads back to the middle", () => {
    const chasing = ofType(botAction(game(), "lefty"), "move")!;
    expect(chasing.payload.dx).toBeLessThan(0);
    const waiting = ofType(botAction(game({ due: "gus", players: [game().players[0], { ...game().players[1], x: 1, y: 12 }] }), "lefty"), "move")!;
    expect(waiting.payload.dx).toBeGreaterThan(0);
  });

  it("always aims to his left", () => {
    const s = game({ ball: { x: 4.5, y: 11.5, z: 1, vx: 0, vy: 5, vz: 0 } });
    expect(ofType(botAction(s, "lefty"), "swing")!.payload.aim).toBe(-0.8);
  });
});

describe("both bots", () => {
  it("serve when they are the server and it is time to serve", () => {
    expect(botAction(game({ phase: "serve", server: "lefty" }), "lefty")).toContainEqual({ type: "serve", payload: { player: "lefty" } });
  });

  it("do not swing out of turn, out of reach or before the ball reaches the wall", () => {
    const near = { x: 8.5, y: 11.5, z: 1, vx: 0, vy: 5, vz: 0 };
    expect(ofType(botAction(game({ ball: near }), "gus"), "swing")).toBeUndefined();
    expect(ofType(botAction(game({ due: "gus" }), "gus"), "swing")).toBeUndefined();
    expect(ofType(botAction(game({ due: "gus", ball: near, wallSinceHit: false }), "gus"), "swing")).toBeUndefined();
  });

  it("give the same actions for the same state", () => {
    const s = game({ due: "gus", ball: { x: 8.5, y: 11.5, z: 1, vx: 0, vy: 5, vz: 0 } });
    expect(botAction(s, "gus")).toEqual(botAction(s, "gus"));
  });
});
