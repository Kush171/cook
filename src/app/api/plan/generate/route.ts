import { computeTargets } from "@/lib/nutrition";
import { buildWeekPlan } from "@/lib/plan";
import { getCatalog, getProfile, replacePlan } from "@/lib/queries";
import { apiSessionUserId, unauthorizedResponse } from "@/lib/session";
import { dedupeRecipes } from "@/lib/dedupe";
import { isISODate, shiftISODate, todayISO } from "@/lib/date";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const userId = await apiSessionUserId();
  if (!userId) return unauthorizedResponse();
  let body: { start?: string } = {};
  try {
    body = (await request.json()) as { start?: string };
  } catch {
    body = {};
  }
  const start = isISODate(body.start) ? body.start : todayISO();
  const end = shiftISODate(start, 6);
  const [catalogRaw, profile] = await Promise.all([getCatalog(), getProfile(userId)]);
  const catalog = dedupeRecipes(catalogRaw);
  if (catalog.length === 0) {
    return Response.json({ error: "Каталог рецептов пуст." }, { status: 400 });
  }
  const rows = buildWeekPlan(catalog, start, computeTargets(profile), {
    tools: profile.kitchenTools,
    customTools: profile.customKitchenTools,
  });
  if (rows.length === 0) {
    return Response.json({ error: "Не удалось составить план." }, { status: 400 });
  }
  await replacePlan(userId, rows, start, end);
  return Response.json({ ok: true, start, end, meals: rows.length });
}
