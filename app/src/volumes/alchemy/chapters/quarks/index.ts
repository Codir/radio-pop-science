import { manifestText } from '@/content';
import { defineChapter } from '@/engine/api';
import meta from '@alchemy/content/generated/quarks.manifest.json';

export default defineChapter({
  id: 'quarks',
  order: meta.order,
  group: 'particles',
  ...manifestText(meta, { subtitle: 'Шість квестів і вільний конструктор' }),
  axisValue: -18,
  theme: { accent: 'amber', sky: 'micro', mood: 'micro' },
  load: () => import('./scene'),
});
