/**
 * The two rules and the score.
 *
 * 1. The ball must not bounce twice. Floor bounces are counted from the last
 *    hit, and the count starts again when the ball touches the wall. Two
 *    bounces before the wall lose the point for the hitter; two after it lose
 *    it for the player who had to hit next.
 * 2. It must stay inside the lines: a shot's first bounce, before or after
 *    the wall, inside the side lines and the back line, and every wall touch
 *    between the wall's edges and below its top. Otherwise the hitter loses
 *    the point. On a line is in. A second bounce is judged by rule 1 wherever
 *    it lands, so a deep ball the receiver lets go is their point to lose.
 */
import type { Court, PlayerId, PointReason, State } from "./types.js";
import { POINT_PAUSE_TICKS, type BallEvent } from "./world.js";

/** Whether a floor spot is inside the court. On a line counts as in. */
export function inside(court: Court, x: number, y: number): boolean {
  return x >= 0 && x <= court.width && y >= 0 && y <= court.depth;
}

function other(state: State, id: PlayerId): PlayerId {
  return state.players[0].id === id ? state.players[1].id : state.players[0].id;
}

function point(state: State, winner: PlayerId, reason: PointReason, pointsToWin: number): State {
  const score = { ...state.score, [winner]: (state.score[winner] ?? 0) + 1 };
  return {
    ...state,
    score,
    lastPoint: { winner, reason },
    server: winner,
    phase: score[winner]! >= pointsToWin ? "over" : "point",
    pauseTicks: POINT_PAUSE_TICKS,
  };
}

/**
 * Apply what the ball touched during a step to the rally. Acts only in phase
 * "rally"; events after a point is scored are ignored. The hitter is the
 * player who is not `due`.
 */
export function applyBallEvents(state: State, events: readonly BallEvent[], pointsToWin: number): State {
  if (state.phase !== "rally") return state;
  let s = state;
  for (const e of events) {
    if (s.phase !== "rally") break;
    const hitter = other(s, s.due);
    if (e.kind === "wall") {
      if (e.x < 0 || e.x > s.court.width || e.z > s.court.wallHeight) {
        s = point(s, s.due, "out", pointsToWin);
        continue;
      }
      s = { ...s, wallSinceHit: true, floorBounces: 0 };
      continue;
    }
    // A second bounce loses the point wherever it lands; the lines judge a shot's first bounce.
    const floorBounces = s.floorBounces + 1;
    if (floorBounces >= 2) {
      s = point(s, s.wallSinceHit ? hitter : s.due, "two-bounces", pointsToWin);
      continue;
    }
    if (!inside(s.court, e.x, e.y)) {
      s = point(s, s.due, "out", pointsToWin);
      continue;
    }
    s = { ...s, floorBounces };
  }
  return s;
}
