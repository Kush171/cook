import { addPantryMany, getPantry, togglePantry } from "@/lib/queries";
import { apiSessionUserId, unauthorizedResponse } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const userId = await apiSessionUserId();
  if (!userId) return unauthorizedResponse();
  const pantry = await getPantry(userId);
  return Response.json({ pantry });
}

export async function POST(request: Request) {
  const userId = await apiSessionUserId();
  if (!userId) return unauthorizedResponse();
  let body: { ingredientId?: number; amountG?: number | null; addMany?: number[] };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Некорректный JSON." }, { status: 400 });
  }
  if (Array.isArray(body.addMany)) {
    const ids = body.addMany.map(Number).filter((id) => Number.isFinite(id) && id > 0);
    await addPantryMany(userId, ids);
    return Response.json({ ok: true, added: ids.length });
  }
  const ingredientId = Number(body.ingredientId);
  if (!Number.isFinite(ingredientId) || ingredientId <= 0) {
    return Response.json({ error: "Не указан ингредиент." }, { status: 400 });
  }
  const amount =
    body.amountG === null || body.amountG === undefined || Number(body.amountG) <= 0
      ? null
      : Number(body.amountG);
  const result = await togglePantry(userId, ingredientId, amount);
  return Response.json({ ok: true, active: result.active });
}
