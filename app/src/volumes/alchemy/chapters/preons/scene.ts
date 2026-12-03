import { defineScene } from '@/engine/api';
import { constructorScene } from '@alchemy/shared/constructor/scene';
import { STEP_IDS } from './chapter';
import { L } from './labels';
import { preonModel } from './parts/model';

export default defineScene((ctx) =>
  constructorScene(ctx, {
    id: 'preons',
    steps: STEP_IDS,
    model: preonModel(),
    labels: L.ui,
    binding: 'magenta',
    honesty: [{ text: L.extra.hypothesis }, 'notToScale'],
  }),
);
