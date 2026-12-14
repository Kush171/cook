import { searchStorePlaces } from "@/lib/places";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (query.length < 3) {
    return Response.json({ error: "Введите не менее 3 символов." }, { status: 400 });
  }
  try {
    const stores = await searchStorePlaces(query);
    return Response.json({ stores, attribution: "© OpenStreetMap contributors" }, {
      headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=86400" },
    });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Не удалось найти магазин." },
      { status: 503 },
    );
  }
}
