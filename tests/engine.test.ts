import { describe, expect, it } from 'vitest';
import { GameEngine, validateLevel } from '../src/engine/game';
import type { InputState, LevelDefinition } from '../src/engine/types';

const IDLE: InputState = { left: false, right: false, jump: false };
const RIGHT: InputState = { ...IDLE, right: true };

function makeLevel(overrides: Partial<LevelDefinition> = {}): LevelDefinition {
  const tiles = Array.from({ length: 6 }, () => Array<string>(12).fill(' '));
  for (let x = 0; x < 12; x += 1) tiles[5][x] = '#';
  return {
    id: 'test-level',
    name: 'Test Level',
    theme: 'amazon',
    width: 12,
    height: 6,
    tiles: tiles.map((row) => row.join('')),
    spawn: { x: 1, y: 3.8 },
    exit: { x: 10, y: 3, width: 1, height: 2 },
    gems: [{ x: 4.5, y: 4.5 }],
    enemies: [],
    ...overrides,
  };
}

function advance(engine: GameEngine, seconds: number, input: InputState = IDLE): void {
  const frames = Math.ceil(seconds * 60);
  for (let frame = 0; frame < frames; frame += 1) engine.update(1 / 60, input);
}

function collectAndExit(engine: GameEngine): void {
  advance(engine, 0.2);
  advance(engine, 2.2, RIGHT);
}

describe('GameEngine', () => {
  it('returns immutable snapshots', () => {
    const engine = new GameEngine([makeLevel()]);
    const state = engine.getState();
    state.player.x = 99;
    state.remainingGems.length = 0;
    expect(engine.getState().player.x).toBe(1);
    expect(engine.getState().remainingGems).toHaveLength(1);
  });

  it('moves, collects a gem and completes a level', () => {
    const engine = new GameEngine([makeLevel({ id: 'one' }), makeLevel({ id: 'two' })]);
    collectAndExit(engine);
    const state = engine.getState();
    expect(state.remainingGems).toHaveLength(0);
    expect(state.score).toBeGreaterThanOrEqual(600);
    expect(state.status).toBe('level-won');
    const score = state.score;
    engine.nextLevel();
    expect(engine.getState().levelIndex).toBe(1);
    expect(engine.getState().score).toBe(score);
  });

  it('jumps and lands again', () => {
    const engine = new GameEngine([makeLevel()]);
    advance(engine, 0.2);
    const restingY = engine.getState().player.y;
    advance(engine, 0.12, { ...IDLE, jump: true });
    expect(engine.getState().player.y).toBeLessThan(restingY);
    advance(engine, 1.2);
    expect(engine.getState().player.onGround).toBe(true);
  });

  it('pauses without advancing the player', () => {
    const engine = new GameEngine([makeLevel()]);
    engine.togglePause();
    const before = engine.getState().player.x;
    advance(engine, 0.5, RIGHT);
    expect(engine.getState().player.x).toBe(before);
    engine.togglePause();
    advance(engine, 0.2, RIGHT);
    expect(engine.getState().player.x).toBeGreaterThan(before);
  });

  it('loses a life and respawns after touching a hazard', () => {
    const tiles = Array.from({ length: 6 }, () => Array<string>(12).fill(' '));
    for (let x = 0; x < 12; x += 1) tiles[5][x] = '#';
    tiles[4][3] = '^';
    const engine = new GameEngine([makeLevel({ tiles: tiles.map((row) => row.join('')) })], { initialLives: 2 });
    advance(engine, 0.2);
    for (let frame = 0; frame < 60 && engine.getState().lives === 2; frame += 1) {
      engine.update(1 / 60, RIGHT);
    }
    expect(engine.getState().lives).toBe(1);
    expect(engine.getState().player.x).toBe(1);
  });

  it('finishes the campaign on the last level', () => {
    const engine = new GameEngine([makeLevel()]);
    collectAndExit(engine);
    expect(engine.getState().status).toBe('game-won');
  });

  it('rejects malformed levels', () => {
    expect(() => validateLevel(makeLevel({ tiles: ['bad'] }))).toThrow();
    expect(() => new GameEngine([])).toThrow('At least one level');
  });
});
