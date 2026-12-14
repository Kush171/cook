/**
 * Recipe writing entry point (save/add ingredients).
 * Backend selection: Postgres (drizzle) when DATABASE_URL is set,
 * else the local JSON store.
 */
import { usePostgres } from "@/data/backend";
import type { RecipeItemPayload, RecipePayload, SaveResult, IngredientPayload } from "./recipe-write-json";

export type { RecipeItemPayload, RecipePayload, SaveResult, IngredientPayload } from "./recipe-write-json";
export { slugify } from "./recipe-write-json";

export async function saveRecipe(
  payload: RecipePayload,
  existingId?: number,
): Promise<SaveResult> {
  if (usePostgres()) {
    const pg = await import("./pg/recipe-write");
    return pg.saveRecipe(payload, existingId);
  }
  const json = await import("./recipe-write-json");
  return json.saveRecipe(payload, existingId);
}

export async function addIngredient(payload: IngredientPayload) {
  if (usePostgres()) {
    const pg = await import("./pg/recipe-write");
    return pg.addIngredient(payload);
  }
  const json = await import("./recipe-write-json");
  return json.addIngredient(payload);
}
