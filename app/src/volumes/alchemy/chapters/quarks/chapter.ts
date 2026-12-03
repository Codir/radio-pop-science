/** Step ids = the quests of the model plus the free constructor, in the order of the document. */
import { QUARK_QUESTS } from '@alchemy/sim/quarks';

export const STEP_IDS: readonly string[] = [...QUARK_QUESTS.map((q) => q.id), 'free'];
