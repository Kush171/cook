import { and, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { ingredients, recipes, recipeIngredients } from "@/db/schema";
import { validateRecipeKosher } from "../kashrut";
import type { KosherViolation } from "../kashrut";
import { DEVICES } from "../constants";
import { ensureSeed } from "./seed";

const TRANSLIT: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i",
  й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t",
  у: "u", ф: "f", х: "h", ц: "c", ч: "ch", ш: "sh", щ: "sch", ъ: "", ы: "y", ь: "",
  э: "e", ю: "yu", я: "ya",
};

export function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .split("")
    .map((char) => TRANSLIT[char] ?? char)
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);
  return base || `recipe-${Date.now()}`;
}

export type RecipeItemPayload = { ingredientId: number; amountG: number; note?: string | null };

export type RecipePayload = {
  title?: string;
  subtitle?: string;
  category?: string;
  devices?: string[];
  baseVolumeMl?: number | null;
  baseServings?: number;
  prepMinutes?: number;
  cookMinutes?: number;
  kind?: string;
  piecesPerBatch?: number | null;
  pieceWeightG?: number | null;
  steps?: string[];
  tips?: string;
  emoji?: string;
  accent?: string;
  isCustom?: boolean;
  items?: RecipeItemPayload[];
};

export type SaveResult =
  | { ok: true; id: number; slug: string }
  | { ok: false; error: string; violations?: KosherViolation[]; warnings?: string[] };

const ALLOWED_CATEGORIES = ["first", "second", "bakery", "smoothies", "other"];
const ALLOWED_DEVICES: string[] = DEVICES.map((device) => device.key);
const ALLOWED_KINDS = ["dish", "cutlets", "baking"];

export async function saveRecipe(payload: RecipePayload, existingId?: number): Promise<SaveResult> {
  await ensureSeed();
  const title = (payload.title ?? "").trim();
  if (title.length < 3) return { ok: false, error: "Название должно содержать минимум 3 символа." };
  if (!payload.category || !ALLOWED_CATEGORIES.includes(payload.category)) {
    return { ok: false, error: "Выберите категорию блюда." };
  }
  const items = (payload.items ?? []).filter(
    (item) => Number(item.ingredientId) > 0 && Number(item.amountG) > 0,
  );
  if (items.length === 0) {
    return { ok: false, error: "Добавьте хотя бы один ингредиент с количеством." };
  }
  const steps = (payload.steps ?? []).map((step) => step.trim()).filter(Boolean);
  if (steps.length === 0) return { ok: false, error: "Опишите хотя бы один шаг приготовления." };
  const devices = (payload.devices ?? []).filter((device) => ALLOWED_DEVICES.includes(device));
  const kind = ALLOWED_KINDS.includes(payload.kind ?? "dish") ? payload.kind ?? "dish" : "dish";

  const ids = Array.from(new Set(items.map((item) => Number(item.ingredientId))));
  const ingredientRows = await db
    .select({ id: ingredients.id, name: ingredients.name, kosherStatus: ingredients.kosherStatus })
    .from(ingredients);
  const ingredientNames = ingredientRows
    .filter((row) => ids.includes(row.id))
    .map((row) => row.name);

  const unknown = ids.filter((id) => !ingredientRows.some((row) => row.id === id));
  if (unknown.length > 0) {
    return { ok: false, error: "Один из ингредиентов не найден в справочнике." };
  }

  const kosher = validateRecipeKosher({ title, ingredientNames, steps });
  if (!kosher.ok) {
    return {
      ok: false,
      error:
        "Рецепт содержит нечистую пищу по Левит 11. Замените запрещённые ингредиенты и попробуйте снова.",
      violations: kosher.violations,
      warnings: kosher.warnings,
    };
  }

  const baseVolumeMl =
    payload.baseVolumeMl && Number(payload.baseVolumeMl) > 0
      ? Math.round(Number(payload.baseVolumeMl))
      : null;
  const baseServings = Math.max(0.5, Number(payload.baseServings) || 4);
  const piecesPerBatch =
    payload.piecesPerBatch && Number(payload.piecesPerBatch) > 0
      ? Math.round(Number(payload.piecesPerBatch))
      : null;
  const pieceWeightG =
    payload.pieceWeightG && Number(payload.pieceWeightG) > 0
      ? Math.round(Number(payload.pieceWeightG))
      : null;

  let existingIsCustom: boolean | null = null;
  if (existingId) {
    const current = await db
      .select({ isCustom: recipes.isCustom })
      .from(recipes)
      .where(eq(recipes.id, existingId))
      .limit(1);
    existingIsCustom = current[0]?.isCustom ?? null;
  }

  let slug = slugify(title);
  if (existingId) {
    const clash = await db
      .select({ id: recipes.id })
      .from(recipes)
      .where(and(eq(recipes.slug, slug), ne(recipes.id, existingId)))
      .limit(1);
    if (clash.length > 0) slug = `${slug}-${existingId}`;
  } else {
    const clash = await db.select({ id: recipes.id }).from(recipes).where(eq(recipes.slug, slug)).limit(1);
    if (clash.length > 0) slug = `${slug}-${Date.now().toString(36)}`;
  }

  const values = {
    slug,
    title,
    subtitle: (payload.subtitle ?? "").trim(),
    category: payload.category,
    devices,
    baseVolumeMl,
    baseServings,
    prepMinutes: Math.max(0, Math.round(Number(payload.prepMinutes) || 0)),
    cookMinutes: Math.max(0, Math.round(Number(payload.cookMinutes) || 0)),
    kind,
    piecesPerBatch,
    pieceWeightG,
    steps,
    tips: (payload.tips ?? "").trim(),
    emoji: (payload.emoji ?? "🍽️").slice(0, 4),
    accent: payload.accent ?? "moss",
    isCustom: payload.isCustom ?? existingIsCustom ?? !existingId,
    updatedAt: new Date(),
  };

  let recipeId = existingId;
  if (existingId) {
    await db.update(recipes).set(values).where(eq(recipes.id, existingId));
  } else {
    const inserted = await db.insert(recipes).values(values).returning({ id: recipes.id });
    recipeId = inserted[0]?.id;
  }
  if (!recipeId) return { ok: false, error: "Не удалось сохранить рецепт." };

  await db.delete(recipeIngredients).where(eq(recipeIngredients.recipeId, recipeId));
  await db.insert(recipeIngredients).values(
    items.map((item, index) => ({
      recipeId: recipeId as number,
      ingredientId: Number(item.ingredientId),
      amountG: Number(item.amountG),
      note: item.note?.trim() || null,
      sortOrder: index,
    })),
  );

  return { ok: true, id: recipeId, slug };
}

export type IngredientPayload = {
  name?: string;
  category?: string;
  unit?: string;
  kcal?: number;
  protein?: number;
  fat?: number;
  carbs?: number;
  fiber?: number;
  pieceWeightG?: number | null;
};

export async function addIngredient(payload: IngredientPayload): Promise<
  | { ok: true; ingredient: { id: number; name: string; category: string; unit: string; kcal: number; protein: number; fat: number; carbs: number; fiber: number; pieceWeightG: number | null } }
  | { ok: false; error: string; violations?: KosherViolation[] }
> {
  await ensureSeed();
  const name = (payload.name ?? "").trim();
  if (name.length < 2) {
    return { ok: false, error: "Название ингредиента слишком короткое." };
  }
  const { checkKosherName } = await import("../kashrut");
  const kosher = checkKosherName(name);
  if (kosher.status === "unclean") {
    return {
      ok: false,
      error: `Ингредиент недоступен: ${kosher.reason} Если это разрешённый продукт, переименуйте его точнее.`,
      violations: [{ source: "ингредиент", match: name, reason: kosher.reason ?? "Нечистая пища." }],
    };
  }
  const numeric = (value: number | undefined) => Math.max(0, Math.round((Number(value) || 0) * 10) / 10);
  let slug = slugify(name);
  const clash = await db.select({ id: ingredients.id }).from(ingredients).where(eq(ingredients.slug, slug)).limit(1);
  if (clash.length > 0) slug = `${slug}-${Date.now().toString(36)}`;
  const inserted = await db
    .insert(ingredients)
    .values({
      slug,
      name,
      category: payload.category ?? "Прочее",
      unit: payload.unit === "ml" ? "ml" : "g",
      kcal: numeric(payload.kcal),
      protein: numeric(payload.protein),
      fat: numeric(payload.fat),
      carbs: numeric(payload.carbs),
      fiber: numeric(payload.fiber),
      pieceWeightG: payload.pieceWeightG ? numeric(payload.pieceWeightG) : null,
      pricePer100: 0,
      kosherStatus: "clean",
      kosherNote: null,
      isCustom: true,
    })
    .returning({
      id: ingredients.id,
      name: ingredients.name,
      category: ingredients.category,
      unit: ingredients.unit,
      kcal: ingredients.kcal,
      protein: ingredients.protein,
      fat: ingredients.fat,
      carbs: ingredients.carbs,
      fiber: ingredients.fiber,
      pieceWeightG: ingredients.pieceWeightG,
    });
  const row = inserted[0];
  if (!row) return { ok: false, error: "Не удалось добавить ингредиент." };
  return {
    ok: true as const,
    ingredient: {
      id: row.id,
      name: row.name,
      category: row.category,
      unit: row.unit,
      kcal: row.kcal,
      protein: row.protein,
      fat: row.fat,
      carbs: row.carbs,
      fiber: row.fiber,
      pieceWeightG: row.pieceWeightG,
    },
  };
}
