import { Object3D } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { NBSP } from '@/content';
import type { ChapterContext } from '@/engine/api';
import type {
  ButtonSpec, ControlSpec, CustomSpec, HonestySpec, NoteSpec, ReadoutSpec, SegmentedSpec, SliderSpec, StatsSpec, StepUiApi,
  StepUiSpec,
} from '@/hud';
import type * as HudModule from '@/hud';
import type { UiNode } from '@/ui3d';
import { ALL_TOOLS, EMPTY_PROGRESS, PROJECTILES, questById } from '@alchemy/sim/lab';
import { STEP_IDS, type StepId } from '../chapter';
import { L } from '../labels';
import type { AtomView } from '../parts/atom-view';
import { announce, chartState, dismissWhenLeft, readerAway, stepSpec, type Lab } from '../parts/dock';
import { Session } from '../parts/session';
import { NATURAL_Z, picking } from '../parts/start-picker';

interface Toast { readonly text: string; readonly tone?: string; readonly icon?: string; hidden: boolean }

/** The running HUD as the dock sees it (`hud()` of `@/hud`): only which overlay is open. */
const shell = vi.hoisted(() => ({ overlay: null as string | null }));
vi.mock('@/hud', async (importOriginal) => ({ ...(await importOriginal<typeof HudModule>()), hud: () => shell }));

/** A lab with a real session and a step UI that only records what it is asked to do. */
function makeLab() {
  const toasts: Toast[] = [];
  const values = new Map<string, string | number>();
  const ui = {
    define: () => undefined,
    value: (id: string) => values.get(id),
    set: (id: string, v: string | number) => values.set(id, v),
    onChange: () => undefined,
    press: () => undefined,
    patch: (id: string, p: { value?: number }) => {
      if (p.value !== undefined) values.set(id, p.value);
    },
    toast: (text: string, opts?: { tone?: string; icon?: string }) => {
      const t: Toast = { text, tone: opts?.tone, icon: opts?.icon, hidden: false };
      toasts.push(t);
      return () => { t.hidden = true; };
    },
  } as unknown as StepUiApi<StepId>;
  const anchor = new Object3D();
  const atom = { anchors: { nucleus: anchor, shells: anchor, plate: anchor, countdown: anchor }, counting: false } as unknown as AtomView;
  const session = new Session({ random: () => 0.5, load: () => EMPTY_PROGRESS, save: () => undefined });
  /** The fission view as the dock sees it: `choosing` once the fragments hang in the scene. */
  const fission = { anchors: { heavy: anchor, light: anchor }, middle: anchor, choosing: false, label: () => '' };
  const fx = { emitter: anchor, fission };
  const disposers: (() => void)[] = [];
  /** The engine clock (the press guard reads it). */
  const clock = { time: 0 };
  const ctx = { onDispose: (fn: () => void) => disposers.push(fn), clock } as unknown as ChapterContext;
  const lab: Lab = { ctx, ui, session, atom, fx };
  session.on((e) => announce(lab, e));
  const specs = Object.fromEntries(STEP_IDS.map((id) => [id, stepSpec(lab, id)])) as Record<StepId, StepUiSpec>;
  /** The chapter is left: what the engine does on dispose. */
  const dispose = (): void => disposers.forEach((fn) => fn());
  /** One HUD frame of `step`: the clock moves on by `dt` and every `visible` of its dock is polled. */
  const frame = (step: StepId, dt = 1 / 60): void => {
    clock.time += dt;
    for (const c of specs[step].controls ?? []) holds(c);
  };
  /**
   * A deliberate press of a button of `step`: a frame shows what changed, then a second passes (the press guard
   * lets it through).
   */
  const press = (step: StepId, id: string): void => {
    frame(step);
    frame(step, 1);
    buttons(specs[step]).find((b) => b.id === id)!.onClick();
  };
  return { lab, session, toasts, values, specs, dispose, clock, fission, frame, press };
}

const holds = (c: ControlSpec): boolean => (typeof c.visible === 'function' ? c.visible() : c.visible !== false);
const off = (c: ControlSpec): boolean => (typeof c.disabled === 'function' ? c.disabled() : c.disabled === true);
const control = <T extends ControlSpec>(spec: StepUiSpec, id: string): T | undefined =>
  [...(spec.controls ?? []), ...(spec.board?.children ?? [])].find((c) => c.id === id) as T | undefined;
const buttons = (spec: StepUiSpec): ButtonSpec[] =>
  (spec.controls ?? []).filter((c): c is ButtonSpec => c.type === 'button');
const shownButtons = (spec: StepUiSpec): string[] => buttons(spec).filter(holds).map((b) => b.id);
/** The buttons on screen that take presses (not greyed out). */
const liveButtons = (spec: StepUiSpec): string[] => buttons(spec).filter((b) => holds(b) && !off(b)).map((b) => b.id);
/** The tool buttons of a step, in the order of its action row. */
const toolIds = (step: StepId): string[] => {
  const tools = questById(step)?.tools ?? ALL_TOOLS;
  return [
    ...(PROJECTILES.some((p) => tools.includes(p.id)) ? ['fire'] : []),
    ...(['gamma-n', 'gamma-p', 'wait'] as const).filter((t) => tools.includes(t)),
  ];
};
/** A chip by what it says: its kind, `slowed …`, or its own text. */
const chipName = (h: HonestySpec): string =>
  typeof h === 'string' ? h : 'slowed' in h ? `slowed ${h.slowed.toExponential()}` : 'kind' in h ? h.kind : (h.text ?? '');
/** The step's «сповільнено» or «ілюстративно» chip. */
const chip = (spec: StepUiSpec, which: 'slowed' | 'illustrative'): HonestySpec =>
  spec.honesty!.find((h) => chipName(h).startsWith(which))!;
const alwaysOn = (h: HonestySpec): boolean => typeof h === 'string' || h.visible === undefined;
const chipShown = (spec: StepUiSpec, which: 'slowed' | 'illustrative'): boolean => {
  const h = chip(spec, which);
  return alwaysOn(h) || (typeof h !== 'string' && (typeof h.visible === 'function' ? h.visible() : h.visible === true));
};
const statusOf = (spec: StepUiSpec): string | null => {
  const note = control<NoteSpec>(spec, 'status')!;
  return holds(note) ? (note.text as () => string)() : null;
};

describe('lab dock', () => {
  it('offers exactly the tools of each quest, and a projectile choice only when there is one to make', () => {
    const { specs } = makeLab();
    for (const step of STEP_IDS) {
      const tools = questById(step)?.tools ?? ALL_TOOLS;
      const projectiles = PROJECTILES.filter((p) => tools.includes(p.id));
      // one order: the tools (the fragment buttons in their place), «Почати знову», the last slot
      const want = [
        ...toolIds(step), 'pick-heavy', 'pick-light', 'restart', 'neutral',
        ...(step === 'free' ? ['new-start', 'take-start', 'cancel-start'] : []),
      ];
      expect(buttons(specs[step]).map((b) => b.id), step).toEqual(want);
      const choice = control<SegmentedSpec>(specs[step], 'projectile');
      const items = projectiles.map((p) => ({ id: p.id, label: p.symbol }));
      if (projectiles.length > 1) expect(choice?.items, step).toEqual(items);
      else expect(choice, step).toBeUndefined();
    }
  });

  it('makes the first of «Вистрілити», «Чекати», «γ: вибити протон» the main button', () => {
    const { specs } = makeLab();
    const primary = (step: StepId) => buttons(specs[step]).filter((b) => b.primary).map((b) => b.id);
    expect(primary('heavy-hydrogen')).toEqual(['fire']);
    expect(primary('uranium-chain')).toEqual(['wait']);
    expect(primary('lead-gold')).toEqual(['wait']);
    for (const step of STEP_IDS) expect(primary(step)).toHaveLength(1);
  });

  it('carries all five chips in every step; «сповільнено», «ілюстративно» always on where the quest is about them', () => {
    const { specs } = makeLab();
    const all = ['simplified', 'notToScale', L.honesty.waitSkipped, 'illustrative', 'slowed 1e+15'];
    const fleeting: StepId[] = ['sun', 'star-forge', 'uranium-chain', 'superheavy', 'free'];
    const fission: StepId[] = ['fission', 'superheavy', 'free'];
    for (const step of STEP_IDS) {
      expect(specs[step].honesty!.map(chipName), step).toEqual(all);
      const on = (c: string): boolean =>
        c === 'illustrative' ? fission.includes(step) : c.startsWith('slowed') ? fleeting.includes(step) : true;
      expect(specs[step].honesty!.filter(alwaysOn).map(chipName), step).toEqual(all.filter(on));
    }
    expect((chip(specs.sun, 'slowed') as { text: string }).text).toBe(`${L.honesty.fleeting} 2\u00a0s`);
  });

  it('shows «сповільнено» in heavy-hydrogen once ⁴H has appeared, until the next run', () => {
    const { session, specs } = makeLab();
    const slowed = () => chipShown(specs['heavy-hydrogen'], 'slowed');
    session.enter('heavy-hydrogen');
    expect(slowed()).toBe(false);
    session.fire('n');
    session.fire('n');
    expect(slowed()).toBe(false); // ³H is radioactive, not fleeting
    session.fire('n');
    expect(session.state).toMatchObject({ z: 1, n: 3 }); // ⁴H
    expect(slowed()).toBe(true);
    session.update(2.1); // it falls apart by itself…
    expect(session.state).not.toMatchObject({ z: 1, n: 3 });
    expect(slowed()).toBe(true); // …and the chip still explains why
    session.restart();
    expect(slowed()).toBe(false);
    for (const step of ['sun', 'star-forge', 'uranium-chain', 'superheavy', 'free'] as const) {
      expect(chipShown(specs[step], 'slowed'), step).toBe(true);
    }
  });

  it('shows «ілюстративно» in plutonium once a fission has happened', () => {
    const { session, specs } = makeLab();
    const illustrative = () => chipShown(specs.plutonium, 'illustrative');
    session.enter('plutonium');
    expect(illustrative()).toBe(false);
    session.fire('n'); // ²³⁹U
    session.wait(); // ²³⁹Np
    session.wait(); // ²³⁹Pu
    expect(session.state).toMatchObject({ z: 94, n: 145 });
    expect(illustrative()).toBe(false);
    session.fire('n'); // ²³⁹Pu splits into the fixed pair
    expect(session.state.pending).not.toBeNull();
    expect(illustrative()).toBe(true);
    session.pickFragment('light');
    expect(illustrative()).toBe(true);
    session.restart();
    expect(illustrative()).toBe(false);
    for (const step of ['fission', 'superheavy', 'free'] as const) {
      expect(chipShown(specs[step], 'illustrative'), step).toBe(true);
    }
  });

  it('lets go of a held «+» when a fission choice appears, and changes nothing while it is pending', () => {
    const { session, specs, toasts } = makeLab();
    const counter = control<CustomSpec>(specs.fission, 'electrons')!;
    let plus: UiNode | null = null;
    counter.node.walk((n) => {
      if (n.name === 'ctl-electrons:plus') plus = n;
    });
    session.enter('fission');
    counter.update!(0);
    (plus as UiNode | null)!.handlers!.press!({} as never); // «+» goes down and stays down
    session.fire('n');
    expect(session.state.pending).not.toBeNull();
    const shown = toasts.length;
    for (let t = 0.1; t <= 2; t += 0.1) counter.update!(t); // a held «+» would repeat 8 times a second
    expect(toasts.length).toBe(shown);
    expect(toasts.some((t) => t.text === L.refusal.pending)).toBe(false);
    session.pickFragment('heavy');
    expect(session.state.electrons).toBe(56);
    for (let t = 2.1; t <= 4; t += 0.1) counter.update!(t); // and it does not come back after the choice
    expect(session.state.electrons).toBe(56);
  });

  it('fires the chosen projectile, or the only one of the step', () => {
    const { session, specs, values } = makeLab();
    session.enter('sun');
    const fire = () => buttons(specs.sun).find((b) => b.id === 'fire')!.onClick();
    values.set('projectile', 'p');
    fire();
    expect(session.state).toMatchObject({ z: 1, n: 1, moves: 1 });
    values.set('projectile', 'he3');
    fire();
    expect(session.state).toMatchObject({ z: 3, n: 2, moves: 2 });
    values.set('projectile', 'he3'); // a choice left over from another step: the only projectile here is n
    session.enter('heavy-hydrogen');
    buttons(specs['heavy-hydrogen']).find((b) => b.id === 'fire')!.onClick();
    expect(session.state).toMatchObject({ z: 1, n: 1, moves: 1 });
  });

  it('keeps the tools in their places, greyed out, from the shot until the fragments hang; then the fragment choice', () => {
    const { session, specs, fission, press } = makeLab();
    const spec = specs.fission;
    const shownBody = (): string[] => (spec.controls ?? []).filter((c) => c.type !== 'button' && holds(c)).map((c) => c.id);
    session.enter('fission');
    expect(shownButtons(spec)).toEqual(['fire', 'wait', 'restart', 'neutral']);
    expect(liveButtons(spec)).toEqual(['fire', 'wait', 'restart']); // (a neutral atom: «Нейтралізувати» greyed out)
    press('fission', 'fire');
    expect(session.state.pending).not.toBeNull();
    // in flight: the same buttons in the same places, the tools greyed out, «Почати знову» still live; no fragment
    // button yet, and the dock's body as before (the counter stays, inert)
    expect(shownButtons(spec)).toEqual(['fire', 'wait', 'restart', 'neutral']);
    expect(liveButtons(spec)).toEqual(['restart']);
    expect(shownBody()).toEqual(['card', 'electrons']);
    // the fragments hang in the scene: now the tools give way to the note under the card and the two buttons
    fission.choosing = true;
    expect(shownButtons(spec)).toEqual(['pick-heavy', 'pick-light', 'restart', 'neutral']);
    expect(liveButtons(spec)).toEqual(['pick-heavy', 'pick-light', 'restart']);
    expect(shownBody()).toEqual(['card', 'fragment-hint']); // (the card is never the last row of the dock)
    expect((control(spec, 'fragment-hint') as { text: string }).text).toBe(L.fission.hint);
    // the hidden tools stay disabled: a flag cleared while they fade out would fight the fade (WebGL HUD)
    const tools = buttons(spec).filter((b) => b.id === 'fire' || b.id === 'wait');
    expect(tools.map(off)).toEqual([true, true]);
    press('fission', 'pick-heavy');
    fission.choosing = false; // (the picked fragment flies in)
    expect(session.state).toMatchObject({ z: 56, n: 85, moves: 1, pending: null });
    expect(tools.map(off)).toEqual([false, false]);
    expect(liveButtons(spec)).toEqual(['fire', 'wait', 'restart']);
    expect(shownBody()).toEqual(['card', 'electrons']);
  });

  it('greys out the projectile choice and closes the electron counter while a fission is in flight', () => {
    const { session, specs, fission, values, press } = makeLab();
    const spec = specs.free;
    const choice = control<SegmentedSpec>(spec, 'projectile')!;
    const counter = control<CustomSpec>(spec, 'electrons')!;
    let plus: UiNode | null = null;
    counter.node.walk((n) => {
      if (n.name === 'ctl-electrons:plus') plus = n;
    });
    session.enter('free');
    session.startFrom(92, 143); // ²³⁵U
    values.set('projectile', 'n');
    expect([holds(choice), off(choice)]).toEqual([true, false]);
    press('free', 'fire');
    expect([holds(choice), off(choice), holds(counter)]).toEqual([true, true, true]);
    counter.update!(0);
    expect((plus as unknown as { disabled: boolean }).disabled).toBe(true); // nothing to add while it flies
    fission.choosing = true;
    expect([holds(choice), holds(counter)]).toEqual([false, false]);
  });

  it('keeps one order; a quest row never changes with the charge, the free lab swaps only its last slot', () => {
    const { session, specs } = makeLab();
    const neutral = (step: StepId): ButtonSpec => buttons(specs[step]).find((b) => b.id === 'neutral')!;
    for (const step of STEP_IDS) {
      session.enter(step);
      const plain = shownButtons(specs[step]);
      const plainOff = off(neutral(step));
      session.setElectrons(0); // a charged atom (every start has at least one electron)
      const ion = shownButtons(specs[step]);
      const ionOff = off(neutral(step));
      if (step === 'free') {
        // the tools, «Почати знову», then «Новий старт» for a neutral atom, «Нейтралізувати» for a charged one
        expect(plain, step).toEqual([...toolIds(step), 'restart', 'new-start']);
        expect(ion, step).toEqual([...toolIds(step), 'restart', 'neutral']);
      } else {
        // the same buttons for a neutral and a charged atom; «Нейтралізувати» greyed out exactly at zero charge
        expect(plain, step).toEqual([...toolIds(step), 'restart', 'neutral']);
        expect(ion, step).toEqual(plain);
        expect([plainOff, ionOff], step).toEqual([true, false]);
      }
    }
    // the free lab never needs more than six buttons: three rows of the action row at 1280×720
    session.enter('free');
    expect(shownButtons(specs.free)).toHaveLength(6);
  });

  it('makes «Нейтралізувати» active exactly while the atom is charged (a quest), shows it only then (the free lab)', () => {
    const { session, specs, press } = makeLab();
    const spec = specs['heavy-hydrogen'];
    const neutral = buttons(spec).find((b) => b.id === 'neutral')!;
    session.enter('heavy-hydrogen');
    expect([holds(neutral), off(neutral)]).toEqual([true, true]);
    session.setElectrons(0);
    expect([holds(neutral), off(neutral)]).toEqual([true, false]);
    session.setElectrons(2); // an anion: charged too
    expect(off(neutral)).toBe(false);
    press('heavy-hydrogen', 'neutral');
    expect(session.state).toMatchObject({ electrons: 1, moves: 0 });
    expect([holds(neutral), off(neutral)]).toEqual([true, true]);
    session.enter('free');
    expect(shownButtons(specs.free)).not.toContain('neutral');
    session.setElectrons(0);
    expect(shownButtons(specs.free)).toContain('neutral');
  });

  it('counts every deliberate press in a quest (its row never changes) and guards the rows that do change', () => {
    const { lab, session, specs, frame, press } = makeLab();
    const click = (step: StepId, id: string): void => buttons(specs[step]).find((b) => b.id === id)!.onClick();
    // uranium-chain: decays turn the atom into an ion and back; the row stays, so quick presses all count
    session.enter('uranium-chain');
    frame('uranium-chain');
    for (let i = 0; i < 3; i++) {
      frame('uranium-chain', 0.05);
      click('uranium-chain', 'wait');
    }
    expect(session.state).toMatchObject({ z: 92, n: 142, moves: 3 }); // ²³⁴U, a cation
    frame('uranium-chain', 0.05);
    click('uranium-chain', 'neutral');
    expect(session.state.electrons).toBe(92);
    frame('uranium-chain', 0.05);
    click('uranium-chain', 'neutral'); // the second press of a double-click: the same button, now greyed out
    expect(session.state).toMatchObject({ z: 92, n: 142, electrons: 92, moves: 3 });
    // the free lab: «Нейтралізувати» goes and «Новий старт» takes its slot — a press there waits for the row
    session.enter('free');
    session.setElectrons(0);
    frame('free');
    press('free', 'neutral');
    expect(session.state.electrons).toBe(1);
    frame('free');
    frame('free', 0.15);
    click('free', 'new-start'); // 0.15 s: «Новий старт» has only just come
    frame('free', 0.2);
    click('free', 'new-start'); // 0.35 s: the row closed up 0.25 s after «Нейтралізувати» went: still settling
    expect(picking(lab)).toBe(false);
    frame('free', 0.25);
    click('free', 'new-start'); // 0.3 s after the row settled: a deliberate press works
    expect(picking(lab)).toBe(true);
  });

  it('moves the charge row of the card under the electron counter and reads the board', () => {
    const { session, specs } = makeLab();
    session.enter('mercury-gold');
    const card = control<{ type: 'table'; rows: () => string[][] } & ControlSpec>(specs['mercury-gold'], 'card')!;
    expect(card.rows().map((r) => r[0])).toEqual([L.card.atom, L.card.makeup, L.card.nucleus]);
    const text = (id: string): string => {
      const readout = control<ReadoutSpec>(specs['mercury-gold'], id)!;
      return readout.text ? readout.text() : String(readout.get!());
    };
    expect([text('moves'), text('elapsed'), text('energy')]).toEqual(['0', '0\u00a0s', L.energy.unknown]);
    session.fire('n');
    expect(text('moves')).toBe('1');
    expect(text('energy')).toContain(L.energy.released);
  });

  it('announces every event: a toast and the status line; the result stays; a new run is quiet', () => {
    const { session, specs, toasts } = makeLab();
    const spec = specs['heavy-hydrogen'];
    session.enter('heavy-hydrogen');
    expect(toasts).toHaveLength(0);
    expect(statusOf(spec)).toBeNull();

    session.wait(); // ¹H is stable: refused
    expect(toasts.at(-1)).toMatchObject({ text: L.refusal.stable, tone: 'warning' });
    expect(statusOf(spec)).toBe(L.refusal.stable);

    session.fire('n');
    expect(toasts.at(-2)!.hidden).toBe(true); // the newer event replaces the older toast
    expect(toasts.at(-1)).toMatchObject({ tone: 'ok', hidden: false });
    session.setElectrons(0); // the counter is its own message: no toast
    expect(toasts.filter((t) => !t.hidden)).toHaveLength(1);

    session.setElectrons(1);
    session.fire('n');
    session.wait(); // ³H → ³He: the quest is won
    expect(toasts.at(-1)).toMatchObject({ icon: 'star', tone: 'ok', hidden: false });
    expect(toasts.at(-2)!.hidden).toBe(false); // the winning move stays readable next to the result
    const result = statusOf(spec);
    expect(result).toContain(L.quest.done);
    session.setElectrons(0);
    expect(statusOf(spec)).toBe(result);

    const before = toasts.length;
    session.restart();
    expect(toasts).toHaveLength(before);
    expect(toasts.every((t) => t.hidden)).toBe(true);
    expect(statusOf(spec)).toBeNull();
  });

  it('knows when the reader is away: the volume home, the journey map or the library covers the scene', () => {
    try {
      for (const [overlay, away] of [[null, false], ['glossary', false], ['home', true], ['map', true], ['library', true]] as const) {
        shell.overlay = overlay;
        expect(readerAway(), String(overlay)).toBe(away);
      }
    } finally {
      shell.overlay = null;
    }
  });

  it('takes its toasts away when a full-screen view covers the scene or the chapter is left', () => {
    const win = (): ReturnType<typeof makeLab> => {
      const made = makeLab();
      made.session.enter('heavy-hydrogen');
      made.session.fire('n');
      made.session.fire('n');
      made.session.wait(); // ³H → ³He: won, the 6-s result toast is up
      expect(made.toasts.at(-1)).toMatchObject({ icon: 'star', hidden: false });
      return made;
    };
    const open = (t: readonly Toast[]): number => t.filter((x) => !x.hidden).length;
    try {
      const { lab, toasts } = win();
      shell.overlay = null;
      dismissWhenLeft(lab); // the scene on screen: they stay
      shell.overlay = 'glossary';
      dismissWhenLeft(lab); // a panel over the scene: they stay
      expect(open(toasts)).toBe(2);
      for (const view of ['home', 'map']) {
        const made = view === 'home' ? { lab, toasts } : win();
        shell.overlay = view;
        dismissWhenLeft(made.lab); // the volume home, the journey map: gone
        expect(open(made.toasts), view).toBe(0);
      }
    } finally {
      shell.overlay = null;
    }
    const { toasts, dispose } = win();
    dispose();
    expect(open(toasts)).toBe(0);
  });

  it('puts one nuclide chart on every board, then the picked line, the switch with the energy, the collection and the readouts', () => {
    const { specs } = makeLab();
    const chart = specs['heavy-hydrogen'].board!.children[0];
    for (const step of STEP_IDS) {
      const board = specs[step].board!;
      expect(board.title, step).toBe(L.chart.title);
      expect(board.children.map((c) => c.id), step).toEqual([
        // the switch and the energy share a row (a toggle and the readout after it)
        'chart', 'picked', 'full', 'energy', 'collection', 'moves', 'elapsed', 'status',
        ...(step === 'free' ? ['start-here'] : []),
      ]);
      expect(board.children[0], step).toBe(chart); // one node and one DOM widget for all twelve steps
    }
    expect(holds(control(specs.free, 'picked')!)).toBe(false); // nothing picked yet
    expect(holds(control(specs.free, 'start-here')!)).toBe(false); // so nothing to start from
  });

  it('offers «Новий старт» only in the free lab; while it is open, only the choice — until a take, a cancel or a new run', () => {
    const { lab, session, specs, values, press: pressIn } = makeLab();
    const spec = specs.free;
    const press = (id: string): void => pressIn('free', id);
    const shownControls = (): string[] => (spec.controls ?? []).filter(holds).map((c) => c.id);
    for (const step of STEP_IDS) if (step !== 'free') expect(control(specs[step], 'new-start'), step).toBeUndefined();
    session.enter('free');
    const idle = ['card', 'projectile', 'electrons', 'fire', 'gamma-n', 'gamma-p', 'wait', 'restart', 'new-start'];
    // (the card is never the last row of the dock: a note follows it)
    const choice = ['card', 'pick-element', 'pick-isotope', 'start-hint', 'take-start', 'cancel-start'];
    expect(shownControls()).toEqual(idle);
    session.setElectrons(0); // a charged atom: «Нейтралізувати» takes the last slot, the place of «Новий старт»
    expect(shownControls()).toEqual([...idle.slice(0, 8), 'neutral']);
    press('neutral');
    expect(shownControls()).toEqual(idle);
    press('new-start');
    expect(shownControls()).toEqual(choice); // the choice: everything else gives way
    session.setElectrons(0); // (a scripted change meanwhile: the choice stays the only offer)
    expect(shownControls()).toEqual(choice);
    press('cancel-start');
    expect(session.state).toMatchObject({ z: 1, n: 0, electrons: 0, moves: 0 });
    session.neutralise();
    expect(shownControls()).toEqual(idle);
    // any new run closes it: «Почати знову» (hidden meanwhile, but the session may restart), an entry, a take
    press('new-start');
    session.restart();
    expect(shownControls()).toEqual(idle);
    press('new-start');
    session.enter('sun');
    session.enter('free');
    expect(shownControls()).toEqual(idle);
    press('new-start');
    values.set('pick-element', NATURAL_Z.indexOf(79));
    control<SliderSpec>(spec, 'pick-element')!.onChange!(NATURAL_Z.indexOf(79));
    press('take-start');
    expect(session.state).toMatchObject({ z: 79, n: 118, moves: 0 });
    expect(shownControls()).toEqual(idle);
    expect(chartState(lab).picked).toBeNull();
  });

  it('counts the collection and follows the current nuclide with the window', () => {
    const { session, specs, lab } = makeLab();
    const counts = () => control<StatsSpec>(specs.radiocarbon, 'collection')!.items.map((it) => String(it.get()));
    session.enter('radiocarbon');
    expect(counts()).toEqual([`1${NBSP}/${NBSP}118`, `1${NBSP}/${NBSP}3383`]);
    const chart = control<CustomSpec>(specs.radiocarbon, 'chart')!;
    chart.update!(0);
    expect(chartState(lab)).toMatchObject({ chart: { n0: 0, z0: 1, cols: 15, rows: 11, grid: null }, picked: null });
    session.fire('n'); // ¹³C
    session.fire('n'); // ¹⁴C
    session.wait(); // ¹⁴N: a second element
    expect(counts()).toEqual([`2${NBSP}/${NBSP}118`, `4${NBSP}/${NBSP}3383`]);
    session.enter('lead-gold');
    chart.update!(0);
    expect(chartState(lab).chart).toMatchObject({ n0: 119, z0: 77 });
  });
});
