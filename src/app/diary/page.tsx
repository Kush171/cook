import DiaryClient from "@/components/DiaryClient";
import { toDiaryOption } from "@/lib/cards";
import { dedupeRecipes } from "@/lib/dedupe";
import { computeTargets } from "@/lib/nutrition";
import { dietAdvice, recommendRecipes, sumEntries } from "@/lib/recommend";
import { getCatalog, getComparisons, getDiaryEntries, getIngredientsList, getProfile, getWater } from "@/lib/queries";
import { requireSessionUserId } from "@/lib/session";
import { isISODate, todayISO } from "@/lib/date";
import { adventistCounsels } from "@/lib/white";
import { quoteOfTheDay } from "@/lib/quotes";
import { chainLabel } from "@/lib/pricing";

export const dynamic = "force-dynamic";

export default async function DiaryPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const userId = await requireSessionUserId();
  const params = await searchParams;
  const date = isISODate(params.date) ? params.date : todayISO();

  const [entries, profile, catalogRaw, ingredients, comparisons, water] = await Promise.all([
    getDiaryEntries(userId, date),
    getProfile(userId),
    getCatalog(),
    getIngredientsList(),
    getComparisons(),
    getWater(userId, date),
  ]);
  const catalog = dedupeRecipes(catalogRaw);
  const comparisonById = new Map(comparisons.map((comparison) => [comparison.ingredientId, comparison]));
  const targets = computeTargets(profile);
  const totals = sumEntries(entries);
  const recommendations = recommendRecipes(catalog, totals, targets, 3).map(({ recipe, perServing, reason }) => ({
    slug: recipe.slug,
    title: recipe.title,
    emoji: recipe.emoji,
    accent: recipe.accent,
    category: recipe.category,
    kcal: Math.round(perServing.kcal),
    protein: Math.round(perServing.protein),
    fiber: Math.round(perServing.fiber),
    reason,
  }));

  return (
    <DiaryClient
      date={date}
      entries={entries.map((entry) => ({
        id: entry.id,
        meal: entry.meal,
        eatenAt: entry.eatenAt,
        title: entry.title,
        grams: entry.grams,
        kcal: entry.kcal,
        protein: entry.protein,
        fat: entry.fat,
        carbs: entry.carbs,
        fiber: entry.fiber,
        recipeId: entry.recipeId,
      }))}
      totals={totals}
      targets={targets}
      recipes={catalog.map(toDiaryOption)}
      products={ingredients.map((ingredient) => {
        const comparison = comparisonById.get(ingredient.id);
        const stocked = (comparison?.options ?? []).filter((option) => option.inStock);
        return {
          id: ingredient.id,
          name: ingredient.name,
          category: ingredient.category,
          unit: ingredient.unit,
          per100: {
            kcal: Math.round(ingredient.kcal * 10) / 10,
            protein: Math.round(ingredient.protein * 10) / 10,
            fat: Math.round(ingredient.fat * 10) / 10,
            carbs: Math.round(ingredient.carbs * 10) / 10,
            fiber: Math.round(ingredient.fiber * 10) / 10,
          },
          shopChains: stocked.map((option) => chainLabel(option.chain)).slice(0, 4),
          bestPricePer100: comparison?.best ? Math.round(comparison.best.pricePer100 * 100) / 100 : null,
        };
      })}
      recommendations={recommendations}
      counsels={adventistCounsels(entries, totals, targets)}
      water={water}
      advice={dietAdvice(totals, targets)}
      quote={quoteOfTheDay(date)}
    />
  );
}
