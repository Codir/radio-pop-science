import { defineScene } from '@/engine/api';
import { constructorScene } from '@alchemy/shared/constructor/scene';
import { STEP_IDS } from './chapter';
import { L } from './labels';
import { quarkModel } from './parts/model';

export default defineScene((ctx) =>
  constructorScene(ctx, {
    id: 'quarks',
    steps: STEP_IDS,
    model: quarkModel(),
    labels: L.ui,
    binding: 'lime',
    honesty: ['simplified', 'notToScale'],
  }),
);
