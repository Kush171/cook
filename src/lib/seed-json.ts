import { read, mutate, store } from "@/data/store";
import { buildWeekPlan } from "./plan";
import { computeTargets } from "./nutrition";
import type { RecipeFull } from "./nutrition";
import { todayISO } from "./date";
import { SEED_INGREDIENTS, SEED_RECIPES } from "./seed-data";
import { CHAINS, PACK_SIZES } from "./pricing";
import { DEFAULT_KITCHEN_TOOLS } from "./equipment";

/**
 * Seeds the local JSON store with the catalog data shipped with the app.
 * Existing rows (user edits and entries) are never overwritten.
 */

const hashString = (value: string) => {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
};

const round2 = (value: number) => Math.round(value * 100) / 100;

let seedPromise: Promise<void> | null = null;

export function ensureSeed(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((error) => {
      seedPromise = null;
      throw error;
    });
  }
  return seedPromise;
}

async function runSeed() {
  await mutate((data) => {
    const slugs = new Set(data.ingredients.map((item) => item.slug));
    const missing = SEED_INGREDIENTS.filter((item) => !slugs.has(item.slug));
    const bySlug = new Map(data.ingredients.map((item) => [item.slug, item]));
    for (const ingredient of missing) {
      const id = store.nextId(data, "ingredients");
      data.ingredients.push({
        id,
        slug: ingredient.slug,
        name: ingredient.name,
        category: ingredient.category,
        unit: ingredient.unit,
        kcal: ingredient.kcal,
        protein: ingredient.protein,
        fat: ingredient.fat,
        carbs: ingredient.carbs,
        fiber: ingredient.fiber,
        pieceWeightG: ingredient.pieceWeightG,
        pricePer100: ingredient.pricePer100,
        kosherStatus: ingredient.kosherStatus,
        kosherNote: ingredient.kosherNote,
        isCustom: false,
        createdAt: new Date().toISOString(),
      });
      bySlug.set(ingredient.slug, data.ingredients[data.ingredients.length - 1]!);
    }

    const allSlugs = new Set(data.ingredients.map((item) => item.slug));
    const recipeSlugs = new Set(data.recipes.map((item) => item.slug));
    const newRecipes = SEED_RECIPES.filter((recipe) => !recipeSlugs.has(recipe.slug));
    for (const recipe of newRecipes) {
      if (!recipe.items.every(([slug]) => allSlugs.has(slug))) continue;
      const id = store.nextId(data, "recipes");
      data.recipes.push({
        id,
        slug: recipe.slug,
        title: recipe.title,
        subtitle: recipe.subtitle,
        category: recipe.category,
        devices: recipe.devices,
        baseVolumeMl: recipe.baseVolumeMl,
        baseServings: recipe.baseServings,
        prepMinutes: recipe.prepMinutes,
        cookMinutes: recipe.cookMinutes,
        kind: recipe.kind,
        equipment: [],
        piecesPerBatch: recipe.piecesPerBatch ?? null,
        pieceWeightG: recipe.pieceWeightG ?? null,
        steps: recipe.steps,
        tips: recipe.tips,
        emoji: recipe.emoji,
        accent: recipe.accent,
        isCustom: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      recipe.items.forEach(([slug, amount, note], index) => {
        const ingredientId = data.ingredients.find((item) => item.slug === slug)?.id;
        if (!ingredientId) return;
        data.recipeIngredients.push({
          id: store.nextId(data, "recipeIngredients"),
          recipeId: id,
          ingredientId,
          amountG: amount,
          note: note ?? null,
          sortOrder: index,
        });
      });
    }

    if (data.profiles.length === 0) {
      data.profiles.push({
        id: store.nextId(data, "profiles"),
        name: "Хозяин кухни",
        sex: "female",
        age: 34,
        heightCm: 168,
        weightKg: 66,
        activity: "medium",
        goal: "maintain",
        vesselVolumeMl: 3000,
        targetWeightKg: 62,
        weeklyPace: 0.5,
        mealsPerDay: 3,
        city: "Заокский",
        locationLat: 54.735,
        locationLng: 37.4006,
        kitchenTools: DEFAULT_KITCHEN_TOOLS,
        customKitchenTools: [],
        updatedAt: new Date().toISOString(),
      });
    }

    // Orienteering price rows — approximate retail prices per pack, generated once.
    if (data.priceCatalog.length === 0) {
      const ingredientRows = data.ingredients.filter((item) => item.kosherStatus === "clean" && item.pricePer100 > 0);
      for (const row of ingredientRows) {
        for (const chain of CHAINS) {
          const seed = hashString(`${chain.key}:${row.slug}`);
          const sizes = PACK_SIZES[row.category] ?? [500, 1000];
          const packGrams = sizes[seed % sizes.length]!;
          const chainFactor =
            chain.key === "vkusvill" ? 1.22 : chain.key === "perekrestok" ? 1.1 : chain.key === "lenta" ? 0.94 : chain.key === "dixy" ? 0.97 : 1;
          const jitter = 0.88 + (seed % 25) / 100;
          const promo = seed % 7 === 0 ? 0.87 : 1;
          const packPrice = round2(((row.pricePer100 * packGrams) / 100) * chainFactor * jitter * promo);
          data.priceCatalog.push({
            id: store.nextId(data, "priceCatalog"),
            ingredientId: row.id,
            chain: chain.key,
            packGrams,
            packPrice,
            inStock: seed % 17 !== 0,
            source: "orientir",
            updatedAt: new Date().toISOString(),
          });
        }
      }
    }
  });

  await seedStarterPlan();
}

async function seedStarterPlan() {
  await mutate((data) => {
    if (data.mealPlans.length > 0) return;
    const profiles = data.profiles;
    const profile = profiles[0];
    const catalog = buildCatalogFromStore(data);
    if (catalog.length === 0) return;
    const targets = computeTargets(
      profile
        ? { sex: profile.sex, age: profile.age, heightCm: profile.heightCm, weightKg: profile.weightKg, activity: profile.activity, goal: profile.goal }
        : { sex: "female", age: 34, heightCm: 168, weightKg: 66, activity: "medium", goal: "maintain" },
    );
    const start = todayISO();
    const plan = buildWeekPlan(catalog, start, targets, {
      tools: profile?.kitchenTools ?? DEFAULT_KITCHEN_TOOLS,
      customTools: profile?.customKitchenTools ?? [],
    });
    for (const row of plan) {
      data.mealPlans.push({
        id: store.nextId(data, "mealPlans"),
        planDate: row.date,
        slot: row.slot,
        recipeId: row.recipeId,
        servings: row.servings,
        note: null,
        createdAt: new Date().toISOString(),
      });
    }
  });
}

function buildCatalogFromStore(data: {
  ingredients: { id: number; slug: string; name: string; unit: string; category: string; kcal: number; protein: number; fat: number; carbs: number; fiber: number; pieceWeightG: number | null; kosherStatus: string; kosherNote: string | null; isCustom: boolean; pricePer100: number }[];
  recipes: { id: number; slug: string; title: string; subtitle: string; category: string; devices: string[]; baseVolumeMl: number | null; baseServings: number; prepMinutes: number; cookMinutes: number; kind: string; equipment: string[]; piecesPerBatch: number | null; pieceWeightG: number | null; steps: string[]; tips: string; emoji: string; accent: string; isCustom: boolean }[];
  recipeIngredients: { recipeId: number; ingredientId: number; amountG: number; note: string | null; sortOrder: number }[];
}): RecipeFull[] {
  const byIngredient = new Map(data.ingredients.map((item) => [item.id, item]));
  const map = new Map<number, RecipeFull>();
  const sorted = [...data.recipeIngredients].sort((a, b) => a.recipeId - b.recipeId || a.sortOrder - b.sortOrder);
  for (const item of sorted) {
    const recipe = data.recipes.find((row) => row.id === item.recipeId);
    if (!recipe) continue;
    if (!map.has(recipe.id)) {
      map.set(recipe.id, {
        id: recipe.id,
        slug: recipe.slug,
        title: recipe.title,
        subtitle: recipe.subtitle,
        category: recipe.category,
        devices: recipe.devices,
        baseVolumeMl: recipe.baseVolumeMl,
        baseServings: recipe.baseServings,
        prepMinutes: recipe.prepMinutes,
        cookMinutes: recipe.cookMinutes,
        kind: recipe.kind,
        equipment: recipe.equipment ?? [],
        piecesPerBatch: recipe.piecesPerBatch,
        pieceWeightG: recipe.pieceWeightG,
        steps: recipe.steps,
        tips: recipe.tips,
        emoji: recipe.emoji,
        accent: recipe.accent,
        isCustom: recipe.isCustom,
        items: [],
      });
    }
    const ingredient = byIngredient.get(item.ingredientId);
    if (!ingredient) continue;
    map.get(recipe.id)!.items.push({
      amountG: item.amountG,
      note: item.note,
      ingredient: {
        id: ingredient.id,
        slug: ingredient.slug,
        name: ingredient.name,
        unit: ingredient.unit,
        kcal: ingredient.kcal,
        protein: ingredient.protein,
        fat: ingredient.fat,
        carbs: ingredient.carbs,
        fiber: ingredient.fiber,
        pieceWeightG: ingredient.pieceWeightG,
        category: ingredient.category,
        kosherStatus: ingredient.kosherStatus,
        kosherNote: ingredient.kosherNote,
        isCustom: ingredient.isCustom,
        pricePer100: ingredient.pricePer100,
      },
    });
  }
  return Array.from(map.values()).sort((a, b) => {
    if (a.isCustom !== b.isCustom) return Number(b.isCustom) - Number(a.isCustom);
    return a.title.localeCompare(b.title, "ru");
  });
}

export { buildCatalogFromStore };

export async function getStoreData() {
  return read((data) => data);
}
