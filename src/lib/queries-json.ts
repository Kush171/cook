import { ensureSeed } from "./seed-json";
import { buildCatalogFromStore } from "./seed-json";
import { read, mutate, store } from "@/data/store";
import { DEFAULT_KITCHEN_TOOLS } from "./equipment";
import { compareIngredient, estimateBasket } from "./pricing";
import type { BasketEstimate, IngredientComparison, PriceRow } from "./pricing";
import { computeRecipe } from "./nutrition";
import type { IngredientLite, RecipeFull, RecipeItemLite } from "./nutrition";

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

const toIngredientLite = (row: {
  id: number;
  slug: string;
  name: string;
  unit: string;
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
  fiber: number;
  pieceWeightG: number | null;
  category: string;
  kosherStatus: string;
  kosherNote: string | null;
  isCustom: boolean;
  pricePer100: number;
}): IngredientLite => ({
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
  return read((data) => buildCatalogFromStore(data));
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
  return read((data) =>
    [...data.ingredients]
      .sort((a, b) => a.category.localeCompare(b.category, "ru") || a.name.localeCompare(b.name, "ru"))
      .map(toIngredientLite),
  );
}

export async function getProfile(userId: number): Promise<Profile> {
  await ensureSeed();
  return read((data) => {
    const row = data.profiles.find((row) => row.userId === userId);
    if (!row) return defaultProfile();
    return toProfile(row);
  });
}

function defaultProfile(): Profile {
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

function toProfile(row: {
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
  customKitchenTools: Array<{ key: string; label: string }> | null;
}): Profile {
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
      Array.isArray(row.kitchenTools) && row.kitchenTools.length > 0 ? row.kitchenTools : DEFAULT_KITCHEN_TOOLS,
    customKitchenTools: row.customKitchenTools ?? [],
  };
}

export async function getDiaryEntries(userId: number, date: string): Promise<DiaryEntry[]> {
  await ensureSeed();
  return read((data) =>
    data.diaryEntries
      .filter((entry) => entry.userId === userId && entry.entryDate === date)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id - b.id)
      .map((row) => ({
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
      })),
  );
}

export async function getRecentDiaryDates(userId: number, limit = 7): Promise<string[]> {
  await ensureSeed();
  return read((data) => {
    const dates = Array.from(new Set(data.diaryEntries.filter((e) => e.userId === userId).map((entry) => entry.entryDate)));
    return dates.sort((a, b) => b.localeCompare(a)).slice(0, limit);
  });
}

export async function getPlanRows(userId: number, from: string, to: string): Promise<PlanRowView[]> {
  await ensureSeed();
  return read((data) =>
    data.mealPlans
      .filter((row) => row.userId === userId && row.planDate >= from && row.planDate <= to)
      .sort((a, b) => a.planDate.localeCompare(b.planDate) || a.slot.localeCompare(b.slot))
      .map((row) => ({
        id: row.id,
        planDate: row.planDate,
        slot: row.slot,
        recipeId: row.recipeId,
        servings: row.servings,
        note: row.note,
      })),
  );
}

export async function setPlanCell(userId: number, input: { date: string; slot: string; recipeId: number | null; servings?: number }) {
  await ensureSeed();
  return mutate((data) => {
    if (!input.recipeId) {
      data.mealPlans = data.mealPlans.filter((row) => !(row.userId === userId && row.planDate === input.date && row.slot === input.slot));
      return { ok: true as const };
    }
    if (!data.recipes.some((recipe) => recipe.id === input.recipeId)) {
      return { ok: false as const, error: "Рецепт не найден." };
    }
    const servings = Math.max(1, Math.min(12, Math.round(Number(input.servings) || 2)));
    const existing = data.mealPlans.find((row) => row.userId === userId && row.planDate === input.date && row.slot === input.slot);
    if (existing) {
      existing.recipeId = input.recipeId;
      existing.servings = servings;
    } else {
      data.mealPlans.push({
        id: store.nextId(data, "mealPlans"),
        userId,
        planDate: input.date,
        slot: input.slot,
        recipeId: input.recipeId,
        servings,
        note: null,
        createdAt: new Date().toISOString(),
      });
    }
    return { ok: true as const };
  });
}

export async function replacePlan(
  userId: number,
  rows: Array<{ date: string; slot: string; recipeId: number; servings: number }>,
  from: string,
  to: string,
) {
  await ensureSeed();
  await mutate((data) => {
    data.mealPlans = data.mealPlans.filter((row) => row.userId !== userId || row.planDate < from || row.planDate > to);
    for (const row of rows) {
      if (!data.recipes.some((recipe) => recipe.id === row.recipeId)) continue;
      data.mealPlans.push({
        id: store.nextId(data, "mealPlans"),
        userId,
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

export async function getWater(userId: number, date: string): Promise<number> {
  await ensureSeed();
  return read((data) => data.waterLogs.find((row) => row.userId === userId && row.logDate === date)?.glasses ?? 0);
}

export async function setWater(userId: number, date: string, glasses: number): Promise<number> {
  await ensureSeed();
  const value = Math.max(0, Math.min(20, Math.round(glasses)));
  await mutate((data) => {
    const existing = data.waterLogs.find((row) => row.userId === userId && row.logDate === date);
    if (existing) {
      existing.glasses = value;
      existing.updatedAt = new Date().toISOString();
    } else {
      data.waterLogs.push({
        id: store.nextId(data, "waterLogs"),
        userId,
        logDate: date,
        glasses: value,
        updatedAt: new Date().toISOString(),
      });
    }
  });
  return value;
}

export type WeeklyShopping = {
  lines: Array<{ ingredientId: number; name: string; amountG: number; unit: string }>;
  recipes: number;
  servings: number;
};

export function buildWeeklyShopping(planRecipes: Array<{ recipe: RecipeFull; servings: number }>): WeeklyShopping {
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
  return read((data) =>
    data.pantryItems.filter((row) => row.userId === userId).map((row) => ({ ingredientId: row.ingredientId, amountG: row.amountG })),
  );
}

export async function togglePantry(userId: number, ingredientId: number, amountG: number | null) {
  await ensureSeed();
  return mutate((data) => {
    const index = data.pantryItems.findIndex((row) => row.userId === userId && row.ingredientId === ingredientId);
    if (index >= 0) {
      data.pantryItems.splice(index, 1);
      return { active: false as const };
    }
    data.pantryItems.push({
      id: store.nextId(data, "pantryItems"),
      userId,
      ingredientId,
      amountG,
      createdAt: new Date().toISOString(),
    });
    return { active: true as const };
  });
}

export async function addPantryMany(userId: number, ingredientIds: number[]) {
  await ensureSeed();
  if (ingredientIds.length === 0) return;
  await mutate((data) => {
    for (const ingredientId of ingredientIds) {
      if (data.pantryItems.some((row) => row.userId === userId && row.ingredientId === ingredientId)) continue;
      data.pantryItems.push({
        id: store.nextId(data, "pantryItems"),
        userId,
        ingredientId,
        amountG: null,
        createdAt: new Date().toISOString(),
      });
    }
  });
}

export async function getWeightLogs(userId: number, limit = 20): Promise<WeightLogView[]> {
  await ensureSeed();
  return read((data) =>
    [...data.weightLogs]
      .filter((row) => row.userId === userId)
      .sort((a, b) => b.logDate.localeCompare(a.logDate))
      .slice(0, limit)
      .map((row) => ({ id: row.id, logDate: row.logDate, weightKg: row.weightKg })),
  );
}

export async function logWeight(userId: number, logDate: string, weightKg: number) {
  await ensureSeed();
  await mutate((data) => {
    const existing = data.weightLogs.find((row) => row.userId === userId && row.logDate === logDate);
    if (existing) existing.weightKg = weightKg;
    else
      data.weightLogs.push({
        id: store.nextId(data, "weightLogs"),
        userId,
        logDate,
        weightKg,
        createdAt: new Date().toISOString(),
      });
  });
}

export async function getPriceRows(): Promise<PriceRow[]> {
  await ensureSeed();
  return read((data) => {
    const ingredientsById = new Map(data.ingredients.map((row) => [row.id, row]));
    return data.priceCatalog
      .map((row) => {
        const ingredient = ingredientsById.get(row.ingredientId);
        if (!ingredient) return null;
        return {
          ingredientId: ingredient.id,
          ingredientName: ingredient.name,
          category: ingredient.category,
          unit: ingredient.unit,
          chain: row.chain,
          packGrams: row.packGrams,
          packPrice: row.packPrice,
          inStock: row.inStock,
          source: row.source,
          updatedAt: row.updatedAt,
        } as PriceRow;
      })
      .filter((row): row is PriceRow => row !== null);
  });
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
  await mutate((data) => {
    const existing = data.priceCatalog.find((row) => row.ingredientId === input.ingredientId && row.chain === input.chain);
    if (existing) {
      existing.packGrams = input.packGrams;
      existing.packPrice = input.packPrice;
      existing.inStock = input.inStock ?? true;
      existing.source = "user";
      existing.updatedAt = new Date().toISOString();
    } else {
      data.priceCatalog.push({
        id: store.nextId(data, "priceCatalog"),
        ingredientId: input.ingredientId,
        chain: input.chain,
        packGrams: input.packGrams,
        packPrice: input.packPrice,
        inStock: input.inStock ?? true,
        source: "user",
        updatedAt: new Date().toISOString(),
      });
    }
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
  return read((data) => data.profiles.find((row) => row.userId === userId) ?? null);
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
  return mutate((data) => {
    const existing = data.profiles.find((row) => row.userId === userId);
    if (!existing) {
      data.profiles.push({
        id: store.nextId(data, "profiles"),
        userId,
        name: input.name?.trim() || "Хозяин кухни",
        sex: input.sex ?? "female",
        age: input.age ?? 34,
        heightCm: input.heightCm ?? 168,
        weightKg: input.weightKg ?? 66,
        activity: input.activity ?? "medium",
        goal: input.goal ?? "maintain",
        vesselVolumeMl: input.vesselVolumeMl ?? 3000,
        targetWeightKg: input.targetWeightKg ?? 62,
        weeklyPace: input.weeklyPace ?? 0.5,
        mealsPerDay: input.mealsPerDay ?? 3,
        city: input.city ?? "Заокский",
        locationLat: input.locationLat ?? 54.735,
        locationLng: input.locationLng ?? 37.4006,
        kitchenTools: input.kitchenTools ?? DEFAULT_KITCHEN_TOOLS,
        customKitchenTools: input.customKitchenTools ?? [],
        updatedAt: new Date().toISOString(),
      });
      return { ok: true as const };
    }
    const row = existing;
    if (input.name !== undefined) row.name = input.name;
    if (input.sex !== undefined) row.sex = input.sex;
    if (input.age !== undefined) row.age = input.age;
    if (input.heightCm !== undefined) row.heightCm = input.heightCm;
    if (input.weightKg !== undefined) row.weightKg = input.weightKg;
    if (input.activity !== undefined) row.activity = input.activity;
    if (input.goal !== undefined) row.goal = input.goal;
    if (input.vesselVolumeMl !== undefined) row.vesselVolumeMl = input.vesselVolumeMl;
    if (input.targetWeightKg !== undefined) row.targetWeightKg = input.targetWeightKg;
    if (input.weeklyPace !== undefined) row.weeklyPace = input.weeklyPace;
    if (input.mealsPerDay !== undefined) row.mealsPerDay = input.mealsPerDay;
    if (input.city !== undefined) row.city = input.city;
    if (input.locationLat !== undefined) row.locationLat = input.locationLat;
    if (input.locationLng !== undefined) row.locationLng = input.locationLng;
    if (input.kitchenTools !== undefined) row.kitchenTools = input.kitchenTools;
    if (input.customKitchenTools !== undefined) row.customKitchenTools = input.customKitchenTools;
    row.updatedAt = new Date().toISOString();
    return { ok: true as const };
  });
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
  return mutate((data) => {
    const id = store.nextId(data, "diaryEntries");
    data.diaryEntries.push({
      id,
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
      createdAt: new Date().toISOString(),
    });
    return { id };
  });
}

export async function deleteDiaryEntry(userId: number, id: number): Promise<{ ok: true }> {
  await ensureSeed();
  await mutate((data) => {
    data.diaryEntries = data.diaryEntries.filter((entry) => !(entry.userId === userId && entry.id === id));
  });
  return { ok: true };
}

export async function deleteRecipe(id: number): Promise<{ ok: true } | { ok: false }> {
  await ensureSeed();
  return mutate((data) => {
    const exists = data.recipes.some((recipe) => recipe.id === id);
    if (!exists) return { ok: false as const };
    data.recipes = data.recipes.filter((recipe) => recipe.id !== id);
    data.recipeIngredients = data.recipeIngredients.filter((item) => item.recipeId !== id);
    data.mealPlans = data.mealPlans.filter((row) => row.recipeId !== id);
    data.diaryEntries = data.diaryEntries.map((entry) =>
      entry.recipeId === id ? { ...entry, recipeId: null } : entry,
    );
    return { ok: true as const };
  });
}
