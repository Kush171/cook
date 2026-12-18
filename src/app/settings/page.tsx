import { cookies } from "next/headers";
import SettingsClient from "@/components/SettingsClient";
import { KosherNote } from "@/components/ui";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";
import { databaseUrlHint } from "@/data/backend";
import { getProfile } from "@/lib/queries";
import { findUserById } from "@/lib/users";

export const dynamic = "force-dynamic";

async function getCurrentUser() {
  try {
    const jar = await cookies();
    const token = jar.get(SESSION_COOKIE)?.value;
    const session = verifySessionToken(token);
    if (!session) return null;
    return await findUserById(session.userId);
  } catch {
    return null;
  }
}

export default async function SettingsPage() {
  const [profile, user] = await Promise.all([getProfile(), getCurrentUser()]);
  return (
    <div className="space-y-4">
      <SettingsClient
        initial={{
          name: profile.name,
          sex: profile.sex,
          age: profile.age,
          heightCm: profile.heightCm,
          weightKg: profile.weightKg,
          activity: profile.activity,
          goal: profile.goal,
          targetWeightKg: profile.targetWeightKg,
          weeklyPace: profile.weeklyPace,
          city: profile.city,
          locationLat: profile.locationLat,
          locationLng: profile.locationLng,
          kitchenTools: profile.kitchenTools,
          customKitchenTools: profile.customKitchenTools,
          mealsPerDay: profile.mealsPerDay,
          vesselVolumeMl: profile.vesselVolumeMl,
        }}
        user={
          user
            ? { name: user.name, email: user.email, avatarUrl: user.avatarUrl, emailVerifiedAt: user.emailVerifiedAt ?? null }
            : null
        }
        backend={databaseUrlHint()}
        displayName={profile.name}
      />
      <KosherNote text="Настройки влияют на подбор рецептов, план питания, бюджет и поиск магазинов. Техника учитывается при расчёте времени и замен." />
    </div>
  );
}
