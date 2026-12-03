import { describe, expect, it } from 'vitest';
import raw from '@alchemy/content/generated/preons.json';
import { STEP_IDS } from '../chapter';
import manifest from '../index';

describe('preons manifest', () => {
  it('lists the steps of the document, in order', () => {
    expect(manifest.steps.map((s) => s.id)).toEqual(raw.steps.map((s) => s.id));
    expect([...STEP_IDS]).toEqual(raw.steps.map((s) => s.id));
    expect(manifest).toMatchObject({ id: 'preons', group: 'particles', axisValue: -19 });
  });
});
