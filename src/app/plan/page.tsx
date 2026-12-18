import PlanClient from "@/components/PlanClient";
import { KosherNote } from "@/components/ui";
import { toRecipeCard } from "@/lib/cards";
import { computeTargets } from "@/lib/nutrition";
import { summarizeWeek } from "@/lib/plan";
import type { RecipeFull } from "@/lib/nutrition";
import { isISODate, shiftISODate, todayISO } from "@/lib/date";
import {
  buildWeeklyShopping,
  getCatalog,
  getPlanRows,
  getProfile,
} from "@/lib/queries";
import { requireSessionUserId } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function PlanPage({
  searchParams,
}: {
  searchParams: Promise<{ start?: string }>;
}) {
  const userId = await requireSessionUserId();
  const params = await searchParams;
  const today = todayISO();
  const start = isISODate(params.start) ? params.start : today;
  const end = shiftISODate(start, 6);

  const [catalog, rows, profile] = await Promise.all([
    getCatalog(),
    getPlanRows(userId, start, end),
    getProfile(userId),
  ]);

  const byId = new Map<number, RecipeFull>(catalog.map((recipe) => [recipe.id, recipe]));
  const days = Array.from({ length: 7 }, (_, offset) => {
    const date = shiftISODate(start, offset);
    return {
      date,
      rows: rows
        .filter((row) => row.planDate === date && byId.has(row.recipeId))
        .map((row) => ({
          slot: row.slot,
          recipe: byId.get(row.recipeId) as RecipeFull,
          servings: row.servings,
        })),
    };
  });
  const week = summarizeWeek(days);
  const todayPlan = week.days.find((day) => day.date === today) ?? null;

  const planRecipes = days.flatMap((day) =>
    day.rows.map((row) => ({ recipe: row.recipe, servings: row.servings })),
  );
  const shopping = planRecipes.length > 0 ? buildWeeklyShopping(planRecipes) : null;

  const options = catalog.map((recipe) => {
    const card = toRecipeCard(recipe);
    return {
      id: recipe.id,
      title: recipe.title,
      category: recipe.category,
      emoji: recipe.emoji,
      plantBased: card.plantBased,
    };
  });

  return (
    <div className="space-y-4">
      <PlanClient
        week={week}
        start={start}
        options={options}
        targets={computeTargets(profile)}
        shopping={shopping}
        today={todayPlan}
      />
      <KosherNote text="План строится по советам Духа пророчества как полноценный рацион: завтрак, обед (первое + гарнир) и при желании лёгкий ужин, с промежутком 5–6 часов, разнообразием, растительной основой и умеренностью. Поздний ужин лучше не делать привычкой." />
    </div>
  );
}
