import { isISODate, todayISO } from "@/lib/date";
import { getWater, setWater } from "@/lib/queries";
import { apiSessionUserId, unauthorizedResponse } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const userId = await apiSessionUserId();
  if (!userId) return unauthorizedResponse();
  const url = new URL(request.url);
  const date = isISODate(url.searchParams.get("date")) ? (url.searchParams.get("date") as string) : todayISO();
  const glasses = await getWater(userId, date);
  return Response.json({ date, glasses });
}

export async function PUT(request: Request) {
  const userId = await apiSessionUserId();
  if (!userId) return unauthorizedResponse();
  let body: { date?: string; glasses?: number; delta?: number };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Некорректный JSON." }, { status: 400 });
  }
  const date = isISODate(body.date) ? body.date : todayISO();
  const current = await getWater(userId, date);
  const next =
    typeof body.delta === "number" ? current + Math.round(body.delta) : Number(body.glasses) || 0;
  const glasses = await setWater(userId, date, next);
  return Response.json({ ok: true, date, glasses });
}
