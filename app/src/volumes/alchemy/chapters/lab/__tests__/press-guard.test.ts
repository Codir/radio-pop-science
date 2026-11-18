import { describe, expect, it } from 'vitest';
import type { ButtonSpec } from '@/hud';
import { MOTION } from '@/style';
import { ARM_S, buttonRow } from '../parts/press-guard';

/** A row of two buttons whose visibility the test sets, on a clock the test moves; `pressed` counts the clicks. */
function makeRow() {
  const clock = { time: 10 };
  const row = buttonRow(clock);
  const on = { a: true, b: false };
  const pressed = { a: 0, b: 0 };
  const make = (id: 'a' | 'b'): ButtonSpec =>
    row.guard({ type: 'button', id, label: id, primary: id === 'a', onClick: () => pressed[id]++, visible: () => on[id] });
  const buttons = { a: make('a'), b: make('b') };
  const poll = (): void => {
    for (const b of Object.values(buttons)) (b.visible as () => boolean)();
  };
  /** One HUD frame `dt` later: the HUD polls every `visible`. */
  const frame = (dt: number): void => {
    clock.time += dt;
    poll();
  };
  return { clock, row, on, pressed, buttons, poll, frame };
}

describe('press guard', () => {
  it('keeps the button as it is, apart from `visible` and `onClick`', () => {
    const { buttons } = makeRow();
    expect(buttons.a).toMatchObject({ type: 'button', id: 'a', label: 'a', primary: true });
    expect((buttons.a.visible as () => boolean)()).toBe(true);
    expect((buttons.b.visible as () => boolean)()).toBe(false);
  });

  it('lets a press through at once when nothing changed (the first poll only learns the state)', () => {
    const { buttons, pressed, poll } = makeRow();
    poll();
    buttons.a.onClick();
    expect(pressed.a).toBe(1);
  });

  it(`ignores presses on a button that has just come, for ${ARM_S} s of engine time`, () => {
    const { buttons, on, pressed, frame } = makeRow();
    frame(0);
    on.b = true;
    frame(1 / 60);
    frame(0.15);
    buttons.b.onClick(); // the second click of a double-click
    expect(pressed.b).toBe(0);
    frame(ARM_S - 0.15 - 0.01);
    buttons.b.onClick();
    expect(pressed.b).toBe(0);
    frame(0.02);
    buttons.b.onClick();
    expect(pressed.b).toBe(1);
  });

  it('holds the whole row: a newcomer may have pushed the others to new places', () => {
    const { buttons, on, pressed, frame } = makeRow();
    frame(0);
    on.b = true;
    frame(1 / 60);
    frame(0.1);
    buttons.a.onClick();
    expect(pressed.a).toBe(0);
    frame(ARM_S);
    buttons.a.onClick();
    expect(pressed.a).toBe(1);
  });

  it('holds the row until its fade has ended and the rows have closed up, then the same time again', () => {
    const { buttons, on, pressed, frame } = makeRow();
    on.b = true;
    frame(0);
    on.b = false; // «b» goes: it fades, then gives its place back
    frame(1 / 60);
    frame(MOTION.disappear.duration + 0.05); // the rows have just closed up under a resting pointer
    buttons.a.onClick();
    expect(pressed.a).toBe(0);
    frame(ARM_S);
    buttons.a.onClick();
    expect(pressed.a).toBe(1);
  });

  it('learns afresh after the row was off screen (another step was shown): nothing moved in a dock built anew', () => {
    const { buttons, on, pressed, frame } = makeRow();
    frame(0);
    on.b = true; // changed while nobody polled…
    frame(5); // …and the step comes back five seconds later
    buttons.b.onClick();
    expect(pressed.b).toBe(1);
  });

  it('counts on the clock it is given, never on wall time', () => {
    const { buttons, on, pressed, frame } = makeRow();
    frame(0);
    on.b = true;
    frame(0); // a frozen clock: however long the reader waits in real time, the row has not settled
    for (let i = 0; i < 1000; i++) buttons.b.onClick();
    expect(pressed.b).toBe(0);
  });

  it('keeps rows apart', () => {
    const clock = { time: 0 };
    const top = buttonRow(clock);
    const bottom = buttonRow(clock);
    let shown = false;
    let pressed = 0;
    const comer = top.guard({ type: 'button', id: 'x', label: 'x', onClick: () => undefined, visible: () => shown });
    const other = bottom.guard({ type: 'button', id: 'y', label: 'y', onClick: () => pressed++ });
    (comer.visible as () => boolean)();
    shown = true;
    (comer.visible as () => boolean)();
    other.onClick();
    expect(pressed).toBe(1);
  });
});
