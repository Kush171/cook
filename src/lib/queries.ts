/**
 * Data-access entry point.
 *
 * Backend selection (see src/data/backend.ts):
 * - Postgres (drizzle) when DATABASE_URL is set — the production path
 * - Local JSON file store otherwise — lets the app run without services
 */
import { usePostgres } from "@/data/backend";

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

export async function getProfile() {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.getProfile();
  }
  const json = await import("./queries-json");
  return json.getProfile();
}

export async function getDiaryEntries(date: string) {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.getDiaryEntries(date);
  }
  const json = await import("./queries-json");
  return json.getDiaryEntries(date);
}

export async function getRecentDiaryDates(limit = 7) {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.getRecentDiaryDates(limit);
  }
  const json = await import("./queries-json");
  return json.getRecentDiaryDates(limit);
}

export async function getPlanRows(from: string, to: string) {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.getPlanRows(from, to);
  }
  const json = await import("./queries-json");
  return json.getPlanRows(from, to);
}

export async function setPlanCell(input: Parameters<typeof import("./queries-json")["setPlanCell"]>[0]) {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.setPlanCell(input);
  }
  const json = await import("./queries-json");
  return json.setPlanCell(input);
}

export async function replacePlan(
  rows: Array<{ date: string; slot: string; recipeId: number; servings: number }>,
  from: string,
  to: string,
) {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.replacePlan(rows, from, to);
  }
  const json = await import("./queries-json");
  return json.replacePlan(rows, from, to);
}

export async function getWater(date: string) {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.getWater(date);
  }
  const json = await import("./queries-json");
  return json.getWater(date);
}

export async function setWater(date: string, glasses: number) {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.setWater(date, glasses);
  }
  const json = await import("./queries-json");
  return json.setWater(date, glasses);
}

export async function getPantry() {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.getPantry();
  }
  const json = await import("./queries-json");
  return json.getPantry();
}

export async function togglePantry(ingredientId: number, amountG: number | null) {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.togglePantry(ingredientId, amountG);
  }
  const json = await import("./queries-json");
  return json.togglePantry(ingredientId, amountG);
}

export async function addPantryMany(ingredientIds: number[]) {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.addPantryMany(ingredientIds);
  }
  const json = await import("./queries-json");
  return json.addPantryMany(ingredientIds);
}

export async function getWeightLogs(limit = 20) {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.getWeightLogs(limit);
  }
  const json = await import("./queries-json");
  return json.getWeightLogs(limit);
}

export async function logWeight(logDate: string, weightKg: number) {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.logWeight(logDate, weightKg);
  }
  const json = await import("./queries-json");
  return json.logWeight(logDate, weightKg);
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

export async function getProfileRow() {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.getProfileRow();
  }
  const json = await import("./queries-json");
  return json.getProfileRow();
}

export async function saveProfile(
  input: Parameters<typeof import("./queries-json")["saveProfile"]>[0],
) {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.saveProfile(input);
  }
  const json = await import("./queries-json");
  return json.saveProfile(input);
}

export async function createDiaryEntry(input: Parameters<typeof import("./queries-json")["createDiaryEntry"]>[0]) {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.createDiaryEntry(input);
  }
  const json = await import("./queries-json");
  return json.createDiaryEntry(input);
}

export async function deleteDiaryEntry(id: number) {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.deleteDiaryEntry(id);
  }
  const json = await import("./queries-json");
  return json.deleteDiaryEntry(id);
}

export async function deleteRecipe(id: number) {
  if (usePostgres()) {
    const pg = await import("./pg/queries");
    return pg.deleteRecipe(id);
  }
  const json = await import("./queries-json");
  return json.deleteRecipe(id);
}
