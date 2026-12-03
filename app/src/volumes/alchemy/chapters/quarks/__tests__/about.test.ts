import { describe, expect, it } from 'vitest';
import { FLAVORS, hadron, type Quark } from '@alchemy/sim/quarks';
import { quarkModel } from '../parts/model';

describe('particle descriptions', () => {
  it('describe every particle the quarks can make', () => {
    const quarks: Quark[] = FLAVORS.flatMap((flavor) => [false, true].map((anti) => ({ flavor, anti })));
    const sets = quarks.flatMap((a) => quarks.flatMap((b) => [[a, b], ...quarks.map((c) => [a, b, c])]));
    for (const set of sets) {
      if (!hadron(set).ok) continue;
      const model = quarkModel();
      for (const q of set) model.add(q.flavor, q.anti);
      const out = model.outcome();
      expect(out.bound && out.about.length > 10 && !out.about.includes('undefined'), JSON.stringify(set)).toBe(true);
    }
  });
});
