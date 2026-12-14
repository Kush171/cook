import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  ingredients,
  mealPlans,
  priceCatalog,
  profiles,
  recipes,
  recipeIngredients,
  storePrices,
  stores,
} from "@/db/schema";
import { buildWeekPlan } from "../plan";
import { computeTargets } from "../nutrition";
import type { RecipeFull } from "../nutrition";
import { todayISO } from "../date";
import { SEED_INGREDIENTS, SEED_RECIPES } from "../seed-data";
import { CHAINS, PACK_SIZES } from "../pricing";

const hashString = (value: string) => {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
};

const round2 = (value: number) => Math.round(value * 100) / 100;

async function seedPriceCatalog() {
  const existing = await db.select({ id: priceCatalog.id }).from(priceCatalog).limit(1);
  if (existing.length > 0) return;
  const rows = await db
    .select({
      id: ingredients.id,
      slug: ingredients.slug,
      category: ingredients.category,
      basePrice: ingredients.pricePer100,
      status: ingredients.kosherStatus,
    })
    .from(ingredients);
  const values = rows
    .filter((row) => row.status === "clean" && row.basePrice > 0)
    .flatMap((row) =>
      CHAINS.map((chain) => {
        const seed = hashString(`${chain.key}:${row.slug}`);
        const sizes = PACK_SIZES[row.category] ?? [500, 1000];
        const packGrams = sizes[seed % sizes.length];
        const chainFactor =
          chain.key === "vkusvill" ? 1.22 : chain.key === "perekrestok" ? 1.1 : chain.key === "lenta" ? 0.94 : chain.key === "dixy" ? 0.97 : 1;
        const jitter = 0.88 + (seed % 25) / 100;
        const promo = seed % 7 === 0 ? 0.87 : 1;
        const packPrice = round2(((row.basePrice * packGrams) / 100) * chainFactor * jitter * promo);
        return {
          ingredientId: row.id,
          chain: chain.key,
          packGrams,
          packPrice,
          inStock: seed % 17 !== 0,
          source: "orientir",
        };
      }),
    );
  if (values.length > 0) {
    await db.insert(priceCatalog).values(values).onConflictDoNothing();
  }
}

const DEFAULT_TOOLS = ["pot", "frying-pan", "oven", "multicooker", "whisk", "mixing-bowl", "grater", "knife", "cutting-board"];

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
  const existingIngredients = await db
    .select({ slug: ingredients.slug })
    .from(ingredients);
  const ingredientSlugs = new Set(existingIngredients.map((row) => row.slug));
  const missingIngredients = SEED_INGREDIENTS.filter((item) => !ingredientSlugs.has(item.slug));
  if (missingIngredients.length > 0) {
    await db.insert(ingredients).values(missingIngredients).onConflictDoNothing();
  }

  const ingredientRows = await db
    .select({ id: ingredients.id, slug: ingredients.slug })
    .from(ingredients);
  const ingredientIds = new Map(ingredientRows.map((row) => [row.slug, row.id]));

  const existingRecipes = await db.select({ slug: recipes.slug }).from(recipes);
  const recipeSlugs = new Set(existingRecipes.map((row) => row.slug));
  const missingRecipes = SEED_RECIPES.filter((recipe) => !recipeSlugs.has(recipe.slug));
  if (missingRecipes.length > 0) {
    await db
      .insert(recipes)
      .values(
        missingRecipes.map((recipe) => ({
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
          piecesPerBatch: recipe.piecesPerBatch ?? null,
          pieceWeightG: recipe.pieceWeightG ?? null,
          steps: recipe.steps,
          tips: recipe.tips,
          emoji: recipe.emoji,
          accent: recipe.accent,
          isCustom: false,
        })),
      )
      .onConflictDoNothing();

    const recipeRows = await db.select({ id: recipes.id, slug: recipes.slug }).from(recipes);
    const recipeIds = new Map(recipeRows.map((row) => [row.slug, row.id]));
    const newSlugs = new Set(missingRecipes.map((recipe) => recipe.slug));
    const itemValues = missingRecipes.flatMap((recipe) => {
      const recipeId = recipeIds.get(recipe.slug);
      if (!recipeId || !newSlugs.has(recipe.slug)) return [];
      return recipe.items.flatMap(([slug, amount, note], index) => {
        const ingredientId = ingredientIds.get(slug);
        if (!ingredientId) return [];
        return [{ recipeId, ingredientId, amountG: amount, note: note ?? null, sortOrder: index }];
      });
    });
    if (itemValues.length > 0) {
      await db.insert(recipeIngredients).values(itemValues).onConflictDoNothing();
    }
  }

  // Old demo branches and generated prices were never live store data.
  // Remove them; store locations now come from user-triggered OSM searches,
  // while prices and stock are checked only on official retailer catalogs.
  const staleStoreRows = await db.select({ id: stores.id }).from(stores).limit(1);
  if (staleStoreRows.length > 0) {
    await db.delete(storePrices);
    await db.delete(stores);
  }

  const profileRows = await db.select().from(profiles).limit(1);
  if (profileRows.length === 0) {
    await db
      .insert(profiles)
      .values({
        kitchenTools: DEFAULT_TOOLS,
        customKitchenTools: [],
      })
      .onConflictDoNothing();
  }

  await seedPriceCatalog();
  await seedStarterPlan(profileRows[0] ?? null);
}

async function seedStarterPlan(profile: typeof profiles.$inferSelect | null) {
  const existingPlan = await db.select({ id: mealPlans.id }).from(mealPlans).limit(1);
  if (existingPlan.length > 0) return;

  const rows = await db
    .select({ recipe: recipes, item: recipeIngredients, ingredient: ingredients })
    .from(recipes)
    .leftJoin(recipeIngredients, eq(recipeIngredients.recipeId, recipes.id))
    .leftJoin(ingredients, eq(ingredients.id, recipeIngredients.ingredientId))
    .orderBy(recipes.id, recipeIngredients.sortOrder);

  const map = new Map<number, RecipeFull>();
  for (const row of rows) {
    const { recipe, ingredient, item } = row;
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
    if (item && ingredient) {
      map.get(recipe.id)?.items.push({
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
  }

  const catalog = Array.from(map.values());
  if (catalog.length === 0) return;
  const targets = computeTargets(
    profile
      ? {
          sex: profile.sex,
          age: profile.age,
          heightCm: profile.heightCm,
          weightKg: profile.weightKg,
          activity: profile.activity,
          goal: profile.goal,
        }
      : {
          sex: "female",
          age: 34,
          heightCm: 168,
          weightKg: 66,
          activity: "medium",
          goal: "maintain",
        },
  );
  const start = todayISO();
  const plan = buildWeekPlan(catalog, start, targets, {
    tools: profile?.kitchenTools ?? DEFAULT_TOOLS,
    customTools: profile?.customKitchenTools ?? [],
  });
  if (plan.length === 0) return;
  await db
    .insert(mealPlans)
    .values(
      plan.map((row) => ({
        planDate: row.date,
        slot: row.slot,
        recipeId: row.recipeId,
        servings: row.servings,
      })),
    )
    .onConflictDoNothing();
}

export async function resetDemoData() {
  await db.execute(
    sql`truncate table store_prices, stores, recipe_ingredients, recipes, ingredients, profiles restart identity cascade`,
  );
  seedPromise = null;
  await ensureSeed();
}
