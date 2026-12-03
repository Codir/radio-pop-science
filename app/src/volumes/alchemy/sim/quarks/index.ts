/**
 * The six quarks and the lightest hadron each combination of them makes (PDG values, rounded). A particle is three
 * quarks (or three antiquarks), or a quark with an antiquark; colour charges arrange themselves. Three equal quarks
 * exist only with spin 3/2, so that is what they give. The top quark decays before it can bind.
 */
export type Flavor = 'u' | 'd' | 's' | 'c' | 'b' | 't';
export const FLAVORS: readonly Flavor[] = ['u', 'd', 's', 'c', 'b', 't'];
export interface Quark {
  readonly flavor: Flavor;
  readonly anti: boolean;
}
export interface Hadron {
  readonly symbol: string;
  readonly name: string;
  /** Electric charge in units of e. */
  readonly charge: number;
  readonly massMeV: number;
  /** Mean lifetime in seconds; null = no single value (the proton is stable, K⁰ has two). */
  readonly lifetimeS: number | null;
}
export type Refusal = 'empty' | 'combo' | 'color' | 'top' | 'unseen';
export type Result = { readonly ok: true; readonly particle: Hadron } | { readonly ok: false; readonly reason: Refusal };

export const MAX_QUARKS = 3;
export const QUARK_THIRDS: Readonly<Record<Flavor, number>> = { u: 2, d: -1, s: -1, c: 2, b: -1, t: 2 };

type Row = readonly [symbol: string, name: string, massMeV: number, lifetimeS: number | null];

/** Baryons by flavours in alphabetical order. */
const BARYONS: Readonly<Record<string, Row>> = {
  duu: ['p', 'протон', 938.3, null],
  ddu: ['n', 'нейтрон', 939.6, 878],
  dsu: ['Λ⁰', 'лямбда', 1115.7, 2.6e-10],
  suu: ['Σ⁺', 'сигма-плюс', 1189.4, 8.0e-11],
  dds: ['Σ⁻', 'сигма-мінус', 1197.4, 1.5e-10],
  ssu: ['Ξ⁰', 'ксі-нуль', 1314.9, 2.9e-10],
  dss: ['Ξ⁻', 'ксі-мінус', 1321.7, 1.6e-10],
  uuu: ['Δ⁺⁺', 'дельта', 1232, 5.6e-24],
  ddd: ['Δ⁻', 'дельта', 1232, 5.6e-24],
  sss: ['Ω⁻', 'омега-мінус', 1672.5, 8.2e-11],
  cdu: ['Λc⁺', 'чарівна лямбда', 2286.5, 2.0e-13],
  cuu: ['Σc⁺⁺', 'чарівна сигма', 2454, 3.5e-22],
  cdd: ['Σc⁰', 'чарівна сигма', 2453.8, 3.6e-22],
  csu: ['Ξc⁺', 'чарівний ксі', 2467.7, 4.5e-13],
  cds: ['Ξc⁰', 'чарівний ксі', 2470.4, 1.5e-13],
  css: ['Ωc⁰', 'чарівна омега', 2695, 2.7e-13],
  ccu: ['Ξcc⁺⁺', 'двічі чарівний ксі', 3621.6, 2.6e-13],
  bdu: ['Λb⁰', 'нижня лямбда', 5619.6, 1.5e-12],
  buu: ['Σb⁺', 'нижня сигма', 5810.6, 1.3e-22],
  bdd: ['Σb⁻', 'нижня сигма', 5815.6, 1.2e-22],
  bsu: ['Ξb⁰', 'нижній ксі', 5791.9, 1.5e-12],
  bds: ['Ξb⁻', 'нижній ксі', 5797, 1.6e-12],
  bss: ['Ωb⁻', 'нижня омега', 6045.8, 1.6e-12],
};
const ANTI_SYMBOL: Readonly<Record<string, string>> = {
  p: 'p̄', n: 'n̄', 'Λ⁰': 'Λ̄⁰', 'Σ⁺': 'Σ̄⁻', 'Σ⁻': 'Σ̄⁺', 'Ξ⁰': 'Ξ̄⁰', 'Ξ⁻': 'Ξ̄⁺', 'Δ⁺⁺': 'Δ̄⁻⁻', 'Δ⁻': 'Δ̄⁺',
  'Ω⁻': 'Ω̄⁺', 'Λc⁺': 'Λ̄c⁻', 'Σc⁺⁺': 'Σ̄c⁻⁻', 'Σc⁰': 'Σ̄c⁰', 'Ξc⁺': 'Ξ̄c⁻', 'Ξc⁰': 'Ξ̄c⁰', 'Ωc⁰': 'Ω̄c⁰',
  'Ξcc⁺⁺': 'Ξ̄cc⁻⁻', 'Λb⁰': 'Λ̄b⁰', 'Σb⁺': 'Σ̄b⁻', 'Σb⁻': 'Σ̄b⁺', 'Ξb⁰': 'Ξ̄b⁰', 'Ξb⁻': 'Ξ̄b⁺', 'Ωb⁻': 'Ω̄b⁺',
};
/** Mesons by «quark, antiquark». The neutral uū / dd̄ / ss̄ states mix; the nearest named particle is given. */
const MESONS: Readonly<Record<string, Row>> = {
  ud: ['π⁺', 'піон', 139.6, 2.6e-8], du: ['π⁻', 'піон', 139.6, 2.6e-8],
  uu: ['π⁰', 'нейтральний піон', 135.0, 8.4e-17], dd: ['π⁰', 'нейтральний піон', 135.0, 8.4e-17],
  us: ['K⁺', 'каон', 493.7, 1.2e-8], su: ['K⁻', 'каон', 493.7, 1.2e-8],
  ds: ['K⁰', 'нейтральний каон', 497.6, null], sd: ['K̄⁰', 'нейтральний антикаон', 497.6, null],
  ss: ['η', 'ета', 547.9, 5.0e-19],
  cu: ['D⁰', 'D-мезон', 1864.8, 4.1e-13], uc: ['D̄⁰', 'D-антимезон', 1864.8, 4.1e-13],
  cd: ['D⁺', 'D-мезон', 1869.7, 1.0e-12], dc: ['D⁻', 'D-мезон', 1869.7, 1.0e-12],
  cs: ['Ds⁺', 'дивний D-мезон', 1968.4, 5.0e-13], sc: ['Ds⁻', 'дивний D-мезон', 1968.4, 5.0e-13],
  cc: ['ηc', 'ета-c', 2984, 2.2e-23],
  ub: ['B⁺', 'B-мезон', 5279.4, 1.6e-12], bu: ['B⁻', 'B-мезон', 5279.4, 1.6e-12],
  db: ['B⁰', 'B-мезон', 5279.7, 1.5e-12], bd: ['B̄⁰', 'B-антимезон', 5279.7, 1.5e-12],
  sb: ['Bs⁰', 'дивний B-мезон', 5366.9, 1.5e-12], bs: ['B̄s⁰', 'дивний B-антимезон', 5366.9, 1.5e-12],
  cb: ['Bc⁺', 'чарівний B-мезон', 6274.5, 5.1e-13], bc: ['Bc⁻', 'чарівний B-мезон', 6274.5, 5.1e-13],
  bb: ['ηb', 'ета-b', 9399, 6.6e-23],
};
const refuse = (reason: Refusal): Result => ({ ok: false, reason });

/** «протон» → «антипротон», «збуджена сигма» → «збуджена антисигма»: the prefix goes to the noun. */
const antiName = (name: string): string => name.replace(/(\S+)$/, 'анти$1');

function particle(row: Row, symbol: string, thirds: number, anti = false): Result {
  const [, name, massMeV, lifetimeS] = row;
  return { ok: true, particle: { symbol, name: anti ? antiName(name) : name, charge: thirds / 3, massMeV, lifetimeS } };
}

export function hadron(parts: readonly Quark[]): Result {
  if (parts.length === 0) return refuse('empty');
  const quarks = parts.filter((p) => !p.anti);
  const antis = parts.length - quarks.length;
  const pair = parts.length === 2 && antis === 1;
  const triple = parts.length === 3 && (antis === 0 || antis === 3);
  if (parts.length === 2 && !pair) return refuse('color'); // two quarks are never colourless
  if (!pair && !triple) return refuse('combo');
  if (parts.some((p) => p.flavor === 't')) return refuse('top');
  const thirds = parts.reduce((sum, p) => sum + (p.anti ? -1 : 1) * QUARK_THIRDS[p.flavor], 0);
  if (pair) {
    const row = MESONS[quarks[0]!.flavor + parts.find((p) => p.anti)!.flavor]!;
    return particle(row, row[0], thirds);
  }
  const row = BARYONS[parts.map((p) => p.flavor).sort().join('')];
  if (!row) return refuse('unseen');
  const anti = antis === 3;
  return particle(row, anti ? ANTI_SYMBOL[row[0]]! : row[0], thirds, anti);
}

/** The main weak transition of a quark: d, s → u or lighter, c → s, b → c; u stays. */
const TO: Readonly<Partial<Record<Flavor, Flavor>>> = { d: 'u', s: 'u', c: 's', b: 'c' };
export function decay(q: Quark): Quark | null {
  const flavor = TO[q.flavor];
  return flavor ? { ...q, flavor } : null;
}

/**
 * The decay of a whole particle: one of its quarks changes, and only toward a lighter particle (so the proton
 * stays). Of several ways the one that frees the most mass is taken.
 */
export function weakDecay(parts: readonly Quark[]): { index: number; parts: Quark[] } | null {
  const now = hadron(parts);
  if (!now.ok) return null;
  let best: { index: number; parts: Quark[] } | null = null;
  let mass = now.particle.massMeV;
  parts.forEach((quark, index) => {
    const changed = decay(quark);
    if (!changed) return;
    const next = parts.map((p, i) => (i === index ? changed : p));
    const r = hadron(next);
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
const u: Quark = { flavor: 'u', anti: false };
const d: Quark = { flavor: 'd', anti: false };
export const QUARK_QUESTS: readonly QuarkQuest[] = [
  { id: 'proton', start: [], goal: 'p' },
  { id: 'neutron', start: [], goal: 'n' },
  { id: 'pion', start: [], goal: 'π⁺' },
  { id: 'lambda', start: [], goal: 'Λ⁰' },
  { id: 'omega', start: [], goal: 'Ω⁻' },
  { id: 'beta', start: [d, d, u], goal: 'p' },
];
