import { isISODate, todayISO } from "@/lib/date";
import { getWater, setWater } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const date = isISODate(url.searchParams.get("date")) ? (url.searchParams.get("date") as string) : todayISO();
  const glasses = await getWater(date);
  return Response.json({ date, glasses });
}

export async function PUT(request: Request) {
  let body: { date?: string; glasses?: number; delta?: number };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Некорректный JSON." }, { status: 400 });
  }
  const date = isISODate(body.date) ? body.date : todayISO();
  const current = await getWater(date);
  const next =
    typeof body.delta === "number" ? current + Math.round(body.delta) : Number(body.glasses) || 0;
  const glasses = await setWater(date, next);
  return Response.json({ ok: true, date, glasses });
}
