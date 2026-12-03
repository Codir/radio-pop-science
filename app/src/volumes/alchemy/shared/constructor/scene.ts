/**
 * The scene both constructor chapters share: one set of pieces on stage, the dock that adds and removes them, and
 * the board with the card of what they make, the goal of the step and the particles found in this visit.
 */
import { audio } from '@/audio';
import type { ChapterContext, StepSpec } from '@/engine/api';
import type { ColorToken } from '@/style';
import { stepUi } from '@/hud';
import type { ControlSpec, HonestySpec, StepUiSpec } from '@/hud';
import type { ConstructorModel, Outcome } from './model';
import { createConstructorView } from './view';

export interface ConstructorLabels {
  readonly assemble: string;
  readonly pot: string;
  readonly remove: string;
  readonly clear: string;
  readonly anti: string;
  readonly board: string;
  readonly goal: string;
  readonly done: string;
  readonly freeGoal: string;
  readonly found: string;
}

export interface ConstructorOptions {
  readonly id: string;
  readonly steps: readonly string[];
  readonly model: ConstructorModel;
  readonly labels: ConstructorLabels;
  /** Colour of the strings that hold the pieces. */
  readonly binding: ColorToken;
  readonly honesty: HonestySpec[];
}

export function constructorScene<Id extends string>(ctx: ChapterContext, o: ConstructorOptions) {
  const { model, labels } = o;
  ctx.env.setScale(6);
  ctx.camera.shots({
    stage: {
      position: [2.2, 0.6, 18], target: [2.2, 0, 0], focus: [0, 0, 0], fov: 32,
      orbit: { azimuth: 0.3, polar: 0.2 }, fit: { center: [2, 0, 0], radius: 7.6 },
    },
  });
  const view = createConstructorView(ctx, o.binding);
  ctx.root.add(view.group);
  const ui = stepUi(ctx);

  let step = o.steps[0]!;
  let won = false;
  let note = '';
  /** «Зібрати» was pressed and nothing has changed since: the result is on show. */
  let assembled = false;
  /** Symbol → name of the particles assembled in this visit. */
  const found = new Map<string, string>();
  let out: Outcome = { bound: false, message: labels.pot };

  const result = (): Outcome => (assembled ? model.outcome() : { bound: false, message: labels.pot });

  /** Redraws after any change and tells a won goal once. */
  function refresh(instant: boolean): void {
    out = result();
    view.show(model.pieces(), out, instant);
    view.alert(assembled && !out.bound ? out.message : null);
    if (!out.bound) return;
    found.set(out.symbol, out.name);
    if (!won && model.goal(step) === out.symbol) {
      won = true;
      ui.toast(`${labels.done} ${out.symbol}`, { icon: 'star', tone: 'ok', duration: 5 });
      audio.play('success');
    }
  }
  /** `show`: the press asks for the result; any other change puts the pieces back in the pot. */
  const act = (change: () => void, show = false): void => {
    note = '';
    change();
    assembled = show;
    audio.play('click');
    refresh(false);
  };

  const full = (): boolean => model.pieces().length >= model.max;
  const empty = (): boolean => model.pieces().length === 0;
  const controls = (): ControlSpec[] => {
    const list: ControlSpec[] = model.antiSwitch ? [{ type: 'toggle', id: 'anti', label: labels.anti, value: false }] : [];
    for (const kind of model.kinds)
      list.push({
        type: 'button', id: `add-${kind.id}`, label: kind.label, disabled: full,
        onClick: () => {
          if (!full()) act(() => model.add(kind.id, model.antiSwitch && ui.value<boolean>('anti') === true));
        },
      });
    list.push(
      {
        type: 'button', id: 'assemble', label: labels.assemble, primary: true, disabled: empty,
        onClick: () => {
          if (!empty()) act(() => undefined, true);
        },
      },
      { type: 'button', id: 'remove', label: labels.remove, disabled: empty, onClick: () => act(() => model.removeLast()) },
      { type: 'button', id: 'clear', label: labels.clear, disabled: empty, onClick: () => act(() => model.clear()) },
    );
    const decays = (): boolean => assembled && model.canDecay();
    if (model.decayLabel)
      list.push({
        type: 'button', id: 'decay', label: model.decayLabel, disabled: () => !decays(),
        onClick: () => {
          if (!decays()) return;
          let said = '';
          act(() => {
            said = model.decay() ?? '';
          }, true);
          note = said;
          view.emit();
        },
      });
    return list;
  };

  const goalText = (): string => {
    const goal = model.goal(step);
    return goal === null ? labels.freeGoal : `${labels.goal} ${goal}${won ? ' ✓' : ''}`;
  };
  const spec = (): StepUiSpec => ({
    controls: controls(),
    board: {
      title: labels.board,
      size: 'md',
      children: [
        { type: 'note', id: 'goal', text: goalText, icon: 'target', color: 'mist' },
        { type: 'table', id: 'card', rows: () => (out.bound ? out.rows.map((r) => [...r]) : [['—', out.message]]) },
        { type: 'note', id: 'about', text: () => (out.bound ? out.about : ''), icon: 'info', color: 'white', visible: () => out.bound },
        { type: 'note', id: 'event', text: () => note, icon: 'info', color: 'mist', visible: () => note !== '' },
        { type: 'note', id: 'found', text: () => `${labels.found} ${[...found.keys()].join(', ') || '—'}`, icon: 'star', color: 'mist' },
      ],
    },
    honesty: o.honesty,
    reset: true,
  });

  ctx.stage.define(
    Object.fromEntries(
      o.steps.map((id): [string, StepSpec] => [
        id,
        {
          show: [view.group],
          camera: 'stage',
          enter(info) {
            step = id;
            won = false;
            note = '';
            model.enter(id);
            // a quest that starts with pieces starts with them assembled
            assembled = model.pieces().length > 0;
            out = result();
            view.show(model.pieces(), out, info.instant);
            view.alert(null);
          },
        },
      ]),
    ),
  );
  ui.define(Object.fromEntries(o.steps.map((id) => [id, spec()])) as Record<Id, StepUiSpec>);

  ctx.qa.expose(o.id, () => ({
    step,
    pieces: model.pieces().map((p) => p.symbol),
    symbol: out.bound ? out.symbol : null,
    goal: model.goal(step),
    won,
    found: [...found.keys()],
  }));

  return {
    update(dt: number, t: number): void {
      view.update(dt, t);
    },
  };
}
