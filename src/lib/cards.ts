import { computeRecipe } from "./nutrition";
import type { RecipeFull } from "./nutrition";
import { evaluateRecipePrinciples } from "./white";
import { isBreakfastTitle } from "./constants";
import { photoForRecipe } from "./photos";
import { toolFitScore } from "./equipment";
import type { CustomKitchenTool } from "./equipment";

export type RecipeCard = {
  id: number;
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  devices: string[];
  emoji: string;
  accent: string;
  kind: string;
  isCustom: boolean;
  prepMinutes: number;
  cookMinutes: number;
  baseVolumeMl: number | null;
  servings: number;
  kcal: number;
  kj: number;
  protein: number;
  fat: number;
  carbs: number;
  fiber: number;
  ingredientNames: string;
  plantBased: boolean;
  principleScore: number;
  photo: string;
  equipmentFit: number;
  isBreakfast: boolean;
};

export function toRecipeCard(
  recipe: RecipeFull,
  ownedTools: string[] = [],
  customTools: CustomKitchenTool[] = [],
): RecipeCard {
  const scaled = computeRecipe(recipe, recipe.baseVolumeMl);
  const principles = evaluateRecipePrinciples(recipe);
  const plantBased = recipe.items.every((item) => item.ingredient.category !== "Мясо и рыба");
  return {
    id: recipe.id,
    slug: recipe.slug,
    title: recipe.title,
    subtitle: recipe.subtitle,
    category: recipe.category,
    devices: recipe.devices,
    emoji: recipe.emoji,
    accent: recipe.accent,
    kind: recipe.kind,
    isCustom: recipe.isCustom,
    prepMinutes: recipe.prepMinutes,
    cookMinutes: recipe.cookMinutes,
    baseVolumeMl: recipe.baseVolumeMl,
    servings: scaled.servings,
    kcal: Math.round(scaled.perServing.kcal),
    kj: Math.round(scaled.perServing.kj),
    protein: Math.round(scaled.perServing.protein),
    fat: Math.round(scaled.perServing.fat),
    carbs: Math.round(scaled.perServing.carbs),
    fiber: Math.round(scaled.perServing.fiber),
    ingredientNames: recipe.items.map((item) => item.ingredient.name.toLowerCase()).join(", "),
    plantBased,
    principleScore: principles.score,
    photo: photoForRecipe(recipe),
    equipmentFit: toolFitScore(recipe, ownedTools, customTools),
    isBreakfast: isBreakfastTitle(recipe.title) || recipe.category === "breakfast",
  };
}

export type DiaryRecipeOption = {
  id: number;
  slug: string;
  title: string;
  emoji: string;
  category: string;
  per100: {
    kcal: number;
    protein: number;
    fat: number;
    carbs: number;
    fiber: number;
  };
  portionGrams: number;
  kcalPerServing: number;
  composition: Array<{ name: string; grams: number }>;
};

export function toDiaryOption(recipe: RecipeFull): DiaryRecipeOption {
  const scaled = computeRecipe(recipe, recipe.baseVolumeMl);
  return {
    id: recipe.id,
    slug: recipe.slug,
    title: recipe.title,
    emoji: recipe.emoji,
    category: recipe.category,
    per100: {
      kcal: Math.round(scaled.per100.kcal * 10) / 10,
      protein: Math.round(scaled.per100.protein * 10) / 10,
      fat: Math.round(scaled.per100.fat * 10) / 10,
      carbs: Math.round(scaled.per100.carbs * 10) / 10,
      fiber: Math.round(scaled.per100.fiber * 10) / 10,
    },
    portionGrams: Math.round(scaled.totalGrams / scaled.servings),
    kcalPerServing: Math.round(scaled.perServing.kcal),
    composition: scaled.items
      .filter((item) => item.amountG > 0)
      .slice()
      .sort((a, b) => b.amountG - a.amountG)
      .slice(0, 5)
      .map((item) => ({
        name: item.name,
        grams: Math.round(item.amountG / scaled.servings),
      })),
  };
}
