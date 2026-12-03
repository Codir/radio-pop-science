/** The quark model as the shared constructor sees it. */
import { FLAVORS, MAX_QUARKS, QUARK_QUESTS, hadron, weakDecay, type Flavor, type Quark } from '@alchemy/sim/quarks';
import type { ConstructorModel } from '@alchemy/shared/constructor/model';
import { charge, num, seconds } from '@alchemy/shared/constructor/text';
import { ABOUT, ANTI_ABOUT } from '../about';
import { L } from '../labels';

const FLAVOR_COLOR = { u: 'amber', d: 'violet', s: 'teal', c: 'pink', b: 'blue', t: 'coral' } as const;
// colour charges arrange themselves: three different ones in a triple, a colour and its anticolour in a pair
const TRIPLE = { quark: ['red', 'green', 'blue'], anti: ['cyan', 'magenta', 'yellow'] } as const;

const symbolOf = (q: Quark): string => (q.anti ? `${q.flavor}\u0304` : q.flavor);

/** The line of the particle an antibaryon mirrors. */
function aboutParticle(antis: readonly Quark[]): string {
  const r = hadron(antis.map((q) => ({ ...q, anti: false })));
  return r.ok ? ABOUT[r.particle.symbol]! : '';
}

export function quarkModel(): ConstructorModel {
  let parts: Quark[] = [];
  return {
    max: MAX_QUARKS,
    antiSwitch: true,
    kinds: FLAVORS.map((id) => ({ id, label: id })),
    decayLabel: L.extra.decay,
    pieces: () =>
      parts.map((q, i) => ({
        symbol: symbolOf(q),
        color: FLAVOR_COLOR[q.flavor],
        // rings only on a particle: loose quarks in the pot have not arranged their charges
        ring: !hadron(parts).ok
          ? null
          : parts.length === 2
            ? q.anti ? 'cyan' : 'red'
            : TRIPLE[q.anti ? 'anti' : 'quark'][i]!,
        anti: q.anti,
      })),
    outcome() {
      const r = hadron(parts);
      if (!r.ok) return { bound: false, message: L.refusal[r.reason] };
      const p = r.particle;
      return {
        bound: true,
        symbol: p.symbol,
        name: p.name,
        // an antibaryon is told through its particle; mesons all have lines of their own
        about:
          parts.length === 3 && parts[0]!.anti
            ? `${ANTI_ABOUT} ${aboutParticle(parts)}`
            : ABOUT[p.symbol]!,
        rows: [
          [L.card.symbol, `${p.symbol} · ${p.name}`],
          [L.card.makeup, parts.map(symbolOf).join(' ')],
          [L.card.charge, charge(Math.round(p.charge * 3))],
          [L.card.mass, `${num(p.massMeV, Number.isInteger(p.massMeV) ? 0 : 1)} MeV`],
          [L.card.life, p.lifetimeS === null ? (p.symbol.startsWith('p') ? L.extra.stable : '—') : seconds(p.lifetimeS)],
        ],
      };
    },
    add(kind, anti) {
      if (parts.length < MAX_QUARKS) parts.push({ flavor: kind as Flavor, anti });
    },
    removeLast: () => void parts.pop(),
    clear: () => void (parts = []),
    canDecay: () => weakDecay(parts) !== null,
    decay() {
      const next = weakDecay(parts);
      if (!next) return null;
      const q = parts[next.index]!;
      parts = next.parts;
      return q.anti ? L.decayed.anti : L.decayed[q.flavor as 'd' | 's' | 'c' | 'b'];
    },
    enter(step) {
      parts = [...(QUARK_QUESTS.find((x) => x.id === step)?.start ?? [])];
    },
    goal: (step) => QUARK_QUESTS.find((x) => x.id === step)?.goal ?? null,
  };
}
