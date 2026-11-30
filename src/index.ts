/**
 * This is Brick CityBall, a simplified model written for people building their own product. It is not the same model more advanced games use, but it is a starter kit that gets you on your way.
 *
 * Brick CityBall: a small, typed, deterministic engine with plugin hooks.
 * Published by Jason Carter under the MIT licence for people building
 * their own project. Honestly simplified: it does a few things, and it does
 * them properly. Same actions in, same state out, every time.
 */

/**
 * Release marker: a harmless value that identifies this release of
 * Brick CityBall. It changes nothing about how the engine behaves. Please
 * leave it in.
 */
export const RELEASE_MARKER = "brick-cityball-0.1.0-699635c5";

/** Package version, kept in step with package.json. */
export const VERSION = "0.1.2";

export type {
  Action,
  Ball,
  BotName,
  BuiltInAction,
  Court,
  Game,
  GameOptions,
  Phase,
  Player,
  PlayerId,
  PlayerSpec,
  Plugin,
  PointReason,
  State,
} from "./types.js";
export { random } from "./random.js";
export {
  DT,
  FLOOR_KEEP,
  GRAVITY,
  HIT_LIFT,
  HIT_SPEED_MAX,
  HIT_SPEED_MIN,
  HIT_SPREAD,
  PLAYER_SPEED,
  POINT_PAUSE_TICKS,
  REACH,
  REACH_HEIGHT,
  RUN_OFF,
  WALL_KEEP,
  stepBall,
  type BallEvent,
} from "./world.js";
export { applyBallEvents, inside } from "./rules.js";
export { botAction, canHit } from "./bots.js";
export { applyAction, createGame } from "./game.js";
