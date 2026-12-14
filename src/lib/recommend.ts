import { addNutrients, computeRecipe, zeroNutrients } from "./nutrition";
import type { Nutrients, RecipeFull, Targets } from "./nutrition";
import { evaluateRecipePrinciples } from "./white";
import { quoteForRecipe } from "./quotes";
import { dedupeByTitle } from "./dedupe";

export type Recommendation = {
  recipe: RecipeFull;
  perServing: Nutrients;
  score: number;
  reason: string;
  principleScore: number;
  quoteId: string;
};

export function recommendRecipes(
  recipes: RecipeFull[],
  consumed: Nutrients,
  targets: Targets,
  limit = 3,
): Recommendation[] {
  const remaining = {
    kcal: Math.max(targets.kcal - consumed.kcal, 0),
    protein: Math.max(targets.protein - consumed.protein, 0),
    fat: Math.max(targets.fat - consumed.fat, 0),
    carbs: Math.max(targets.carbs - consumed.carbs, 0),
    fiber: Math.max(targets.fiber - consumed.fiber, 0),
    kj: 0,
  };
  const suggestedPortion = Math.min(Math.max(remaining.kcal, 320), 720);
  const scored = recipes.map((recipe) => {
    const scaled = computeRecipe(recipe, recipe.baseVolumeMl);
    const perServing = scaled.perServing;
    const principles = evaluateRecipePrinciples(recipe);
    const density = perServing.kcal / 100;
    const proteinDensity = density > 0 ? perServing.protein / density : 0;
    const quote = quoteForRecipe(recipe);
    const isPlantBased = recipe.items.every(
      (item) => item.ingredient.category !== "Мясо и рыба",
    );
    let score = 0;
    if (remaining.protein > 0) score += proteinDensity * 1.15;
    if (remaining.fiber > 0) score += perServing.fiber * 1.1;
    score += 3 * (1 - Math.min(1, Math.abs(perServing.kcal - suggestedPortion) / suggestedPortion));
    if (perServing.kcal > remaining.kcal + 260) score -= 4;
    if (remaining.carbs < 25 && perServing.carbs > 55) score -= 2.5;
    if (remaining.fat < 12 && perServing.fat > 28) score -= 1.5;
    // Уайт-структура: простой растительный стол, цельные злаки, без жирной выпечки.
    score += (principles.score / 100) * 6;
    if (isPlantBased) score += 2.5;
    // Тяжёлые сладкие/жирные блюда не рекомендуем: бьём по принципу «умеренность».
    if (principles.cautions.some((caution) => /сахара|масла/i.test(caution.title))) score -= 1.5;

    const reasons: string[] = [];
    if (remaining.protein > 25 && perServing.protein >= 18) {
      reasons.push(`${Math.round(perServing.protein)} г белка на порцию`);
    }
    if (remaining.fiber > 6 && perServing.fiber >= 4) {
      reasons.push(`${Math.round(perServing.fiber)} г клетчатки`);
    }
    if (perServing.kcal <= suggestedPortion + 60) {
      reasons.push(`впишется в ${Math.round(remaining.kcal)} ккал остатка`);
    }
    if (principles.score >= 75) {
      reasons.push(`по Уайт: принципы ${principles.score}/100`);
    }
    if (reasons.length === 0) {
      reasons.push(`${Math.round(perServing.kcal)} ккал на порцию — сбалансированный вариант`);
    }
    return {
      recipe,
      perServing,
      score: Math.round(score * 10) / 10,
      reason: reasons.join(", "),
      principleScore: principles.score,
      quoteId: quote.id,
    };
  });
  // В каталоге могут быть рецепты с одинаковыми названиями — показываем один.
  const unique = dedupeByTitle(scored, (item) => item.recipe.title, (item) => item.recipe.steps?.length ?? 0);
  return unique.sort((a, b) => b.score - a.score).slice(0, limit);
}

export function dietAdvice(consumed: Nutrients, targets: Targets): string[] {
  const advice: string[] = [];
  // Совет по Духу пророчества — два приёма, 5–6 часов между ними.
  advice.push(
    "Э. Уайт советовала два приёма пищи в день с интервалом 5–6 часов — не делайте лишних перекусов между ними.",
  );
  const kcalPct = targets.kcal > 0 ? Math.round((consumed.kcal / targets.kcal) * 100) : 0;
  if (kcalPct < 45) advice.push("Калорий пока мало — добавьте полноценный приём пищи с белком.");
  if (kcalPct > 105) advice.push("Дневной калораж превышен. На ужин выберите овощи и белок.");
  if (targets.protein - consumed.protein > 30) {
    advice.push(
      `Не хватает ${Math.round(targets.protein - consumed.protein)} г белка: творог, индейка, курица или рыба.`,
    );
  }
  if (targets.fiber - consumed.fiber > 8) {
    advice.push(
      `Клетчатки не хватает ${Math.round(targets.fiber - consumed.fiber)} г: добавьте капусту, гречку или чечевицу.`,
    );
  }
  if (consumed.fat > targets.fat * 1.1) {
    advice.push("Жиров больше нормы — уменьшите масло и жарку, используйте духовку или мультиварку.");
  }
  if (advice.length === 0) advice.push("Рацион сбалансирован по белкам, жирам и клетчатке. Продолжайте так же.");
  return advice;
}

export function sumEntries(
  entries: Array<{ kcal: number; protein: number; fat: number; carbs: number; fiber: number }> | undefined,
): Nutrients {
  const total = zeroNutrients();
  for (const entry of entries ?? []) {
    total.kcal += entry.kcal;
    total.protein += entry.protein;
    total.fat += entry.fat;
    total.carbs += entry.carbs;
    total.fiber += entry.fiber;
    total.kj += entry.kcal * 4.184;
  }
  return {
    kcal: Math.round(total.kcal * 10) / 10,
    protein: Math.round(total.protein * 10) / 10,
    fat: Math.round(total.fat * 10) / 10,
    carbs: Math.round(total.carbs * 10) / 10,
    fiber: Math.round(total.fiber * 10) / 10,
    kj: Math.round(total.kj * 10) / 10,
  };
}
