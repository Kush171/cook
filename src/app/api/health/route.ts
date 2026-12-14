import { getCatalog } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await getCatalog();
    return Response.json({ ok: true });
  } catch {
    return Response.json({ ok: false }, { status: 500 });
  }
}
