/**
 * Actions, plugins and the game.
 *
 * `applyAction` applies the built-in rules to one action and nothing else;
 * it is pure. `createGame` wraps it with plugins, listeners and the bots:
 * on every tick, each bot's actions go through the same plugin hooks as a
 * person's, then the tick itself.
 */
import { botAction, canHit } from "./bots.js";
import { random } from "./random.js";
import { applyBallEvents } from "./rules.js";
import type { Action, Court, Game, GameOptions, Player, PlayerId, PlayerSpec, Plugin, State } from "./types.js";
import { DT, HIT_LIFT, HIT_SPEED_MAX, HIT_SPEED_MIN, HIT_SPREAD, PLAYER_SPEED, RUN_OFF, stepBall } from "./world.js";

const DEFAULT_COURT: Court = { width: 12, depth: 18, wallHeight: 10 };
const DEFAULT_PLAYERS: readonly [PlayerSpec, PlayerSpec] = [
  { id: "you", name: "You", bot: null },
  { id: "gus", name: "Gus", bot: "gus" },
];
const START_SPOTS: readonly [[number, number], [number, number]] = [
  [4, 12],
  [8, 12],
];
/** Height the ball is served from. */
const SERVE_HEIGHT = 1;
/** Power of every serve. */
const SERVE_POWER = 0.5;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function num(payload: Record<string, unknown>, field: string, action: string): number {
  const v = payload[field];
  if (typeof v !== "number" || Number.isNaN(v)) throw new TypeError(`${action}: ${field} must be a number, got ${String(v)}.`);
  return v;
}

function playerOf(state: State, payload: Record<string, unknown>, action: string): Player {
  const id = payload.player;
  const p = state.players.find((q) => q.id === id);
  if (!p) throw new TypeError(`${action}: player "${String(id)}" is not in this game.`);
  return p;
}

function payloadOf(action: Action): Record<string, unknown> {
  return typeof action.payload === "object" && action.payload !== null ? (action.payload as Record<string, unknown>) : {};
}

function other(state: State, id: PlayerId): PlayerId {
  return state.players[0].id === id ? state.players[1].id : state.players[0].id;
}

function hitBall(x: number, y: number, z: number, aim: number, power: number) {
  return { x, y, z, vx: aim * HIT_SPREAD, vy: -(HIT_SPEED_MIN + power * (HIT_SPEED_MAX - HIT_SPEED_MIN)), vz: HIT_LIFT };
}

/**
 * Apply one action with the built-in rules. Every action adds 1 to `step`, even one that changes nothing else.
 * `pointsToWin` defaults to 11, as in `createGame`.
 */
export function applyAction(state: State, action: Action, pointsToWin = 11): State {
  const step = state.step + 1;
  const pl = payloadOf(action);
  switch (action.type) {
    case "tick": {
      // Players move only while play is on: waiting to serve, or in a rally.
      const playing = state.phase === "serve" || state.phase === "rally";
      const players = playing
        ? (state.players.map((p) => ({
            ...p,
            x: clamp(p.x + p.dx * PLAYER_SPEED * DT, -RUN_OFF, state.court.width + RUN_OFF),
            y: clamp(p.y + p.dy * PLAYER_SPEED * DT, 0, state.court.depth + RUN_OFF),
          })) as unknown as State["players"])
        : state.players;
      let s: State = { ...state, step, players };
      if (s.phase === "rally") {
        const moved = stepBall(s.ball, s.court, DT);
        s = applyBallEvents({ ...s, ball: moved.ball }, moved.events, pointsToWin);
      } else if (s.phase === "point") {
        if (s.pauseTicks > 1) s = { ...s, pauseTicks: s.pauseTicks - 1 };
        else {
          // The pause is over: the ball waits in the server's hand.
          const server = s.players.find((p) => p.id === s.server)!;
          s = { ...s, pauseTicks: 0, phase: "serve", ball: { x: server.x, y: server.y, z: SERVE_HEIGHT, vx: 0, vy: 0, vz: 0 } };
        }
      }
      return s;
    }
    case "move": {
      const p = playerOf(state, pl, "move");
      const dx = clamp(num(pl, "dx", "move"), -1, 1);
      const dy = clamp(num(pl, "dy", "move"), -1, 1);
      const players = state.players.map((q) => (q.id === p.id ? { ...q, dx, dy } : q)) as unknown as State["players"];
      return { ...state, step, players };
    }
    case "swing": {
      const p = playerOf(state, pl, "swing");
      const aim = clamp(num(pl, "aim", "swing"), -1, 1);
      const power = clamp(num(pl, "power", "swing"), 0, 1);
      if (!canHit(state, p.id)) return { ...state, step };
      const b = state.ball;
      return { ...state, step, ball: hitBall(b.x, b.y, b.z, aim, power), due: other(state, p.id), wallSinceHit: false, floorBounces: 0 };
    }
    case "serve": {
      const p = playerOf(state, pl, "serve");
      if (state.phase !== "serve" || state.server !== p.id) return { ...state, step };
      return {
        ...state,
        step,
        phase: "rally",
        ball: hitBall(p.x, p.y, SERVE_HEIGHT, 0, SERVE_POWER),
        due: other(state, p.id),
        wallSinceHit: false,
        floorBounces: 0,
      };
    }
    default:
      return { ...state, step };
  }
}

/** Create a game. Defaults: "you" against Gus, a 12 by 18 court with a wall 10 high, first to 11, seed 1. */
export function createGame(options: GameOptions = {}): Game {
  const court: Court = { ...DEFAULT_COURT, ...options.court };
  for (const key of ["width", "depth", "wallHeight"] as const)
    if (!(Number.isFinite(court[key]) && court[key] > 0)) throw new TypeError(`createGame: court.${key} must be a number above 0, got ${String(court[key])}.`);
  const pointsToWin = options.pointsToWin ?? 11;
  if (!(Number.isInteger(pointsToWin) && pointsToWin >= 1)) throw new TypeError(`createGame: pointsToWin must be a whole number of 1 or more, got ${String(pointsToWin)}.`);
  const specs = options.players ?? DEFAULT_PLAYERS;
  if (specs[0].id === specs[1].id) throw new TypeError(`createGame: players need different ids; both are "${specs[0].id}".`);
  const seed = options.seed ?? 1;
  const plugins: Plugin[] = [];
  const listeners = new Set<(state: State) => void>();

  const start = (): State => {
    const players = specs.map((sp, i) => ({
      id: sp.id,
      name: sp.name,
      x: START_SPOTS[i]![0],
      y: START_SPOTS[i]![1],
      dx: 0,
      dy: 0,
      bot: sp.bot ?? null,
    })) as unknown as State["players"];
    return {
      step: 0,
      court,
      ball: { x: players[0].x, y: players[0].y, z: SERVE_HEIGHT, vx: 0, vy: 0, vz: 0 },
      players,
      phase: "serve",
      server: players[0].id,
      due: players[1].id,
      wallSinceHit: false,
      floorBounces: 0,
      score: { [players[0].id]: 0, [players[1].id]: 0 },
      lastPoint: null,
      pauseTicks: 0,
      seed,
      ext: {},
    };
  };

  let state = start();
  const emit = () => {
    for (const l of listeners) l(state);
  };

  /** The before hooks, in order: the action to apply, or null when a plugin cancels it. */
  const before = (action: Action): Action | null => {
    let next: Action | null = action;
    for (const p of plugins) {
      if (next === null) break;
      if (p.beforeAction) next = p.beforeAction(state, next);
    }
    return next;
  };

  /** Apply an action that has been through the before hooks: the built-in rules, after hooks, then the listeners. */
  const apply = (next: Action): void => {
    let result = applyAction(state, next, pointsToWin);
    for (const p of plugins) if (p.afterAction) result = p.afterAction(result, next);
    state = result;
    emit();
  };

  const run = (action: Action): void => {
    const next = before(action);
    if (next !== null) apply(next);
  };

  const withResets = (s: State): State => plugins.reduce((acc, p) => (p.onReset ? p.onReset(acc) : acc), s);

  const game: Game = {
    getState: () => state,
    dispatch(action) {
      if (action.type !== "tick") {
        run(action);
        return state;
      }
      // A tick a plugin cancels (a pause, say) stops the bots too.
      const tick = before(action);
      if (tick === null) return state;
      for (const p of state.players) {
        if (p.bot === null) continue;
        for (const a of botAction(state, p.id)) run(a);
        state = { ...state, seed: random(state.seed).seed };
      }
      apply(tick);
      return state;
    },
    reset() {
      state = withResets(start());
      emit();
      return state;
    },
    use(plugin) {
      if (plugins.some((p) => p.name === plugin.name)) throw new Error(`use: a plugin named "${plugin.name}" is already added.`);
      plugins.push(plugin);
      plugin.setup?.(game);
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };

  for (const p of options.plugins ?? []) game.use(p);
  // The first game starts from each plugin's onReset too, the same as after reset().
  state = withResets(state);
  return game;
}
