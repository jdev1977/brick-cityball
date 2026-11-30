/**
 * The two built-in bots, each with one comic flaw.
 *
 * - Gus chases the ball everywhere, even when it is not his turn, and he is a
 *   little slow getting there.
 * - Lefty only chases when it is his turn, and he always aims to his left.
 *
 * `botAction` is pure: it reads `state.seed` for Gus's small random choices
 * but never changes it. The game moves the seed on after each bot's turn.
 */
import { random } from "./random.js";
import type { Action, Player, PlayerId, State } from "./types.js";
import { REACH, REACH_HEIGHT } from "./world.js";

/** Gus moves at this share of full speed. */
const GUS_PACE = 0.75;
/** Lefty's aim on every swing: to his left. */
const LEFTY_AIM = -0.8;
/** Lefty's power on every swing. */
const LEFTY_POWER = 0.6;
/** Where Lefty waits when it is not his turn, in depth. */
const LEFTY_HOME_Y = 12;

/** Whether this player may hit the ball now: in a rally, their turn, after the wall, and within reach. */
export function canHit(state: State, player: PlayerId): boolean {
  const p = state.players.find((q) => q.id === player);
  if (!p || state.phase !== "rally" || state.due !== player || !state.wallSinceHit) return false;
  const b = state.ball;
  return Math.abs(b.x - p.x) <= REACH && Math.abs(b.y - p.y) <= REACH && b.z <= REACH_HEIGHT;
}

/** A move toward (x, y), scaled to `pace`; standing still once close. */
function moveToward(p: Player, x: number, y: number, pace: number): Action {
  const ddx = x - p.x;
  const ddy = y - p.y;
  const dist = Math.hypot(ddx, ddy);
  const [dx, dy] = dist < 0.1 ? [0, 0] : [(ddx / dist) * pace, (ddy / dist) * pace];
  return { type: "move", payload: { player: p.id, dx, dy } };
}

/** The actions a bot takes this tick: a serve, a move, and a swing when it can hit. Empty for a human player. */
export function botAction(state: State, player: PlayerId): Action[] {
  const p = state.players.find((q) => q.id === player);
  if (!p || p.bot === null) return [];
  if (state.phase === "serve") return state.server === player ? [{ type: "serve", payload: { player } }] : [];
  if (state.phase !== "rally") return [];

  const actions: Action[] = [];
  if (p.bot === "gus") {
    actions.push(moveToward(p, state.ball.x, state.ball.y, GUS_PACE));
    if (canHit(state, player)) {
      const a = random(state.seed);
      const b = random(a.seed);
      actions.push({ type: "swing", payload: { player, aim: a.value - 0.5, power: 0.5 + b.value * 0.5 } });
    }
  } else {
    const due = state.due === player;
    actions.push(due ? moveToward(p, state.ball.x, state.ball.y, 1) : moveToward(p, state.court.width / 2, LEFTY_HOME_Y, 1));
    if (canHit(state, player)) actions.push({ type: "swing", payload: { player, aim: LEFTY_AIM, power: LEFTY_POWER } });
  }
  return actions;
}
