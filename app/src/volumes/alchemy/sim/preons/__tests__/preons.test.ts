import { describe, expect, it } from 'vitest';
import { composite, type Preon } from '..';

/** `t` = T, `v` = V, upper case = anti. */
const p = (s: string): Preon[] => [...s].map((c) => ({ kind: c.toLowerCase() === 't' ? 'T' : 'V', anti: c !== c.toLowerCase() }));
const of = (s: string) => composite(p(s));

describe('composite (Harari–Shupe)', () => {
  it('gives the first generation', () => {
    const table: [string, string, number][] = [
      ['ttt', 'e⁺', 3], ['TTT', 'e⁻', -3], ['ttv', 'u', 2], ['TTV', 'ū', -2],
      ['tvv', 'd̄', 1], ['TVV', 'd', -1], ['vvv', 'νₑ', 0], ['VVV', 'ν̄ₑ', 0],
    ];
    for (const [s, symbol, thirds] of table) {
      const r = of(s);
      expect(r.ok && [r.particle.symbol, r.particle.thirds], s).toEqual([symbol, thirds]);
    }
  });
  it('reads the colour of a quark from the order', () => {
    const colour = (s: string) => {
      const r = of(s);
      return r.ok ? r.particle.color : undefined;
    };
    expect([colour('ttv'), colour('tvt'), colour('vtt')]).toEqual(['b', 'g', 'r']);
    expect(colour('ttt')).toBeNull();
  });
  it("tells a quark's colour from an antiquark's anticolour", () => {
    const anti = (s: string) => {
      const r = of(s);
      return r.ok && r.particle.anticolor;
    };
    expect([anti('ttv'), anti('TVV'), anti('TTV'), anti('tvv')]).toEqual([false, false, true, true]);
  });
  it('refuses a mixture and an incomplete triple', () => {
    expect(of('')).toEqual({ ok: false, reason: 'empty' });
    expect(of('tt')).toEqual({ ok: false, reason: 'count' });
    expect(of('tTv')).toEqual({ ok: false, reason: 'mixed' });
  });
});
