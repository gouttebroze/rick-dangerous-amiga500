import {
  ENEMY_HEIGHT,
  ENEMY_WIDTH,
  PLAYER_WIDTH,
  type GameState,
  type LevelDefinition,
  type Theme,
} from '../engine/types';

export const TILE_SIZE = 32;
export const VIEW_WIDTH = 960;
export const VIEW_HEIGHT = 576;

interface Palette {
  skyTop: string;
  skyBottom: string;
  ground: string;
  groundDark: string;
  groundLight: string;
  platform: string;
  accent: string;
  hazard: string;
}

const PALETTES: Record<Theme, Palette> = {
  amazon: {
    skyTop: '#69b9d1', skyBottom: '#d6e6a0', ground: '#527a3c', groundDark: '#2e4928',
    groundLight: '#83a84e', platform: '#8b6740', accent: '#f4d35e', hazard: '#3b9c78',
  },
  egypt: {
    skyTop: '#c56f4e', skyBottom: '#f2c879', ground: '#b98545', groundDark: '#71502f',
    groundLight: '#e0b66c', platform: '#9b6b3e', accent: '#ffe08a', hazard: '#d95d39',
  },
  castle: {
    skyTop: '#171b35', skyBottom: '#4b4965', ground: '#515363', groundDark: '#292b3a',
    groundLight: '#85849a', platform: '#6c5260', accent: '#d6b46a', hazard: '#b84b62',
  },
  missile: {
    skyTop: '#101a35', skyBottom: '#28364e', ground: '#46566a', groundDark: '#202c3d',
    groundLight: '#728499', platform: '#536477', accent: '#ef6461', hazard: '#ef6461',
  },
};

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
    this.drawTiles(level, cameraX);
    this.drawExit(level, state.remainingGems.length === 0);
    this.drawGems(state);
    this.drawEnemies(state);
    this.drawPlayer(state);
    this.context.restore();
    this.drawVignette();
  }

  private cameraX(state: GameState, level: LevelDefinition): number {
    const max = Math.max(0, level.width * TILE_SIZE - VIEW_WIDTH);
    return clamp(state.player.x * TILE_SIZE - VIEW_WIDTH * 0.35, 0, max);
  }

  private drawBackground(theme: Theme, cameraX: number): void {
    const palette = PALETTES[theme];
    const gradient = this.context.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
    gradient.addColorStop(0, palette.skyTop);
    gradient.addColorStop(1, palette.skyBottom);
    this.context.fillStyle = gradient;
    this.context.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

    if (theme === 'amazon') this.drawAmazonBackground(cameraX, palette);
    if (theme === 'egypt') this.drawEgyptBackground(cameraX, palette);
    if (theme === 'castle') this.drawCastleBackground(cameraX, palette);
    if (theme === 'missile') this.drawMissileBackground(cameraX, palette);
  }

  private drawAmazonBackground(cameraX: number, palette: Palette): void {
    this.context.fillStyle = '#ffe680';
    this.context.beginPath();
    this.context.arc(790, 92, 42, 0, Math.PI * 2);
    this.context.fill();
    this.drawHills('#6c9b68', 300, 55, 0.12, cameraX);
    this.drawHills('#4d7c50', 390, 75, 0.25, cameraX);
    for (let index = 0; index < 12; index += 1) {
      const x = ((index * 173 - cameraX * 0.35) % 1200 + 1200) % 1200 - 120;
      const y = 365 + (index % 3) * 28;
      this.context.fillStyle = '#4b3828';
      this.context.fillRect(x, y, 12, 115);
      this.context.fillStyle = index % 2 ? '#2f6a43' : '#3d7d49';
      this.context.beginPath();
      this.context.arc(x + 6, y - 8, 42 + (index % 2) * 8, 0, Math.PI * 2);
      this.context.fill();
    }
    this.context.fillStyle = palette.groundDark;
    this.context.fillRect(0, 500, VIEW_WIDTH, 76);
  }

  private drawEgyptBackground(cameraX: number, palette: Palette): void {
    this.context.fillStyle = '#ffe0a3';
    this.context.beginPath();
    this.context.arc(780, 100, 48, 0, Math.PI * 2);
    this.context.fill();
    this.drawPyramid(170 - cameraX * 0.12, 390, 250, 190, '#b47845');
    this.drawPyramid(570 - cameraX * 0.18, 420, 310, 230, '#c58b50');
    this.drawPyramid(940 - cameraX * 0.1, 405, 220, 170, '#a96b40');
    this.context.fillStyle = '#d9a45c';
    this.context.beginPath();
    this.context.moveTo(0, 480);
    for (let x = 0; x <= VIEW_WIDTH; x += 80) {
      this.context.lineTo(x, 450 + Math.sin((x + cameraX * 0.2) * 0.012) * 35);
    }
    this.context.lineTo(VIEW_WIDTH, VIEW_HEIGHT);
    this.context.lineTo(0, VIEW_HEIGHT);
    this.context.fill();
    this.context.fillStyle = palette.groundDark;
    this.context.fillRect(0, 530, VIEW_WIDTH, 46);
  }

  private drawCastleBackground(cameraX: number, palette: Palette): void {
    this.context.fillStyle = '#d9d4b0';
    this.context.beginPath();
    this.context.arc(790, 92, 38, 0, Math.PI * 2);
    this.context.fill();
    this.drawHills('#292d46', 355, 90, 0.16, cameraX);
    for (let index = 0; index < 7; index += 1) {
      const x = index * 190 - ((cameraX * 0.25) % 190) - 100;
      const height = 150 + (index % 3) * 45;
      this.context.fillStyle = index % 2 ? '#252839' : '#303247';
      this.context.fillRect(x, 440 - height, 110, height + 100);
      this.context.fillRect(x - 18, 400 - height, 34, 140);
      this.context.fillRect(x + 94, 380 - height, 34, 160);
      this.context.fillStyle = palette.accent;
      this.context.fillRect(x + 42, 440 - height + 35, 14, 24);
    }
    this.context.fillStyle = '#171a29';
    this.context.fillRect(0, 520, VIEW_WIDTH, 56);
  }

  private drawMissileBackground(cameraX: number, palette: Palette): void {
    this.context.fillStyle = '#d5e6ff';
    for (let index = 0; index < 45; index += 1) {
      const x = (index * 97 - cameraX * 0.08) % VIEW_WIDTH;
      const y = 35 + (index * 53) % 280;
      this.context.fillRect(x < 0 ? x + VIEW_WIDTH : x, y, index % 4 === 0 ? 3 : 2, 2);
    }
    for (let index = 0; index < 8; index += 1) {
      const x = index * 155 - ((cameraX * 0.2) % 155) - 80;
      const height = 100 + (index % 4) * 45;
      this.context.fillStyle = index % 2 ? '#1c2a40' : '#223149';
      this.context.fillRect(x, 480 - height, 120, height + 96);
      this.context.fillStyle = palette.accent;
      this.context.fillRect(x + 18, 480 - height + 18, 8, 8);
      this.context.fillRect(x + 88, 480 - height + 18, 8, 8);
    }
    this.context.fillStyle = '#111b2c';
    this.context.fillRect(0, 530, VIEW_WIDTH, 46);
  }

  private drawHills(color: string, baseY: number, amplitude: number, speed: number, cameraX: number): void {
    this.context.fillStyle = color;
    this.context.beginPath();
    this.context.moveTo(0, VIEW_HEIGHT);
    for (let x = 0; x <= VIEW_WIDTH; x += 40) {
      const y = baseY + Math.sin((x + cameraX * speed) * 0.009) * amplitude;
      this.context.lineTo(x, y);
    }
    this.context.lineTo(VIEW_WIDTH, VIEW_HEIGHT);
    this.context.closePath();
    this.context.fill();
  }

  private drawPyramid(x: number, baseY: number, width: number, height: number, color: string): void {
    this.context.fillStyle = color;
    this.context.beginPath();
    this.context.moveTo(x, baseY);
    this.context.lineTo(x + width / 2, baseY - height);
    this.context.lineTo(x + width, baseY);
    this.context.closePath();
    this.context.fill();
    this.context.strokeStyle = '#8e5b38';
    this.context.lineWidth = 3;
    for (let line = 1; line < 6; line += 1) {
      const y = baseY - (height * line) / 6;
      const half = (width / 2) * (line / 6);
      this.context.beginPath();
      this.context.moveTo(x + width / 2 - half, y);
      this.context.lineTo(x + width / 2 + half, y);
      this.context.stroke();
    }
  }

  private drawTiles(level: LevelDefinition, cameraX: number): void {
    const first = Math.max(0, Math.floor(cameraX / TILE_SIZE) - 1);
    const last = Math.min(level.width - 1, Math.ceil((cameraX + VIEW_WIDTH) / TILE_SIZE) + 1);
    for (let y = 0; y < level.height; y += 1) {
      for (let x = first; x <= last; x += 1) {
        const tile = level.tiles[y][x] as ' ' | '#' | '=' | '^' | '~';
        if (tile === ' ') continue;
        if (tile === '#' || tile === '=') this.drawSolidTile(level.theme, x, y, tile === '=');
        else if (tile === '^') this.drawSpikes(level.theme, x, y);
        else this.drawPit(level.theme, x, y);
      }
    }
  }

  private drawSolidTile(theme: Theme, x: number, y: number, platform: boolean): void {
    const palette = PALETTES[theme];
    const px = x * TILE_SIZE;
    const py = y * TILE_SIZE;
    this.context.fillStyle = platform ? palette.platform : palette.ground;
    this.context.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    this.context.fillStyle = platform ? palette.groundLight : palette.groundLight;
    this.context.fillRect(px, py, TILE_SIZE, 5);
    this.context.fillStyle = palette.groundDark;
    this.context.fillRect(px, py + TILE_SIZE - 5, TILE_SIZE, 5);
    this.context.strokeStyle = palette.groundDark;
    this.context.lineWidth = 2;
    this.context.beginPath();
    this.context.moveTo(px, py + 16);
    this.context.lineTo(px + TILE_SIZE, py + 16);
    this.context.moveTo(px + (x % 2 ? 10 : 22), py + 5);
    this.context.lineTo(px + (x % 2 ? 10 : 22), py + 16);
    this.context.stroke();
  }

  private drawSpikes(theme: Theme, x: number, y: number): void {
    const palette = PALETTES[theme];
    const px = x * TILE_SIZE;
    const py = y * TILE_SIZE;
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
    this.context.fillStyle = theme === 'missile' ? '#7d2638' : palette.hazard;
    this.context.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    this.context.strokeStyle = theme === 'missile' ? '#ff9b71' : '#b4e3b0';
    this.context.lineWidth = 3;
    this.context.beginPath();
    this.context.moveTo(px, py + 10);
    this.context.quadraticCurveTo(px + 8, py + 2, px + 16, py + 10);
    this.context.quadraticCurveTo(px + 24, py + 18, px + 32, py + 10);
    this.context.stroke();
  }

  private drawExit(level: LevelDefinition, unlocked: boolean): void {
    const x = level.exit.x * TILE_SIZE;
    const y = level.exit.y * TILE_SIZE;
    const width = level.exit.width * TILE_SIZE;
    const height = level.exit.height * TILE_SIZE;
    this.context.fillStyle = '#20242d';
    this.context.fillRect(x - 5, y - 5, width + 10, height + 5);
    this.context.fillStyle = unlocked ? '#65d68a' : '#d36b62';
    this.context.fillRect(x, y, width, height);
    this.context.fillStyle = '#263238';
    this.context.fillRect(x + 7, y + 8, width - 14, height - 8);
    this.context.fillStyle = unlocked ? '#b8f5c9' : '#f4b0a4';
    this.context.fillRect(x + width / 2 - 3, y + height / 2, 6, 6);
    this.context.font = 'bold 12px monospace';
    this.context.textAlign = 'center';
    this.context.fillText(unlocked ? 'SORTIE' : 'VERROUILLÉ', x + width / 2, y - 12);
  }

  private drawGems(state: GameState): void {
    for (const gem of state.remainingGems) {
      const x = gem.x * TILE_SIZE;
      const y = gem.y * TILE_SIZE;
      this.context.save();
      this.context.shadowColor = '#fff2a8';
      this.context.shadowBlur = 12;
      this.context.fillStyle = '#fff080';
      this.context.beginPath();
      this.context.moveTo(x, y - 11);
      this.context.lineTo(x + 10, y);
      this.context.lineTo(x, y + 11);
      this.context.lineTo(x - 10, y);
      this.context.closePath();
      this.context.fill();
      this.context.restore();
      this.context.fillStyle = '#ffffff';
      this.context.beginPath();
      this.context.moveTo(x, y - 7);
      this.context.lineTo(x + 5, y - 1);
      this.context.lineTo(x, y + 2);
      this.context.lineTo(x - 5, y - 1);
      this.context.closePath();
      this.context.fill();
    }
  }

  private drawEnemies(state: GameState): void {
    for (const enemy of state.enemies) {
      if (!enemy.alive) continue;
      const x = enemy.x * TILE_SIZE;
      const y = enemy.y * TILE_SIZE;
      const width = ENEMY_WIDTH * TILE_SIZE;
      const height = ENEMY_HEIGHT * TILE_SIZE;
      const color = state.theme === 'amazon' ? '#8bc34a' : state.theme === 'egypt' ? '#b58ac2' : state.theme === 'castle' ? '#b0b4c4' : '#ef6461';
      this.context.fillStyle = color;
      if (state.theme === 'missile') {
        this.context.fillRect(x + 3, y + 8, width - 6, height - 12);
        this.context.fillRect(x - 5, y + 12, 8, 5);
        this.context.fillRect(x + width - 3, y + 12, 8, 5);
      } else {
        this.context.beginPath();
        this.context.arc(x + width / 2, y + height / 2, width / 2, 0, Math.PI * 2);
        this.context.fill();
      }
      this.context.fillStyle = '#151821';
      this.context.fillRect(x + 7, y + 8, 5, 5);
      this.context.fillRect(x + width - 12, y + 8, 5, 5);
    }
  }

  private drawPlayer(state: GameState): void {
    const player = state.player;
    const width = PLAYER_WIDTH * TILE_SIZE;
    const x = player.x * TILE_SIZE;
    const y = player.y * TILE_SIZE;
    const step = player.onGround ? Math.sin(state.elapsed * 18) * 3 : 0;
    this.context.save();
    this.context.translate(x + width / 2, y);
    this.context.scale(player.facing, 1);
    this.context.translate(-width / 2, 0);
    this.context.fillStyle = '#3b2a20';
    this.context.fillRect(3, 0, width - 6, 7);
    this.context.fillRect(7, -5, width - 14, 6);
    this.context.fillStyle = '#e6b88a';
    this.context.fillRect(6, 7, width - 12, 10);
    this.context.fillStyle = '#202536';
    this.context.fillRect(width - 10, 10, 3, 3);
    this.context.fillStyle = '#d65b45';
    this.context.fillRect(4, 17, width - 8, 13);
    this.context.fillStyle = '#e6b88a';
    this.context.fillRect(0, 18 + step, 5, 12);
    this.context.fillRect(width - 5, 18 - step, 5, 12);
    this.context.fillStyle = '#293b67';
    this.context.fillRect(5, 30, 7, 10 + step);
    this.context.fillRect(width - 12, 30 - step, 7, 10 - step);
    this.context.fillStyle = '#171a24';
    this.context.fillRect(3, 39 + step, 10, 4);
    this.context.fillRect(width - 13, 39 - step, 10, 4);
    this.context.restore();
  }

  private drawVignette(): void {
    const gradient = this.context.createRadialGradient(VIEW_WIDTH / 2, VIEW_HEIGHT / 2, 180, VIEW_WIDTH / 2, VIEW_HEIGHT / 2, 650);
    gradient.addColorStop(0, 'rgba(0,0,0,0)');
    gradient.addColorStop(1, 'rgba(5,8,18,0.35)');
    this.context.fillStyle = gradient;
    this.context.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  }
}
