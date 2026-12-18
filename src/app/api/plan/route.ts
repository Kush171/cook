import { isISODate, shiftISODate, todayISO } from "@/lib/date";
import { PLAN_SLOTS } from "@/lib/plan";
import { setPlanCell } from "@/lib/queries";
import { apiSessionUserId, unauthorizedResponse } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function PUT(request: Request) {
  const userId = await apiSessionUserId();
  if (!userId) return unauthorizedResponse();
  let body: { date?: string; slot?: string; recipeId?: number | null; servings?: number };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Некорректный JSON." }, { status: 400 });
  }
  const date = isISODate(body.date) ? body.date : todayISO();
  const slot = PLAN_SLOTS.some((item) => item.key === body.slot) ? (body.slot as string) : null;
  if (!slot) {
    return Response.json({ error: "Неизвестный приём пищи." }, { status: 400 });
  }
  const recipeId = body.recipeId ? Number(body.recipeId) : null;
  if (date < shiftISODate(todayISO(), -365) || date > shiftISODate(todayISO(), 365)) {
    return Response.json({ error: "Дата вне допустимого диапазона." }, { status: 400 });
  }
  const result = await setPlanCell(userId, { date, slot, recipeId, servings: body.servings });
  if (!result.ok) {
    return Response.json({ error: result.error }, { status: 400 });
  }
  return Response.json({ ok: true });
}
