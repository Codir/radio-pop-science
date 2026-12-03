/** Step ids = the quests of the model plus the free constructor, in the order of the document. */
import { PREON_QUESTS } from '@alchemy/sim/preons';

export const STEP_IDS: readonly string[] = [...PREON_QUESTS.map((q) => q.id), 'free'];
