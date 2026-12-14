import { computeRecipe } from "./nutrition";
import type { RecipeFull, Targets } from "./nutrition";
import { evaluateRecipePrinciples } from "./white";
import { quoteForRecipe, quoteForDayOffset, quoteThemeForDay } from "./quotes";
import { toolFitScore } from "./equipment";
import { dedupeByTitle } from "./dedupe";
import type { CustomKitchenTool } from "./equipment";

/**
 * План на неделю строится как полноценный рацион:
 *   завтрак — 1 готовое блюдо,
 *   обед (первое + гарнир) — 2 блюда: суп/первое и гарнир к нему,
 *   лёгкий ужин — по желанию, не позже 3 ч до сна.
 * Так день остаётся полноценным, а не «одно блюдо».
 */
export const PLAN_SLOTS = [
  { key: "breakfast", label: "Завтрак", hint: "Основной приём, самый сытный", emoji: "🌅" },
  { key: "lunch", label: "Первое", hint: "Суп — основа обеда", emoji: "🍲" },
  { key: "lunch-side", label: "Гарнир", hint: "Гарнир к первому — полноценный обед", emoji: "🍛" },
  { key: "dinner", label: "Лёгкий ужин", hint: "По желанию, не позже 3 ч до сна", emoji: "🌙" },
] as const;

export type PlanSlot = (typeof PLAN_SLOTS)[number]["key"];

export const slotLabel = (slot: string) =>
  PLAN_SLOTS.find((item) => item.key === slot)?.label ?? slot;

export type PlanCell = {
  recipeId: number;
  slug: string;
  title: string;
  emoji: string;
  category: string;
  accent: string;
  servings: number;
  kcalPerServing: number;
  principleScore: number;
  plantBased: boolean;
  note: string | null;
};

export type PlanDay = {
  date: string;
  cells: Partial<Record<PlanSlot, PlanCell>>;
  kcal: number;
  plantBasedMeals: number;
  meals: number;
  avgScore: number;
  quoteId: string;
  quoteTheme: string;
};

export type PlanWeek = {
  start: string;
  days: PlanDay[];
  plannedMeals: number;
  plantBasedMeals: number;
  avgScore: number;
  totalKcalPerDay: number;
};

export const isPlantBased = (recipe: RecipeFull) =>
  recipe.items.every((item) => item.ingredient.category !== "Мясо и рыба");

const BREAKFAST_GOOD = /каша|олад|запеканк|сырник|хлеб|лепёшк|лепешк|пирог|булочк|фрукт|компот|творожн|смузи/i;
const BREAKFAST_BAD = /хумус|паштет|винегрет|закуска|салат|котлет|винегрет|салат витамин/i;

const SIDE_GOOD = /каша|греч|нут|фасол|чечевиц|горох|рагу|овощ|овощ|голубц|пюре|каша|киноа|булгур|рис|киноа|паста/i;
const SIDE_BAD = /голубц|суп|салат|смузи|десерт|пиро|печень|выпеч|каша|овсян|запеканк|олад/i;

export function mealPool(catalog: RecipeFull[], slot: PlanSlot): RecipeFull[] {
  let pool: RecipeFull[];
  if (slot === "breakfast") {
    const candidates = catalog.filter(
      (recipe) => recipe.category === "other" || recipe.category === "bakery",
    );
    const suitable = candidates.filter(
      (recipe) => BREAKFAST_GOOD.test(recipe.title) || !BREAKFAST_BAD.test(recipe.title),
    );
    const preferred = suitable.filter((recipe) => !BREAKFAST_BAD.test(recipe.title));
    // Дедупликация по заголовку — один булгур не должен быть дважды.
    pool = preferred.length >= 3 ? preferred : suitable;
  } else if (slot === "lunch") {
    pool = catalog.filter((recipe) => recipe.category === "first");
  } else if (slot === "lunch-side") {
    pool = catalog.filter(
      (recipe) =>
        (recipe.category === "second" || recipe.category === "other") &&
        recipe.kind !== "baking" &&
        SIDE_GOOD.test(recipe.title) &&
        !SIDE_BAD.test(recipe.title),
    );
  } else {
    pool = catalog.filter(
      (recipe) => recipe.category === "first" || recipe.category === "other" || recipe.kind === "smoothie",
    );
  }
  // В каталоге могут быть одинаковые рецепты — в выборке остаётся один.
  return dedupeByTitle(pool, (item) => item.title, (item) => item.steps?.length ?? 0);
}

const dayIndex = (startISO: string, offset: number) => {
  const date = new Date(`${startISO}T12:00:00`);
  date.setDate(date.getDate() + offset);
  return date.toISOString().slice(0, 10);
};

export type PlanKitchen = { tools: string[]; customTools: CustomKitchenTool[] };

const rankedPool = (pool: RecipeFull[], kitchen?: PlanKitchen, dayTheme?: string) =>
  [...pool].sort((a, b) => {
    const tools = kitchen?.tools ?? [];
    const custom = kitchen?.customTools ?? [];
    const scoreA =
      evaluateRecipePrinciples(a).score +
      (isPlantBased(a) ? 12 : 0) +
      toolFitScore(a, tools, custom) * 0.35 +
      (dayTheme ? (quoteForRecipe(a).id === dayTheme ? 10 : 0) : 0);
    const scoreB =
      evaluateRecipePrinciples(b).score +
      (isPlantBased(b) ? 12 : 0) +
      toolFitScore(b, tools, custom) * 0.35 +
      (dayTheme ? (quoteForRecipe(b).id === dayTheme ? 10 : 0) : 0);
    if (Math.abs(scoreA - scoreB) > 0.01) return scoreB - scoreA;
    return a.title.localeCompare(b.title, "ru");
  });

export type GeneratedPlanRow = { date: string; slot: PlanSlot; recipeId: number; servings: number };

const totalForDay = (catalog: RecipeFull[], rows: GeneratedPlanRow[], date: string) => {
  const byId = new Map(catalog.map((recipe) => [recipe.id, recipe]));
  return rows
    .filter((row) => row.date === date)
    .reduce((acc, row) => {
      const recipe = byId.get(row.recipeId);
      if (!recipe) return acc;
      const scaled = computeRecipe(recipe, recipe.baseVolumeMl);
      return acc + scaled.perServing.kcal * row.servings;
    }, 0);
};

/**
 * План на неделю по принципам Духа пророчества: полноценные приёмы —
 * завтрак и обед (первое + гарнир), интервал 5–6 часов, растительная основа.
 */
export function buildWeekPlan(
  catalog: RecipeFull[],
  startISO: string,
  targets: Targets,
  kitchen?: PlanKitchen,
): GeneratedPlanRow[] {
  const rows: GeneratedPlanRow[] = [];
  if (
    mealPool(catalog, "breakfast").length === 0 ||
    mealPool(catalog, "lunch").length === 0 ||
    mealPool(catalog, "lunch-side").length === 0
  )
    return rows;

  const used = new Set<number>();
  const pick = (
    pool: RecipeFull[],
    offset: number,
    excludeIds: Set<number> = new Set(),
  ) => {
    if (pool.length === 0) return null;
    for (let i = 0; i < pool.length * 2; i += 1) {
      const recipe = pool[(offset * 3 + i) % pool.length];
      if (excludeIds.has(recipe.id)) continue;
      if (used.has(recipe.id) && used.size < pool.length) continue;
      used.add(recipe.id);
      return recipe;
    }
    return pool.find((recipe) => !excludeIds.has(recipe.id)) ?? null;
  };

  for (let offset = 0; offset < 7; offset += 1) {
    const date = dayIndex(startISO, offset);
    const dayTheme = quoteThemeForDay(offset);
    const breakfastPoolToday = rankedPool(mealPool(catalog, "breakfast"), kitchen, dayTheme);
    const lunchFirstToday = rankedPool(mealPool(catalog, "lunch"), kitchen, dayTheme);
    const sidePoolToday = rankedPool(mealPool(catalog, "lunch-side"), kitchen, dayTheme);

    const breakfast = pick(breakfastPoolToday, offset);
    if (breakfast) {
      const servings = Math.max(1, Math.min(4, Math.round(breakfast.baseServings / 2) || 2));
      rows.push({ date, slot: "breakfast", recipeId: breakfast.id, servings });
    }

    const soup = pick(lunchFirstToday, offset);
    if (soup) {
      const servings = Math.max(1, Math.min(6, Math.round(soup.baseServings / 2) || 2));
      rows.push({ date, slot: "lunch", recipeId: soup.id, servings });
    }

    const excludeIds = new Set<number>(
      rows.filter((row) => row.date === date).map((row) => row.recipeId),
    );
    const side = pick(sidePoolToday, offset, excludeIds);
    if (side) {
      const servings = Math.max(1, Math.min(4, Math.round(side.baseServings / 2) || 2));
      rows.push({ date, slot: "lunch-side", recipeId: side.id, servings });
    }
  }

  // Ревизия калорийности дня: если перебор — меняем гарнир на более лёгкий.
  for (let offset = 0; offset < 7; offset += 1) {
    const date = dayIndex(startISO, offset);
    const kcal = totalForDay(catalog, rows, date);
    if (kcal > targets.kcal * 1.15) {
      const dayRows = rows.filter((row) => row.date === date);
      const sideRow = dayRows.find((row) => row.slot === "lunch-side");
      const dayExclude = new Set(dayRows.map((row) => row.recipeId));
      const lighter = rankedPool(
        mealPool(catalog, "lunch-side").filter(
          (recipe) => {
            const scaled = computeRecipe(recipe, recipe.baseVolumeMl);
            return (
              scaled.perServing.kcal * (sideRow?.servings ?? 2) +
                dayRows.filter((row) => row.slot !== "lunch-side").reduce((acc, row) => {
                  const r = catalog.find((x) => x.id === row.recipeId);
                  return r ? acc + computeRecipe(r, r.baseVolumeMl).perServing.kcal * row.servings : acc;
                }, 0) < targets.kcal * 1.1
            );
          },
        ),
        kitchen,
      ).find((recipe) => !dayExclude.has(recipe.id));
      if (sideRow && lighter) {
        sideRow.recipeId = lighter.id;
      } else if (sideRow) {
        sideRow.servings = Math.max(1, sideRow.servings - 1);
      }
    }
  }

  return rows;
}

export function summarizeWeek(
  days: Array<{
    date: string;
    rows: Array<{ slot: string; recipe: RecipeFull; servings: number }>;
  }>,
): PlanWeek {
  let plannedMeals = 0;
  let plantMeals = 0;
  let scoreSum = 0;
  let scoreCount = 0;
  let kcalTotal = 0;

  const planDays: PlanDay[] = days.map((day, index) => {
    const cells: Partial<Record<PlanSlot, PlanCell>> = {};
    let kcal = 0;
    let plantBasedMeals = 0;
    let dayScore = 0;
    for (const row of day.rows) {
      const scaled = computeRecipe(row.recipe, row.recipe.baseVolumeMl);
      const principles = evaluateRecipePrinciples(row.recipe);
      const plantBased = isPlantBased(row.recipe);
      cells[row.slot as PlanSlot] = {
        recipeId: row.recipe.id,
        slug: row.recipe.slug,
        title: row.recipe.title,
        emoji: row.recipe.emoji,
        category: row.recipe.category,
        accent: row.recipe.accent,
        servings: row.servings,
        kcalPerServing: Math.round(scaled.perServing.kcal),
        principleScore: principles.score,
        plantBased,
        note: null,
      };
      kcal += scaled.perServing.kcal * row.servings;
      dayScore += principles.score;
      plannedMeals += 1;
      scoreSum += principles.score;
      scoreCount += 1;
      if (plantBased) {
        plantBasedMeals += 1;
        plantMeals += 1;
      }
    }
    kcalTotal += kcal;
    return {
      date: day.date,
      cells,
      kcal: Math.round(kcal),
      plantBasedMeals,
      meals: day.rows.length,
      avgScore: day.rows.length > 0 ? Math.round(dayScore / day.rows.length) : 0,
      quoteTheme: quoteThemeForDay(index),
      quoteId: quoteForDayOffset(index).id,
    };
  });

  return {
    start: days[0]?.date ?? "",
    days: planDays,
    plannedMeals,
    plantBasedMeals: plantMeals,
    avgScore: scoreCount > 0 ? Math.round(scoreSum / scoreCount) : 0,
    totalKcalPerDay: planDays.length > 0 ? Math.round(kcalTotal / planDays.length) : 0,
  };
}
