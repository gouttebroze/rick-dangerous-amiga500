import {
  ENEMY_HEIGHT,
  ENEMY_WIDTH,
  PLAYER_HEIGHT,
  PLAYER_WIDTH,
  type GameState,
  type LevelDefinition,
  type Theme,
} from '../engine/types';

export const TILE_SIZE = 32;
export const VIEW_WIDTH = 960;
export const VIEW_HEIGHT = 576;

interface Palette {
  tile: string;
  tileDark: string;
  tileLight: string;
  tileInset: string;
  brick: string;
  brickDark: string;
  brickLight: string;
  metal: string;
  metalDark: string;
  ladder: string;
  hazard: string;
}

const PALETTES: Record<Theme, Palette> = {
  amazon: {
    tile: '#075ea8', tileDark: '#062b52', tileLight: '#1688d0', tileInset: '#071522',
    brick: '#292b2d', brickDark: '#101214', brickLight: '#45484a', metal: '#a7a7a7',
    metalDark: '#4c5055', ladder: '#2b6f9e', hazard: '#e66b32',
  },
  egypt: {
    tile: '#a85b08', tileDark: '#4b2608', tileLight: '#e2a52e', tileInset: '#2b1608',
    brick: '#3a2414', brickDark: '#160e08', brickLight: '#68411d', metal: '#d39a32',
    metalDark: '#6e431c', ladder: '#d58b22', hazard: '#e66b32',
  },
  castle: {
    tile: '#4c5260', tileDark: '#20242d', tileLight: '#8b929e', tileInset: '#11151c',
    brick: '#292b31', brickDark: '#111217', brickLight: '#45464e', metal: '#a4a8b0',
    metalDark: '#4c505a', ladder: '#657386', hazard: '#c44b62',
  },
  missile: {
    tile: '#075a91', tileDark: '#062b4b', tileLight: '#1685b8', tileInset: '#071522',
    brick: '#252c36', brickDark: '#0e131b', brickLight: '#3e4856', metal: '#96a2ad',
    metalDark: '#414c59', ladder: '#2b6f9e', hazard: '#ef6461',
  },
};

const RICK_PALETTE: Record<string, string> = {
  H: '#7a3e12', h: '#3c220f', O: '#d88a28', S: '#f2b48c', s: '#c87558',
  R: '#b84b24', r: '#6e2c1c', P: '#53616b', p: '#28343e', B: '#151a20',
  E: '#111111', W: '#f4e6d0', G: '#a7b0b5',
};

// 12 × 18 pixels, enlarged by two for the Canvas. The wide hat and gray trousers
// follow the character visible in the supplied Amiga screenshots.
const RICK_SPRITE = [
  '....HHHH....',
  '...HHHHHH...',
  '..HHHHHHHH..',
  '.HHHHHHHHHH.',
  '...SSSSSS...',
  '..SSESSSSS..',
  '..SSSSSSSS..',
  '...SSSSSS...',
  '..RRRRRRRR..',
  '.RRRRRRRRRR.',
  '.RRrRRRRrRR.',
  '..RRRRRRRR..',
  '..PPPPPPPP..',
  '.PPP....PPP.',
  '.PP......PP.',
  'BB........BB',
  'BB........BB',
  '............',
];

const ENEMY_SPRITE = [
  '...HHHH...',
  '..HHHHHH..',
  '.HHSSSSHH.',
  '.HSSESSSH.',
  '..SSSSSS..',
  '...SSSS...',
  '..BBBBBB..',
  '.BBBBBBBB.',
  '.B.BBBB.B.',
  '...B..B...',
  '..BB..BB..',
  '.BB....BB.',
];

const RICK_SCALE = 3;
const ENEMY_SCALE = 4;

function drawPixelSprite(
  context: CanvasRenderingContext2D,
  sprite: string[],
  palette: Record<string, string>,
  x: number,
  y: number,
  scale: number,
): void {
  for (let row = 0; row < sprite.length; row += 1) {
    for (let column = 0; column < sprite[row].length; column += 1) {
      const pixel = sprite[row][column];
      if (pixel === '.') continue;
      context.fillStyle = palette[pixel] ?? '#ff00ff';
      context.fillRect(x + column * scale, y + row * scale, scale, scale);
    }
  }
}

function enemyPalette(theme: Theme): Record<string, string> {
  if (theme === 'egypt') return { H: '#8b5a9e', S: '#efb18a', E: '#111111', B: '#5b3b24' };
  if (theme === 'castle') return { H: '#9aa0aa', S: '#efb18a', E: '#111111', B: '#4c505a' };
  if (theme === 'missile') return { H: '#c44b45', S: '#efb18a', E: '#111111', B: '#596572' };
  return { H: '#3e7d32', S: '#efb18a', E: '#111111', B: '#5b3b24' };
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(value, max));
}

export class Renderer {
  private readonly context: CanvasRenderingContext2D;

  constructor(canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D is not available');
    this.context = context;
    canvas.width = VIEW_WIDTH;
    canvas.height = VIEW_HEIGHT;
    this.context.imageSmoothingEnabled = false;
  }

  render(state: GameState, level: LevelDefinition): void {
    const cameraX = this.cameraX(state, level);
    this.drawBackground(level.theme, cameraX);
    this.context.save();
    this.context.translate(-cameraX, 0);
    this.drawLadders(level);
    this.drawTiles(level, cameraX);
    this.drawExit(level, state.remainingGems.length === 0);
    this.drawGems(state);
    this.drawEnemies(state);
    this.drawPlayer(state);
    this.context.restore();
  }

  private cameraX(state: GameState, level: LevelDefinition): number {
    const max = Math.max(0, level.width * TILE_SIZE - VIEW_WIDTH);
    return clamp(state.player.x * TILE_SIZE - VIEW_WIDTH * 0.35, 0, max);
  }

  private drawBackground(theme: Theme, cameraX: number): void {
    const palette = PALETTES[theme];
    this.context.fillStyle = '#000000';
    this.context.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    this.drawBrickWall(palette, cameraX);
    this.drawPillars(palette, cameraX);
  }

  private drawBrickWall(palette: Palette, cameraX: number): void {
    const brickWidth = 64;
    const brickHeight = 16;
    const offset = -((cameraX * 0.35) % brickWidth);
    for (let row = 0; row < VIEW_HEIGHT / brickHeight; row += 1) {
      const y = row * brickHeight;
      const shift = offset + (row % 2 ? brickWidth / 2 : 0);
      for (let x = shift - brickWidth; x < VIEW_WIDTH + brickWidth; x += brickWidth) {
        this.context.fillStyle = row % 3 === 0 ? palette.brickLight : palette.brick;
        this.context.fillRect(x, y, brickWidth - 2, brickHeight - 2);
        this.context.fillStyle = palette.brickDark;
        this.context.fillRect(x, y + brickHeight - 3, brickWidth, 3);
        this.context.fillRect(x + brickWidth - 2, y, 2, brickHeight);
        this.context.fillStyle = '#555555';
        this.context.globalAlpha = 0.18;
        this.context.fillRect(x + 3, y + 2, brickWidth - 10, 2);
        this.context.globalAlpha = 1;
      }
    }
  }

  private drawPillars(palette: Palette, cameraX: number): void {
    for (let worldX = 160; worldX < 4000; worldX += 384) {
      const x = worldX - cameraX;
      if (x < -64 || x > VIEW_WIDTH) continue;
      this.context.fillStyle = palette.metalDark;
      this.context.fillRect(x, 64, 48, VIEW_HEIGHT - 64);
      this.context.fillStyle = palette.metal;
      this.context.fillRect(x + 6, 64, 30, VIEW_HEIGHT - 64);
      this.context.fillStyle = '#d0d0d0';
      this.context.fillRect(x + 10, 64, 5, VIEW_HEIGHT - 64);
      this.context.fillStyle = palette.metalDark;
      this.context.fillRect(x + 35, 64, 7, VIEW_HEIGHT - 64);
    }
  }

  private drawLadders(level: LevelDefinition): void {
    const palette = PALETTES[level.theme];
    for (let x = 3; x < level.width - 1; x += 7) {
      let platformY = -1;
      for (let y = 5; y < 15; y += 1) {
        if (level.tiles[y][x] === '=') {
          platformY = y;
          break;
        }
      }
      if (platformY < 0) continue;
      for (let y = platformY + 1; y < 15; y += 1) {
        if (level.tiles[y][x] !== ' ' || level.tiles[y][x + 1] !== ' ') continue;
        this.drawLadder(x * TILE_SIZE + 8, y * TILE_SIZE, palette.ladder);
      }
    }
  }

  private drawLadder(x: number, y: number, color: string): void {
    this.context.fillStyle = color;
    this.context.fillRect(x, y, 2, TILE_SIZE);
    this.context.fillRect(x + 14, y, 2, TILE_SIZE);
    for (let rung = 5; rung < TILE_SIZE; rung += 8) this.context.fillRect(x, y + rung, 16, 2);
  }

  private drawTiles(level: LevelDefinition, cameraX: number): void {
    const first = Math.max(0, Math.floor(cameraX / TILE_SIZE) - 1);
    const last = Math.min(level.width - 1, Math.ceil((cameraX + VIEW_WIDTH) / TILE_SIZE) + 1);
    for (let y = 0; y < level.height; y += 1) {
      for (let x = first; x <= last; x += 1) {
        const tile = level.tiles[y][x] as ' ' | '#' | '=' | '^' | '~';
        if (tile === ' ') continue;
        if (tile === '#') this.drawBlock(level.theme, x, y);
        else if (tile === '=') this.drawPlatform(level.theme, x, y);
        else if (tile === '^') this.drawSpikes(level.theme, x, y);
        else this.drawPit(level.theme, x, y);
      }
    }
  }

  private drawBlock(theme: Theme, x: number, y: number): void {
    const palette = PALETTES[theme];
    const px = x * TILE_SIZE;
    const py = y * TILE_SIZE;
    this.context.fillStyle = palette.tileDark;
    this.context.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    this.context.fillStyle = palette.tile;
    this.context.fillRect(px + 2, py + 2, 28, 28);
    this.context.fillStyle = palette.tileLight;
    this.context.fillRect(px + 3, py + 3, 26, 3);
    this.context.fillRect(px + 3, py + 3, 3, 26);
    this.context.fillStyle = palette.tileInset;
    this.context.fillRect(px + 7, py + 7, 18, 18);
    this.context.fillStyle = palette.tile;
    this.context.fillRect(px + 9, py + 9, 14, 14);
    this.context.fillStyle = palette.tileLight;
    this.context.fillRect(px + 4, py + 4, 3, 3);
    this.context.fillRect(px + 25, py + 4, 3, 3);
    this.context.fillRect(px + 4, py + 25, 3, 3);
    this.context.fillRect(px + 25, py + 25, 3, 3);
    this.context.strokeStyle = palette.tileDark;
    this.context.lineWidth = 2;
    this.context.beginPath();
    if ((x + y) % 2 === 0) {
      this.context.moveTo(px + 11, py + 11);
      this.context.lineTo(px + 20, py + 11);
      this.context.lineTo(px + 20, py + 20);
      this.context.lineTo(px + 14, py + 20);
    } else {
      this.context.moveTo(px + 20, py + 11);
      this.context.lineTo(px + 11, py + 11);
      this.context.lineTo(px + 11, py + 20);
      this.context.lineTo(px + 18, py + 20);
    }
    this.context.stroke();
  }

  private drawPlatform(theme: Theme, x: number, y: number): void {
    const palette = PALETTES[theme];
    const px = x * TILE_SIZE;
    const py = y * TILE_SIZE;
    this.context.fillStyle = palette.metalDark;
    this.context.fillRect(px, py + 5, TILE_SIZE, 25);
    this.context.fillStyle = palette.metal;
    this.context.fillRect(px, py, TILE_SIZE, 7);
    this.context.fillStyle = '#d7d7d7';
    this.context.fillRect(px, py, TILE_SIZE, 2);
    this.context.fillStyle = palette.hazard;
    this.context.fillRect(px + 3, py + 7, 26, 2);
    this.context.fillStyle = palette.metalDark;
    this.context.fillRect(px + 4, py + 10, 3, 20);
    this.context.fillRect(px + 25, py + 10, 3, 20);
  }

  private drawSpikes(theme: Theme, x: number, y: number): void {
    const palette = PALETTES[theme];
    const px = x * TILE_SIZE;
    const py = y * TILE_SIZE;
    this.context.fillStyle = '#090909';
    this.context.fillRect(px, py + 24, TILE_SIZE, 8);
    this.context.fillStyle = palette.hazard;
    for (let spike = 0; spike < 4; spike += 1) {
      const left = px + spike * 8;
      this.context.beginPath();
      this.context.moveTo(left, py + TILE_SIZE);
      this.context.lineTo(left + 4, py + 5);
      this.context.lineTo(left + 8, py + TILE_SIZE);
      this.context.closePath();
      this.context.fill();
    }
  }

  private drawPit(theme: Theme, x: number, y: number): void {
    const palette = PALETTES[theme];
    const px = x * TILE_SIZE;
    const py = y * TILE_SIZE;
    this.context.fillStyle = '#050505';
    this.context.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    this.context.fillStyle = palette.hazard;
    this.context.fillRect(px, py + 22, TILE_SIZE, 10);
    this.context.fillStyle = '#ffb14a';
    for (let stripe = 0; stripe < 4; stripe += 1) this.context.fillRect(px + stripe * 8, py + 22, 4, 3);
  }

  private drawExit(level: LevelDefinition, unlocked: boolean): void {
    const palette = PALETTES[level.theme];
    const x = level.exit.x * TILE_SIZE;
    const y = level.exit.y * TILE_SIZE;
    const width = level.exit.width * TILE_SIZE;
    const height = level.exit.height * TILE_SIZE;
    this.context.fillStyle = palette.metalDark;
    this.context.fillRect(x - 5, y - 5, width + 10, height + 5);
    this.context.fillStyle = palette.metal;
    this.context.fillRect(x, y, width, height);
    this.context.fillStyle = '#080b10';
    this.context.fillRect(x + 7, y + 8, width - 14, height - 8);
    this.context.fillStyle = unlocked ? '#65d68a' : '#d36b62';
    this.context.fillRect(x + width / 2 - 3, y + height / 2, 6, 6);
    this.context.font = 'bold 10px monospace';
    this.context.textAlign = 'center';
    this.context.fillStyle = unlocked ? '#b8f5c9' : '#f4b0a4';
    this.context.fillText(unlocked ? 'SORTIE' : 'VERROUILLÉ', x + width / 2, y - 12);
  }

  private drawGems(state: GameState): void {
    for (const gem of state.remainingGems) {
      const x = gem.x * TILE_SIZE;
      const y = gem.y * TILE_SIZE;
      this.context.fillStyle = '#6b2d0b';
      this.context.beginPath();
      this.context.moveTo(x, y - 12);
      this.context.lineTo(x + 11, y);
      this.context.lineTo(x, y + 12);
      this.context.lineTo(x - 11, y);
      this.context.closePath();
      this.context.fill();
      this.context.fillStyle = '#ff9f1c';
      this.context.beginPath();
      this.context.moveTo(x, y - 9);
      this.context.lineTo(x + 8, y);
      this.context.lineTo(x, y + 9);
      this.context.lineTo(x - 8, y);
      this.context.closePath();
      this.context.fill();
      this.context.fillStyle = '#fff0a0';
      this.context.fillRect(x - 2, y - 6, 4, 5);
    }
  }

  private drawEnemies(state: GameState): void {
    const palette = enemyPalette(state.theme);
    for (const enemy of state.enemies) {
      if (!enemy.alive) continue;
      const centerX = (enemy.x + ENEMY_WIDTH / 2) * TILE_SIZE;
      const bottom = (enemy.y + ENEMY_HEIGHT) * TILE_SIZE;
      this.context.save();
      const spriteHeight = ENEMY_SPRITE.length * ENEMY_SCALE;
      this.context.translate(centerX, bottom - spriteHeight);
      this.context.scale(enemy.direction, 1);
      drawPixelSprite(this.context, ENEMY_SPRITE, palette, -10 * ENEMY_SCALE / 2, 0, ENEMY_SCALE);
      if (state.theme === 'missile') {
        this.context.fillStyle = '#a7b0b5';
        this.context.fillRect(-4, -10, 8, 10);
        this.context.fillStyle = '#ef6461';
        this.context.fillRect(-6, -14, 12, 5);
      }
      this.context.restore();
    }
  }

  private drawPlayer(state: GameState): void {
    const player = state.player;
    const centerX = (player.x + PLAYER_WIDTH / 2) * TILE_SIZE;
    const bottom = (player.y + PLAYER_HEIGHT) * TILE_SIZE;
    const bob = player.onGround && Math.abs(player.vx) > 0 ? Math.round(Math.sin(state.elapsed * 18)) : 0;
    this.context.save();
    const spriteHeight = RICK_SPRITE.length * RICK_SCALE;
    this.context.translate(centerX, bottom - spriteHeight + bob);
    this.context.scale(player.facing, 1);
    drawPixelSprite(this.context, RICK_SPRITE, RICK_PALETTE, -12 * RICK_SCALE / 2, 0, RICK_SCALE);
    this.context.fillStyle = '#151a20';
    this.context.fillRect(10, 29, 14, 6);
    this.context.fillStyle = RICK_PALETTE.G;
    this.context.fillRect(11, 29, 13, 4);
    this.context.fillStyle = '#6e4a2c';
    this.context.fillRect(10, 33, 5, 7);
    this.context.restore();
  }
}
