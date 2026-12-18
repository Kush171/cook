import { deleteDiaryEntry } from "@/lib/queries";
import { apiSessionUserId, unauthorizedResponse } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const userId = await apiSessionUserId();
  if (!userId) return unauthorizedResponse();
  const { id } = await context.params;
  const entryId = Number(id);
  if (!Number.isFinite(entryId)) {
    return Response.json({ error: "Некорректный id записи." }, { status: 400 });
  }
  await deleteDiaryEntry(userId, entryId);
  return Response.json({ ok: true });
}
