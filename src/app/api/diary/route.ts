import { MEALS } from "@/lib/constants";
import { getDiaryEntries, createDiaryEntry, getRecipeById } from "@/lib/queries";
import { apiSessionUserId, unauthorizedResponse } from "@/lib/session";

export const dynamic = "force-dynamic";

const round1 = (value: number) => Math.round((Number(value) || 0) * 10) / 10;

export async function GET(request: Request) {
  const userId = await apiSessionUserId();
  if (!userId) return unauthorizedResponse();
  const url = new URL(request.url);
  const date = url.searchParams.get("date") ?? new Date().toISOString().slice(0, 10);
  const entries = await getDiaryEntries(userId, date);
  return Response.json({ entries });
}

export async function POST(request: Request) {
  const userId = await apiSessionUserId();
  if (!userId) return unauthorizedResponse();
  let body: {
    entryDate?: string;
    meal?: string;
    eatenAt?: string;
    title?: string;
    recipeId?: number | null;
    grams?: number;
    kcal?: number;
    protein?: number;
    fat?: number;
    carbs?: number;
    fiber?: number;
  };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Некорректный JSON." }, { status: 400 });
  }
  const entryDate = /^\d{4}-\d{2}-\d{2}$/.test(body.entryDate ?? "")
    ? (body.entryDate as string)
    : new Date().toISOString().slice(0, 10);
  const rawMeal = (body.meal ?? "").trim();
  const meal =
    rawMeal.length > 0 && rawMeal.length <= 40
      ? MEALS.some((item) => item.key === rawMeal)
        ? rawMeal
        : rawMeal.slice(0, 40)
      : "lunch";
  let title = (body.title ?? "").trim();
  let recipeId: number | null = body.recipeId ?? null;
  if (recipeId) {
    const recipe = await getRecipeById(recipeId);
    if (!recipe) recipeId = null;
    else if (!title) title = recipe.title;
  }
  if (!title) {
    return Response.json({ error: "Укажите название приёма пищи." }, { status: 400 });
  }
  const grams = Math.max(0, round1(body.grams ?? 0));
  if (!body.kcal && !grams) {
    return Response.json({ error: "Укажите вес порции или калорийность." }, { status: 400 });
  }
  const eatenAt =
    typeof body.eatenAt === "string" && /^\d{2}:\d{2}$/.test(body.eatenAt) ? body.eatenAt : null;
  const result = await createDiaryEntry(userId, {
    entryDate,
    meal,
    eatenAt,
    title,
    recipeId,
    grams,
    kcal: Math.max(0, round1(body.kcal ?? 0)),
    protein: Math.max(0, round1(body.protein ?? 0)),
    fat: Math.max(0, round1(body.fat ?? 0)),
    carbs: Math.max(0, round1(body.carbs ?? 0)),
    fiber: Math.max(0, round1(body.fiber ?? 0)),
  });
  return Response.json({ ok: true, id: result.id, date: entryDate }, { status: 201 });
}
