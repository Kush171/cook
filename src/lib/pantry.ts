import { computeRecipe } from "./nutrition";
import type { RecipeFull } from "./nutrition";
import { evaluateRecipePrinciples } from "./white";

export type PantryEntry = { ingredientId: number; amountG: number | null };

export type PantryMatch = {
  slug: string;
  recipeId: number;
  title: string;
  emoji: string;
  accent: string;
  category: string;
  deviceLabels: string[];
  coverage: number;
  haveCount: number;
  totalCount: number;
  have: Array<{ name: string; needGrams: number; unit: string }>;
  missing: Array<{ name: string; needGrams: number; unit: string; ingredientId: number }>;
  optionalMissing: number;
  calories: number;
  protein: number;
  fiber: number;
  principleScore: number;
  minutes: number;
  portions: number;
  canCookNow: boolean;
};

const MAIN_INGREDIENT = /фарш|говяд|куриц|индейк|судак|треск|лосос|печень|мясо/i;

export function matchPantry(
  catalog: RecipeFull[],
  pantry: PantryEntry[],
  options: { onlyComplete?: boolean; limit?: number } = {},
): PantryMatch[] {
  const have = new Map(pantry.map((entry) => [entry.ingredientId, entry.amountG]));
  const matches: PantryMatch[] = [];

  for (const recipe of catalog) {
    if (recipe.items.length === 0) continue;
    const scaled = computeRecipe(recipe, recipe.baseVolumeMl);
    const ratio = 1 / Math.max(scaled.servings, 0.5);
    const haveItems: PantryMatch["have"] = [];
    const missingItems: PantryMatch["missing"] = [];
    let optionalMissing = 0;

    for (const item of recipe.items) {
      const ingredientId = item.ingredient.id;
      const name = item.ingredient.name;
      const unit = item.ingredient.unit;
      const needPerServing = Math.max(1, Math.round(item.amountG * Math.max(ratio, 0.5) * 10) / 10);
      const stock = have.get(ingredientId);
      const isOptional = /вода|соль|перец|специ|лавров|корица|зелень|укроп|петрушк|сода|разрыхл/i.test(name);
      if (stock !== undefined) {
        const sufficient = stock === null || stock <= 0 || stock >= needPerServing;
        if (sufficient) {
          haveItems.push({ name, needGrams: needPerServing, unit });
        } else {
          missingItems.push({ name, needGrams: needPerServing, unit, ingredientId });
        }
      } else if (isOptional) {
        optionalMissing += 1;
      } else {
        missingItems.push({ name, needGrams: needPerServing, unit, ingredientId });
      }
    }

    const totalCount = recipe.items.length;
    const haveCount = haveItems.length;
    if (haveCount === 0) continue;
    const coverage = Math.round((haveCount / totalCount) * 100);
    const mainMissing = missingItems.some((item) => MAIN_INGREDIENT.test(item.name));
    const missingRequired = missingItems.length;
    if (options.onlyComplete && missingRequired > 0) continue;

    const principles = evaluateRecipePrinciples(recipe);
    matches.push({
      slug: recipe.slug,
      recipeId: recipe.id,
      title: recipe.title,
      emoji: recipe.emoji,
      accent: recipe.accent,
      category: recipe.category,
      deviceLabels: recipe.devices,
      coverage,
      haveCount,
      totalCount,
      have: haveItems,
      missing: missingItems,
      optionalMissing,
      calories: Math.round(scaled.perServing.kcal),
      protein: Math.round(scaled.perServing.protein),
      fiber: Math.round(scaled.perServing.fiber),
      principleScore: principles.score,
      minutes: recipe.prepMinutes + recipe.cookMinutes,
      portions: Math.max(1, Math.round(scaled.servings)),
      canCookNow: missingRequired === 0 || (!mainMissing && missingRequired <= 1),
    });
  }

  return matches
    .sort(
      (a, b) =>
        Number(b.canCookNow) - Number(a.canCookNow) ||
        b.coverage - a.coverage ||
        b.principleScore - a.principleScore,
    )
    .slice(0, options.limit ?? 30);
}
