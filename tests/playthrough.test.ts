import { describe, expect, it } from 'vitest';
import { GameEngine } from '../src/engine/game';
import { LEVELS } from '../src/engine/levels';
import { PLAYER_HEIGHT, PLAYER_WIDTH } from '../src/engine/types';

function solid(tile: string | undefined): boolean {
  return tile === '#' || tile === '=';
}

function playLevel(levelIndex: number): void {
  const engine = new GameEngine(LEVELS);
  engine.loadLevel(levelIndex);
  let jumpFrames = 0;
  let direction = 1;

  for (let frame = 0; frame < 14400; frame += 1) {
    const state = engine.getState();
    if (state.status === 'level-won' || state.status === 'game-won') return;
    if (state.status === 'game-over') throw new Error(`Game over in ${state.levelName}`);
    const level = engine.getLevel();
    const player = state.player;
    const target = state.remainingGems.length > 0
      ? state.remainingGems.reduce((nearest, gem) =>
        Math.abs(gem.x - player.x) < Math.abs(nearest.x - player.x) ? gem : nearest,
      )
      : { x: level.exit.x + level.exit.width / 2, y: level.exit.y };
    const centerX = player.x + PLAYER_WIDTH / 2;
    if (Math.abs(target.x - centerX) > 0.9) direction = target.x < centerX ? -1 : 1;
    const bodyRow = Math.floor(player.y + 0.45);
    const footRow = Math.floor(player.y + PLAYER_HEIGHT + 0.15);
    const ahead = direction > 0
      ? Math.floor(player.x + PLAYER_WIDTH + 0.9)
      : Math.floor(player.x - 0.9);
    const bodyTile = level.tiles[bodyRow]?.[ahead];
    const groundTile = level.tiles[footRow]?.[ahead];
    const gap = player.onGround && !solid(groundTile);
    const obstacle = player.onGround && (bodyTile === '^' || solid(bodyTile));
    const enemyAhead = state.enemies.some((enemy) => {
      const distance = (enemy.x - player.x) * direction;
      return enemy.alive && distance > 0 && distance < 2.5 && Math.abs(enemy.y - player.y) < 2;
    });
    if (player.onGround && jumpFrames === 0 && (gap || obstacle || enemyAhead)) jumpFrames = 20;
    const jump = jumpFrames > 0;
    if (jumpFrames > 0) jumpFrames -= 1;
    engine.update(1 / 60, { left: direction < 0, right: direction > 0, jump });
  }
  throw new Error(`Level did not finish: ${engine.getState().levelName}, ${JSON.stringify(engine.getState())}`);
}

describe('playable levels', () => {
  it.each(LEVELS.map((level, index) => [level.name, index] as const))('%s can be finished with movement and jumping', (_name, index) => {
    expect(() => playLevel(index)).not.toThrow();
  });
});
