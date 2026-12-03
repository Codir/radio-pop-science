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
  readonly add: string;
  readonly remove: string;
  readonly clear: string;
  readonly anti: string;
  readonly kind: string;
  readonly color: string;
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
  /** Symbol → name of the particles assembled in this visit. */
  const found = new Map<string, string>();
  // `ui.value` throws for a control no step declares: ask only for what this model has
  const high = (): boolean => model.spinLabel !== null && ui.value<boolean>('spin') === true;
  let spun = false;
  let out: Outcome = model.outcome(false);

  /** Redraws after any change and tells a won goal once. */
  function refresh(instant: boolean): void {
    out = model.outcome((spun = high()));
    view.show(model.pieces(), out, instant);
    if (!out.bound) return;
    found.set(out.symbol, out.name);
    if (!won && model.goal(step) === out.symbol) {
      won = true;
      ui.toast(`${labels.done} ${out.symbol}`, { icon: 'star', tone: 'ok', duration: 5 });
      audio.play('success');
    }
  }
  const act = (change: () => void): void => {
    note = '';
    change();
    audio.play('click');
    refresh(false);
  };

  const full = (): boolean => model.pieces().length >= model.max;
  const empty = (): boolean => model.pieces().length === 0;
  const controls = (): ControlSpec[] => {
    const list: ControlSpec[] = [
      { type: 'segmented', id: 'kind', hint: labels.kind, items: [...model.kinds], value: model.kinds[0]!.id },
    ];
    if (model.colors.length > 0)
      list.push({ type: 'segmented', id: 'color', hint: labels.color, items: [...model.colors], value: model.colors[0]!.id });
    list.push({ type: 'toggle', id: 'anti', label: labels.anti, value: false });
    if (model.spinLabel) list.push({ type: 'toggle', id: 'spin', label: model.spinLabel, value: false });
    list.push(
      {
        type: 'button', id: 'add', label: labels.add, primary: true, disabled: full,
        onClick: () => {
          if (full()) return;
          act(() =>
            model.add({
              kind: ui.value<string>('kind') ?? model.kinds[0]!.id,
              anti: ui.value<boolean>('anti') === true,
              color: model.colors.length > 0 ? (ui.value<string>('color') ?? '') : '',
            }),
          );
        },
      },
      { type: 'button', id: 'remove', label: labels.remove, disabled: empty, onClick: () => act(() => model.removeLast()) },
      { type: 'button', id: 'clear', label: labels.clear, disabled: empty, onClick: () => act(() => model.clear()) },
    );
    if (model.decayLabel)
      list.push({
        type: 'button', id: 'decay', label: model.decayLabel, disabled: () => !model.canDecay(),
        onClick: () => {
          if (!model.canDecay()) return;
          act(() => {
            note = model.decay() ?? '';
          });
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
            // the dock is rebuilt with its defaults: the spin switch is off on entry
            out = model.outcome((spun = false));
            view.show(model.pieces(), out, info.instant);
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
      if (high() !== spun) refresh(false);
      view.update(dt, t);
    },
  };
}
