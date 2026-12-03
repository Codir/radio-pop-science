/**
 * Quarks u, d, s and the ground-state hadrons they make (PDG values, rounded). A combination is a particle only
 * when it is colourless: three quarks (or three antiquarks) of three different colours, or a quark and an
 * antiquark of the same colour / anticolour. `high` picks the higher spin: 3/2 for baryons, 1 for mesons.
 */
export type Flavor = 'u' | 'd' | 's';
export type Color = 'r' | 'g' | 'b';
export interface Quark {
  readonly flavor: Flavor;
  readonly anti: boolean;
  readonly color: Color;
}
export interface Hadron {
  readonly symbol: string;
  readonly name: string;
  /** Electric charge in units of e. */
  readonly charge: number;
  readonly massMeV: number;
  /** Mean lifetime in seconds; null = stable. */
  readonly lifetimeS: number | null;
}
export type Refusal = 'empty' | 'combo' | 'color' | 'pauli';
export type Result = { readonly ok: true; readonly particle: Hadron } | { readonly ok: false; readonly reason: Refusal };

export const MAX_QUARKS = 3;
export const QUARK_THIRDS: Readonly<Record<Flavor, number>> = { u: 2, d: -1, s: -1 };

type Row = readonly [symbol: string, name: string, massMeV: number, lifetimeS: number | null];

/** Baryons by sorted flavours (s < u order is alphabetical: d, s, u). */
const HALF: Readonly<Record<string, Row>> = {
  duu: ['p', 'протон', 938.3, null],
  ddu: ['n', 'нейтрон', 939.6, 878],
  dsu: ['Λ⁰', 'лямбда', 1115.7, 2.6e-10],
  suu: ['Σ⁺', 'сигма-плюс', 1189.4, 8.0e-11],
  dds: ['Σ⁻', 'сигма-мінус', 1197.4, 1.5e-10],
  ssu: ['Ξ⁰', 'ксі-нуль', 1314.9, 2.9e-10],
  dss: ['Ξ⁻', 'ксі-мінус', 1321.7, 1.6e-10],
};
const THREE_HALVES: Readonly<Record<string, Row>> = {
  uuu: ['Δ⁺⁺', 'дельта', 1232, 5.6e-24],
  duu: ['Δ⁺', 'дельта', 1232, 5.6e-24],
  ddu: ['Δ⁰', 'дельта', 1232, 5.6e-24],
  ddd: ['Δ⁻', 'дельта', 1232, 5.6e-24],
  suu: ['Σ*⁺', 'збуджена сигма', 1383, 1.8e-23],
  dsu: ['Σ*⁰', 'збуджена сигма', 1384, 1.8e-23],
  dds: ['Σ*⁻', 'збуджена сигма', 1387, 1.7e-23],
  ssu: ['Ξ*⁰', 'збуджений ксі', 1532, 7.2e-23],
  dss: ['Ξ*⁻', 'збуджений ксі', 1535, 6.6e-23],
  sss: ['Ω⁻', 'омега-мінус', 1672.5, 8.2e-11],
};
const ANTI_SYMBOL: Readonly<Record<string, string>> = {
  p: 'p̄', n: 'n̄', 'Λ⁰': 'Λ̄⁰', 'Σ⁺': 'Σ̄⁻', 'Σ⁻': 'Σ̄⁺', 'Ξ⁰': 'Ξ̄⁰', 'Ξ⁻': 'Ξ̄⁺',
  'Δ⁺⁺': 'Δ̄⁻⁻', 'Δ⁺': 'Δ̄⁻', 'Δ⁰': 'Δ̄⁰', 'Δ⁻': 'Δ̄⁺', 'Σ*⁺': 'Σ̄*⁻', 'Σ*⁰': 'Σ̄*⁰', 'Σ*⁻': 'Σ̄*⁺',
  'Ξ*⁰': 'Ξ̄*⁰', 'Ξ*⁻': 'Ξ̄*⁺', 'Ω⁻': 'Ω̄⁺',
};
/** Mesons by «quark, antiquark». The neutral uū / dd̄ / ss̄ states mix; the nearest named particle is given. */
const SPIN0: Readonly<Record<string, Row>> = {
  ud: ['π⁺', 'піон', 139.6, 2.6e-8], du: ['π⁻', 'піон', 139.6, 2.6e-8],
  uu: ['π⁰', 'нейтральний піон', 135.0, 8.4e-17], dd: ['π⁰', 'нейтральний піон', 135.0, 8.4e-17],
  us: ['K⁺', 'каон', 493.7, 1.2e-8], su: ['K⁻', 'каон', 493.7, 1.2e-8],
  ds: ['K⁰', 'нейтральний каон', 497.6, null], sd: ['K̄⁰', 'нейтральний антикаон', 497.6, null],
  ss: ['η', 'ета', 547.9, 5.0e-19],
};
const SPIN1: Readonly<Record<string, Row>> = {
  ud: ['ρ⁺', 'ро-мезон', 775, 4.4e-24], du: ['ρ⁻', 'ро-мезон', 775, 4.4e-24],
  uu: ['ρ⁰', 'ро-мезон', 775, 4.4e-24], dd: ['ω', 'омега-мезон', 783, 7.6e-23],
  us: ['K*⁺', 'збуджений каон', 892, 1.3e-23], su: ['K*⁻', 'збуджений каон', 892, 1.3e-23],
  ds: ['K*⁰', 'збуджений каон', 896, 1.4e-23], sd: ['K̄*⁰', 'збуджений антикаон', 896, 1.4e-23],
  ss: ['φ', 'фі-мезон', 1019.5, 1.6e-22],
};

const refuse = (reason: Refusal): Result => ({ ok: false, reason });

/** «протон» → «антипротон», «збуджена сигма» → «збуджена антисигма»: the prefix goes to the noun. */
const antiName = (name: string): string => name.replace(/(\S+)$/, 'анти$1');

function particle(row: Row, symbol: string, thirds: number, anti = false): Result {
  const [, name, massMeV, lifetimeS] = row;
  return { ok: true, particle: { symbol, name: anti ? antiName(name) : name, charge: thirds / 3, massMeV, lifetimeS } };
}

export function hadron(parts: readonly Quark[], high: boolean): Result {
  if (parts.length === 0) return refuse('empty');
  const thirds = parts.reduce((sum, p) => sum + (p.anti ? -1 : 1) * QUARK_THIRDS[p.flavor], 0);
  if (parts.length === 2) {
    const quark = parts.find((p) => !p.anti);
    const anti = parts.find((p) => p.anti);
    if (!quark || !anti) return refuse('color'); // two quarks are never colourless
    if (quark.color !== anti.color) return refuse('color');
    const row = (high ? SPIN1 : SPIN0)[quark.flavor + anti.flavor]!;
    return particle(row, row[0], thirds);
  }
  if (parts.length !== 3 || parts.some((p) => p.anti !== parts[0]!.anti)) return refuse('combo');
  if (new Set(parts.map((p) => p.color)).size !== 3) return refuse('color');
  const key = parts.map((p) => p.flavor).sort().join('');
  const row = (high ? THREE_HALVES : HALF)[key];
  if (!row) return refuse('pauli');
  const anti = parts[0]!.anti;
  return particle(row, anti ? ANTI_SYMBOL[row[0]]! : row[0], thirds, anti);
}

/** The weak decay of one quark: d → u, s → u (u is the lightest and stays). */
export function decay(q: Quark): Quark | null {
  return q.flavor === 'u' ? null : { ...q, flavor: 'u' };
}

/**
 * The decay of a whole particle: one of its quarks changes, and only toward a lighter particle (so the proton
 * stays). Of several ways the one that frees the most mass is taken.
 */
export function weakDecay(parts: readonly Quark[], high: boolean): { index: number; parts: Quark[] } | null {
  const now = hadron(parts, high);
  if (!now.ok) return null;
  let best: { index: number; parts: Quark[] } | null = null;
  let mass = now.particle.massMeV;
  parts.forEach((quark, index) => {
    const changed = decay(quark);
    if (!changed) return;
    const next = parts.map((p, i) => (i === index ? changed : p));
    const r = hadron(next, high);
    if (r.ok && r.particle.massMeV < mass) {
      mass = r.particle.massMeV;
      best = { index, parts: next };
    }
  });
  return best;
}

export type QuarkQuestId = 'proton' | 'neutron' | 'pion' | 'lambda' | 'omega' | 'beta';
export interface QuarkQuest {
  readonly id: QuarkQuestId;
  readonly start: readonly Quark[];
  /** Symbol of the particle to make. */
  readonly goal: string;
}
const u = (color: Color): Quark => ({ flavor: 'u', anti: false, color });
const d = (color: Color): Quark => ({ flavor: 'd', anti: false, color });
export const QUARK_QUESTS: readonly QuarkQuest[] = [
  { id: 'proton', start: [], goal: 'p' },
  { id: 'neutron', start: [], goal: 'n' },
  { id: 'pion', start: [], goal: 'π⁺' },
  { id: 'lambda', start: [], goal: 'Λ⁰' },
  { id: 'omega', start: [], goal: 'Ω⁻' },
  { id: 'beta', start: [d('r'), d('g'), u('b')], goal: 'p' },
];
