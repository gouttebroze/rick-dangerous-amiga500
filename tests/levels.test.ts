import { describe, expect, it } from 'vitest';
import { validateLevel } from '../src/engine/game';
import { LEVELS } from '../src/engine/levels';

describe('original levels', () => {
  it('contains the four requested regions in order', () => {
    expect(LEVELS.map((level) => level.name)).toEqual([
      'South America',
      'Egypt',
      'Schwarzendumpf Castle',
      'Missile Base',
    ]);
    expect(new Set(LEVELS.map((level) => level.id)).size).toBe(4);
  });

  it.each(LEVELS.map((level) => [level.name, level] as const))('%s is structurally valid', (_name, level) => {
    expect(() => validateLevel(level)).not.toThrow();
    expect(level.tiles).toHaveLength(level.height);
    expect(level.gems.length).toBeGreaterThanOrEqual(5);
    for (const row of level.tiles) expect(row).toHaveLength(level.width);
  });

  it('keeps every gem and exit above a ground route with jumpable gaps', () => {
    for (const level of LEVELS) {
      const ground = level.tiles[15];
      const segments: Array<[number, number]> = [];
      let start = -1;
      for (let x = 0; x <= ground.length; x += 1) {
        const solid = x < ground.length && ground[x] === '#';
        if (solid && start < 0) start = x;
        if (!solid && start >= 0) {
          segments.push([start, x - start]);
          start = -1;
        }
      }
      for (let index = 1; index < segments.length; index += 1) {
        const previous = segments[index - 1];
        const current = segments[index];
        expect(current[0] - (previous[0] + previous[1])).toBeLessThanOrEqual(3);
      }
      for (const gem of level.gems) expect(ground[Math.floor(gem.x)]).toBe('#');
      expect(ground[Math.floor(level.exit.x)]).toBe('#');
    }
  });
});
