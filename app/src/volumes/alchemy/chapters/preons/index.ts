import { manifestText } from '@/content';
import { defineChapter } from '@/engine/api';
import meta from '@alchemy/content/generated/preons.manifest.json';

export default defineChapter({
  id: 'preons',
  order: meta.order,
  group: 'particles',
  ...manifestText(meta, { subtitle: 'Гіпотеза: чотири квести і вільний конструктор' }),
  axisValue: -19,
  theme: { accent: 'magenta', sky: 'micro', mood: 'micro' },
  load: () => import('./scene'),
});
