/** The rishon model as the shared constructor sees it. */
import { MAX_PREONS, PREON_QUESTS, composite, type Preon } from '@alchemy/sim/preons';
import type { ConstructorModel } from '@alchemy/shared/constructor/model';
import { charge } from '@alchemy/shared/constructor/text';
import { ABOUT } from '../about';
import { L } from '../labels';

const KIND_COLOR = { T: 'pink', V: 'sky' } as const;
const symbolOf = (p: Preon): string => (p.anti ? `${p.kind}\u0304` : p.kind);

export function preonModel(): ConstructorModel {
  let parts: Preon[] = [];
  return {
    max: MAX_PREONS,
    antiSwitch: false,
    // two preons and their two antiparticles, side by side
    kinds: [
      { id: 'T', label: 'T' },
      { id: 'V', label: 'V' },
      { id: 'antiT', label: 'T\u0304' },
      { id: 'antiV', label: 'V\u0304' },
    ],
    decayLabel: null,
    pieces: () => parts.map((p) => ({ symbol: symbolOf(p), color: KIND_COLOR[p.kind], ring: null, anti: p.anti })),
    outcome() {
      const r = composite(parts);
      if (!r.ok) return { bound: false, message: L.refusal[r.reason] };
      const { symbol, name, thirds, color, anticolor } = r.particle;
      const names = anticolor ? L.anticolors : L.colors;
      return {
        bound: true,
        symbol,
        name,
        about: ABOUT[symbol]!,
        rows: [
          [L.card.symbol, `${symbol} · ${name}`],
          [L.card.makeup, parts.map(symbolOf).join(' ')],
          [L.card.charge, charge(thirds)],
          [L.card.color, color === null ? L.card.none : names[color]],
        ],
      };
    },
    add(kind) {
      if (parts.length < MAX_PREONS) parts.push({ kind: kind.endsWith('V') ? 'V' : 'T', anti: kind.startsWith('anti') });
    },
    removeLast: () => void parts.pop(),
    clear: () => void (parts = []),
    canDecay: () => false,
    decay: () => null,
    enter: () => void (parts = []),
    goal: (step) => PREON_QUESTS.find((x) => x.id === step)?.goal ?? null,
  };
}
