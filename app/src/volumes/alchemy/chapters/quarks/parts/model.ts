/** The quark model as the shared constructor sees it. */
import { MAX_QUARKS, QUARK_QUESTS, hadron, weakDecay, type Color, type Flavor, type Quark } from '@alchemy/sim/quarks';
import type { ConstructorModel } from '@alchemy/shared/constructor/model';
import { charge, num, seconds } from '@alchemy/shared/constructor/text';
import { L } from '../labels';

const FLAVOR_COLOR = { u: 'amber', d: 'violet', s: 'teal' } as const;
const CHARGE_COLOR = { r: 'red', g: 'green', b: 'blue' } as const;
const ANTI_COLOR = { r: 'cyan', g: 'magenta', b: 'yellow' } as const;

const symbolOf = (q: Quark): string => (q.anti ? `${q.flavor}\u0304` : q.flavor);

export function quarkModel(): ConstructorModel {
  let parts: Quark[] = [];
  let spin = false;
  return {
    max: MAX_QUARKS,
    kinds: (['u', 'd', 's'] as const).map((id) => ({ id, label: id })),
    colors: (['r', 'g', 'b'] as const).map((id) => ({ id, label: L.colors[id] })),
    spinLabel: L.extra.spin,
    decayLabel: L.extra.decay,
    pieces: () =>
      parts.map((q) => ({
        symbol: symbolOf(q),
        color: FLAVOR_COLOR[q.flavor],
        ring: (q.anti ? ANTI_COLOR : CHARGE_COLOR)[q.color],
        anti: q.anti,
      })),
    outcome(high) {
      const r = hadron(parts, (spin = high));
      if (!r.ok) return { bound: false, message: L.refusal[r.reason] };
      const p = r.particle;
      return {
        bound: true,
        symbol: p.symbol,
        name: p.name,
        rows: [
          [L.card.symbol, `${p.symbol} · ${p.name}`],
          [L.card.makeup, parts.map(symbolOf).join(' ')],
          [L.card.charge, charge(Math.round(p.charge * 3))],
          [L.card.mass, `${num(p.massMeV, Number.isInteger(p.massMeV) ? 0 : 1)} MeV`],
          [L.card.life, p.lifetimeS === null ? (p.symbol.startsWith('p') ? L.extra.stable : '—') : seconds(p.lifetimeS)],
        ],
      };
    },
    add({ kind, anti, color }) {
      if (parts.length < MAX_QUARKS) parts.push({ flavor: kind as Flavor, anti, color: color as Color });
    },
    removeLast: () => void parts.pop(),
    clear: () => void (parts = []),
    canDecay: () => weakDecay(parts, spin) !== null,
    decay() {
      const next = weakDecay(parts, spin);
      if (!next) return null;
      const q = parts[next.index]!;
      parts = next.parts;
      return q.anti ? L.decayed.anti : L.decayed[q.flavor as 'd' | 's'];
    },
    enter(step) {
      parts = [...(QUARK_QUESTS.find((x) => x.id === step)?.start ?? [])];
    },
    goal: (step) => QUARK_QUESTS.find((x) => x.id === step)?.goal ?? null,
  };
}
