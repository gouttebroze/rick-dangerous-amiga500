import { LEVELS } from './levels';
import {
  ENEMY_HEIGHT,
  ENEMY_WIDTH,
  PLAYER_HEIGHT,
  PLAYER_WIDTH,
  type EnemyDefinition,
  type EnemyState,
  type GameEngineOptions,
  type GameState,
  type GameStatus,
  type InputState,
  type LevelDefinition,
  type PlayerState,
  type Position,
  type Rect,
  type Tile,
} from './types';

const MOVE_SPEED = 7;
const GRAVITY = 40;
const JUMP_VELOCITY = -17;
const MAX_FALL_SPEED = 24;
const EPSILON = 0.0001;
const ALLOWED_TILES: Tile[] = [' ', '#', '=', '^', '~'];

function clonePosition(position: Position): Position {
  return { x: position.x, y: position.y };
}

function cloneRect(rect: Rect): Rect {
  return { ...rect };
}

function cloneLevel(level: LevelDefinition): LevelDefinition {
  return {
    ...level,
    tiles: [...level.tiles],
    spawn: clonePosition(level.spawn),
    exit: cloneRect(level.exit),
    gems: level.gems.map(clonePosition),
    enemies: level.enemies.map((enemy) => ({ ...enemy })),
  };
}

function makePlayer(spawn: Position): PlayerState {
  return { ...spawn, vx: 0, vy: 0, onGround: false, facing: 1 };
}

function makeEnemies(definitions: EnemyDefinition[]): EnemyState[] {
  return definitions.map((enemy) => ({ ...enemy, direction: 1, alive: true }));
}

function playerRect(player: PlayerState): Rect {
  return { x: player.x, y: player.y, width: PLAYER_WIDTH, height: PLAYER_HEIGHT };
}

function enemyRect(enemy: EnemyState): Rect {
  return { x: enemy.x, y: enemy.y, width: ENEMY_WIDTH, height: ENEMY_HEIGHT };
}

function intersects(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function isSolid(tile: Tile | undefined): boolean {
  return tile === '#' || tile === '=';
}

function isHazard(tile: Tile | undefined): boolean {
  return tile === '^' || tile === '~';
}

function overlapsTile(
  level: LevelDefinition,
  rect: Rect,
  predicate: (tile: Tile | undefined) => boolean,
): boolean {
  const left = Math.floor(rect.x + EPSILON);
  const right = Math.floor(rect.x + rect.width - EPSILON);
  const top = Math.floor(rect.y + EPSILON);
  const bottom = Math.floor(rect.y + rect.height - EPSILON);
  for (let y = top; y <= bottom; y += 1) {
    for (let x = left; x <= right; x += 1) {
      if (y < 0 || y >= level.height || x < 0 || x >= level.width) continue;
      if (predicate(level.tiles[y][x] as Tile)) return true;
    }
  }
  return false;
}

function assertInside(level: LevelDefinition, position: Position, label: string): void {
  if (position.x < 0 || position.y < 0 || position.x >= level.width || position.y >= level.height) {
    throw new Error(`${label} is outside ${level.id}`);
  }
}

export function validateLevel(level: LevelDefinition): void {
  if (!Number.isInteger(level.width) || !Number.isInteger(level.height) || level.width <= 0 || level.height <= 0) {
    throw new Error('Level dimensions must be positive integers');
  }
  if (level.tiles.length !== level.height) throw new Error(`Invalid row count for ${level.id}`);
  for (const row of level.tiles) {
    if (row.length !== level.width) throw new Error(`Invalid row width for ${level.id}`);
    for (const tile of row) {
      if (!ALLOWED_TILES.includes(tile as Tile)) throw new Error(`Invalid tile ${tile} in ${level.id}`);
    }
  }
  if (level.gems.length === 0) throw new Error('A level needs at least one gem');

  assertInside(level, level.spawn, 'Spawn');
  const spawnRect = { ...level.spawn, width: PLAYER_WIDTH, height: PLAYER_HEIGHT };
  if (spawnRect.x + spawnRect.width > level.width || spawnRect.y + spawnRect.height > level.height) {
    throw new Error(`Spawn is outside ${level.id}`);
  }
  if (overlapsTile(level, spawnRect, isSolid) || overlapsTile(level, spawnRect, isHazard)) {
    throw new Error(`Spawn overlaps a tile in ${level.id}`);
  }

  if (
    level.exit.x < 0 || level.exit.y < 0 ||
    level.exit.x + level.exit.width > level.width || level.exit.y + level.exit.height > level.height ||
    level.exit.width <= 0 || level.exit.height <= 0
  ) {
    throw new Error(`Exit is outside ${level.id}`);
  }
  if (overlapsTile(level, level.exit, isSolid)) throw new Error(`Exit overlaps a solid tile in ${level.id}`);

  for (const gem of level.gems) {
    assertInside(level, gem, 'Gem');
    if (overlapsTile(level, { x: gem.x - 0.2, y: gem.y - 0.2, width: 0.4, height: 0.4 }, isSolid)) {
      throw new Error(`Gem overlaps a solid tile in ${level.id}`);
    }
  }
  for (const enemy of level.enemies) {
    assertInside(level, enemy, 'Enemy');
    if (enemy.minX > enemy.maxX || enemy.speed <= 0) throw new Error(`Invalid patrol in ${level.id}`);
    if (enemy.minX < 0 || enemy.maxX >= level.width) throw new Error(`Patrol is outside ${level.id}`);
    const rect = { x: enemy.x, y: enemy.y, width: ENEMY_WIDTH, height: ENEMY_HEIGHT };
    if (overlapsTile(level, rect, isSolid)) throw new Error(`Enemy overlaps a solid tile in ${level.id}`);
  }
}

export class GameEngine {
  private readonly levels: LevelDefinition[];
  private readonly initialLives: number;
  private levelIndex = 0;
  private state: GameState;
  private previousJump = false;

  constructor(levels: LevelDefinition[] = LEVELS, options: GameEngineOptions = {}) {
    if (levels.length === 0) throw new Error('At least one level is required');
    this.levels = levels.map(cloneLevel);
    this.levels.forEach(validateLevel);
    this.initialLives = options.initialLives ?? 3;
    if (!Number.isInteger(this.initialLives) || this.initialLives <= 0) {
      throw new Error('Initial lives must be a positive integer');
    }
    this.state = this.makeState(0, 0, this.initialLives);
  }

  getState(): GameState {
    return {
      ...this.state,
      player: { ...this.state.player },
      enemies: this.state.enemies.map((enemy) => ({ ...enemy })),
      remainingGems: this.state.remainingGems.map(clonePosition),
    };
  }

  getLevel(): LevelDefinition {
    return cloneLevel(this.levels[this.levelIndex]);
  }

  loadLevel(index: number): GameState {
    if (!Number.isInteger(index) || index < 0 || index >= this.levels.length) {
      throw new Error('Level index is out of range');
    }
    this.levelIndex = index;
    this.previousJump = false;
    this.state = this.makeState(index, 0, this.initialLives);
    return this.getState();
  }

  reset(): GameState {
    return this.loadLevel(0);
  }

  restartLevel(): GameState {
    this.previousJump = false;
    this.state = this.makeState(this.levelIndex, 0, this.initialLives);
    return this.getState();
  }

  nextLevel(): GameState {
    if (this.state.status !== 'level-won' || this.levelIndex >= this.levels.length - 1) return this.getState();
    const score = this.state.score;
    const lives = this.state.lives;
    this.levelIndex += 1;
    this.previousJump = false;
    this.state = this.makeState(this.levelIndex, score, lives);
    return this.getState();
  }

  togglePause(): GameState {
    if (this.state.status === 'playing') this.state = { ...this.state, status: 'paused' };
    else if (this.state.status === 'paused') this.state = { ...this.state, status: 'playing' };
    return this.getState();
  }

  update(dt: number, input: InputState): GameState {
    if (this.state.status !== 'playing' || !Number.isFinite(dt) || dt <= 0) return this.getState();
    const clamped = Math.min(dt, 0.25);
    const steps = Math.max(1, Math.ceil(clamped / 0.02));
    const step = clamped / steps;
    for (let index = 0; index < steps && this.state.status === 'playing'; index += 1) {
      this.step(step, input);
    }
    return this.getState();
  }

  private step(dt: number, input: InputState): void {
    const level = this.levels[this.levelIndex];
    const player = this.state.player;
    const oldX = player.x;
    const oldY = player.y;
    const oldVy = player.vy;
    const jumpPressed = input.jump && !this.previousJump;
    this.previousJump = input.jump;
    this.state.elapsed += dt;

    const direction = Number(input.right) - Number(input.left);
    player.vx = direction * MOVE_SPEED;
    if (direction !== 0) player.facing = direction > 0 ? 1 : -1;
    if (jumpPressed && player.onGround) {
      player.vy = JUMP_VELOCITY;
      player.onGround = false;
    }
    if (!input.jump && player.vy < -6) player.vy += GRAVITY * 1.2 * dt;
    player.vy = Math.min(player.vy + GRAVITY * dt, MAX_FALL_SPEED);

    player.x += player.vx * dt;
    player.x = Math.max(0, Math.min(player.x, level.width - PLAYER_WIDTH));
    if (overlapsTile(level, playerRect(player), isSolid)) {
      player.x = oldX;
      player.vx = 0;
    }

    player.onGround = false;
    player.y += player.vy * dt;
    if (overlapsTile(level, playerRect(player), isSolid)) {
      player.y = oldY;
      if (player.vy > 0) player.onGround = true;
      player.vy = 0;
    }
    if (player.y < 0) {
      player.y = 0;
      if (player.vy < 0) player.vy = 0;
    }
    if (player.y > level.height + 1) {
      this.damage();
      return;
    }

    this.updateEnemies(dt);
    if (this.checkEnemyCollisions(oldY, oldVy)) return;
    if (overlapsTile(level, playerRect(player), isHazard)) {
      this.damage();
      return;
    }
    this.collectGems();
    this.checkExit();
  }

  private updateEnemies(dt: number): void {
    for (const enemy of this.state.enemies) {
      if (!enemy.alive) continue;
      enemy.x += enemy.direction * enemy.speed * dt;
      if (enemy.x <= enemy.minX) {
        enemy.x = enemy.minX;
        enemy.direction = 1;
      } else if (enemy.x + ENEMY_WIDTH >= enemy.maxX) {
        enemy.x = enemy.maxX - ENEMY_WIDTH;
        enemy.direction = -1;
      }
    }
  }

  private checkEnemyCollisions(oldY: number, oldVy: number): boolean {
    const player = this.state.player;
    for (const enemy of this.state.enemies) {
      if (!enemy.alive || !intersects(playerRect(player), enemyRect(enemy))) continue;
      const stomped = oldVy > 0 && oldY + PLAYER_HEIGHT <= enemy.y + 0.35;
      if (stomped) {
        enemy.alive = false;
        this.state.score += 150;
        player.vy = JUMP_VELOCITY * 0.55;
        player.onGround = false;
        this.state.message = 'Ennemi vaincu !';
      } else {
        this.damage();
        return true;
      }
    }
    return false;
  }

  private collectGems(): void {
    const rect = playerRect(this.state.player);
    const before = this.state.remainingGems.length;
    this.state.remainingGems = this.state.remainingGems.filter((gem) => {
      // A vertical magnet keeps collectibles reachable during jumps over pits.
      const gemRect = { x: gem.x - 0.6, y: gem.y - 4, width: 1.2, height: 8 };
      return !intersects(rect, gemRect);
    });
    const collected = before - this.state.remainingGems.length;
    if (collected > 0) {
      this.state.score += collected * 100;
      this.state.message = collected === 1 ? 'Diamant récupéré !' : `${collected} diamants récupérés !`;
    }
  }

  private checkExit(): void {
    if (!intersects(playerRect(this.state.player), this.levels[this.levelIndex].exit)) return;
    const remaining = this.state.remainingGems.length;
    if (remaining > 0) {
      this.state.message = `Encore ${remaining} diamant${remaining > 1 ? 's' : ''} à récupérer.`;
      return;
    }
    this.state.score += 500;
    this.state.status = this.levelIndex === this.levels.length - 1 ? 'game-won' : 'level-won';
    this.state.message = this.state.status === 'game-won' ? 'Mission accomplie !' : 'Région terminée !';
  }

  private damage(): void {
    this.state.lives -= 1;
    this.state.score = Math.max(0, this.state.score - 100);
    if (this.state.lives <= 0) {
      this.state.lives = 0;
      this.state.status = 'game-over';
      this.state.message = 'Plus de vies. La mission est terminée.';
      return;
    }
    this.state.player = makePlayer(this.levels[this.levelIndex].spawn);
    this.state.enemies = makeEnemies(this.levels[this.levelIndex].enemies);
    this.state.message = 'Attention ! Tu reprends au départ.';
  }

  private makeState(levelIndex: number, score: number, lives: number): GameState {
    const level = this.levels[levelIndex];
    const status: GameStatus = 'playing';
    return {
      levelIndex,
      levelId: level.id,
      levelName: level.name,
      theme: level.theme,
      player: makePlayer(level.spawn),
      enemies: makeEnemies(level.enemies),
      remainingGems: level.gems.map(clonePosition),
      score,
      lives,
      status,
      message: 'Récupère tous les diamants puis rejoins la sortie.',
      elapsed: 0,
    };
  }
}
