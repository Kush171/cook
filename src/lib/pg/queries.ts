import { and, desc, eq, gte, lte } from "drizzle-orm";
import { db } from "@/db";
import {
  diaryEntries,
  ingredients,
  mealPlans,
  pantryItems,
  priceCatalog,
  profiles,
  recipes,
  recipeIngredients,
  waterLogs,
  weightLogs,
} from "@/db/schema";
import { ensureSeed } from "./seed";
import { DEFAULT_KITCHEN_TOOLS } from "../equipment";
import { compareIngredient, estimateBasket } from "../pricing";
import type { BasketEstimate, IngredientComparison, PriceRow } from "../pricing";
import { computeRecipe } from "../nutrition";
import type { IngredientLite, RecipeFull, RecipeItemLite } from "../nutrition";

export type Profile = {
  id: number;
  name: string;
  sex: string;
  age: number;
  heightCm: number;
  weightKg: number;
  activity: string;
  goal: string;
  vesselVolumeMl: number;
  targetWeightKg: number;
  weeklyPace: number;
  mealsPerDay: number;
  city: string;
  locationLat: number;
  locationLng: number;
  kitchenTools: string[];
  customKitchenTools: Array<{ key: string; label: string }>;
};

export type WeightLogView = { id: number; logDate: string; weightKg: number };

export type PlanRowView = {
  id: number;
  planDate: string;
  slot: string;
  recipeId: number;
  servings: number;
  note: string | null;
};

export type DiaryEntry = {
  id: number;
  entryDate: string;
  meal: string;
  eatenAt: string | null;
  title: string;
  recipeId: number | null;
  grams: number;
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
  fiber: number;
};

const toIngredientLite = (row: typeof ingredients.$inferSelect): IngredientLite => ({
  id: row.id,
  slug: row.slug,
  name: row.name,
  unit: row.unit,
  kcal: row.kcal,
  protein: row.protein,
  fat: row.fat,
  carbs: row.carbs,
  fiber: row.fiber,
  pieceWeightG: row.pieceWeightG,
  category: row.category,
  kosherStatus: row.kosherStatus,
  kosherNote: row.kosherNote,
  isCustom: row.isCustom,
  pricePer100: row.pricePer100,
});

export async function getCatalog(): Promise<RecipeFull[]> {
  await ensureSeed();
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
      const entry: RecipeItemLite = {
        amountG: item.amountG,
        note: item.note,
        ingredient: toIngredientLite(ingredient),
      };
      map.get(recipe.id)?.items.push(entry);
    }
  }
  return Array.from(map.values()).sort((a, b) => {
    if (a.isCustom !== b.isCustom) return Number(b.isCustom) - Number(a.isCustom);
    return a.title.localeCompare(b.title, "ru");
  });
}

export async function getRecipeBySlug(slug: string): Promise<RecipeFull | null> {
  const catalog = await getCatalog();
  return catalog.find((recipe) => recipe.slug === slug) ?? null;
}

export async function getRecipeById(id: number): Promise<RecipeFull | null> {
  const catalog = await getCatalog();
  return catalog.find((recipe) => recipe.id === id) ?? null;
}

export async function getIngredientsList(): Promise<IngredientLite[]> {
  await ensureSeed();
  const rows = await db.select().from(ingredients).orderBy(ingredients.category, ingredients.name);
  return rows.map(toIngredientLite);
}

export async function getProfile(userId: number): Promise<Profile> {
  await ensureSeed();
  const rows = await db.select().from(profiles).where(eq(profiles.userId, userId)).orderBy(profiles.id).limit(1);
  const row = rows[0];
  if (!row) {
    return {
      id: 0,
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
      kitchenTools: ["pot", "frying-pan", "oven", "multicooker", "whisk", "mixing-bowl", "grater", "knife", "cutting-board"],
      customKitchenTools: [],
    };
  }
  return {
    id: row.id,
    name: row.name,
    sex: row.sex,
    age: row.age,
    heightCm: row.heightCm,
    weightKg: row.weightKg,
    activity: row.activity,
    goal: row.goal,
    vesselVolumeMl: row.vesselVolumeMl,
    targetWeightKg: row.targetWeightKg,
    weeklyPace: row.weeklyPace,
    mealsPerDay: row.mealsPerDay,
    city: row.city,
    locationLat: row.locationLat,
    locationLng: row.locationLng,
    kitchenTools:
      Array.isArray(row.kitchenTools) && row.kitchenTools.length > 0
        ? row.kitchenTools
        : DEFAULT_KITCHEN_TOOLS,
    customKitchenTools: row.customKitchenTools ?? [],
  };
}

export async function getDiaryEntries(userId: number, date: string): Promise<DiaryEntry[]> {
  await ensureSeed();
  const rows = await db
    .select()
    .from(diaryEntries)
    .where(and(eq(diaryEntries.userId, userId), eq(diaryEntries.entryDate, date)))
    .orderBy(diaryEntries.createdAt, diaryEntries.id);
  return rows.map((row) => ({
    id: row.id,
    entryDate: row.entryDate,
    meal: row.meal,
    eatenAt: row.eatenAt,
    title: row.title,
    recipeId: row.recipeId,
    grams: row.grams,
    kcal: row.kcal,
    protein: row.protein,
    fat: row.fat,
    carbs: row.carbs,
    fiber: row.fiber,
  }));
}

export async function getRecentDiaryDates(userId: number, limit = 7): Promise<string[]> {
  await ensureSeed();
  const rows = await db
    .selectDistinct({ entryDate: diaryEntries.entryDate })
    .from(diaryEntries)
    .where(eq(diaryEntries.userId, userId))
    .orderBy(desc(diaryEntries.entryDate))
    .limit(limit);
  return rows.map((row) => row.entryDate);
}

export async function getPlanRows(userId: number, from: string, to: string): Promise<PlanRowView[]> {
  await ensureSeed();
  const rows = await db
    .select()
    .from(mealPlans)
    .where(and(eq(mealPlans.userId, userId), gte(mealPlans.planDate, from), lte(mealPlans.planDate, to)))
    .orderBy(mealPlans.planDate, mealPlans.slot);
  return rows.map((row) => ({
    id: row.id,
    planDate: row.planDate,
    slot: row.slot,
    recipeId: row.recipeId,
    servings: row.servings,
    note: row.note,
  }));
}

export async function setPlanCell(userId: number, input: {
  date: string;
  slot: string;
  recipeId: number | null;
  servings?: number;
}) {
  await ensureSeed();
  if (!input.recipeId) {
    await db
      .delete(mealPlans)
      .where(and(eq(mealPlans.userId, userId), eq(mealPlans.planDate, input.date), eq(mealPlans.slot, input.slot)));
    return { ok: true as const };
  }
  const recipe = await db
    .select({ id: recipes.id })
    .from(recipes)
    .where(eq(recipes.id, input.recipeId))
    .limit(1);
  if (recipe.length === 0) return { ok: false as const, error: "Рецепт не найден." };
  const servings = Math.max(1, Math.min(12, Math.round(Number(input.servings) || 2)));
  await db
    .insert(mealPlans)
    .values({
      userId,
      planDate: input.date,
      slot: input.slot,
      recipeId: input.recipeId,
      servings,
    })
    .onConflictDoUpdate({
      target: [mealPlans.userId, mealPlans.planDate, mealPlans.slot],
      set: { recipeId: input.recipeId, servings },
    });
  return { ok: true as const };
}

export async function replacePlan(userId: number, rows: Array<{ date: string; slot: string; recipeId: number; servings: number }>, from: string, to: string) {
  await ensureSeed();
  await db.delete(mealPlans).where(and(eq(mealPlans.userId, userId), gte(mealPlans.planDate, from), lte(mealPlans.planDate, to)));
  if (rows.length === 0) return;
  await db.insert(mealPlans).values(
    rows.map((row) => ({
      userId,
      planDate: row.date,
      slot: row.slot,
      recipeId: row.recipeId,
      servings: row.servings,
    })),
  ).onConflictDoNothing();
}

export async function getWater(userId: number, date: string): Promise<number> {
  await ensureSeed();
  const rows = await db
    .select({ glasses: waterLogs.glasses })
    .from(waterLogs)
    .where(and(eq(waterLogs.userId, userId), eq(waterLogs.logDate, date)))
    .limit(1);
  return rows[0]?.glasses ?? 0;
}

export async function setWater(userId: number, date: string, glasses: number): Promise<number> {
  await ensureSeed();
  const value = Math.max(0, Math.min(20, Math.round(glasses)));
  await db
    .insert(waterLogs)
    .values({ userId, logDate: date, glasses: value })
    .onConflictDoUpdate({
      target: [waterLogs.userId, waterLogs.logDate],
      set: { glasses: value, updatedAt: new Date() },
    });
  return value;
}

export type WeeklyShopping = {
  lines: Array<{ ingredientId: number; name: string; amountG: number; unit: string }>;
  recipes: number;
  servings: number;
};

export function buildWeeklyShopping(
  planRecipes: Array<{ recipe: RecipeFull; servings: number }>,
): WeeklyShopping {
  const aggregated = new Map<number, { name: string; amountG: number; unit: string }>();
  for (const entry of planRecipes) {
    const scaled = computeRecipe(entry.recipe, entry.recipe.baseVolumeMl);
    const ratio = entry.servings / Math.max(scaled.servings, 0.5);
    for (const item of scaled.items) {
      const current = aggregated.get(item.ingredientId);
      const amount = item.amountG * ratio;
      if (current) current.amountG += amount;
      else aggregated.set(item.ingredientId, { name: item.name, amountG: amount, unit: item.unit });
    }
  }
  return {
    lines: Array.from(aggregated.entries())
      .map(([ingredientId, item]) => ({
        ingredientId,
        name: item.name,
        amountG: Math.round(item.amountG),
        unit: item.unit,
      }))
      .sort((a, b) => b.amountG - a.amountG),
    recipes: new Set(planRecipes.map((entry) => entry.recipe.id)).size,
    servings: planRecipes.reduce((acc, entry) => acc + entry.servings, 0),
  };
}

export async function getPantry(userId: number): Promise<Array<{ ingredientId: number; amountG: number | null }>> {
  await ensureSeed();
  const rows = await db
    .select({ ingredientId: pantryItems.ingredientId, amountG: pantryItems.amountG })
    .from(pantryItems)
    .where(eq(pantryItems.userId, userId));
  return rows;
}

export async function togglePantry(userId: number, ingredientId: number, amountG: number | null) {
  await ensureSeed();
  const existing = await db
    .select({ id: pantryItems.id })
    .from(pantryItems)
    .where(and(eq(pantryItems.userId, userId), eq(pantryItems.ingredientId, ingredientId)))
    .limit(1);
  if (existing.length > 0) {
    await db.delete(pantryItems).where(and(eq(pantryItems.userId, userId), eq(pantryItems.ingredientId, ingredientId)));
    return { active: false as const };
  }
  await db.insert(pantryItems).values({ userId, ingredientId, amountG }).onConflictDoNothing();
  return { active: true as const };
}

export async function addPantryMany(userId: number, ingredientIds: number[]) {
  await ensureSeed();
  if (ingredientIds.length === 0) return;
  await db
    .insert(pantryItems)
    .values(ingredientIds.map((ingredientId) => ({ userId, ingredientId, amountG: null })))
    .onConflictDoNothing();
}

export async function getWeightLogs(userId: number, limit = 20): Promise<WeightLogView[]> {
  await ensureSeed();
  const rows = await db
    .select()
    .from(weightLogs)
    .where(eq(weightLogs.userId, userId))
    .orderBy(desc(weightLogs.logDate))
    .limit(limit);
  return rows.map((row) => ({ id: row.id, logDate: row.logDate, weightKg: row.weightKg }));
}

export async function logWeight(userId: number, logDate: string, weightKg: number) {
  await ensureSeed();
  await db
    .insert(weightLogs)
    .values({ userId, logDate, weightKg })
    .onConflictDoUpdate({ target: [weightLogs.userId, weightLogs.logDate], set: { weightKg } });
}

export async function getPriceRows(): Promise<PriceRow[]> {
  await ensureSeed();
  const rows = await db
    .select({
      price: priceCatalog,
      ingredient: ingredients,
    })
    .from(priceCatalog)
    .innerJoin(ingredients, eq(ingredients.id, priceCatalog.ingredientId));
  return rows.map((row) => ({
    ingredientId: row.ingredient.id,
    ingredientName: row.ingredient.name,
    category: row.ingredient.category,
    unit: row.ingredient.unit,
    chain: row.price.chain,
    packGrams: row.price.packGrams,
    packPrice: row.price.packPrice,
    inStock: row.price.inStock,
    source: row.price.source,
    updatedAt: row.price.updatedAt.toISOString(),
  }));
}

export async function getComparisons(): Promise<IngredientComparison[]> {
  const rows = await getPriceRows();
  const grouped = new Map<number, PriceRow[]>();
  for (const row of rows) {
    const list = grouped.get(row.ingredientId) ?? [];
    list.push(row);
    grouped.set(row.ingredientId, list);
  }
  return Array.from(grouped.values())
    .map((group) => compareIngredient(group))
    .filter((item): item is IngredientComparison => item !== null)
    .sort((a, b) => a.name.localeCompare(b.name, "ru"));
}

export async function upsertPrice(input: {
  ingredientId: number;
  chain: string;
  packGrams: number;
  packPrice: number;
  inStock?: boolean;
}): Promise<{ ok: boolean; error?: string }> {
  await ensureSeed();
  if (!Number.isFinite(input.ingredientId) || input.ingredientId <= 0) {
    return { ok: false, error: "Не выбран продукт." };
  }
  if (!Number.isFinite(input.packGrams) || input.packGrams <= 0 || input.packGrams > 50000) {
    return { ok: false, error: "Укажите вес упаковки в граммах." };
  }
  if (!Number.isFinite(input.packPrice) || input.packPrice <= 0 || input.packPrice > 100000) {
    return { ok: false, error: "Укажите цену упаковки." };
  }
  await db
    .insert(priceCatalog)
    .values({
      ingredientId: input.ingredientId,
      chain: input.chain,
      packGrams: input.packGrams,
      packPrice: input.packPrice,
      inStock: input.inStock ?? true,
      source: "user",
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [priceCatalog.ingredientId, priceCatalog.chain],
      set: {
        packGrams: input.packGrams,
        packPrice: input.packPrice,
        inStock: input.inStock ?? true,
        source: "user",
        updatedAt: new Date(),
      },
    });
  return { ok: true };
}

export async function estimateRecipeCost(
  items: Array<{ ingredientId: number; name: string; amountG: number; unit: string }>,
  preferredChain?: string | null,
): Promise<BasketEstimate> {
  const prices = await getPriceRows();
  return estimateBasket(items, prices, preferredChain);
}

export async function getProfileRow(userId: number) {
  await ensureSeed();
  const rows = await db.select().from(profiles).where(eq(profiles.userId, userId)).orderBy(profiles.id).limit(1);
  return rows[0] ?? null;
}

export async function saveProfile(userId: number, input: Partial<{
  name: string;
  sex: string;
  age: number;
  heightCm: number;
  weightKg: number;
  activity: string;
  goal: string;
  vesselVolumeMl: number;
  targetWeightKg: number;
  weeklyPace: number;
  mealsPerDay: number;
  city: string;
  locationLat: number;
  locationLng: number;
  kitchenTools: string[];
  customKitchenTools: Array<{ key: string; label: string }>;
}>) {
  await ensureSeed();
  const rows = await db.select().from(profiles).where(eq(profiles.userId, userId)).orderBy(profiles.id).limit(1);
  const existing = rows[0];
  const values: Record<string, unknown> = {};
  if (input.name !== undefined) values.name = input.name;
  if (input.sex !== undefined) values.sex = input.sex;
  if (input.age !== undefined) values.age = input.age;
  if (input.heightCm !== undefined) values.heightCm = input.heightCm;
  if (input.weightKg !== undefined) values.weightKg = input.weightKg;
  if (input.activity !== undefined) values.activity = input.activity;
  if (input.goal !== undefined) values.goal = input.goal;
  if (input.vesselVolumeMl !== undefined) values.vesselVolumeMl = input.vesselVolumeMl;
  if (input.targetWeightKg !== undefined) values.targetWeightKg = input.targetWeightKg;
  if (input.weeklyPace !== undefined) values.weeklyPace = input.weeklyPace;
  if (input.mealsPerDay !== undefined) values.mealsPerDay = input.mealsPerDay;
  if (input.city !== undefined) values.city = input.city;
  if (input.locationLat !== undefined) values.locationLat = input.locationLat;
  if (input.locationLng !== undefined) values.locationLng = input.locationLng;
  if (input.kitchenTools !== undefined) values.kitchenTools = input.kitchenTools;
  if (input.customKitchenTools !== undefined) values.customKitchenTools = input.customKitchenTools;
  values.updatedAt = new Date();
  if (!existing) {
    await db.insert(profiles).values({ userId, ...values } as typeof profiles.$inferInsert);
    return { ok: true as const };
  }
  await db.update(profiles).set(values).where(eq(profiles.id, existing.id));
  return { ok: true as const };
}

export type DiaryEntryInput = {
  entryDate: string;
  meal: string;
  eatenAt: string | null;
  title: string;
  recipeId: number | null;
  grams: number;
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
  fiber: number;
};

export async function createDiaryEntry(userId: number, input: DiaryEntryInput): Promise<{ id: number }> {
  await ensureSeed();
  const result = await db
    .insert(diaryEntries)
    .values({
      userId,
      entryDate: input.entryDate,
      meal: input.meal,
      eatenAt: input.eatenAt,
      title: input.title,
      recipeId: input.recipeId,
      grams: input.grams,
      kcal: input.kcal,
      protein: input.protein,
      fat: input.fat,
      carbs: input.carbs,
      fiber: input.fiber,
    })
    .returning({ id: diaryEntries.id });
  return { id: result[0]?.id ?? 0 };
}

export async function deleteDiaryEntry(userId: number, id: number): Promise<{ ok: true }> {
  await ensureSeed();
  await db.delete(diaryEntries).where(and(eq(diaryEntries.userId, userId), eq(diaryEntries.id, id)));
  return { ok: true };
}

export async function deleteRecipe(id: number): Promise<{ ok: true } | { ok: false }> {
  await ensureSeed();
  const exists = await db.select({ id: recipes.id }).from(recipes).where(eq(recipes.id, id)).limit(1);
  if (exists.length === 0) return { ok: false };
  await db.delete(recipeIngredients).where(eq(recipeIngredients.recipeId, id));
  await db.delete(mealPlans).where(eq(mealPlans.recipeId, id));
  await db.delete(recipes).where(eq(recipes.id, id));
  // diary entries keep their record; un-link the recipe so history stays intact
  await db.update(diaryEntries).set({ recipeId: null }).where(eq(diaryEntries.recipeId, id));
  return { ok: true };
}
