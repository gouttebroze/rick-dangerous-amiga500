import { describe, expect, it } from 'vitest';
import { InputManager } from '../src/engine/input';

describe('InputManager', () => {
  it('combines virtual touch controls', () => {
    const input = new InputManager();
    input.setVirtual('right', true);
    input.setVirtual('jump', true);
    expect(input.getState()).toEqual({ left: false, right: true, jump: true });
    input.setVirtual('right', false);
    expect(input.getState().right).toBe(false);
    input.reset();
    expect(input.getState()).toEqual({ left: false, right: false, jump: false });
  });
});
