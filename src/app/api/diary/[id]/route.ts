import { deleteDiaryEntry } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const entryId = Number(id);
  if (!Number.isFinite(entryId)) {
    return Response.json({ error: "Некорректный id записи." }, { status: 400 });
  }
  await deleteDiaryEntry(entryId);
  return Response.json({ ok: true });
}
