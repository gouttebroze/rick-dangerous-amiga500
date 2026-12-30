export interface Position {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type Theme = 'amazon' | 'egypt' | 'castle' | 'missile';
export type Tile = ' ' | '#' | '=' | '^' | '~';

export interface EnemyDefinition {
  id: string;
  x: number;
  y: number;
  minX: number;
  maxX: number;
  speed: number;
}

export interface LevelDefinition {
  id: string;
  name: string;
  theme: Theme;
  width: number;
  height: number;
  tiles: string[];
  spawn: Position;
  exit: Rect;
  gems: Position[];
  enemies: EnemyDefinition[];
}

export interface InputState {
  left: boolean;
  right: boolean;
  jump: boolean;
}

export type GameStatus = 'playing' | 'paused' | 'level-won' | 'game-over' | 'game-won';

export interface PlayerState extends Position {
  vx: number;
  vy: number;
  onGround: boolean;
  facing: 1 | -1;
}

export interface EnemyState extends EnemyDefinition {
  direction: 1 | -1;
  alive: boolean;
}

export interface GameState {
  levelIndex: number;
  levelId: string;
  levelName: string;
  theme: Theme;
  player: PlayerState;
  enemies: EnemyState[];
  remainingGems: Position[];
  score: number;
  lives: number;
  status: GameStatus;
  message: string;
  elapsed: number;
}

export interface GameEngineOptions {
  initialLives?: number;
}

export const PLAYER_WIDTH = 0.72;
export const PLAYER_HEIGHT = 1.1;
export const ENEMY_WIDTH = 0.8;
export const ENEMY_HEIGHT = 0.8;

export function samePosition(a: Position, b: Position): boolean {
  return a.x === b.x && a.y === b.y;
}
