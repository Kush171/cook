import { computeRecipe, type RecipeFull } from "./nutrition";
import { evaluateRecipePrinciples } from "./white";
import { formatRub } from "./pricing";

/**
 * Бюджетное питание: пользователь вводит сумму и горизонт (приём / день / неделя),
 * приложение подбирает блюда так, чтобы укладываться в сумму,
 * сохраняя разнообразие и принцип Духа пророчества: растительная основа,
 * полноценный белок, два основных приёма пищи.
 */

export type BudgetScope = "meal" | "day" | "week";
export type DietPreference = "any" | "poultry" | "plant";

export type RecipeCost = {
  id: number;
  slug: string;
  title: string;
  emoji: string;
  category: string;
  batchCost: number; // полная стоимость всей порции
  perServingCost: number;
  perServingKcal: number;
  perServingProtein: number;
  perServingFiber: number;
  servings: number;
  plantBased: boolean;
  chicken: boolean;
  score: number; // принципы Уайт (0–100)
};

export type BudgetMeal = {
  slotKey: string;
  slotLabel: string;
  title: string;
  emoji: string;
  slug: string;
  servings: number;
  cost: number;
  kcal: number;
  plantBased: boolean;
  note: string | null;
};

export type BudgetDay = {
  date: string | null;
  label: string;
  meals: BudgetMeal[];
  cost: number;
  kcal: number;
};

export type BudgetPlan = {
  scope: BudgetScope;
  budget: number;
  totalCost: number;
  remaining: number;
  overspent: boolean;
  mealsPerDay: number;
  days: BudgetDay[];
  mealCount: number;
  totalKcal: number;
  warnings: string[];
};

export const SCOPE_LABELS: Record<BudgetScope, string> = {
  meal: "Приём пищи",
  day: "День",
  week: "Неделя",
};

export const SCOPE_SUB: Record<BudgetScope, string> = {
  meal: "Один приём — одно блюдо под бюджет",
  day: "Полный день — всё, что под бюджет",
  week: "7 дней — меню без повторов",
};

export const DIET_LABELS: Record<DietPreference, string> = {
  any: "Любой стол",
  poultry: "Курица и индейка",
  plant: "Растительная основа",
};

const SLOT_LABELS = [
  { key: "breakfast", label: "Завтрак", emoji: "🌅" },
  { key: "lunch", label: "Обед", emoji: "☀️" },
  { key: "dinner", label: "Ужин", emoji: "🌙" },
  { key: "snack", label: "Перекус", emoji: "🍎" },
  { key: "snack2", label: "Десерт", emoji: "🍯" },
] as const;

const WEEKDAYS_SHORT = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

export const recipeCost = (recipe: RecipeFull): RecipeCost => {
  const scaled = computeRecipe(recipe, recipe.baseVolumeMl);
  const servings = Math.max(scaled.servings, 0.5);
  let batchCost = 0;
  let chicken = false;
  let plantBased = true;
  for (const item of recipe.items) {
    const grams = item.amountG;
    batchCost += (item.ingredient.pricePer100 * grams) / 100;
    if (/(chicken|turkey)/i.test(item.ingredient.slug)) chicken = true;
    // строгий растительный стол — без мяса, яиц и молока
    if (item.ingredient.category === "Мясо и рыба") plantBased = false;
    if (item.ingredient.category === "Яйца") plantBased = false;
    if (item.ingredient.category === "Молочное") plantBased = false;
  }
  const principles = evaluateRecipePrinciples(recipe);
  return {
    id: recipe.id,
    slug: recipe.slug,
    title: recipe.title,
    emoji: recipe.emoji,
    category: recipe.category,
    batchCost: Math.round(batchCost * 100) / 100,
    perServingCost: Math.round((batchCost / servings) * 100) / 100,
    perServingKcal: Math.round(scaled.perServing.kcal * 10) / 10,
    perServingProtein: Math.round(scaled.perServing.protein * 10) / 10,
    perServingFiber: Math.round(scaled.perServing.fiber * 10) / 10,
    servings,
    plantBased,
    chicken,
    score: Math.round(principles.score),
  };
};

/**
 * Блюда для приёмов пищи: ключевой принцип — «потратить бюджет», а не «по минимуму».
 * Блюдо выбирается близким по цене порции к доли бюджета приёма,
 * затем по плотности калорий на 1 ₽ и по принципам Уайт.
 */
const MEAL_WEIGHTS: Record<number, number[]> = {
  2: [0.32, 0.68],
  3: [0.28, 0.42, 0.30],
  4: [0.22, 0.42, 0.24, 0.12],
  5: [0.18, 0.38, 0.24, 0.12, 0.08],
};

function slotShares(meals: number, dayBudget: number): number[] {
  const weights = MEAL_WEIGHTS[meals] ?? MEAL_WEIGHTS[3];
  return weights.map((w) => Math.round(dayBudget * w * 100) / 100);
}

const MIN_BY_SLOT: Record<number, { minKcal: number; minProtein: number }> = {
  0: { minKcal: 250, minProtein: 12 }, // завтрак
  1: { minKcal: 350, minProtein: 18 }, // обед
  2: { minKcal: 250, minProtein: 14 }, // ужин
  3: { minKcal: 120, minProtein: 6 },  // перекус
  4: { minKcal: 0, minProtein: 0 },    // десерт
};

function pickMeal(
  summaries: RecipeCost[],
  share: number,
  exclude: Set<number>,
  slotIndex: number,
): RecipeCost | null {
  const available = summaries.filter((s) => !exclude.has(s.id));
  const candidates = available.length > 0 ? available : summaries;
  const constraints = MIN_BY_SLOT[slotIndex] ?? { minKcal: 0, minProtein: 0 };
  const kcalGap = (s: RecipeCost) => Math.max(0, constraints.minKcal - s.perServingKcal);
  const proteinGap = (s: RecipeCost) => Math.max(0, constraints.minProtein - s.perServingProtein) * 30;
  const violation = (s: RecipeCost) => kcalGap(s) + proteinGap(s);
  const fit = (s: RecipeCost) => Math.abs(Math.log(s.perServingCost / Math.max(share, 1)));
  const scored = [...candidates].sort((a, b) => {
    const v = violation(a) - violation(b);
    if (Math.abs(v) > 0.5) return v;
    const f = fit(a) - fit(b);
    if (Math.abs(f) > 0.02) return f;
    const densA = a.perServingKcal / Math.max(a.perServingCost, 0.01);
    const densB = b.perServingKcal / Math.max(b.perServingCost, 0.01);
    if (Math.abs(densA - densB) > 0.01) return densB - densA;
    return b.score - a.score;
  });
  // 1) блюда, соответствующие ограничениям (калории и белок)
  const suitable = scored.filter((s) => violation(s) === 0);
  if (suitable.length > 0) {
    const fitting = suitable.find((s) => s.perServingCost <= share);
    if (fitting) return fitting;
    return suitable[0];
  }
  // 2) лучшее из оставшегося — с минимальным отклонением по питанию
  return scored[0] ?? null;
}

export function buildBudgetPlan(
  summaries: RecipeCost[],
  options: { budget: number; scope: BudgetScope; mealsPerDay: number; diet: DietPreference; startISO: string },
): BudgetPlan {
  const { budget, scope, mealsPerDay, diet, startISO } = options;
  const warnings: string[] = [];

  const filtered = summaries.filter((s) => {
    if (diet === "poultry") return s.chicken;
    if (diet === "plant") return s.plantBased;
    return true;
  });
  const pool = filtered.length > 0 ? filtered : summaries;
  if (filtered.length === 0 && summaries.length > 0) {
    warnings.push("Под выбранный стиль питания подходит не всё — показываем самый удачный вариант.");
  }
  const dayCount = scope === "week" ? 7 : 1;
  const mealCount = Math.max(2, Math.min(5, mealsPerDay));
  const perDayBudget = scope === "week" ? budget / 7 : budget;
  const dayLabels: string[] = [];
  const dayDates: (string | null)[] = [];
  for (let offset = 0; offset < dayCount; offset += 1) {
    if (scope === "week") {
      const date = new Date(`${startISO}T12:00:00`);
      date.setDate(date.getDate() + offset);
      const iso = date.toISOString().slice(0, 10);
      dayDates.push(iso);
      dayLabels.push(WEEKDAYS_SHORT[(date.getDay() + 6) % 7]);
    } else {
      dayDates.push(scope === "day" ? startISO : null);
      dayLabels.push(scope === "day" ? "Сегодня" : "Приём пищи");
    }
  }

  const usedIds = new Set<number>();
  const days: BudgetDay[] = [];
  let reuseCount = 0;

  for (let day = 0; day < dayCount; day += 1) {
    if (scope === "meal") break; // один приём — один день
    const shares = slotShares(mealCount, perDayBudget);
    const meals: BudgetMeal[] = [];
    let dayCost = 0;
    let dayKcal = 0;
    for (let mealIdx = 0; mealIdx < mealCount; mealIdx += 1) {
      const share = shares[mealIdx] ?? perDayBudget / mealCount;
      const slot = SLOT_LABELS[mealIdx];
      const chosen = pickMeal(pool, share, usedIds, mealIdx);
      if (!chosen) continue;
      if (usedIds.has(chosen.id)) reuseCount += 1;
      usedIds.add(chosen.id);
      const servings =
        mealIdx <= 2 ? Math.min(2, Math.max(1, Math.floor(share / Math.max(chosen.perServingCost, 1)))) : 1;
      const cost = Math.round(chosen.perServingCost * servings * 100) / 100;
      const fits = cost <= share * 1.12;
      meals.push({
        slotKey: slot.key,
        slotLabel: slot.label,
        title: chosen.title,
        emoji: chosen.emoji,
        slug: chosen.slug,
        servings,
        cost,
        kcal: Math.round(chosen.perServingKcal * servings),
        plantBased: chosen.plantBased,
        note: fits ? null : "Доля бюджета не влезает — экономия неполная",
      });
      dayCost = Math.round((dayCost + cost) * 100) / 100;
      dayKcal += Math.round(chosen.perServingKcal * servings);
    }
    days.push({ date: dayDates[day] ?? null, label: dayLabels[day], meals, cost: dayCost, kcal: dayKcal });
  }

  // Режим "приём пищи": одно блюдо под общий бюджет
  if (scope === "meal") {
    const chosen = pickMeal(pool, budget, new Set(), 1);
    if (chosen) {
      const fits = chosen.perServingCost <= budget;
      days.length = 0;
      days.push({
        date: null,
        label: "Приём пищи",
        meals: [
          {
            slotKey: "meal",
            slotLabel: "Приём пищи",
            title: chosen.title,
            emoji: chosen.emoji,
            slug: chosen.slug,
            servings: 1,
            cost: chosen.perServingCost,
            kcal: Math.round(chosen.perServingKcal),
            plantBased: chosen.plantBased,
            note: fits ? null : "Бюджет превышен — дешевле найти не удалось",
          },
        ],
        cost: chosen.perServingCost,
        kcal: Math.round(chosen.perServingKcal),
      });
      if (!fits) warnings.push("Блюдо не влезает в бюджет — увеличьте сумму или выберите бюджетнее.");
    }
  }

  if (reuseCount > 0) {
    warnings.push("Под выбранный стиль питания не хватает свежих блюд — несколько приёмов повторяются. Увеличьте бюджет или снимите ограничение.");
  }

  const totalCost = Math.round(days.reduce((sum, day) => sum + day.cost, 0) * 100) / 100;
  const remaining = Math.round((budget - totalCost) * 100) / 100;
  return {
    scope,
    budget,
    totalCost,
    remaining,
    overspent: totalCost > budget,
    mealsPerDay: scope === "meal" ? 1 : mealCount,
    days,
    mealCount: days.reduce((sum, day) => sum + day.meals.length, 0),
    totalKcal: days.reduce((sum, day) => sum + day.kcal, 0),
    warnings,
  };
}

export const formatBudgetRub = (value: number) => formatRub(value);
