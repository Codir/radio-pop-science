/** Scene and control captions; panel copy comes from the document (`content.ts`). */
export const L = {
  ui: {
    add: 'Додати', remove: 'Прибрати', clear: 'Очистити', anti: 'Антикварк', kind: 'Кварк', color: 'Колірний заряд',
    board: 'Частинка', goal: 'Мета:', done: 'Готово:', freeGoal: 'Вільний конструктор: складайте будь-що',
    found: 'Зібрано:',
  },
  extra: { spin: 'Вищий спін', decay: 'Слабкий розпад', stable: 'розпаду не спостерігали' },
  colors: { r: 'Червоний', g: 'Зелений', b: 'Синій' },
  card: { symbol: 'Частинка', charge: 'Заряд', makeup: 'Склад', mass: 'Маса', life: 'Час життя', anti: 'анти-' },
  refusal: {
    empty: 'Додайте кварк', combo: 'Потрібні три кварки або кварк з антикварком',
    color: 'Поєднання не безбарвне', pauli: 'Три однакові кварки бувають лише з вищим спіном',
  },
  decayed: { d: 'd → u: вилетіли електрон і антинейтрино', s: 's → u: вилетіли електрон і антинейтрино', anti: 'антикварк → анти-u: вилетіли позитрон і нейтрино' },
} as const;

export const FLAT_LABELS: Record<string, string> = Object.fromEntries(
  Object.entries(L).flatMap(([group, items]) => Object.entries(items).map(([key, text]) => [`${group}.${key}`, text])),
);
