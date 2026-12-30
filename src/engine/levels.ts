import type { LevelDefinition, Position, Rect, Theme, Tile } from './types';

const GROUND_Y = 15;
const HEIGHT = 18;

class LevelBuilder {
  private readonly grid: Tile[][];
  private readonly gems: Position[] = [];
  private readonly enemies: LevelDefinition['enemies'] = [];
  private spawn: Position = { x: 1, y: 13.8 };
  private exit: Rect = { x: 1, y: 13, width: 1.5, height: 2 };

  constructor(
    private readonly id: string,
    private readonly name: string,
    private readonly theme: Theme,
    private readonly width: number,
  ) {
    this.grid = Array.from({ length: HEIGHT }, () => Array<Tile>(width).fill(' '));
  }

  ground(segments: Array<readonly [number, number]>): this {
    for (const [x, width] of segments) this.solid(x, GROUND_Y, width, HEIGHT - GROUND_Y, '#');
    return this;
  }

  pit(x: number, width: number): this {
    this.hazard(x, HEIGHT - 1, width, 1, '~');
    return this;
  }

  platform(x: number, y: number, width: number): this {
    this.solid(x, y, width, 1, '=');
    return this;
  }

  spikes(x: number, width: number, y = GROUND_Y - 1): this {
    this.hazard(x, y, width, 1, '^');
    return this;
  }

  gem(x: number, y = GROUND_Y - 1): this {
    this.gems.push({ x: x + 0.5, y: y + 0.5 });
    return this;
  }

  enemy(x: number, minX: number, maxX: number, y = GROUND_Y - 0.9, speed = 2): this {
    this.enemies.push({ id: `enemy-${this.enemies.length + 1}`, x, y, minX, maxX, speed });
    return this;
  }

  spawnAt(x: number, y = GROUND_Y - 1.2): this {
    this.spawn = { x, y };
    return this;
  }

  exitAt(x: number, y = GROUND_Y - 2): this {
    this.exit = { x, y, width: 1.5, height: 2 };
    return this;
  }

  build(): LevelDefinition {
    return {
      id: this.id,
      name: this.name,
      theme: this.theme,
      width: this.width,
      height: HEIGHT,
      tiles: this.grid.map((row) => row.join('')),
      spawn: { ...this.spawn },
      exit: { ...this.exit },
      gems: this.gems.map((gem) => ({ ...gem })),
      enemies: this.enemies.map((enemy) => ({ ...enemy })),
    };
  }

  private solid(x: number, y: number, width: number, height: number, tile: Tile): void {
    this.fill(x, y, width, height, tile);
  }

  private hazard(x: number, y: number, width: number, height: number, tile: Tile): void {
    this.fill(x, y, width, height, tile);
  }

  private fill(x: number, y: number, width: number, height: number, tile: Tile): void {
    for (let row = y; row < y + height; row += 1) {
      for (let column = x; column < x + width; column += 1) {
        if (row < 0 || row >= HEIGHT || column < 0 || column >= this.width) {
          throw new Error(`Tile outside ${this.id}: ${column},${row}`);
        }
        this.grid[row][column] = tile;
      }
    }
  }
}

function decorate(b: LevelBuilder, platforms: Array<readonly [number, number, number]>): void {
  for (const [x, y, width] of platforms) b.platform(x, y, width);
}

function southAmerica(): LevelDefinition {
  const b = new LevelBuilder('south-america', 'South America', 'amazon', 64);
  b.ground([[0, 12], [14, 10], [26, 12], [40, 24]])
    .pit(12, 2).pit(24, 2).pit(38, 2)
    .spikes(20, 2).spikes(34, 2).spikes(46, 2)
    .gem(3).gem(16).gem(28).gem(42).gem(58)
    .enemy(31, 30, 32).enemy(53, 50, 55)
    .spawnAt(1).exitAt(61);
  decorate(b, [[5, 12, 3], [10, 10, 3], [17, 12, 4], [22, 10, 3], [29, 12, 4], [35, 10, 3], [43, 12, 4], [50, 10, 3], [56, 12, 3]]);
  return b.build();
}

function egypt(): LevelDefinition {
  const b = new LevelBuilder('egypt', 'Egypt', 'egypt', 68);
  b.ground([[0, 10], [12, 12], [26, 10], [38, 12], [52, 16]])
    .pit(10, 2).pit(24, 2).pit(36, 2).pit(50, 2)
    .spikes(18, 2).spikes(43, 2).spikes(57, 2)
    .gem(2).gem(14).gem(28).gem(40).gem(54).gem(65)
    .enemy(31, 29, 34).enemy(47, 46, 49).enemy(61, 60, 63)
    .spawnAt(1).exitAt(65);
  decorate(b, [[4, 12, 4], [9, 10, 3], [15, 12, 4], [21, 9, 4], [28, 12, 3], [33, 10, 4], [40, 12, 4], [47, 9, 3], [54, 12, 4], [60, 10, 3]]);
  return b.build();
}

function schwarzendumpf(): LevelDefinition {
  const b = new LevelBuilder('schwarzendumpf-castle', 'Schwarzendumpf Castle', 'castle', 68);
  b.ground([[0, 9], [11, 11], [24, 10], [36, 12], [50, 18]])
    .pit(9, 2).pit(22, 2).pit(34, 2).pit(48, 2)
    .spikes(16, 2).spikes(40, 2).spikes(54, 2)
    .gem(2).gem(13).gem(26).gem(38).gem(52).gem(65)
    .enemy(29, 27, 32).enemy(45, 44, 47).enemy(60, 58, 63)
    .spawnAt(1).exitAt(65);
  decorate(b, [[3, 12, 3], [8, 10, 3], [13, 12, 4], [19, 9, 3], [25, 12, 4], [31, 10, 3], [37, 12, 4], [43, 9, 4], [51, 12, 3], [57, 10, 4], [63, 12, 3]]);
  return b.build();
}

function missileBase(): LevelDefinition {
  const b = new LevelBuilder('missile-base', 'Missile Base', 'missile', 72);
  b.ground([[0, 8], [10, 10], [22, 10], [34, 10], [46, 10], [58, 14]])
    .pit(8, 2).pit(20, 2).pit(32, 2).pit(44, 2).pit(56, 2)
    .spikes(14, 2).spikes(37, 2).spikes(51, 2).spikes(62, 2)
    .gem(2).gem(12).gem(24).gem(36).gem(48).gem(60).gem(70)
    .enemy(17, 16, 19).enemy(29, 27, 31).enemy(41, 40, 43).enemy(55, 54, 56).enemy(66, 65, 68)
    .spawnAt(1).exitAt(69);
  decorate(b, [[3, 12, 3], [7, 10, 3], [12, 12, 4], [18, 9, 3], [24, 12, 4], [30, 10, 3], [36, 12, 4], [42, 9, 3], [48, 12, 4], [54, 10, 3], [61, 12, 4], [67, 10, 3]]);
  return b.build();
}

export const LEVELS: LevelDefinition[] = [southAmerica(), egypt(), schwarzendumpf(), missileBase()];
