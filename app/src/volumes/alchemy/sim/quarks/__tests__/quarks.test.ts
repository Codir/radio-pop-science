import { describe, expect, it } from 'vitest';
import { FLAVORS, QUARK_QUESTS, decay, hadron, weakDecay, type Quark } from '..';

/** «uud», «u~» = antiquark. */
const q = (s: string): Quark[] =>
  [...s.matchAll(/([udscbt])(~?)/g)].map((m) => ({ flavor: m[1] as Quark['flavor'], anti: m[2] === '~' }));
const name = (s: string): string | null => {
  const r = hadron(q(s));
  return r.ok ? r.particle.symbol : null;
};
const why = (s: string): string | null => {
  const r = hadron(q(s));
  return r.ok ? null : r.reason;
};

describe('hadron', () => {
  it('gives the lightest particle of a set, in any order', () => {
    expect([name('uud'), name('duu'), name('udd'), name('uds'), name('sss'), name('uuu')]).toEqual(['p', 'p', 'n', 'Λ⁰', 'Ω⁻', 'Δ⁺⁺']);
    expect([name('ud~'), name('d~u'), name('su~'), name('cc~'), name('udc'), name('ub~')]).toEqual(['π⁺', 'π⁺', 'K⁻', 'ηc', 'Λc⁺', 'B⁺']);
  });
  it('gives the charge and the antiparticle', () => {
    const r = hadron(q('u~u~d~'));
    expect(r.ok && r.particle).toMatchObject({ symbol: 'p̄', name: 'антипротон', charge: -1 });
  });
  it('says why there is no particle', () => {
    expect([why('u'), why('uu'), why('uud~'), why('uut'), why('tt~'), why('bbb')]).toEqual(['combo', 'color', 'combo', 'top', 'top', 'unseen']);
    expect(hadron([])).toEqual({ ok: false, reason: 'empty' });
  });
  it('has a whole charge and an antiparticle name for every set it knows', () => {
    for (const a of FLAVORS)
      for (const b of FLAVORS)
        for (const c of FLAVORS)
          for (const anti of [false, true]) {
            const r = hadron([a, b, c].map((flavor) => ({ flavor, anti })));
            if (!r.ok) continue;
            expect(r.particle.symbol, a + b + c).toBeTruthy();
            expect(Number.isInteger(r.particle.charge), a + b + c).toBe(true);
          }
  });
});

describe('weak decay', () => {
  const after = (s: string): string | null => {
    const next = weakDecay(q(s));
    return next && name(next.parts.map((p) => p.flavor + (p.anti ? '~' : '')).join(''));
  };
  it('changes one quark toward a lighter particle', () => {
    expect([after('ddu'), after('uds'), after('dss'), after('udc'), after('us~')]).toEqual(['p', 'p', 'Λ⁰', 'Λ⁰', 'π⁰']);
    expect(decay(q('b')[0]!)).toEqual(q('c')[0]);
  });
  it('leaves the proton, the neutral pion and a non-particle alone', () => {
    for (const s of ['uud', 'dd~', 'ud', 'd']) expect(weakDecay(q(s)), s).toBeNull();
  });
});

describe('quests', () => {
  it('start unsolved', () => {
    for (const quest of QUARK_QUESTS) expect(name(quest.start.map((p) => p.flavor).join(''))).not.toBe(quest.goal);
    expect(QUARK_QUESTS.map((x) => x.id)).toEqual(['proton', 'neutron', 'pion', 'lambda', 'omega', 'beta']);
  });
});
