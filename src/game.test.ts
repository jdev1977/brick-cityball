import { describe, expect, it } from "vitest";
import { applyAction, createGame } from "./game.js";
import type { GameOptions, Plugin, State } from "./types.js";

const tick = { type: "tick" } as const;
function run(options: GameOptions, ticks: number) {
  const g = createGame(options);
  for (let i = 0; i < ticks; i++) {
    if (i === 10) g.dispatch({ type: "serve", payload: { player: "you" } });
    if (i % 7 === 0) g.dispatch({ type: "move", payload: { player: "you", dx: i % 2 ? 1 : -1, dy: 0 } });
    g.dispatch(tick);
  }
  return g.getState();
}
/** A rally state where Gus is due, the ball has reached the wall, and it sits in Gus's reach. */
function gusToHit(): State {
  const g = createGame({ players: [{ id: "you", name: "You" }, { id: "gus", name: "Gus" }] });
  const s = g.getState();
  return { ...s, phase: "rally", due: "gus", wallSinceHit: true, ball: { x: 8, y: 12, z: 1, vx: 0, vy: 0, vz: 0 } };
}

describe("createGame", () => {
  it("is deterministic: same options and actions, same state", () => {
    expect(run({ seed: 3 }, 2000)).toEqual(run({ seed: 3 }, 2000));
  });

  it("starts a rally on serve, and Gus is due once the ball reaches the wall", () => {
    const g = createGame();
    g.dispatch({ type: "serve", payload: { player: "you" } });
    expect(g.getState().phase).toBe("rally");
    expect(g.getState().due).toBe("gus");
    for (let i = 0; i < 120 && !g.getState().wallSinceHit && g.getState().phase === "rally"; i++) g.dispatch(tick);
    expect(g.getState().wallSinceHit).toBe(true);
  });

  it("finishes a game between two bots", () => {
    const g = createGame({ players: [{ id: "gus", name: "Gus", bot: "gus" }, { id: "lefty", name: "Lefty", bot: "lefty" }], seed: 1 });
    for (let i = 0; i < 200_000 && g.getState().phase !== "over"; i++) g.dispatch(tick);
    expect(g.getState().phase).toBe("over");
  });
});

describe("applyAction: swings", () => {
  it("hits when the player may: the ball heads for the wall and the other player is due", () => {
    const s = applyAction(gusToHit(), { type: "swing", payload: { player: "gus", aim: 0, power: 1 } }, 11);
    expect(s.ball.vy).toBe(-24);
    expect(s.due).toBe("you");
    expect(s.wallSinceHit).toBe(false);
  });

  it("does nothing but count the step for a swing at the wrong moment", () => {
    const base = gusToHit();
    const swing = (player: string) => ({ type: "swing", payload: { player, aim: 0, power: 1 } });
    for (const s of [
      base,
      { ...base, ball: { ...base.ball, x: 0 } },
      { ...base, wallSinceHit: false },
      { ...base, phase: "serve" as const },
      { ...base, phase: "over" as const },
    ]) {
      const who = s === base ? "you" : "gus";
      expect(applyAction(s, swing(who), 11)).toEqual({ ...s, step: s.step + 1 });
    }
  });

  it("clamps aim and power, and refuses NaN and unknown players by name", () => {
    expect(applyAction(gusToHit(), { type: "swing", payload: { player: "gus", aim: 5, power: -1 } }, 11).ball).toMatchObject({ vx: 6, vy: -10 });
    expect(() => applyAction(gusToHit(), { type: "swing", payload: { player: "gus", aim: Number.NaN, power: 1 } }, 11)).toThrow(/aim/);
    expect(() => applyAction(gusToHit(), { type: "swing", payload: { player: "nobody", aim: 0, power: 1 } }, 11)).toThrow(/player/);
  });
});

describe("plugins", () => {
  it("can cancel an action, and no listener is called", () => {
    const g = createGame({ plugins: [{ name: "no-serve", beforeAction: (_s, a) => (a.type === "serve" ? null : a) }] });
    let calls = 0;
    g.subscribe(() => calls++);
    g.dispatch({ type: "serve", payload: { player: "you" } });
    expect(g.getState().phase).toBe("serve");
    expect(calls).toBe(0);
  });

  it("can keep their own data in ext, and run in the order they were added", () => {
    const order: string[] = [];
    const mk = (name: string): Plugin => ({ name, afterAction: (s) => (order.push(name), { ...s, ext: { ...s.ext, test: name } }) });
    const g = createGame({ plugins: [mk("a"), mk("b")] });
    g.dispatch({ type: "anything" });
    expect(order).toEqual(["a", "b"]);
    expect(g.getState().ext.test).toBe("b");
  });

  it("see the bots' actions too: a plugin that cancels swings stops Gus", () => {
    const g = createGame({ plugins: [{ name: "no-swings", beforeAction: (_s, a) => (a.type === "swing" ? null : a) }] });
    g.dispatch({ type: "serve", payload: { player: "you" } });
    for (let i = 0; i < 600 && g.getState().phase === "rally"; i++) g.dispatch(tick);
    expect(g.getState().lastPoint?.winner).toBe("you");
  });

  it("refuses two plugins with the same name", () => {
    expect(() => createGame({ plugins: [{ name: "x" }, { name: "x" }] })).toThrow(/x/);
  });
});

describe("reset and subscribe", () => {
  it("reset gives the starting state, mid-rally or after the game is over, and calls the listeners", () => {
    const onReset = (s: State): State => ({ ...s, ext: { reset: true } });
    const g = createGame({ seed: 5, plugins: [{ name: "r", onReset }] });
    const fresh = onReset(createGame({ seed: 5 }).getState());
    g.dispatch({ type: "serve", payload: { player: "you" } });
    for (let i = 0; i < 30; i++) g.dispatch(tick);
    let calls = 0;
    g.subscribe(() => calls++);
    expect(g.reset()).toEqual(fresh);
    expect(calls).toBe(1);
  });

  it("subscribe returns a function that stops listening", () => {
    const g = createGame();
    let calls = 0;
    const stop = g.subscribe(() => calls++);
    g.dispatch(tick);
    stop();
    g.dispatch(tick);
    expect(calls).toBeGreaterThan(0);
    const after = calls;
    g.dispatch(tick);
    expect(calls).toBe(after);
  });
});

describe("the README's plugin example", () => {
  it("counts the rallies played", () => {
    const rallyCounter: Plugin = {
      name: "rally-counter",
      afterAction(state, action) {
        if (action.type !== "serve" || state.phase !== "rally") return state;
        const count = (state.ext["rally-counter"] as number | undefined) ?? 0;
        return { ...state, ext: { ...state.ext, "rally-counter": count + 1 } };
      },
    };
    const g = createGame({ players: [{ id: "gus", name: "Gus", bot: "gus" }, { id: "lefty", name: "Lefty", bot: "lefty" }], plugins: [rallyCounter] });
    for (let i = 0; i < 200_000 && g.getState().phase !== "over"; i++) g.dispatch({ type: "tick" });
    const s = g.getState();
    expect(s.ext["rally-counter"]).toBe(Object.values(s.score).reduce((a, b) => a + b, 0));
  });
});

describe("plugins and the bots", () => {
  it("a plugin that cancels ticks pauses the bots too", () => {
    const pause: Plugin = { name: "pause", beforeAction: (_s, a) => (a.type === "tick" ? null : a) };
    const g = createGame({ players: [{ id: "gus", name: "Gus", bot: "gus" }, { id: "lefty", name: "Lefty", bot: "lefty" }], plugins: [pause] });
    const before = g.getState();
    g.dispatch({ type: "tick" });
    expect(g.getState()).toEqual(before);
  });

  it("runs onReset for the first game too", () => {
    const g = createGame({ plugins: [{ name: "x", onReset: (s) => ({ ...s, ext: { ...s.ext, x: 0 } }) }] });
    expect(g.getState().ext.x).toBe(0);
  });
});

describe("the reviewer's minor points", () => {
  it("refuses bad options, naming the option", () => {
    expect(() => createGame({ players: [{ id: "a", name: "A" }, { id: "a", name: "B" }] })).toThrow(/players/);
    expect(() => createGame({ pointsToWin: 0 })).toThrow(/pointsToWin/);
    expect(() => createGame({ pointsToWin: 2.5 })).toThrow(/pointsToWin/);
    expect(() => createGame({ court: { width: Number.NaN } })).toThrow(/width/);
    expect(() => createGame({ court: { depth: -1 } })).toThrow(/depth/);
    expect(() => createGame({ court: { wallHeight: 0 } })).toThrow(/wallHeight/);
  });

  it("stops the players between points and after the game, and waits with the ball at the server", () => {
    const g = createGame({ players: [{ id: "you", name: "You" }, { id: "gus", name: "Gus" }] });
    const s = g.getState();
    const point: State = { ...s, phase: "point", pauseTicks: 1, server: "gus", players: [{ ...s.players[0], dx: 1 }, s.players[1]] };
    const next = applyAction(point, { type: "tick" });
    expect(next.players[0].x).toBe(s.players[0].x);
    expect(next.phase).toBe("serve");
    expect(next.ball).toMatchObject({ x: s.players[1].x, y: s.players[1].y, vx: 0, vy: 0, vz: 0 });
    const over: State = { ...s, phase: "over", players: [{ ...s.players[0], dx: 1 }, s.players[1]] };
    expect(applyAction(over, { type: "tick" }).players[0].x).toBe(s.players[0].x);
  });

  it("applyAction works with two arguments, as the design lists it: the 11th point still ends the game", () => {
    const s = createGame({ players: [{ id: "you", name: "You" }, { id: "gus", name: "Gus" }] }).getState();
    const lastPoint: State = {
      ...s,
      phase: "rally",
      due: "gus",
      wallSinceHit: true,
      floorBounces: 1,
      score: { you: 10, gus: 0 },
      ball: { x: 6, y: 9, z: 0.01, vx: 0, vy: 0, vz: -5 },
    };
    expect(applyAction(lastPoint, { type: "tick" }).phase).toBe("over");
  });
});
