/**
 * Дедупликация рецептов по заголовку (с опцией «лучше той, у кого шагов больше»).
 * В каталоге могут появляться похожие рецепты с одинаковым названием
 * (например, «Булгур с нутом и овощами» в двух копиях).
 */

import type { RecipeFull } from "./nutrition";

export const normalizeTitle = (title: string) =>
  title.trim().toLowerCase().replace(/\s+/g, " ");

export function dedupeByTitle<T>(
  items: T[],
  getTitle: (item: T) => string,
  getStepCount?: (item: T) => number,
): T[] {
  const byTitle = new Map<string, T>();
  const stepCount = getStepCount ?? (() => 0);
  for (const item of items) {
    const key = normalizeTitle(getTitle(item));
    const existing = byTitle.get(key);
    if (!existing) {
      byTitle.set(key, item);
      continue;
    }
    if (stepCount(item) > stepCount(existing)) byTitle.set(key, item);
  }
  return [...byTitle.values()];
}

/**
 * Дедупликация каталога рецептов по заголовку.
 * При равном числе шагов предпочитаем рецепт, стоящий раньше в каталоге
 * (тот обычно более детальный). Находится в одном месте, чтобы home-страница
 * и каталог не расходились.
 */
export function dedupeRecipes(catalog: RecipeFull[]): RecipeFull[] {
  return dedupeByTitle(
    catalog,
    (item) => item.title,
    (item) => item.steps?.length ?? 0,
  );
}
