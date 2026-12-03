/** Scene and control captions; panel copy comes from the document (`content.ts`). */
export const L = {
  ui: {
    assemble: 'Зібрати', pot: 'Накидайте з інвентарю і натисніть «Зібрати»', remove: 'Прибрати', clear: 'Очистити', anti: 'Антипреон',
    board: 'Частинка (гіпотеза)', goal: 'Мета:', done: 'Готово:', freeGoal: 'Вільний конструктор: складайте будь-що',
    found: 'Зібрано:',
  },
  extra: { hypothesis: 'гіпотеза: преонів не спостерігали' },
  card: { symbol: 'Частинка', charge: 'Заряд', makeup: 'Склад', color: 'Колірний заряд', none: 'немає' },
  colors: { r: 'червоний', g: 'зелений', b: 'синій' },
  anticolors: { r: 'античервоний', g: 'антизелений', b: 'антисиній' },
  refusal: {
    empty: 'Додайте преон', count: 'Потрібні три преони', mixed: 'Суміш преонів з антипреонами не дає частинки',
  },
} as const;

export const FLAT_LABELS: Record<string, string> = Object.fromEntries(
  Object.entries(L).flatMap(([group, items]) => Object.entries(items).map(([key, text]) => [`${group}.${key}`, text])),
);
