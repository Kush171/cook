/**
 * Data-access entry point.
 *
 * Backend selection (see src/data/backend.ts):
 * - Postgres (drizzle) when DATABASE_URL is set — the production path
 * - Local JSON file store otherwise — lets the app run without services
 */
import { usePostgres } from "@/data/backend";
import { findUserById } from "@/lib/users";

export type {
  Profile,
  WeightLogView,
  PlanRowView,
  DiaryEntry,
  WeeklyShopping,
  DiaryEntryInput,
} from "./queries-json";
export { buildWeeklyShopping } from "./queries-json";

export async function getCatalog() {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.getCatalog();
  }
  const json = await import("./queries-json");
  return json.getCatalog();
}

export async function getRecipeBySlug(slug: string) {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.getRecipeBySlug(slug);
  }
  const json = await import("./queries-json");
  return json.getRecipeBySlug(slug);
}

export async function getRecipeById(id: number) {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.getRecipeById(id);
  }
  const json = await import("./queries-json");
  return json.getRecipeById(id);
}

export async function getIngredientsList() {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.getIngredientsList();
  }
  const json = await import("./queries-json");
  return json.getIngredientsList();
}

export async function getProfile(userId: number) {
  // При первом заходе пользователя создаём свежий профиль под его аккаунт:
  // имя берём из аккаунта, остальное — из дефолтов. Это гарантирует,
  // что регистрация/первый вход не увидит чужих данных.
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    const row = await pg.getProfileRow(userId);
    if (!row) {
      const user = await findUserById(userId);
      await pg.saveProfile(userId, { name: user?.name?.trim() || "Хозяин кухни" });
    }
    return pg.getProfile(userId);
  }
  const json = await import("./queries-json");
  const row = await json.getProfileRow(userId);
  if (!row) {
    const user = await findUserById(userId);
    await json.saveProfile(userId, { name: user?.name?.trim() || "Хозяин кухни" });
  }
  return json.getProfile(userId);
}

export async function getDiaryEntries(userId: number, date: string) {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.getDiaryEntries(userId, date);
  }
  const json = await import("./queries-json");
  return json.getDiaryEntries(userId, date);
}

export async function getRecentDiaryDates(userId: number, limit = 7) {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.getRecentDiaryDates(userId, limit);
  }
  const json = await import("./queries-json");
  return json.getRecentDiaryDates(userId, limit);
}

export async function getPlanRows(userId: number, from: string, to: string) {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.getPlanRows(userId, from, to);
  }
  const json = await import("./queries-json");
  return json.getPlanRows(userId, from, to);
}

export async function setPlanCell(userId: number, input: Parameters<typeof import("./queries-json")["setPlanCell"]>[1]) {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.setPlanCell(userId, input);
  }
  const json = await import("./queries-json");
  return json.setPlanCell(userId, input);
}

export async function replacePlan(
  userId: number,
  rows: Array<{ date: string; slot: string; recipeId: number; servings: number }>,
  from: string,
  to: string,
) {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.replacePlan(userId, rows, from, to);
  }
  const json = await import("./queries-json");
  return json.replacePlan(userId, rows, from, to);
}

export async function getWater(userId: number, date: string) {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.getWater(userId, date);
  }
  const json = await import("./queries-json");
  return json.getWater(userId, date);
}

export async function setWater(userId: number, date: string, glasses: number) {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.setWater(userId, date, glasses);
  }
  const json = await import("./queries-json");
  return json.setWater(userId, date, glasses);
}

export async function getPantry(userId: number) {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.getPantry(userId);
  }
  const json = await import("./queries-json");
  return json.getPantry(userId);
}

export async function togglePantry(userId: number, ingredientId: number, amountG: number | null) {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.togglePantry(userId, ingredientId, amountG);
  }
  const json = await import("./queries-json");
  return json.togglePantry(userId, ingredientId, amountG);
}

export async function addPantryMany(userId: number, ingredientIds: number[]) {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.addPantryMany(userId, ingredientIds);
  }
  const json = await import("./queries-json");
  return json.addPantryMany(userId, ingredientIds);
}

export async function getWeightLogs(userId: number, limit = 20) {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.getWeightLogs(userId, limit);
  }
  const json = await import("./queries-json");
  return json.getWeightLogs(userId, limit);
}

export async function logWeight(userId: number, logDate: string, weightKg: number) {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.logWeight(userId, logDate, weightKg);
  }
  const json = await import("./queries-json");
  return json.logWeight(userId, logDate, weightKg);
}

export async function getPriceRows() {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.getPriceRows();
  }
  const json = await import("./queries-json");
  return json.getPriceRows();
}

export async function getComparisons() {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.getComparisons();
  }
  const json = await import("./queries-json");
  return json.getComparisons();
}

export async function upsertPrice(
  input: Parameters<typeof import("./queries-json")["upsertPrice"]>[0],
) {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.upsertPrice(input);
  }
  const json = await import("./queries-json");
  return json.upsertPrice(input);
}

export async function estimateRecipeCost(
  items: Array<{ ingredientId: number; name: string; amountG: number; unit: string }>,
  preferredChain?: string | null,
) {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.estimateRecipeCost(items, preferredChain);
  }
  const json = await import("./queries-json");
  return json.estimateRecipeCost(items, preferredChain);
}

export async function getProfileRow(userId: number) {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.getProfileRow(userId);
  }
  const json = await import("./queries-json");
  return json.getProfileRow(userId);
}

export async function saveProfile(
  userId: number,
  input: Parameters<typeof import("./queries-json")["saveProfile"]>[1],
) {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.saveProfile(userId, input);
  }
  const json = await import("./queries-json");
  return json.saveProfile(userId, input);
}

export async function createDiaryEntry(
  userId: number,
  input: Parameters<typeof import("./queries-json")["createDiaryEntry"]>[1],
) {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.createDiaryEntry(userId, input);
  }
  const json = await import("./queries-json");
  return json.createDiaryEntry(userId, input);
}

export async function deleteDiaryEntry(userId: number, id: number) {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.deleteDiaryEntry(userId, id);
  }
  const json = await import("./queries-json");
  return json.deleteDiaryEntry(userId, id);
}

export async function deleteRecipe(id: number) {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.deleteRecipe(id);
  }
  const json = await import("./queries-json");
  return json.deleteRecipe(id);
}
