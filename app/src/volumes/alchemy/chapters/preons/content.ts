import { defineContent } from '@/content';
import raw from '@alchemy/content/generated/preons.json';
import { FLAT_LABELS } from './labels';

export default defineContent(raw, { labels: FLAT_LABELS });
