/** Scene and control captions; panel copy comes from the document (`content.ts`). */
export const L = {
  ui: {
    assemble: 'Зібрати', pot: 'Накидайте з інвентарю і натисніть «Зібрати»', remove: 'Прибрати', clear: 'Очистити', anti: 'Антикварк',
    board: 'Частинка', goal: 'Мета:', done: 'Готово:', freeGoal: 'Вільний конструктор: складайте будь-що',
    found: 'Зібрано:',
  },
  extra: { decay: 'Слабкий розпад', stable: 'розпаду не спостерігали' },
  card: { symbol: 'Частинка', charge: 'Заряд', makeup: 'Склад', mass: 'Маса', life: 'Час життя', anti: 'анти-' },
  refusal: {
    empty: 'Додайте кварк', combo: 'Не складається: потрібні три кварки або кварк з антикварком',
    color: 'Не складається: два кварки не бувають безбарвними', unseen: 'Такої частинки ще не спостерігали',
    top: 'Top-кварк розпадається раніше, ніж встигає зліпитися з іншими',
  },
  decayed: {
    d: 'd → u: вилетіли електрон і антинейтрино', s: 's → u: вилетіли електрон і антинейтрино',
    c: 'c → s: вилетіли позитрон і нейтрино', b: 'b → c: вилетіли електрон і антинейтрино',
    anti: 'розпався антикварк: вилетіли античастинки',
  },
} as const;

export const FLAT_LABELS: Record<string, string> = Object.fromEntries(
  Object.entries(L).flatMap(([group, items]) => Object.entries(items).map(([key, text]) => [`${group}.${key}`, text])),
);
