/**
 * No press lands on a button that has only just taken its place (final review I-1): the second click of a
 * double-click must not trigger another action.
 *
 * The step's buttons share one wrapping action row, and the dock stands on the bottom of the screen. So a button
 * that appears can push every button before it up a row, and one that goes lets the rows close up when its fade
 * ends: the button under a resting pointer can be replaced by another one right after a click. The guard therefore
 * works per row: after any button of the row appears or goes, every button of that row ignores presses until
 * `ARM_S` of engine time after the row has settled — at once for a button that appears (it takes its room at
 * once), after the fade (`MOTION.disappear`) for one that goes (it gives its room back only then).
 *
 * Wrap every button of a row with `guard` (the dock wraps all of its buttons, so a new one is guarded too). The
 * row learns about a change when the HUD polls `visible`, every engine update while the step is on screen; a
 * button not polled for `STALE_S` was off screen (another step was shown), and its next poll only learns the state
 * — a step's dock is built anew on every entry, nothing moved in it. The clock is the engine's (`ctx.clock`), never
 * wall time.
 */
import type { ButtonSpec } from '@/hud';
import { MOTION } from '@/style';

/** Seconds a row's buttons ignore presses after the row has settled. */
export const ARM_S = 0.3;
/** Engine seconds without a poll after which a button counts as having been off screen (frames are ≤ 1/15 s apart). */
const STALE_S = 0.25;

export interface ButtonRow {
  /** The same button: its `visible` tells the row when it appears or goes, its `onClick` waits for the row. */
  guard(button: ButtonSpec): ButtonSpec;
}

export function buttonRow(clock: { readonly time: number }): ButtonRow {
  /** Engine time from which presses count again. */
  let armed = -Infinity;
  return {
    guard(button) {
      const when = button.visible;
      let was = false;
      let polled = -Infinity;
      return {
        ...button,
        visible: () => {
          const on = when === undefined ? true : typeof when === 'function' ? when() : when;
          const now = clock.time;
          if (on !== was && now - polled <= STALE_S) {
            const settled = now + (on ? 0 : MOTION.disappear.duration);
            armed = Math.max(armed, settled + ARM_S);
          }
          was = on;
          polled = now;
          return on;
        },
        onClick: () => {
          if (clock.time >= armed) button.onClick();
        },
      };
    },
  };
}
