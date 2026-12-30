import { GameEngine } from '../engine/game';
import { InputManager } from '../engine/input';
import { LEVELS } from '../engine/levels';
import type { GameState, InputState } from '../engine/types';
import { Renderer } from './renderer';

const STEP = 1 / 60;

interface UiElements {
  canvas: HTMLCanvasElement;
  overlay: HTMLDivElement;
  overlayTitle: HTMLHeadingElement;
  overlayText: HTMLParagraphElement;
  overlayPrimary: HTMLButtonElement;
  overlaySecondary: HTMLButtonElement;
  levelSelect: HTMLDivElement;
  pauseButton: HTMLButtonElement;
  restartButton: HTMLButtonElement;
  menuButton: HTMLButtonElement;
  hudLevel: HTMLElement;
  hudGems: HTMLElement;
  hudScore: HTMLElement;
  hudLives: HTMLElement;
}

function requiredElement<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing element #${id}`);
  return element as T;
}

export class GameController {
  private readonly engine = new GameEngine();
  private readonly input = new InputManager();
  private readonly ui: UiElements;
  private readonly renderer: Renderer;
  private started = false;
  private menuOpen = false;
  private mounted = false;
  private lastTime = 0;
  private accumulator = 0;
  private lastStatus: GameState['status'] | null = null;
  private animationFrame = 0;

  constructor() {
    this.ui = {
      canvas: requiredElement<HTMLCanvasElement>('game-canvas'),
      overlay: requiredElement<HTMLDivElement>('overlay'),
      overlayTitle: requiredElement<HTMLHeadingElement>('overlay-title'),
      overlayText: requiredElement<HTMLParagraphElement>('overlay-text'),
      overlayPrimary: requiredElement<HTMLButtonElement>('overlay-primary'),
      overlaySecondary: requiredElement<HTMLButtonElement>('overlay-secondary'),
      levelSelect: requiredElement<HTMLDivElement>('level-select'),
      pauseButton: requiredElement<HTMLButtonElement>('pause-button'),
      restartButton: requiredElement<HTMLButtonElement>('restart-button'),
      menuButton: requiredElement<HTMLButtonElement>('menu-button'),
      hudLevel: requiredElement<HTMLElement>('hud-level'),
      hudGems: requiredElement<HTMLElement>('hud-gems'),
      hudScore: requiredElement<HTMLElement>('hud-score'),
      hudLives: requiredElement<HTMLElement>('hud-lives'),
    };
    this.renderer = new Renderer(this.ui.canvas);
    this.buildLevelSelect();
    this.bindEvents();
    this.showMenu();
  }

  mount(): void {
    if (this.mounted) return;
    this.mounted = true;
    this.input.attach();
    window.addEventListener('keydown', this.shortcut);
    this.animationFrame = requestAnimationFrame(this.frame);
  }

  destroy(): void {
    if (!this.mounted) return;
    this.mounted = false;
    cancelAnimationFrame(this.animationFrame);
    this.input.detach();
    window.removeEventListener('keydown', this.shortcut);
  }

  private readonly frame = (time: number): void => {
    const dt = this.lastTime === 0 ? 0 : Math.min((time - this.lastTime) / 1000, 0.1);
    this.lastTime = time;
    if (this.started && !this.menuOpen && this.engine.getState().status === 'playing') {
      this.accumulator += dt;
      while (this.accumulator >= STEP) {
        this.engine.update(STEP, this.input.getState());
        this.accumulator -= STEP;
      }
    } else {
      this.accumulator = 0;
    }

    const state = this.engine.getState();
    this.renderer.render(state, this.engine.getLevel());
    this.updateHud(state);
    this.syncOverlay(state);
    this.animationFrame = requestAnimationFrame(this.frame);
  };

  private readonly shortcut = (event: KeyboardEvent): void => {
    if (event.repeat) return;
    if (event.code === 'KeyP' || event.code === 'Escape') {
      event.preventDefault();
      this.togglePause();
    } else if (event.code === 'KeyR') {
      event.preventDefault();
      this.restartLevel();
    } else if (event.code === 'Enter' && !this.ui.overlay.hidden) {
      event.preventDefault();
      this.ui.overlayPrimary.click();
    }
  };

  private buildLevelSelect(): void {
    this.ui.levelSelect.replaceChildren();
    LEVELS.forEach((level, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'level-button';
      button.textContent = `${index + 1}. ${level.name}`;
      button.addEventListener('click', () => this.startLevel(index));
      this.ui.levelSelect.append(button);
    });
  }

  private bindEvents(): void {
    this.ui.pauseButton.addEventListener('click', () => this.togglePause());
    this.ui.restartButton.addEventListener('click', () => this.restartLevel());
    this.ui.menuButton.addEventListener('click', () => this.showMenu());
    document.querySelectorAll<HTMLButtonElement>('[data-input]').forEach((button) => {
      const action = button.dataset.input as keyof InputState | undefined;
      if (!action) return;
      const release = (): void => this.input.setVirtual(action, false);
      button.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        button.setPointerCapture(event.pointerId);
        this.input.setVirtual(action, true);
      });
      button.addEventListener('pointerup', release);
      button.addEventListener('pointercancel', release);
      button.addEventListener('lostpointercapture', release);
    });
  }

  private startAdventure(): void {
    this.engine.reset();
    this.started = true;
    this.closeOverlay();
  }

  private startLevel(index: number): void {
    this.engine.loadLevel(index);
    this.started = true;
    this.closeOverlay();
  }

  private restartLevel(): void {
    this.engine.restartLevel();
    this.started = true;
    this.closeOverlay();
  }

  private nextLevel(): void {
    this.engine.nextLevel();
    this.started = true;
    this.closeOverlay();
  }

  private resume(): void {
    if (this.engine.getState().status === 'paused') this.engine.togglePause();
    this.started = true;
    this.closeOverlay();
  }

  private closeOverlay(): void {
    this.menuOpen = false;
    this.ui.overlay.hidden = true;
    this.input.reset();
    this.accumulator = 0;
    this.lastStatus = this.engine.getState().status;
    this.ui.canvas.focus();
  }

  private togglePause(): void {
    if (!this.started) return;
    if (this.menuOpen) {
      this.resume();
      return;
    }
    const status = this.engine.getState().status;
    if (status !== 'playing' && status !== 'paused') return;
    this.engine.togglePause();
    this.input.reset();
    const state = this.engine.getState();
    this.lastStatus = state.status;
    if (state.status === 'paused') this.showStatus(state);
    else this.closeOverlay();
  }

  private showMenu(): void {
    const state = this.engine.getState();
    const canResume = this.started && (state.status === 'playing' || state.status === 'paused');
    if (canResume && state.status === 'playing') this.engine.togglePause();
    this.menuOpen = true;
    this.input.reset();
    this.ui.overlay.hidden = false;
    this.ui.overlayTitle.textContent = 'CHOISIS TA MISSION';
    this.ui.overlayText.textContent = 'Quatre régions t’attendent. Chaque sortie exige tous les diamants.';
    this.ui.levelSelect.hidden = false;
    this.ui.overlaySecondary.hidden = true;
    this.ui.overlayPrimary.textContent = canResume ? 'Reprendre' : this.started ? 'Recommencer' : 'Commencer l’aventure';
    this.ui.overlayPrimary.onclick = () => {
      if (canResume) this.resume();
      else if (this.started) this.restartLevel();
      else this.startAdventure();
    };
    this.lastStatus = this.engine.getState().status;
  }

  private syncOverlay(state: GameState): void {
    if (!this.started || this.menuOpen || state.status === this.lastStatus) return;
    this.lastStatus = state.status;
    if (state.status === 'playing') {
      this.ui.overlay.hidden = true;
      return;
    }
    this.showStatus(state);
  }

  private showStatus(state: GameState): void {
    this.menuOpen = false;
    this.ui.overlay.hidden = false;
    this.ui.levelSelect.hidden = true;
    this.ui.overlaySecondary.hidden = false;
    this.ui.overlaySecondary.textContent = 'Choisir un niveau';
    this.ui.overlaySecondary.onclick = () => this.showMenu();
    if (state.status === 'paused') {
      this.ui.overlayTitle.textContent = 'PAUSE';
      this.ui.overlayText.textContent = 'La jungle peut attendre.';
      this.ui.overlayPrimary.textContent = 'Reprendre';
      this.ui.overlayPrimary.onclick = () => this.resume();
    } else if (state.status === 'level-won') {
      this.ui.overlayTitle.textContent = 'RÉGION TERMINÉE';
      this.ui.overlayText.textContent = `${state.levelName} est libérée. Score : ${state.score}.`;
      this.ui.overlayPrimary.textContent = 'Niveau suivant';
      this.ui.overlayPrimary.onclick = () => this.nextLevel();
    } else if (state.status === 'game-won') {
      this.ui.overlayTitle.textContent = 'MISSION ACCOMPLIE';
      this.ui.overlayText.textContent = `Londres est sauvée ! Score final : ${state.score}.`;
      this.ui.overlayPrimary.textContent = 'Rejouer';
      this.ui.overlayPrimary.onclick = () => this.startAdventure();
    } else if (state.status === 'game-over') {
      this.ui.overlayTitle.textContent = 'GAME OVER';
      this.ui.overlayText.textContent = 'Plus de vies. Prépare une nouvelle expédition.';
      this.ui.overlayPrimary.textContent = 'Recommencer';
      this.ui.overlayPrimary.onclick = () => this.restartLevel();
    }
  }

  private updateHud(state: GameState): void {
    const total = this.engine.getLevel().gems.length;
    const collected = total - state.remainingGems.length;
    this.ui.hudLevel.textContent = state.levelName;
    this.ui.hudGems.textContent = `${collected} / ${total}`;
    this.ui.hudScore.textContent = String(state.score);
    this.ui.hudLives.textContent = String(state.lives);
    this.ui.pauseButton.textContent = state.status === 'paused' ? 'Reprendre' : 'Pause';
  }
}
