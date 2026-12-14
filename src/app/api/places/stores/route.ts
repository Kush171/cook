import { findNearbyOnlineStores } from "@/lib/places";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: { lat?: number; lng?: number; radiusKm?: number; city?: string };
  try {
    body = (await request.json()) as { lat?: number; lng?: number; radiusKm?: number; city?: string };
  } catch {
    return Response.json({ error: "Некорректный запрос." }, { status: 400 });
  }
  const lat = Number(body.lat);
  const lng = Number(body.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return Response.json({ error: "Сначала выберите населённый пункт." }, { status: 400 });
  }
  try {
    const stores = await findNearbyOnlineStores(lat, lng, (body.radiusKm ?? 6) * 1000, body.city);
    return Response.json({
      stores,
      source: "OpenStreetMap",
      attribution: "© OpenStreetMap contributors",
      publicCatalogs: [
        { chain: "pyaterochka", label: "Пятёрочка", url: "https://5ka.ru/catalog" },
        { chain: "magnit", label: "Магнит", url: "https://magnit.ru/catalog" },
      ],
    }, { headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=21600" } });
  } catch (error) {
    const message =
      error instanceof Error && /aborted|timeout|timed out/i.test(error.message)
        ? "Открытая карта отвечает медленно. Попробуйте через несколько секунд."
        : error instanceof Error
          ? error.message
          : "Не удалось загрузить магазины.";
    return Response.json({ error: message }, { status: 503 });
  }
}
