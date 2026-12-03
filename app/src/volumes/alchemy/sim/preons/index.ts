/**
 * The rishon model (Harari 1979, Shupe 1979) — a HYPOTHESIS: preons have never been observed. Two preons, T
 * (charge +1/3) and V (0), and their antiparticles; three preons, or three antipreons, make one particle of the
 * first generation. In a mixed triple (TTV, TVT, VTT) the place of the odd one stands for the quark's colour.
 */
export interface Preon {
  readonly kind: 'T' | 'V';
  readonly anti: boolean;
}
export interface Composite {
  readonly symbol: string;
  readonly name: string;
  /** Electric charge in thirds of e. */
  readonly thirds: number;
  /** Colour of a quark (anticolour of an antiquark); null for a lepton. */
  readonly color: 'r' | 'g' | 'b' | null;
  /** The colour is an anticolour (an antiquark: ū, d̄). */
  readonly anticolor: boolean;
}
export type Refusal = 'empty' | 'count' | 'mixed';
export type Result =
  | { readonly ok: true; readonly particle: Composite }
  | { readonly ok: false; readonly reason: Refusal };

export const MAX_PREONS = 3;

/** By the number of T (0…3): [preon triple, antipreon triple]. */
const TABLE: readonly (readonly [readonly [string, string], readonly [string, string]])[] = [
  [['νₑ', 'нейтрино'], ['ν̄ₑ', 'антинейтрино']],
  [['d̄', 'антикварк d'], ['d', 'кварк d']],
  [['u', 'кварк u'], ['ū', 'антикварк u']],
  [['e⁺', 'позитрон'], ['e⁻', 'електрон']],
];
const COLORS = ['r', 'g', 'b'] as const;

export function composite(parts: readonly Preon[]): Result {
  if (parts.length === 0) return { ok: false, reason: 'empty' };
  if (parts.length !== 3) return { ok: false, reason: 'count' };
  const anti = parts[0]!.anti;
  if (parts.some((p) => p.anti !== anti)) return { ok: false, reason: 'mixed' };
  const ts = parts.filter((p) => p.kind === 'T').length;
  const [symbol, name] = TABLE[ts]![anti ? 1 : 0];
  const odd = ts === 1 || ts === 2 ? parts.findIndex((p) => p.kind === (ts === 1 ? 'T' : 'V')) : -1;
  // d is made of antipreons and d̄ of preons: for one T the other way round than for u
  const anticolor = ts === 1 ? !anti : ts === 2 && anti;
  return { ok: true, particle: { symbol, name, thirds: anti && ts > 0 ? -ts : ts, color: odd < 0 ? null : COLORS[odd]!, anticolor } };
}

export type PreonQuestId = 'electron' | 'up' | 'down' | 'neutrino';
export const PREON_QUESTS: readonly { readonly id: PreonQuestId; readonly goal: string }[] = [
  { id: 'electron', goal: 'e⁻' },
  { id: 'up', goal: 'u' },
  { id: 'down', goal: 'd' },
  { id: 'neutrino', goal: 'νₑ' },
];
