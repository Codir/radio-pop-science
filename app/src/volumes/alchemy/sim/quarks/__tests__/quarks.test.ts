import { describe, expect, it } from 'vitest';
import { QUARK_QUESTS, decay, hadron, weakDecay, type Quark } from '..';

const q = (s: string): Quark[] =>
  s.split(' ').map((t) => ({ flavor: t[0] as Quark['flavor'], anti: t.includes('~'), color: t.at(-1) as Quark['color'] }));
const name = (s: string, high = false): string | null => {
  const r = hadron(q(s), high);
  return r.ok ? r.particle.symbol : null;
};
const why = (s: string, high = false): string | null => {
  const r = hadron(q(s), high);
  return r.ok ? null : r.reason;
};

describe('hadron', () => {
  it('builds nucleons and other baryons from colourless triples, in any order', () => {
    expect(name('u:r u:g d:b')).toBe('p');
    expect(name('d:b u:r u:g')).toBe('p');
    expect(name('d:r d:g u:b')).toBe('n');
    expect(name('u:r d:g s:b')).toBe('Λ⁰');
    expect(name('u:r u:g d:b', true)).toBe('Δ⁺');
    expect(name('s:r s:g s:b', true)).toBe('Ω⁻');
  });
  it('gives the charge in thirds and the antiparticle', () => {
    const r = hadron(q('u~:r u~:g d~:b'), false);
    expect(r.ok && r.particle).toMatchObject({ symbol: 'p̄', charge: -1 });
  });
  it('builds mesons from a quark and an antiquark of its anticolour', () => {
    expect(name('u:r d~:r')).toBe('π⁺');
    expect(name('d~:g u:g')).toBe('π⁺');
    expect(name('s:b u~:b')).toBe('K⁻');
    expect(name('u:r d~:r', true)).toBe('ρ⁺');
    expect(name('s:r s~:r', true)).toBe('φ');
  });
  it('refuses what cannot exist, with the reason', () => {
    expect(why('u:r u:r d:b')).toBe('color');
    expect(why('u:r d~:g')).toBe('color');
    expect(why('u:r u:g')).toBe('color');
    expect(why('u:r u:g d~:b')).toBe('combo');
    expect(why('u:r')).toBe('combo');
    expect(why('u:r u:g u:b')).toBe('pauli');
    expect(hadron([], false)).toEqual({ ok: false, reason: 'empty' });
  });
});

describe('weak decay of one quark', () => {
  it('turns d or s into u, keeping colour; u stays', () => {
    expect(decay(q('d:r')[0]!)).toEqual(q('u:r')[0]);
    expect(decay(q('s~:g')[0]!)).toEqual(q('u~:g')[0]);
    expect(decay(q('u:r')[0]!)).toBeNull();
  });
});

describe('weak decay of a particle', () => {
  const after = (s: string): string | null => {
    const next = weakDecay(q(s), false);
    const r = next && hadron(next.parts, false);
    return r && r.ok ? r.particle.symbol : null;
  };
  it('happens only toward a lighter particle, the largest step first', () => {
    expect(after('d:r d:g u:b')).toBe('p');
    expect(after('u:r d:g s:b')).toBe('p');
    expect(after('d:r s:g s:b')).toBe('Λ⁰');
    expect(after('u:r s~:r')).toBe('π⁰');
  });
  it('leaves the proton, the neutral pion and a non-particle alone', () => {
    for (const s of ['u:r u:g d:b', 'd:r d~:r', 'd:r d:r u:b', 'd:r']) expect(weakDecay(q(s), false), s).toBeNull();
  });
});

describe('refusals and names', () => {
  it('calls two quarks not colourless, and puts «анти» before the noun', () => {
    expect(why('u:r d:g')).toBe('color');
    const r = hadron(q('u~:r u~:g s~:b'), true);
    expect(r.ok && r.particle.name).toBe('збуджена антисигма');
  });
});

describe('quests', () => {
  it('start unsolved and name a reachable goal', () => {
    for (const quest of QUARK_QUESTS) {
      const start = hadron(quest.start, false);
      expect(start.ok && start.particle.symbol).not.toBe(quest.goal);
    }
    expect(QUARK_QUESTS.map((x) => x.id)).toEqual(['proton', 'neutron', 'pion', 'lambda', 'omega', 'beta']);
  });
});
