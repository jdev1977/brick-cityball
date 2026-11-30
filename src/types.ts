/** A player's id, for example "you" or "gus". */
export type PlayerId = string;

/** The two built-in bots. */
export type BotName = "gus" | "lefty";

/** Where a game is: waiting for a serve, in a rally, between points, or finished. */
export type Phase = "serve" | "rally" | "point" | "over";

/** Why a point ended. */
export type PointReason = "two-bounces" | "out";

/** The court, in bricks. The wall is at y = 0; z is up. */
export interface Court {
  readonly width: number;
  readonly depth: number;
  readonly wallHeight: number;
}

/** The ball: position and velocity, in bricks and bricks per second. */
export interface Ball {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly vx: number;
  readonly vy: number;
  readonly vz: number;
}

/** A player on the court. `dx` and `dy` are the direction they are moving in, each from -1 to 1. */
export interface Player {
  readonly id: PlayerId;
  readonly name: string;
  readonly x: number;
  readonly y: number;
  readonly dx: number;
  readonly dy: number;
  readonly bot: BotName | null;
}

/**
 * The whole state. Deliberately minimal: it holds what Brick CityBall does
 * and nothing more, so it is easy to read and to reason about.
 *
 * Make it yours: plugins add rules, modes and characters of your own
 * through the hooks below, keeping their own data under `ext`, without
 * touching this type.
 */
export interface State {
  /** How many actions have been applied since the last reset. */
  readonly step: number;
  readonly court: Court;
  readonly ball: Ball;
  readonly players: readonly [Player, Player];
  readonly phase: Phase;
  /** Who starts the next rally. */
  readonly server: PlayerId;
  /** Who must hit next. */
  readonly due: PlayerId;
  /** Whether the ball has touched the wall since the last hit. */
  readonly wallSinceHit: boolean;
  /** Floor bounces since the last hit or the wall, whichever came last. */
  readonly floorBounces: number;
  readonly score: Readonly<Record<PlayerId, number>>;
  readonly lastPoint: { readonly winner: PlayerId; readonly reason: PointReason } | null;
  /** Ticks left in the pause between points. */
  readonly pauseTicks: number;
  /** Seed for the bots' random choices. */
  readonly seed: number;
  /** Plugin data, one entry per plugin name. */
  readonly ext: Readonly<Record<string, unknown>>;
}

/** Something that happens. Built-in types are listed in `BuiltInAction`; plugins may handle any other type. */
export interface Action {
  readonly type: string;
  readonly payload?: unknown;
}

/** The actions the engine understands by itself. */
export type BuiltInAction =
  | { readonly type: "tick" }
  | { readonly type: "move"; readonly payload: { readonly player: PlayerId; readonly dx: number; readonly dy: number } }
  | { readonly type: "swing"; readonly payload: { readonly player: PlayerId; readonly aim: number; readonly power: number } }
  | { readonly type: "serve"; readonly payload: { readonly player: PlayerId } };

/**
 * A plugin: the way to extend the engine. Every hook is optional and must be
 * a pure function of its arguments, so the game stays deterministic.
 */
export interface Plugin {
  /** Unique name, used in error messages and as the plugin's key in `state.ext`. */
  readonly name: string;
  /** Called once when the plugin is added. */
  setup?(game: Game): void;
  /** Called before an action is applied. Return a different action to change it, or null to cancel it. */
  beforeAction?(state: State, action: Action): Action | null;
  /** Called after an action is applied. Return the state to keep (the same one if nothing changes). */
  afterAction?(state: State, action: Action): State;
  /** Called after a reset. Return the starting state to use. */
  onReset?(state: State): State;
}

/** The game's public API. */
export interface Game {
  getState(): State;
  dispatch(action: Action): State;
  reset(): State;
  use(plugin: Plugin): void;
  /** Listen for state changes. Returns a function that stops listening. */
  subscribe(listener: (state: State) => void): () => void;
}

/** A player as given to `createGame`. */
export interface PlayerSpec {
  readonly id: PlayerId;
  readonly name: string;
  readonly bot?: BotName | null;
}

export interface GameOptions {
  /** Court size in bricks. Defaults: width 12, depth 18, wallHeight 10. */
  readonly court?: Partial<Court>;
  /** Points to win a game. Default 11. */
  readonly pointsToWin?: number;
  /** The two players. Default: "you" against Gus. */
  readonly players?: readonly [PlayerSpec, PlayerSpec];
  /** Seed for the bots' random choices. Default 1. */
  readonly seed?: number;
  /** Plugins to add, in order. Hooks run in the order plugins were added. */
  readonly plugins?: readonly Plugin[];
}
