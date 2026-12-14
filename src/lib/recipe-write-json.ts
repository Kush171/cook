import { read, mutate, store } from "@/data/store";
import { ensureSeed } from "./seed-json";
import { validateRecipeKosher } from "./kashrut";
import type { KosherViolation } from "./kashrut";
import { DEVICES } from "./constants";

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
const ALLOWED_KINDS = ["dish", "cutlets", "baking", "smoothie"];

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

  const data = await read((d) => d);
  const ingredientRows = data.ingredients.filter((row) => [...new Set(items.map((item) => Number(item.ingredientId)))].includes(row.id));
  const ingredientNames = ingredientRows.map((row) => row.name);
  const unknown = [...new Set(items.map((item) => Number(item.ingredientId)))].filter(
    (id) => !data.ingredients.some((row) => row.id === id),
  );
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

  return mutate((d) => {
    const existing = existingId ? d.recipes.find((recipe) => recipe.id === existingId) : undefined;
    const existingIsCustom = existing?.isCustom ?? null;

    let slug = slugify(title);
    if (existingId) {
      const clash = d.recipes.find((recipe) => recipe.slug === slug && recipe.id !== existingId);
      if (clash) slug = `${slug}-${existingId}`;
    } else {
      const clash = d.recipes.find((recipe) => recipe.slug === slug);
      if (clash) slug = `${slug}-${Date.now().toString(36)}`;
    }

    const values = {
      slug,
      title,
      subtitle: (payload.subtitle ?? "").trim(),
      category: payload.category!,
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
      updatedAt: new Date().toISOString(),
    };

    let recipeId = existingId;
    if (existing) {
      Object.assign(existing, values);
    } else {
      const id = store.nextId(d, "recipes");
      recipeId = id;
      d.recipes.push({
        id,
        ...values,
        equipment: [],
        createdAt: new Date().toISOString(),
      } as typeof d.recipes[number]);
    }
    if (!recipeId) return { ok: false, error: "Не удалось сохранить рецепт." };

    d.recipeIngredients = d.recipeIngredients.filter((item) => item.recipeId !== recipeId);
    items.forEach((item, index) => {
      d.recipeIngredients.push({
        id: store.nextId(d, "recipeIngredients"),
        recipeId,
        ingredientId: Number(item.ingredientId),
        amountG: Number(item.amountG),
        note: item.note?.trim() ?? null,
        sortOrder: index,
      });
    });

    return { ok: true as const, id: recipeId, slug };
  });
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
  const { checkKosherName } = await import("./kashrut");
  const kosher = checkKosherName(name);
  if (kosher.status === "unclean") {
    return {
      ok: false,
      error: `Ингредиент недоступен: ${kosher.reason} Если это разрешённый продукт, переименуйте его точнее.`,
      violations: [{ source: "ингредиент", match: name, reason: kosher.reason ?? "Нечистая пища." }],
    };
  }
  const numeric = (value: number | undefined) => Math.max(0, Math.round((Number(value) || 0) * 10) / 10);
  return mutate((d) => {
    let slug = slugify(name);
    const clash = d.ingredients.find((row) => row.slug === slug);
    if (clash) slug = `${slug}-${Date.now().toString(36)}`;
    const id = store.nextId(d, "ingredients");
    const row = {
      id,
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
      kosherStatus: "clean" as const,
      kosherNote: null as string | null,
      isCustom: true,
      createdAt: new Date().toISOString(),
    };
    d.ingredients.push(row);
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
  });
}
