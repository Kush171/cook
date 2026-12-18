import { getProfile, saveProfile } from "@/lib/queries";
import { DEFAULT_KITCHEN_TOOLS } from "@/lib/equipment";
import { apiSessionUserId, unauthorizedResponse } from "@/lib/session";

export const dynamic = "force-dynamic";

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

export async function GET() {
  const userId = await apiSessionUserId();
  if (!userId) return unauthorizedResponse();
  const profile = await getProfile(userId);
  return Response.json({ profile });
}

export async function PUT(request: Request) {
  let body: {
    name?: string;
    sex?: string;
    age?: number;
    heightCm?: number;
    weightKg?: number;
    activity?: string;
    goal?: string;
    vesselVolumeMl?: number;
    targetWeightKg?: number;
    weeklyPace?: number;
    mealsPerDay?: number;
    city?: string;
    locationLat?: number;
    locationLng?: number;
    kitchenTools?: string[];
    customKitchenTools?: Array<{ key: string; label: string }>;
  };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Некорректный JSON." }, { status: 400 });
  }
  const userId = await apiSessionUserId();
  if (!userId) return unauthorizedResponse();
  const profile = await getProfile(userId);
  const updates: Parameters<typeof saveProfile>[1] = {
    name: (body.name ?? profile.name).trim().slice(0, 60) || "Хозяин кухни",
    sex: body.sex === "male" ? "male" : "female",
    age: Math.round(clamp(Number(body.age) || profile.age, 12, 100)),
    heightCm: clamp(Number(body.heightCm) || profile.heightCm, 120, 230),
    weightKg: clamp(Number(body.weightKg) || profile.weightKg, 30, 250),
    activity: ["low", "medium", "high", "athlete"].includes(body.activity ?? "")
      ? (body.activity as string)
      : profile.activity,
    goal: ["lose", "maintain", "gain"].includes(body.goal ?? "") ? (body.goal as string) : profile.goal,
    vesselVolumeMl: Math.round(clamp(Number(body.vesselVolumeMl) || profile.vesselVolumeMl, 500, 10000)),
    targetWeightKg: clamp(Number(body.targetWeightKg) || profile.targetWeightKg, 35, 250),
    weeklyPace: clamp(Number(body.weeklyPace) || profile.weeklyPace, 0.1, 1.5),
    mealsPerDay: Math.round(clamp(Number(body.mealsPerDay) || profile.mealsPerDay, 1, 8)),
    city: (body.city ?? profile.city).trim().slice(0, 100) || profile.city,
    locationLat: Number.isFinite(Number(body.locationLat))
      ? clamp(Number(body.locationLat), -90, 90)
      : profile.locationLat,
    locationLng: Number.isFinite(Number(body.locationLng))
      ? clamp(Number(body.locationLng), -180, 180)
      : profile.locationLng,
    kitchenTools: Array.isArray(body.kitchenTools)
      ? Array.from(
          new Set(
            body.kitchenTools
              .filter((key): key is string => typeof key === "string")
              .map((key) => key.slice(0, 60)),
          ),
        ).slice(0, 80)
      : profile.kitchenTools.length > 0
        ? profile.kitchenTools
        : DEFAULT_KITCHEN_TOOLS,
    customKitchenTools: Array.isArray(body.customKitchenTools)
      ? body.customKitchenTools
          .filter((tool) => typeof tool?.label === "string" && tool.label.trim().length >= 2)
          .slice(0, 40)
          .map((tool) => ({
            key: String(tool.key || `custom-${Date.now().toString(36)}`).slice(0, 60),
            label: tool.label.trim().slice(0, 50),
          }))
      : profile.customKitchenTools,
  };
  await saveProfile(userId, updates);
  return Response.json({ ok: true });
}
