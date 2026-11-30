/**
 * How the world moves: fixed numbers, and one pure function that moves a
 * ball for one step. Distances are in bricks, times in seconds. The numbers
 * are round on purpose: change them in a plugin or a fork of your own game.
 */
import type { Ball, Court } from "./types.js";

/** One fixed step: 60 a second. */
export const DT = 1 / 60;
/** Gravity, in bricks per second per second. */
export const GRAVITY = 20;
/** Share of the vertical speed a ball keeps when it bounces off the floor. */
export const FLOOR_KEEP = 0.5;
/** Share of the depth speed a ball keeps when it bounces off the wall. */
export const WALL_KEEP = 0.75;
/** How far across and in depth a player can reach to hit the ball. */
export const REACH = 1.5;
/** How high a player can reach. */
export const REACH_HEIGHT = 3;
/** How far players may run past the lines. */
export const RUN_OFF = 2;
/** How fast players run. */
export const PLAYER_SPEED = 8;
/** Slowest and fastest hit, toward the wall. */
export const HIT_SPEED_MIN = 10;
export const HIT_SPEED_MAX = 24;
/** Sideways speed of a hit at full aim. */
export const HIT_SPREAD = 6;
/** Upward speed of every hit. */
export const HIT_LIFT = 6;
/** Ticks between a point and the next serve. */
export const POINT_PAUSE_TICKS = 60;

/** Something the ball touched during a step, and where. */
export interface BallEvent {
  readonly kind: "floor" | "wall";
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/**
 * Move one ball for `dt` seconds: gravity, then position, then a bounce off
 * the wall (y = 0) and the floor (z = 0) when the step crosses either. Each
 * bounce is reported at the spot where the ball crossed, in the order it
 * happened. A ball that would pass right through in one step is put back on
 * the surface, so it always bounces. The court is passed in for plugins that move extra
 * balls; the wall and floor do not depend on its size.
 */
export function stepBall(ball: Ball, court: Court, dt: number): { ball: Ball; events: BallEvent[] } {
  void court;
  const { x: x0, y: y0, z: z0 } = ball;
  let { vx, vy, vz } = ball;
  vz -= GRAVITY * dt;
  let x = x0 + vx * dt;
  let y = y0 + vy * dt;
  let z = z0 + vz * dt;
  // Where in the step (0 to 1) the ball crossed the wall and the floor, so each
  // event reports the true spot and the events come in the order they happened.
  const at = (t: number) => ({ x: x0 + (x - x0) * t, y: y0 + (y - y0) * t, z: z0 + (z - z0) * t });
  const hits: { t: number; event: BallEvent }[] = [];
  if (y < 0 && vy < 0) {
    const t = y0 / (y0 - y);
    const p = at(t);
    hits.push({ t, event: { kind: "wall", x: p.x, y: 0, z: Math.max(p.z, 0) } });
    y = 0;
    vy = -vy * WALL_KEEP;
  }
  if (z < 0 && vz < 0) {
    const t = z0 / (z0 - z);
    const p = at(t);
    hits.push({ t, event: { kind: "floor", x: p.x, y: Math.max(p.y, 0), z: 0 } });
    z = 0;
    vz = -vz * FLOOR_KEEP;
  }
  hits.sort((a, b) => a.t - b.t);
  return { ball: { x, y, z, vx, vy, vz }, events: hits.map((h) => h.event) };
}
