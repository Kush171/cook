import { logWeight } from "@/lib/queries";
import { apiSessionUserId, unauthorizedResponse } from "@/lib/session";
import { isISODate, todayISO } from "@/lib/date";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const userId = await apiSessionUserId();
  if (!userId) return unauthorizedResponse();
  let body: { logDate?: string; weightKg?: number };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Некорректный JSON." }, { status: 400 });
  }
  const weight = Number(body.weightKg);
  if (!Number.isFinite(weight) || weight < 25 || weight > 350) {
    return Response.json({ error: "Укажите реальный вес, кг." }, { status: 400 });
  }
  const date = isISODate(body.logDate) ? body.logDate : todayISO();
  await logWeight(userId, date, Math.round(weight * 10) / 10);
  return Response.json({ ok: true, date, weightKg: weight });
}
