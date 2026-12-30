import type { InputState } from './types';

type InputAction = keyof InputState;

const LEFT_KEYS = new Set(['ArrowLeft', 'KeyA']);
const RIGHT_KEYS = new Set(['ArrowRight', 'KeyD']);
const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const GAME_KEYS = new Set([...LEFT_KEYS, ...RIGHT_KEYS, ...JUMP_KEYS]);

export class InputManager {
  private readonly keys = new Set<string>();
  private readonly virtual = new Set<InputAction>();
  private attached = false;

  private readonly keyDown = (event: KeyboardEvent): void => {
    if (!GAME_KEYS.has(event.code)) return;
    event.preventDefault();
    this.keys.add(event.code);
  };

  private readonly keyUp = (event: KeyboardEvent): void => {
    if (!GAME_KEYS.has(event.code)) return;
    event.preventDefault();
    this.keys.delete(event.code);
  };

  private readonly blur = (): void => this.reset();

  attach(): void {
    if (this.attached || typeof window === 'undefined') return;
    window.addEventListener('keydown', this.keyDown);
    window.addEventListener('keyup', this.keyUp);
    window.addEventListener('blur', this.blur);
    this.attached = true;
  }

  detach(): void {
    if (!this.attached || typeof window === 'undefined') return;
    window.removeEventListener('keydown', this.keyDown);
    window.removeEventListener('keyup', this.keyUp);
    window.removeEventListener('blur', this.blur);
    this.attached = false;
  }

  setVirtual(action: InputAction, pressed: boolean): void {
    if (pressed) this.virtual.add(action);
    else this.virtual.delete(action);
  }

  getState(): InputState {
    const down = (codes: Set<string>): boolean => [...codes].some((code) => this.keys.has(code));
    return {
      left: down(LEFT_KEYS) || this.virtual.has('left'),
      right: down(RIGHT_KEYS) || this.virtual.has('right'),
      jump: down(JUMP_KEYS) || this.virtual.has('jump'),
    };
  }

  reset(): void {
    this.keys.clear();
    this.virtual.clear();
  }
}
