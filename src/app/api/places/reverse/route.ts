import { reversePlace } from "@/lib/places";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const lat = Number(params.get("lat"));
  const lon = Number(params.get("lon"));
  try {
    const place = await reversePlace(lat, lon);
    if (!place) return Response.json({ error: "Не удалось определить населённый пункт." }, { status: 404 });
    return Response.json({ place, attribution: "© OpenStreetMap contributors" });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Геопоиск временно недоступен." },
      { status: 503 },
    );
  }
}
